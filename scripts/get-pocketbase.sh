#!/usr/bin/env bash
# Télécharge la version de PocketBase épinglée dans pb/VERSION (Linux / macOS).
# Usage : ./scripts/get-pocketbase.sh            (depuis la racine du dépôt)
#
# Étapes : détection du système et du processeur → téléchargement du zip et du fichier
# de sommes de contrôle → vérification SHA-256 (le fichier n'a pas été altéré) → extraction
# du binaire dans pb/.
#
# PB_DOWNLOAD_BASE permet de changer d'hébergement sans modifier le script
# (PocketBase a quitté GitHub après la v0.40.6, voir docs/JOURNAL.md).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PB_DIR="$ROOT/pb"
VERSION="$(tr -d '[:space:]' < "$PB_DIR/VERSION")"
BASE="${PB_DOWNLOAD_BASE:-https://github.com/pocketbase/pocketbase/releases/download}"

case "$(uname -s)" in
  Linux) OS=linux ;;
  Darwin) OS=darwin ;;
  *) echo "Système non géré : $(uname -s). Sous Windows, utilise scripts/get-pocketbase.ps1." >&2; exit 1 ;;
esac

case "$(uname -m)" in
  x86_64 | amd64) ARCH=amd64 ;;
  aarch64 | arm64) ARCH=arm64 ;;
  armv7l) ARCH=armv7 ;;
  *) echo "Processeur non géré : $(uname -m)" >&2; exit 1 ;;
esac

ZIP="pocketbase_${VERSION}_${OS}_${ARCH}.zip"

if [[ -x "$PB_DIR/pocketbase" ]] && "$PB_DIR/pocketbase" --version 2>/dev/null | grep -q "$VERSION"; then
  echo "PocketBase $VERSION est déjà installé dans pb/."
  exit 0
fi

for tool in curl unzip; do
  command -v "$tool" >/dev/null || { echo "Outil manquant : $tool" >&2; exit 1; }
done

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "Téléchargement de PocketBase $VERSION ($OS/$ARCH)…"
curl -fL --retry 3 -o "$TMP/$ZIP" "$BASE/v$VERSION/$ZIP"
curl -fL --retry 3 -o "$TMP/checksums.txt" "$BASE/v$VERSION/checksums.txt"

echo "Vérification de la somme de contrôle SHA-256…"
EXPECTED="$(awk -v f="$ZIP" '$2 == f || $2 == "*"f { print $1 }' "$TMP/checksums.txt")"
[[ -n "$EXPECTED" ]] || { echo "Somme de contrôle introuvable pour $ZIP" >&2; exit 1; }
if command -v sha256sum >/dev/null; then
  ACTUAL="$(sha256sum "$TMP/$ZIP" | awk '{print $1}')"
else
  ACTUAL="$(shasum -a 256 "$TMP/$ZIP" | awk '{print $1}')"
fi
[[ "$EXPECTED" == "$ACTUAL" ]] || { echo "Somme de contrôle INVALIDE : fichier corrompu ou modifié." >&2; exit 1; }

unzip -o -q "$TMP/$ZIP" pocketbase -d "$PB_DIR"
chmod +x "$PB_DIR/pocketbase"
echo "OK : $("$PB_DIR/pocketbase" --version) installé dans pb/."
