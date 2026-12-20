# Mise en ligne sur le VPS (phase 6)

Guide pas à pas pour mettre KinéSuivi en ligne sur ton VPS, en HTTPS, **sans toucher à ce qui
tourne déjà dessus**.

> ⚠️ **Données fictives uniquement.** Le VPS n'est pas certifié HDS (Hébergeur de Données de Santé) :
> aucune donnée réelle de patient, jamais, même « pour tester ».

## Ce qui va se passer, en résumé

| Étape            | Commande (depuis ton PC)                | Ce qu'elle fait sur le VPS                                                                                         |
| ---------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 1. Audit         | `bash scripts/vps.sh audit`             | **Rien.** Lecture seule : ports, services, nginx/Caddy, pare-feu…                                                  |
| 2. Installation  | `bash scripts/vps.sh install`           | Crée l'utilisateur `kineapp`, le dossier `/opt/kine-app`, 2 services systemd. **Chaque étape demande ton accord.** |
| 3. Mise en ligne | `bash scripts/vps.sh deploy`            | Envoie l'app, copie les données, démarre. Retour arrière automatique si ça ne démarre pas.                         |
| 4. Admin         | `bash scripts/vps.sh admin`             | Crée le compte admin PocketBase (mot de passe fort affiché une fois).                                              |
| 5. Démo          | `bash scripts/vps.sh seed`              | Crée les comptes de démo **fictifs** (le contenu de référence, lui, arrive seul à chaque mise en ligne).           |
| 6. Sauvegarde    | `bash scripts/vps.sh backup-test`       | Restaure la dernière sauvegarde dans un dossier temporaire et vérifie qu'elle se relit.                            |
| 7. Automatique   | `bash scripts/vps.sh auto-update-setup` | Une fois : le VPS met lui-même `main` en ligne et publie l'app signée (voir « Mise à jour automatique »).          |

Tout est installé **à part** :

- un utilisateur système dédié `kineapp`, sans mot de passe ni shell ;
- un dossier `/opt/kine-app` ;
- deux services nouveaux, `kine-app` et `kine-app-backup`.

Les configurations existantes (nginx, Caddy, pare-feu, SSH) ne sont **jamais** modifiées par les
scripts. Quand il y a quelque chose à y ajouter, le script te prépare le bloc et t'affiche les
commandes : c'est toi qui les lances, si tu es d'accord.

---

## 0. Préparer ton PC (Windows)

Toutes les commandes se tapent dans **Git Bash** (installé avec Git pour Windows : clic droit dans le
dossier du projet → « Open Git Bash here »), à la racine du dépôt.

### Clé SSH (pour ne plus taper le mot de passe du VPS à chaque commande)

```bash
ssh-keygen -t ed25519 -C "pc-nathan"
```

Appuie sur Entrée pour l'emplacement par défaut, et choisis une phrase de passe. Ensuite :

```bash
ssh-copy-id -p 22 ton-utilisateur@adresse-du-vps
```

Remplace `22` par ton port SSH s'il est différent. Si `ssh-copy-id` n'existe pas dans ton Git Bash :

```bash
cat ~/.ssh/id_ed25519.pub | ssh -p 22 ton-utilisateur@adresse-du-vps "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"
```

Vérifie que ça marche (aucun mot de passe du VPS demandé, seulement la phrase de passe de la clé) :

```bash
ssh -p 22 ton-utilisateur@adresse-du-vps "echo connexion OK && sudo -v && echo sudo OK"
```

