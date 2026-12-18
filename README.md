# KinéSuivi

Application de suivi de rééducation (espace kiné + espace patient) avec exercices animés en 3D.
PWA d'abord, puis apps Android/iOS avec Capacitor.

> ⚠️ **Prototype — données fictives uniquement.** Le serveur n'est pas certifié HDS : n'y saisis
> jamais de vraies données de patients.

Référence du projet : [docs/CAHIER_DES_CHARGES.md](docs/CAHIER_DES_CHARGES.md) ·
Décisions : [docs/JOURNAL.md](docs/JOURNAL.md)

## Prérequis

- **Node.js 24 LTS** (≥ 24, exigé par Capacitor 9 depuis la phase 7) et **Git**.
  Sous Windows, dans PowerShell :
  ```powershell
  winget install OpenJS.NodeJS.LTS
  winget install Git.Git
  ```
  Ferme puis rouvre le terminal, et vérifie : `node -v`, `npm -v`, `git --version`.
  Déjà installé en version 22 ? `winget upgrade OpenJS.NodeJS.LTS`.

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
npm ci
copy .env.example .env        # Linux/Mac : cp .env.example .env
cd ..
```

## Lancer le projet (2 commandes, dans 2 terminaux)

| Terminal 1 : backend                  | Terminal 2 : interface      |
| ------------------------------------- | --------------------------- |
| `cd pb` puis `.\pocketbase.exe serve` | `cd web` puis `npm run dev` |
| (Linux/Mac : `./pocketbase serve`)    |                             |

- **Interface** : http://localhost:5173
- **Admin PocketBase** : http://127.0.0.1:8090/_/

**Premier lancement** : PocketBase affiche dans le terminal 1 un lien `…/_/#/pbinstall/…`.
Ouvre-le pour créer ton compte administrateur (_superuser_). Sinon, crée-le en ligne de commande :
`.\pocketbase.exe superuser upsert ton@email.fr MotDePasseSolide`.

## Données de démo (fictives)

1. Copie `.env.example` en `.env` **à la racine** du dépôt (`copy .env.example .env`) et remplis
   `PB_SUPERUSER_EMAIL` / `PB_SUPERUSER_PASSWORD` avec ton compte admin PocketBase.
2. PocketBase lancé, dans `web/` : `npm run seed`. La commande se relance sans risque : elle
   remet les données de démo à neuf sans toucher à tes autres données.

Comptes créés (mot de passe : `demo-kinesuivi`, ou `SEED_PASSWORD` dans `.env`) :

| Compte                                                                         | Rôle     | Patients                                                                |
| ------------------------------------------------------------------------------ | -------- | ----------------------------------------------------------------------- |
| camille.kine@exemple.test                                                      | kiné     | Léo Fictif, Rose Imaginaire                                             |
| dominique.kine@exemple.test                                                    | kiné     | Hugo Bidon, Jade Inventée (pas encore de compte, invitation en attente) |
| leo.patient@exemple.test, rose.patient@exemple.test, hugo.patient@exemple.test | patients | —                                                                       |

Les patients se connectent avec un **identifiant** (pas besoin d'e-mail) : `leo`, `rose`,
`hugo` (leur e-mail de démo marche aussi). Jade n'a pas encore de compte : le seed affiche son
**code d'invitation** à la fin (ex. `code d'invitation F24Y9MW2`).

Le seed ajoute aussi une bibliothèque de **156 exercices de démo sourcés** (statut « à valider » :
muscles, repères de dosage de la littérature (visibles par les kinés seulement), références — contenu dans `scripts/exercise-library.js`
et `scripts/exercises/`, une fiche par région). 148 ont leur animation 3D et leur vignette
(`assets-3d/exercices/`) ; les 8 autres (exercices des doigts, marche en huit, se relever du
sol) affichent « Animation à venir ». Le seed crée aussi un programme actif par patient et
quelques séances passées. Rose a une douleur en hausse et Hugo ne fait plus ses séances
depuis 9 jours : de quoi tester les alertes de la phase 5.

## Commandes utiles (dans `web/`)

| Commande                   | Rôle                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run dev`              | serveur de développement (rechargement automatique)                                        |
| `npm run dev:lan`          | idem, accessible depuis ton téléphone en Wi-Fi (voir plus bas)                             |
| `npm run make:test-assets` | refait le clip 3D de test et le mannequin de référence (Node ≥ 22.18)                      |
| `npm run make:avatar`      | refait l'ancien avatar MakeHuman (CC0) ; avatar actuel : docs/PIPELINE_3D.md section 5.1   |
| `npm run make:clips`       | refait les animations des 15 exercices de démo dans `assets-3d/exercices/` (Node ≥ 22.18)  |
| `npm run check`            | vérification TypeScript / Svelte                                                           |
| `npm test`                 | tests unitaires Vitest                                                                     |
| `npm run test:rules`       | tests des règles d'accès : démarrent un PocketBase **jetable** (ta base n'est pas touchée) |
| `npm run seed`             | données de démo fictives (voir ci-dessus)                                                  |
| `npm run format`           | met en forme le code (Prettier)                                                            |
| `npm run build`            | build statique dans `pb/pb_public/`                                                        |

