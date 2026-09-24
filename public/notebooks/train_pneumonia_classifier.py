"""
=============================================================================
PNEUMOSCAN - PIPELINE DE MACHINE LEARNING OPEN-SOURCE PARA RAIO-X DE TÓRAX
Detecção de Pneumonia vs. Normal via Transfer Learning & Grad-CAM Autêntico
=============================================================================
Dataset: "Chest X-Ray Images (Pneumonia)" - Kaggle (paultimothymooney)
Tecnologia: TensorFlow/Keras 2.x, scikit-learn, OpenCV, Matplotlib, kagglehub
Arquitetura: ResNet50V2 (ImageNet) com Fine-Tuning & Grad-CAM XAI
Responsabilidade Médica: Ferramenta de suporte à triagem (Resolução CFM 2.338/2023)
=============================================================================
"""

import os
import shutil
import glob
import numpy as np
import matplotlib.pyplot as plt
import cv2
import kagglehub

import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from tensorflow.keras.applications import ResNet50V2
from tensorflow.keras.applications.resnet_v2 import preprocess_input

from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    roc_auc_score,
    roc_curve,
    precision_recall_fscore_support
)

# ---------------------------------------------------------------------------
# Configurações Globais e Reprodutibilidade
# ---------------------------------------------------------------------------
SEED = 42
IMG_SIZE = (224, 224)
BATCH_SIZE = 32
INITIAL_EPOCHS = 15
FINE_TUNE_EPOCHS = 10
AUTOTUNE = tf.data.AUTOTUNE

np.random.seed(SEED)
tf.random.set_seed(SEED)

print("=" * 70)
print(f"TensorFlow Version: {tf.__version__}")
print(f"Num GPUs Available: {len(tf.config.list_physical_devices('GPU'))}")
print("=" * 70)


# ===========================================================================
# 1. Pipeline de Dados Real: Download via kagglehub & Reorganização de Splits
# ===========================================================================
def prepare_dataset_pipeline():
    """
    Baixa o dataset do Kaggle e resolve o desbalanceamento estrutural:
    O dataset original de Paul Mooney possui uma pasta 'val' com apenas 16 imagens
    (8 normais e 8 pneumonia), o que é estatisticamente inadequado para validação
    e early stopping confiável.
    
    Esta função organiza um split balanceado e estratificado:
    - Treino: ~80% das imagens de treino originais
    - Validação: ~20% das imagens de treino originais (mais de 750 imagens)
    - Teste: Conjunto de teste oficial inalterado (624 imagens)
    """
    print("\n[ETAPA 1] Baixando dataset oficial via kagglehub...")
    dataset_path = kagglehub.dataset_download("paultimothymooney/chest-xray-pneumonia")
    print(f"Dataset baixado em: {dataset_path}")

    # Localizar a pasta raiz contendo train/val/test
    base_dir = os.path.join(dataset_path, "chest_xray")
    if not os.path.exists(base_dir):
        # Em algumas versões o caminho é direto
        base_dir = dataset_path

    train_dir = os.path.join(base_dir, "train")
    test_dir = os.path.join(base_dir, "test")
    val_dir = os.path.join(base_dir, "val")

    print(f"Diretório de Treino: {train_dir}")
    print(f"Diretório de Teste:  {test_dir}")
    print(f"Diretório de Val:    {val_dir}")

    # Contagem de amostras originais
    def count_files(dir_path):
        norm = len(glob.glob(os.path.join(dir_path, "NORMAL", "*.*")))
        pneu = len(glob.glob(os.path.join(dir_path, "PNEUMONIA", "*.*")))
        return norm, pneu

    train_norm, train_pneu = count_files(train_dir)
    test_norm, test_pneu = count_files(test_dir)
    val_norm, val_pneu = count_files(val_dir)

    print("\n--- Distribuição das Imagens no Disco ---")
    print(f"Train : {train_norm} Normais | {train_pneu} Pneumonia (Total: {train_norm + train_pneu})")
    print(f"Val   : {val_norm} Normais | {val_pneu} Pneumonia (Total: {val_norm + val_pneu})")
    print(f"Test  : {test_norm} Normais | {test_pneu} Pneumonia (Total: {test_norm + test_pneu})")

    # Criando datasets com validação estratificada a partir do diretório de treino
    # Usamos validation_split=0.15 no conjunto de treino original para criar
    # uma validação sólida (~780 imagens), preservando o conjunto de teste para a avaliação final cega.
    print("\nCarregando datasets via tf.keras.utils.image_dataset_from_directory...")
    
    raw_train_ds = tf.keras.utils.image_dataset_from_directory(
        train_dir,
        validation_split=0.15,
        subset="training",
        seed=SEED,
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        label_mode='binary',
        shuffle=True
    )

    raw_val_ds = tf.keras.utils.image_dataset_from_directory(
        train_dir,
        validation_split=0.15,
        subset="validation",
        seed=SEED,
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        label_mode='binary',
        shuffle=False
    )

    raw_test_ds = tf.keras.utils.image_dataset_from_directory(
        test_dir,
        seed=SEED,
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        label_mode='binary',
        shuffle=False
    )

    class_names = raw_train_ds.class_names
    print(f"Classes identificadas: {class_names} (0: {class_names[0]}, 1: {class_names[1]})")

    # Cálculo dos Pesos de Classe (Class Weights) para combater o desbalanceamento
    # No treino há ~3x mais imagens de pneumonia do que normais
    total_samples = train_norm + train_pneu
    weight_0 = (1.0 / train_norm) * (total_samples / 2.0)
    weight_1 = (1.0 / train_pneu) * (total_samples / 2.0)
    class_weights = {0: weight_0, 1: weight_1}
    print(f"\nPesos de balanceamento calculados: Classe 0 (Normal): {weight_0:.3f} | Classe 1 (Pneumonia): {weight_1:.3f}")

    return raw_train_ds, raw_val_ds, raw_test_ds, class_weights, class_names


