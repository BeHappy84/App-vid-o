#!/usr/bin/env bash
# Audit du VPS — LECTURE SEULE (cahier des charges, section 12, étape 1).
#
# Ce script n'écrit RIEN sur le serveur : pas de fichier, pas d'installation, pas de
# redémarrage. Il ne fait que lire l'état du système et afficher un rapport.
# Lancé depuis ton PC par `bash scripts/vps.sh audit` (le script est passé dans la commande SSH :
# il n'est même pas copié sur le serveur).
#
# Avec sudo, il voit en plus quels programmes écoutent sur quels ports.
set -uo pipefail

DOMAIN="${1:-}"
APP_DIR="/opt/kine-app"

section() { printf '\n===== %s =====\n' "$*"; }
have() { command -v "$1" >/dev/null 2>&1; }
run() {
	# Affiche la commande puis son résultat (sans jamais échouer le script).
	printf '$ %s\n' "$*"
	"$@" 2>&1 | sed 's/^/  /' || true
}

section "Système"
run date
run uname -a
[[ -r /etc/os-release ]] && run grep -E '^(PRETTY_NAME|VERSION_ID)=' /etc/os-release
run uptime
have nproc && run nproc
have free && run free -h
run df -h /
have timedatectl && run timedatectl show -p Timezone -p NTPSynchronized

section "Ports en écoute (TCP)"
if have ss; then
	run ss -tlnp
elif have netstat; then
	run netstat -tlnp
else
	echo "ni ss ni netstat"
fi

section "Services en cours"
if have systemctl; then
	run systemctl list-units --type=service --state=running --no-pager --no-legend
else
	echo "systemd absent (l'installation prévue a besoin de systemd)"
fi

section "Serveurs web / proxy"
for bin in nginx caddy apache2 httpd traefik haproxy; do
	if have "$bin"; then
		case "$bin" in
		nginx) run nginx -v ;;
		caddy) run caddy version ;;
		apache2 | httpd) run "$bin" -v ;;
		*) echo "$bin présent" ;;
		esac
	fi
done
[[ -d /etc/nginx/sites-enabled ]] && run ls -l /etc/nginx/sites-enabled
[[ -d /etc/nginx/conf.d ]] && run ls -l /etc/nginx/conf.d
[[ -f /etc/caddy/Caddyfile ]] && run grep -nE '^[^#[:space:]].*\{' /etc/caddy/Caddyfile
have certbot && [[ $EUID -eq 0 ]] && run certbot certificates

section "Docker"
if have docker; then
	run docker --version
	[[ $EUID -eq 0 ]] && run docker ps --format '{{.Names}}  {{.Image}}  {{.Ports}}'
else
	echo "Docker absent"
fi

section "Pare-feu"
if have ufw && [[ $EUID -eq 0 ]]; then
	run ufw status verbose
elif have firewall-cmd; then
	run firewall-cmd --state
else
	echo "ufw/firewalld non trouvés (ou audit lancé sans sudo)"
fi

section "SSH"
if have sshd && [[ $EUID -eq 0 ]]; then
	run sh -c "sshd -T 2>/dev/null | grep -E '^(port|permitrootlogin|passwordauthentication|pubkeyauthentication) '"
else
	echo "(détails visibles avec sudo)"
fi

section "Outils utiles à l'installation"
for bin in curl unzip python3 tar sha256sum useradd; do
	printf '  %-10s %s\n' "$bin" "$(have "$bin" && echo présent || echo ABSENT)"
done

section "Place de KinéSuivi"
if [[ -e "$APP_DIR" ]]; then
	run ls -la "$APP_DIR"
else
	echo "$APP_DIR n'existe pas encore (normal avant l'installation)"
fi
if id kineapp >/dev/null 2>&1; then echo "utilisateur kineapp : existe"; else echo "utilisateur kineapp : absent"; fi
if have systemctl; then
	systemctl list-unit-files 'kine-app*' --no-legend --no-pager 2>/dev/null || true
fi

if [[ -n "$DOMAIN" ]]; then
	section "Domaine $DOMAIN"
	if have getent; then run getent ahosts "$DOMAIN"; fi
	have hostname && run hostname -I
fi

section "Bilan"
listening() {
	if have ss; then ss -tln 2>/dev/null | awk '{print $4}' | grep -Eq "[:.]$1\$"; else return 1; fi
}
if ! have ss; then
	echo "Ports : impossible de vérifier (commande ss absente). Regarde la section « Ports »."
fi
p80=libre
p443=libre
listening 80 && p80=occupé
listening 443 && p443=occupé
have ss || { p80=inconnu; p443=inconnu; }
echo "Port 80 : $p80 — port 443 : $p443"
if [[ $p80 == inconnu ]]; then
	echo "→ Choix du mode à faire à la main (voir docs/DEPLOIEMENT.md)."
elif [[ $p80 == libre && $p443 == libre ]]; then
	echo "→ Proposition : MODE=direct (PocketBase gère seul le HTTPS, rien d'existant n'est touché)."
else
	proxy=""
	have nginx && proxy=nginx
	have caddy && proxy=caddy
	echo "→ Proposition : MODE=proxy (${proxy:-proxy à identifier} garde les ports 80/443 ;"
	echo "  il faudra lui AJOUTER un bloc pour KinéSuivi, avec ton accord)."
	if listening 8090; then echo "  ⚠ Le port 8090 est pris : choisis un autre PB_PORT (ex. 8097)."; fi
fi
echo
echo "Audit terminé. Rien n'a été modifié sur ce serveur."
