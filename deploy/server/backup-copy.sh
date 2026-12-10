#!/usr/bin/env bash
# Copie quotidienne (timer systemd, 4 h) de la dernière sauvegarde intégrée de PocketBase
# (faite à 3 h dans data/backups) vers backups/daily, HORS du dossier de données.
# Les 7 plus récentes sont gardées. Lancé par l'utilisateur kineapp.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/server/lib.sh
source "$HERE/lib.sh"

SRC="$APP_DIR/data/backups"
DEST="$APP_DIR/backups/daily"
mkdir -p "$DEST"

latest="$(find "$SRC" -maxdepth 1 -name '*.zip' -printf '%T@ %p\n' 2>/dev/null | sort -rn | sed -n 1p | cut -d' ' -f2-)"
if [[ -z "$latest" ]]; then
	warn "Aucune sauvegarde PocketBase pour l'instant (la première est faite à 3 h)."
	exit 0
fi

name="$(date '+%Y%m%d')-$(basename "$latest")"
if [[ -f "$DEST/$name" ]]; then
	ok "Déjà copiée : $name"
else
	cp "$latest" "$DEST/.$name.part"
	# Vérifie que la copie est identique avant de la valider.
	[[ "$(sha256sum <"$latest")" == "$(sha256sum <"$DEST/.$name.part")" ]] ||
		die "Copie corrompue : $name"
	mv "$DEST/.$name.part" "$DEST/$name"
	ok "Sauvegarde copiée : $DEST/$name"
fi
keep_newest "$DEST" 7