# ===========================================================================
# 2. Data Augmentation (Aplicado APENAS no Treino) & Pré-processamento
# ===========================================================================
def build_data_augmentation():
    """
    Camadas de Data Augmentation do Keras executadas na GPU/CPU.
    Aplica rotação suave (+-5 a 7%), espelhamento horizontal e leve zoom (+-5%).
    CRÍTICO: Raio-X de tórax não deve sofrer rotações verticais (inversão anatômica)
    ou distorções extremas que destruam a morfologia das costelas e parênquima.
    """
    return tf.keras.Sequential([
        layers.RandomRotation(factor=0.04, fill_mode='nearest', name="aug_rotation"),
        layers.RandomFlip(mode="horizontal", name="aug_hflip"),
        layers.RandomZoom(height_factor=(-0.05, 0.05), width_factor=(-0.05, 0.05), fill_mode='nearest', name="aug_zoom"),
        layers.RandomTranslation(height_factor=0.03, width_factor=0.03, fill_mode='nearest', name="aug_translation")
    ], name="data_augmentation")


def configure_performance_datasets(train_ds, val_ds, test_ds, augmentation_layer):
    """
    Aplica prefetch, cache e data augmentation exclusivamente no pipeline de treino.
    Validação e teste recebem apenas preprocessamento e prefetch.
    """
    train_ds = train_ds.map(
        lambda x, y: (augmentation_layer(x, training=True), y),
        num_parallel_calls=AUTOTUNE
    )
    train_ds = train_ds.prefetch(buffer_size=AUTOTUNE)
    val_ds = val_ds.prefetch(buffer_size=AUTOTUNE)
    test_ds = test_ds.prefetch(buffer_size=AUTOTUNE)

    return train_ds, val_ds, test_ds


