#!/usr/bin/env bash
# Crée (ou réinitialise) le compte admin PocketBase du VPS avec un mot de passe fort généré.
# Le mot de passe est affiché UNE fois : range-le dans ton gestionnaire de mots de passe.
#
#   sudo /opt/kine-app/bin/create-admin.sh ton@email.fr
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=deploy/server/lib.sh
source "$HERE/lib.sh"

EMAIL="${1:-}"
require_root
[[ "$EMAIL" == *@*.* ]] || die "Donne une adresse e-mail : create-admin.sh ton@email.fr"
[[ -L "$APP_DIR/current" ]] || die "Déploie d'abord l'app (bash scripts/vps.sh deploy)."

# 28 caractères aléatoires (lettres + chiffres) : environ 166 bits.
PASSWORD="$(random_password 28)"

# Fonction séparée pour que la ligne affichée par « step » ne montre pas le mot de passe.
upsert_admin() {
	runuser -u "$APP_USER" -- "$APP_DIR/bin/pocketbase" superuser upsert "$EMAIL" "$PASSWORD" \
		--dir="$APP_DIR/data" --migrationsDir="$APP_DIR/current/pb_migrations" >/dev/null
}
step "Créer/réinitialiser le compte admin $EMAIL (via pocketbase superuser upsert)" upsert_admin || exit 1

load_app_env
title "Compte admin"
info "Adresse : https://$DOMAIN/_/"
info "E-mail  : $EMAIL"
info "Mot de passe (affiché une seule fois) : ${BOLD}$PASSWORD${RESET}"
