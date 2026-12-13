#!/usr/bin/env bash
# Descarga los archivos de la voz automática de Papá Noel en ./voz/
# (opcional: sin esta carpeta la app los baja de internet al usarla).
# Para que la app los use, servila con un servidor web, por ejemplo:
#   python3 -m http.server 8000   y abrí http://localhost:8000
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p voz
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

echo "Fonetizador (espeak-ng)…"
curl -fsSL https://registry.npmjs.org/@diffusionstudio/piper-wasm/-/piper-wasm-1.0.0.tgz | tar xz -C "$tmp"
cp "$tmp"/package/build/piper_phonemize.{js,wasm,data} voz/

echo "ONNX Runtime Web…"
curl -fsSL https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.18.0.tgz | tar xz -C "$tmp"
cp "$tmp"/package/dist/ort.wasm.min.js "$tmp"/package/dist/ort-wasm-simd.wasm voz/

echo "Modelo de voz es_MX-ald-medium (63 MB)…"
base=https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/es/es_MX/ald/medium/es_MX-ald-medium.onnx
curl -fsSL -o voz/modelo.json "$base.json"
curl -fsSL -o "$tmp/modelo.onnx" "$base"
# En dos partes de menos de 32 MB (límite de algunos servidores).
split -b 31m -d -a 1 "$tmp/modelo.onnx" voz/modelo-
mv voz/modelo-0 voz/modelo-0.bin
mv voz/modelo-1 voz/modelo-1.bin

ls -la voz
echo "Listo."