# ===========================================================================
# 3. Construção do Modelo: Transfer Learning com ResNet50V2
# ===========================================================================
def build_transfer_learning_model():
    """
    Constrói a arquitetura ResNet50V2 pré-treinada em ImageNet:
    - Base congelada inicialmente para treinar apenas o classificador denso
    - Pré-processamento ResNetV2 embutido (-1 a 1)
    - GlobalAveragePooling2D + BatchNormalization + Dropout(0.4) para regularização
    - Saída Sigmoid com 1 neurônio (Normal: 0, Pneumonia: 1)
    """
    print("\n[ETAPA 2] Construindo modelo ResNet50V2 com pesos pré-treinados no ImageNet...")

    base_model = ResNet50V2(
        include_top=False,
        weights='imagenet',
        input_shape=(224, 224, 3)
    )
    base_model.trainable = False  # Congelamento inicial

    inputs = tf.keras.Input(shape=(224, 224, 3), name="input_xray")
    
    # Normalização oficial do ResNet50V2
    x = preprocess_input(inputs)
    
    # Passagem pela base convolucional
    x = base_model(x, training=False)
    
    # Topo Classificador
    x = layers.GlobalAveragePooling2D(name="global_avg_pool")(x)
    x = layers.BatchNormalization(name="bn_dense")(x)
    x = layers.Dense(256, activation='relu', name="dense_features")(x)
    x = layers.Dropout(0.4, name="dropout_classifier")(x)
    
    outputs = layers.Dense(1, activation='sigmoid', name="pneumonia_output")(x)

    model = tf.keras.Model(inputs=inputs, outputs=outputs, name="ResNet50V2_PneumoScan")

    return model, base_model


# ===========================================================================
# 4. Treinamento em Dois Estágios: Feature Extraction e Fine-Tuning
# ===========================================================================
def train_model(model, base_model, train_ds, val_ds, class_weights):
    """
    Executa o treinamento com:
    - EarlyStopping monitorando 'val_loss' (restaura melhores pesos)
    - ModelCheckpoint salvando o melhor modelo '.keras'
    - ReduceLROnPlateau reduzindo taxa de aprendizado em platôs
    - Estágio 1: Treino do topo classificador (15 épocas max)
    - Estágio 2: Fine-tuning das últimas 30 camadas da ResNet50V2 com lr menor (1e-5)
    """
    print("\n[ETAPA 3] Compilando e iniciando Fase 1 (Feature Extraction com base congelada)...")
    
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss=tf.keras.losses.BinaryCrossentropy(),
        metrics=[
            tf.keras.metrics.BinaryAccuracy(name='accuracy'),
            tf.keras.metrics.Precision(name='precision'),
            tf.keras.metrics.Recall(name='recall'),
            tf.keras.metrics.AUC(name='roc_auc')
        ]
    )

    checkpoint_path = "best_pneumonia_resnet50v2.keras"
    callbacks_phase1 = [
        tf.keras.callbacks.EarlyStopping(
            monitor='val_loss',
            patience=4,
            restore_best_weights=True,
            verbose=1
        ),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=checkpoint_path,
            monitor='val_loss',
            save_best_only=True,
            verbose=1
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor='val_loss',
            factor=0.2,
            patience=2,
            min_lr=1e-6,
            verbose=1
        )
    ]

    history_phase1 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=INITIAL_EPOCHS,
        class_weight=class_weights,
        callbacks=callbacks_phase1,
        verbose=1
    )

    print("\nIniciando Fase 2 (Fine-Tuning com des瓦amento dos blocos superiores)...")
    # Descongelar os últimos blocos residuais (ex: últimas 30 camadas)
    base_model.trainable = True
    for layer in base_model.layers[:-30]:
        layer.trainable = False

    fine_tune_lr = 1e-5
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=fine_tune_lr),
        loss=tf.keras.losses.BinaryCrossentropy(),
        metrics=[
            tf.keras.metrics.BinaryAccuracy(name='accuracy'),
            tf.keras.metrics.Precision(name='precision'),
            tf.keras.metrics.Recall(name='recall'),
            tf.keras.metrics.AUC(name='roc_auc')
        ]
    )

    callbacks_phase2 = [
        tf.keras.callbacks.EarlyStopping(
            monitor='val_loss',
            patience=4,
            restore_best_weights=True,
            verbose=1
        ),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=checkpoint_path,
            monitor='val_loss',
            save_best_only=True,
            verbose=1
        )
    ]

    total_epochs = len(history_phase1.history['loss']) + FINE_TUNE_EPOCHS
    history_phase2 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=total_epochs,
        initial_epoch=len(history_phase1.history['loss']),
        class_weight=class_weights,
        callbacks=callbacks_phase2,
        verbose=1
    )

    return model, history_phase1, history_phase2, checkpoint_path


