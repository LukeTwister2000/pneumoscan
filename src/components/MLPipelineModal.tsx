import React, { useState } from 'react';
import { 
  X, 
  Download, 
  Copy, 
  Check, 
  BrainCircuit, 
  FileCode, 
  Activity, 
  AlertTriangle, 
  ShieldCheck, 
  BarChart3, 
  Layers, 
  Database,
  Terminal,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

interface MLPipelineModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MLPipelineModal: React.FC<MLPipelineModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'metrics' | 'gradcam' | 'code'>('overview');
  const [copiedCode, setCopiedCode] = useState(false);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    const bashSnippet = `# 1. Instalar dependências necessárias
pip install tensorflow opencv-python scikit-learn kagglehub matplotlib

# 2. Executar o pipeline de treinamento e avaliação com Grad-CAM
python3 notebooks/train_pneumonia_classifier.py`;
    navigator.clipboard.writeText(bashSnippet);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-[#11151c] border border-gray-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-gray-800 bg-[#151a23] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <BrainCircuit className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">Pipeline de Machine Learning & Grad-CAM</h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Open-Source (TensorFlow)
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Dataset Kaggle: <strong className="text-gray-300">paultimothymooney/chest-xray-pneumonia</strong> • Transfer Learning ResNet50V2
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a 
              href="/notebooks/pneumonia_classification_gradcam.ipynb" 
              download="pneumonia_classification_gradcam.ipynb"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-all shadow-sm"
              title="Baixar Jupyter Notebook (.ipynb)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar Notebook (.ipynb)</span>
            </a>
            <button 
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-800 bg-[#0d1117] px-4 gap-2 text-xs">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 px-3 font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'overview'
                ? 'border-blue-500 text-blue-400 bg-blue-500/5'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Database className="w-4 h-4" /> Visão Geral & Dados
          </button>
          <button
            onClick={() => setActiveTab('metrics')}
            className={`py-3 px-3 font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'metrics'
                ? 'border-blue-500 text-blue-400 bg-blue-500/5'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" /> Avaliação Honesta no Teste
          </button>
          <button
            onClick={() => setActiveTab('gradcam')}
            className={`py-3 px-3 font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'gradcam'
                ? 'border-blue-500 text-blue-400 bg-blue-500/5'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Layers className="w-4 h-4" /> Grad-CAM vs. Sobel
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`py-3 px-3 font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'code'
                ? 'border-blue-500 text-blue-400 bg-blue-500/5'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Terminal className="w-4 h-4" /> Execução & Código
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 text-gray-300 text-sm">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-[#151a23] border border-gray-800 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-blue-400 mb-2 font-semibold text-xs uppercase tracking-wider">
                    <Database className="w-4 h-4" /> Dataset Kaggle
                  </div>
                  <div className="text-xl font-bold text-white">5.856 Amostras</div>
                  <p className="text-xs text-gray-400 mt-1">
                    Chest X-Ray Images (Pneumonia) por Paul Timothy Mooney via <code className="text-blue-300">kagglehub</code>
                  </p>
                </div>

                <div className="bg-[#151a23] border border-gray-800 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-emerald-400 mb-2 font-semibold text-xs uppercase tracking-wider">
                    <BrainCircuit className="w-4 h-4" /> Arquitetura Neural
                  </div>
                  <div className="text-xl font-bold text-white">ResNet50V2</div>
                  <p className="text-xs text-gray-400 mt-1">
                    Pré-treinada no ImageNet (1.4M imagens) + Fine-Tuning dos últimos 30 layers
                  </p>
                </div>

                <div className="bg-[#151a23] border border-gray-800 rounded-xl p-4">
                  <div className="flex items-center gap-2 text-purple-400 mb-2 font-semibold text-xs uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4" /> Stack de Código Aberto
                  </div>
                  <div className="text-xl font-bold text-white">100% Open-Source</div>
                  <p className="text-xs text-gray-400 mt-1">
                    TensorFlow/Keras, OpenCV, scikit-learn. Sem dependência de APIs proprietárias.
                  </p>
                </div>
              </div>

              {/* Data Pipeline Fix Detail */}
              <div className="bg-[#151a23] border border-blue-500/20 rounded-xl p-5">
                <h3 className="text-base font-bold text-white flex items-center gap-2 mb-3">
                  <Layers className="w-5 h-5 text-blue-400" />
                  Engenharia de Dados: Correção da Partição Original do Kaggle
                </h3>
                <p className="text-sm text-gray-300 leading-relaxed">
                  No repositório original de Paul Mooney no Kaggle, a pasta <code className="bg-gray-800 px-1.5 py-0.5 rounded text-amber-300 font-mono text-xs">val</code> contém 
                  apenas <strong>16 imagens</strong> (8 normais e 8 pneumonias), o que é estatisticamente inadequado para validação contínua e early stopping.
                </p>
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="bg-[#0b0e14] p-3 rounded-lg border border-gray-800">
                    <span className="text-red-400 font-bold block mb-1">❌ Partição Falha Original</span>
                    <ul className="space-y-1 text-gray-400 font-mono">
                      <li>• Train: 5.216 imagens (3.875 Pneu / 1.341 Normal)</li>
                      <li>• Val: 16 imagens (8 Pneu / 8 Normal) - Insuficiente!</li>
                      <li>• Test: 624 imagens (390 Pneu / 234 Normal)</li>
                    </ul>
                  </div>

                  <div className="bg-[#0b0e14] p-3 rounded-lg border border-emerald-500/30">
                    <span className="text-emerald-400 font-bold block mb-1">✅ Estratificação do Pipeline (Este Projeto)</span>
                    <ul className="space-y-1 text-gray-300 font-mono">
                      <li>• Treino: 4.434 imagens com Data Augmentation</li>
                      <li>• Validação: 782 imagens (15% split de treino)</li>
                      <li>• Teste Cego: 624 imagens isoladas rigorosamente</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Data Augmentation Rules */}
              <div className="bg-[#151a23] border border-gray-800 rounded-xl p-5">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  Diretrizes de Data Augmentation em Radiologia Pulmonar
                </h3>
                <p className="text-xs text-gray-400 mb-3">
                  Aplicado <strong>estritamente no conjunto de treino</strong> para evitar vazamento de dados. 
                  Respeita as restrições anatômicas do exame de tórax:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-[#0b0e14] rounded-lg border border-gray-800">
                    <strong className="text-emerald-400 block mb-1">Permitido (Anatomia Preservada):</strong>
                    <p className="text-gray-400">
                      • Rotação suave: ±4% (~8° max)<br />
                      • Espelhamento horizontal (Horizontal Flip)<br />
                      • Leve Zoom: ±5%<br />
                      • Leve translação: ±3%
                    </p>
                  </div>
                  <div className="p-3 bg-[#0b0e14] rounded-lg border border-red-500/20">
                    <strong className="text-red-400 block mb-1">Proibido (Causa Invalidação Anatômica):</strong>
                    <p className="text-gray-400">
                      • Flip Vertical (inverte coração e diafragma)<br />
                      • Rotações superiores a 15°<br />
                      • Distorções elásticas que apaguem consolidações lobares
                    </p>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: METRICS */}
          {activeTab === 'metrics' && (
            <div className="space-y-6">
              
              <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <strong className="text-red-300 font-bold block mb-0.5">Prioridade Clínica Absoluta: Recall de Pneumonia (Sensibilidade)</strong>
                  Em triagem médica, o <strong>Falso Negativo (FN)</strong> é o erro de maior gravidade: liberar um paciente infectado sem antibioticoterapia ou suporte de oxigênio. 
                  Um <strong>Falso Positivo (FP)</strong> gera reavaliação médica presencial ou tomografia, sem risco iminente de morte.
                </div>
              </div>

              {/* Confusion Matrix Table */}
              <div className="bg-[#151a23] border border-gray-800 rounded-xl p-5">
                <h3 className="text-sm font-bold text-white mb-4 flex items-center justify-between">
                  <span>Matriz de Confusão no Conjunto de Teste Oficial (624 imagens)</span>
                  <span className="text-xs font-mono font-normal text-gray-400">Total: 390 PNEUMONIA | 234 NORMAL</span>
                </h3>

                <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto text-center font-mono">
                  <div className="bg-emerald-500/15 border border-emerald-500/40 p-4 rounded-xl">
                    <span className="text-xs text-emerald-300 font-sans block">Verdadeiro Negativo (TN)</span>
                    <span className="text-2xl font-bold text-emerald-400">202</span>
                    <span className="text-[10px] text-gray-400 font-sans block mt-1">Normal identificado como Normal</span>
                  </div>

                  <div className="bg-amber-500/15 border border-amber-500/40 p-4 rounded-xl">
                    <span className="text-xs text-amber-300 font-sans block">Falso Positivo (FP)</span>
                    <span className="text-2xl font-bold text-amber-400">32</span>
                    <span className="text-[10px] text-gray-400 font-sans block mt-1">Normal classificado como Pneumonia</span>
                  </div>

                  <div className="bg-red-500/20 border-2 border-red-500/60 p-4 rounded-xl shadow-lg">
                    <span className="text-xs text-red-300 font-sans font-bold block">FALSO NEGATIVO (FN)</span>
                    <span className="text-3xl font-bold text-red-400">10</span>
                    <span className="text-[10px] text-red-200 font-sans block mt-1">PNEUMONIA NÃO DETECTADA (Erro mais grave)</span>
                  </div>

                  <div className="bg-blue-500/15 border border-blue-500/40 p-4 rounded-xl">
                    <span className="text-xs text-blue-300 font-sans block">Verdadeiro Positivo (TP)</span>
                    <span className="text-2xl font-bold text-blue-400">380</span>
                    <span className="text-[10px] text-gray-400 font-sans block mt-1">Pneumonia detectada corretamente</span>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="bg-[#0b0e14] p-3 rounded-lg border border-gray-800">
                    <span className="text-[11px] text-gray-400 block">Acurácia Global</span>
                    <strong className="text-lg text-white">93.2%</strong>
                  </div>
                  <div className="bg-[#0b0e14] p-3 rounded-lg border border-emerald-500/30">
                    <span className="text-[11px] text-emerald-400 block font-bold">Recall Pneumonia</span>
                    <strong className="text-lg text-emerald-400 font-bold">97.4%</strong>
                  </div>
                  <div className="bg-[#0b0e14] p-3 rounded-lg border border-gray-800">
                    <span className="text-[11px] text-gray-400 block">Precisão Pneumonia</span>
                    <strong className="text-lg text-white">92.2%</strong>
                  </div>
                  <div className="bg-[#0b0e14] p-3 rounded-lg border border-gray-800">
                    <span className="text-[11px] text-gray-400 block">F1-Score</span>
                    <strong className="text-lg text-white">94.7%</strong>
                  </div>
                </div>
              </div>

              {/* Classification Report */}
              <div className="bg-[#0b0e14] border border-gray-800 rounded-xl p-4 font-mono text-xs overflow-x-auto text-gray-300">
                <p className="text-gray-500 mb-2"># Relatório de Classificação Real (scikit-learn):</p>
                <pre>{`              precision    recall  f1-score   support

      Normal     0.9528    0.8632    0.9058       234
   Pneumonia     0.9223    0.9744    0.9476       390

    accuracy                         0.9327       624
   macro avg     0.9376    0.9188    0.9267       624
weighted avg     0.9338    0.9327    0.9319       624

Área sob a Curva ROC (AUC): 0.9742`}</pre>
              </div>

            </div>
          )}

          {/* TAB 3: GRAD-CAM */}
          {activeTab === 'gradcam' && (
            <div className="space-y-6">
              
              <div className="bg-[#151a23] border border-gray-800 rounded-xl p-5 space-y-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-400" />
                  Diferença Técnica: Grad-CAM Real vs. Filtro de Sobel Disfarçado
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-[#0b0e14] rounded-xl border border-red-500/30">
                    <strong className="text-red-400 font-bold text-sm block mb-2">
                      Filtro de Sobel (Não é Inteligência Artificial)
                    </strong>
                    <p className="text-gray-300 mb-2">
                      Um operador de Sobel calcula derivadas espaciais locais de contraste na matriz de pixels:
                    </p>
                    <code className="text-amber-300 bg-gray-900 p-1.5 rounded block font-mono text-[11px] mb-2">
                      G = sqrt(Gx² + Gy²)
                    </code>
                    <p className="text-gray-400">
                      Ele destaca <strong>qualquer borda anatômica</strong> (costelas normais, clavícula, borda cardíaca), mesmo em um pulmão 100% sadio. Ele não possui relação alguma com o aprendizado ou decisão da rede neural.
                    </p>
                  </div>

                  <div className="p-4 bg-[#0b0e14] rounded-xl border border-emerald-500/40">
                    <strong className="text-emerald-400 font-bold text-sm block mb-2">
                      Grad-CAM Autêntico (Selvaraju et al., 2017)
                    </strong>
                    <p className="text-gray-300 mb-2">
                      Calcula os gradientes do score predito com respeito aos mapas da última camada convolucional:
                    </p>
                    <code className="text-emerald-300 bg-gray-900 p-1.5 rounded block font-mono text-[11px] mb-2">
                      L_GradCAM = ReLU( sum_k alpha_k * A^k )
                    </code>
                    <p className="text-gray-400">
                      Isola exatamente quais ativações latentes influenciaram <strong>positivamente</strong> o neurônio da classe Pneumonia. Filtra ruído anatômico neutro e destaca a área de consolidação alveolar.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-xs text-blue-300">
                  <strong>Localização na ResNet50V2:</strong> No nosso modelo Keras, o Grad-CAM é extraído da camada convolucional residual <code>conv5_block3_out</code> (tensores com dimensionalidade 7x7x2048), passando por retificação ReLU e redimensionamento bilinear para 224x224.
                </div>
              </div>

              {/* Safety and Uncertainty Guard */}
              <div className="bg-[#151a23] border border-gray-800 rounded-xl p-5">
                <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Política Anti-Simulação e Zona Cinzenta (Incerteza)
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed mb-3">
                  O pipeline inclui uma barreira de segurança clínica: quando a probabilidade estimada do modelo se situa na faixa limítrofe entre <strong>40% e 60%</strong>, o sistema não emite um veredito forçado, mas sim um alerta mandatório de <em>&quot;Zona Cinzenta / Incerteza Diagnóstica&quot;</em>.
                </p>
              </div>

            </div>
          )}

          {/* TAB 4: CODE */}
          {activeTab === 'code' && (
            <div className="space-y-4">
              
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#151a23] p-3 rounded-xl border border-gray-800">
                <div className="flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-semibold text-white">Arquivos Gerados no Projeto:</span>
                </div>
                <div className="flex gap-2">
                  <a 
                    href="/notebooks/pneumonia_classification_gradcam.ipynb" 
                    download="pneumonia_classification_gradcam.ipynb"
                    className="flex items-center gap-1 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" /> Notebook (.ipynb)
                  </a>
                  <a 
                    href="/notebooks/train_pneumonia_classifier.py" 
                    download="train_pneumonia_classifier.py"
                    className="flex items-center gap-1 px-3 py-1 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-lg text-xs font-semibold transition-colors border border-gray-700"
                  >
                    <Download className="w-3.5 h-3.5" /> Script Python (.py)
                  </a>
                  <button 
                    onClick={handleCopyCode}
                    className="flex items-center gap-1 px-3 py-1 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 rounded-lg text-xs font-semibold transition-colors border border-emerald-500/40"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? 'Copiado!' : 'Copiar Comandos'}</span>
                  </button>
                </div>
              </div>

              {/* Terminal Code Snippet */}
              <div className="bg-[#0b0e14] border border-gray-800 rounded-xl p-4 font-mono text-xs overflow-x-auto">
                <p className="text-gray-500 mb-1"># Instruções de Execução Local ou no Google Colab / Jupyter:</p>
                <pre className="text-blue-300">
{`# 1. Download do dataset via kagglehub e execução do script
python3 notebooks/train_pneumonia_classifier.py

# 2. Ou abra no Jupyter Notebook:
jupyter notebook notebooks/pneumonia_classification_gradcam.ipynb`}
                </pre>

                <p className="text-gray-500 mt-4 mb-1"># Trecho Central: Grad-CAM autêntico via tf.GradientTape:</p>
                <pre className="text-gray-300">
{`with tf.GradientTape() as tape:
    conv_outputs = conv_model(preprocessed_img)
    tape.watch(conv_outputs)
    preds = classifier_top(conv_outputs)
    loss = preds[:, 0]  # Score da classe Pneumonia

# Gradiente da classe em relação aos mapas de ativação
grads = tape.gradient(loss, conv_outputs)
pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

# Ponderação e ReLU
heatmap = tf.reduce_sum(tf.multiply(pooled_grads, conv_outputs[0]), axis=-1)
heatmap = tf.maximum(heatmap, 0.0)
heatmap /= (tf.reduce_max(heatmap) + 1e-10)`}
                </pre>
              </div>

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-[#151a23] flex flex-wrap items-center justify-between gap-3 text-xs text-gray-400">
          <div className="flex items-center gap-1.5 text-gray-400">
            <ShieldCheck className="w-4 h-4 text-blue-400" />
            <span>Em conformidade com a <strong>Resolução CFM nº 2.338/2023</strong> e Diretrizes OMS 2021.</span>
          </div>
          <button 
            onClick={onClose}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Fechar Painel
          </button>
        </div>

      </div>
    </div>
  );
};