Ton utilisateur sur le VPS doit pouvoir utiliser `sudo` (le mot de passe sudo te sera demandé
pendant les commandes : c'est normal).

### Un nom de domaine (gratuit si besoin)

Il faut un nom qui pointe vers l'adresse IP du VPS, sinon pas de HTTPS, et sans HTTPS
l'app ne s'installe pas sur le téléphone.

- **Tu as déjà un domaine** : crée un sous-domaine, par ex. `kine.mondomaine.fr`, avec un
  enregistrement DNS de **type A** vers l'IP du VPS (et AAAA si ton VPS a une IPv6).
- **Sinon, gratuit** : [DuckDNS](https://www.duckdns.org) (connexion avec un compte GitHub ou Google,
  sans carte bancaire). Choisis par ex. `kinesuivi` → `kinesuivi.duckdns.org`, et mets l'IP du VPS
  dans le champ « current ip ».

Vérifie (quelques minutes à quelques heures après) :

```bash
nslookup kine.mondomaine.fr
```

L'adresse affichée doit être celle du VPS.

### Le fichier de configuration

```bash
cp deploy/vps.env.example deploy/vps.env
```

Ouvre `deploy/vps.env` et remplis `VPS_HOST`, `VPS_USER`, `VPS_SSH_PORT`, `DOMAIN` et `ADMIN_EMAIL`.
Ce fichier n'est **jamais** commité (il est dans `.gitignore`).

---

## 1. Audit (lecture seule)

```bash
bash scripts/vps.sh audit
```

Le mot de passe sudo peut être demandé : avec sudo, l'audit voit quel programme écoute sur quel port.
Il ne **modifie rien**. Le résultat est aussi enregistré dans `deploy/audit-AAAAMMJJ-HHMM.txt`
(non commité : il décrit ton serveur).

À la fin, l'audit propose un mode :

- **`MODE=direct`** : les ports 80 et 443 sont libres. PocketBase gère seul le HTTPS (certificat
  Let's Encrypt automatique et gratuit). C'est le cas le plus simple.
- **`MODE=direct` + `PUBLIC_IP=…`** : les ports 80/443 sont pris, mais seulement sur une **autre
  interface** que l'IP publique (par ex. Tailscale, qui écoute sur 443 de son adresse `100.x`).
  PocketBase n'écoute alors que sur l'IP publique : les deux cohabitent sans se gêner.
- **`MODE=proxy`** : un nginx ou un Caddy existant occupe déjà les ports 80/443. On ne le remplace pas :
  PocketBase écoute seulement en local (`127.0.0.1:PB_PORT`), et ton nginx/Caddy lui transmet les
  requêtes du sous-domaine. Choisis un `PB_PORT` libre (l'audit liste les ports pris).

Recopie le mode proposé (et `PUBLIC_IP` si l'audit le propose, `PB_PORT` en mode proxy) dans
`deploy/vps.env`.

**Envoie-moi le résultat de l'audit si quelque chose te semble bizarre** : on décide ensemble avant
d'installer quoi que ce soit.

## 2. Installation

```bash
bash scripts/vps.sh install
```

Le script envoie les fichiers d'installation dans `~/kine-app-setup` sur le VPS, puis, pour chaque
étape, affiche la description **et la commande exacte**, et attend ta réponse :
`o` pour exécuter, Entrée pour sauter. Les étapes :

1. vérifications (outils présents, ports libres) : lecture seule ;
2. création de l'utilisateur `kineapp` ;
3. création de `/opt/kine-app` (`bin`, `releases`, `data`, `backups`, `proxy`) ;
4. téléchargement de PocketBase (version de `pb/VERSION`, somme SHA-256 vérifiée) ;
5. écriture de `/opt/kine-app/app.env` (domaine, mode, fuseau horaire Europe/Paris…) ;
6. écriture de `kine-app.service` (l'app) et de `kine-app-backup.timer` (copie quotidienne des
   sauvegardes à 4 h) dans `/etc/systemd/system`. Ce sont des **nouveaux** fichiers, rien d'existant
   n'est remplacé ;
7. pare-feu : en mode direct, si `ufw` est actif, propose d'ouvrir 80 et 443. Sinon, affiche
   seulement des conseils (voir plus bas) ;
8. en mode proxy : prépare les blocs nginx et Caddy dans `/opt/kine-app/proxy/`, **sans les appliquer**.

Le script peut être relancé sans risque (par ex. pour changer de domaine ou de mode) : ce qui existe
déjà est réutilisé. Sur un VPS **déjà installé**, `install` le dit et s'arrête, sauf si tu
confirmes : pour mettre l'app à jour, c'est `bash scripts/vps.sh deploy` (ou la mise à jour
automatique), pas `install`. Les ports 80/443 tenus par KinéSuivi lui-même ne sont pas pris
pour un conflit.

## 3. Première mise en ligne

```bash
bash scripts/vps.sh deploy
```

1. Build de l'interface sur ton PC (`deploy/build-release.sh`, le même script que la mise à jour
   automatique) : la PWA (`PUBLIC_PB_URL` vide : l'app parle au serveur qui l'a servie) et le
   paquet de l'app native. **Seulement depuis `main`** : sur une autre branche, le script refuse.
2. Envoi d'une archive (interface, migrations, hooks, version de PocketBase) sur le VPS.
3. Sur le VPS, `apply-release.sh` :
   - range la version dans `/opt/kine-app/releases/AAAAMMJJ-HHMMSS` ;
   - arrête l'app quelques secondes et **copie les données** dans `backups/pre-deploy/` ;
   - bascule sur la nouvelle version et redémarre ;
   - si l'app ne répond pas dans les 40 secondes : **retour arrière automatique**. L'ancienne version
     et les données d'avant sont remises en place, et le déploiement est annulé.

Les 5 dernières versions et les 3 dernières copies d'avant-déploiement sont gardées.

### Mode proxy seulement : brancher ton nginx/Caddy

Sur le VPS (`ssh -p 22 ton-utilisateur@adresse-du-vps`), lis le bloc préparé :

```bash
cat /opt/kine-app/proxy/nginx-kine-app.conf
```

En tête du fichier, tu trouves les commandes à lancer toi-même. Pour nginx : copier le bloc dans
`sites-available`, créer le lien dans `sites-enabled`, `sudo nginx -t` (vérifie la configuration
**avant** de recharger), `sudo systemctl reload nginx`, puis `sudo certbot --nginx -d ton-domaine`
pour le HTTPS. Avec Caddy, lis plutôt :

```bash
cat /opt/kine-app/proxy/Caddyfile-kine-app
```

Ajoute ce bloc à la fin de `/etc/caddy/Caddyfile`, puis `caddy validate` et `reload` (le HTTPS est
automatique). `reload` recharge sans couper les autres sites. Si `nginx -t` ou `caddy validate`
affiche une erreur, **ne recharge pas** et envoie-moi le message.

## 4. Compte admin PocketBase

**Juste après le premier déploiement** (tant qu'il n'y a pas d'admin, PocketBase affiche dans son
journal un lien d'installation) :

```bash
bash scripts/vps.sh admin
```

Le mot de passe (28 caractères aléatoires) est affiché **une seule fois**. Range-le dans ton
gestionnaire de mots de passe, et recopie-le dans `deploy/vps.env` (`PB_SUPERUSER_PASSWORD`) si tu
veux lancer le seed. Relancer la commande crée un nouveau mot de passe (utile si tu l'as perdu).

Interface admin : `https://ton-domaine/_/`

## 5. Données de démo (fictives)

Dans `deploy/vps.env`, choisis un `SEED_PASSWORD` d'au moins 12 caractères. Il doit être différent
de `demo-kinesuivi` : celui-là est écrit dans le dépôt, donc connu de tous, alors que l'app est sur
Internet. Ensuite :

```bash
bash scripts/vps.sh seed
```

Comptes créés : `camille.kine@exemple.test`, `dominique.kine@exemple.test` (kinés) ; `leo`, `rose`,
`hugo` (patients) ; Jade reçoit un code d'invitation (affiché à la fin). Tous avec ton `SEED_PASSWORD`.

**Ce que le seed écrase** (relancé sur une base qui sert déjà) : les comptes de démo (mot de passe
remis à `SEED_PASSWORD`), les 4 patients de démo, leurs programmes, séances, mesures, paliers et
notes (dates recalculées), et le contenu de référence (fiches de la bibliothèque, clips, vignettes,
repères de dosage, programmes modèles), **y compris une fiche de la bibliothèque qu'un kiné aurait
modifiée**. Il ne touche pas aux autres comptes, patients ou exercices créés dans l'app.

### Contenu de référence : automatique depuis le 19/12/2026

Les fiches d'exercices de la bibliothèque (texte, clip 3D, vignette), les repères de dosage et
les programmes modèles n'ont **plus besoin du seed** : chaque version mise en ligne (à la main ou
par la mise à jour automatique) emporte un paquet `pb_content/` que PocketBase applique
**juste après** son démarrage (`pb_hooks/reference_content.pb.js` : tâche planifiée chaque
minute, depuis le 20/12 ; l'app répond déjà pendant ce temps). Règles :

- seules les collections `exercises`, `exercise_dosages` et `program_templates` sont écrites,
  fiche par fiche, retrouvée par son `slug` ; rien n'est jamais supprimé ;
- une fiche **modifiée par un kiné** depuis la dernière synchronisation, ou **validée** (statut
  « validé » ou nom du validateur), n'est plus jamais écrasée : elle est listée comme « gardée »
  dans le journal ;
- rien à faire si le paquet n'a pas changé (empreinte) ; la copie `pre-deploy` des données est
  faite AVANT, par `apply-release.sh`, comme pour toute mise en ligne ;
- résultat dans le journal : `bash scripts/vps.sh logs` → ligne `[contenu de référence]`
  (`created`, `updated`, `kept`, `errors`), précédée de « synchronisation en cours ». Une
  erreur ne touche jamais à l'app en ligne (aucun retour arrière) : la synchronisation est
  retentée 15 min plus tard, ou au démarrage suivant ;
- l'administrateur peut la lancer tout de suite : `POST /api/kinesuivi/reference-sync`
  (connecté en administrateur), qui renvoie le résumé.

**Échec visible dans l'app (C12, 20/12/2026)** : quand une mise à jour échoue, `auto-update.sh`
écrit `/opt/kine-app/status/update-status.json` (commits, essais, date, cause courte) et l'espace
kiné affiche un bandeau « La dernière mise à jour n'a pas pu être installée ». Le fichier est
effacé dès qu'une mise à jour réussit.

**Panne du 19/12 au 20/12/2026** (version en ligne bloquée sur 12be523) : la mise à jour
automatique lance le `pack-release.sh` du nouveau commit avec l'`auto-update.sh` déjà installé ;
celui d'avant C14 ne lui donnait pas de Node et root n'en a pas dans son PATH : « Échec de
l'assemblage », commit abandonné après 2 essais, et de même pour chaque commit suivant (chaque
nouveau commit repart de zéro essai). `pack-release.sh` cherche maintenant lui-même le Node
épinglé (`/opt/kine-app/updater/node-v…`). Pour le vérifier : `bash scripts/vps.sh
auto-update-status` (dernières lignes : « Échec de l'assemblage » puis, après le correctif,
« Mise à jour automatique réussie »).

## 6. Sauvegardes

Automatique, rien à faire :

- **3 h** : PocketBase fait une sauvegarde complète (base + fichiers) dans `data/backups` et en
  garde 7 ;
- **4 h** : `kine-app-backup` en copie la dernière dans `/opt/kine-app/backups/daily` (après
  vérification de la copie) et en garde 7 ;
- **à chaque déploiement** : copie des données dans `backups/pre-deploy` (3 gardées).

Les heures sont celles de Paris (`TZ=Europe/Paris`). Pour tester qu'une sauvegarde se **restaure**
vraiment (le seul vrai test d'une sauvegarde) :

```bash
bash scripts/vps.sh backup-test
```

Le test restaure la dernière copie dans un dossier temporaire et la démarre sur un port local
(8099). Il recompte les enregistrements, puis efface tout. La vraie base n'est jamais touchée. Au
tout début, il n'y a pas encore de copie quotidienne : crée une sauvegarde depuis l'admin
(`https://ton-domaine/_/` → Settings → Backups → « Initialize new backup »), puis attends la copie
de 4 h. Tu peux aussi la lancer tout de suite sur le VPS :

```bash
sudo systemctl start kine-app-backup
```

Pour garder une copie **hors du VPS** (sur ton PC) :

```bash
bash scripts/vps.sh pull-backup
```

Elle arrive dans `backups-vps/`, qui n'est jamais commité.

## Mettre à jour l'app

**Depuis le 18/12/2026, c'est automatique** une fois la section « Mise à jour automatique »
ci-dessous faite : chaque fusion dans `main` arrive sur le VPS en moins de 20 minutes, puis
dans l'app Android au démarrage suivant. Tu peux toujours le faire à la main, **depuis `main`
seulement** (le script refuse une autre branche) :

```bash
git branch --show-current
```

Si la réponse n'est pas `main` :

```bash
git checkout main
git pull
```

Puis :

```bash
bash scripts/vps.sh deploy
```

Les migrations de la base sont appliquées au démarrage. Si quelque chose casse, le retour arrière est
automatique (voir étape 3). Pour revenir **à la main** à une version précédente, sur le VPS :

```bash
ls /opt/kine-app/releases
```

Puis, avec le nom d'une version de la liste :

```bash
sudo systemctl stop kine-app
sudo ln -sfn releases/NOM-DE-LA-VERSION /opt/kine-app/current
sudo systemctl start kine-app
```

Attention : si la version la plus récente avait modifié la base (nouvelle migration), restaure
aussi les données de `backups/pre-deploy` correspondantes. Dans ce cas, demande-moi avant.

## Mise à jour automatique (main → VPS → app Android)

**Ce que ça fait.** Toutes les 15 minutes, le VPS regarde le dernier commit de `main` sur
GitHub. S'il n'est pas déjà en ligne, il le construit lui-même, le met en ligne avec
`apply-release.sh` (copie des données avant, retour arrière si l'app ne répond pas), et publie
l'interface **signée** pour l'app Android. Les téléphones la téléchargent, la vérifient et
l'utilisent **au démarrage suivant** de l'app (jamais pendant une séance). Ton PC n'a pas
besoin d'être allumé.

**Pourquoi le VPS construit lui-même** (au lieu de GitHub Actions ou de ton PC) : c'est le seul
moyen qui marche PC éteint sans donner à un service extérieur un accès à ton serveur. La clé
de signature ne quitte jamais le VPS, et il suffit d'une clé GitHub **en lecture seule**. Le
build a été mesuré à 0,8 Go de mémoire au plus ; il est plafonné à 1,2 Go, avec une priorité
basse et un seul processeur, pour ne pas gêner freqtrade. Détail des choix : `docs/JOURNAL.md`
(18/12/2026).

**Sécurité, à savoir.** Le VPS met en ligne **tout ce qui arrive sur `main`**. Celui qui peut
pousser sur `main` (toi, le pilote) peut donc changer le site. Les scripts qui tournent en root
viennent toujours du dépôt Git, jamais de ce que produit le build. Le build lui-même tourne sous
l'utilisateur `kineupdate`, sans droits.

### Étape 1 — Mettre en place (une fois)

Dans Git Bash, à la racine du dépôt, **sur `main` à jour** :

```bash
git checkout main
git pull
```

La version en ligne depuis le 18/12 (22:52) a été déployée avant que les archives ne portent
leur commit. Pour que le VPS sache qu'elle correspond à `f1a4ab6`, lance la mise en place ainsi
(**seulement si tu n'as rien déployé depuis**, sinon enlève `ONLINE_COMMIT=…` : au pire, `main`
sera reconstruit une fois de plus, sans risque) :

```bash
ONLINE_COMMIT=f1a4ab6921a7a52e2ca5b5505a352b7c29c96f03 bash scripts/vps.sh auto-update-setup
```

Ton mot de passe sudo est demandé. Chaque étape affiche la commande exacte et attend `o` :

1. vérifications (installe `git` et `xz-utils` si besoin, après ton accord) ;
2. utilisateur `kineupdate` (sans mot de passe ni shell) ;
3. dossiers `/opt/kine-app/updater` et `/opt/kine-app/keys` (root seul pour les clés) ;
4. scripts à jour dans `/opt/kine-app/bin` ;
5. Node.js 24.24.0, téléchargé sur nodejs.org (somme SHA-256 vérifiée) ;
6. **clé de déploiement GitHub** : le script affiche une ligne qui commence par `ssh-ed25519`.
   **Avant de répondre**, ajoute-la sur GitHub (étape 2 ci-dessous) ;
7. **clé de signature** de l'app (RSA 3072) : la clé privée reste dans
   `/opt/kine-app/keys/`, lisible par root seul ; la clé publique est affichée ;
8. `kine-app-update.service` et `kine-app-update.timer` (nouveaux fichiers), puis activation.

### Étape 2 — Clé de déploiement sur GitHub (lecture seule)

Pendant l'étape 6 ci-dessus :

1. ouvre https://github.com/BeHappy84/App-vid-o/settings/keys ;
2. **Add deploy key** ;
3. Title : `VPS KinéSuivi (lecture seule)` ;
4. Key : colle la ligne `ssh-ed25519 …` affichée ;
5. **ne coche PAS** « Allow write access » ;
6. **Add key**, puis réponds `o` dans Git Bash.

Le VPS vérifie l'identité de GitHub avec une empreinte écrite dans `deploy/server/update-lib.sh`
(`SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU`). Elle n'a pas pu être relue en direct
depuis la session cloud : compare-la une fois avec celle de la page GitHub « GitHub's SSH key
fingerprints » (ligne Ed25519).

### Étape 3 — Clé publique de signature dans le dépôt

L'app Android n'accepte une mise à jour que si elle est signée par la clé du VPS. Il faut donc
que l'APK contienne la clé **publique** (elle n'est pas secrète) :

```bash
bash scripts/vps.sh signing-key
git add web/live-update-public.pem
git commit -m "Clé publique de signature des mises à jour de l'app"
git push
```

(Ou envoie le fichier au pilote, qui le commitera sur `main`.) Ce commit sur `main` sera
lui-même mis en ligne automatiquement : c'est un bon premier test.

### Étape 4 — Installer une dernière fois l'APK à la main

L'APK actuelle n'a pas le plugin de mise à jour. Une fois la clé publique sur `main` :

```bash
git pull
cd web
npm run android
```

Dans Android Studio : ▶ Run sur ton téléphone (même méthode que pour la phase 7,
`docs/APPS_NATIVES.md`). C'est la **dernière** réinstallation, sauf ajout d'un nouveau plugin
natif (voir `docs/APPS_NATIVES.md`, « Mise à jour à chaud »).

### Vérifier

```bash
bash scripts/vps.sh auto-update-status
```

Affiche le commit en ligne, la prochaine vérification et le journal. Dans le navigateur,
`https://ton-domaine/version.json` donne le commit et la version en ligne. Dans l'app (pied de
l'espace patient et page de connexion) : « Version de l'app : JJ/MM/AAAA HH:MM UTC (commit) »,
puis, quand une nouvelle version est prête, « elle sera utilisée au prochain démarrage ».

Lancer une vérification tout de suite (au lieu d'attendre 15 minutes) :

```bash
bash scripts/vps.sh auto-update-now
```

### Si une version échoue

Un commit qui échoue (build ou démarrage) est retenté **une** fois, puis abandonné : le site
garde la version d'avant, et le prochain commit sur `main` repart normalement. Pour retenter
quand même :

```bash
bash scripts/vps.sh auto-update-retry
```

### Désactiver

```bash
bash scripts/vps.sh auto-update-off
```

Rien d'autre n'est changé ; `auto-update-on` réactive. Pour tout retirer (sur le VPS) :

```bash
sudo systemctl disable --now kine-app-update.timer
sudo rm /etc/systemd/system/kine-app-update.service /etc/systemd/system/kine-app-update.timer
sudo systemctl daemon-reload
```

Supprime aussi la clé de déploiement sur GitHub (même page qu'à l'étape 2). Garde
`/opt/kine-app/keys` : sans cette clé, les apps installées refuseraient toute mise à jour.

### Essai à blanc (pour le pilote, sous Linux)

`sudo bash deploy/dry-run-auto-update.sh --from 85fd164 --user <utilisateur>` simule le VPS
dans un dossier temporaire (vrai build, vrai `apply-release.sh`, vrai PocketBase, base remplie
par le seed du 12/12) et vérifie le manifeste, la signature et le second passage « rien à faire ».

## Déploiement par le pilote (sans mot de passe sudo)

Une session Claude Code qui tourne **sur ton PC** (onglet Code, dossier `App-vid-o`) peut lancer
`bash scripts/vps.sh deploy` elle-même. Sans terminal, le script n'ouvre pas de pseudo-terminal, ne
pose aucune question et utilise `sudo -n` : s'il manque l'autorisation ci-dessous, il s'arrête
aussitôt avec une erreur au lieu d'attendre un mot de passe. Une session dans le cloud ne peut pas
déployer (elle n'a ni ta clé SSH ni accès au VPS).

Une seule fois, sur le VPS (connecte-toi avec `ssh trader@178.170.27.124`) :

```bash
sudo visudo -f /etc/sudoers.d/kine-app-deploy
```

Dans l'éditeur, écris cette seule ligne, enregistre et quitte :

```
trader ALL=(root) NOPASSWD: /opt/kine-app/bin/apply-release.sh /home/trader/kine-app-release.tgz
```

Vérifie (doit afficher la ligne, sans demander de mot de passe pour cette commande-là) :

```bash
sudo -l
```

**Ce que ça change pour la sécurité (à savoir avant de le faire).** Cette règle n'autorise qu'une
commande, mais `apply-release.sh` installe l'archive envoyée par `trader`, scripts serveur compris
(il se remplace lui-même par la version de l'archive). Concrètement : **quiconque obtient l'accès au
compte `trader` (ta clé SSH) devient root sans mot de passe**, alors qu'aujourd'hui le mot de passe
sudo est une barrière de plus. Sur ce VPS tournent aussi tes conteneurs freqtrade : protège ta clé
SSH (phrase de passe, PC verrouillé). Pour revenir en arrière :

```bash
sudo rm /etc/sudoers.d/kine-app-deploy
```

## Surveiller

```bash
bash scripts/vps.sh status
```

Affiche l'état du service et la prochaine copie de sauvegarde. Les 80 dernières lignes du journal :

```bash
bash scripts/vps.sh logs
```

## Sécurité : conseils (à appliquer toi-même)

Les scripts ne touchent ni au pare-feu (sauf ouverture 80/443 si `ufw` est déjà actif, après ton
accord) ni à SSH. Conseils, à suivre **dans cet ordre** :

1. **Pare-feu** (si l'audit dit qu'il n'y en a pas). **Autorise SSH en premier**, sinon tu perds
   l'accès au serveur :

   ```bash
   sudo apt install ufw
   sudo ufw allow 22/tcp
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw enable
   ```

   Remplace `22` par ton port SSH. Ajoute aussi les ports de tes autres services existants (l'audit
   les liste) **avant** `ufw enable`.

2. **SSH par clé seulement**, une fois que la connexion par clé marche (étape 0) : dans
   `/etc/ssh/sshd_config`, `PasswordAuthentication no`, puis `sudo systemctl reload ssh`. **Garde
   ta session ouverte** et teste une nouvelle connexion dans une autre fenêtre avant de fermer.

Déjà en place côté app :

- HTTPS obligatoire ;
- limitation du nombre de requêtes (anti-force brute) ;
- en-tête `X-Robots-Tag: noindex` : le prototype n'apparaît pas dans Google ;
- service isolé : utilisateur sans droits, système de fichiers en lecture seule sauf `data` et
  `backups` ;
- CORS limité à ton domaine et aux futures apps Capacitor.

## Critère de validation de la phase 6

- [ ] `https://ton-domaine` s'ouvre avec le cadenas (HTTPS valide) ;
- [ ] tu te connectes en kiné et en patient (comptes de démo) ;
- [ ] l'app s'installe sur ton téléphone (« Ajouter à l'écran d'accueil » / « Installer
      l'application ») et s'ouvre en plein écran ;
- [ ] `bash scripts/vps.sh backup-test` affiche « Restauration réussie ».

## En cas de problème

Envoie-moi la sortie de la commande qui a échoué, et :

```bash
bash scripts/vps.sh logs
```

Pistes fréquentes :

- **le certificat HTTPS ne se crée pas (mode direct)** : le domaine ne pointe pas encore vers le VPS
  (`nslookup`), ou le port 80 est bloqué par un pare-feu (celui du VPS ou celui de l'hébergeur, dans
  son interface web). Let's Encrypt a besoin du port 80 ;
- **« Ports 80/443 déjà utilisés »** : un serveur web tourne déjà. Passe en `MODE=proxy` ;
- **502 Bad Gateway (mode proxy)** : l'app ne tourne pas (`vps.sh status`) ou `PB_PORT` diffère entre
  `vps.env` et le bloc nginx/Caddy.