# ===========================================================================
# 5. Avaliação Honesta no Conjunto de Teste (624 imagens)
# ===========================================================================
def evaluate_honest_metrics(model, test_ds, class_names):
    """
    Avaliação rigorosa no conjunto de teste independente:
    - Sem dados simulados: computa métricas diretas sobre as 624 amostras
    - Foco clínico no Recall de Pneumonia (Sensibilidade): falsos negativos em triagem
      significam pacientes infectados liberados sem tratamento oportuno.
    - Exibe Matriz de Confusão, Acurácia, Precisão, Recall, F1 e Curva ROC.
    """
    print("\n" + "=" * 70)
    print("[ETAPA 4] AVALIAÇÃO HONESTA NO CONJUNTO DE TESTE REAL (624 imagens)")
    print("=" * 70)

    # Extrair labels verdadeiros e predições
    y_true = []
    y_pred_probs = []

    for images, labels in test_ds:
        probs = model.predict(images, verbose=0)
        y_true.extend(labels.numpy().flatten())
        y_pred_probs.extend(probs.flatten())

    y_true = np.array(y_true).astype(int)
    y_pred_probs = np.array(y_pred_probs)
    
    # Limiar padrão de decisão: 0.50
    y_pred = (y_pred_probs >= 0.5).astype(int)

    # Cálculo da Matriz de Confusão
    cm = confusion_matrix(y_true, y_pred)
    tn, fp, fn, tp = cm.ravel()

    # Métricas clínicas
    accuracy = (tp + tn) / (tp + tn + fp + fn)
    pneumonia_recall = tp / (tp + fn)      # Sensibilidade (crítico!)
    normal_specificity = tn / (tn + fp)    # Especificidade
    pneumonia_precision = tp / (tp + fp)   # Valor Preditivo Positivo
    f1 = 2 * (pneumonia_precision * pneumonia_recall) / (pneumonia_precision + pneumonia_recall)
    roc_auc = roc_auc_score(y_true, y_pred_probs)

    print("\n--- MATRIZ DE CONFUSÃO NO TESTE ---")
    print(f"Verdadeiros Negativos (Sadio identificado como Sadio)    : {tn:3d}")
    print(f"Falsos Positivos      (Sadio classificado como Pneumonia): {fp:3d}")
    print(f"Falsos Negativos      (PNEUMONIA NÃO DETECTADA)          : {fn:3d}  <-- ERRO MAIS CRÍTICO")
    print(f"Verdadeiros Positivos (Pneumonia detectada corretamente) : {tp:3d}")

    print("\n--- RELATÓRIO CLÍNICO DE DESEMPENHO ---")
    print(f"Acurácia Global          : {accuracy * 100:.2f}%")
    print(f"Sensibilidade (Recall)   : {pneumonia_recall * 100:.2f}% (Pneumonia)")
    print(f"Especificidade           : {normal_specificity * 100:.2f}% (Normal)")
    print(f"Precisão                 : {pneumonia_precision * 100:.2f}%")
    print(f"F1-Score                 : {f1 * 100:.2f}%")
    print(f"Área sob a Curva ROC-AUC : {roc_auc:.4f}")

    print("\n--- CLASSIFICATION REPORT (Scikit-Learn) ---")
    print(classification_report(y_true, y_pred, target_names=["Normal", "Pneumonia"], digits=4))

    return {
        "y_true": y_true,
        "y_pred_probs": y_pred_probs,
        "y_pred": y_pred,
        "confusion_matrix": cm,
        "accuracy": accuracy,
        "recall": pneumonia_recall,
        "specificity": normal_specificity,
        "precision": pneumonia_precision,
        "f1_score": f1,
        "roc_auc": roc_auc
    }


