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
APP_DIR="${KINE_APP_DIR:-/opt/kine-app}" # remplaçable pour les tests seulement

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
# (grep lit une substitution de processus et non un tube : avec pipefail, « … | grep -q »
# peut échouer à tort quand grep s'arrête avant la fin, SC2337.)
listening() {
	if have ss; then grep -Eq "[:.]$1\$" < <(ss -tln 2>/dev/null | awk '{print $4}'); else return 1; fi
}
# Port tenu par NOTRE PocketBase (service kine-app actif, processus « pocketbase ») ?
# Sans sudo, ss ne montre pas les processus : on répond « non » (prudence).
held_by_kine() {
	have ss && have systemctl && systemctl is-active --quiet kine-app 2>/dev/null &&
		grep -q '"pocketbase"' < <(ss -tlnpH "( sport = :$1 )" 2>/dev/null)
}
# Port pris sur toutes les interfaces (0.0.0.0, [::], *) ou sur l'IP $1 elle-même.
# Une écoute sur une autre adresse précise (Tailscale 100.x, 127.x…) ne gêne pas une
# écoute limitée à l'IP publique.
listening_on_ip() {
	have ss &&
		grep -Eq "^(0\.0\.0\.0|\*|\[::\]|${1//./\\.}):$2\$" < <(ss -tln 2>/dev/null | awk '{print $4}')
}
# Première IPv4 publique du serveur (ni privée, ni Tailscale/CGNAT 100.64/10, ni locale).
public_ip=""
if have hostname; then
	for ip in $(hostname -I 2>/dev/null); do
		[[ $ip =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]] || continue
		[[ $ip =~ ^(10|127)\. || $ip =~ ^192\.168\. || $ip =~ ^172\.(1[6-9]|2[0-9]|3[01])\. ||
			$ip =~ ^100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\. || $ip =~ ^169\.254\. ]] && continue
		public_ip=$ip
		break
	done
fi
if ! have ss; then
	echo "Ports : impossible de vérifier (commande ss absente). Regarde la section « Ports »."
fi
p80=libre
p443=libre
listening 80 && p80=occupé
listening 443 && p443=occupé
have ss || { p80=inconnu; p443=inconnu; }
held_by_kine 80 && p80="pris par KinéSuivi"
held_by_kine 443 && p443="pris par KinéSuivi"
echo "Port 80 : $p80 — port 443 : $p443"
installed_mode=""
if [[ -r $APP_DIR/app.env ]]; then
	installed_mode="$(sed -n 's/^MODE=//p' "$APP_DIR/app.env" | head -1)"
	installed_ip="$(sed -n 's/^PUBLIC_IP=//p' "$APP_DIR/app.env" | head -1)"
fi
if [[ -n $installed_mode ]] && { [[ $installed_mode == proxy ]] ||
	[[ $p80 == "pris par KinéSuivi" && $p443 == "pris par KinéSuivi" ]]; }; then
	# Déjà installé : les ports tenus par KinéSuivi lui-même ne sont pas « occupés ».
	echo "→ KinéSuivi est déjà installé (MODE=$installed_mode${installed_ip:+, PUBLIC_IP=$installed_ip}) :"
	echo "  garde ces valeurs dans deploy/vps.env, rien à changer."
	if [[ $installed_mode == proxy ]]; then
		echo "  (Mode proxy : vérifie que ton nginx/Caddy transmet bien au PB_PORT de app.env.)"
	fi
elif [[ $p80 == inconnu ]]; then
	echo "→ Choix du mode à faire à la main (voir docs/DEPLOIEMENT.md)."
elif [[ $p80 == libre && $p443 == libre ]]; then
	echo "→ Proposition : MODE=direct (PocketBase gère seul le HTTPS, rien d'existant n'est touché)."
elif [[ -n $public_ip ]] && ! listening_on_ip "$public_ip" 80 && ! listening_on_ip "$public_ip" 443; then
	echo "  Ports 80/443 libres sur l'IP publique $public_ip : ils ne sont pris que sur d'autres"
	echo "  interfaces (ex. Tailscale, local), auxquelles KinéSuivi ne touchera pas."
	echo "→ Proposition : MODE=direct et PUBLIC_IP=$public_ip dans deploy/vps.env"
	echo "  (PocketBase n'écoutera que sur cette IP, rien d'existant n'est touché)."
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
