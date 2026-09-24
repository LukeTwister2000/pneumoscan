"""
PneumoScan Connect - Script de Download dos Datasets Kaggle
Datasets Integrados:
1. paultimothymooney/chest-xray-pneumonia (Paul Timothy Mooney)
   - 5.863 radiografias pulmonares (Normal, Pneumonia Bacteriana e Viral)
2. alexsanderlindolfo/raio-x-de-doenas-pulmonares-completo (Alexsander Lindolfo)
   - 9.626 radiografias pulmonares (Normal: 3.791, Pneumonia: 2.985, Tuberculose: 2.850)
"""

import sys
import os

def download_datasets():
    print("=" * 70)
    print("🫁 PNEUMOSCAN AI - DOWNLOAD DE BASES RADIOLÓGICAS KAGGLE")
    print("1. Paul Timothy Mooney: chest-xray-pneumonia")
    print("2. Alexsander Lindolfo: raio-x-de-doenas-pulmonares-completo")
    print("=" * 70)

    try:
        import kagglehub
    except ImportError:
        print("[!] Biblioteca 'kagglehub' não encontrada no ambiente atual.")
        print("[>] Para instalar no seu ambiente Python local, execute:")
        print("    pip install kagglehub\n")
        sys.exit(1)

    # 1. Download Paul Timothy Mooney dataset
    print("[*] 1/2 Baixando dataset Paul Mooney (chest-xray-pneumonia)...")
    try:
        path_mooney = kagglehub.dataset_download("paultimothymooney/chest-xray-pneumonia")
        print(f"[✓] Paul Mooney Dataset baixado com sucesso: {path_mooney}")
    except Exception as e:
        print(f"[!] Erro no download do dataset Paul Mooney: {e}")
        path_mooney = None

    # 2. Download Alexsander Lindolfo dataset
    print("\n[*] 2/2 Baixando dataset Alexsander Lindolfo (raio-x-de-doenas-pulmonares-completo)...")
    try:
        path_lindolfo = kagglehub.dataset_download("alexsanderlindolfo/raio-x-de-doenas-pulmonares-completo")
        print(f"[✓] Alexsander Lindolfo Dataset baixado com sucesso: {path_lindolfo}")
    except Exception as e:
        print(f"[!] Erro no download do dataset Alexsander Lindolfo: {e}")
        path_lindolfo = None

    print("\n" + "=" * 70)
    print("Resumo dos caminhos dos datasets:")
    print(f"• Paul Mooney (Pneumonia/Normal): {path_mooney}")
    print(f"• Alexsander Lindolfo (Pneumonia/TB/Normal): {path_lindolfo}")
    print("=" * 70)

if __name__ == "__main__":
    download_datasets()