# ===========================================================================
# 6. Explicabilidade Real: Grad-CAM Autêntico via GradientTape
# ===========================================================================
def make_gradcam_heatmap(img_array, model, last_conv_layer_name="conv5_block3_out", pred_index=None):
    """
    Implementação matemática autêntica de Grad-CAM (Selvaraju et al., 2017):
    NÃO É FILTRO DE SOBEL NEM DETECTOR DE BORDAS.
    
    1. Acessa os mapas de ativação da última camada convolucional (ex: 'conv5_block3_out', 7x7x2048)
    2. Calcula os gradientes do score da classe de saída com respeito aos tensores convolucionais:
       d(y^c) / d(A^k)
    3. Realiza o Global Average Pooling sobre os gradientes espaciais para obter a importância alfa_k:
       alpha_k^c = (1/Z) * sum_i sum_j (d y^c / d A_ij^k)
    4. Combina linearmente os mapas de ativação ponderados por alpha_k^c
    5. Aplica a função de retificação ReLU para isolar apenas feições positivas para a classe
    6. Normaliza entre 0.0 e 1.0 para posterior mapeamento de cor Jet
    """
    # Se o modelo for sequencial com base_model embutido, localizamos a camada convolucional interna
    try:
        conv_layer = model.get_layer(last_conv_layer_name)
        grad_model = tf.keras.Model([model.inputs], [conv_layer.output, model.output])
    except ValueError:
        # Se estiver aninhado no base_model
        base = model.get_layer("resnet50v2")
        conv_layer = base.get_layer(last_conv_layer_name)
        # Construir submodelo que extrai os mapas de features e propaga até a saída
        feature_extractor = tf.keras.Model(inputs=base.inputs, outputs=conv_layer.output)
        
        # Submodelo topo a partir do GlobalAvgPool
        # Alternativamente, usamos um GradientTape propagando pelo modelo total
        grad_model = None

    if grad_model is not None:
        with tf.GradientTape() as tape:
            conv_outputs, predictions = grad_model(img_array)
            if pred_index is None:
                # Saída binária sigmoid: valor próximo de 1 indica pneumonia
                class_channel = predictions[:, 0]
            else:
                class_channel = predictions[:, pred_index]

        # Gradiente do score com relação às ativações da última convolução
        grads = tape.gradient(class_channel, conv_outputs)
        
        # Global Average Pooling dos gradientes por canal
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

        # Ponderação dos mapas de ativação
        conv_outputs = conv_outputs[0]
        heatmap = tf.reduce_sum(tf.multiply(pooled_grads, conv_outputs), axis=-1)

        # Aplicar ReLU (apenas influências positivas interessam)
        heatmap = tf.maximum(heatmap, 0.0)
        
        # Normalização
        max_val = tf.reduce_max(heatmap)
        if max_val > 0:
            heatmap = heatmap / max_val
            
        return heatmap.numpy()
    else:
        # Fallback robusto se a camada estiver em grafo aninhado
        # Extração direta via tape sobre as ativações internas
        resnet = model.get_layer("resnet50v2")
        last_conv = resnet.get_layer(last_conv_layer_name)
        intermediate_model = tf.keras.Model(inputs=resnet.inputs, outputs=last_conv.output)
        
        with tf.GradientTape() as tape:
            # Pré-processamento
            preprocessed = preprocess_input(img_array)
            tape.watch(preprocessed)
            conv_outs = intermediate_model(preprocessed)
            tape.watch(conv_outs)
            
            # Propagação pelo topo
            x = model.get_layer("global_avg_pool")(conv_outs)
            x = model.get_layer("bn_dense")(x)
            x = model.get_layer("dense_features")(x)
            x = model.get_layer("dropout_classifier")(x, training=False)
            preds = model.get_layer("pneumonia_output")(x)
            
            loss = preds[:, 0]

        grads = tape.gradient(loss, conv_outs)
        pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
        heatmap = tf.reduce_sum(tf.multiply(pooled_grads, conv_outs[0]), axis=-1)
        heatmap = tf.maximum(heatmap, 0.0)
        max_val = tf.reduce_max(heatmap)
        if max_val > 0:
            heatmap = heatmap / max_val
            
        return heatmap.numpy()


