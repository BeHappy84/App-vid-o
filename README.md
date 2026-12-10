# KinéSuivi

Application de suivi de rééducation (espace kiné + espace patient) avec exercices animés en 3D.
PWA d'abord, puis apps Android/iOS avec Capacitor.

> ⚠️ **Prototype — données fictives uniquement.** Le serveur n'est pas certifié HDS : n'y saisis
> jamais de vraies données de patients.

Référence du projet : [docs/CAHIER_DES_CHARGES.md](docs/CAHIER_DES_CHARGES.md) ·
Décisions : [docs/JOURNAL.md](docs/JOURNAL.md)

## Prérequis

- **Node.js 22 LTS** (≥ 20.19) et **Git**.
  Sous Windows, dans PowerShell :
  ```powershell
  winget install OpenJS.NodeJS.LTS
  winget install Git.Git
  ```
  Ferme puis rouvre le terminal, et vérifie : `node -v`, `npm -v`, `git --version`.

## Installation (une seule fois par ordinateur)

```powershell
git clone https://github.com/BeHappy84/App-vid-o.git
cd App-vid-o
git checkout claude/nice-hamilton-ep2o49   # tant que le travail n'est pas fusionné dans main

# 1. Télécharger PocketBase (version de pb/VERSION, somme de contrôle vérifiée)
powershell -ExecutionPolicy Bypass -File scripts\get-pocketbase.ps1
#    (Linux/Mac : ./scripts/get-pocketbase.sh)

# 2. Installer l'interface et créer le fichier de configuration
cd web
npm install
copy .env.example .env        # Linux/Mac : cp .env.example .env
cd ..
```

## Lancer le projet (2 commandes, dans 2 terminaux)

| Terminal 1 : backend | Terminal 2 : interface |
|---|---|
| `cd pb` puis `.\pocketbase.exe serve` | `cd web` puis `npm run dev` |
| (Linux/Mac : `./pocketbase serve`) | |

- **Interface** : http://localhost:5173
- **Admin PocketBase** : http://127.0.0.1:8090/_/

**Premier lancement** : PocketBase affiche dans le terminal 1 un lien `…/_/#/pbinstall/…`.
Ouvre-le pour créer ton compte administrateur (*superuser*). Sinon, crée-le en ligne de commande :
`.\pocketbase.exe superuser upsert ton@email.fr MotDePasseSolide`.

## Commandes utiles (dans `web/`)

| Commande | Rôle |
|---|---|
| `npm run dev` | serveur de développement (rechargement automatique) |
| `npm run check` | vérification TypeScript / Svelte |
| `npm test` | tests Vitest |
| `npm run format` | met en forme le code (Prettier) |
| `npm run build` | build statique dans `pb/pb_public/` |

Après `npm run build`, PocketBase sert directement l'app sur http://127.0.0.1:8090 :
c'est ainsi qu'elle tournera en production, avec un seul processus.

## Travailler sur plusieurs ordinateurs (PC fixe + portable)

Tout passe par Git : `git pull` en arrivant, `git push` en partant.
Ne sont **pas** dans Git, donc à refaire sur chaque machine :
- `pb/pocketbase.exe` : relancer `scripts\get-pocketbase.ps1` ;
- `web/node_modules` : `npm install` ;
- `web/.env` : copier `.env.example` ;
- `pb/pb_data/` : la base locale. C'est normal, chaque machine a la sienne ; le seed fictif de la
  phase 1 la recréera à l'identique.

## Structure

```
docs/        cahier des charges, journal des décisions, guides
web/         interface SvelteKit (TypeScript), build 100 % statique
pb/          PocketBase : VERSION, migrations, hooks, pb_public (build généré)
assets-3d/   sources Blender (non servies)
scripts/     téléchargement de PocketBase, plus tard seed et déploiement
```
