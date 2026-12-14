# CLAUDE.md — KinéSuivi

PWA de suivi de rééducation (espace kiné + espace patient) avec exercices animés en 3D,
prête à devenir une app Android/iOS via Capacitor. Prototype étudiant (Nathan, étudiant en kiné).

**Référence complète : [docs/CAHIER_DES_CHARGES.md](docs/CAHIER_DES_CHARGES.md)** — en cas de doute, il fait foi.
Décisions prises en cours de route : [docs/JOURNAL.md](docs/JOURNAL.md) (date, décision, raison).

## Stack (tout gratuit / open source)

- `web/` : SvelteKit + TypeScript, `adapter-static` (SPA, `fallback: 'index.html'`, aucun SSR), Vite
- PWA : `@vite-pwa/sveltekit` — natif plus tard : Capacitor (phase 7)
- 3D : Three.js (GLTFLoader, AnimationMixer, OrbitControls) — un avatar unique + clips `.glb` sans maillage
- Backend : PocketBase (version épinglée dans `pb/VERSION`), SDK JS `pocketbase`
  - schéma = migrations JS dans `pb/pb_migrations/` (jamais seulement à la main dans l'admin)
  - logique serveur (alertes, invitations) dans `pb/pb_hooks/`
  - en prod, PocketBase sert le build depuis `pb/pb_public/` (un seul processus)
- Tests : Vitest — Graphiques : Chart.js ou SVG fait main — 3D : Blender

## Règles non négociables

1. **Budget 0 €** : aucune API payante, aucun service demandant une carte bancaire.
   **Demander à Nathan avant toute nouvelle dépendance** (en donnant sa licence).
2. **Données fictives uniquement** (VPS non certifié HDS). Bandeau « Prototype — données fictives uniquement » sur toutes les pages.
3. **Le kiné décide** : l'app ne diagnostique pas, ne recommande pas, ne modifie jamais un programme
   d'elle-même. Elle affiche, enregistre, alerte selon des seuils fixés par le kiné. Doute → ne pas coder, noter dans JOURNAL.md.
4. **Prêt pour Capacitor dès le départ** : build 100 % statique, `PUBLIC_PB_URL` configurable,
   tout ce qui dépend de la plateforme passe par `web/src/lib/platform.ts`, `env(safe-area-inset-*)`,
   pas de service worker en natif, liens externes ouverts dans le navigateur du téléphone.
5. **Sécurité** : un patient ne voit que ses données, un kiné que ses patients (règles testées).
   Secrets dans `.env` (jamais commité), fournir `.env.example`.
6. **VPS** : ne rien toucher avant la phase 6 ; ensuite audit en lecture seule, puis rien sans accord
   explicite, commande par commande. Ne jamais toucher aux services existants.

## Façon de travailler

- Parler **en français** à Nathan ; expliquer en détail quand il demande.
- **Une phase à la fois** (section 13). Fin de phase : récap, comment tester, mise à jour de
  `docs/JOURNAL.md`, commit, puis **stop** et attendre le feu vert.
- Max 5 questions bloquantes avant d'écrire le code d'une phase.
- Code en anglais (variables, fonctions, champs) ; textes d'interface et commentaires en français.
- TypeScript strict, code bien découpé, parties complexes commentées. La solution la plus robuste, pas la plus simple.
- Tester la logique métier (assiduité, alertes, règles d'accès) avec Vitest.
- Vérifier que chaque fonctionnalité marche aussi en app native, pas seulement dans le navigateur.
- Petits commits clairs. Mettre à jour ce fichier quand une règle change.
- UI : patient = mobile d'abord, boutons ≥ 48 px, contraste élevé, tutoiement ;
  kiné = tablette/ordinateur ; jamais d'info portée uniquement par la couleur.

## Commandes utiles

Nathan est sous **Windows** (PowerShell) ; les équivalents Linux/Mac sont dans le README.

```bash
# Télécharger PocketBase (version de pb/VERSION, SHA-256 vérifié)
./scripts/get-pocketbase.sh          # Windows : scripts\get-pocketbase.ps1
# Backend (admin : http://127.0.0.1:8090/_/)
cd pb && ./pocketbase serve
# Interface (http://localhost:5173)
cd web && npm ci && npm run dev      # téléphone en Wi-Fi : npm run dev:lan
# App Android (web/.env.native rempli) : build + ouverture d'Android Studio
cd web && npm run android
# Vérifs (test:rules lance un PocketBase jetable : binaire requis)
cd web && npm run check && npm test && npm run test:rules && npm run lint
# Données de démo fictives (PocketBase lancé, .env racine rempli)
cd web && npm run seed
# Build statique → pb/pb_public (servi par PocketBase)
cd web && npm run build
```

SvelteKit 3 : alias `#lib/...` (pas `$lib`) avec l'extension `.ts` ; variables d'env dans `web/src/env.ts`.
PocketBase : toute règle d'accès passe par `requireAuth()` (migration initiale) — sans connexion,
`@request.auth.id` vaut "" et égale les relations vides. Toute nouvelle règle = un test dans
`web/tests/rules/`. Dates de séance : `performed_at` (fixé par le serveur), pas `created`.
3D : moteur dans `web/src/lib/viewer/` (Three.js chargé à la demande), composant `Viewer3D.svelte`
(vue de départ = champ `default_view` de l'exercice, choisi par le kiné, vide = trois-quarts).
Avatar `web/static/3d/avatar.glb` = femme MPFB (MakeHuman, CC0) : `web/scripts/import-mpfb.ts` sur
`assets-3d/sources/mpfb/` (JSON + 2 planches, tenue peinte sur la peau ; Blender : `assets-3d/avatar/avatar-mpfb.blend`),
os aux longueurs de ce corps (`skeleton.ts`) ; orientations de repos (os alignés, bras le long du corps) à ne
jamais changer ; changer une longueur d'os = `npm run make:clips` + `make:test-assets` + réimport de l'avatar
(positions de bassin/appuis des clips écrites pour un bassin à 0,95 m, mises à l'échelle par `bodyScale`) ;
.glb < 5 Mo sinon le build PWA échoue (`maximumFileSizeToCacheInBytes`, vite.config.ts). Style du lecteur
(`VIEWER_SCENE`, `viewer/style.ts`) : `salle` (adopté le 13/12/2026) = personnage gris `static/3d/avatar-gris.glb`
dérivé d'avatar.glb (mêmes os ; `npm run make:grey-avatar` après tout réimport de l'avatar) dans une petite salle
de sport sombre dessinée par le code (`viewer/gym-room.ts`, murs cachés quand la caméra passe derrière, décor hors du
miroir) ; `studio` = ancien style (avatar habillé, fond clair). Sol dessiné par le code (`viewer/floor.ts`). Avatar
précédent (femme Mixamo) : `import-mixamo.ts`, sources `assets-3d/sources/femme/`. Ancien
mannequin MakeHuman : `npm run make:avatar -- <clone makehuman>`. Noms d'os = `viewer/skeleton.ts` (style « Game engine ») ; guide Blender : docs/PIPELINE_3D.md.
Exercice d'un seul côté : animé à GAUCHE, miroir automatique si le kiné prescrit le côté droit.
Clips de démo générés par le code : 15 de base dans `viewer/exercise-clips.ts`, les autres par
région dans `viewer/clips/` (poses et aides communes : `clips/common.ts` — `legTo` jambe par IK,
`limb`, `thenAbout`, `walkPose`) ; moteur (IK, sol, appuis fixes, `floor` pour une marche,
`free`) `viewer/clip-builder.ts`, `npm run make:clips` → `assets-3d/exercices/` (réécrit tout). Clips faits
dans Blender : `assets-3d/exercices-blender/<slug>.glb`, jamais écrits par un script, prioritaires pour le
seed et les vignettes (`scripts/exercise-assets.js`), vérifiés par `viewer/blender-clips.test.ts` ; retouche
d'un clip : `assets-3d/scripts/import_clip.py` (aller-retour vérifié par `compare_clips.py`). Matériel =
nœuds vides `prop_<type>` dans le .glb (chaise, tapis, élastique, marche, haltère, bâton,
table, mur), dessinés par `viewer/props.ts`. Piège : un membre « bloqué » (lock) ne doit pas
avoir d'écart latéral (Z), l'IK ne travaille que dans le plan sagittal. Vignettes :
`web/scripts/make-thumbnails.mjs` (lecteur réel, PocketBase + seed lancés).
Contenu des exercices de démo : `scripts/exercise-library.js` (15 fiches animées) + `scripts/exercises/`
(fiches par région, références vérifiées dans `refs.js`, cohérence testée par `web/src/lib/exercise-library.test.ts`) — **toute info clinique (muscles,
dosage, consignes) doit citer une source vérifiable** (champ `sources`) ; `dosage_reference` est
une info pour le kiné, jamais appliquée automatiquement.
Patients : connexion par identifiant (choisi à l'activation, route `pb_hooks/patient_accounts.pb.js`) ;
déroulé de séance = logique pure dans `session-flow.ts`, envoi/file hors ligne dans `session-send.ts`.
Champs réservés au kiné (`dosage_reference`) : masqués aux autres par `pb_hooks/field_visibility.pb.js`.
Alertes (section 7.3) : décisions pures dans `pb/pb_hooks/lib/alert-rules.js` (testées par
`web/src/lib/alert-rules.test.ts`), accès base dans `lib/alerts.js`, branchement dans `alerts.pb.js`.
Graphiques : Chart.js chargé à la demande (`ChartCanvas.svelte`), toujours avec résumé + tableau.
VPS (guide : docs/DEPLOIEMENT.md) : Claude n'a pas accès au VPS ; Nathan lance `scripts/vps.sh`
depuis Git Bash. Scripts serveur dans `deploy/server/` (bash, `set -euo pipefail`, shellcheck propre,
toute action passe par `step` = accord de Nathan, rien d'existant modifié). Installation dans
`/opt/kine-app` (utilisateur `kineapp`, service `kine-app`, `TZ=Europe/Paris`). Réglages de prod
(sauvegardes, limites, proxy de confiance, noindex) : `pb_hooks/production.pb.js`, actif seulement
avec `KINESUIVI_ENV=production`.
Apps natives (guide : docs/APPS_NATIVES.md) : Capacitor 9 (Node ≥ 24), `web/capacitor.config.ts`,
appId `fr.kinesuivi.prototype`. Build natif = `vite build --mode native` → `web/build-native`
(SvelteKit seul, sans plugin PWA ; `PUBLIC_PB_URL` HTTPS obligatoire dans `web/.env.native`).
Rappels de séance : logique pure `reminders.ts`, orchestration `reminder-sync.ts`, plugin via
`platform.ts`. Piège : ne JAMAIS résoudre une promesse avec un plugin Capacitor (Proxy qui répond
à `then`) → passer par `plainBackend()`. Bouton retour Android : `MainActivity.java`.
Animations en natif : cache-first dans `viewer/file-cache.ts` (le service worker le fait en PWA).

## Phases (détail : section 13 du cahier des charges)

0 Installation · 1 Base & règles d'accès · 2 Espace kiné · 3 Lecteur 3D & outillage ·
4 Espace patient · 5 Suivi & alertes · 6 Mise en ligne VPS · 7 Apps Android/iOS

Phase en cours : voir la fin de docs/JOURNAL.md (dernière phase terminée et validée).
