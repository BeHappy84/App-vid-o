#!/usr/bin/env bash
# Mise à jour automatique main → VPS : décisions PURES et réglages épinglés (chargé avec
# `source` par auto-update.sh et auto-update-setup.sh ; testé par web/src/lib/deploy-scripts.test.ts).
# Aucune fonction ici ne touche au système, sauf les deux qui écrivent le fichier d'échecs.

# Node.js utilisé pour construire l'interface sur le VPS : version ÉPINGLÉE, sommes SHA-256
# relevées dans https://nodejs.org/dist/v24.24.0/SHASUMS256.txt le 18/12/2026.
# shellcheck disable=SC2034 # utilisées par les scripts qui chargent ce fichier
NODE_VERSION="24.24.0"
NODE_SHA256_X64="e18f625c59096773a08eabc889e41a9b44a265478ca3ad36441b66f8216dde17"
NODE_SHA256_ARM64="1d72b6c0f94bed300f455af7a57c373b1b899cf6768c51176b336a200db5de31"
NODE_DOWNLOAD_BASE="${NODE_DOWNLOAD_BASE:-https://nodejs.org/dist}"

# Clé SSH publique de github.com (ed25519), épinglée : la connexion échoue si on parle à un
# autre serveur. Empreinte annoncée par GitHub : SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU
# (à comparer sur https://docs.github.com/fr/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints).
# shellcheck disable=SC2034
GITHUB_KNOWN_HOST="github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl"

# Nombre d'essais pour un même commit avant de l'abandonner (consigne de Nathan : 2).
# shellcheck disable=SC2034
MAX_ATTEMPTS="${KINE_UPDATE_MAX_ATTEMPTS:-2}"

# Identifiant de commit complet (40 caractères hexadécimaux) ?
is_commit_sha() {
	[[ "${1:-}" =~ ^[0-9a-f]{40}$ ]]
}

# update_decision DÉPLOYÉ DISTANT ÉCHECS MAX → affiche une décision :
#   up-to-date  le commit distant est déjà en ligne : rien à faire ;
#   gave-up     ce commit a déjà échoué MAX fois : on ne le retente plus ;
#   deploy      construire et mettre en ligne.
# Renvoie 1 (et n'affiche rien) si le commit distant est invalide.
update_decision() {
	local deployed="$1" remote="$2" failures="$3" max="$4"
	is_commit_sha "$remote" || return 1
	if [[ "$deployed" == "$remote" ]]; then
		echo up-to-date
	elif ((failures >= max)); then
		echo gave-up
	else
		echo deploy
	fi
}

# failure_count FICHIER COMMIT → nombre d'échecs déjà notés pour ce commit (0 sinon).
# Le fichier ne contient qu'une ligne « <commit> <nombre> » : seul le dernier commit compte.
failure_count() {
	local file="$1" sha="$2" saved_sha saved_count
	[[ -f "$file" ]] || {
		echo 0
		return 0
	}
	read -r saved_sha saved_count <"$file" || true
	if [[ "$saved_sha" == "$sha" && "$saved_count" =~ ^[0-9]+$ ]]; then
		echo "$saved_count"
	else
		echo 0
	fi
}

# record_failure FICHIER COMMIT : un échec de plus pour ce commit (écriture atomique).
record_failure() {
	local file="$1" sha="$2" count
	count="$(failure_count "$file" "$sha")"
	printf '%s %s\n' "$sha" "$((count + 1))" >"$file.tmp"
	mv -f "$file.tmp" "$file"
}

# deployed_commit DOSSIER_APP FICHIER_NOTE → commit en ligne :
#   1. current/COMMIT (écrit dans chaque archive depuis le 18/12/2026) ;
#   2. sinon la note prise à la mise en place (« <version> <commit> »), seulement si la version
#      en ligne est toujours celle de la note (déploiement fait avant l'arrivée de COMMIT) ;
#   3. sinon « aucun » (la mise à jour suivante remettra main en ligne : sans risque).
deployed_commit() {
	local app="$1" note="$2" saved_release saved_sha current
	if [[ -f "$app/current/COMMIT" ]]; then
		tr -d '[:space:]' <"$app/current/COMMIT"
		echo
		return 0
	fi
	current="$(readlink "$app/current" 2>/dev/null || true)"
	if [[ -n "$current" && -f "$note" ]]; then
		read -r saved_release saved_sha <"$note" || true
		if [[ "$saved_release" == "$current" ]] && is_commit_sha "$saved_sha"; then
			echo "$saved_sha"
			return 0
		fi
	fi
	echo aucun
}

