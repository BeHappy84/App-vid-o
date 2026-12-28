# CLAUDE.md — KinéSuivi

PWA de suivi de rééducation (espace kiné + espace patient) avec exercices animés en 3D,
prête à devenir une app Android/iOS via Capacitor. Prototype étudiant (Nathan, étudiant en kiné).

**Référence complète : [docs/CAHIER_DES_CHARGES.md](docs/CAHIER_DES_CHARGES.md)** — en cas de doute, il fait foi.
Décisions prises en cours de route : [docs/JOURNAL.md](docs/JOURNAL.md) (date, décision, raison).
Après la phase 7 : tâches dans [docs/BACKLOG.md](docs/BACKLOG.md) (🟢 autonome, 🟡 autonome puis relecture,
🔴 Nathan d'abord), pilotées par l'agent `pilote` (`.claude/agents/pilote.md`). Depuis le 17/12/2026,
le pilote a délégation de Nathan (priorités, idées, charte, dépendances libres, contenu sourcé « à valider ») ;
Il fusionne aussi dans `main` quand toutes les vérifications passent ; ses limites sont dans son fichier.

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
Fins de ligne : LF partout (`.gitattributes`, `eol=lf`), CRLF seulement pour .bat/.cmd/.ps1.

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
région dans `viewer/clips/` (poses et aides communes : `clips/common.ts` — `legTo` jambe par IK
exacte aux longueurs de `skeleton.ts` (`THIGH`, `SHIN`, `HIP_X`, `HIP_DROP`, C9b) (abduction, pied à plat, option `yaw`), `liftLeg`/`peelOff`/`stepPath` (pied qui quitte ou
retrouve le sol sans frotter), `curlLeg` (talon-fesse, cuisse verticale), `chairUnderHand`,
`relaxFoot`, `limb`, `armPose`, `thenAbout`, `swivel`, `walkPose`) ; moteur (IK 3D, sol, appuis
fixes `lock`, `free`, `reach` = main vers un os du corps avec `weight`, `floor` pour une marche ;
positions des specs × `bodyScale`) `viewer/clip-builder.ts`, `npm run make:clips` →
`assets-3d/exercices/` (réécrit tout). Clips faits dans Blender : `assets-3d/exercices-blender/<slug>.glb`,
jamais écrits par un script, prioritaires pour le seed et les vignettes (`scripts/exercise-assets.js`),
vérifiés par `viewer/blender-clips.test.ts` et par `npm run qc:clips` (rapport `<slug>@blender`,
`viewer/qc/blender-qc.ts`) ; retouche d'un clip : `assets-3d/scripts/import_clip.py` (aller-retour
vérifié par `compare_clips.py`). Matériel = nœuds vides `prop_<type>` dans le .glb (chaise, tapis,
élastique, marche, haltère, bâton, table, mur, planche inclinée `incline` (`inclineTop`), vélo `bike` (repères `BIKE`)), dessinés par `viewer/props.ts` et posés par
`placeProp` (la forme garde sa pose locale). Vignettes : `web/scripts/make-thumbnails.mjs`
(lecteur réel, PocketBase + seed lancés ; `--all`, `--floor`).
Contenu des exercices de démo : `scripts/exercise-library.js` (15 fiches animées) + `scripts/exercises/`
(fiches par région, références vérifiées dans `refs.js`, cohérence testée par `web/src/lib/exercise-library.test.ts`) — **toute info clinique (muscles,
dosage, consignes) doit citer une source vérifiable** (champ `sources`) ; `dosage_reference` est
une info pour le kiné, jamais appliquée automatiquement, rangée dans la collection
`exercise_dosages` (lien 1-1 avec l'exercice, **lisible par les kinés seulement** ; enregistrée
avec l'exercice dans une même transaction : `exercise-dosage.ts`).
Patients : connexion par identifiant (choisi à l'activation, route `pb_hooks/patient_accounts.pb.js`) ;
déroulé de séance = logique pure dans `session-flow.ts`, envoi/file hors ligne dans `session-send.ts`.
Alertes (section 7.3) : décisions pures dans `pb/pb_hooks/lib/alert-rules.js` (testées par
`web/src/lib/alert-rules.test.ts`), accès base dans `lib/alerts.js`, branchement dans `alerts.pb.js`.
Graphiques : Chart.js chargé à la demande (`ChartCanvas.svelte`), toujours avec résumé + tableau.
Export CSV (kiné) : `csv-export.ts` (`;`, BOM, heure de Paris, anti-injection), fichier via `platform.download()` (navigateur : téléchargement ; natif : fichier dans le cache puis feuille de partage, plugins Filesystem + Share) ; détail par exercice (rapport imprimable) : `sessions-export.ts`, même format.
Affichage sur téléphone (C16) : `npm run audit:layout` (`web/scripts/layout-audit.mjs`, PocketBase + seed + build, Playwright hors dépôt) échoue si une page déborde, saute (CLS), rebondit ou bloque le zoom ; colonnes de grille en `minmax(0, 1fr)`, tableau large dans `.table-wrap`, jamais `user-scalable=no` ni `overflow-x: hidden` global.
Menu de la barre (20/12) : `AppMenu.svelte` (modèle « disclosure » du W3C, Échap, focus rendu) : rubriques kiné, réglages de l'appareil (thème, taille du texte `text-scale.ts` posée par app.html avant l'affichage, guide vocal côté patient), compte. Recherche de patient : `patient-search.ts` (accents et casse ignorés), `PatientPicker.svelte` (fiche modèle), filtre du tableau de bord.
Accessibilité : groupes de choix faits main (`role="radiogroup"`) → `use:radioGroup` (`radio-group.ts`, flèches + un seul arrêt de tabulation) ; audit rejouable `web/scripts/a11y-audit.mjs` (rapport : docs/AUDIT_ACCESSIBILITE.md).
Vues du lecteur 3D (`viewer/views.ts`) : vue de départ = `exercises.default_view` choisie par le kiné ; en miroir la caméra passe de l'autre côté ; tronc horizontal (allongé, quatre pattes) : vues tournées par `bodyYaw` pour que « Profil » reste sur le côté du corps.
Effort perçu (CR10 de Borg, version séance de Foster) et durée : logique pure `effort.ts` ;
`sessions.effort_rpe` est un `select` "0"…"10" (vide = non renseigné, car un `number` PocketBase
vaut 0 par défaut) ; seuil d'alerte `programs.effort_threshold` fixé par le kiné (0 = aucun).
Récompenses patient (B9) : logique pure `rewards.ts` (semaines tenues, badges, rien sur le
serveur), règles de kiné non négociables : jamais de récompense pour en faire plus que prescrit,
douleur et pause ne cassent jamais la série, aucun score côté kiné ; masquables (`reward-prefs.ts`).
Activité au quotidien (B6) : collection `daily_activities` (jour = texte « AAAA-MM-JJ », hook
`daily_activities.pb.js` + règles pures `lib/activity-rules.js`), logique `activity.ts`, envoi et
file hors ligne `activity-api.ts` (on envoie la nouvelle valeur, jamais un écart).
VPS (guide : docs/DEPLOIEMENT.md) : Claude n'a pas accès au VPS ; Nathan lance `scripts/vps.sh`
depuis Git Bash. `vps.sh deploy` refuse une autre branche que `main`. Build et archive communs au
PC et au VPS : `deploy/build-release.sh` (PWA + paquet natif, `npm ci --ignore-scripts`) et
`deploy/pack-release.sh` (archive avec `COMMIT`). **Mise à jour automatique** (18/12) : timer
`kine-app-update` (15 min) → `deploy/server/auto-update.sh` (root : fetch de `main` par clé de
déploiement en lecture seule ; build par l'utilisateur `kineupdate`, MemoryMax 1,2 Go ; hooks,
migrations et scripts pris dans le dépôt, jamais dans le résultat du build ; abandon d'un commit
après 2 échecs) ; décisions pures `update-lib.sh` (Node épinglé + SHA-256, clé SSH de GitHub
épinglée) ; mise en place `auto-update-setup.sh` (`vps.sh auto-update-setup`) ; tests
`web/src/lib/deploy-scripts.test.ts` (Linux, root) ; essai complet `sudo bash
deploy/dry-run-auto-update.sh --from 85fd164 --user <u>`. `pb_public/version.json` = commit en ligne. Échec de mise à jour (C12) : `auto-update.sh` écrit `/opt/kine-app/status/update-status.json` (cause d'une liste fermée, `public_cause`), route kiné `GET /api/kinesuivi/update-status` (`update_status.pb.js`, revérifié par `lib/update-status-rules.js`), bandeau `UpdateStatusBanner.svelte`. Scripts serveur dans `deploy/server/` (bash, `set -euo pipefail`, shellcheck propre,
toute action passe par `step` = accord de Nathan, rien d'existant modifié). Installation dans
`/opt/kine-app` (utilisateur `kineapp`, service `kine-app`, `TZ=Europe/Paris`). Réglages de prod
(sauvegardes, limites, proxy de confiance, noindex) : `pb_hooks/production.pb.js`, actif seulement
avec `KINESUIVI_ENV=production`.
Apps natives (guide : docs/APPS_NATIVES.md) : Capacitor 9 (Node ≥ 24), `web/capacitor.config.ts`,
appId `fr.kinesuivi.prototype`. Build natif = `vite build --mode native` → `web/build-native`
(SvelteKit seul, sans plugin PWA ; `PUBLIC_PB_URL` HTTPS obligatoire dans `web/.env.native`).
Mise à jour à chaud (C7) : plugin `@capawesome/capacitor-live-update` (MIT) via `platform.liveUpdate`,
décisions pures `app-update.ts`, déroulé `app-update-sync.ts` (ready() d'abord, jamais pendant une
séance, bascule au prochain démarrage), branchement `app-updater.svelte.ts` (layout racine),
version affichée `AppVersion.svelte`. Version = date UTC du commit + 7 car. (`scripts/app-version.mjs`,
constante `__APP_VERSION__`). Paquet : `scripts/make-app-bundle.mjs` ; signé sur le VPS par
`publish-app-update.sh` (clé privée `/opt/kine-app/keys/`, JAMAIS dans le dépôt) ; clé publique
`web/live-update-public.pem` (sans elle : aucune mise à jour acceptée). **Plugin natif ajouté ou mis
à jour = `versionCode` (android/app/build.gradle) ET `web/native-compat.json` augmentés** (test
`app-bundle.test.ts`).
Rappels de séance : logique pure `reminders.ts`, orchestration `reminder-sync.ts`, plugin via
`platform.ts`. Piège : ne JAMAIS résoudre une promesse avec un plugin Capacitor (Proxy qui répond
à `then`) → passer par `plainBackend()`. Bouton retour Android : `MainActivity.java`.
Mesures de suivi (A8) : `assessments` (kiné écrit, patient lit), définitions et sources des tests
dans `assessments.ts`, jamais d'interprétation (pas de norme ni de couleur de jugement).
Lecture facile (B8) : réglage par appareil `display-prefs.svelte.ts` (classe `easy-read` sur
`<html>`), découpage pur `easy-read.ts` (le texte de la fiche est réorganisé, jamais réécrit),
voix via `platform.speak` (navigateur : speechSynthesis ; natif : plugin text-to-speech).
Guide vocal de séance (B3) : phrases pures `voice-guide.ts` (ne disent que ce que l'écran affiche),
réglage `voiceGuide` dans `display-prefs.svelte.ts`, branché dans `ExerciseStep.svelte`.
Paliers de progression (B7) : collection `item_stages` (kiné du programme seulement, aucun hook :
l'app rappelle, le kiné applique), logique pure `stages.ts`, accès `stages-api.ts` (application = batch).
Couleurs (B1b + charte « Club » du 12/12) : toute couleur d'interface = variable de `app.css` (jamais de
couleur en dur) ; mode sombre = charte Club (anthracite, orange) dans `:root[data-theme='dark']` (écran
seulement), **par défaut** (`DEFAULT_THEME_PREF`, `theme.svelte.ts`) ; clair = version papier de la charte
(aussi à l'impression) ; noms de la charte (`--color-success`…) = alias des noms B1b ; contrastes testés par
`theme-contrast.test.ts` ; graphiques : `recolorChart` ; audit sombre : `a11y-audit.mjs --dark`.
Logo « K articulé » (18/12) : dessin unique `web/src/lib/brand.ts` → `npm run make:brand` (favicon, icônes PWA, `web/assets/`)
puis `make:native-assets` ; dans l'interface, le K articulé EST la première lettre du nom (20/12) : SVG en ligne `.wordmark` (styles d'app.css, mêmes tracés que `MARK_PATHS`, lu « KinéSuivi » par un texte caché) dans les barres kiné/patient, la connexion et l'écran de lancement ; favicon et icônes = K seul (pas de composant : un module de plus coûte 0,5 s en 3G) ;
écran de lancement CSS dans `app.html` (1,85 s, ≤ 2 s depuis la demande de Nathan du 19/12 ; l'app se charge dessous ;
toucher ou touche = passer, ce toucher n'active rien dessous ; une fois par lancement ; coupé en mouvement réduit, à l'impression et en natif), testé par `brand.test.ts`.
Barres de navigation anthracite : classe `.on-nav` (palette sombre dans les deux thèmes).
Polices (OFL, servies par l'app) : Archivo (titres, boutons en capitales condensées), Atkinson Hyperlegible Next.
Animations en natif : cache-first dans `viewer/file-cache.ts` (le service worker le fait en PWA).
Contrôle qualité des clips (C1) : `viewer/qc/` (sol, matériel, glissement des appuis, amplitudes
sourcées `joint-limits.ts` (en charge : cheville 40°, poignet paume au sol 85° — Mullerpatan 2019), interpénétration, à-coups, boucle, côté), `npm run qc:clips` →
docs/QUALITE_CLIPS.md ; défauts graves restants listés dans `qc/known-grave-defects.json` (ne
s'allonge jamais sans raison dans le journal) ; exceptions voulues d'un clip : `spec.qc` (`slides`,
`rightSideMoves`, `passive`, toujours avec raison, listées dans le rapport). Le mannequin du contrôle
suit `skeleton.ts` (proportions MPFB). Tout clip modifié : `npm run qc:clips` sans défaut grave, PUIS
vérification à l'image (le contrôle ne voit ni un corps qui flotte ni un geste parasite, idée C6),
`make:clips`, vignettes, cahier B4.
Corps qui flotte / geste parasite (C6) : repères par clip dans `spec.qc` — `contacts` (os au contact du sol, du matériel
ou du corps, `targets`) et `still` (articulation immobile, `tolerance`) ; le corps entier doit toucher à chaque image ;
anciens clips de C2 bis gardés dans `qc/fixtures-c6/` (test `c6-floating.test.ts`). Images d'une boucle dans le vrai lecteur : `web/scripts/clip-frames.mjs` (exemples : `docs/clips-d3/`). B4 d'un clip seul : `make-review-sheet.mjs --only=<slug>`.
Ombre de contact (B2) : `viewer/contact-shadow.ts` (ellipse des os à moins de 30 cm du sol), recalculée à chaque image.
FC de fin de séance (B11) : `sessions.heart_rate` (0 = vide), réglages kiné `programs.ask_heart_rate`,
`hr_target_min/max`, `hr_alert` ; logique pure `heart-rate.ts` ; aucune zone calculée par l'app.
Essoufflement et saturation (B12) : `sessions.dyspnea` (select comme `effort_rpe`), `sessions.spo2` (0 = vide),
réglages kiné `ask_dyspnea`/`dyspnea_alert` (≥) et `ask_spo2`/`spo2_alert` (≤) ; logique `breathing.ts`.
Programmes modèles (D2) : collection `program_templates` (kinés en lecture seule, aucune écriture depuis l'app, aucun lien patient),
contenu `scripts/program-templates/` (lots, sources = refs.js seulement, testé par `program-templates.test.ts`), logique `program-templates.ts` ;
le kiné copie un modèle dans le BROUILLON d'un nouveau programme (`/kine/programs/new?patient=…&modele=…`), inactif par défaut,
côtés à choisir, paliers datés créés avec lui ; jamais de suggestion selon un diagnostic. Relecture : `npm run make:templates-review`.
30 modèles (lots 1 à 6) ; un palier de modèle ne change que ce qu'il précise ; jamais de seuil (effort, FC, SpO2) dans un modèle.
Contenu de référence en ligne (19/12) : fiches de la bibliothèque + clips + vignettes, dosages et modèles arrivent
SANS seed à chaque mise en ligne : `deploy/pack-release.sh` fabrique `pb_content/` (`scripts/make-reference-content.js`,
valeurs communes avec le seed dans `scripts/reference-content.js`), appliqué APRÈS le démarrage par `pb_hooks/reference_content.pb.js`
(tâche planifiée chaque minute + route admin `POST /api/kinesuivi/reference-sync` ; jamais pendant le démarrage, un échec ne fait
jamais revenir en arrière ; décisions pures `lib/reference-sync-rules.js`, mémoire `reference_sync`, admin seulement) ;
`pack-release.sh` trouve seul le Node épinglé (l'auto-update.sh EN PLACE sur le VPS est celui de la version en ligne) ;
par slug, empreinte du paquet, fiche modifiée ou validée par un kiné jamais écrasée, rien supprimé. **Nouveau champ de
référence = l'ajouter à `FIELDS`** (test `reference-sync-rules.test.ts`) ; essai réel `tests/rules/reference-sync.test.ts`.
Historique d'activité côté kiné (D14) : logique pure `activity-history.ts` (semaines, chiffres clés, écarts = soustractions, résumé sans mot de jugement), `ActivitySummary.svelte` (graphique + tableau visible + grille jour par jour) ; seed : activités de démo AJOUTÉES À LA FIN de `walks` (identifiants stables).
Fractionné guidé (D13) : `program_items.work_seconds` > 0 (avec `sets` = intervalles, `rest_seconds` = récup, `warmup_minutes`, `cooldown_minutes`) ; logique pure `intervals.ts` (jamais d'intensité fixée par l'app), chrono `interval-timer.svelte.ts`, carte dans `ExerciseStep.svelte` ; démo Léo = `seeditemfrac001` (identifiant à part : ne jamais insérer dans la liste numérotée du seed). Paliers (D15) : `item_stages` a les mêmes durées (`work_seconds`…) ; `dosageOf` les copie toujours, un palier garde la nature de l'exercice, un palier sans durées ne transforme jamais un fractionné (`applyStageWrites`) ; démo `seedstagfrac001`.
Rappel patient « pas de séance » (D12) : `idle-reminder.ts` (seuil du kiné via `inactivity.ts`, texte neutre testé), masquage par période `idle-reminder-prefs.ts`.
Copie d'un programme vers un autre patient (D11) : `program-copy.ts` → même brouillon que les modèles (`?copie=<programme>`), inactif, côtés G/D à rechoisir, seuils/pause/consigne non copiés.
Tableau de bord (D10) : tri et filtres purs dans `dashboard.ts` ; « sans séance » = `inactivity.ts`, copie de la règle d'alerte du serveur (concordance testée), toujours le seuil du kiné.
Fiche patient (kiné) : carte « dernière séance » en haut (D9), logique pure `last-session.ts` (valeurs saisies, seul repère = seuil de douleur du kiné).
Étirements (D17) : routines = `program_templates` de catégorie `souplesse` (`scripts/program-templates/routines-etirement.js`),
rubrique `/kine/etirements` ; le patient ne voit QUE les routines ouvertes par son kiné : collection `patient_routines`
(copie, `exercises` écrit par le serveur `patient_routines.pb.js` + `lib/routine-rules.js`, qui ouvre la lecture de ces fiches) ;
logique pure `stretch-routines.ts`, page patient `/patient/etirements/[id]` (rien n'est enregistré).
Rubrique « Tests » (D18) : fiches de référence statiques `clinical-tests.ts` (sources lues seulement, « à valider », aucune
conclusion), page `/kine/tests` (recherche, filtres, mode révision) ; testing analytique (D18b) dans `clinical-tests-mmt.ts`
(ce qu'aucune source lue ne dit = « Non décrit par les sources lues », sources aussi dans `refs.js`, concordance testée).
Consigne de sécurité (A14) : `programs.safety_note` écrite par le kiné, affichée par `SafetyNote.svelte` (début et fin de séance).
Cahier de relecture (B4, pour N1) : `docs/relecture/` généré par `web/scripts/make-review-sheet.mjs`
(`--text-only` : pages seules) ; logique `review-sheet.ts`. À régénérer quand une fiche ou un clip change.
Performance (A5) : gzip + cache long servis par PocketBase (`pb_hooks/http.pb.js`, règles `lib/http-rules.js`) ;
données patient lues EN PARALLÈLE, filtrées par le compte (`patient.user = …`, `patient-data.ts`), jamais en chaîne.

## Phases (détail : section 13 du cahier des charges)

0 Installation · 1 Base & règles d'accès · 2 Espace kiné · 3 Lecteur 3D & outillage ·
4 Espace patient · 5 Suivi & alertes · 6 Mise en ligne VPS · 7 Apps Android/iOS

Phase en cours : voir la fin de docs/JOURNAL.md (dernière phase terminée et validée).