Après `npm run build`, PocketBase sert directement l'app sur http://127.0.0.1:8090 :
c'est ainsi qu'elle tournera en production, avec un seul processus.

## Tester sur ton téléphone (même Wi-Fi que le PC)

1. Terminal 1, dans `pb/` : `.\pocketbase.exe serve --http=0.0.0.0:8090`
2. Terminal 2, dans `web/` : `npm run dev:lan`. Vite affiche une adresse « Network », par exemple
   `http://192.168.1.20:5173`.
3. Ouvre cette adresse sur le téléphone. La première fois, Windows demande d'autoriser Node.js et
   PocketBase sur le réseau : coche **réseaux privés** uniquement.

L'app trouve toute seule PocketBase sur le PC : `127.0.0.1` est remplacé par l'adresse du PC
(voir `web/src/lib/pb-url.ts`). Ne fais ça que chez toi, sur un Wi-Fi privé.

## Espace patient

- **Première connexion** : page de connexion → « J'ai un code ». Le patient saisit le code donné
  par son kiné, choisit son identifiant et son mot de passe. Le kiné voit ensuite l'identifiant
  sur la fiche du patient.
- **Mot de passe oublié** : sur la fiche du patient, le kiné clique « Nouveau code (mot de passe
  oublié) ». Le patient saisit ce code au même endroit et choisit un nouveau mot de passe. Il
  garde son identifiant.