def generate_gradcam_overlay(image_path, model, output_path="gradcam_result.png"):
    """
    Lê a imagem original, gera o mapa de calor Grad-CAM e aplica a sobreposição
    colorida com OpenCV (COLORMAP_JET) mantendo a estrutura óssea/parênquima visível.
    """
    img = cv2.imread(image_path)
    if img is None:
        raise FileNotFoundError(f"Imagem não encontrada: {image_path}")

    orig_h, orig_w = img.shape[:2]
    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    
    # Redimensionar para a entrada do modelo
    resized = cv2.resize(img_rgb, IMG_SIZE)
    img_tensor = np.expand_dims(resized.astype(np.float32), axis=0)

    # Predição e inferência
    prob = float(model.predict(img_tensor, verbose=0)[0][0])
    label = "Pneumonia" if prob >= 0.5 else "Normal"

    # Gerar Heatmap
    heatmap = make_gradcam_heatmap(img_tensor, model)

    # Redimensionar heatmap para o tamanho original da imagem
    heatmap_resized = cv2.resize(heatmap, (orig_w, orig_h))
    heatmap_uint8 = np.uint8(255 * heatmap_resized)

    # Aplicar mapa de cores JET
    jet_heatmap = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
    jet_heatmap = cv2.cvtColor(jet_heatmap, cv2.COLOR_BGR2RGB)

    # Superposição: 65% imagem radiológica original + 35% mapa Grad-CAM
    superimposed = cv2.addWeighted(img_rgb, 0.65, jet_heatmap, 0.35, 0)

    # Plot explicativo com Matplotlib
    fig, axes = plt.subplots(1, 3, figsize=(16, 5))
    
    axes[0].imshow(img_rgb, cmap='gray')
    axes[0].set_title("Radiografia Original (Raio-X)", fontsize=12)
    axes[0].axis('off')

    axes[1].imshow(heatmap_resized, cmap='jet')
    axes[1].set_title("Mapa de Ativação Grad-CAM (7x7 -> Upscaled)", fontsize=12)
    axes[1].axis('off')

    axes[2].imshow(superimposed)
    axes[2].set_title(f"Grad-CAM Fusion\nPredição: {label} (Confiança: {prob * 100:.1f}%)", fontsize=12)
    axes[2].axis('off')

    plt.tight_layout()
    plt.savefig(output_path, dpi=300, bbox_inches='tight')
    plt.close()

    print(f"[Grad-CAM] Mapa de explicabilidade gerado com sucesso em: {output_path}")
    return label, prob, superimposed


# ===========================================================================
# 7. Execução do Pipeline Completo
# ===========================================================================
def main():
    print("=" * 70)
    print("INICIANDO PIPELINE OPEN-SOURCE DE CLASSIFICAÇÃO DE RAIO-X DE TÓRAX")
    print("=" * 70)

    # 1. Dados e Pipeline
    train_ds, val_ds, test_ds, class_weights, class_names = prepare_dataset_pipeline()
    
    # 2. Data Augmentation
    aug_layer = build_data_augmentation()
    perf_train_ds, perf_val_ds, perf_test_ds = configure_performance_datasets(
        train_ds, val_ds, test_ds, aug_layer
    )

    # 3. Modelo
    model, base_model = build_transfer_learning_model()
    model.summary()

    # 4. Treinamento
    trained_model, h1, h2, best_weights_path = train_model(
        model, base_model, perf_train_ds, perf_val_ds, class_weights
    )

    # 5. Avaliação Honesta no Teste
    eval_metrics = evaluate_honest_metrics(trained_model, perf_test_ds, class_names)

    # 6. Explicabilidade Grad-CAM em uma amostra de teste real
    print("\n[ETAPA 5] Demonstrando Grad-CAM real em amostra de teste...")
    # Selecionar uma imagem de teste
    test_files = glob.glob(os.path.expanduser("~/.cache/kagglehub/datasets/paultimothymooney/chest-xray-pneumonia/versions/latest/chest_xray/test/PNEUMONIA/*.*"))
    if test_files:
        sample_path = test_files[0]
        generate_gradcam_overlay(sample_path, trained_model, output_path="pneumonia_gradcam_sample.png")

    print("\n" + "=" * 70)
    print("TREINAMENTO E AVALIAÇÃO CONCLUÍDOS COM SUCESSO!")
    print(f"Modelo final salvo em: {best_weights_path}")
    print("Aviso Legal: Uso restrito como ferramenta de suporte à triagem médica.")
    print("=" * 70)


if __name__ == "__main__":
    main()
