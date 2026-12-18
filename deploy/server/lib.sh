#!/usr/bin/env bash
# Fonctions communes aux scripts serveur de KinéSuivi (chargé avec `source`).
#
# Règle d'or (cahier des charges, section 12) : rien ne se fait sur le VPS sans l'accord de
# Nathan. Chaque action qui modifie le système passe par `step` : la commande exacte est
# affichée, puis le script attend « o » pour l'exécuter.

APP_DIR="${KINE_APP_DIR:-/opt/kine-app}"
# shellcheck disable=SC2034 # utilisées par les scripts qui chargent ce fichier
APP_USER="${KINE_APP_USER:-kineapp}"
SERVICE="kine-app"
# Remplaçable pour les tests (faux systemctl, sans systemd).
SYSTEMCTL="${KINE_SYSTEMCTL:-systemctl}"
PB_DOWNLOAD_BASE="${PB_DOWNLOAD_BASE:-https://github.com/pocketbase/pocketbase/releases/download}"

if [[ -t 1 ]]; then
	BOLD=$'\e[1m'
	DIM=$'\e[2m'
	RED=$'\e[31m'
	GREEN=$'\e[32m'
	YELLOW=$'\e[33m'
	RESET=$'\e[0m'
else
	BOLD='' DIM='' RED='' GREEN='' YELLOW='' RESET=''
fi

info() { printf '%s\n' "$*"; }
ok() { printf '%s✓ %s%s\n' "$GREEN" "$*" "$RESET"; }
warn() { printf '%s⚠ %s%s\n' "$YELLOW" "$*" "$RESET" >&2; }
die() {
	printf '%s✗ %s%s\n' "$RED" "$*" "$RESET" >&2
	exit 1
}
title() { printf '\n%s== %s ==%s\n' "$BOLD" "$*" "$RESET"; }

# Réponse « o/oui » ? (KINE_ASSUME_YES=1 : réservé aux tests automatiques.)
confirm() {
	local question="$1" answer
	if [[ "${KINE_ASSUME_YES:-0}" == "1" ]]; then return 0; fi
	read -r -p "$question [o/N] " answer </dev/tty || return 1
	[[ "$answer" =~ ^([oO]|[oO][uU][iI]|[yY])$ ]]
}

# step "Description" commande arg… : affiche, demande l'accord, exécute.
# Renvoie 1 (sans quitter) si Nathan refuse : à l'appelant de décider.
step() {
	local description="$1"
	shift
	printf '\n%s→ %s%s\n' "$BOLD" "$description" "$RESET"
	printf '  %s$ %s%s\n' "$DIM" "$(printf '%q ' "$@")" "$RESET"
	if confirm "  Exécuter ?"; then
		"$@" || die "Échec de : $description"
	else
		warn "Étape sautée : $description"
		return 1
	fi
}

# random_password N : N caractères aléatoires [A-Za-z0-9].
# Pas de « tr </dev/urandom | head » : avec pipefail, la fermeture du tube par head
# tue tr (SIGPIPE, code 141) et fait échouer le script. On lit un bloc fini à la place.
random_password() {
	local length="$1" pool=""
	while ((${#pool} < length)); do
		pool+="$(head -c 4096 /dev/urandom | LC_ALL=C tr -dc 'A-Za-z0-9')"
	done
	printf '%s' "${pool:0:length}"
}

require_root() {
	[[ $EUID -eq 0 ]] || die "Lance ce script avec sudo."
}

# Architecture au format des fichiers PocketBase.
pb_arch() {
	case "$(uname -m)" in
	x86_64 | amd64) echo amd64 ;;
	aarch64 | arm64) echo arm64 ;;
	armv7l) echo armv7 ;;
	*) die "Processeur non géré : $(uname -m)" ;;
	esac
}

# Extraction d'un zip, avec unzip ou, à défaut, Python (souvent présent sur un serveur).
extract_zip() {
	local zip="$1" dest="$2"
	if command -v unzip >/dev/null; then
		unzip -o -q "$zip" -d "$dest"
	elif command -v python3 >/dev/null; then
		python3 -m zipfile -e "$zip" "$dest"
	else
		die "Ni unzip ni python3 : installe unzip (apt install unzip)."
	fi
}