- **Séance** : douleur avant → un exercice par écran (animation, séries, repos, « J'ai mal »)
  → douleur après, ressenti, commentaire → envoi. Si l'app se ferme, la séance reprend où elle
  en était (le jour même). Sans réseau, la séance est gardée sur le téléphone et envoyée plus
  tard.
- **Installer l'app** (PWA) : ça ne marche qu'avec le build de production (`npm run build` dans
  `web/`, puis l'app est servie par PocketBase sur le port 8090), et seulement sur une adresse
  sécurisée. Sur le PC, `http://localhost:8090` compte comme sécurisée : Chrome/Edge proposent
  « Installer ». Sur le téléphone en Wi-Fi (`http://192.168…`), le navigateur refuse
  l'installation, le mode hors ligne et l'écran toujours allumé : il faut le HTTPS, qui arrive
  avec le VPS (phase 6). Tout le reste de la séance marche normalement.

Relancer `npm run seed` remet les données de démo à neuf, mais garde ce que tu as créé dans
l'app (séances envoyées, codes « mot de passe oublié »). Le compte que tu as créé pour Jade
reste aussi : son identifiant est donc déjà pris, choisis-en un autre. Pour repartir
de zéro : arrête PocketBase, supprime `pb/pb_data/`, recrée ton compte admin puis relance le
seed.

## Suivi et alertes (espace kiné)

- **Alertes automatiques** (créées par le serveur, rien n'est décidé à ta place) :
  - douleur ≥ seuil pendant un exercice : alerte, et l'exercice est mis **en pause** si la pause
    automatique est activée sur le programme. Tu le remets en route depuis la fiche du patient ;
  - douleur ≥ seuil après la séance : alerte, sans pause ;
  - douleur après séance en hausse sur 3 séances : alerte d'information ;
  - aucune séance depuis X jours (réglage du programme) : contrôle chaque jour à 6 h et à
    chaque démarrage de PocketBase.
- **Fiche patient** : courbe de douleur, séances par semaine, alertes à marquer comme lues.
- **Impression** (boutons sur la fiche) : « Fiche patient », la feuille d'exercices à donner au
  patient, et « Rapport de suivi ». Dans la boîte d'impression, choisis « Enregistrer au format
  PDF » pour obtenir un fichier.

Avec le seed, Rose a déjà des alertes de douleur (en hausse, puis 6/10), et Hugo et Jade ont une
alerte d'inactivité.

## Lecteur 3D et animations

Guide complet pour débutant : [docs/PIPELINE_3D.md](docs/PIPELINE_3D.md) (Blender, noms d'os,
script d'export, envoi dans l'app). Page de test : **Bibliothèque › Tester le lecteur 3D**.

## Apps Android et iOS

Guide pas à pas : **[docs/APPS_NATIVES.md](docs/APPS_NATIVES.md)** (Android Studio, téléphone en
USB). Une fois `web/.env.native` rempli (copie de `web/.env.native.example`, adresse HTTPS du VPS) :

```bash
npm run android              # build de l'app + ouverture d'Android Studio (puis ▶ Run)
npm run make:native-assets   # refait icônes et écrans de démarrage depuis web/assets/
```

Dans l'app, le patient trouve en plus le menu **Rappels** (notifications de séance). iOS demande
un Mac avec Xcode (`npm run ios`).

## Mise en ligne sur le VPS

Guide pas à pas : **[docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md)**. Toutes les commandes se lancent
depuis ton PC, dans Git Bash, après avoir rempli `deploy/vps.env` (copie de `deploy/vps.env.example`) :

```bash
bash scripts/vps.sh audit     # lecture seule : rien n'est modifié
bash scripts/vps.sh install   # chaque étape demande ton accord
bash scripts/vps.sh deploy    # build + mise en ligne, retour arrière automatique si échec
bash scripts/vps.sh admin     # compte admin PocketBase
```

Ensuite : `seed` (démo fictive), `backup-test`, `pull-backup`, `status`, `logs`.

## Travailler sur plusieurs ordinateurs (PC fixe + portable)

Tout passe par Git : `git pull` en arrivant, `git push` en partant.
Ne sont **pas** dans Git, donc à refaire sur chaque machine :

- `pb/pocketbase.exe` : relancer `scripts\get-pocketbase.ps1` ;
- `web/node_modules` : `npm ci` (après chaque `git pull` qui change `package-lock.json`).
  `npm ci` installe exactement les versions du dépôt sans modifier `package-lock.json`, donc pas
  de conflit au prochain `git pull`. Arrête d'abord `npm run dev` : Windows bloque les fichiers
  en cours d'utilisation (erreur `EPERM`) ;
- `web/.env` et `.env` (racine) : copier les `.env.example` ;
- `pb/pb_data/` : la base locale. C'est normal, chaque machine a la sienne : crée ton compte
  admin puis `npm run seed` pour retrouver les mêmes données de démo. Le schéma, lui, est
  appliqué automatiquement par les migrations au lancement de PocketBase.

## Structure

```
docs/        cahier des charges, journal des décisions, guides
web/         interface SvelteKit (TypeScript), build 100 % statique
pb/          PocketBase : VERSION, migrations, hooks, pb_public (build généré)
assets-3d/   sources Blender, animations et vignettes des exercices de démo (envoyées par le seed)
scripts/     téléchargement de PocketBase, seed, pilotage du VPS (vps.sh)
deploy/      scripts d'installation et de déploiement exécutés sur le VPS
web/android, web/ios   projets natifs Capacitor (générés, puis adaptés : bouton retour, icônes…)
```

## Ressources tierces et licences

| Ressource                                                               | Licence                    | Usage                                                    |
| ----------------------------------------------------------------------- | -------------------------- | -------------------------------------------------------- |
| [Archivo](https://github.com/Omnibus-Type/Archivo) (Omnibus-Type)       | OFL-1.1                    | titres, chiffres, boutons                                |
| [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont) | OFL-1.1                    | tout le texte                                            |
| Données MakeHuman (corps, vêtements, squelette, poids)                  | CC0                        | avatar actuel (MPFB) et ancien mannequin (`make:avatar`) |
| [MPFB](https://github.com/makehumancommunity/mpfb2) (module Blender)    | GPL-3.0 (outil, non livré) | fabrication de l'avatar actuel                           |
| Image de référence : [Meshy](https://www.meshy.ai)                      | CC BY 4.0                  | avatar précédent « femme » (sources gardées)             |
| [TRELLIS](https://github.com/microsoft/TRELLIS) (Microsoft)             | MIT                        | avatar précédent « femme »                               |
| [Mixamo](https://www.mixamo.com) (Adobe)                                | conditions Adobe (gratuit) | avatar précédent « femme »                               |

Les polices sont fournies par les paquets Fontsource et servies par l'app (aucun appel externe).
