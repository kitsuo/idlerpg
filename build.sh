#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.blood/bin:$PATH"

echo "[1/4] blood check"
blood check

echo "[2/4] blood test"
blood test

echo "[3/4] blood lint"
blood lint

echo "[4/4] blood build -> web/game.wasm (wasm32-unknown-unknown)"
mkdir -p web
blood build valbrume.root --emit cdylib --target wasm32-unknown-unknown --opt 2 -o web/game.wasm

ls -lh web/game.wasm
echo "Build terminé avec succès."