# clear_failures FICHIER : après un succès.
clear_failures() {
	rm -f "$1"
}

# app_version EPOCH COMMIT → « AAAAMMJJHHMMSS-abcdef1 » (date du commit en UTC), même règle
# que web/scripts/app-version.mjs (une même version pour un même commit, où qu'il soit construit).
app_version() {
	local epoch="$1" sha="$2"
	[[ "$epoch" =~ ^[0-9]+$ ]] && is_commit_sha "$sha" || return 1
	printf '%s-%s\n' "$(TZ=UTC date -u -d "@$epoch" '+%Y%m%d%H%M%S')" "${sha:0:7}"
}

# node_sha256 ARCH(uname -m) → somme attendue du paquet Node épinglé (vide si non géré).
node_sha256() {
	case "$1" in
	x86_64 | amd64) echo "$NODE_SHA256_X64" ;;
	aarch64 | arm64) echo "$NODE_SHA256_ARM64" ;;
	*) echo "" ;;
	esac
}

# node_arch ARCH(uname -m) → nom utilisé par nodejs.org.
node_arch() {
	case "$1" in
	x86_64 | amd64) echo x64 ;;
	aarch64 | arm64) echo arm64 ;;
	*) echo "" ;;
	esac
}

# safe_tree DOSSIER : vrai si le dossier ne contient que des fichiers et des dossiers ordinaires
# (ni lien symbolique, ni fichier spécial). Le résultat du build vient d'un utilisateur sans
# droits : root ne le recopie que s'il est sain.
safe_tree() {
	local dir="$1" odd
	[[ -d "$dir" && ! -L "$dir" ]] || return 1
	odd="$(find "$dir" ! -type f ! -type d -print -quit)"
	[[ -z "$odd" ]]
}

# --- État de la dernière mise à jour, lu par l'espace kiné (C12, 20/12/2026) ------------------
# Fichier NON secret : commits, nombre d'essais, date et une cause COURTE choisie dans une liste
# fermée (jamais un chemin, un message brut ou une ligne du journal). Lu par
# pb_hooks/update_status.pb.js (kinés connectés seulement), qui revérifie chaque champ.

# public_cause MESSAGE → build | assemblage | demarrage | preparation
public_cause() {
	case "${1:-}" in
	*"du build"*) echo build ;;
	*assemblage*) echo assemblage ;;
	*apply-release*) echo demarrage ;;
	*) echo preparation ;;
	esac
}

# update_status_json COMMIT_REFUSÉ COMMIT_EN_LIGNE ESSAIS MAX DATE_ISO CAUSE → JSON sur la sortie.
# Renvoie 1 si une valeur n'a pas le format attendu (rien n'est alors écrit).
update_status_json() {
	local failed="$1" online="$2" attempts="$3" max="$4" at="$5" cause="$6"
	is_commit_sha "$failed" || return 1
	is_commit_sha "$online" || online=""
	[[ "$attempts" =~ ^[0-9]{1,3}$ && "$max" =~ ^[0-9]{1,3}$ ]] || return 1
	[[ "$at" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$ ]] || return 1
	[[ "$cause" =~ ^(build|assemblage|demarrage|preparation)$ ]] || return 1
	printf '{"state":"failed","failedCommit":"%s","onlineCommit":"%s","attempts":%d,"maxAttempts":%d,"failedAt":"%s","cause":"%s"}\n' \
		"$failed" "$online" "$attempts" "$max" "$at" "$cause"
}

# write_update_status FICHIER COMMIT_REFUSÉ COMMIT_EN_LIGNE ESSAIS MAX MESSAGE : écriture
# atomique, lisible par tous (0644, dossier 0755). Un échec d'écriture n'arrête rien.
write_update_status() {
	local file="$1" json
	json="$(update_status_json "$2" "$3" "$4" "$5" "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$(public_cause "$6")")" ||
		return 0
	mkdir -p "$(dirname "$file")" && chmod 0755 "$(dirname "$file")" || return 0
	printf '%s\n' "$json" >"$file.tmp" && chmod 0644 "$file.tmp" && mv -f "$file.tmp" "$file" || true
}