# Télécharge PocketBase $1 et l'installe en $APP_DIR/bin/pocketbase-$1 (somme SHA-256 vérifiée).
install_pocketbase() {
	local version="$1" arch zip tmp expected actual
	local target="$APP_DIR/bin/pocketbase-$version"
	if [[ -x "$target" ]]; then
		ok "PocketBase $version déjà présent."
		return 0
	fi
	arch="$(pb_arch)"
	zip="pocketbase_${version}_linux_${arch}.zip"
	tmp="$(mktemp -d)"
	# shellcheck disable=SC2064 # on veut la valeur de $tmp maintenant
	trap "rm -rf '$tmp'" RETURN
	info "Téléchargement de $zip…"
	curl -fsSL --retry 3 -o "$tmp/$zip" "$PB_DOWNLOAD_BASE/v$version/$zip"
	curl -fsSL --retry 3 -o "$tmp/checksums.txt" "$PB_DOWNLOAD_BASE/v$version/checksums.txt"
	expected="$(awk -v f="$zip" '$2 == f || $2 == "*"f { print $1 }' "$tmp/checksums.txt")"
	actual="$(sha256sum "$tmp/$zip" | awk '{print $1}')"
	[[ -n "$expected" && "$expected" == "$actual" ]] ||
		die "Somme de contrôle invalide pour $zip : fichier corrompu ou modifié."
	extract_zip "$tmp/$zip" "$tmp/x"
	install -o root -g root -m 0755 "$tmp/x/pocketbase" "$target"
	ok "PocketBase $version installé ($target)."
}

# KinéSuivi déjà installé sur ce serveur ? (une version en ligne, ou le service kine-app)
# $1 : dossier des unités systemd (/etc/systemd/system par défaut).
is_installed() {
	local unit_dir="${1:-/etc/systemd/system}"
	[[ -e "$APP_DIR/current" || -f "$unit_dir/$SERVICE.service" ]]
}

# Lit /opt/kine-app/app.env (variables MODE, DOMAIN, PB_PORT…).
load_app_env() {
	[[ -f "$APP_DIR/app.env" ]] || die "$APP_DIR/app.env introuvable : lance d'abord install.sh."
	# shellcheck disable=SC1091
	set -a && source "$APP_DIR/app.env" && set +a
}

# Le serveur répond-il ? (mode direct : port 80 ; mode proxy : port local.)
health_check() {
	local code
	if [[ "${MODE:-}" == "direct" ]]; then
		# En mode direct, le port 80 redirige vers HTTPS : toute réponse HTTP prouve que
		# PocketBase tourne (le certificat peut prendre quelques secondes à arriver).
		# Si PocketBase n'écoute que sur PUBLIC_IP, 127.0.0.1 ne répond pas : on interroge cette IP.
		code="$(curl -s -o /dev/null -m 5 -w '%{http_code}' "http://${PUBLIC_IP:-127.0.0.1}:80/api/health" || true)"
		[[ "$code" != "000" && -n "$code" ]]
	else
		code="$(curl -s -o /dev/null -m 5 -w '%{http_code}' "http://127.0.0.1:${PB_PORT}/api/health" || true)"
		[[ "$code" == "200" ]]
	fi
}

wait_healthy() {
	local _
	for _ in $(seq 1 "${1:-30}"); do
		if "$SYSTEMCTL" is-active --quiet "$SERVICE" && health_check; then return 0; fi
		sleep 1
	done
	return 1
}

# Garde les N éléments les plus récents d'un dossier (tri par nom = par date).
keep_newest() {
	local dir="$1" keep="$2"
	[[ -d "$dir" ]] || return 0
	find "$dir" -mindepth 1 -maxdepth 1 -printf '%f\n' | sort -r | tail -n +"$((keep + 1))" |
		while read -r old; do rm -rf -- "${dir:?}/$old"; done
}
