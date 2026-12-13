import os
from PIL import Image, ImageOps

# Configurações
PASTA_ALVO = "."  # "." percorre a pasta atual e subpastas (ex: assets/img)
LARGURA_MAXIMA = 1200
QUALIDADE_JPEG = 82
EXTENSOES = (".jpg", ".jpeg", ".png", ".webp")

def otimizar_imagens():
    total_antes = 0
    total_depois = 0
    arquivos_processados = 0

    for raiz, _, arquivos in os.walk(PASTA_ALVO):
        # Ignora pastas ocultas como .git
        if ".git" in raiz:
            continue

        for arquivo in arquivos:
            if not arquivo.lower().endswith(EXTENSOES):
                continue

            caminho = os.path.join(raiz, arquivo)
            tamanho_antes = os.path.getsize(caminho)
            total_antes += tamanho_antes

            try:
                with Image.open(caminho) as img:
                    # Corrige orientação automática (EXIF) de fotos tiradas no celular/câmera
                    img = ImageOps.exif_transpose(img)

                    # Redimensiona proporcionalmente se passar da largura máxima
                    if img.width > LARGURA_MAXIMA:
                        proporcao = LARGURA_MAXIMA / float(img.width)
                        nova_altura = int(float(img.height) * proporcao)
                        img = img.resize((LARGURA_MAXIMA, nova_altura), Image.Resampling.LANCZOS)

                    ext = os.path.splitext(arquivo)[1].lower()

                    if ext in (".jpg", ".jpeg"):
                        if img.mode in ("RGBA", "P"):
                            img = img.convert("RGB")
                        img.save(caminho, "JPEG", optimize=True, quality=QUALIDADE_JPEG)
                    elif ext == ".png":
                        img.save(caminho, "PNG", optimize=True)
                    elif ext == ".webp":
                        img.save(caminho, "WEBP", quality=QUALIDADE_JPEG, method=6)

                tamanho_depois = os.path.getsize(caminho)
                total_depois += tamanho_depois
                arquivos_processados += 1
                print(f"[OK] {arquivo}: {tamanho_antes/1024:.0f} KB -> {tamanho_depois/1024:.0f} KB")

            except Exception as e:
                print(f"[ERRO] {arquivo}: {e}")
                total_depois += tamanho_antes

    economia_mb = (total_antes - total_depois) / (1024 * 1024)
    print("\n--- Resumo ---")
    print(f"Imagens otimizadas: {arquivos_processados}")
    print(f"Tamanho inicial: {total_antes / (1024 * 1024):.2f} MB")
    print(f"Tamanho final:   {total_depois / (1024 * 1024):.2f} MB")
    print(f"Espaço reduzido: {economia_mb:.2f} MB")

if __name__ == "__main__":
    otimizar_imagens()