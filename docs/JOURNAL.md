# Journal des décisions

Format : date — décision — raison.

## Phase 0 — Installation

- **2026-12-10 — Contexte de Nathan.** Ordinateurs Windows (PC fixe pour tester, portable en
  déplacement), téléphone Android, pas de Mac mais un iPad. Blender pas encore installé.
  → README orienté Windows/PowerShell et travail synchronisé par Git. Pour l'app iOS (phase 7),
  il faut un Mac avec Xcode : l'iPad peut tester la **PWA** sous Safari, mais pas compiler l'app
  native. À revoir en phase 7 (par exemple en empruntant un Mac).

- **2026-12-10 — PocketBase épinglé en 0.40.6** (`pb/VERSION`). C'est la dernière version publiée
  sur GitHub (23/10/2026). Le dépôt GitHub de PocketBase a été **archivé le 26/10/2026** : le projet
  a annoncé déménager vers `ganigeorgiev.com`, qui ne proposait pas encore de releases au moment de
  la v0.40.6. Les fichiers de la 0.40.6 restent téléchargeables sur GitHub, et le script vérifie
  leur somme SHA-256.
  → Les scripts acceptent la variable `PB_DOWNLOAD_BASE` pour changer d'hébergement sans réécrire
  le code. Avant la phase 6, vérifier s'il existe une version plus récente et où la télécharger.

- **2026-12-10 — SvelteKit 3 / Svelte 5 / Vite 8 / TypeScript 6.** Versions actuelles du
  générateur officiel (`sv create`). Particularités de SvelteKit 3 :
  - l'alias `$lib` est remplacé par `#lib` (_subpath imports_ de Node, défini dans
    `web/package.json`), et les imports TypeScript se font **avec l'extension**
    (`#lib/platform.ts`) ;
  - les variables d'environnement sont déclarées dans `web/src/env.ts` (`defineEnvVars`), puis
    lues via `$app/env/public`. `PUBLIC_PB_URL` est `static` : sa valeur est inscrite au build,
    seul moyen de la fournir à une app 100 % statique ou native.

- **2026-12-10 — Build directement dans `pb/pb_public/`**, avec `fallback: 'index.html'` et
  `ssr = false`. PocketBase sert ce dossier et renvoie `index.html` pour toute URL inconnue
  (navigation SPA, testée sur `/kine/dashboard`). Capacitor attend aussi `index.html`.

- **2026-12-10 — Dépendances validées par Nathan** (toutes MIT, sauf TypeScript en Apache-2.0) :
  svelte, @sveltejs/kit, @sveltejs/adapter-static, @sveltejs/vite-plugin-svelte, vite,
  typescript, svelte-check, pocketbase (SDK JS 0.29), vitest, prettier, prettier-plugin-svelte.
  ESLint, bien que proposé en option, n'est pas ajouté pour l'instant : `svelte-check` (types) et
  Prettier (forme) suffisent à ce stade.

- **2026-12-10 — PWA (`@vite-pwa/sveltekit`) reportée en phase 4**, comme prévu par le cahier
  des charges. L'activer dès la phase 0 obligerait à gérer le cache du service worker pendant
  tout le développement. `platform.canUseServiceWorker` est déjà prêt : faux en natif.

- **2026-12-10 — `platform.ts` construit par une fabrique `createPlatform(env)`**, pour être testé
  sans navigateur. Capacitor n'est pas installé : il est détecté par l'objet global `Capacitor`
  qu'il injecte dans l'app native. Le stockage passe par localStorage, avec un repli en mémoire
  si celui-ci est bloqué.

- **2026-12-10 — `robots.txt` (Disallow: /) et `<meta name="robots" content="noindex">`** dès
  maintenant (section 12.8).

### Points du cahier des charges à traiter en phase 1

- PocketBase ≥ 0.23 n'ajoute plus automatiquement les champs `created` et `updated` aux
  nouvelles collections : il faudra les déclarer (`autodate`) dans les migrations.
- La collection `users` devra **interdire l'inscription publique**. Sinon n'importe qui pourrait
  créer un compte `role = kine`. Les patients passeront par la route d'invitation, les kinés
  seront créés par l'admin ou le seed.

### Statut

- **2026-12-10 — Phase 0 validée par Nathan** (PocketBase + interface lancés sur son PC).

## Phase 1 — Base de données et règles d'accès

- **2026-12-10 — Schéma dans une seule migration** `pb/pb_migrations/1796920000_create_schema.js`
  (toutes les collections de la section 6, index, règles), avec un retour arrière testé
  (`migrate down` / `up`). Les évolutions futures se feront par de **nouvelles** migrations,
  jamais en modifiant celle-ci une fois déployée.

- **2026-12-10 — Faille trouvée par les tests, corrigée : `@request.auth.id != ""` devant
  TOUTES les règles** (fonction `requireAuth()`). Sans connexion, `@request.auth.id` vaut "" :
  la règle `user = @request.auth.id` devenait vraie pour une fiche patient sans compte (champ
  `user` vide). Un visiteur anonyme pouvait donc lire la fiche et le programme de Jade (patiente
  pas encore inscrite). Un test de non-régression a été ajouté.

- **2026-12-10 — Écart au cahier des charges : `sessions.performed_at`** (date de la séance) en plus
  de `created`. PocketBase force `created` à l'instant de l'écriture, même pour l'admin : le seed
  ne pouvait donc pas créer de séances passées. `performed_at` est imposé à « maintenant » par le
  serveur (`pb_hooks/data_integrity.pb.js`) pour tout le monde sauf l'admin : un patient ne peut
  pas antidater une séance. Les calculs d'assiduité et d'alertes (phase 5) utiliseront
  `performed_at`.

- **2026-12-10 — Écart au cahier des charges : un patient lit aussi les exercices de SON
  programme**, même s'ils ne sont pas encore « validés ». Sans cela, le patient ne pourrait pas
  voir les exercices que son kiné lui a prescrits (c'est le kiné qui décide). Les autres exercices
  non validés restent invisibles pour les patients.

- **2026-12-10 — Règles précisées** (l'intention de la section 6, rendue stricte) :
  - `users` : **aucune inscription publique** ; on ne peut pas changer son `role` ; un patient
    voit le compte de son kiné, un kiné ceux de ses patients. Le champ `name` devient obligatoire.
    Le champ `avatar` d'origine de PocketBase est conservé (inutilisé pour l'instant).
  - `patients` : le kiné ne peut ni transférer un patient à un autre kiné, ni remplir `user` à la
    main. Le lien vers un compte se fera par la route d'invitation, côté serveur (phase 4).
  - `invitations` : le code (8 caractères, sans 0/O ni 1/I/L) est **généré par le serveur** ; le
    kiné ne peut ni le choisir, ni marquer l'invitation comme utilisée, ni la modifier (il la
    supprime et en recrée une). `expires_at` est fourni par le kiné : à fixer côté serveur en
    phase 2 si on le juge utile.
  - `exercises` : tous les kinés modifient la bibliothèque commune, sans pouvoir changer l'auteur ;
    **suppression réservée à l'admin** (un exercice peut être utilisé dans des programmes).
  - `programs` : **un seul programme actif par patient, garanti par un index unique partiel**
    (la base refuse le second). Valeurs par défaut (seuil 6, pause auto activée, 4 jours
    d'inactivité) appliquées par un hook si le kiné ne les envoie pas.
  - `sessions` / `session_items` : créées seulement par le patient concerné, sur son programme
    **actif** ; jamais modifiées ni supprimées. Les `session_items` doivent être ajoutés dans les
    24 h suivant la séance et appartenir au même programme.
  - `alerts` : création réservée au serveur ; le kiné ne peut modifier que `read`.
  - Suppression d'un patient → suppression en cascade de ses notes, invitations, programmes,
    séances et alertes.

- **2026-12-10 — Champs numériques : jamais `required` quand 0 est une vraie valeur** (douleur 0/10,
  repos 0 s), car PocketBase considère 0 comme « vide ». À valider côté interface.

- **2026-12-10 — `scripts/seed.js` sans dépendance** (`fetch` de Node). Il utilise des identifiants
  fixes préfixés `seed`, pour pouvoir se relancer sans doublon ni toucher aux autres données. Les
  e-mails sont en `@exemple.test` (domaine réservé, qui n'existe pas), avec un mot de passe de démo
  commun. Données conçues pour les phases suivantes : douleur en hausse chez Rose, inactivité chez
  Hugo, invitation en attente pour Jade.

- **2026-12-10 — Tests de règles** (`npm run test:rules`, 47 tests) : ils démarrent un PocketBase
  jetable sur un dossier temporaire, appliquent les migrations, lancent le seed, puis vérifient ce
  que chaque profil (anonyme, patient, kiné, autre kiné) peut et ne peut pas faire.

- **2026-12-10 — `@types/node` ajouté** (MIT, développement uniquement, accord de Nathan) : `tests/`
  et le seed sont maintenant vérifiés par `npm run check`.

### Statut

- **2026-12-10 — Phase 1 validée par Nathan** (seed testé chez lui).

## Phase 2 — Espace kiné

### Décisions

- **2026-12-10 — API batch de PocketBase activée** (migration `1796930000_enable_batch.js`).
  L'enregistrement d'un programme (programme + ajouts/suppressions/modifications d'exercices) part
  en **une seule transaction** : tout passe ou rien ne change. Pas de programme à moitié enregistré.
- **2026-12-10 — Identifiants générés côté interface** (15 caractères `a-z0-9`, format PocketBase),
  pour pouvoir relier dans une même transaction un programme neuf et ses exercices.
- **2026-12-10 — Activer un programme désactive l'autre programme actif du patient** dans la même
  transaction, et l'éditeur prévient le kiné avant. C'est une action du kiné, pas de l'app.
- **2026-12-10 — Statut « en pause » : motif obligatoire.** Le bouton « Remettre en route » de la
  fiche patient montre le motif, demande confirmation, réactive l'exercice et efface le motif.
- **2026-12-10 — Variantes plus facile / plus difficile** : l'éditeur propose de remplacer
  l'exercice par sa variante ; c'est le kiné qui clique, rien d'automatique (règle 3).
- **2026-12-10 — Calculs d'assiduité écrits dès maintenant** (formules de la section 7.4, testés)
  pour la colonne « Assiduité 7 j » du tableau de bord. Les courbes et alertes complètes restent en
  phase 5.
- **2026-12-10 — Invitation valable 7 jours**, code affiché en `ABCD EFGH`. L'activation du compte
  par le patient arrive en phase 4.
- **2026-12-10 — Texte enrichi minimal et sûr** : on stocke seulement des `<p>`/`<br>` avec le texte
  échappé, et on l'affiche comme du texte. Aucun `{@html}` dans l'app, donc pas d'injection de code.
- **2026-12-10 — Actions destructrices (supprimer patient/programme) confirmées par `confirm()`**,
  qui marche aussi en natif. Supprimer un exercice reste réservé à l'admin.
- **2026-12-10 — Reporté** : aperçu 3D dans la bibliothèque (phase 3), courbe de douleur, page
  d'impression et alertes automatiques (phase 5).

### Vérifications

- 61 tests unitaires, 47 tests de règles, `check` et `lint` sans erreur.
- Parcours complet testé dans un navigateur automatisé (19 étapes : connexion, création patient,
  code d'invitation, note privée, programme de 4 exercices réordonnés, validations, pause et remise
  en route, second programme actif, filtres, création d'exercice avec fichiers, slug en double
  refusé, déconnexion, patient refusé dans l'espace kiné).

### Statut

- **2026-12-10 — Phase 2 validée par Nathan** (patient, programme de 4 exercices et invitation
  créés chez lui).
- **2026-12-10 — `npm ci` au lieu de `npm install`** dans le README : `npm install` modifiait
  `package-lock.json` sur Windows et bloquait le `git pull` suivant.

## Phase 3 — Lecteur 3D et outillage

### Décisions

- **2026-12-10 — `three` 0.187 et `@types/three` 0.187 ajoutés** (MIT, accord de Nathan).
  Three.js est chargé **à la demande** (import dynamique) : seules les pages avec un lecteur 3D
  le téléchargent.
- **2026-12-10 — Noms d'os style « Game engine »** (choix de Nathan) : `root`, `pelvis`,
  `spine_01…03`, `neck_01`, `head`, `clavicle/upperarm/lowerarm/hand_l|r`,
  `thigh/calf/foot/ball_l|r`. Ce sont ceux de l'export MakeHuman ; ils sont listés dans
  `web/src/lib/viewer/skeleton.ts` et docs/PIPELINE_3D.md. Repère glTF : Y en haut, le
  personnage regarde vers +Z, sa gauche est en +X.
- **2026-12-10 — Couleur d'accent 3D : orange `#E8761E`** (choix de Nathan). Mannequin gris
  clair chaud `#D6CFC4`, fond `#F2F0EC`.
- **2026-12-10 — Pistes d'animation filtrées** : rotations de tous les os, position seulement
  pour `root`/`pelvis`, et appliquée **en relatif** à la pose de repos. Un clip reste donc
  juste sur un avatar d'une autre taille, et les positions/échelles que Blender exporte pour
  chaque os ne déforment rien.
- **2026-12-10 — Mannequin provisoire fait par le code** (capsules accrochées aux os), utilisé
  tant que `web/static/3d/avatar.glb` n'existe pas. Le même mannequin, exporté en
  `assets-3d/avatar/mannequin-reference.glb`, sert de squelette de départ dans Blender.
- **2026-12-10 — Clip de test généré par un script** (`npm run make:test-assets`) : flexion du
  genou gauche debout, 3 s. Un seul côté bouge, pour bien tester le miroir. Nathan n'a pas
  encore Blender.
- **2026-12-10 — Script `export_clips.py` testé avec Blender 5.3** (module Python `bpy`, dans
  l'environnement de Claude Code). Aller-retour vérifié : import du mannequin de référence,
  animation, export, puis lecture dans l'app. Les os, les poses de repos et les rotations sont
  identiques. Le script vérifie les noms d'os, la boucle, la durée (2 à 4 s) et la taille
  (3 Mo).
- **2026-12-10 — Fichier absent mal signalé par les serveurs** : PocketBase et Vite
  renvoient `index.html` (code 200) au lieu d'une erreur 404. Le lecteur vérifie donc la
  signature « glTF » du fichier.
- **2026-12-10 — Aperçu 3D dans le formulaire d'exercice**, avant l'envoi : le kiné voit tout de
  suite si le clip est lisible et utilise le bon squelette.
- **2026-12-10 — Économie de batterie** : rendu seulement quand quelque chose bouge, arrêt quand
  le lecteur sort de l'écran, résolution limitée à ×2, anticrénelage coupé sur les écrans très
  denses, contexte WebGL libéré en quittant la page. Ombre : `PCFSoftShadowMap` n'existe plus
  dans Three.js 0.187, remplacé par `PCFShadowMap` adoucie (`shadow.radius`).
- **2026-12-10 — Test sur téléphone en Wi-Fi** (`npm run dev:lan`) : si `PUBLIC_PB_URL` vise
  `127.0.0.1` et que la page est ouverte via l'adresse du PC, l'app vise PocketBase sur le PC
  (`web/src/lib/pb-url.ts`, testé). Jamais en natif.
- **2026-12-10 — Reporté** :
  - cache hors ligne des `.glb` : il arrive avec la PWA, en phase 4 ;
  - miroir automatique selon le côté prescrit (`side` de l'exercice) : en phase 4, dans
    l'espace patient ;
  - objets de matériel en orange et muscles ciblés : hors prototype, ou quand les vrais clips
    existeront.

### Vérifications

- 89 tests unitaires (squelette, fichiers .glb, vues, préparation des clips, boucle du clip de
  test, fichier de test à jour, adresse PocketBase), 47 tests de règles, `check` et `lint`.
- Navigateur automatisé, format Pixel 7 :
  - lecture et pause, vitesse, les 3 vues ;
  - miroir : c'est bien le genou droit qui plie ;
  - environ 57 images/s en rendu logiciel ;
  - le contexte WebGL est libéré en quittant la page.
- Parcours complet :
  - un clip exporté de Blender est envoyé dans une fiche exercice, prévisualisé puis joué ;
  - un avatar envoyé par erreur comme clip est refusé avec un message clair.

### Statut

- **2026-12-10 — Phase 3 terminée, en attente de validation par Nathan** (test sur son
  téléphone).
- **2026-12-10 — Phase 3 validée par Nathan** (« ça marche sur mon téléphone »).

## Phase 4 — Espace patient

### Décisions

- **2026-12-10 — Le patient choisit son identifiant** (choix de Nathan) : à l'activation, il
  saisit le code du kiné puis un identifiant (3 à 30 caractères : lettres minuscules, chiffres,
  `.`, `_`, `-`) et un mot de passe. Pas d'e-mail. Connexion par identifiant ou par e-mail
  (`identityFields`). L'identifiant est en minuscules et unique, et seule la route d'activation
  peut le changer.
- **2026-12-10 — Mot de passe oublié = nouveau code du kiné** : le même code d'invitation sert à
  choisir un nouveau mot de passe si le compte existe déjà. L'identifiant reste le même. Aucun
  e-mail nécessaire.
- **2026-12-10 — Activation par une route serveur** (`pb_hooks/patient_accounts.pb.js`) : le
  compte, le lien avec le dossier patient et le code « utilisé » sont écrits dans une seule
  transaction. Le rôle est toujours « patient ». Limite de 20 essais ratés par quart d'heure et
  par adresse IP (le code fait 8 caractères, mais on évite qu'un robot les essaie en masse).
- **2026-12-10 — Dépendances ajoutées** (accord de Nathan) : `@vite-pwa/sveltekit` (MIT) et
  `magicast` (MIT), qu'il exige.
- **2026-12-10 — PWA** : service worker généré par Workbox, **jamais en natif** (`platform.ts`).
  Il met en cache l'app elle-même et les animations `.glb` déjà vues. Il ne met **jamais** en
  cache les données de santé (réponses de l'API).
- **2026-12-10 — Message de douleur sans « Il a été prévenu »** (choix de Nathan) : en phase 4,
  à partir du seuil du kiné (douleur ≥ seuil), le patient lit « Arrête cet exercice et contacte
  ton kiné. » La phrase « Il a été prévenu. » sera ajoutée en phase 5, en même temps que la
  vraie alerte. Pas de message sur la douleur _avant_ la séance : le cahier des charges n'en
  prévoit pas, et ce serait un conseil médical.
- **2026-12-10 — Convention 3D : exercice d'un seul côté animé à GAUCHE**. Côté droit prescrit
  → miroir automatique dans l'espace patient (sans bouton « Miroir » pour lui). Documenté dans
  docs/PIPELINE_3D.md.
- **2026-12-10 — Séance gardée sur le téléphone** : le brouillon est enregistré à chaque geste
  et repris le jour même, si le programme n'a pas changé. Sans réseau, la séance terminée
  reste en attente sur le téléphone. Elle est renvoyée à l'ouverture de l'accueil ou au retour
  du réseau. L'identifiant de la séance est créé sur le téléphone, ce qui évite les doublons.
  La séance et ses exercices partent en une seule transaction (tout ou rien).
- **2026-12-10 — Limite connue : date d'une séance envoyée en retard**. `performed_at` est
  fixé par le serveur (pour qu'on ne puisse pas antidater), donc une séance faite hors ligne
  porte la date de son arrivée au serveur. Acceptable pour le prototype (le mode hors ligne
  complet est « plus tard » dans le cahier des charges).
- **2026-12-10 — « Fait » sans compter les séries = toutes les séries faites**. Si le patient a
  compté ses séries, on garde le nombre compté. Après une douleur au seuil, l'exercice est
  enregistré « pas fait », avec les séries déjà faites et la douleur.
- **2026-12-10 — Écran allumé et vibration** pendant la séance, via `platform.ts`
  (`keepScreenOn`, `vibrate`). Ils n'ont aucun effet si le téléphone ne les permet pas. Le
  maintien de l'écran demande le HTTPS.
- **2026-12-10 — Côté kiné** : la fiche patient montre l'identifiant du patient, le bouton
  « Nouveau code (mot de passe oublié) », et le détail de chaque séance (exercice fait ou pas,
  séries, douleur).
- **2026-12-10 — Seed** : les patients de démo ont un identifiant (`leo`, `rose`, `hugo`), et le
  seed affiche le code de Jade. Le relancer rend le code à Jade et la délie de son compte. Le
  compte créé avant reste, avec son identifiant toujours pris. Les séances envoyées depuis
  l'app sont gardées.

### Vérifications

- 116 tests unitaires (déroulé de séance, semaine, calendrier, minuteur, identifiant,
  plateforme), 56 tests de règles (dont 9 sur l'activation), `check` et `lint`.
- Navigateur automatisé, format Pixel 7 :
  - code invalide refusé ;
  - activation de Jade, choix de l'identifiant ;
  - séance complète : série comptée, repos, reprise après rechargement, « Fait », « J'ai
    mal » 9/10 → message d'arrêt, fin de séance ;
  - envoi hors ligne → séance gardée, puis envoyée au retour du réseau ;
  - historique ;
  - reconnexion par identifiant ;
  - côté kiné : identifiant affiché, séance et détail visibles, nouveau code créé, puis
    changement du mot de passe avec ce code.
- Build de production servi par PocketBase : service worker actif, manifeste présent, aucune
  erreur.

### Statut

- **2026-12-10 — Phase 4 terminée, en attente de validation par Nathan** (activation et séance
  complète depuis son téléphone, puis vérification côté kiné).
- **2026-12-10 — Phase 4 validée par Nathan** (« c'est bon ça marche »).

## Phase 5 — Suivi et sécurité

### Décisions

- **2026-12-10 — Alertes créées par le serveur** (`pb/pb_hooks/alerts.pb.js`), exactement selon
  la section 7.3. Les décisions sont des fonctions pures (`pb_hooks/lib/alert-rules.js`),
  testées avec Vitest. Le seul effet automatique est la mise en pause d'un exercice, et
  seulement si le kiné a activé la pause automatique. Jamais de changement des séries,
  répétitions ou charges (un test le vérifie).
- **2026-12-10 — Moment du contrôle** : juste après l'enregistrement d'une séance (hook
  « after create success »). La séance et ses exercices partent dans le même lot, ils sont donc
  tous en base à ce moment-là (vérifié). Une erreur dans les alertes n'annule jamais la séance :
  elle est seulement écrite dans le journal de PocketBase.
- **2026-12-10 — Précisions de la règle « douleur élevée »** :
  - une alerte par exercice douloureux (≥ seuil), avec le motif de pause « Douleur X/10 le
    JJ/MM » ;
  - un exercice déjà en pause n'est pas remis en pause ;
  - si la douleur après la séance est aussi au seuil, elle est ajoutée au message ;
  - douleur après la séance seule → une alerte sans exercice et sans pause.
- **2026-12-10 — « Douleur en hausse »** : calculée sur les 3 dernières séances **du programme
  actif**. Pas de nouvelle alerte de ce type tant que la précédente n'a pas été lue, pour ne pas
  les empiler. C'est une information, sans pause.
- **2026-12-10 — Inactivité** : contrôle chaque jour à 6 h (heure du serveur), **et à chaque
  démarrage de PocketBase**, car un PC n'est pas forcément allumé à 6 h. Le seuil est compté
  depuis la dernière séance, ou depuis le début du programme s'il n'y a encore aucune séance.
  Une seule alerte tant qu'il n'y a pas de nouvelle séance. Une route réservée à l'admin
  (`POST /api/kinesuivi/inactivity/check`) lance le contrôle à la demande ; le seed l'appelle à
  la fin.
- **2026-12-10 — Message au patient** (choix de Nathan : « prévenu à l'envoi ») :
  - pendant l'exercice : « Arrête cet exercice et contacte ton kiné. … Ton kiné sera prévenu à
    l'envoi de ta séance. » ;
  - si le kiné a activé la pause automatique, le patient lit aussi que l'exercice sera mis en
    pause et que c'est son kiné qui décidera quand le reprendre ;
  - écran final : « Ton kiné a été prévenu de ta douleur. » Hors ligne : « Ton kiné sera
    prévenu dès que ta séance partira. »
  - le message suit la même règle que le serveur (`kineWillBeAlerted`, testé), il est donc
    toujours vrai. On n'écrit pas « Il a été prévenu » au moment du « J'ai mal », car ce serait
    faux tant que la séance n'est pas envoyée.
- **2026-12-10 — Graphiques avec Chart.js** (choix de Nathan, licence MIT, version 4.6) :
  courbe de douleur avant/après avec le seuil du kiné, et séances par semaine avec l'objectif.
  Chart.js est chargé à la demande (morceau séparé d'environ 73 Ko compressés). Les séries se
  distinguent par le trait et la forme des points, pas seulement par la couleur. Chaque
  graphique a un résumé lu par les lecteurs d'écran et un tableau « Voir les données ».
- **2026-12-10 — Deux pages imprimables** (choix de Nathan) :
  - **fiche programme pour le patient** : exercices, dosage, consignes, seuil de douleur, et un
    tableau pour cocher ses séances sur 4 semaines ;
  - **rapport de suivi pour le kiné** : assiduité, courbes, alertes (lues ou non) et séances.

  Les deux s'impriment ou s'enregistrent en PDF depuis le navigateur. Le bandeau « Prototype »
  reste sur le papier. Dans l'app native, l'impression est masquée (`platform.canPrint`, la
  webview Android n'a pas de boîte d'impression).

- **2026-12-10 — Alertes lues depuis la fiche patient**, en plus du tableau de bord.
- **2026-12-10 — À régler en phase 6** : les dates des messages (« JJ/MM ») et l'heure du
  contrôle (6 h) suivent le fuseau horaire du serveur. Sur le VPS, il faudra lancer PocketBase
  avec `TZ=Europe/Paris`.

### Vérifications

- 139 tests unitaires :
  - règles d'alerte : seuil « ≥ », pause, hausse, inactivité, une seule alerte ;
  - données des graphiques ;
  - message « prévenu » ;
  - impression via `platform.ts`.
- 64 tests sur un vrai PocketBase :
  - douleur au seuil → alerte et pause ;
  - pause désactivée → alerte seule ;
  - douleur après seule → pas de pause ;
  - rien sous le seuil ;
  - aucune modification du dosage ;
  - le patient ne voit jamais les alertes ;
  - inactivité signalée une seule fois ;
  - la route d'inactivité est réservée à l'admin.
- Navigateur automatisé :
  - Léo signale 7/10 et voit les bons messages ; l'exercice apparaît « en pause » sur son
    accueil ;
  - Camille voit l'alerte au tableau de bord et sur la fiche, avec le motif de pause et les
    deux graphiques dessinés, puis la marque comme lue ;
  - fiche programme et rapport exportés en PDF (2 pages A4 chacun).
- Le build de production passe.

### Statut

- **2026-12-10 — Phase 5 terminée, en attente de validation par Nathan.**
- **2026-12-10 — Phase 5 validée par Nathan** (« c'est bon ça marche »). Consigne pour la
  phase 6 : enchaîner les étapes sans pause et déboguer à la fin si nécessaire.

## Phase 6 — Mise en ligne sur le VPS

### Décisions

- **2026-12-10 — Claude n'a pas accès au VPS.** Tout passe par des scripts que Nathan lance
  lui-même depuis son PC (`scripts/vps.sh`, dans Git Bash). La règle « rien sans mon accord,
  commande par commande » est appliquée dans les scripts : chaque action qui modifie le
  serveur affiche sa commande exacte et attend « o » (fonction `step`). L'audit est en
  lecture seule, et il est envoyé par SSH sans écrire de fichier sur le VPS.
- **2026-12-10 — Installation à part, rien d'existant touché.** Utilisateur système `kineapp`,
  dossier `/opt/kine-app`, nouveaux services `kine-app` et `kine-app-backup`. Les fichiers
  nginx, Caddy, SSH et pare-feu ne sont jamais modifiés. En mode proxy, les blocs à ajouter
  sont préparés dans `/opt/kine-app/proxy/` et Nathan les applique lui-même. Seule exception :
  l'ouverture de 80/443 dans `ufw` s'il est déjà actif (mode direct), après accord.
- **2026-12-10 — Deux modes, choisis d'après l'audit** : `direct` (PocketBase gère seul le
  HTTPS sur 80/443, avec Let's Encrypt gratuit) ou `proxy` (un nginx/Caddy existant garde
  80/443 et PocketBase écoute sur `127.0.0.1:PB_PORT`).
- **2026-12-10 — Service durci** : sans droits root (seulement le droit d'ouvrir 80/443), système
  de fichiers en lecture seule sauf `data` et `backups`, `TZ=Europe/Paris` (dates des alertes et
  contrôle de 6 h à l'heure de Paris, point laissé ouvert en phase 5).
- **2026-12-10 — Réglages de production dans un hook** (`production.pb.js`, actif seulement avec
  `KINESUIVI_ENV=production`, donc jamais en local ni dans les tests). Il règle :
  - les sauvegardes PocketBase à 3 h (7 gardées) ;
  - la limitation des requêtes ;
  - la confiance dans `X-Forwarded-For` en mode proxy (vraie IP pour les limites) ;
  - les journaux gardés 7 jours ;
  - l'URL de l'app ;
  - l'en-tête `X-Robots-Tag: noindex` (le prototype n'est pas référencé).

  Ces réglages sont dans le dépôt, donc reproductibles, et non faits à la main dans l'admin.

- **2026-12-10 — Sauvegardes** : copie quotidienne vérifiée (SHA-256) à 4 h dans
  `backups/daily` (7 gardées), copie des données avant chaque déploiement (3 gardées).
  `vps.sh backup-test` restaure réellement la dernière copie dans un dossier temporaire et
  recompte les enregistrements. `vps.sh pull-backup` la rapatrie sur le PC.
- **2026-12-10 — Déploiement avec retour arrière** : chaque version a son dossier
  (`releases/`, 5 gardées) et le lien `current` est basculé. Si l'app ne répond pas en 40 s,
  l'ancienne version et les données d'avant sont remises en place automatiquement.
- **2026-12-10 — CORS** : seulement le domaine et les origines des futures apps Capacitor
  (`capacitor://localhost`, `https://localhost`, `http://localhost`).
- **2026-12-10 — Mot de passe de démo** : `vps.sh seed` refuse `demo-kinesuivi` (écrit dans le
  dépôt public) et tout mot de passe de moins de 12 caractères. Le mot de passe admin
  (28 caractères aléatoires) est généré sur le VPS et affiché une seule fois.
- **2026-12-10 — `.gitattributes`** : les `.sh` restent en fins de ligne Unix même sous
  Windows (sinon bash échoue sur le VPS). Les scripts retirent aussi les `\r` par sécurité.

### Vérifications

- `shellcheck` sans avertissement sur tous les scripts.
- Cycle complet simulé dans un conteneur Linux (systemd remplacé par un faux `systemctl`),
  en mode proxy :
  - installation ;
  - premier déploiement : santé OK, `noindex` présent, heure de Paris, réglages de production
    appliqués ;
  - création de l'admin ;
  - seed sur le « VPS » ;
  - sauvegarde PocketBase, copie quotidienne en tant que `kineapp`, restauration testée
    (79 enregistrements relus) ;
  - déploiement d'une version avec une migration cassée → retour arrière automatique,
    ancienne version en ligne, 13 séances intactes ;
  - nouveau déploiement normal.
- Bugs trouvés et corrigés pendant ce test :
  - le mot de passe aléatoire faisait échouer `create-admin.sh` (`tr | head` + `pipefail` →
    SIGPIPE) ;
  - le mot de passe admin apparaissait dans la commande affichée ;
  - `pull-backup` aurait échoué si sudo demande un mot de passe.
- Non testable ici : le vrai HTTPS (mode direct) et la vraie configuration nginx/Caddy : ce
  sera fait sur le VPS de Nathan.

### Statut

- **2026-12-10 — Phase 6 prête à être lancée par Nathan sur son VPS** (guide :
  docs/DEPLOIEMENT.md). Validation : HTTPS valide, app installée sur le téléphone, sauvegarde
  restaurée.

### Après l'audit du vrai VPS

- **2026-12-10 — Écoute limitée à l'IP publique (`PUBLIC_IP`)** : sur le VPS, Tailscale écoute
  déjà sur le port 443 de son interface (`100.x`), pas sur l'IP publique. L'audit concluait à tort
  « 443 occupé → mode proxy » alors qu'il n'y a ni nginx ni Caddy. Et le mode direct aurait échoué :
  sous Linux, écouter sur `0.0.0.0:443` est refusé quand une autre adresse précise écoute déjà sur
  443 (vérifié). Nouveau réglage facultatif `PUBLIC_IP` : en mode direct, PocketBase écoute alors
  seulement sur `PUBLIC_IP:80/443` et garde le HTTPS automatique. L'audit le propose quand 80/443 ne
  sont pris que sur d'autres interfaces. Le contrôle de santé et le test HTTPS interrogent cette IP.
  Testé : bilan de l'audit avec les ports du VPS simulés, démarrage de PocketBase sur une IP
  précise à côté d'un autre programme sur le même port, `shellcheck` propre.
- **2026-12-10 — Archive d'installation hors du dossier archivé** : `vps.sh install` écrivait
  `setup.tgz` dans le dossier qu'il archivait ; le `tar` de Git Bash s'arrêtait (« file changed as
  we read it »), ce que le test sous Linux n'avait pas montré. L'archive est maintenant écrite à
  côté, comme pour `vps.sh deploy`.

### Validation

- **2026-12-10 — Phase 6 terminée et validée par Nathan** sur son VPS Ikoula (Ubuntu 24.04) :
  mode direct limité à l'IP publique, domaine fourni par l'hébergeur, à côté de programmes déjà
  en place (non touchés). Vérifié : HTTPS valide (Let's Encrypt), connexion kiné et patient,
  sauvegarde restaurée (« Restauration réussie », 79 enregistrements relus), app installée sur
  Android et ouverte en plein écran.

## Phase 7 — Apps Android et iOS

### Décisions

- **2026-12-10 — Dépendances** (accord de Nathan, toutes sous licence MIT) :
  - `@capacitor/core`, `cli`, `android`, `ios` (version 9) ;
  - `@capacitor/local-notifications` (rappels) et `@capacitor/splash-screen` ;
  - `@capacitor/assets`, outil de développement qui fabrique icônes et écrans de démarrage.
    Il installe sharp (Apache-2.0).
- **2026-12-10 — Node 24 obligatoire** : le CLI de Capacitor 9 l'exige, et `engine-strict` est
  actif. `engines` passe à `>=24` (Node 24 est la version LTS actuelle).
- **2026-12-10 — Sécurité des outils** : le CLI de Capacitor utilisait une version de `tar` avec
  des failles connues. Une `override` impose `tar` 8.1.7 (corrigée, testée avec `cap add`). Reste
  un avertissement « modéré » sur `css-what`, utilisé seulement par `@capacitor/assets` pour lire
  nos propres fichiers. Il n'y a pas de correctif, et rien de tout ça n'est dans l'app livrée
  (`npm audit --omit=dev` : 0 faille).
- **2026-12-10 — Deux builds du même code** :
  - `npm run build` : la PWA, dans `pb/pb_public` ;
  - `npm run build:native` : l'app, dans `web/build-native`, puis `cap sync`.

  Le build natif utilise SvelteKit sans le plugin PWA : même désactivé, ce plugin générait
  encore un service worker. Il exige une `PUBLIC_PB_URL` en HTTPS (`web/.env.native`) et
  s'arrête sinon, plutôt que de livrer une app qui ne se connecte à rien.

- **2026-12-10 — Identifiant de l'app** : `fr.kinesuivi.prototype`, nom « KinéSuivi ».
- **2026-12-10 — Rappels de séance** (choix de Nathan : le patient choisit l'heure et les
  jours) :
  - menu « Rappels », visible seulement dans l'app ;
  - réglages gardés sur le téléphone, jamais envoyés au serveur ;
  - aucun effet sur le programme : c'est le kiné qui décide ;
  - texte neutre sans information de santé, car il s'affiche sur l'écran verrouillé ;
  - à chaque enregistrement, tous les rappels connus (identifiants fixes) sont annulés avant
    d'être reprogrammés ;
  - au démarrage, ils sont reprogrammés sans jamais redemander l'autorisation ;
  - à la déconnexion, ils sont supprimés (le téléphone peut changer de main) ;
  - un bouton « Tester un rappel » envoie une notification 10 s plus tard ;
  - sur Android, un canal « Rappels de séance » et une petite icône blanche dédiée ;
  - toucher la notification ouvre l'accueil patient.
- **2026-12-10 — Bug évité grâce au test « Android simulé »** : un plugin Capacitor est un
  `Proxy` qui répond à toute propriété, y compris `then`. Une promesse résolue avec lui attend
  pour toujours : le bouton « Enregistrer » serait resté bloqué sur le téléphone. Le plugin
  passe donc par un objet simple (`plainBackend`), et un test reproduit le piège.
- **2026-12-10 — Bouton retour Android** : sans plugin supplémentaire (`@capacitor/app` non
  demandé), quelques lignes dans `MainActivity.java`. Le retour revient à la page précédente et
  ne quitte l'app que depuis la première page. Avant, il fermait l'app, même en pleine séance.
- **2026-12-10 — Liens externes** : rien à ajouter. Capacitor ouvre déjà toute adresse d'un
  autre site dans le navigateur du téléphone (vérifié dans son code).
- **2026-12-10 — Animations dans l'app** : sans service worker, `viewer/file-cache.ts` garde les
  fichiers `/api/files/…` dans le cache de la webview (cache d'abord, 80 fichiers au plus).
  Jamais les données. L'avatar fait partie de l'app (section 12 bis).
- **2026-12-10 — Pas de sauvegarde cloud Android** (`allowBackup=false` et règles d'extraction) :
  la session et les séances en attente ne partent ni chez Google ni vers un autre téléphone.
- **2026-12-10 — Bord à bord** : `SystemBars` en mode `native` (`viewport-fit=cover`).
  L'encoche et la barre du bas sont gérées par `env(safe-area-inset-*)`, déjà en place depuis
  la phase 0. Icônes de la barre d'état en sombre, sur le bandeau « Prototype » clair.
- **2026-12-10 — iOS** : le projet `web/ios` est généré, mais Nathan n'a pas de Mac (il a un
  iPad, qui ne peut pas construire d'app). Sur iPad, il utilise la PWA, qui convient à l'espace
  kiné. Test iOS reporté.

### Vérifications

- 177 tests unitaires. Nouveaux tests :
  - jours ISO → Capacitor (dimanche = 1) ;
  - réglages abîmés → rappels désactivés ;
  - texte sans donnée de santé ;
  - permission refusée → rien de programmé ;
  - remplacement complet des rappels ;
  - déconnexion → plus aucun rappel ;
  - piège du `Proxy` ;
  - cache des animations : réseau une seule fois, ni erreurs ni données gardées, limite de taille.
- 64 tests de règles d'accès ; lint, types, builds web et natif.
- Build natif testé dans Chromium (Pixel 7) : page servie comme dans l'app, API « VPS » en
  HTTPS redirigée vers un PocketBase local.
  - En web : connexion, aucun service worker, pas de menu Rappels.
  - En Android simulé (faux pont natif) :
    - rappels lun–ven à 7 h 30 programmés (canal « rappels ») ;
    - test programmé, réglages gardés, tout effacé à la déconnexion ;
    - exercice 3D affiché ;
    - animation téléchargée une fois puis gardée dans le cache de l'app.
- **Pas fait ici** : compiler l'APK. Il faut accepter les licences du SDK Android, ce que je ne
  fais pas à la place de Nathan. Il les accepte dans Android Studio. Le projet `android/` est
  celui généré par Capacitor 9, avec 3 ajouts : `MainActivity`, icônes, règles de sauvegarde.

### Statut

- **2026-12-10 — Phase 7 terminée, en attente de validation par Nathan** (guide :
  docs/APPS_NATIVES.md). Validation : l'app Android tourne sur son téléphone, connectée au VPS,
  3D fluide, rappel de séance affiché.

### Retours de Nathan

- **2026-12-10 — `npm run android` synchronise seulement Android** : sous Windows, `cap sync`
  (toutes plateformes) échouait sur la partie iOS. Elle crée des liens symboliques, refusés sans
  droits administrateur (`EPERM`). Or iOS ne se construit que sur un Mac. Désormais :
  - `build:native` ne fait que le build ;
  - `npm run android` fait `cap sync android` puis ouvre Android Studio ;
  - `npm run ios` fait `cap sync ios` puis ouvre Xcode.
- **2026-12-10 — Java 21 obligatoire pour construire l'app** : les modules Android de Capacitor 9
  demandent exactement Java 21 (`jvmToolchain(21)`). Le Java fourni avec Android Studio était
  plus récent, et Gradle ne l'accepte pas à la place. Solution choisie : installer Temurin 21 et
  le choisir comme « Gradle JDK ». On n'ajoute pas au projet le plugin Gradle qui télécharge Java
  tout seul : ce serait une dépendance de plus, qui télécharge depuis Internet à chaque nouvelle
  machine. Le guide est complété.

### Validation

- **2026-12-10 — L'app Android tourne sur le téléphone de Nathan** (« c'est bon l'app marche sur
  mon téléphone »). Elle a été construite avec Android Studio sur son PC, une fois le SDK Android
  installé, Java 21 choisi comme Gradle JDK et le téléphone connecté en débogage USB. Reste à
  confirmer le dernier critère : un rappel de séance (bouton « Tester un rappel ») s'affiche.
- **2026-12-10 — Phase 7 validée par Nathan** (« le rappel s'affiche et la 3D est fluide »). Tous
  les critères sont remplis : l'app Android tourne sur son téléphone, connectée au VPS, avec une
  3D fluide et un rappel de séance qui s'affiche. iOS n'est pas testé, faute de Mac. **Toutes les
  phases du cahier des charges (0 à 7) sont terminées.**

## Nuit autonome du 10 au 11/12/2026 (à évaluer par Nathan)

Demande de Nathan : avancer seul pendant la nuit, dans cet ordre : exercices sourcés, vraies
animations 3D, rendu 3D amélioré, finitions. Dépendances libres (licence ouverte) autorisées,
« à valider demain ». Tout est sur la branche `claude/nice-hamilton-ep2o49`, avec une PR vers
`main` : rien n'arrive sur `main` sans Nathan.

### Exercices sourcés

- **Nouveaux champs d'exercice** (migration `1796950000_exercise_sources.js`) :
  - `muscles` : affiché au kiné et au patient (« Muscles travaillés ») ;
  - `dosage_reference` : repères de dosage de la littérature, affichés **au kiné seulement**,
    avec un avertissement. Ils ne sont **jamais** pré-remplis ni appliqués au programme : le kiné
    décide (règle 3) ;
  - `sources` : une référence par ligne, le lien s'ouvre hors de l'app.
    Les règles d'accès ne changent pas ; tests ajoutés (un kiné modifie ces champs, un patient
    non). Limite connue : un patient qui lit un exercice de son programme reçoit aussi
    `dosage_reference` par l'API (PocketBase ne masque pas un champ selon le rôle). Ce sont des
    données publiques de la littérature, sans risque ; l'interface patient ne les affiche pas.
- **15 fiches** dans `scripts/exercise-library.js` (les 5 de la section 16, revues, et 10
  nouvelles : contraction statique du quadriceps, glissement du talon, montée sur pointe,
  équilibre unipodal, abduction de hanche couché sur le côté, quadrupédie bras/jambe opposés,
  dos rond/dos creux, pendulaire, rentrée du menton, étirement du mollet). Toutes restent
  « à valider » avec la mention de relecture.
- **Sources utilisées** (vérifiées par recherche web ; PubMed n'était pas joignable directement
  depuis l'environnement, donc certains liens sont des recherches PubMed par titre) : HAS
  (lombalgie 2019 et 2024, PTG 2008), guide APTA PTG (Jette 2020), ACSM 2009, 2011 (Garber) et
  la mise à jour 2026, études EMG (Reinold 2004, Ekstrom 2007, DiStefano 2009, Long 2010), test
  de lever de chaise (Jones 1999), montée sur pointe (Hébert-Losier 2017), entorse de cheville
  (Vuurberg 2018), cervicalgie (Blanpied 2017).
- **Points à vérifier par un kiné** : les chiffres EMG n'ont été repris que lorsqu'ils figuraient
  dans le résumé (Reinold : 62 % et 67 % de la contraction maximale). Les éléments tirés de
  l'ouvrage de McGill (maintiens courts, quelques cycles lents) viennent de mes connaissances,
  sans relecture de l'ouvrage cette nuit. Le « 10 × 10 s » de la rentrée du menton vient d'un
  protocole d'étude : c'est indiqué dans la fiche.
- **Programmes de démo** : Jade (cheville) fait maintenant montée sur pointe, équilibre et
  étirement du mollet, au lieu d'exercices de genou ; Hugo (épaule) a un pendulaire en plus.

### Vraies animations 3D (générées par le code)

- **Pas de Blender cette nuit** : les 15 clips sont décrits pose par pose en TypeScript
  (`web/src/lib/viewer/exercise-clips.ts`) puis exportés en `.glb` par `npm run make:clips`
  dans `assets-3d/exercices/<slug>.glb` (14 à 77 Ko chacun). Le seed les envoie dans le champ
  `animation`. Mêmes règles que pour un clip Blender : squelette de référence, une boucle = une
  répétition, côté GAUCHE pour un exercice unilatéral (miroir automatique pour la droite).
- **Fabrique de clips** (`clip-builder.ts`) : cinématique directe et cinématique inverse à 2 os
  (pieds et mains qui restent au sol : pont fessier, assis-debout, dos rond/dos creux,
  étirement du mollet…). Le corps est posé au sol automatiquement, et l'avant du pied peut rester
  fixe (montée sur pointe : le corps monte vraiment). Les tests vérifient chaque clip : au sol
  sans le traverser (± 2,5 cm), mains et pieds bloqués immobiles (± 1,5 cm), boucle sans saut,
  bon côté qui bouge, matériel de la fiche présent.
- **Accessoires** (`props.ts`) : chaise, tapis, serviette roulée, élastique (le brin suit la
  main) et mur, dans la couleur d'accent (le tapis en accent adouci, le mur translucide pour ne
  pas cacher le patient). Dans le `.glb`, un accessoire est un nœud vide `prop_<type>` : un clip
  fait dans Blender pourra en poser aussi.
- **Tempo** : repris des fiches (« tiens 2 secondes », « redescends lentement »). Certaines
  répétitions durent donc 4,5 à 7 s, au-delà des 2 à 4 s de la charte (section 9), pour
  montrer la tenue. À valider par Nathan.
- **Limites** : le mannequin provisoire n'a pas de colonne souple ni de doigts ; la
  cinématique inverse ne travaille que dans le plan du membre. Ce sont des illustrations à
  faire valider par un kiné, comme les fiches.

### Rendu 3D amélioré

- Inspiration (recherche du 10/12) : les applis d'exercices en 3D (PhysiaX, FysiOtherappy…)
  misent sur un mannequin neutre qu'on tourne à 360°, vu « comme en vrai ». Côté technique,
  les visionneuses Three.js soignées utilisent un éclairage de studio : ambiance de pièce,
  mappage de tons, ombre douce de contact.
- **Appliqué** : mappage de tons « Neutral » (respecte les couleurs de la charte), ambiance
  `RoomEnvironment` (fournie avec Three.js : aucun fichier HDR à télécharger), contre-jour qui
  détache la silhouette, fond un peu plus froid que le mannequin, sol qui se fond dans le fond
  (brouillard calé sur la distance de la caméra), mannequin un peu moins mat.
- **Cadrage selon l'exercice** : la caméra cadre tout ce que montre le clip (corps en mouvement
  et accessoires), avec une vue plus plongeante quand l'exercice se fait près du sol (allongé,
  à quatre pattes). Avant, un exercice allongé était cadré comme un corps debout.
- **Vignettes** : capturées dans le vrai lecteur 3D au moment le plus parlant de chaque
  répétition (`web/scripts/make-thumbnails.mjs`, outil ponctuel qui demande Playwright, non
  ajouté au projet), commitées en `assets-3d/exercices/<slug>.jpg` (≈ 12 Ko) et envoyées par le
  seed. La bibliothèque et l'éditeur de programme montrent enfin une image par exercice.

### Finitions

- **Seed** : nouvelle tentative avec attente croissante si le serveur limite le débit (429). En
  production les limites de PocketBase sont actives, et le seed envoie maintenant 30 fichiers.
- **Matériel depuis Blender** : un Empty `prop_chair` (etc.) rangé dans une collection nommée
  comme le clip est exporté avec lui (`export_clips.py`) ; le lecteur le reconnaît à son seul
  nom. Non testé dans Blender cette nuit (pas de Blender ici) : à essayer sur un clip.
- Liens des sources numérotés pour les lecteurs d'écran ; README, CLAUDE.md et PIPELINE_3D à
  jour.
- **Pistes pour la suite** : [PISTES_AMELIORATION.md](PISTES_AMELIORATION.md) (exercices à
  ajouter avec leur source de départ, ressources d'interface gratuites, axes priorisés).
- **Aucune nouvelle dépendance** ajoutée au projet (Playwright, utilisé pour les vignettes, est
  celui de l'environnement de travail, pas une dépendance du projet).

## 11/12/2026 — Bibliothèque de 156 exercices sourcés

Demande de Nathan : « bosse sur liste exercice au moins 150, avec explications ».

- **141 nouvelles fiches** (156 au total), rangées par région dans `scripts/exercises/` : genou
  (20), hanche (16), cheville et pied (16), rachis lombaire et tronc (17), cou et haut du dos
  (13), épaule (21), coude, poignet et main (17), global : endurance, équilibre et prévention
  des chutes, renforcement global, respiration (21). Même contenu que les 15 premières :
  position de départ, déroulé, respiration, erreurs fréquentes, précautions, muscles, repères
  de dosage (kiné seulement) et sources. Toutes « à valider », sans animation 3D pour l'instant
  (le lecteur affiche « Animation à venir »).
- **30 nouvelles références vérifiées** ce matin par recherche (PubMed, DOI, site de l'éditeur ;
  `scripts/exercises/refs.js`) : guides APTA (douleur fémoro-patellaire, arthrose de hanche
  2017 et 2025, entorse de cheville 2021, tendinopathie d'Achille 2024, talalgie plantaire 2023,
  lombalgie 2021, capsulite 2013, coude latéral 2022, canal carpien 2019), ACR 2019, EULAR main
  2018, KNGF LCA 2016, Cochrane chutes 2019, programme Otago (Campbell 1997), OMS 2020, ATS/ERS
  2013, HAS BPCO, études EMG (Selkowitz 2013, Boren 2011, Ayotte 2007, Cools 2007, Ekstrom 2003,
  Escamilla 2009), Bandy 1997, Alfredson 1998, Rio 2015, Jull 2002, Tyler 2010.
- **Règle suivie** : un chiffre n'est écrit dans `dosage_reference` que s'il figure dans le
  résumé de la source ; sinon la fiche dit « à relire dans l'article » (ex. le 3 × 15
  d'Alfredson, le protocole exact de Rio 2015, le contenu détaillé d'Otago). Les muscles
  relèvent de l'anatomie classique ; les sources justifient le choix de l'exercice et le cadre
  du dosage. Les recommandations sur les mouvements répétés en extension (lombalgie), les
  glissements nerveux et tendineux (canal carpien), les techniques respiratoires sont
  explicitement renvoyées à l'avis du kiné.
- **Progressions** « plus facile / plus difficile » pour 36 fiches (familles pont fessier,
  squat, gainage, équilibre, mollet, rotation externe d'épaule…), jamais appliquées
  automatiquement.
- **Test de cohérence** (`exercise-library.test.ts`) : slugs et titres uniques, valeurs
  autorisées par le schéma, longueurs des champs, au moins une source avec lien, tutoiement
  dans les textes patient, progressions valides.
- **Recherche** de la bibliothèque et de l'éditeur de programme : cherche aussi dans les
  muscles (« fessier », « coiffe »…).
- **Bugs corrigés en passant** :
  - le service worker était enregistré avec une adresse relative : une page ouverte directement
    sur une route (`/kine/library` après rechargement) cherchait `/kine/library/sw.js` (erreur
    « unsupported MIME type » vue la nuit dernière). Adresse absolue `/sw.js` désormais ;
  - le seed datait les séances passées à 18 h UTC : le matin, la dernière séance de Hugo
    (« il y a 9 jours ») ne faisait que 8 jours révolus et un test des règles échouait selon
    l'heure. Heure plafonnée à l'heure courante.

## 11/12/2026 — Animations 3D des nouvelles fiches (148 exercices animés sur 156)

Demande de Nathan : « Tu peux déjà travailler les animations ».

- **133 nouveaux clips** générés par le code, comme les 15 premiers (même mannequin, même
  moteur) : membre inférieur 52, rachis et cou 30, épaule, coude et poignet 32, global 19.
  Rangés par région dans `web/src/lib/viewer/clips/` ; les poses partagées sont dans
  `clips/common.ts` (jambe placée par cinématique inverse `legTo`, marche sur place
  `walkPose`, rotations de membre lisibles `limb` / `thenAbout`).
- **Moteur** : hauteur du sol variable (`floor`, pour monter sur une marche), extrémité
  bloquée dont l'orientation suit la pose (`free`, pied qui se pose sur la marche).
- **Nouveaux accessoires** : marche (step), haltère tenu en main (barre en travers de la
  paume), bâton tenu à deux mains, élastique en boucle entre deux os (chevilles), table (avant-
  bras posé). Test : le matériel de chaque fiche (chaise, tapis, élastique, marche, poids) est
  montré par son clip.
- **Non animés (8)**, le lecteur affiche « Animation à venir » : les 6 exercices des doigts
  (le mannequin n'a pas de doigts articulés), la marche en huit (trajet dans la pièce) et se
  relever du sol (enchaînement de positions, à montrer par le kiné).
- **Compromis assumés** (illustration, pas mesure) : les exercices « sur le ventre au bord
  d'un lit, bras pendant » (épaule) sont montrés au sol avec une amplitude réduite ; dans le
  sphinx, les coudes glissent un peu ; les respirations ne montrent que la position et un
  léger mouvement du buste et des mains (le mannequin ne gonfle pas le ventre).
- **Vignettes** des 133 clips prises dans le vrai lecteur 3D (`make-thumbnails.mjs` : seulement
  les fiches animées, instant le plus parlant calculé depuis le clip).
- Vérifié : chaque clip touche le sol sans le traverser (± 2,5 cm), appuis bloqués tenus à
  1,5 cm, boucle sans saut ; contrôle visuel de chaque clip (figurines face/profil puis
  vignettes du lecteur réel). Tous les clips sont à relire par Nathan dans l'app.

## 11/12/2026 — Avatar définitif « mannequin type Westworld »

Demande de Nathan : « un mannequin type Westworld, assez simple mais un corps musclé et
détaillé », silhouette neutre / androgyne ; ce qui gênait dans le mannequin provisoire :
l'aspect « boudins », les mains et pieds, le tronc et le bassin.

- **Source** : données du dépôt `makehumancommunity/makehuman` (commit `a8bc2d5…`), licence
  **CC0** (corps de base, cibles de morphologie, squelette, poids). Aucune nouvelle dépendance
  (Three.js déjà présent), le logiciel MakeHuman (AGPL) n'est pas utilisé.
- **Script** `web/scripts/make-avatar.ts` (`npm run make:avatar`) : morphologie androgyne,
  musclée et sèche, puis **calage sur notre squelette** (mêmes os, même pose de repos) : les
  148 animations fonctionnent telles quelles. Visage et poitrine lissés (charte : visage très
  simplifié, pas d'effet « faux humain »).
- **Pièges rencontrés** : le bras de MakeHuman est « en A » ; l'étirer depuis l'épaule
  remontait le haut du deltoïde (épaulettes) → étirement seulement en aval de l'articulation.
  Notre os du cou est plus bas que la base du cou réelle → la peau du cou et des trapèzes
  garde sa place anatomique, l'os n'est que le pivot.
- Vérifié dans le vrai lecteur (face, profil, dos, 9 exercices dont chaise, tapis, haltère,
  élastique) : ~800 Ko, 27 000 triangles (raisonnable sur téléphone).
- **V2, « plus musclé et détaillé »** (demande de Nathan) : retouches musculaires à fond
  (pectoraux, grand dorsal, abdominaux, bras, cuisses), moins de graisse sous-cutanée, et
  **relief accentué** (`RELIEF` : les sillons entre les muscles sont creusés le long de la
  normale, hors visage, mains et pieds). Épaule arrondie : les sommets partagés tronc / bras
  tournent d'une fraction de la rotation du bras au lieu d'un simple mélange. Échelle fixée à 1
  (la déduire de la carrure annulait le gain de muscle).
- **V3, « plus dans ce style »** (Nathan montre l'affiche de la série : corps « écorché »
  blanc, fibres musculaires visibles) : on s'en **inspire** (un écorché, figure classique des
  planches d'anatomie), sans reproduire le personnage. Ajouts :
  - **fibres musculaires** : carte de normales fabriquée par le code (`avatar-fibers.ts`,
    sans dépendance) : direction des fibres par zone (le long des membres, en éventail vers
    l'épaule pour pectoraux, trapèzes et grand dorsal, verticales au grand droit, obliques sur
    les flancs, vers la hanche pour les fessiers), bruit étiré dans ce sens (« Line Integral
    Convolution »), PNG 1024 px ajouté au .glb. Pas de fibres sur le visage, le cou, les mains
    et les pieds (charte : visage très simplifié) ;
  - matière **blanc ivoire**, un peu plus satinée (`BODY_COLOR`, rugosité 0,42). Écart assumé
    avec la charte 3D (section 9, « gris clair chaud ») : choix de Nathan ;
  - poids du fichier : ~1,9 Mo (sous la limite de 2 Mo du cache hors ligne de la PWA :
    au-delà, l'avatar ne serait plus disponible hors connexion).
  - Limite : une légère couture reste visible en haut du dos (bord de deux zones de la
    texture MakeHuman).
- **À faire après validation de Nathan** : refaire les 148 vignettes avec le nouvel avatar
  (`make-thumbnails.mjs --all`).

## 12/12/2026 — Repères de dosage masqués aux patients

- **Avant** : un patient qui lisait un exercice de son programme recevait aussi
  `dosage_reference` par l'API (l'interface ne l'affichait pas, mais la donnée partait).
- **Maintenant** : hook `pb/pb_hooks/field_visibility.pb.js`. Le champ est retiré de toute
  réponse (fiche, liste, relation dépliée par `expand`, temps réel) si l'utilisateur n'est ni
  kiné ni admin. Un filtre ou un tri sur ce champ est refusé pour ces mêmes utilisateurs, sinon
  on pourrait en deviner le contenu (`dosage_reference ~ "3 séries"`).
- **Pourquoi un hook et pas une collection séparée** : aucune migration de données, le kiné
  garde exactement le même écran. Test de règles ajouté ; il échoue bien si on retire le hook.

## 12/12/2026 — Charte graphique « Club » (anthracite et orange)

Choix de Nathan : direction « Club » du canevas « KinéSuivi — directions artistiques »
(page « Club — direction retenue » : fiche de direction et design tokens).

- **Écart assumé avec le cahier des charges** (section 10, « thème clair par défaut ») :
  thème **sombre** anthracite. Les contrastes de la charte sont calculés (texte ≥ 7:1 côté
  patient, orange sur fond 6,75:1, texte anthracite sur bouton orange 7:1 ; jamais de blanc
  sur l'orange : 2,5:1 seulement).
- **Appliqué** : variables de `web/src/app.css` (anciens noms gardés comme alias), boutons en
  capitales condensées, rayons 4 px, pas d'ombre, contours de champ 2 px, anneau de focus
  clair, barres de navigation `--color-nav`, pastilles succès / attention / danger sur fond
  sombre (toujours avec texte ou symbole), échelle de douleur sombre, espace kiné plus dense
  (`.espace-kine`), fond anthracite dès `app.html` (pas d'éclair blanc au démarrage), manifeste
  PWA et fond natif Capacitor.
- **Zone 3D** : reste claire (`--color-stage`, imposé par la charte). Les couleurs de la scène
  Three.js ne changent pas (Nathan travaille le rendu 3D de son côté).
- **Impression** : repasse en thème clair (lisible, économe en encre). Les graphiques Chart.js
  lisent leurs couleurs dans des variables CSS : `--chart-*` à l'écran, `--chart-*-print` sur
  papier (`resolveThemeColors`, testée).
- **Pas encore fait** :
  - **icône et écran de démarrage** de la charte : les icônes actuelles restent bleues ;
  - les ton des messages patient (« coach bref ») : textes inchangés pour l'instant.
- **Polices ajoutées** (accord de Nathan le 12/12) : `@fontsource-variable/archivo` (axe de
  largeur, titres condensés) et `@fontsource/atkinson-hyperlegible-next` (400 et 700), licence
  **OFL-1.1**, versions épinglées. Fichiers servis par l'app (256 Ko, mis en cache hors ligne) :
  aucun appel à Google Fonts, rien ne sort du téléphone, et ça marche en natif.

## 12/12/2026 — Nouvel avatar : la femme « cartoon » (pour tout le monde)

Choix de Nathan : l'avatar femme remplace le mannequin MakeHuman **pour tous les patients**
(pas de choix par patient : pas de champ en base, pas de nouvelle règle d'accès).

- **Source** : FBX riggé par Mixamo, version « v3 » retouchée par Nathan, et sa texture
  corrigée par calcul (mèches et plaques claires → cheveux, oreilles sous les cheveux,
  coutures UV comblées). Commités dans `assets-3d/sources/femme/`.
- **Import** : `web/scripts/import-mixamo.ts` recale les os Mixamo sur notre squelette ; pose de
  repos inchangée, donc les 148 clips marchent sans retouche. `.glb` d'environ 1 Mo (limite 2 Mo
  du cache hors ligne respectée). Vérifié dans le vrai lecteur (séance patient) et sur 7 clips.
- **Vignettes** des exercices refaites avec le nouvel avatar.
- **Crédits** (README) : image de référence Meshy (CC BY 4.0 : attribution obligatoire),
  TRELLIS (MIT), Mixamo (Adobe).
- **Défauts connus**, laissés à Nathan (pinceau dans Blender) : petite dent foncée sur
  l'encolure à gauche, trait clair derrière la nuque. Les corrections par calcul y laissaient
  un défaut plus visible que l'original.
- **Non retenu** : blender-model-optimizer (add-on Blender, MIT). L'avatar est déjà sous la
  limite de taille ; la compression Draco demanderait un décodeur en plus dans l'app ; réduire
  le maillage d'un modèle riggé risque d'abîmer les déformations ; il ne corrige pas la texture.

## 12/12/2026 — Cadrage de la 3D et des vignettes

- **Bug du lecteur corrigé** : Three.js garde en cache la boîte englobante d'un maillage skinné
  (calculée sur la première image). Le cadrage par clip (`frameContent`) ne voyait donc que la
  pose de départ : avec le nouvel avatar, une fente ou un exercice à genoux était coupé en bas.
  La boîte est maintenant recalculée pour chaque image échantillonnée.
- **Vignettes** : la zone 3D est carrée pendant la capture (au lieu d'un carré découpé au
  milieu de la zone 4:5) et le bandeau collant est masqué sur l'image. Les 148 vignettes ont
  été refaites.
- **Crédit Meshy** : Nathan ne souhaite pas de mention dans l'app (avatar très retouché). La
  ligne du README est gardée : la licence CC BY 4.0 demande de citer l'auteur même pour une
  œuvre modifiée, et elle ne coûte rien.

## 12/12/2026 — Avatar « femme » (Mixamo) et outil de texture

_(Entrée écrite par la session Blender de Nathan, sur son PC ; reprise ici telle quelle.)_

- **Avatar** `assets-3d/avatar/femme.blend` : personnage importé de Mixamo, os renommés selon
  `viewer/skeleton.ts` (doigts : `thumb_01_l`…, bouts d'os : `head_end`, `ball_end_l/r`), os
  `root` ajouté au sol (Mixamo n'en a pas). Groupes de sommets et action suivent les noms.
- **Texture** : l'originale (`femme-texture.jpg`) est gardée ; `femme-texture-propre.png` en
  est une version nettoyée par script (tissus gris/bordeaux aux couleurs de l'image de
  référence, peau lissée, ourlets nets). Visage, cheveux et baskets non modifiés.
- **StableGen** (module Blender GPL-3.0 + ComfyUI, en local) retenu pour retravailler le
  visage : seule option réaliste avec la carte de Nathan (RTX 3060 Ti 8 Go, SDXL ≈ 8 Go).
  Hunyuan3D-Paint (16 Go, licence douteuse en UE) et Paint3D (mémoire inconnue) écartés.
  Outil de fabrication de la texture, **pas une dépendance de l'app**. Guide :
  `docs/STABLEGEN.md`. Licence de chaque modèle SDXL à lire avant usage.
- Pas encore fait : export de cet avatar en `.glb` pour l'app (il remplacerait le mannequin) ;
  à décider par Nathan.
- _Note ajoutée ensuite : l'avatar femme est intégré à l'app depuis (voir « Nouvel avatar : la
  femme « cartoon » » plus haut) ; `femme.blend` et `docs/STABLEGEN.md` sont restés sur le PC
  de Nathan, à commiter s'il veut les garder dans le dépôt._

## 12/12/2026 — Avatar MPFB (MakeHuman) : remplace la femme « cartoon »

Demande de Nathan : « Passer à MPFB ». Avatar créé avec MPFB 2.0.18 dans Blender 5.3 (pack
« makehuman system assets », CC0).

- `assets-3d/avatar/avatar-mpfb.blend` : femme MPFB, squelette **GameEngine** (53 os, noms de
  `skeleton.ts` ; seul `Root` renommé en `root`), peau `young_caucasian_female`, yeux marron,
  cils, sourcils, queue de cheval, baskets `shoes01`. Bras et jambes posés verticalement
  (pose exportée). Textures recolorées dans `assets-3d/avatar/mpfb/` (la bibliothèque MPFB
  n'est pas modifiée).
- Import : `web/scripts/import-mpfb.ts` lit `assets-3d/sources/mpfb/` (JSON exporté de
  Blender + 2 planches de textures) et cale le corps sur notre squelette avec les fonctions
  de l'ancien mannequin (`avatar-makehuman.ts`). Pose de repos inchangée : les 148 clips
  restent justes. .glb de 1,95 Mo (limite 2 Mo), 2 maillages (corps opaque, cheveux en
  découpe alpha).
- **Tenue peinte sur la peau** : le t-shirt 3D de MPFB se déchirait aux aisselles (poids des
  manches faits pour la pose en A) ; retirer la peau cachée dessous ouvrait des trous. Les
  baskets restent en 3D. Legging anthracite à liserés bordeaux.
- Brassière : la première version (anthracite, encolure en V, liserés bordeaux) jugée « très
  moche » par Nathan ; repeinte d'après le modèle qu'il a choisi (brassière de sport noire
  maintien léger) : encolure en U, bretelles fines, dos nageur, large bande sous la poitrine.
  Poitrine arrondie (cibles MakeHuman `breast-point-decr`, `nipple-*-decr`, puis lissage de
  la pointe dans le JSON) pour qu'on ne devine plus les mamelons.
- Vérifié dans Blender avec 4 clips (assis-debout, quadrupédie, pendulaire, rotation externe
  à l'élastique) : pas de déchirure aux épaules ni aux hanches. **Pas encore vu dans le vrai
  lecteur** ni sur téléphone.
- **Vignettes non refaites** : les 148 vignettes montrent encore la femme « cartoon ». À
  refaire avec `make-thumbnails.mjs --all` (PocketBase + build + seed, Playwright installé à
  part).
- L'avatar femme « cartoon » reste disponible (`import-mixamo.ts`, `assets-3d/sources/femme/`)
  si on veut revenir en arrière.
- Licences : MakeHuman CC0 ; MPFB GPL-3.0 = outil de fabrication, non livré. Crédits du
  README mis à jour.

### 12/12/2026 — Squelette aux proportions de l'avatar MPFB, limite 5 Mo, sol de salle de sport

- **Pourquoi l'avatar paraissait moins beau que dans Blender** : il était étiré sur les
  longueurs d'os de l'ancien mannequin (bassin à 0,95 m, bras et jambes plus longs). Nathan a
  validé de **changer le squelette** plutôt que de déformer le corps.
- `skeleton.ts` : longueurs des os = articulations du corps MPFB (bassin à 0,823 m). Les
  orientations de repos ne changent pas. Le mannequin provisoire est désormais calculé à partir
  de ces longueurs (`mannequin.ts`).
- Les clips décrivent les positions du bassin et les glissements des mains/pieds pour un corps
  de référence au bassin à 0,95 m : `bodyScale` (`clip-builder.ts`, ≈ 0,87) les met à
  l'échelle, ce qui évite de réécrire ~110 valeurs. Le matériel garde ses vraies dimensions.
- Petits réglages pour que les tests passent (mêmes tolérances qu'avant) : coudes à 15° à
  quatre pattes (au lieu de 10°, marge pour suivre le dos), bascule du bassin en dos creux
  22° (au lieu de 17°), mains de la posture de l'enfant glissant de 14 cm (au lieu de 17),
  pont ischio sur chaise un peu moins incliné, pied du mannequin raccourci (appui sur l'avant
  du pied correct).
- 148 clips, clip de test et mannequin de référence regénérés ; avatar réimporté sans
  étirement (1,9 Mo). Vu dans le vrai lecteur : chaise, pieds sur chaise, quatre pattes,
  marche, mur, élastique, squat, pont.
- **Limite du cache hors ligne : 2 → 5 Mo** (`maximumFileSizeToCacheInBytes`). Avec cette
  version du plugin, un fichier trop gros fait échouer le build (pas d'oubli silencieux).
  L'app native n'a pas de limite.
- **Lecteur** : sol « salle de sport » (dalles de caoutchouc gris moucheté de 1 m, joints
  discrets) dessiné par le code (`floor.ts`, aucun fichier à télécharger, même rendu à chaque
  ouverture) ; ombre plus nette (2048 px) ; bords des cheveux adoucis (`alphaToCoverage`).
- Pas de carte de relief de la peau : la peau MPFB n'en fournit pas (couleur seulement).
- **Vignettes toujours à refaire** (`make-thumbnails.mjs --all`), et le seed doit renvoyer les
  nouveaux clips à PocketBase. Pas encore vu sur téléphone.

## 12/12/2026 — Vérification des 2 commits MPFB (avatar, squelette, sol)

- Vérifs : types, 1 562 tests, 66 tests de règles d'accès, formatage : tout passe.
- Seed relancé (nouveaux clips dans PocketBase) puis **148 vignettes refaites** avec l'avatar
  MPFB et contrôlées une par une : assise sur la chaise, allongée sur le tapis, marche, mur,
  table, élastique, quatre pattes : pas de corps qui flotte ni qui traverse le matériel.
- **Bug corrigé** : sur les exercices assis au sol (cheville à l'élastique, quadriceps), les
  **cheveux disparaissaient**. Three.js masque un maillage skinné d'après sa sphère englobante
  de repos (tête debout) ; les cheveux, maillage séparé, étaient jugés hors champ quand la
  caméra cadre une pose basse. `frustumCulled = false` sur les maillages de l'avatar.
- Non commité, resté sur le PC de Nathan : `assets-3d/avatar/avatar-mpfb.blend` et les
  textures recolorées `assets-3d/avatar/mpfb/` (cités par la doc ; sources Blender de l'avatar).

## 12/12/2026 — Vue 3D de départ choisie par le kiné (`default_view`)

- Axe d'amélioration n° 2. Nouveau champ `default_view` sur les exercices (migration
  `1796960000_exercise_default_view.js`) : Face, Profil ou Trois-quarts ; **vide = trois-quarts**
  (comportement d'avant, aucun exercice existant ne change).
- **Le kiné décide** : réglé dans le formulaire de l'exercice (section « Fichiers »), jamais
  déduit par l'app. Le patient garde les boutons pour changer de vue.
- Lecteur : prop `initialView` (fiche bibliothèque, aperçu du formulaire qui suit le choix en
  direct, séance patient). Le miroir côté droit s'applique comme avant.
- Règles d'accès inchangées ; tests ajoutés quand même : un kiné règle la vue, une valeur hors
  liste est refusée, un patient ne peut pas la changer. Vérifié dans le vrai lecteur (pont
  fessier réglé sur « Profil » → bouton « Profil » actif à l'ouverture).
- Le seed ne remplit pas ce champ : c'est à Nathan de choisir, exercice par exercice.
- **À savoir** : les vues sont fixes par rapport à la pièce, pas au corps. Pour un exercice
  allongé (pont, gainage), « Profil » regarde dans l'axe du corps et c'est « Face » qui montre
  le côté. À trancher : renommer les vues, ou les calculer d'après l'orientation du corps.

## 12/12/2026 — Vignettes sur la fiche programme imprimée

- Axe n° 9 : la fiche à imprimer existait déjà (`/kine/patients/[id]/imprimer/programme`),
  mais sans image. Pour un patient sans smartphone, le papier est le seul support : chaque
  exercice affiche maintenant sa vignette (3 cm environ) à côté du titre.
- Image chargée tout de suite (`lazy={false}` sur `ExerciseThumb`) : une image « différée »
  peut manquer à l'impression. Vérifié en PDF (Chromium) sur le programme de démo.

## 12/12/2026 — Export CSV des séances pour le kiné

- Axe n° 12. Dans le **rapport de suivi** (fiche patient → rapport), bouton « Exporter les
  séances (CSV, tableur) ». Une ligne par exercice de chaque séance : date, heure, exercice,
  côté, fait oui/non, séries faites / prescrites, douleur pendant l'exercice, douleur avant et
  après la séance, ressenti, commentaire du patient. **Données brutes, aucun calcul ni
  interprétation** : le kiné en fait ce qu'il veut dans son tableur.
- Format pensé pour Excel/LibreOffice en français : séparateur « ; », virgule décimale, BOM
  UTF-8 (accents corrects), dates `2026-12-09` (triables), heure locale.
- **Sécurité** : un commentaire de patient commençant par `=`, `+`, `-` ou `@` serait exécuté
  comme une formule par le tableur (« injection CSV ») : il est préfixé d'une apostrophe.
- Logique pure testée (`csv.ts`, `sessions-export.ts`) ; téléchargement via `platform.ts`
  (`canDownload`/`downloadFile`) : **navigateur seulement**, comme l'impression — la webview
  native ignore les liens de téléchargement (il faudrait un plugin de fichiers, donc une
  dépendance ; le kiné travaille sur ordinateur ou tablette). Vérifié dans Chromium : fichier
  `seances-fictif-leo.csv`, 18 lignes de démo.
- Aucune nouvelle dépendance, aucune règle d'accès changée (le kiné lit déjà ces données).

## 12/12/2026 — Grande police : la taille du texte de l'utilisateur est respectée

- Axe n° 10 (le mode sombre était déjà fait par la charte « Club »). Les tailles de texte
  étaient en **px** : le réglage « taille du texte » du navigateur ou du téléphone était
  ignoré. Passées en **rem** (mêmes tailles à 100 %) : elles suivent ce réglage. La balise
  `text-scale` d'app.html (déjà là) transmet celui du téléphone à Chrome ; dans l'app
  Android, la webview applique déjà la taille système.
- Mise en page vérifiée à 100, 130 et 200 % sur un écran de téléphone (accueil, séance,
  historique, rappels, connexion) et sur tablette côté kiné. Corrigé :
  - boutons du lecteur 3D (vitesse, vues) et menu patient : passent à la ligne ;
  - grands titres plafonnés à la largeur de l'écran (« RAPPELS » débordait), coupure de mot
    en dernier recours ;
  - historique : flèches du mois plus compactes (toujours 48 px), calendrier plafonné, jours
    de la semaine réduits à l'initiale (L M M J V S D) quand ils ne tiennent plus — par une
    requête de conteneur, qui suit la vraie taille du texte.
- À tester sur un vrai téléphone (Android : Paramètres → Affichage → Taille de police).

## 12/12/2026 — Tableur de suivi des animations et prompt pour une session Blender

- `docs/animations-exercices.xlsx` : les 156 exercices (identifiant = nom du .glb, zones, type,
  niveau, matériel, position de départ, déroulé), l'état actuel de leur animation (148 clips,
  durée lue dans le .glb, fichier de code qui les génère) et des colonnes à remplir par Nathan
  (vue de départ, état, priorité, remarques) avec listes déroulantes. Onglet « Synthèse » en
  formules. 97 clips sur 148 dépassent la charte de 2 à 4 s (tenues incluses).
- 8 exercices sans animation : 6 de doigts (le squelette n'a pas d'os de doigts) et
  marche-en-huit / se-relever-du-sol.
- `docs/PROMPT_SESSION_BLENDER.md` : prompt pour une session Claude Code sur le PC de Nathan.
  Piège relevé : `npm run make:clips` réécrit tous les `.glb` de `assets-3d/exercices/` et
  effacerait les clips faits dans Blender → la session doit d'abord mettre en place une
  protection (dossier séparé prioritaire), puis prouver que l'aller-retour Blender est fidèle.

### 12/12/2026 — Session « animations dans Blender » : protection des clips et aller-retour

Prompt `docs/PROMPT_SESSION_BLENDER.md`, branche `animations-blender`. Le tableur
`docs/animations-exercices.xlsx` n'est pas encore rempli (seules les 8 lignes « À créer »
d'exemple) : Nathan le remplit pendant que la protection et l'aller-retour sont faits.

- **Piège n° 1 (make:clips écrase tout)** : les clips Blender vont dans
  `assets-3d/exercices-blender/<slug>.glb`, dossier qu'aucun script n'écrit. Choix du fichier
  dans `scripts/exercise-assets.js` (Blender d'abord, sinon généré), utilisé par le seed,
  `make:clips` (qui liste les exercices « remplacés par Blender ») et `make-thumbnails.mjs`
  (moment de la vignette calculé sur le clip Blender ; vignette refaite si le clip Blender est
  plus récent). Tests : `exercise-assets.test.ts` (choix, dossiers distincts, make:clips
  n'écrit que dans son dossier) et `blender-clips.test.ts` (chaque clip Blender : fiche
  existante, os, taille, boucle < 5 mm, sol ± 2,5 cm, matériel de la fiche). Le test a été
  essayé sur le brouillon de Nathan (abduction couchée) : il relève bien la boucle (8 mm),
  le corps qui flotte (2,6 cm) et le tapis absent.
- **Piège n° 2 (aller-retour)** : un clip sans maillage est importé par Blender comme une
  chaîne d'Empties, pas comme un squelette. `assets-3d/scripts/import_clip.py` recopie la
  pose de chaque Empty sur l'os du même nom, image par image, en compensant l'orientation
  donnée aux os par l'import (« bone heuristic ») ; rotations en angles X/Y/Z, matériel rangé
  dans la collection `<slug>`. Vérifié avec `assets-3d/scripts/compare_clips.py` (Python
  seul) : pont-fessier sur mannequin-reference, assis-debout-chaise et rotation externe à
  l'élastique sur l'avatar → écart < 0,000001 (rotations), 0 mm (déplacements), matériel
  identique. **Les 148 clips** passés dans un seul .blend puis réexportés : 148/148
  identiques (rotations < 0,000001, déplacements 0 mm, matériel au même endroit). Un premier
  passage en signalait 15 à tort : `compare_clips.py` exigeait aussi une orientation de repos
  nulle pour le matériel (chaises, tapis tournés) ; le matériel est maintenant comparé à part
  (type, réglages, position, orientation).
- `.blend` sources : un par exercice (cadence commune à tout le fichier : 30 im/s pour les
  clips générés, souvent 24 à la main). Pas encore commités (à trancher avec Nathan).

### 13/12/2026 — Pont fessier refait dans Blender, style « salle de sport » adopté

- **Pont fessier** (`assets-3d/exercices-blender/pont-fessier.glb`, source
  `sources/pont-fessier.blend`) : le corps flottait (sacrum 2,6 cm, omoplates 4,8 cm, tête
  6,6 cm au-dessus du tapis de 1,2 cm ; seuls les pieds touchaient). Corps descendu et basculé
  (≤ 3°) image par image pour poser omoplates, tête et sacrum (au repos) sur le tapis ; jambes
  recalculées (IK à deux os faite par script, genou vers le haut) : chevilles immobiles
  (0 mm). Mains et avant-bras ramenés sur le tapis (épaule ≈ 15°, coude ≈ 14° de flexion) ;
  la main glisse encore d'environ 1,6 cm pendant la montée. Mouvement inchangé (genou 81° au
  lieu de 80°). Premier essai avec l'IK de Blender abandonné : genoux pliés à l'envers, et
  les « queues » des os de ce squelette ne sont pas les articulations (il faut viser les têtes).
- **Style « salle de sport »** (décidé par Nathan après essai dans Blender puis dans l'app) :
  personnage gris sans cheveux, bracelets orange aux poignets (pas d'orange sur les jambes :
  refusé par Nathan), murs gris anthracite, sol de caoutchouc foncé. Avatar dérivée par script
  de l'avatar MPFB (`make-grey-avatar.ts`) plutôt qu'exportée de Blender : un export Blender
  changerait les orientations de repos des os (interdit, les clips seraient faussés). Décor
  dessiné par le code plutôt qu'un .glb : rien à télécharger, hors ligne, léger. Murs « maison
  de poupée » (cachés quand la caméra passe derrière) car on peut tourner autour du patient.
  Ancien style gardé derrière `VIEWER_SCENE = 'studio'`. Sur un exercice allongé, la caméra
  plongeante montre surtout le sol : le décor se voit surtout debout et assis.
- Vignettes : à refaire au nouveau style (`make-thumbnails.mjs`, Playwright à réinstaller).

## 17/12/2026 — Backlog et agent « pilote »

Demande de Nathan : des propositions d'amélioration sur lesquelles Claude peut avancer seul,
et un agent capable de piloter le projet.

- **`docs/BACKLOG.md`** : les tâches d'après la phase 7, classées par niveau d'autonomie
  (🟢 autonome, 🟡 autonome puis relecture par Nathan, 🔴 Nathan d'abord), avec un effort, un
  statut et un **critère de fin vérifiable**. Reprend les pistes encore ouvertes de
  `PISTES_AMELIORATION.md` (la fiche imprimable, déjà faite, n'y est plus) et ajoute celles du
  jour (audit d'accessibilité, performance, hors ligne, couverture des règles, capture de
  mouvement, avatar, mascotte).
- **`.claude/agents/pilote.md`** : un sous-agent Claude Code « chef de projet ». Il lit
  CLAUDE.md, le backlog et le journal, choisit la prochaine tâche autorisée, la réalise, la
  vérifie (check, tests, règles, lint, build), la documente, commite et rend un rapport. Trois
  modes : point, une tâche, session longue (4 tâches maximum, un commit par tâche).
- **Garde-fous** repris des règles du projet : jamais de tâche 🔴, de contenu clinique validé
  par lui-même, de nouvelle dépendance, de VPS, de pull request ou de fusion sans Nathan ; un
  test qui échoue ne se désactive jamais.
- **Utilisation** : dans une session Claude Code sur ce dépôt, demander « utilise l'agent
  pilote pour faire le point » ou « … pour avancer d'une tâche ». Aucune tâche du backlog n'a
  encore été lancée.

### Délégation au pilote (même jour)

Nathan donne au pilote « tous les droits » : décider des priorités et des nouvelles idées,
modifier la charte, en pensant comme un kiné qui veut mieux gérer la rééducation et le
réentraînement à l'effort ; cap sur les fonctionnalités et l'accessibilité. Tout est fictif.
Limites gardées, et pourquoi : honnêteté des vérifications ; l'app ne décide pas à la place du
kiné (statut hors dispositif médical) ; pas de VPS (services existants de Nathan) ; budget 0 € ;
secrets et données réelles ; pas de fusion sur `main` sans Nathan. Les dépendances open source
et le contenu clinique sourcé (« à valider ») ne demandent plus d'accord préalable : ils sont
notés au journal.

## 17/12/2026 — Tâche A1 : repères de dosage masqués aux patients (pilote)

Première tâche réalisée par l'agent pilote, à la demande de Nathan.

- **Limite levée** : celle notée le 10/12 (« Exercices sourcés ») — un patient qui lisait un
  exercice de son programme recevait aussi `dosage_reference` par l'API. Ce n'est plus le cas.
  L'entrée du 10/12 est laissée telle quelle (historique).
- **Décision** : une collection séparée `exercise_dosages` (migration
  `1796960000_exercise_dosages.js`), liée 1-1 à l'exercice (index unique, suppression en
  cascade avec l'exercice), lisible, créable et modifiable **par les kinés seulement** (règles
  passées par `requireAuth()`), suppression réservée à l'admin. Pourquoi pas une « vue »
  PocketBase : une vue est en lecture seule (le kiné doit pouvoir modifier), et une collection
  à part garde une règle d'accès simple et testable.
- **Reprise des données** : la migration copie les repères existants dans la nouvelle
  collection puis retire l'ancien champ ; le retour arrière remet le champ et ses données.
  Vérifié sur une base à l'ancien schéma (aller, retour, aller).
- **Interface kiné inchangée** : la fiche bibliothèque et le formulaire lisent et écrivent le
  repère dans la nouvelle collection. L'exercice et son repère sont enregistrés **dans une même
  transaction** (`exercise-dosage.ts`, logique pure testée ; envoi par `batch.ts`) : jamais l'un
  sans l'autre. Les erreurs de champ d'une transaction (ex. « identifiant déjà pris ») sont
  remontées sous le bon champ (`toBatchError`).
- **Seed** : les repères des 156 fiches sont envoyés dans `exercise_dosages` (identifiants fixes
  `seeddosa…`) ; le contenu source (`scripts/exercise-library.js`, `scripts/exercises/`) ne
  change pas.
- **Tests de règles** (`web/tests/rules/`, groupe « repères de dosage ») : patient refusé en
  liste, lecture, `expand` depuis l'exercice et depuis le programme, filtre sur le repère (qui
  trahirait le contenu lettre par lettre), création, modification, suppression ; kiné autorisé
  en lecture (y compris `expand`) et modification, sans pouvoir rattacher le repère à un autre
  exercice ni en créer un second ; non connecté refusé.
- **Documentation** : cahier des charges (section 6, nouvelle collection), CLAUDE.md, README.
- **Comment tester** : `npm run test:rules` ; ou, PocketBase + seed lancés, se connecter en kiné
  et ouvrir un exercice de la bibliothèque (le repère est toujours là, modifiable), puis lire
  le même exercice avec le compte de Léo (`/api/collections/exercises/records/<id>`) : le champ
  n'apparaît plus.

### Fusion dans `main` déléguée au pilote (même jour)

Nathan délègue au pilote le droit de pousser sur `main`. Aucun déploiement automatique n'est
branché sur `main` (pas de GitHub Actions ; le VPS ne change que par `scripts/vps.sh` lancé
par Nathan) : une fusion ne met rien en ligne. Conditions : fusion `--no-ff`, check, tests,
tests de règles, lint et build verts sur le résultat, jamais de force-push. Première fusion :
backlog, charte du pilote et tâche A1, vérifiés à nouveau avant fusion (check 0 erreur,
1563 tests, 76 tests de règles, lint et build OK, avec Node 24).

### Commandes lancées par le pilote (même jour)

Nathan souhaite ne plus lancer les commandes lui-même, VPS compris (« rien de grave si une
erreur arrive »). Le pilote lance déjà toutes les vérifications dans le cloud. Pour le VPS et le
build Android, il faut une session Claude Code qui tourne sur le PC de Nathan (le cloud n'a ni
clé SSH ni Android Studio) : la charte l'autorise alors à lancer `scripts/vps.sh`, avec une
sauvegarde de `/opt/kine-app` avant et sans toucher aux autres services du serveur.

## 17/12/2026 — Tâche B5 : effort perçu (Borg CR10) et durée de séance (pilote)

Pourquoi : pour le réentraînement à l'effort, la séance ne gardait que la douleur et un
ressenti « facile / adapté / difficile ». L'effort perçu est l'outil de dosage le plus simple
quand le patient n'a pas de cardiofréquencemètre, et il se saisit en un geste.

- **Échelle choisie : CR10 de Borg** (0 à 10) plutôt que 6-20 : plus simple pour un patient
  âgé, chiffres déjà connus grâce à l'échelle de douleur. **Libellés de Foster 2001** (version
  « séance » : 0 Repos, 1 Très, très facile, 2 Facile, 3 Modéré, 4 Un peu difficile,
  5 Difficile, 7 Très difficile, 10 Maximal ; 6, 8, 9 sans libellé, comme dans l'échelle).
  Question posée : « L'effort de ta séance, dans l'ensemble » (méthode session-RPE).
  Sources : Borg 1982 (Med Sci Sports Exerc 14(5):377-381) ; Foster et al. 2001 (J Strength
  Cond Res 15(1):109-115) ; HAS, guide « Consultation et prescription médicale d'activité
  physique à des fins de santé chez l'adulte » (2022, annexe sur la mesure de l'intensité) et
  référentiel BPCO 2018 (échelle de Borg sur 10). Libellés français = traduction du pilote,
  **à valider par Nathan**.
- **Modèle de données** (migration `1796970000_session_effort.js`, aller-retour vérifié) :
  `sessions.effort_rpe` en `select` "0"…"10" et non en nombre — un nombre PocketBase vaut 0 par
  défaut, on aurait confondu « effort 0 » et « non renseigné » (anciennes séances, séances en
  attente envoyées par une ancienne version) ; `sessions.duration_minutes` (0 = non
  renseignée, max 600) ; `programs.effort_threshold` (0 = pas d'alerte, **aucun seuil par
  défaut** : c'est au kiné de le fixer) ; type d'alerte `effort_eleve`. Aucune règle d'accès
  ne change (séance non modifiable après coup, programme modifié par son kiné seulement).
- **Écran patient** (fin de séance) : échelle en 11 gros boutons, chacun avec chiffre, libellé
  et une **barre dont la hauteur grandit** avec l'effort (repère non porté par la couleur) ;
  lecteur d'écran : « 6 sur 10, entre difficile et très difficile ». **Durée mesurée**
  automatiquement (début du brouillon → arrivée en fin de séance), proposée et corrigeable
  par − / + (pas de 5 min) ou au clavier ; pas de proposition si la mesure dépasse 3 h (app
  laissée ouverte). Effort et durée deviennent nécessaires pour envoyer (un geste chacun, la
  durée est préremplie). Un brouillon commencé avant la mise à jour est repris et complété.
- **Ressenti « facile / adapté / difficile » gardé** : il dit si le programme convient, l'effort
  dit à quelle intensité ; à rediscuter avec Nathan si l'écran paraît trop long.
- **Kiné** : champ « Seuil d'effort ressenti » (facultatif) dans la section Sécurité du
  programme ; colonne « Effort · durée » dans l'historique (fiche et rapport imprimable) ;
  courbe de l'effort (seuil en pointillé seulement s'il existe, trous pour les séances non
  renseignées) et **charge hebdomadaire** (effort × minutes, UA, Foster 2001), chacune avec
  résumé et tableau. Mention « l'app n'en tire aucune conclusion ».
- **Alerte** (`alert-rules.js`) : effort ≥ seuil du kiné → alerte d'information, jamais de
  pause ni de modification. Pas de message « ton kiné a été prévenu » côté patient : ce n'est
  pas un signal de danger.
- **Seed** : efforts et durées pour Léo (les 2 premières séances sans, pour montrer le cas),
  Rose et Hugo ; seuil 7 sur le programme de Léo.
- **Tests** : `effort.test.ts` (échelle, lecture du champ, durée mesurée, pas de 5 min, charge,
  séries hebdomadaires), `session-flow`, `charts`, `program-draft`, `alert-rules` ; règles :
  groupe « effort perçu et durée » (effort 0 accepté, séance sans effort acceptée, hors échelle
  refusé, pas de correction après coup, seuil fixé par le seul kiné du patient) et alertes
  d'effort réelles sur PocketBase (pas de seuil = pas d'alerte, alerte sans pause, invisible
  du patient).
- **Vérifié à l'écran** (Playwright, téléphone 390 px et tablette 1024 px) : séance de Léo
  jusqu'à l'envoi, effort 6 et durée ajustée, puis fiche patient côté kiné (courbes et
  historique). Aucune erreur JS.
- **Comment tester** : seed, se connecter avec `leo`, faire une séance jusqu'au bout ; puis en
  kiné (Camille) ouvrir la fiche de Léo, section Assiduité.

## 17/12/2026 — Tâche B9 : récompenses de régularité « à la Duolingo » (pilote)

Idée de Nathan : un côté ludique qui récompense l'assiduité. Pensé en kiné : on récompense le
fait de **suivre le programme prescrit**, pas la performance ni le volume.

- **Inspiration et sources** : Duolingo (série, « gel de série », badges — mécanique reprise,
  pas l'identité visuelle) ; Mazeas A, Duclos M, Pereira B, Chalabaev A. _Evaluating the
  Effectiveness of Gamification on Physical Activity: Systematic Review and Meta-analysis of
  Randomized Controlled Trials._ J Med Internet Res 2022;24(1):e26779 (effet petit à moyen,
  g = 0,42, qui persiste au suivi) ; Argent R, Daly A, Caulfield B. _Patient Involvement With
  Home-Based Exercise Programs: Can Connected Health Interventions Influence Adherence?_ JMIR
  Mhealth Uhealth 2018;6(3):e47 (non-adhésion jusqu'à 50 % ; auto-suivi et retour d'information
  comme leviers).
- **Règles décidées** (logique pure `web/src/lib/rewards.ts`, 31 tests) :
  - série comptée en **semaines tenues** (objectif `sessions_per_week` du kiné atteint), du
    lundi au dimanche en heure du téléphone : les jours de repos ne comptent pas ;
  - **en faire plus ne rapporte rien** : séances comptées plafonnées à l'objectif de chaque
    semaine ; message « Pas besoin d'en faire plus : le repos fait partie du programme » (le
    message après envoi a été revu dans le même sens) ;
  - **douleur** (au seuil du kiné, pendant un exercice ou après la séance) : la semaine est
    « gardée », et **la suivante aussi** (se reposer après une douleur est raisonnable) —
    décision du pilote, à rediscuter ;
  - **pause** : si aucun exercice n'est actif (pause du kiné ou automatique), la semaine en cours
    est gelée. L'historique des pauses n'existe pas : idée B10 ajoutée (pause datée) ;
  - première et dernière semaines incomplètes : objectif au **prorata** des jours (au moins 1) ;
  - semaine en cours non terminée : neutre (rien n'est joué avant dimanche soir) ;
  - **badges** (par programme actif) : Premier pas, Semaine tenue, 10 séances, Un mois régulier
    (4 semaines, pas forcément d'affilée), 25 séances, Jusqu'au bout (programme avec date de
    fin). Recalculés à chaque fois depuis les séances : **rien n'est stocké sur le serveur**,
    donc pas de nouvelle collection ni de règle d'accès, et un badge ne peut pas se perdre.
- **Séance faite hors ligne** : le serveur la date à son arrivée (on ne peut pas antidater). Pour
  qu'une séance du dimanche soir envoyée le lundi compte dans SA semaine, le téléphone garde la
  date réelle des séances mises en attente (`localDoneDates`, `session-send.ts`, 60 jours) ; les
  séances encore en attente comptent aussi. Limite : sur un autre téléphone, la date d'arrivée
  est utilisée.
- **Fuseau** : le test `rewards.test.ts` force `TZ=Europe/Paris` et vérifie l'heure d'été (29/03)
  et d'hiver (25/10), une séance à 23 h 30 UTC (lundi 0 h 30 à Paris). Les dates de début/fin de
  programme sont lues comme des jours du calendrier (`pbCalendarDay`).
- **Écrans** : accueil patient — jauge « Cette semaine » (une case par séance prévue, coche +
  fond plein, nombre écrit), carte « Ma régularité » (série, badges obtenus « Obtenu ✓ »,
  prochains badges « 6 sur 10 », « Comment ça marche ? »), bouton **Masquer** (réglage gardé sur
  le téléphone, `reward-prefs.ts`) et bouton pour réafficher ; fin de séance — « Nouveau
  badge ! » si la séance en apporte un. Animation légère coupée avec « réduire les animations ».
  Emoji 📅 remplacé par 💪 (il affichait « July 17 », trompeur).
- **Côté kiné : rien de nouveau**, volontairement : il voit l'assiduité (déjà là), pas un score.
  Aucun classement entre patients.
- **Vérifié à l'écran** (Playwright, téléphone 390 px, Europe/Paris, animations réduites) :
  accueil de Léo, séance envoyée, masquer → rechargement → toujours masqué → réafficher ;
  « Nouveau badge ! Premier pas » pour Hugo après suppression de ses séances de démo. Aucune
  erreur JS.
- **Comment tester** : seed, se connecter avec `leo` : carte « Ma régularité » sous la séance du
  jour ; faire une séance, revenir à l'accueil (la jauge avance).

## 17/12/2026 — Tâche A9 : description textuelle du lecteur 3D (pilote)

- **Pourquoi** : le lecteur 3D est une image animée muette ; une personne aveugle ou malvoyante
  n'avait que « Animation 3D : Pont fessier ».
- **Fait** : `movement-description.ts` (logique pure, 5 tests) construit la description à partir
  de ce que la fiche contient déjà — titre, côté prescrit (et miroir pour le côté droit),
  matériel, position de départ, mouvement, respiration. Rien n'est inventé ; fiche vide → « la
  fiche ne décrit pas encore le mouvement : demande à ton kiné ». `Viewer3D` la relie à l'image
  par `aria-describedby` (élément `hidden` : lue une seule fois, comme description, et pas en
  double dans la lecture linéaire) ; branchée dans la séance patient et la fiche bibliothèque.
- **Lecture / pause** : le bouton existait déjà (et l'animation ne démarre pas seule avec
  « réduire les animations », WCAG 2.2.2) ; son nom accessible (« Lancer l'animation ») ne
  contenait pas le texte visible « Lecture » : corrigé en « Lecture de l'animation » / « Pause
  de l'animation » (WCAG 2.5.3, « étiquette dans le nom »).
- **Vérifié** : Playwright + arbre d'accessibilité de Chromium (CDP) sur la séance de Léo : la
  description calculée de l'image contient le texte attendu ; bouton actionné au clavier
  (Entrée) : « Pause » → « Lecture ». Pas vérifié avec un vrai lecteur d'écran (NVDA, TalkBack) :
  à faire par Nathan sur son téléphone (TalkBack).
- Références : WCAG 2.2 (1.1.1, 2.2.2, 2.5.3), RGAA 4.1 thème 1.

## 17/12/2026 — Tâche A7 : couverture des tests de règles d'accès (pilote)

- **Fait** : `web/tests/rules/coverage.test.ts`, une grille systématique : pour chaque
  collection et chaque action, un cas **autorisé** et un cas **refusé**, avec les mêmes données
  (le refus vient donc bien de la règle, pas d'une erreur de validation — piège trouvé en
  écrivant la grille : une création de compte refusée l'était d'abord pour un champ `name`
  manquant). Quand la règle est `null`, le cas autorisé est l'admin (superuser), ce qui prouve
  que l'action n'est ouverte à personne d'autre. La grille remet la base dans son état (tout
  ce qu'elle crée est supprimé) ; vérifié en mélangeant l'ordre des fichiers (3 graines) : vert.
- Les tests détaillés existants (`rules.test.ts` : champs protégés, `expand`, filtres, hooks)
  sont gardés.

| Collection       | Liste                                                   | Lecture                           | Création                                        | Modification                             | Suppression                         |
| ---------------- | ------------------------------------------------------- | --------------------------------- | ----------------------------------------------- | ---------------------------------------- | ----------------------------------- |
| users            | ✓ patient voit son kiné / ✗ pas l'autre kiné            | ✓ / ✗ idem                        | ✓ admin / ✗ anonyme, kiné                       | ✓ soi-même / ✗ autre compte, rôle        | ✓ admin / ✗ patient, kiné           |
| patients         | ✓ son kiné / ✗ autre kiné                               | ✓ patient lui-même / ✗ autre kiné | ✓ kiné pour lui / ✗ pour un autre kiné, patient | ✓ son kiné / ✗ autre kiné, patient       | ✓ son kiné / ✗ autre kiné, patient  |
| patient_notes    | ✓ kiné auteur / ✗ autre kiné                            | ✓ kiné / ✗ patient                | ✓ kiné sur son patient / ✗ autre kiné           | ✓ auteur / ✗ autre kiné                  | ✓ auteur / ✗ autre kiné             |
| invitations      | ✓ kiné de la patiente / ✗ autre kiné                    | ✓ kiné / ✗ patient                | ✓ kiné / ✗ autre kiné                           | ✓ admin / ✗ kiné (null)                  | ✓ kiné / ✗ autre kiné               |
| exercises        | ✓ patient : son programme / ✗ hors programme non validé | ✓ kiné / ✗ patient                | ✓ kiné / ✗ patient                              | ✓ kiné / ✗ patient                       | ✓ admin / ✗ kiné (null)             |
| exercise_dosages | ✓ kiné / ✗ patient                                      | ✓ kiné / ✗ patient                | ✓ kiné / ✗ patient                              | ✓ kiné / ✗ patient                       | ✓ admin / ✗ kiné (null)             |
| programs         | ✓ patient / ✗ autre patient                             | ✓ kiné / ✗ autre patient          | ✓ son kiné / ✗ autre kiné                       | ✓ son kiné / ✗ patient                   | ✓ son kiné / ✗ autre kiné, patient  |
| program_items    | ✓ patient / ✗ autre patient                             | ✓ kiné / ✗ autre kiné             | ✓ kiné du programme / ✗ autre kiné, patient     | ✓ kiné / ✗ patient                       | ✓ kiné / ✗ autre kiné               |
| sessions         | ✓ son kiné / ✗ autre kiné                               | ✓ patient / ✗ autre kiné          | ✓ patient pour lui / ✗ autre patient, kiné      | ✓ admin / ✗ patient, kiné (null)         | ✓ admin / ✗ patient, kiné (null)    |
| session_items    | ✓ kiné / ✗ autre kiné                                   | ✓ patient / ✗ autre patient       | ✓ patient / ✗ autre patient                     | ✓ admin / ✗ patient, kiné (null)         | ✓ admin (cascade) / ✗ patient, kiné |
| alerts           | ✓ kiné destinataire / ✗ patient                         | ✓ kiné / ✗ autre kiné             | ✓ admin (hooks) / ✗ kiné, patient (null)        | ✓ kiné, « lu » seul / ✗ message, patient | ✓ admin / ✗ kiné (null)             |

Aucune case vide. Les règles du serveur hors collections (route d'activation, contrôle
d'inactivité réservé à l'admin) restent couvertes par `rules.test.ts`.

## 17/12/2026 — Tâche B6 : activité au quotidien (pilote)

Pourquoi : en réentraînement à l'effort (BPCO, cardio, reprise après chirurgie), la marche au
quotidien compte autant que les séances d'exercices. Le patient la note en un geste ; le kiné
voit les minutes par semaine.

- **Modèle** (migration `1796980000_daily_activities.js`, aller-retour vérifié) : collection
  `daily_activities` (patient, `day` « AAAA-MM-JJ », `kind` marche / vélo / autre, `minutes`
  1–600), une ligne par patient, jour et activité (index unique). **Décision** : le jour est un
  texte de calendrier et non un instant, pour qu'une marche du soir ne change pas de jour selon
  le fuseau. `programs.activity_goal_minutes` : objectif hebdomadaire du kiné (0 = aucun, aucun
  chiffre proposé par l'app).
- **Règles** : le patient crée, corrige (minutes seulement) et supprime SES lignes — c'est son
  carnet ; le kiné lit seulement ; un autre patient ou kiné ne voit rien. Hook
  `daily_activities.pb.js` + règles pures `lib/activity-rules.js` (testées) : ni jour à venir (un
  jour de tolérance pour le fuseau), ni plus de 30 jours en arrière, ni date impossible. Tests
  de règles dans `coverage.test.ts` (grille autorisé / refusé + hook).
- **Patient** (accueil, carte « Mon activité ») : aujourd'hui / hier, marche / vélo / autre,
  boutons « +10 min », « +30 min », « −10 min » (≥ 56 px) ; « Cette semaine : 105 min sur 150
  (objectif de ton kiné) », sans jugement ni alerte. **Hors ligne** : la saisie est gardée sur
  le téléphone (`activity-api.ts`) et renvoyée à l'ouverture de l'accueil ; chaque geste envoie
  la NOUVELLE valeur (pas un écart), donc un renvoi ne double jamais les minutes.
- **Kiné** : champ « Objectif d'activité par semaine » (section dédiée de l'éditeur de
  programme) ; fiche patient, section « Activité au quotidien » : minutes par semaine depuis le
  début du programme (graphique + résumé + tableau, jours actifs), dernières saisies.
- **Sources** : OMS 2020, lignes directrices sur l'activité physique (150 à 300 min d'activité
  modérée par semaine chez l'adulte) ; HAS, référentiel BPCO 2018. Le chiffre de l'objectif
  reste celui du kiné.
- **Vérifié** (Playwright, téléphone 390 px, Europe/Paris) : +10 min → « 65 min sur 150 » ;
  hors ligne → « gardé sur ton téléphone », 1 saisie en attente ; retour du réseau et
  rechargement → saisie envoyée (95 min) ; fiche kiné : graphique et objectif. Aucune erreur JS.
- **Comment tester** : seed, `leo` → carte « Mon activité » ; Camille → fiche de Léo.

## 17/12/2026 — Tâche A2 : export CSV pour le kiné (pilote)

Pourquoi : le kiné veut pouvoir reprendre les données dans un tableur (bilan, mémoire, réunion
d'équipe) sans recopier à la main.

- **Deux fichiers** depuis la fiche patient (section Historique), écrits sans dépendance
  (`web/src/lib/csv-export.ts`, testé) :
  - « Séances (CSV) » : date et heure, programme, douleurs avant / après / max., effort (CR10),
    durée, charge, ressenti, exercices faits / proposés, commentaire ;
  - « Assiduité par semaine (CSV) » : pour chaque programme, semaine (lundi), séances faites,
    prévues, pourcentage — même calcul que le graphique de la fiche (`weeklyCounts`).
- **Format** : séparateur `;`, virgule décimale, BOM UTF-8 et fins de ligne CRLF, pour qu'Excel
  en français l'ouvre directement avec les accents. Nom :
  `kinesuivi_<patient>_<seances|assiduite>_<AAAA-MM-JJ>.csv`.
- **Décision — dates** : toujours en heure de Paris (`Intl`, fuseau explicite), quel que soit le
  fuseau de l'ordinateur du kiné ; testé avec un fuseau de New York.
- **Décision — sécurité** : un commentaire de patient qui commence par `=`, `+`, `-`, `@`
  est préfixé d'une apostrophe, pour qu'un tableur ne l'exécute pas comme une formule
  (recommandation OWASP « CSV Injection »).
- **Décision — natif** : télécharger un fichier n'existe pas dans une WebView Capacitor sans
  plugin (`@capacitor/filesystem` + `@capacitor/share`, MIT). Je n'ajoute pas ces plugins sans
  pouvoir les essayer sur un vrai téléphone : `platform.canDownload` vaut `false` en natif et la
  fiche affiche « Export CSV : disponible depuis le navigateur ». Suite notée en A10.
- **Vérifié** (Playwright, tablette 1024 px) : les deux téléchargements arrivent, BOM présent,
  en-têtes et lignes corrects pour Léo (ex. « 08/12/2026;19:00;Genou droit — phase 2;3;3;3;5;20;100 »).
  Aucune erreur JS.
- **Comment tester** : seed, Camille → fiche de Léo → Historique → les deux boutons, ouvrir dans
  Excel ou LibreOffice.

## 17/12/2026 — Tâche B10 : pause de programme datée, décidée par le kiné (pilote)

Pourquoi : après une poussée douloureuse, une infiltration ou une chirurgie, le kiné met le
patient au repos quelques jours. Avant, l'app continuait de lui envoyer des alertes
d'inactivité et la série de régularité du patient pouvait se casser.

- **Modèle** (migration `1796990000_program_pause.js`, aller-retour vérifié) :
  `programs.pause_start`, `pause_end` (jours inclus, comme les dates du programme) et
  `pause_note` (200 caractères, mot du kiné au patient). Les règles d'accès ne changent pas :
  seul le kiné du programme modifie un programme (testé : patient et autre kiné refusés).
- **Kiné** : section « Pause du programme » dans l'éditeur (deux dates, message, bouton
  « Retirer la pause ») ; fiche patient : « Pause du 17 décembre au 23 décembre (en cours) —
  message au patient : … ».
- **Patient** : carte « Programme en pause » en haut de l'accueil, « jusqu'au mercredi 23
  décembre inclus. Reprise le jeudi 24 décembre. », le mot du kiné ; une pause à venir est
  annoncée. **Décision** : pendant la pause, le bouton « Commencer » est remplacé par « Pas de
  séance pendant la pause. Tes exercices t'attendent pour la reprise. » — le kiné a prescrit du
  repos ; s'il veut que certains exercices continuent, il met en pause des exercices précis
  (fonction déjà existante) plutôt que le programme. La page de séance reste joignable (rien
  n'est bloqué côté serveur).
- **Inactivité** (`pb_hooks/lib/alert-rules.js`, testé) : aucune alerte pendant la pause ;
  ensuite le décompte repart du lendemain de la fin (message « Aucune séance depuis la fin de
  la pause, il y a 5 jours »). Le jour est calculé dans le fuseau du serveur (TZ=Europe/Paris
  en production). Une pause incohérente (une seule date, fin avant début) est ignorée : dans le
  doute, l'app se comporte comme sans pause (et l'éditeur refuse de l'enregistrer).
- **Série de régularité** (`rewards.ts`) : les jours de pause sortent de l'objectif de la
  semaine (prorata) ; une semaine entièrement en pause est « gelée » : elle ne compte pas et ne
  casse rien, même si le patient a fait des séances (on ne récompense pas ce que le kiné a mis
  au repos). Testé, y compris au changement d'heure de mars.
- **Limite notée (A11)** : les rappels de séance du téléphone continuent de sonner pendant la
  pause (ce sont des rappels hebdomadaires répétés) ; les suspendre proprement demande des
  rappels ponctuels qui reprennent seuls, à faire et à essayer sur Android.
- **Démo** : la kiné a mis Rose (douleur en hausse) en pause du jour même à J+6.
- **Tests de règles** : le scénario d'inactivité utilise Jade (aucune séance) et vérifie d'abord
  ce point de départ ; un premier essai sur Hugo passait sans rien prouver, car d'autres tests
  du fichier lui créent des séances — corrigé avant de commiter.
- **Vérifié** (Playwright, téléphone 390 px et tablette, Europe/Paris) : carte de pause et
  absence du bouton chez Rose ; fiche kiné ; erreur « La fin de la pause doit être après son
  début » ; « Retirer la pause » puis Enregistrer → la carte disparaît chez Rose et
  « Commencer » revient. Aucune erreur JS.
- **Comment tester** : seed, `rose` → accueil ; Camille → fiche de Rose → Modifier le programme.

## 17/12/2026 — Tâche A6 : robustesse hors ligne des envois (pilote)

Pourquoi : une séance perdue fausse l'assiduité que voit le kiné et décourage le patient. En
écrivant les tests des cas limites, j'ai trouvé **deux défauts qui pouvaient perdre une séance** :

1. **Serveur momentanément indisponible** (redémarrage, proxy qui répond 502/503) : l'erreur
   était prise pour un refus définitif et la séance était retirée de la file.
2. **Session expirée** : avec un jeton périmé, le serveur voit un visiteur et refuse ; même
   effet, séance retirée. (La saisie d'activité avait les deux mêmes défauts.)

Corrections :

- `web/src/lib/send-errors.ts` (nouveau, testé) : classement commun aux deux files — réseau,
  serveur indisponible (0, 408, 429, 5xx), session (401, 403, ou jeton périmé sur le
  téléphone), refus définitif (seulement avec une session valide). Seul le refus définitif
  retire une saisie, et le patient en est informé. **Décision** : en cas de doute (erreur
  inconnue, vérification « déjà arrivée ? » impossible), on garde : un doublon est détecté par
  l'identifiant fixé sur le téléphone, une perte ne se rattrape pas.
- **Écriture avant envoi** : la séance entre dans la file AVANT de partir et n'en sort que
  réglée. App fermée ou téléphone éteint pendant l'envoi → elle repart à la réouverture de
  l'accueil ; si elle était arrivée, pas de doublon.
- **Renvois concurrents** : la file est relue à la fin d'un renvoi (une séance gardée pendant
  le renvoi n'est plus effacée) ; pour l'activité, une saisie remplacée pendant le renvoi n'est
  plus envoyée avec son ancienne valeur.
- Messages au patient selon la raison (« Le serveur ne répond pas… », « Ta connexion a
  expiré… reconnecte-toi ») ; accueil : « dès que la connexion reviendra (réseau ou serveur) ».
  La déconnexion ne vide pas la file (rangée par identifiant d'utilisateur).
- **Tests** : `session-send.test.ts`, 23 cas (serveur et stockage simulés) : deux séances hors
  ligne dans l'ordre, réseau qui retombe au milieu, double appui, deux renvois simultanés,
  réponse perdue, app fermée pendant l'envoi, 502/503, 401, jeton périmé, refus définitif,
  stockage abîmé, activité (503, refus, session, correction pendant le renvoi). **Contrôle** :
  rejoués sur l'ancien code, 14 échouent (dont le cas de course, rendu discriminant avec une
  « porte » qui retient l'envoi).
- **Vérifié en vrai** (Playwright, téléphone, PocketBase de démo) : séance envoyée alors que
  l'API batch répond 503 → « Séance gardée sur ton téléphone » avec le message serveur ;
  accueil : 1 séance en attente ; serveur revenu, rechargement → « bien été envoyée », file vide.
- **Non vérifié** : le comportement réel d'Android quand l'app est tuée pendant une requête
  (couvert par le test simulé seulement).

## 17/12/2026 — Tâche A4 : audit d'accessibilité (pilote)

Rapport complet, écran par écran : [AUDIT_ACCESSIBILITE.md](AUDIT_ACCESSIBILITE.md).

- **Méthode** : axe-core 4.14 (licence MPL-2.0) **utilisé hors du projet** (installé à part,
  comme Playwright pour les vignettes : pas de dépendance ajoutée) sur 21 écrans ; mesure des
  cibles tactiles patient ; débordement à 320 px ; parcours au clavier ; « réduire les
  animations ». Outil rejouable : `web/scripts/a11y-audit.mjs` (code de sortie 1 s'il reste un
  défaut).
- **7 défauts corrigés** : bandeau « Prototype » hors zone (devenu `<aside>`) ; `<main>`
  manquant sur la connexion et la page d'erreur (et erreurs des espaces kiné / patient
  affichées dans leur mise en page pour ne jamais avoir deux `<main>`) ; boutons « + 10 min »
  dont le nom vocal ne contenait pas le texte visible (WCAG 2.5.3) ; champs à 44 px et boutons
  compacts à 40 px côté patient (passés à 48) ; échelle de douleur qui débordait à 320 px
  (WCAG 1.4.10) ; **groupes « radio » sans clavier** (échelles de douleur et d'effort,
  ressenti, jour et activité) : un seul arrêt de tabulation et flèches / Début / Fin
  (`radio-group.ts`, modèle ARIA APG « Radio Group », testé).
- **Décision** : les boutons compacts restent à 40 px côté kiné (tablette, souris, WCAG 2.5.8
  demande 24 px) ; 48 px partout côté patient.
- **Résultat** : 0 règle axe en défaut sur les 21 écrans, 0 cible patient sous 48 px, aucun
  débordement à 320 px.
- **Non vérifié** : vrais lecteurs d'écran (TalkBack, VoiceOver, NVDA) — à faire par Nathan ;
  texte agrandi et mode sombre (B1) ; lecture facile (B8).

## 17/12/2026 — Tâche B1a : texte agrandi (pilote)

Pourquoi : beaucoup de patients âgés règlent leur téléphone en « grand texte ». L'app utilise
des `rem` (elle suit déjà la taille de police du navigateur), mais personne n'avait regardé ce
que ça donnait. **Décision** : B1 est découpé en B1a (texte agrandi, le plus utile) et B1b
(mode sombre, plus long : ~50 couleurs écrites en dur, graphiques, lecteur 3D).

- **Mesure** (Playwright, 390 px, police racine à 150 % puis 200 %) : à 200 %, débordements
  sur l'accueil (menu, boutons « + 10 min », badges), l'historique (en-tête du calendrier),
  les rappels (menu) et la séance (commandes du lecteur 3D, 173 px de trop) ; « Commencer »
  coupé au milieu du mot.
- **Corrections** : menu patient, commandes du lecteur et en-tête du calendrier passent à la
  ligne (`flex-wrap`) ; boutons d'activité en grille qui s'empile ; badges : le texte peut
  se couper (`min-width: 0`) ; boutons : largeur bornée, marge intérieure réduite sur écran
  étroit (`min(1.1rem, 4vw)`), coupure de mot seulement en dernier recours ; « Commencer » :
  `min(1.3rem, 9vw)` (même taille qu'avant en temps normal, mot entier à 200 %).
- **Vérifié** : 0 débordement sur 7 écrans patient à 150 % et 200 % ; audit A4 rejoué
  (21 écrans, 0 défaut) ; captures relues.
- **Non vérifié** : en app Android, la WebView suit-elle le réglage « taille de police » du
  téléphone ? À essayer par Nathan (Paramètres → Affichage → Taille de police, puis ouvrir
  l'app). Si non, un plugin Capacitor existe pour ça : à décider (dépendance).

## 17/12/2026 — Tâche A3 : vue de départ de l'animation, choisie par le kiné (pilote)

- **Modèle** (migration `1797000000_exercise_default_view.js`, aller-retour vérifié) :
  `exercises.default_view` = face, profil ou trois-quarts ; vide = trois-quarts (comme avant).
  Règles inchangées (kiné : écriture ; patient : lecture) ; testé (patient refusé, valeur
  inconnue refusée).
- **Kiné** : liste « Vue de départ de l'animation » dans la fiche exercice (avec l'aperçu qui
  suit le choix) ; ligne « Vue de départ » dans les caractéristiques. **Patient** : le lecteur
  s'ouvre sur cette vue ; il peut toujours en changer.
- **Démo** : élévation de jambe tendue, flexion-extension de genou et assis-debout en profil,
  abduction couchée en face (choix d'affichage, pas de contenu clinique).
- **Deux défauts du lecteur trouvés en vérifiant à l'écran, corrigés** :
  1. Exercice prescrit côté droit (mannequin en miroir) : la caméra restait du côté gauche,
     donc en profil la jambe qui travaille était derrière l'autre. Désormais la vue est
     elle aussi en miroir (`cameraPosition(..., mirrored)`).
  2. Exercices au sol : les vues étaient pensées pour un mannequin debout ; pour un exercice
     allongé, « Profil » regardait par le sommet du crâne, et à quatre pattes par derrière.
     `bodyYaw` (testé) mesure l'orientation du tronc à la pose de départ : tronc horizontal →
     « Profil » sur le côté du corps, « Face » côté pieds (allongé) ou côté tête (quatre
     pattes). Debout et assis : rien ne change.
- **Effet de bord connu** : les vignettes déjà générées des exercices au sol ont été prises
  avec l'ancien trois-quarts ; elles restent justes mais ne correspondent plus exactement à
  l'angle d'ouverture. À régénérer à l'occasion (`web/scripts/make-thumbnails.mjs --all`).
- **Vérifié** (Playwright, rendu logiciel) : Léo, élévation jambe tendue côté droit → s'ouvre
  en « Profil », jambe droite au premier plan ; captures face / profil / miroir d'un exercice
  allongé et d'un exercice à quatre pattes ; fiche kiné « Vue de départ : Face ». Aucune
  erreur JS.

## 17/12/2026 — Tâche B8 : mode « lecture facile » côté patient (pilote)

Pourquoi : après l'accessibilité technique (A4, B1a), le prochain obstacle est la
**compréhension** : patients qui lisent mal le français, âgés, fatigués, malvoyants.
Inspiration : règles européennes FALC (Inclusion Europe, « L'information pour tous », 2009 :
une idée par phrase, images à côté du texte), NHS digital service manual (contenu pour faible
littératie), DSFR.

- **Interrupteur « Aa Lecture facile — activée / désactivée »** dans l'en-tête patient
  (`aria-pressed`, état écrit en toutes lettres, pas seulement la couleur). Réglage gardé sur le
  téléphone, par patient (`display-prefs.svelte.ts`), comme « masquer mes récompenses ».
- **Effet** : tout le texte de l'espace patient 25 % plus grand (classe `easy-read` sur
  `<html>`, les tailles sont en rem), interligne plus aéré ; en séance, les consignes
  deviennent quatre rubriques avec pictogramme : « Mets-toi en place », « Fais le mouvement »
  (étapes numérotées), « Respire », « Attention » ; dosage en mots simples (« Fais 3 fois :
  10 mouvements. Repose-toi 45 secondes entre deux fois. Côté droit. ») ; muscles et erreurs
  fréquentes rangés dans « Plus d'infos » (rien n'est retiré).
- **Décision (contenu clinique)** : on ne RÉÉCRIT pas les consignes. Une version simplifiée
  rédigée serait du contenu clinique à faire valider pour 156 fiches ; à la place, le texte
  sourcé de la fiche est **réorganisé** (une phrase par ligne, longue position de départ coupée
  aux virgules hors parenthèses, point-virgule d'énumération = nouvelle ligne). Un test vérifie
  que le texte affiché est exactement celui de la fiche. Il n'y a donc rien de nouveau « à
  valider » ; si Nathan veut de vraies consignes FALC rédigées, ce sera un champ de la fiche
  écrit par le kiné (idée notée au backlog, B8b).
- **Bouton « Écouter les consignes »** (le « relire » du critère) : synthèse vocale du
  navigateur, gratuite et hors ligne, en français, un peu ralentie (0,9) ; coupée en changeant
  d'exercice. Branchée dans `platform.ts` (`canSpeak`, `speak`, `stopSpeaking`) : **absente en
  app native** (la webview Android n'a pas de synthèse vocale fiable ; un plugin serait une
  dépendance → B3).
- **Pictogrammes** : SVG faits main (`EasyIcon.svelte`), traits épais d'une seule couleur,
  décoratifs (`aria-hidden`), toujours à côté du titre écrit.
- **Tests** : `easy-read.test.ts` (12 cas : découpage, abréviations « env. 20 cm », nombres,
  minuscule après un point, énumérations, position en liste, ordre des rubriques, texte non
  modifié, dosage en mots, texte à écouter) ; `platform.test.ts` (+3 : lecture en français,
  absente en natif, voix qui plante).
- **Vérifié** (Playwright, Chromium, PocketBase de démo) : 390 px et 320 px, accueil et séance
  de Léo en lecture facile : 0 débordement ; avec en plus le texte du téléphone à 150 % : 0 à
  390 px, 1 élément à 320 px (cas extrême, 300 % de la taille normale) ; réglage retrouvé après
  rechargement ; axe-core sur accueil et séance en lecture facile : 0 défaut, aucune cible sous
  48 px ; audit A4 complet rejoué : 21 écrans, 0 défaut. Aucune erreur JS.
- **Non vérifié** : la voix réelle (pas de haut-parleur ici : seul l'appel est testé) ; le
  rendu sur un vrai téléphone (Nathan).
- **Comment tester** : seed, se connecter `leo` → bouton « Aa Lecture facile » en haut →
  Commencer → les consignes en étapes avec pictogrammes, « Écouter les consignes ».

## 17/12/2026 — Tâche A8 : mesures de suivi saisies par le kiné (pilote)

Pourquoi : les tests fonctionnels répétés sont le langage commun du bilan en rééducation et
en réentraînement à l'effort. Le kiné les notait sur papier ; il voit maintenant leur
évolution dans la fiche patient, et le patient voit ses progrès chiffrés.

- **Trois tests** (`web/src/lib/assessments.ts`, protocole résumé et source pour chacun,
  contenu « à valider » par Nathan) : lever de chaise en 30 s (Jones 1999, déjà dans
  `refs.js`), Timed Up and Go (Podsiadlo & Richardson 1991), test de marche de 6 min
  (recommandations ATS 2002). **Les deux nouvelles références (PMID 1991946 et 12091180) n'ont
  pas pu être vérifiées en ligne depuis ce poste (PubMed bloqué par le réseau)** : à contrôler
  par Nathan.
- **Modèle** (migration `1797010000_assessments.js`, aller-retour vérifié) : collection
  `assessments` — patient, kiné auteur, test, jour (« AAAA-MM-JJ »), valeur, FC de fin
  (facultative, saisie à la main), effort de fin Borg CR10 (facultatif), conditions (aide
  technique, arrêts…).
- **Décision (laissée « à trancher » dans le backlog)** : le **patient lit ses mesures** (en
  lecture seule) — voir sa progression motive ; le kiné seul crée, corrige, supprime (en son
  nom, pas au nom d'un autre kiné, sans changer de patient). Testé dans la grille de
  couverture (`coverage.test.ts`, 4 cas : liste/lecture, création, modification, suppression)
  et pour le visiteur non connecté.
- **Règle 3** : aucune interprétation. Pas de « normal / anormal », pas de norme par âge, pas de
  couleur de jugement ; le résumé lu par les lecteurs d'écran donne première et dernière
  valeur et l'écart chiffré, sans mot comme « mieux » (testé) ; le patient lit « Ton kiné
  t'expliquera tes résultats ».
- **Kiné** (`AssessmentsPanel.svelte`, fiche patient) : formulaire (test, date ≤ aujourd'hui,
  résultat avec unité, FC, effort, conditions, protocole repliable), erreurs reliées au champ
  et focus dessus ; une courbe par test avec résumé + tableau (règle du projet) ; modifier,
  supprimer. **Axe du temps proportionnel** (deux tests à 3 jours d'écart ne sont pas espacés
  comme à 3 semaines), sans adaptateur de dates (axe linéaire en numéros de jour UTC, testé
  au changement d'heure).
- **Patient** (Historique) : « Mes tests avec mon kiné », une phrase simple par test (« La
  distance que tu marches en 6 minutes »), valeurs datées.
- **Démo** (seed) : Léo (lever de chaise ×3, TUG ×2), Rose (marche 6 min ×2 avec FC et
  effort), Hugo (lever de chaise ×1).
- **Vérifié** (Playwright, PocketBase de démo) : saisie, erreur « nombre entier » avec focus
  sur le champ, ajout, modification, suppression ; vue patient de Léo ; aucune erreur JS ;
  audit A4 rejoué : 21 écrans, 0 défaut.
- **Comment tester** : seed ; Camille → Léo → « Mesures de suivi » ; puis `leo` → Historique.

## 17/12/2026 — Tâche A11 : rappels muets pendant une pause datée (pilote)

Pourquoi : pendant une pause décidée par le kiné (B10, après une poussée douloureuse ou une
chirurgie), le téléphone continuait de sonner « C'est l'heure de ta séance ». Le rappel
contredisait la consigne du kiné et pouvait pousser le patient à reprendre trop tôt.

- **Difficulté** : une notification hebdomadaire répétée (`schedule.on`) ne sait pas sauter
  des dates, et le plugin n'offre pas de « répéter à partir du … » fiable sur Android.
- **Décision** : pendant une pause en cours ou à venir (dans les 8 semaines), les rappels
  hebdomadaires sont remplacés par des **rappels datés** (`schedule.at`), un par jour choisi
  par le patient, **sans les jours de pause**, jusqu'à 8 semaines après la fin de la pause,
  **au plus 60** (iOS garde au plus 64 notifications en attente). Identifiants fixes 7100 à
  7159, annulés à chaque reprogrammation comme les autres. Le patient n'a rien à faire : les
  rappels reprennent le lendemain de la pause même s'il ne rouvre pas l'app ; à chaque
  ouverture le plan est recalculé et redevient hebdomadaire une fois la pause finie.
- **Comment le téléphone connaît la pause** : l'accueil transmet la pause du programme
  (`reminderSync.setPause`), retenue sur le téléphone (`reminders-pause`) pour la
  reprogrammation au démarrage ; reprogrammation seulement si elle a changé ; effacée à la
  déconnexion. Écran « Rappels » : « Ton kiné a mis ton programme en pause du … au … : tes
  rappels se taisent pendant ces jours et reprennent le … ».
- **Tests** : `reminders.test.ts` (+8 : sans pause / pause finie / lointaine, rappels
  désactivés, silence pendant et reprise le lendemain, rappel déjà passé aujourd'hui, jours
  choisis, plafond 60, changement d'heure du 28/03/2027, message) ; `reminder-sync.test.ts`
  (+5 avec un faux plugin : bascule hebdomadaire → daté, même pause = rien de reprogrammé,
  pause retirée = retour à l'hebdomadaire, pause retenue au redémarrage, rappels désactivés).
- **Non vérifié** : sur un vrai téléphone (les rappels n'existent qu'en app native). À tester
  par Nathan : régler des rappels, poser une pause de 2 jours qui commence demain sur son
  patient de test, rouvrir l'accueil, puis vérifier dans Paramètres › Applications ›
  KinéSuivi › Notifications (ou attendre) qu'aucun rappel ne sonne ces jours-là.

## 17/12/2026 — Tâche A12 : mesures de suivi dans le rapport et l'export CSV (pilote)

Pourquoi : le kiné joint ses tests au courrier au médecin ou au dossier, sans les recopier.

- **Rapport imprimable** : section « Mesures de suivi » (toutes les mesures du patient, pas
  seulement depuis le début du programme : on veut voir l'évolution depuis le bilan initial),
  un tableau par test précédé du résumé neutre (première, dernière valeur, écart chiffré).
- **Export CSV** : bouton « Exporter les mesures (CSV) » dans la fiche patient, même format
  que A2 (`;`, virgule décimale, BOM, protection contre les formules) ; FC et effort non
  mesurés laissés vides (un 0 serait lu comme une valeur). En natif : bouton masqué, comme
  les autres exports (voir A10).
- **Tests** : `csv-export.test.ts` (+1 : ordre, unités, vides, injection de formule) ;
  essai réel (Playwright) : fichier `kinesuivi_rose-imaginaire_mesures_<date>.csv` téléchargé
  et relu, rapport de Léo avec ses deux tests ; aucune erreur JS.

## 18/12/2026 — Tâche B1b : mode sombre (pilote)

Pourquoi : beaucoup de patients font leurs exercices le soir, téléphone réglé en sombre ; un
écran blanc éblouit, surtout les personnes âgées ou atteintes de cataracte et de DMLA, qui
règlent souvent leur téléphone en sombre (photophobie). Le kiné, lui, travaille parfois dans
une salle peu éclairée.

- **Réglage « Couleurs de l'écran »** (`theme.svelte.ts`, `ThemeSelect.svelte`) :
  automatique (comme le téléphone, par défaut), clair, sombre ; gardé sur l'appareil (pas sur
  le compte : c'est un confort de l'écran, valable avant la connexion). Patient : en bas de
  l'accueil, liste déroulante native (sélecteur du téléphone, grand et lu par les lecteurs
  d'écran) ; kiné : dans la barre du haut. « Automatique » suit en direct le téléphone qui
  passe en sombre le soir.
- **Une seule source de couleurs** : toutes les couleurs d'interface passent par les
  variables de `app.css` (52 couleurs écrites en dur dans 18 composants remplacées) ; le mode
  sombre redéfinit ces variables dans `:root[data-theme='dark']`, **seulement à l'écran**
  (`@media screen`) : l'impression reste claire. Gris foncé (#121518 / #1c2024), pas noir pur
  (moins d'effet de halo autour des lettres, recommandation Material Design).
- **Contrastes calculés** par un test (`theme-contrast.test.ts`, 67 cas) qui lit `app.css` :
  24 couples texte/fond ≥ 4,5:1 et 4 repères ≥ 3:1 dans chaque palette, palette sombre
  complète (aucune variable oubliée), couleurs des graphiques ≥ 3:1 sur leur fond.
  **Correction au passage (mode clair aussi)** : le contour des champs (#9aa3ab, 2,5:1 sur
  blanc) ne respectait pas WCAG 1.4.11 → #7b858f (3,7:1).
- **Graphiques** : couleurs éclaircies en sombre (`recolorChart`, testé : les données ne sont
  jamais touchées), axes et quadrillage adaptés ; **à l'impression, redessinés en couleurs
  claires** (événement `beforeprint`) puis remis en sombre.
- **Lecteur 3D** : fond, brouillard et sol gris foncé (`VIEWER_STAGE`), changés sans recharger
  l'animation ; le mannequin clair ressort encore mieux. Les vignettes restent des images
  claires (sans gêne).
- **Échelle de douleur** : teintes du vert au rouge gardées, luminosités inversées en sombre
  (chiffre toujours lisible, coche sur le choix).
- **App native** : icônes de la barre d'état claires en sombre (`platform.setSystemBarsDark`,
  plugin SystemBars intégré à `@capacitor/core`, aucune dépendance ajoutée). Pas d'éclair
  blanc au démarrage dans le navigateur (fond sombre avant le démarrage de l'app). **Non
  vérifié sur un vrai Android** (le mode « automatique » dépend de la webview).
- **Vérifié** : audit `a11y-audit.mjs` rejoué en clair ET avec le nouveau drapeau `--dark` :
  21 écrans, 0 défaut dans chaque mode (axe-core calcule les contrastes réels à l'écran) ;
  captures téléphone et tablette en sombre (accueil, séance, douleur, lecteur 3D, fiche
  patient, graphiques, bibliothèque) ; impression simulée en sombre : page et graphiques
  clairs ; choix « clair » retenu après rechargement ; aucune erreur JS.
- **Comment tester** : téléphone en mode sombre → ouvrir l'app ; ou en bas de l'accueil
  patient « Couleurs de l'écran » → Sombre ; côté kiné : barre du haut.

## 18/12/2026 — Tâche A10 : export CSV dans l'app native (pilote)

Pourquoi : un kiné qui utilise l'app installée sur sa tablette ne pouvait pas exporter les
séances ni les mesures (la webview n'enregistre pas les téléchargements) ; il devait passer par
le navigateur.

- **Dépendances ajoutées** (délégation de Nathan du 17/12) : `@capacitor/filesystem` 9.0.0 et
  `@capacitor/share` 9.0.2, **licence MIT**, plugins officiels Capacitor ; raison : écrire le
  fichier puis ouvrir la feuille de partage du téléphone. Chargés à la demande, seulement dans
  l'app native (morceau de code séparé, rien de plus dans la PWA). `npx cap update` a ajouté
  les deux plugins aux projets Android (Gradle) et iOS (Swift Package Manager).
- **Fonctionnement** : `platform.download()` (même appel qu'avant pour les trois exports) →
  navigateur : téléchargement inchangé ; natif : fichier écrit dans le cache de l'app
  (`exports/`, effacé par le système si besoin, partagé via le FileProvider déjà déclaré),
  puis feuille de partage. Nom de fichier assaini (`safeFileName` : sans accent ni dossier).
  Fermer la feuille sans choisir n'est pas une erreur ; une vraie erreur (stockage plein)
  s'affiche « Le fichier n'a pas pu être créé ».
- La note « Export CSV : disponible depuis le navigateur… » de la fiche patient est retirée.
- **Tests** : `platform.test.ts` (+5 : navigateur, natif, natif sans plugin, annulation /
  vraie erreur, nom de fichier). Build natif essayé ici (`vite build --mode native` avec une
  adresse HTTPS factice) : il passe, le code des plugins est dans un morceau à part.
- **Non vérifié** : sur un vrai téléphone (pas d'Android ici). À tester par Nathan : voir la
  liste de `docs/APPS_NATIVES.md` (section 3). Il faut relancer `npm run android` (la
  synchronisation installe les deux plugins).

## 18/12/2026 — Vignettes des exercices au sol régénérées (pilote)

Pourquoi : depuis A3 (17/12), le lecteur ouvre les exercices au sol (allongé, à quatre pattes,
gainage) avec des vues relatives au corps ; leurs vignettes avaient été prises avec l'ancien
trois-quarts et ne ressemblaient plus à l'animation que le patient voit en ouvrant
l'exercice.

- `web/scripts/make-thumbnails.mjs` : nouvelle option `--floor` (seulement les exercices dont
  le tronc est horizontal à la pose de départ, même calcul `bodyYaw` que le lecteur) ; le
  bouton attendu s'appelle désormais « Pause » (nom aligné sur le texte visible en A9, le
  script ne trouvait plus « Mettre en pause ») ; capture toujours en thème clair (B1b).
- **44 vignettes** refaites (sur 148), dans le vrai lecteur 3D ; les 104 autres (debout,
  assis) n'ont pas bougé. Contrôle visuel avant/après de 4 exercices (pont fessier,
  quadrupédie, gainage latéral, flexion du bras couché sur le côté) : le corps est vu de
  côté, comme à l'ouverture du lecteur.
- **Comment voir** : `npm run seed` (renvoie les vignettes), bibliothèque du kiné, filtre
  « Tronc » ou « Hanche ».

## 18/12/2026 — Tâche B3 : guide vocal de la séance (pilote)

Pourquoi : pendant un exercice au sol ou debout loin du téléphone, le patient ne voit pas
l'écran ; il se relève pour lire le dosage, compte mal ses séries, oublie la fin du repos. Une
voix qui annonce les moments clés lui permet de poser le téléphone. Utile aussi aux personnes
malvoyantes ou qui lisent mal le français. _Inspiration : applis de programmes à domicile
(Physitrack, Wibbi) qui lisent les consignes ; WCAG 1.3.3 (ne pas dépendre de la vue seule)._

- **Interrupteur « Guide vocal »** (`VoiceGuideToggle.svelte`) sur l'écran de douleur avant
  la séance et en haut de chaque exercice ; état écrit (activé / désactivé) ; **désactivé par
  défaut** (une voix qui parle sans prévenir surprend, en salle d'attente par exemple) ;
  mémorisé pour ce patient sur ce téléphone (`display-prefs.svelte.ts`).
- **Ce qui est dit** (`voice-guide.ts`, logique pure, 6 tests) : à l'arrivée sur un exercice,
  rang, nom, dosage prescrit en mots simples (mêmes phrases que la lecture facile) et côté ;
  « Série 1 sur 3 faite. Repose-toi 45 secondes. » ; à la fin du repos « Repos terminé. C'est
  reparti : série 2 sur 3. » (en plus de la vibration) ; chrono de maintien « Tiens la
  position 5 secondes » / « Tu peux relâcher » ; à la douleur au seuil, le message d'arrêt de
  l'écran. **Rien d'autre** : la voix ne dit que ce que l'écran affiche, aucun conseil ajouté.
  Pas de symbole mal lu par les voix (« × », « s », « rép. ») : testé.
- **Arrêt de la voix** : en coupant le guide (tout de suite), en changeant d'exercice ; une
  annonce coupe la précédente. Si le patient passe le repos, pas d'annonce de fin.
- **App native** : nouvelle dépendance `@capacitor-community/text-to-speech` 9.0.0, **licence
  MIT** (délégation de Nathan), raison : la webview Android n'a pas de synthèse vocale
  fiable ; moteur de synthèse du téléphone, gratuit et hors ligne (voix installées). Chargé à
  la demande, seulement en natif. Le bouton « Écouter » de la lecture facile (B8) marche donc
  aussi dans l'app installée. Projets Android et iOS mis à jour (`npx cap update`).
- **Vérifié** (Playwright, voix remplacée par un enregistreur) : suite exacte des annonces sur
  le premier exercice de Léo, fin de repos réelle après 45 s, rien quand le guide est coupé,
  réglage retenu ; audit A4 rejoué : 21 écrans, 0 défaut ; aucune erreur JS.
- **Non vérifié** : la vraie voix (pas de haut-parleur ici) et l'app native. À tester par
  Nathan : séance avec le guide activé dans Chrome sur le téléphone, puis dans l'app Android.

## 18/12/2026 — Tâche B7 : paliers de progression planifiés par le kiné (pilote)

Pourquoi : en réentraînement à l'effort et en renforcement, la progression se fait par
paliers (surcharge progressive, ACSM 2009). Aujourd'hui le kiné doit se souvenir, séance après
séance, de quand augmenter. Il peut maintenant préparer la progression au moment du bilan, et
l'app la lui rappelle le jour venu. _Inspiration : progressions programmées des applis de
programmes à domicile (Physitrack, Wibbi) ; ACSM 2009 (déjà cité dans la bibliothèque)._

- **Règle 3, au cœur de la conception** : l'app **rappelle**, le kiné **applique**. Aucun hook
  sur la collection, aucune bascule automatique ; un test de règles vérifie qu'un palier
  arrivé à sa date ne change pas le dosage vu par le patient. Le kiné peut aussi appliquer
  plus tôt (« Appliquer maintenant »), modifier ou supprimer un palier.
- **Modèle** (migration `1797020000_item_stages.js`, aller-retour vérifié) : collection
  `item_stages` — exercice du programme (supprimé avec lui), premier jour (« AAAA-MM-JJ »),
  dosage visé (mêmes champs et bornes que `program_items`), note, `applied_at`, `previous`
  (dosage remplacé, pour l'historique « 2 × 12 → 2 × 15 »).
- **Décision : le patient ne voit pas les paliers à venir**, seulement le dosage en cours
  (comme avant) : un plan futur affiché trop tôt pousse à en faire plus que prescrit, et le
  kiné garde la main pour ne pas appliquer si la douleur ne le permet pas.
- **Application** : une seule transaction (dosage de l'exercice + palier marqué appliqué),
  jamais l'un sans l'autre (`stages-api.ts`) ; confirmation qui montre « avant → après » et
  prévient que le patient verra le nouveau dosage à sa prochaine séance.
- **Écrans kiné** : carte « Paliers de progression » dans la fiche patient, juste après le
  programme (prêts en tête avec pastille écrite « Prêt à appliquer » et bord épais, prévus,
  historique repliable ; changements champ par champ ; « semaine N du programme »
  calculée) ; formulaire prérempli depuis le dernier palier prévu de l'exercice ; refuse un
  palier qui ne changerait rien au dosage d'avant. Tableau de bord : « Paliers prêts à
  appliquer » (rappel avec lien vers la fiche), seulement s'il y en a.
- **Tests** : `stages.test.ts` (10 : statut, rappel sans effet de bord, comparaison,
  changements, résumé, semaine du programme au changement d'heure, validation, dosage d'avant,
  écritures d'application) ; `coverage.test.ts` (+6 : liste/lecture, création, modification
  sans changer d'exercice, suppression, rien d'automatique, application en transaction et
  refus pour un autre kiné). Démo (seed) : Léo, un palier prêt, un prévu, un appliqué.
- **Vérifié** (Playwright) : rappel au tableau de bord, erreur « ne change rien » avec focus
  sur le champ, enregistrement, application → le programme affiche 3 × 12 ; audit A4 en
  clair et en sombre : 21 écrans, 0 défaut ; aucune erreur JS.
- **Comment tester** : `npm run seed` ; Camille → tableau de bord « Paliers prêts » → Léo →
  « Appliquer » ; puis `leo` → séance : 3 séries × 12.

## 18/12/2026 — Tâche B11 : fréquence cardiaque de fin de séance (pilote)

- **Pourquoi** : en réentraînement à l'effort (cardiaque, respiratoire, déconditionnement),
  le kiné suit l'intensité par l'effort perçu (B5, déjà là) **et** la fréquence cardiaque.
  Idée nouvelle, inspirée de la prise de position EAPC : Hansen D. et al., « Exercise
  intensity assessment and prescription in cardiovascular rehabilitation and beyond: why and
  how », Eur J Prev Cardiol 2022;29(1):230-245, doi:10.1093/eurjpc/zwab007 (référence
  vérifiée en ligne : titre, revue, pages et DOI ; contenu « à valider » par Nathan).
- **Règle 3** : l'app **ne calcule aucune zone** (ni « 220 − âge », ni Karvonen) et
  n'interprète pas la valeur. Le kiné coche « Demander la fréquence cardiaque », fixe s'il le
  veut une fourchette visée (affichée telle quelle au patient : « Ton kiné vise entre 100 et
  120 battements par minute ») et un seuil d'alerte (0 = aucun).
- **Modèle** (migration `1797030000_heart_rate.js`, aller-retour vérifié) :
  `sessions.heart_rate` (0 = non renseigné, 30 à 250 sinon), `programs.ask_heart_rate`,
  `hr_target_min`, `hr_target_max`, `hr_alert` ; type d'alerte `fc_elevee`.
- **Patient** : champ facultatif en fin de séance (« Ton pouls à la fin de la séance »),
  seulement si le kiné l'a demandé ; une valeur hors 30-250 bloque l'envoi avec un message
  clair (faute de frappe), le vide est accepté. Fonctionne hors ligne (file d'envoi).
- **Alerte** (règle pure `heartRateAtAlert` dans `alert-rules.js`) : FC ≥ seuil du kiné →
  alerte « Fréquence cardiaque élevée » avec la valeur, l'effort ressenti et le seuil.
  **Décision : aucun message automatique au patient** sur sa FC (ce serait interpréter) ;
  c'est le kiné qui rappelle les consignes de sécurité qu'il a données.
- **Kiné** : graphique « FC de fin de séance » (résumé et tableau ; fourchette visée
  et seuil en lignes pointillées nommées dans la légende, pas seulement par la couleur), colonne « FC de fin (/min) » dans l'export CSV.
- **Tests** : `heart-rate.test.ts`, `alert-rules.test.ts`, `session-flow.test.ts`,
  `program-draft.test.ts`, `charts.test.ts`, `csv-export.test.ts` ; tests de règles (+4) :
  alerte au seuil seulement (rien sans seuil, rien en dessous, pas de pause, invisible au
  patient), FC lue par le kiné et non modifiable après coup, FC impossible refusée, réglages
  réservés au kiné du patient.
- **Vérifié** (Playwright) : erreur de fourchette dans l'éditeur, enregistrement, erreur
  « Écris un nombre entre 30 et 250 » côté patient pour « 29 », aucune erreur JS.
- **Comment tester** : `npm run seed` ; Camille → Rose → programme : section « Fréquence
  cardiaque en fin de séance » ; `rose` → séance → écran de fin : champ pouls ; une valeur
  ≥ 130 crée l'alerte « Fréquence cardiaque élevée ».

## 18/12/2026 — Tâche B4 : cahier de relecture des exercices (pilote)

- **Pourquoi** : tout le contenu clinique (156 fiches, 148 animations) reste « à valider » ;
  la relecture de Nathan (N1) est le goulot. Ouvrir chaque fiche dans l'app, une par une, est
  long. Le cahier met sur une même page, par région, ce qu'il faut relire.
- **Ce que c'est** : `docs/relecture/index.html` (sommaire) + une page par région principale
  (première zone du corps de la fiche). Pour chaque fiche : 4 images capturées dans le vrai
  lecteur 3D (face et profil, au départ et au moment clé = image la plus éloignée de la pose
  de départ, même calcul que les vignettes), puis tout le texte (position de départ, déroulé,
  respiration, erreurs, précautions, muscles, repère de dosage, sources) ; « aucune source :
  à compléter » si une fiche n'en a pas ; « Pas d'animation » pour les 8 fiches sans clip.
- **Relecture** : cases « Animation correcte » et « Texte correct » + remarque, gardées dans
  le navigateur (localStorage, rien n'est envoyé) ; bouton « Copier mes remarques de cette
  page » → lignes « slug — à revoir : animation — remarque » à coller dans un message.
  Impression possible (navigation et boutons masqués).
- **Décision : le cahier généré est commité** (~600 images JPEG, ~6 Mo) pour que Nathan
  l'ouvre d'un double-clic après `git pull`, sans installer Playwright. À régénérer quand un
  clip ou une fiche change : `node scripts/make-review-sheet.mjs` (PocketBase + build + seed
  lancés) ou `--text-only` pour ne refaire que les pages.
- **Code** : logique pure `web/src/lib/review-sheet.ts` (regroupement, HTML échappé, pages),
  6 tests ; capture `web/scripts/make-review-sheet.mjs`. Accessibilité : `lang="fr"`, textes
  alternatifs (« Pont fessier, Profil — moment clé »), étiquettes, cibles ≥ 44 px, contrastes
  du thème clair de l'app.
- **Limite connue** : l'image « départ » est prise quelques centièmes de seconde après le
  début du clip (l'animation démarre seule) ; sur les clips rapides, le mouvement est à peine
  entamé.
- **Comment tester** : `git pull`, puis ouvrir `docs\relecture\index.html` dans le
  navigateur ; choisir une région, cocher, écrire une remarque, « Copier mes remarques ».

## 18/12/2026 — Tâche A5 : performance sur téléphone modeste (pilote)

- **Pourquoi** : beaucoup de patients (âgés notamment) ont des téléphones d'entrée de gamme
  et un réseau moyen ; une séance qui met longtemps à s'ouvrir décourage dès le départ.
- **Mesure** (script Playwright hors dépôt, première visite sans service worker, Chromium
  mobile 390 px, processeur ralenti ×4, réseau « 3G rapide » : 563 ms d'aller-retour,
  1,44 Mbit/s ; médiane de 3 essais, mêmes chiffres à 0,1 s près) :

  | Étape                                    | Avant          | Après         |
  | ---------------------------------------- | -------------- | ------------- |
  | Page de connexion affichée               | 4,7 s (193 Ko) | 4,7 s (84 Ko) |
  | Accueil patient après connexion          | 5,4 s (77 Ko)  | 3,4 s (37 Ko) |
  | Écran « douleur avant » de la séance     | 3,9 s (72 Ko)  | 1,9 s (28 Ko) |
  | Lecteur 3D prêt après « Commencer » (\*) | 6,8 s (697 Ko) | 2,6 s (30 Ko) |

  (\*) mesuré avec 3 s passées sur l'écran de douleur (le patient lit et répond) ; sans cette
  pause : 4,1 s. La valeur « avant » de l'accueil vient d'une première mesure à 5,4 s, puis
  4,9 s une fois la compression seule ajoutée.

- **1. Compression et cache** (`pb/pb_hooks/http.pb.js`, règles pures
  `lib/http-rules.js`, 4 tests) : PocketBase n'envoyait rien compressé (le moteur 3D : 667 Ko
  au lieu de ~170). Gzip pour l'app et l'API, dans tous les environnements (le mode « direct »
  du VPS n'a pas de nginx pour le faire) ; jamais pour `/api/files/` (animations et vignettes
  déjà compactes, lecture par morceaux conservée : vérifié, réponse 206), ni le temps réel, ni
  les images. Cache d'un an pour `/_app/immutable/` (noms à empreinte), `no-cache` pour la
  page et le service worker (une mise à jour arrive tout de suite). Derrière nginx/Caddy :
  une réponse déjà compressée n'est pas recompressée.
- **2. Un seul aller-retour pour les données patient** (`patient-data.ts`) : avant,
  fiche patient → programme → exercices → séances, cinq attentes à la suite. Maintenant tout
  part ensemble, filtré par le compte connecté (`patient.user = …`) ; le programme arrive avec
  la fiche (`expand`). Les règles d'accès ne changent pas ; 3 tests de règles vérifient que
  ce filtre ne montre rien d'un autre patient (ni à un kiné, le patient d'un autre kiné) ;
  6 tests Vitest (requêtes parallèles, cas sans programme, exercices d'un seul programme).
  Accueil, séance et historique en profitent.
- **3. Moteur 3D préchargé** pendant l'écran « douleur avant » (seulement si une animation
  est prévue) : rien n'est affiché ni décidé, le fichier est juste prêt plus tôt.
- **Ce qui reste** : la page de connexion à la toute première visite (4,7 s) est limitée par
  la chaîne de petits fichiers de SvelteKit (≈ 7 allers-retours) ; ensuite le service
  worker (PWA) ou l'app native les ont sur le téléphone. Noté au backlog (A5b).
- **Comment tester** : relancer PocketBase (nouveau hook) ; dans Chrome, outils de
  développement → Réseau → « 3G rapide » et Performances → processeur ×4 ; se connecter avec
  `leo`, ouvrir l'accueil puis la séance : colonne « Taille » plus petite, en-tête
  `Content-Encoding: gzip` sur les fichiers JS.

## 18/12/2026 — Tâche B12 : essoufflement et saturation de fin de séance (pilote)

- **Pourquoi** : en réadaptation respiratoire (BPCO, suites de covid, insuffisance
  cardiaque essoufflée), le kiné suit l'essoufflement et la saturation à l'effort autant que
  l'effort perçu (B5) et la FC (B11). Idée nouvelle, inspirée de : HAS, référentiel
  « Prescription d'activité physique et sportive — BPCO » (2018, déjà cité dans `effort.ts`) ;
  Spruit MA et al., ATS/ERS statement on pulmonary rehabilitation, Am J Respir Crit Care Med
  2013;188(8):e13-e64, doi:10.1164/rccm.201309-1634ST (référence vérifiée en ligne : titre,
  revue, pages, DOI) ; échelle CR10 de Borg (1982, déjà citée).
- **Règle 3** : rien n'est jugé ni interprété. Le kiné coche « Demander l'essoufflement »
  et/ou « Demander la saturation », et fixe s'il le veut un seuil : alerte si l'essoufflement
  **atteint ou dépasse** son seuil (1-10), si la saturation est **égale ou inférieure** à son
  seuil (70-99 %). 0 = pas d'alerte (par défaut : l'app n'invente aucun seuil).
- **Décision : aucun message automatique au patient** sur sa saturation, même basse :
  ce serait interpréter une mesure ; les consignes de sécurité sont celles du kiné. Alerte
  d'information au kiné, jamais de pause automatique.
- **Modèle** (migration `1797040000_breathing.js`, aller-retour vérifié) :
  `sessions.dyspnea` (select « 0 »…« 10 », vide = non renseigné, comme `effort_rpe`),
  `sessions.spo2` (0 = non donnée, ≤ 100), `programs.ask_dyspnea`, `dyspnea_alert`,
  `ask_spo2`, `spo2_alert` ; types d'alerte `essoufflement_eleve`, `saturation_basse`.
- **Patient** : échelle d'essoufflement en gros boutons (même composant que l'effort, rendu
  générique : `EffortScale` reçoit ses niveaux ; barre dont la hauteur grandit, pas de
  couleur) avec « 0 : pas essoufflé du tout. 10 : le plus essoufflé que tu puisses
  imaginer. » ; champ saturation (70 à 100, « 94 % » accepté ; erreur claire sinon, vide
  accepté). Libellés de l'échelle : **traduction de travail à faire valider par Nathan**
  (Pas du tout, Très léger, Léger, Modéré, Un peu fort, Fort, Très fort, Maximal).
- **Kiné** : section dans l'éditeur de programme ; graphiques « Essoufflement » et
  « Saturation » (séances sans la mesure : trou relié, aucune valeur devinée), tableau commun
  avec « (≥ seuil) » / « (≤ seuil) » écrits ; 2 colonnes de plus dans l'export CSV.
  Démo (seed) : Rose, seuils 6/10 et 90 %, valeurs sous les seuils.
- **Tests** : `breathing.test.ts` (5), `alert-rules.test.ts` (+3), `session-flow.test.ts`
  (+3), `program-draft.test.ts` (+1), `charts.test.ts` (+2), `csv-export.test.ts` ; tests de
  règles (+4) : alertes aux seuils seulement, sans pause et invisibles au patient, valeurs
  impossibles refusées, réglages réservés au kiné du patient.
- **Vérifié** (Playwright) : erreur de seuil « Entre 70 et 99 », enregistrement, côté Léo :
  essoufflement 7/10, erreur pour « 69 », envoi avec 89 % → deux alertes au kiné avec les
  bons messages, deux graphiques ; axe sur l'écran de fin : 0 défaut en clair et en sombre ;
  aucune erreur JS.
- **Comment tester** : `npm run seed` ; Camille → Léo → programme : section
  « Essoufflement et saturation » ; `leo` → séance → écran de fin.

## 18/12/2026 — Tâche A13 : mesures de fin dans les listes de séances (pilote)

- **Pourquoi** : après B11 et B12, FC, essoufflement et saturation n'étaient visibles que
  dans les graphiques. En séance, le kiné relit la liste des séances : il doit les voir à côté
  de la douleur et de l'effort ; le rapport imprimé pour le médecin aussi.
- **Fait** : `formatEndMeasures` (`breathing.ts`, testé) → colonne « Mesures de fin » dans la
  fiche patient et le rapport imprimable, **seulement si** au moins une séance en a (pas de
  colonne vide pour un patient de rééducation classique) ; dans l'historique du patient, une
  ligne « Pouls 124/min · essoufflement 5/10 · saturation 92 % » (mot « pouls », plus simple
  que « FC »), sans jugement.
- **Vérifié** (Playwright) : Rose (mesures) → colonne présente et remplie, fiche et rapport ;
  Léo (aucune mesure) → pas de colonne ; historique de Rose ; aucune erreur JS.

## 18/12/2026 — Tâche B2 : ombre de contact sous le mannequin (pilote)

- **Pourquoi** : l'ombre de la lumière principale part en biais ; sans tache sous les appuis,
  le mannequin semble flotter, et le patient voit mal **ce qui touche le sol** (pieds,
  bassin au pont, genoux et mains à quatre pattes). C'est une aide à la compréhension, pas
  une décoration.
- **Fait** : `viewer/contact-shadow.ts` (logique pure, 4 tests) : à partir des os proches du
  sol (moins de 30 cm, pondérés par leur hauteur), une ellipse orientée (grand axe = axe des
  appuis) ; le moteur la recalcule à chaque image animée et l'affiche par un dégradé dessiné
  dans un canvas (aucun fichier). Posée à 1,4 cm (au-dessus du tapis) ; opacité 0,32 en
  clair, 0,5 en sombre (`style.ts`).
- **Décision : fond et sol inchangés.** Le sol se fond déjà dans le fond par le brouillard ;
  un dégradé ou une texture de plus n'aiderait pas le patient (pas de gadget). Abandon de
  cette partie de B2, noté au backlog.
- **Vérifié** : captures avant/après de 5 exercices (pont, assis-debout, équilibre,
  quatre pattes, couché sur le côté) en clair et 2 en sombre :
  `docs/captures/b2-ombre-contact-clair.png` et `…-sombre.png` (gauche avant, droite après) ;
  fluidité (Chromium logiciel, processeur ×4, 3 exercices) : 38,8 / 47,0 / 38,2 images/s
  avant, 39,5 / 44,2 / 41,7 après (écart dans le bruit de mesure) ; aucune erreur JS.
- **Non refait** : les vignettes (`assets-3d/exercices/*.jpg`) n'ont pas l'ombre de contact ;
  à régénérer si Nathan le souhaite (`node scripts/make-thumbnails.mjs --all`).

## 18/12/2026 — Tâche A14 : consigne de sécurité écrite par le kiné (pilote)

- **Pourquoi** : avec B11/B12, le patient note pouls, essoufflement et saturation, mais
  l'app ne lui dit volontairement rien sur ces valeurs (règle 3). Il lui faut pourtant SA
  consigne de sécurité sous les yeux au moment de la séance : c'est le kiné qui l'écrit.
- **Fait** : migration `1797050000_safety_note.js` (aller-retour vérifié) : `programs.safety_note`
  (300 caractères) ; section « Consigne de sécurité pour ce patient » dans l'éditeur (aucun
  texte proposé, l'aide dit seulement « ce qui doit le faire arrêter, et qui prévenir ») ;
  composant `SafetyNote` sur l'écran « douleur avant » et l'écran de fin, encadré à bord
  épais, pictogramme et titre écrit « Consigne de ton kiné » (l'importance ne tient pas à
  la couleur) ; ligne dans la fiche programme imprimée. Démo (seed) : Léo.
- **Tests** : `program-draft.test.ts` (+1 : facultative, 300 au plus) ; test de règles (+1) :
  seul le kiné du patient l'écrit, le patient la lit, 301 caractères refusés.
- **Vérifié** (Playwright) : encadré au début et à la fin de la séance de Léo, éditeur,
  fiche imprimée ; axe sur l'écran de début : 0 défaut en clair et en sombre ; aucune
  erreur JS.
- **Correction (même jour)** : l'audit d'accessibilité rejoué (21 écrans, clair et sombre) a
  trouvé un identifiant `safety-title` en double dans l'éditeur (une section « Sécurité »
  existait déjà, avec le seuil de douleur). La consigne est maintenant dans cette section
  « Sécurité » ; audit : 0 défaut en clair et en sombre.

## 18/12/2026 — Tâche C1 : contrôle qualité automatique des clips 3D (pilote)

- **Pourquoi** : Nathan a demandé (18/12) de travailler les animations « avec beaucoup de
  rigueur ». Avant de retoucher 148 clips à l'œil, il faut une mesure objective et rejouable
  de ce qui est faux, pour ne corriger que ce qui l'est et ne rien casser en route.
- **Fait** : `web/src/lib/viewer/qc/` — le mannequin est posé à chaque image (30/s) à partir
  des pistes du clip (le contrôle lit donc aussi un clip fait dans Blender), puis :
  1. pénétration du sol et du matériel : points de mesure tous les 1,5 cm sur chaque pièce
     du corps (les sommets des capsules ne suffisent pas : aucun sommet au milieu d'une
     cuisse) et points du matériel tous les 2 cm (une assise de 3,5 cm qui traverse une cuisse
     est mesurée par sa profondeur DANS la cuisse) ;
  2. glissement des appuis : chaque point du corps à moins de 1 cm d'un support est suivi
     tant qu'il le touche ; son déplacement est le glissement (Kovar 2002, « footskate ») ;
     les glissements voulus (talon qui glisse : décalage de `lock`) sont exclus, avec raison ;
  3. amplitudes : angles anatomiques (hanche, genou, cheville, épaule humérus/thorax,
     coude, poignet, tronc, cou) comparés aux bornes AAOS (Norkin & White), genou et coude :
     hyperextension tolérée 5° (Soucie 2011) ; varus/valgus et rotation du genou : 5° ;
  4. interpénétration de deux pièces du corps (au-delà de leur recouvrement au repos) ;
  5. vitesse et accélération angulaires de chaque os, vitesse du bassin ;
  6. boucle (première image = dernière) ; 7. côté animé (gauche pour un exercice d'un côté).
     Seuils et raisons dans `QC_THRESHOLDS` et en tête du rapport. `npm run qc:clips` écrit
     `docs/QUALITE_CLIPS.md` (défauts classés par gravité + mesures de chaque clip).
- **Décisions** (Nathan peut revenir dessus) :
  - **amplitude active ≠ amplitude en charge ou en étirement**. Les bornes AAOS sont des
    amplitudes actives ; une main à plat sous l'épaule (quatre pattes) est à 90° d'extension
    de poignet, une cheville en fente dépasse 20° de flexion dorsale. Quand le segment
    distal est en appui, ou pour une fiche « étirement », la borne passe à « active + 20° »,
    sauf la flexion dorsale en charge : 40° (test de fente en charge, Bennell 1998). **Je
    n'ai trouvé aucune norme passive vérifiable en ligne** : ce + 20° est un choix technique,
    à valider. Les hyperextensions et torsions du genou ne sont jamais assouplies ;
  - rotation de l'épaule : mesurée par rapport au plan d'élévation (comme la mesure
    clinique à 90° d'abduction), non mesurée au-delà de 135° d'élévation (singularité de la
    séquence ISB, Wu 2005) ;
  - les valeurs AAOS viennent de l'annexe de Norkin & White (ouvrage papier, non relu en
    ligne : PubMed et Physiopedia ne sont pas joignables depuis le cloud) : **à valider**.
- **Garde-fou** : `known-grave-defects.json` liste les défauts graves restants ; six fichiers
  de test (un par groupe de clips, en parallèle) échouent si un défaut grave apparaît hors de
  la liste (régression) ET si une ligne de la liste ne se produit plus (elle doit alors être
  retirée) : la liste ne peut que raccourcir sans qu'on le voie.
- **Premier passage (avant correction)** : 148 clips, 57 sans aucun défaut, 73 sans défaut
  grave ; **237 défauts graves** (111 glissements, 48 amplitudes, 31 interpénétrations,
  22 pénétrations du matériel, 18 à-coups, 7 côtés) et 182 modérés. Détail : C2.
- **Outil** : Blender 5.3.1 en module Python (`pip install bpy`, GPL-3.0, PyPI) installé dans
  le bac à sable du cloud pour vérifier les .glb hors du code (C2). Outil de vérification
  seulement : rien dans l'app ni dans `package.json`.
- **Tester** : `cd web && npm run qc:clips` puis ouvrir `docs/QUALITE_CLIPS.md` ;
  `npx vitest run src/lib/viewer/qc`.

**Fusion de C1 dans `main`** (18/12, commit `c4a0a83`, notée ici après coup) : check, tests,
tests de règles, lint et build verts sur le résultat de la fusion.

## 18/12/2026 — Tâche C2 : correction des 148 clips d'après le contrôle qualité (pilote)

- **Résultat** (`docs/QUALITE_CLIPS.md`, régénéré) : **237 défauts graves → 0** ; clips sans
  aucun défaut 57 → 95 ; 155 défauts modérés restent (listés, aucun ne dépasse le seuil
  grave). `known-grave-defects.json` est vide : tout nouveau défaut grave fait échouer les
  tests. **Aucun seuil n'a été relâché.** Les exceptions sont déclarées clip par clip, avec
  leur raison, et listées dans une nouvelle section « Exceptions déclarées » du rapport.
- **Moteur** (`clip-builder.ts`, `clips/common.ts`) :
  - IK à deux os en 3D (le genou ou le coude garde le plan de la pose) ;
  - `legTo` exact : abduction calculée (plus seulement le plan sagittal), pied posé à plat
    par la plus petite rotation (`flatFoot`), genou dans l'axe du pied (pivot autour de
    l'axe hanche-cheville, option `yaw` pour un pied tourné). L'ancien piège « un membre
    bloqué ne doit pas avoir d'écart latéral » disparaît ;
  - pieds qui quittent ou retrouvent le sol sans frotter : `peelOff` (talon d'abord, puis
    déplacement commencé après le décollage et fini avant la pose), `liftLeg` (pose en angles,
    option `brake` qui freine l'horizontale près du sol), `stepPath` (marche : monter, avancer,
    poser), `relaxFoot` (cheville détendue en l'air, par interpolation de rotations) ;
  - `armPose` : bras décrit comme en clinique (élévation, plan, rotation), même convention
    que le contrôle ; `heelTiltFor` (inverse de `heelRaise`) ;
  - `reach` (nouveau dans `FramePose`) : une main va vers un os du corps à chaque image
    (main sur les orteils, sur le genou, sur le bras, sur le ventre) ;
  - marches sur place : envol d'Hermite (vitesse d'appui conservée), roulé du pied.
- **Contrôle** : hystérésis d'appui (`UNLOAD_TIME` 0,25 s : la borne « en charge » reste
  0,25 s après le décollage), `seek()` du lecteur pour les captures, notes `qc.passive`
  (amplitude passive d'une fiche d'extension McKenzie / sphinx). **Erreur corrigée** :
  inversion et éversion du pied étaient inversées (le clip « inversion » lu comme une
  éversion de 28°) ; test ajouté. Conséquence : l'éversion est ramenée à 15° (AAOS) dans
  « éversion élastique » et le cercle de cheville passe maintenant par l'inversion.
- **Décisions prises seul** (Nathan peut revenir dessus) :
  - **marches sur place** (6 clips) : le pied d'appui recule au sol comme sur un tapis
    roulant ; c'est une exception déclarée (le vrai déplacement demanderait de faire
    avancer le corps dans la scène : idée C4 au backlog) ;
  - **tissus mous** : une jambe qui tourne sur son axe au sol (essuie-glace), un avant-bras
    en prono-supination sur la table, une cuisse qui se lève d'une chaise : chez un patient
    la peau reste sur place, la capsule rigide du mannequin frotte forcément. Déclarés, pas
    corrigés ;
  - glissements qui SONT l'exercice (flexion de genou pied glissé, glissement sur table,
    mains le long du plan de travail, mains de la posture de l'enfant) : déclarés avec la
    phrase de la fiche ;
  - « côté droit qui bouge » accepté quand la fiche le veut : équilibre sur la jambe gauche,
    excentrique du mollet gauche, étirement du trapèze et du bras gauches (c'est la main
    droite qui aide) ;
  - amplitudes ramenées sous les bornes AAOS : rotation du cou 65° → 58°, poignet des
    pompes au mur 75° → 70°, flexion dorsale du soléaire 54° → sous 40° en charge,
    rotation externe du papillon 75° → 50°, rotation interne de la serviette dans le dos
    137° → sous 90° (la main monte par l'extension et l'abduction de l'épaule) ;
  - boxe assise ralentie (2,4 → 3,6 s, bras à 680 °/s → 455 °/s) ; demi-tour en 7 s
    (durée maximale d'une répétition testée) ;
  - livre ouvert : l'omoplate du bras du dessous glisse (clavicule 30°) pour que le bras
    reste posé pendant que le thorax tourne ;
  - quelques clips ont gagné des défauts **modérés** en perdant leurs défauts graves
    (demi-tour 0 → 9, quadrupédie 4 → 10, marche dynamique 0 → 4) : à-coups et vitesses
    juste au-dessus de 400 °/s, listés dans le rapport.
- **Reste visible (modéré)** : la main posée sur le dossier d'une chaise entre de 1,8 cm
  dans le montant (9 clips, même pose `LEFT_HAND_ON_CHAIR`) : la main pend le long du
  dossier au lieu d'être posée dessus. Idée C3 au backlog.
- **Contenu clinique** : aucune fiche modifiée ; les poses suivent le texte des fiches. Les
  bornes AAOS restent **à valider** (C1).
- **Tester** : `cd web && npm run qc:clips` (0 grave), `npx vitest run src/lib/viewer` ;
  captures avant/après : `docs/captures/c2-avant-apres-p01.jpg` à `p13.jpg` (74 clips, profil et face, état final après C2 bis, C3 et C5).

## 18/12/2026 — Tâche C3 : main posée SUR le dossier de la chaise (pilote)

- **Avant** : dans 9 clips debout avec une main sur une chaise, la main pendait le long du
  montant du dossier et y entrait de 1,8 cm (défaut modéré resté après C2).
- **Fait** : fabrique commune `chairUnderHand(côté)` (`clips/common.ts`) : la chaise est
  placée de côté pour que la barre du dossier soit sous la PAUME (1 cm vers l'intérieur du
  poignet) et son haut 2,5 cm sous l'axe du poignet ; la hauteur d'assise suit la main au
  début du clip (≈ 0,42 m, hauteur courante d'une chaise). Poignet en extension de 65°
  (`LEFT_HAND_ON_CHAIR.hand_l`, sous la borne AAOS de 70°) : main à plat, doigts vers
  l'avant. Appliqué aux 8 clips « main gauche sur la chaise » et à l'étirement du
  quadriceps debout (main droite, même fabrique en miroir).
- **Réglage** (mesuré, pas deviné) : extension 60, 65, 70° × hauteur 2 / 2,5 / 3 cm ×
  décalage 17 / 18 / 19 cm. 70° dépasse la borne du poignet dans « pieds en tandem » ;
  19 cm laisse 1,5 cm de pénétration dans 3 clips ; 65° / 2,5 cm / 18 cm : 0.
- **Résultat** : plus aucune pénétration main / chaise ; 0 grave, clips sans défaut 95 → 100.
  Restent (modérés, sans lien) : pieds en tandem (pied qui glisse de 2,2 cm en fin de
  boucle), pieds joints (mollets qui se touchent : normal pieds joints).
- **Tester** : `cd web && npm run qc:clips` ; captures avant/après `docs/captures/c3-*.png`.

## 18/12/2026 — Tâche C5 : accessoires bien posés dans le lecteur (pilote)

- **Trouvé** en regardant les captures de C2 (étape 3 de la consigne : vérifier à l'image,
  pas seulement par les chiffres) : dans « contraction statique du quadriceps », la
  serviette roulée était DEBOUT à côté du genou. Cause dans le lecteur (`engine.ts`,
  depuis le 10/12) : la position du nœud était copiée dans la forme puis remise à zéro, ce
  qui effaçait aussi la pose propre de la forme. Conséquences à l'écran : serviette debout,
  marche (step) à moitié dans le sol, mur coupé à 0,9 m de haut. Le contrôle qualité (C1)
  posait déjà les formes correctement : c'est pour ça que les chiffres ne le voyaient pas.
- **Fait** : `placeProp(nœud, forme)` dans `props.ts` (un support prend la place du nœud, la
  forme garde sa pose), utilisé par le lecteur. Test « mise en place » : serviette couchée
  de 0 à 9 cm et 36 cm en travers, marche de 0 à 17 cm, mur de 0 à 1,8 m ; il **échoue avec
  l'ancien code** (vérifié en le remettant le temps d'un essai).
- **Effet** : 16 clips mieux affichés (2 avec serviette, 6 avec marche, 8 avec mur), aucun
  fichier .glb changé. Les vignettes sont à régénérer (faites dans la foulée).
- **Tester** : `npx vitest run src/lib/viewer/props.test.ts` ; ouvrir « Squat dos au mur »
  ou « Montée de marche avant » : le mur monte jusqu'à 1,8 m, la marche est entière ;
  captures `docs/captures/c5-accessoires-poses-1.jpg` et `-2.jpg` (avant / après).

## 18/12/2026 — C2 bis : talon-fesse debout, cuisse verticale ; main qui tient vraiment le pied (pilote)

- **Trouvé** en relisant les captures de C2 image par image : dans « flexion du genou debout
  avec élastique » et « étirement du quadriceps debout », le genou partait de 20 à 30 cm
  en avant (hanche fléchie jusqu'à 40°) au début du mouvement, puis revenait. Cause : mon
  changement de C2 dans `peelOff`/`liftLeg` (le pied monte d'abord à la verticale pour ne
  pas glisser) ; pour un talon-fesse, monter le pied à la verticale impose d'avancer le
  genou. Aucun seuil du contrôle n'était franchi : c'est l'œil qui l'a vu.
- **Fait** : aide commune `curlLeg` (`clips/common.ts`) : la cheville suit l'arc autour du
  genou, cuisse verticale ; le pied quitte le sol de 2,5 cm à la verticale (le genou avance
  de 9 cm au plus, un instant) et reste à plat dans l'espace avant de tendre la pointe.
  Utilisée par les deux clips.
- **Défaut ancien corrigé au passage** : dans l'étirement du quadriceps, la main gauche
  restait à 26 cm sur le côté du pied qu'elle est censée tenir. Nouveau réglage du moteur :
  `reach` accepte un `weight` (0 → 1) pour que la main rejoigne le pied quand il arrive. Le
  bras du mannequin est au bout de sa longueur : le poignet reste 15 cm au-dessus de la
  cheville, la paume descend le long du bord externe du pied.
- **Tests ajoutés** (échouent avec l'ancien code) : cuisse verticale (genou à moins de 10 cm
  devant la hanche) pendant la montée ; main au contact du pied pendant la tenue.
- **Contrôle** : 0 grave, 101 clips sans défaut. Captures `docs/captures/c2bis-talon-fesse.jpg`.
- **Suite (même revue image par image)** : abduction et extension de hanche debout (3 clips)
  — le genou pliait jusqu'à 54° et la hanche fléchissait de 28° pour « décoller » le pied
  (`liftLeg`, bosse de 6 cm) alors que la fiche demande une jambe tendue. Nouvelle aide
  locale `straightLift` : le pied quitte le sol de 2 cm à la verticale (genou à 25° au plus,
  un instant : minimum pour décoller un pied sans hausser le bassin), puis la jambe tendue
  décrit son arc autour de la hanche ; tenue genou tendu. Test « jambe presque tendue »
  (< 30°, échoue avec l'ancien code : 54°). Capture `docs/captures/c2bis-hanche-jambe-tendue.jpg`.
  Contrôle : 0 grave, 104 clips sans défaut.
- **Bascule du bassin couché** : la fiche dit « mains sur le ventre », les avant-bras étaient
  dressés vers le plafond (défaut ancien, non vu par les chiffres). `reach` des deux poignets
  sur le ventre (écartés de 26 cm : les doigts ne se croisent pas), poignets fléchis à 75°
  (borne AAOS 80°) pour poser la paume. Capture `docs/captures/c2bis-bascule-mains-ventre.jpg`.
- **Livre ouvert couché sur le côté** : défaut que **j'avais introduit en C2** et que les
  chiffres ne voyaient pas — le sol recalculé à chaque image soulevait tout le corps de 21 cm
  au-dessus du tapis (le bras du dessous servait de béquille). Corrigé : sol fixé au départ,
  main du dessous bloquée, l'épaule du dessous avance (clavicule du mannequin à 52°, ≈ 13 cm :
  la protraction de l'omoplate) pendant que le thorax tourne. Test « le corps ne flotte pas »
  (échoue avec la version C2). Capture `docs/captures/c2bis-livre-ouvert-pose.jpg`.
  **Leçon** : le contrôle C1 ne détecte pas un corps qui flotte ; idée C6 au backlog.

## 18/12/2026 — Déploiement lançable par le pilote (note)

- Déploiement lançable par le pilote depuis le PC de Nathan, règle sudoers limitée à
  `apply-release.sh`, documentée avec son risque (commit `3f1b3ab`, fusionné dans `main` par
  la session de coordination ; voir docs/DEPLOIEMENT.md et `.claude/agents/pilote.md`). Depuis
  le cloud, le pilote n'a toujours aucun accès au VPS.
- **Transfert de poids debout** (défaut introduit par C2) : les coudes fléchis pour garder
  les mains bloquées faisaient flotter les mains 6 cm au-dessus du dossier. Coudes à 30° et
  chaise dont le dossier arrive sous les paumes (assise ≈ 51 cm). Capture
  `docs/captures/c2bis-transfert-poids.jpg`.

## 18/12/2026 — Fin de la session animations : vignettes, captures, lecture de l'ancienne branche, étude C7 (pilote)

- **Serviette de la contraction statique du quadriceps** : vue sur la vignette (C5 l'a enfin
  couchée), elle était décalée de 16 cm vers l'extérieur et dépassait surtout hors de la
  jambe ; ramenée à 8 cm (centrée sous le genou gauche, s'arrête avant le droit).
- **Vignettes** : les 148 refaites (`make-thumbnails.mjs --all`, lecteur corrigé par C5 :
  murs, marches et serviettes enfin bien posés). **Cahier de relecture B4** régénéré.
- **Captures C2** : `docs/captures/c2-avant-apres-p01.jpg` … `p13.jpg` (74 clips, profil et
  face, avant C2 / état final). Revue faite image par image : elle a trouvé les défauts
  corrigés en C2 bis et C5, que le contrôle chiffré ne voyait pas.
- **Ancienne branche `origin/animations-blender`** (14/12, 31 commits, lue sans fusion) :
  elle change l'avatar ET les proportions du squelette (MPFB) — à ne pas fusionner (règle :
  aucun changement d'avatar dans `main` sans Nathan). À reprendre : l'outillage Blender
  (`import_clip.py`, `compare_clips.py`, dossier `exercices-blender/` protégé de
  `make:clips`, tests) → tâche **C8**. Le pont fessier refait dans Blender est calé sur le
  squelette MPFB : à refaire, pas à copier.
- **Étude C7** (mise à jour à chaud de l'app Android, demande de Nathan) :
  `docs/MISE_A_JOUR_A_CHAUD.md`. Recommandation : `@capawesome/capacitor-live-update` (MIT)
  auto-hébergé sur le VPS, archive signée. **Aucune dépendance ajoutée, rien de codé** :
  Nathan choisit d'abord. Sites non joignables depuis le cloud (capgo.app,
  support.google.com, play.google.com, ionic.zendesk.com) : points marqués « non vérifié en
  direct » dans l'étude.

## 18/12/2026 — Fusion de la branche `animations-blender` dans `main`

- **Quoi** : `origin/animations-blender` (31 commits, 11 → 14/12 : avatar MPFB et squelette à
  ses proportions, style « salle de sport », clips Blender protégés de `make:clips` avec
  `import_clip.py` / `compare_clips.py`, `default_view`, charte « Club », polices, export CSV,
  grande police en rem, vignettes refaites, pont fessier refait dans Blender) intégrée dans
  `main` (68 commits depuis le 11/12 : pilote, A1 à A14, B1 à B12, C1), via la branche
  `integration-animations-blender`. 26 fichiers en conflit + 44 vignettes.
- **Doublons (même besoin traité des deux côtés)**, une seule version gardée, sans perte :
  - repères de dosage cachés aux patients : collection `exercise_dosages` de A1 gardée (plus
    sûre : le serveur n'envoie jamais le champ) ; hook `field_visibility.pb.js` de la branche et
    son test retirés (le champ `exercises.dosage_reference` n'existe plus) ;
  - vue de départ `default_view` : deux migrations identiques ; celle de main
    (`1797000000_exercise_default_view.js`) gardée, celle de la branche retirée (le champ aurait
    été créé deux fois). Un seul menu dans le formulaire (celui de A3) ; l'aperçu 3D suit le
    menu sans recharger le lecteur (`$effect` de la branche dans `Viewer3D`, à la place du
    `{#key}` de main) ;
  - export CSV : `csv-export.ts` (A2, par séance, heure de Paris, natif via feuille de
    partage) gardé ; l'export « une ligne par exercice » de la branche (rapport imprimable) est
    gardé comme second export, réécrit sur `csv-export.ts` (`sessions-export.ts` →
    `sessionDetailCsv`, dates JJ/MM/AAAA de Paris au lieu de l'heure locale) ; `csv.ts` et
    `platform.downloadFile` de la branche retirés au profit de `platform.download` (A10) ;
  - couleurs des graphiques : `recolorChart` de B1b gardé (testé, impression claire) ;
    `resolveThemeColors` et les variables `--chart-*` de la branche retirées.
- **Charte « Club » × mode sombre B1b (décision provisoire, à valider par Nathan)** : la
  branche rend toute l'app sombre (choix de Nathan le 12/12) ; main a ajouté le 18/12 un réglage
  automatique / clair / sombre sur l'ancienne palette bleue, avec contrastes testés. Fusion :
  thème sombre = palette Club exacte ; thème clair = version « papier » de la charte (orange
  brûlé #8a3b00, la palette d'impression de la branche) ; **sombre par défaut**
  (`DEFAULT_THEME_PREF`), clair et automatique au choix. Les noms de variables de la charte
  sont des alias des noms B1b (une seule valeur par couleur) ; pastilles et messages gardent
  les couples de B1b (contrastes testés). Titres et boutons en capitales condensées, rayons
  4 px, contours 2 px, polices Archivo / Atkinson (branche). Outils Playwright (audit A4,
  cahier de relecture, vignettes) : réglage « automatique » posé avant le chargement, pour
  que leur mode clair reste clair.
- **Lecteur 3D** : style `salle` (pièce sombre fixe) gardé par défaut ; le mode sombre de
  l'app ne le change pas (`setDarkStage` n'agit qu'en style `studio`, sol teinté). Ombre de
  contact (B2) gardée dans les deux styles. Mannequin : formes analytiques de C1 (`shape`) +
  longueurs tirées de `skeleton.ts` (branche).
- **Contrôle qualité (C1) après fusion** : le contrôle pose le mannequin de `mannequin.ts`,
  qui suit maintenant `skeleton.ts` (proportions MPFB), sur les clips du code reconstruits sur
  ce squelette (identiques aux .glb de la branche : `make:clips` ne change aucun fichier).
  **237 → 243 défauts graves** : 39 disparus, 45 nouveaux, tous dus au changement de corps
  (aucun clip n'a été modifié par la fusion) :
  - 20 interpénétrations : surtout tronc bas / cuisse en flexion de hanche (assis, genou
    poitrine, dos rond, posture de l'enfant : 3,3 à 5,8 cm), avant-bras / tronc sur les
    rotations d'épaule à l'élastique, mains croisées sous le front à plat ventre ;
  - 18 glissements : mains posées sur la chaise (bras plus courts : 3 à 15 cm), pieds de 3 à
    3,5 cm (fentes, soulevés de terre, équilibre), glissement sur table ;
  - 4 amplitudes (poignets à 90° en quatre pattes sur `dos-rond-dos-creux`, chevilles en
    fente) et 3 entrées dans la table (`glissement-table-epaule`).
    La liste `known-grave-defects.json` a été réécrite (`--write-known`) : elle décrit l'état
    réel du nouveau corps ; rien n'est masqué (détail dans `docs/QUALITE_CLIPS.md`). C2 part de
    ces 243.
- **Clip Blender `pont-fessier`** : `qc:clips` ne lit que les clips du code, pas
  `assets-3d/exercices-blender/` (à ajouter). Contrôlé une fois à la main (même `checkClip`,
  .glb chargé, tapis lu dans le fichier) : 0 défaut grave, 9 modérés (glissements de 1,5 à
  1,9 cm du haut du dos, des bras et de la tête sur le tapis, tête 1,7 cm dans le tapis).
- **Vignettes** : les 44 en conflit (exercices au sol refaits par main le 18/12 avec l'ancien
  mannequin) prennent la version de la branche (avatar MPFB, le bon). **À refaire** : toutes,
  au style « salle » et avec les vues de A3 (`node scripts/make-thumbnails.mjs --all`,
  PocketBase + seed + Playwright), puis relancer le seed.
- **Vérifié** : `npm run check` (0 erreur), `npm test` (2074 tests), `npm run test:rules`
  (148), Prettier (`--end-of-line auto` : sur ce PC Windows, `core.autocrlf` donne des fins de
  ligne CRLF que `npm run lint` refuse sur TOUS les fichiers, y compris non touchés), `npm run
build`. Non vérifié à l'écran (Playwright non lancé) : rendu de la charte en clair, audit
  A4 en clair et en sombre à rejouer.

## 18/12/2026 — Fin de l'intégration `animations-blender` (points ouverts a à d)

- **(c) main** : les 2 commits d'`origin/main` (déploiement lançable par le pilote) intégrés
  sans conflit.
- **(b) Lint sous Windows** : `.gitattributes` passe à `* text=auto eol=lf` (CRLF seulement
  pour .bat/.cmd/.ps1). Raison : avec `core.autocrlf=true`, Git écrivait des CRLF sur le disque
  et `prettier --check` refusait tous les fichiers ; relâcher Prettier (`endOfLine: auto`)
  aurait caché le problème et laissé des CRLF dans les scripts bash (qui cassent sur le VPS).
  Les 366 fichiers en CRLF sur le disque ont été réécrits depuis l'index (tous propres, aucun
  fichier non suivi touché). `npm run lint` passe maintenant sur ce PC sans option.
- **(d) Clips Blender dans le contrôle qualité** : `viewer/qc/blender-qc.ts` lit chaque
  `assets-3d/exercices-blender/<slug>.glb` comme le lecteur (prepareClip, matériel = nœuds
  `prop_*`) et le passe au même `checkClip`. Rapport et clés de défauts : `<slug>@blender` (le
  clip généré du même exercice reste contrôlé : c'est le secours). Exceptions reprises : seules
  celles écrites dans `spec.qc` du même exercice. Test `library-qc-blender.test.ts`, même règle
  que les autres (la liste connue ne fait que rétrécir). `pont-fessier@blender` : 0 grave,
  9 modérés (identique au contrôle manuel). Total inchangé : **243 graves**.
- **(a) Thème (décision du pilote)** : **sombre « Club » par défaut** gardé, clair et
  automatique au choix dans les réglages. Raison : c'est le choix de Nathan du 12/12 ; les deux
  palettes passent les seuils WCAG (texte 4,5:1, contours et tracés 3:1) calculés depuis
  app.css par `theme-contrast.test.ts` ; la personne âgée ou malvoyante qui lit mieux en clair
  garde le réglage « clair » (mémorisé). Non vérifié : l'audit axe (`a11y-audit.mjs` clair et
  `--dark`) n'a pas pu être rejoué, Playwright et axe-core ne sont pas installés sur ce PC
  (téléchargement de Chromium non lancé) : à rejouer avant de clore B1b.
- **Vérifié** : check (0 erreur), test (2076), test:rules (148), lint, build.

## 18/12/2026 — Pilote : `main` (avatar MPFB) intégré dans la branche des clips (C2, C2 bis, C3, C5)

- **Contexte** : pendant C2/C3/C5, `main` a reçu l'intégration d'`animations-blender` (6224b22 :
  avatar MPFB aux proportions différentes, `bodyScale`, clips Blender contrôlés, 243 défauts
  graves connus). La fusion directe dans `main` donnait des conflits sur tous les clips : `main`
  a donc d'abord été fusionné DANS la branche.
- **Résolution** : fichiers binaires (`.glb`, vignettes, cahier B4) pris de `main` puis tous les
  clips régénérés (`make:clips`) sur le nouveau squelette ; `clip-builder.ts` garde
  `bodyScale` de `main` et l'applique aussi aux décalages de `reach` ; `clip-qc.ts` = version de
  `main` + l'option `--only` détaillée ; CLAUDE.md : les deux listes d'aides réunies.
- **Deux clips recalés sur le nouveau corps** (tests « appuis bloqués » et « sol » en échec,
  seuils inchangés) : posture de l'enfant = version de `main` (la mienne entrait de 3 cm dans le
  tapis avec les jambes MPFB) ; quadrupédie = trajet de la main mesuré sur le bras MPFB
  (épaule → poignet 0,437 m au lieu de 0,548 × `bodyScale` = 0,475 : la main ne pouvait pas
  suivre sa cible, écart 1,55 cm pour 1,5 permis).
- **Défauts graves connus : 243 → 45** (liste réécrite par `--write-known`, aucune borne ni
  tolérance touchée). Les 45 viennent tous de poses mesurées sur l'ancien squelette (poignets
  à plat à 90° en quadrupédie, pieds qui glissent sur la marche, tronc / cuisses en posture de
  l'enfant, chevilles en fente) : nouvelle tâche **C9** au backlog.
- **C8** : déjà fait par l'intégration (outillage `import_clip.py` / `compare_clips.py`, dossier
  `exercices-blender/` prioritaire, contrôle `<slug>@blender`).
- **Vérifié** sur le résultat : check (0 erreur), test (62 fichiers, 2082), test:rules (148),
  lint, build. Vignettes et cahier B4 : ceux de `main`, à régénérer (commit suivant).

## 18/12/2026 — Vignettes et cahier B4 refaits sur la fusion (avatar gris « salle »)

- Les vignettes de `main` dataient d'avant la charte « Club » (avatar habillé, sol clair) et
  des clips C2/C3/C5 : les 148 sont refaites (`make-thumbnails.mjs --all`, avatar gris de la
  salle), puis le cahier de relecture B4 (148 fiches, 9 régions).
- **Livre ouvert** : vu à l'image, les genoux et les pieds sortaient du tapis (couchée sur le
  côté, ils dépassent de 40 cm devant le bassin). Tapis décalé de 12 cm vers l'avant pour ce
  clip seulement ; contrôle qualité inchangé (0 grave). Sur la vignette en vue plongeante, la
  jambe du dessus (30 cm au-dessus du sol, c'est la position voulue) donne une impression de
  corps qui flotte : vérifié de profil, le bassin et l'épaule du dessous touchent le tapis.
- Vérifié : qc:clips (45 graves connus, 0 nouveau), check, test (2082), test:rules (148),
  lint, build.

## 18/12/2026 — Fusion dans `main` : C2, C2 bis, C3, C5 et étude C7

- Fusion `--no-ff` de `claude/cool-babbage-3b68w6` (commit 68fe69b). Vérifié sur le résultat :
  check (0 erreur), test (62 fichiers, 2082), test:rules (148), lint, build.
- Défauts graves connus des clips : 243 → 45 (tâche C9 pour les recaler sur le corps MPFB).
- C7 (mise à jour à chaud) : étude seulement, aucune dépendance ni code ; Nathan choisit.

## 18/12/2026 (soir) — Pilote : mise à jour automatique main → VPS → app Android (priorité de Nathan)

Demande de Nathan (18/12 au soir) : « je veux en priorité que la mise à jour soit
automatiquement faite via VPS ». Deux maillons : (A) `main` → VPS sans intervention ;
(B) VPS → app Android sans réinstaller (C7).

**A. Choix du mode de déploiement (comparaison)**

| Option                                                | Pour                                                                                                                                                         | Contre                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Session Claude sur le PC de Nathan                    | existe déjà (`vps.sh deploy` sans terminal)                                                                                                                  | ne marche que PC allumé : pas automatique                                                                                                                                                                                                                                                                                                                                                                                         |
| GitHub Actions construit, le VPS tire l'archive       | build hors du VPS ; minutes gratuites et illimitées pour un dépôt public (politique annoncée par GitHub, page non joignable d'ici)                           | il faut pousser un `.github/workflows` (jeton avec droit « workflow », non essayé d'ici : `gh` n'a pas de jeton valide dans la session) ; le VPS doit faire confiance à un artefact produit ailleurs (jeton GitHub pour télécharger les artefacts, ou releases publiques) ; la signature de l'app demande soit la clé privée dans les secrets GitHub (elle quitte le VPS), soit une vérification de plus ; plus de pièces mobiles |
| **Le VPS tire `main` et construit lui-même** (retenu) | marche PC éteint ; une seule clé, **en lecture seule** (clé de déploiement GitHub) ; la clé de signature ne quitte jamais le VPS ; aucun service tiers ; 0 € | consomme le VPS pendant le build                                                                                                                                                                                                                                                                                                                                                                                                  |

Le contre a été mesuré : dans un clone propre, `npm ci --ignore-scripts` atteint au plus 0,38 Go,
le build PWA 0,8 Go et le build natif 0,8 Go (pic de la somme des processus). D'après l'audit
de Nathan (21:27), il reste environ 2,1 Gi libres, sans swap. Le service est donc plafonné :
`MemoryMax=1200M` (et `MemoryHigh=1000M`), `MemorySwapMax=0`, `CPUQuota=100%` (1 vCPU sur 2),
`Nice=19`, entrées-sorties en `idle`. **Pas de swap proposé** : non nécessaire pour ces
mesures. Si un build dépassait un jour la limite, il échoue proprement (compté comme un essai)
et GitHub Actions devient la piste de repli (idée C11 au backlog).

**A. Ce qui est codé**

- `deploy/server/auto-update.sh` (timer `kine-app-update`, 1 min après activation, 5 min
  après un redémarrage, puis 15 min après chaque fin d'essai). Root récupère `main` dans un
  dépôt nu que lui seul peut modifier. La clé SSH de GitHub est épinglée et
  `StrictHostKeyChecking` est actif. Si le commit est déjà en ligne, rien ; après **2 échecs
  sur le même commit**, celui-ci n'est plus retenté. Le build se fait sous `kineupdate` (via
  `setpriv`, sans PAM). Root vérifie ensuite que le résultat ne contient que des fichiers
  ordinaires et assemble l'archive : **hooks, migrations et scripts serveur viennent du dépôt
  de root, jamais du résultat du build**. Un paquet npm malveillant ne peut donc pas faire
  exécuter du code en root. La mise en ligne passe par `apply-release.sh` (sauvegarde
  pre-deploy, retour arrière). Il y a un verrou `flock` et le journal est dans
  `journalctl -u kine-app-update`.
- `deploy/server/update-lib.sh` : décisions pures (déployer / rien / abandon, compteur
  d'échecs, version, commit en ligne, arbre sain), Node **24.24.0 épinglé** avec SHA-256
  (x64 et arm64, relevés sur nodejs.org/dist le 18/12).
- `deploy/build-release.sh` et `deploy/pack-release.sh` : **mêmes scripts** pour `vps.sh deploy`
  (PC) et pour le VPS. L'archive porte désormais `COMMIT`.
- `deploy/server/auto-update-setup.sh`, lancé par `bash scripts/vps.sh auto-update-setup`.
  Chaque action passe par `step` (accord de Nathan) et ne crée que des choses nouvelles :
  l'utilisateur `kineupdate`, `/opt/kine-app/updater`, `/opt/kine-app/keys` (root, 0700), la
  clé de déploiement, la clé de signature RSA 3072 (0600), deux unités `kine-app-update.*`.
  Nouvelles commandes `vps.sh` : `auto-update-status`, `auto-update-now`, `auto-update-retry`,
  `auto-update-off` et `auto-update-on`, `signing-key`.
- `vps.sh deploy` **refuse une autre branche que `main`** (le clone de Nathan était sur
  `c2-defauts-graves`) ; arbre modifié : site mis en ligne, mais pas de paquet natif.
- **Version déjà en ligne** : Nathan a déployé `f1a4ab6` à la main le 18/12 à 22:52 (version
  `20261218-225216`, migrations du 12/12 passées sur la vraie base, HTTPS OK). Cette archive n'a
  pas de `COMMIT`. La mise en place accepte `ONLINE_COMMIT=f1a4ab6…`, noté avec le nom de la
  version en ligne. La note ne vaut que tant que cette version est en ligne. Sans elle, `main`
  est reconstruit une fois de plus (sans risque).

**B. Mise à jour à chaud (C7)**

- **Dépendance ajoutée** (accord de Nathan) : `@capawesome/capacitor-live-update` 9.0.2,
  **licence MIT**. Elle tire `@capawesome/electron-live-update` 0.4.1 (MIT) et `yauzl` 3.4.0
  (MIT). Raison : solution recommandée par l'étude C7 (signature RSA, retour automatique,
  0 €, aucun service tiers). Mode auto-hébergé : pas d'`appId`, `autoUpdateStrategy: 'none'`,
  donc aucun appel au nuage Capawesome (vérifié dans le code Android : les seuls appels au
  domaine Capawesome sont `sync` et `fetchLatestBundle`, que l'app n'utilise jamais).
- Logique pure `app-update.ts` (refus sans signature, version plus récente seulement,
  `minNativeVersion`, paquets bloqués, rien pendant une séance) ; déroulé `app-update-sync.ts`.
- `ready()` est appelé dès le montage du layout racine (les écrans enfants sont déjà montés) ;
  `readyTimeout` 10 s et `autoBlockRolledBackBundles`. La bascule se fait au prochain démarrage
  (`setNextBundle`), jamais par `reload()`.
- **Signature sur le VPS** (`publish-app-update.sh`, appelé par `apply-release.sh` avant la
  bascule) : SHA256withRSA, le format du plugin (lu dans son code Android), contre-vérifiée
  par `openssl`. Sans clé, rien n'est publié et le site continue. `version.json` est public.
- Version de l'interface = **date UTC du commit + 7 caractères**, la même pour un même commit
  construit sur le PC ou sur le VPS (testé : JavaScript et bash donnent la même valeur).
- Garde-fou natif : `web/native-compat.json` + test. Un plugin natif ajouté ou mis à jour
  impose d'augmenter `versionCode` et `minNativeVersion`. **`versionCode` 1 → 2** (le plugin est
  nouveau) : l'APK actuelle doit être réinstallée une dernière fois.
- Version affichée (pied de l'espace patient, page de connexion) avec l'état de la mise à jour,
  utile pour les tests de Nathan.
- Test du retour arrière sans rien casser sur le serveur : réglage local à usage unique
  `kinesuivi:test-skip-ready` (posé depuis `chrome://inspect`).
- La PWA reste en `autoUpdate` (service worker), inchangée.

**Corrections trouvées en route**

- Audit (bilan) et `install.sh` : les ports 80/443 tenus par **notre** PocketBase (service
  `kine-app` actif, processus `pocketbase`) ne sont plus un conflit. L'audit d'un VPS déjà
  installé dit « déjà installé (MODE=…) : rien à changer ». `install.sh` sur un VPS installé
  s'arrête en renvoyant vers `vps.sh deploy`, sauf confirmation ; `vps.sh install` prévient
  avant d'envoyer quoi que ce soit. Signalé par Nathan après son audit et son `install` lancé
  par erreur (rien n'avait été modifié).
- **SC2337** (shellcheck récent) dans `install.sh` et `audit.sh` : `… | grep -q` avec
  `pipefail` peut échouer à tort (SIGPIPE en amont). Remplacé par `grep -q … < <(…)`.
- L'essai à blanc a trouvé deux vrais défauts, corrigés : le dossier personnel de
  l'utilisateur de build n'était pas recréé s'il manquait ; et le verrou était hérité par les
  programmes lancés (un serveur démarré le gardait), d'où « 9>&- ».

**Vérifié**

- shellcheck propre sur tous les scripts (`deploy/`, `deploy/server/`, `scripts/vps.sh`).
- `deploy-scripts.test.ts` (20 tests, Linux, root) : décisions, compteur d'échecs, signature
  vérifiée par `node:crypto` (comme le plugin), refus sans clé ou avec un paquet modifié, VPS
  simulé (déploiement, « déjà en ligne », abandon après 2 échecs puis reprise, échec
  d'`apply-release`, lien symbolique refusé, hook glissé par le build ignoré, verrou), bilan
  de l'audit, `install.sh` sur un VPS déjà installé.
- **Essai à blanc complet** : `sudo bash deploy/dry-run-auto-update.sh --from 85fd164 --user
kinedryrun`. Il fait un vrai `npm ci` et de vrais builds sous un utilisateur sans droits
  (19 s ici, sur 4 cœurs), utilise le vrai `apply-release.sh`, le vrai PocketBase 0.40.6, et
  une base remplie par le seed de `85fd164` (version du 12/12). Toutes les migrations
  s'enchaînent : 156 exercices, **156 repères de dosage repris** par la migration de
  déplacement, 13 séances. Résultats : manifeste publié, signature vérifiée par `openssl`,
  zip valide (147 fichiers, 2,9 Mo), `Cache-Control` immuable, `version.json`, copie
  pre-deploy, second passage « Déjà en ligne ».
- `npx cap sync android` : plugin enregistré (`capacitor.settings.gradle`,
  `capacitor.build.gradle`) ; `publicKey` présente dans la configuration seulement si
  `web/live-update-public.pem` existe (vérifié avec une clé jetable, puis supprimée).
- check (0 erreur), test (66 fichiers, 2138), test:rules (148), lint, build, build natif.

**Non vérifié (impossible d'ici)** : rien n'a tourné sur le vrai VPS (systemd réel,
`ProtectSystem=strict`, `setpriv` sous systemd, accès SSH à GitHub avec la clé de déploiement,
2 vCPU). L'empreinte de la clé SSH de GitHub n'a pas pu être relue en direct (docs.github.com
bloqué) : Nathan la compare. Rien n'a été testé sur un téléphone : plugin, rollback en 10 s,
file d'attente hors ligne et cache d'animations conservés, CORS de `/app-update/` avec les
origines de production. Ce sont les 4 tests de `docs/APPS_NATIVES.md`. L'APK n'a pas été
compilée (licences du SDK Android, voir 10/12).

**Autre session** : la branche `origin/c2-defauts-graves` existe sur GitHub (session du PC de
Nathan). Elle n'est ni fusionnée ni touchée : C9 attend la décision de Nathan.

## 18/12/2026 — Fusion dans `main` : C10 (mise à jour automatique) et C7 (mise à jour à chaud)

- Fusion `--no-ff` de `claude/cool-babbage-3b68w6` (commit 5b9da1a, rien de nouveau sur
  `origin/main` avant la fusion). Vérifié sur le résultat : check (0 erreur), test (66
  fichiers, 2138), test:rules (148), lint, build, build natif, shellcheck.
- **Rien n'est encore actif sur le VPS** : la mise à jour automatique démarre seulement après
  `bash scripts/vps.sh auto-update-setup` par Nathan. La version en ligne reste `f1a4ab6`
  (déployée par Nathan à 22:52). Le pilote n'a pas déployé (session cloud, sans accès au VPS).

## 18/12/2026 — Logo « K articulé » et écran de lancement (pilote, priorité 1 de Nathan)

**Inspirations** (connaissance générale de ces applis, aucune forme ni marque reprise) :
Strava (une forme simple et pleine, orange vif, reconnaissable à 16 px), Nike Training Club et
Adidas Running (capitales condensées, italique et diagonales qui disent la vitesse), Freeletics
et Whoop (fond noir ou anthracite, une seule couleur d'accent, aucun décor), Duolingo
(animation de lancement très courte, un seul geste qui « rebondit »), Headspace (pour la
sobriété : rien qui fatigue ou inquiète un patient). Codes retenus : une forme pleine, lisible
en petit ; l'italique et la diagonale pour le mouvement ; un seul geste en moins d'une seconde ;
deux couleurs de la charte Club, pas plus.

**Logo** : 3 pistes dessinées en SVG (`docs/captures/logo-pistes.png`, fond sombre, fond clair,
48 px et 16 px) : A « K articulé » (K italique : fût blanc cassé penché, branches orange pliées
sur un point rond = une articulation), B « Paliers » (trois barres qui montent : écartée, elle
ressemble à l'icône de réseau du téléphone), C « Arc d'amplitude » (goniomètre : parlant pour un
kiné, mais illisible à 16 px). **Piste A retenue, validée par Nathan** (« J'aime bien le logo »,
18/12 au soir) ; B et C restent sur la planche. Contrastes sur la tuile #1b1c1f : fût 16:1,
orange 6,9:1 (testés). La lettre K se lit en niveaux de gris : rien n'est porté par la couleur.

- Source unique `web/src/lib/brand.ts` ; `npm run make:brand` (`scripts/make-brand-assets.ts`)
  écrit `static/favicon.svg`, `static/icons/*.png` (192, 512, maskable dans le cercle de 80 %,
  apple-touch) et `web/assets/*.svg` ; `npm run make:native-assets` relancé, fond de l'icône et
  des écrans de démarrage natifs = anthracite de la charte (#1b1c1f, ancien bleu #1f6f8b
  retiré, aussi dans `capacitor.config.ts`) ; petite icône des notifications Android redessinée.
  Aucun plugin natif touché : ni `versionCode` ni `native-compat.json` à changer (les icônes
  natives n'arriveront qu'avec la prochaine APK ; la PWA les a tout de suite).
- `brand.test.ts` (10 tests) : copies à jour, mêmes couleurs que la charte, zone sûre, durée
  de l'animation ≤ 1 s, coupée en mouvement réduit, à l'impression et en natif.

**Écran de lancement** (`app.html`, CSS seul, 0,6 s) : traits de vitesse, le fût arrive en
glissant, les branches claquent, le point d'articulation rebondit, puis le logo file vers la
droite pendant que le voile s'efface. Il est dans le HTML : il s'affiche dès la première
image, avant le JavaScript, et l'app se charge dessous (`pointer-events: none`, rien
n'attend la fin). Une fois par lancement (mémoire de session), jamais si « réduire les
animations », à l'impression ni dans l'app native (qui a son écran de démarrage).
`aria-hidden`, retiré de la page après 0,9 s. Images : `docs/captures/lancement.gif` et
`lancement-images.png`.

**Écran d'accueil** : page de connexion avec logo + nom en italique, phrase en tutoiement
(« Tes exercices de rééducation, pas à pas, suivis par ton kiné. »), trait orange en
diagonale, bouton « Se connecter » de 64 px ; barres patient et kiné avec le logo.
Captures avant/après téléphone et tablette : `docs/captures/logo-accueil-avant-apres-*.jpg`.

**Défauts trouvés en rejouant l'audit en clair, corrigés** : depuis la charte Club, les barres
de navigation sont anthracite dans les deux thèmes, mais en clair leurs liens (« Historique »,
« Bibliothèque »), le choix des couleurs et « Se déconnecter » étaient en texte foncé, donc
invisibles. Classe `.on-nav` (app.css) : la barre prend la palette sombre dans les deux thèmes.
Aussi : « Dernières saisies » (fiche patient, activité) à 22 px de haut → 48 px.

**Temps d'ouverture (A5, 3G rapide + processeur ×4, médiane de 3)** : page de connexion
4,57 s avant, 4,55 s après. Un premier essai avec un composant Svelte pour le logo donnait
5,07 s (deux fichiers de plus, au-delà des 6 connexions simultanées du navigateur) : le logo
est donc une simple image `/favicon.svg`. En plus, l'écran n'est plus vide pendant le
chargement : le logo apparaît avec la première image (≈ 0,7 s).

**Vérifié** : audit d'accessibilité 21 écrans, 0 défaut en clair et en sombre ; check, test
(2148), test:rules (148), lint, build, build natif.
**Non vérifié** : icônes et écran de démarrage sur un vrai téléphone (pas d'APK pour
l'instant) ; installation de la PWA sur l'écran d'accueil d'Android (à regarder par Nathan).

## 18/12/2026 — Fusion dans `main` : logo et écran de lancement (D1)

- Fusion `--no-ff` faba818 (rien de nouveau sur `origin/main` avant). Vérifié sur le résultat :
  check, test (2148), test:rules (148), lint, build, build natif. Mise en ligne par la mise à
  jour automatique du VPS (15 min) ; non vérifiée d'ici (session cloud, pas d'accès au VPS).

## 18/12/2026 — Programmes modèles (D2), lot 1 : format, écrans et 5 modèles (pilote)

**Cadre (règle 3)** : le kiné ouvre « Modèles » (menu kiné, ou « Partir d'un modèle » sur la
fiche d'un patient sans programme), choisit un modèle, choisit le patient, et le modèle remplit
le **brouillon** d'un nouveau programme. Rien n'est enregistré avant « Enregistrer » ; la copie
est **inactive** par défaut (le programme en cours du patient n'est jamais désactivé sans que le
kiné coche « Programme actif ») ; les exercices d'un seul côté doivent être réglés par le kiné
(« — à choisir — », enregistrement refusé sinon). La liste n'est ni triée ni filtrée selon le
patient : l'app ne propose jamais un modèle à partir d'un diagnostic.

- **Collection `program_templates`** (migration 1797060000) : slug, titre, situation, catégorie,
  résumé, objectif, séances/semaine, durée, exercices (JSON : slug de la fiche, dosage, côté,
  paliers par semaine), drapeaux rouges, notes pour le kiné, « absent de la bibliothèque »,
  sources, statut `a_valider`. Lecture : kinés seulement ; écriture : personne depuis l'app
  (contenu du seed, relu par Nathan). Aucun lien vers un patient ou un programme. 3 tests de
  règles (lecture kiné, refus patient/visiteur ; aucune écriture ; aucun champ patient).
- **Paliers** : un modèle peut prévoir « semaine 3 : 3 × 12 ». À l'enregistrement, ils deviennent
  des paliers B7 (date = début + 7 × (semaine − 1)), dans la même transaction, seulement pour
  les exercices gardés, et seulement si la case (cochée par défaut, liste visible) est laissée.
  Ce sont des rappels pour le kiné, jamais appliqués d'eux-mêmes.
- Logique pure `program-templates.ts` + `program-draft.ts` (`needsSide`, `newStages`) ;
  contenu `scripts/program-templates/` (lots), cohérence testée : exercices existants, bornes,
  paliers dans la durée, **sources = références vérifiées de refs.js uniquement**.
- Écrans : liste avec recherche et catégorie, aperçu (exercices, paliers, drapeaux rouges,
  notes, sources), brouillon pré-rempli ; audit A4 rejoué : 24 écrans, 0 défaut en clair et
  en sombre. Captures `docs/captures/modeles-*.jpg`. Parcours vérifié dans le navigateur :
  copie PTG pour Rose → 6 refus « côté », puis enregistrement → nouveau programme inactif,
  8 exercices, 3 paliers datés ; le programme actif de Rose inchangé.
- Relecture : `docs/relecture/modeles.html` (`npm run make:templates-review`), lien depuis le
  sommaire du cahier B4. Seed : 5 modèles.
- « Programmes précédents » de la fiche patient renommé « Autres programmes, inactifs » (une
  copie de modèle pas encore activée n'est pas un programme « précédent »).

**Choix des 30 situations** (sources de fréquence vérifiées en ligne le 18/12, dans
`scripts/program-templates/frequency.js`) : Cieza et al., Lancet 2021 (GBD 2019 : 2,41 milliards
de personnes ayant besoin de rééducation ; troubles musculo-squelettiques en tête, lombalgie
d'abord) ; DREES 2023 (rééducation ostéo-articulaire = 62,5 % des honoraires des kinés en 2022,
davantage chez les âgés) ; avis HAS sur les référentiels de l'Assurance maladie (PTH, PTG,
coiffe, LCA, canal carpien, entorses de cheville, méniscectomie, lombalgie : situations choisies
pour leur volume d'actes). **Limite honnête** : aucune source publique trouvée ne classe les
actes de kiné libéral par pathologie ; la liste combine ces trois sources et le jugement du
pilote, à revoir par Nathan.

| #     | Situation                                                                                                                                | Catégorie        | Lot |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | --- |
| 1     | Lombalgie commune                                                                                                                        | Rachis           | 1   |
| 2     | Gonarthrose                                                                                                                              | Membre inférieur | 1   |
| 3     | Prothèse totale de genou                                                                                                                 | Post-opératoire  | 1   |
| 4     | Entorse latérale de cheville                                                                                                             | Membre inférieur | 1   |
| 5     | Prévention des chutes (Otago)                                                                                                            | Gériatrie        | 1   |
| 6-10  | Lombalgie chronique, cervicalgie, coxarthrose, prothèse totale de hanche, douleur d'épaule non opérée (coiffe)                           |                  | 2   |
| 11-15 | Syndrome fémoro-patellaire, tendinopathie d'Achille, fasciite plantaire, ligamentoplastie du LCA, épicondylalgie latérale                |                  | 3   |
| 16-20 | Capsulite rétractile, réparation de la coiffe (phase secondaire), méniscectomie, canal carpien, fracture du poignet après immobilisation |                  | 4   |
| 21-25 | BPCO (réhabilitation à domicile), réadaptation cardiaque, insuffisance cardiaque stable, AVC (phase chronique), maladie de Parkinson     |                  | 5   |
| 26-30 | Céphalée cervicogène, tendinopathie patellaire, douleur latérale de hanche, arthrose de la main (rhizarthrose), sarcopénie / fragilité   |                  | 6   |

**Non couvert, dit plutôt qu'inventé** : rééducation pelvi-périnéale (aucune fiche d'exercice
du plancher pelvien dans la bibliothèque) ; neurologie et gériatrie seulement en partie
(aucune fiche de motricité fine, de double tâche, ni de transferts au lit).

**Vérifié** : check, test (2160), test:rules (152), lint, build, build natif ; audit A4
24 écrans clair/sombre. **Non vérifié** : relecture clinique (Nathan).

## 18/12/2026 — D2 Programmes modèles, lot 2 (5 modèles, total 10)

- Ajoutés (`scripts/program-templates/lot2.js`) : **lombalgie chronique** (HAS 2019 et fiche
  2024, APTA 2021), **cervicalgie** (APTA 2017, Jull 2002), **coxarthrose** (APTA 2017/2025,
  ACR 2019), **prothèse totale de hanche** (NICE NG157 2020), **épaule douloureuse non opérée**
  (guide néerlandais Diercks 2014, études EMG Reinold 2004 / Escamilla 2009).
- 4 références nouvelles dans `refs.js`, vérifiées par recherche web (notice PubMed ou page
  officielle) : diercks2014, nice2020, hasCoiffe2008, hasLca2008 (les deux dernières pour les
  lots 3 et 4).
- Décision : pour la PTH, le modèle ne fixe **aucune** précaution de mouvement (elles dépendent
  de la voie d'abord) ; le drapeau rouge et la note kiné rappellent que celles du chirurgien
  priment. Le côté opéré reste « à choisir » : le kiné doit le régler avant d'enregistrer.
- Exercices manquants notés dans chaque modèle (vélo, aquagym, escaliers avec canne, transferts).
- Vérifié : check, test (2160), test:rules (152), lint, build, build natif. Relecture
  `docs/relecture/modeles.html` régénérée (10 modèles), seed rejoué. Non vérifié : relecture
  clinique (Nathan).

## 18/12/2026 — D2 Programmes modèles, lot 3 (5 modèles, total 15)

- Ajoutés (`scripts/program-templates/lot3.js`) : **douleur fémoro-patellaire** (APTA 2019 :
  hanche + genou), **tendinopathie d'Achille** (APTA 2024, protocole d'Alfredson 1998),
  **fasciite plantaire** (APTA 2023), **ligamentoplastie du LCA, semaines 2 à 12** (KNGF 2016,
  HAS 2008), **épicondylalgie latérale** (APTA 2022, Tyler 2010).
- Décisions : Alfredson prévoit deux séances par jour ; le format d'un programme compte des
  séances par semaine, donc le modèle dit 7/semaine et la note kiné explique la deuxième
  séance du jour (pas de champ inventé). Pour le LCA, le quadriceps en chaîne ouverte (90°-45°
  dès la semaine 4 selon KNGF) n'est **pas** mis dans le modèle : il dépend de la greffe et du
  chirurgien, la note dit au kiné comment l'ajouter. Fasciite : le renforcement est présenté
  avec un niveau de preuve plus faible que les étirements.
- Vérifié : check, test (2160), test:rules (152), lint, build, build natif ; relecture
  régénérée (15 modèles), seed rejoué. Non vérifié : relecture clinique (Nathan).

## 18/12/2026 — D2 Programmes modèles, lot 4 (5 modèles, total 20)

- Ajoutés (`scripts/program-templates/lot4.js`) : **capsulite rétractile** (APTA 2013),
  **coiffe opérée, phase de mobilisation** (HAS 2008, Long 2010), **méniscectomie partielle**
  (APTA 2018), **canal carpien non opéré** (APTA 2019, Cochrane 2012), **fracture du poignet
  après immobilisation** (APTA 2024).
- 3 références nouvelles vérifiées par recherche web : logerstedt2018 (PMID 29385940),
  mehta2024 (doi 10.2519/jospt.2024.0301), page2012 (PMID 22696387).
- Décisions : coiffe opérée **sans aucun renforcement** (il dépend du chirurgien, la note dit
  quand et quoi ajouter) ; canal carpien : le modèle dit honnêtement que les exercices de
  glissement ont des preuves faibles et que l'orthèse de nuit est la mesure principale (pas de
  fiche) ; poignet : extension avec poids « à vide » au départ, poids léger au palier de la
  semaine 5, à décaler selon la consolidation. Méniscectomie : la suture méniscale est exclue
  (autre programme).
- Vérifié : check, test (2160), test:rules (152), lint, build, build natif ; relecture
  régénérée (20 modèles), seed rejoué. Non vérifié : relecture clinique (Nathan).

## 18/12/2026 — D2 Programmes modèles, lot 5 (5 modèles, total 25) : réentraînement à l'effort

- Ajoutés (`scripts/program-templates/lot5.js`) : **BPCO à domicile** (ATS/ERS 2013, HAS 2014
  et 2019), **maladie coronaire, entretien après réadaptation** (EAPC, Ambrosetti 2021),
  **insuffisance cardiaque stable** (EAPC 2021), **AVC phase chronique** (HAS 2022),
  **Parkinson** (APTA, Osborne 2022).
- 3 références nouvelles vérifiées par recherche web : ambrosetti2021 (doi
  10.1177/2047487320913379), osborne2022 (PMID 34963139), hasAvc2022 (HAS p_3150692).
- Décision importante (règle 3) : **aucun seuil d'effort, de FC, d'essoufflement ni de
  saturation dans un modèle**. La note kiné de chaque modèle cardio-respiratoire rappelle de
  régler ces suivis et seuils après la copie, pour ce patient (FC cible = épreuve d'effort et
  cardiologue). Les modèles ne demandent l'activation d'aucun suivi.
- Correction de format : une valeur absente d'un palier reprend celle de l'exercice
  (`normalizeItem`). Avant, un palier qui ne donnait que les séries remettait à vide la charge
  ou le maintien de l'exercice (ex. « soulevé de terre » du lot 2 : la charge disparaissait
  au palier). 2 tests ajoutés.
- Vérifié : check, test (2162), test:rules (152), lint, build, build natif ; relecture
  régénérée (25 modèles), seed rejoué. Non vérifié : relecture clinique (Nathan).

## 18/12/2026 — D2 Programmes modèles, lot 6 : les 30 sont écrits (à relire par Nathan)

- Ajoutés (`scripts/program-templates/lot6.js`) : **céphalée cervicogène** (Jull 2002, APTA
  2017), **tendinopathie patellaire** (Rio 2015), **douleur latérale de hanche** (essai LEAP,
  Mellor 2018), **rhizarthrose / arthrose de la main** (EULAR 2018), **fragilité et
  sarcopénie** (ICFSR, Izquierdo 2021 ; Cochrane 2019).
- 2 références nouvelles vérifiées par recherche web : mellor2018 (PMID 29720374),
  izquierdo2021 (PMID 34409961). Au total 14 références ajoutées pour les modèles, toutes
  avec un lien PubMed, DOI ou page officielle.
- Test : la bibliothèque compte exactement 30 modèles (`program-templates.test.ts`).
- Exercices qui manquent (relevés dans les modèles, pour enrichir la bibliothèque) : vélo
  d'appartement (5 modèles), sauts et course (3), squat sur plan incliné, isométrique
  d'abduction de hanche, pied court, double tâche, transferts et escaliers avec canne,
  plancher pelvien (aucun modèle pelvi-périnéal possible).
- Vérifié : check, test (2162), test:rules (152), lint, build, build natif ; audit A4
  24 écrans, 0 défaut en clair et en sombre ; relecture régénérée (30 modèles) ; seed rejoué.
  **Non vérifié : relecture clinique, à faire par Nathan** (`docs/relecture/modeles.html`).

## 19/12/2026 — Écran de lancement allongé (demande de Nathan)

- Demande de Nathan (19/12 au matin) : « Super animation, il faudrait la voir un peu plus
  longtemps, sinon pas trop d'intérêt ». Décision : 1,85 s au total (règle « ≤ 1 s » remplacée
  par « ≤ 2 s », CLAUDE.md et `brand.test.ts`). Mêmes gestes, plus amples : glissé du logo de
  5 rem, traînées plus longues, barre puis chevron puis point (rebond) ; le nom « KinéSuivi »
  arrive à 0,55 s ; tenue du logo complet de 0,9 à 1,45 s ; sortie penchée vers la droite et
  fondu jusqu'à 1,85 s. Filet de sécurité : retiré à 2,5 s quoi qu'il arrive.
- Toujours rien de bloqué : l'app se charge dessous ; un toucher, un clic ou une touche fait
  disparaître l'écran aussitôt. Décision : **le toucher qui fait passer l'animation n'active
  rien dessous** (sinon on appuierait à l'aveugle sur un bouton caché) ; le clic suivant est
  reçu normalement. Entrée, Échap et Espace font passer sans valider le formulaire. Le retrait
  est désormais fait par le script en ligne d'`app.html` (le minuteur du layout est supprimé) ;
  mouvement réduit détecté aussi en JS (aucun écouteur posé).
- Vérifié dans le navigateur (Playwright, script de la session) : toucher à 0,3 s → écran
  retiré, 0 clic transmis, clic suivant reçu (champ focalisé) ; Entrée → retiré, formulaire non
  envoyé ; fin seule à 2 s ; rechargement dans la session → pas d'animation ; mouvement réduit →
  coupé. Mesure A5 (3G rapide, CPU ×4, médiane de 3) : connexion affichée à 4,54 s (4,55 s
  avant) : inchangé. Audit A4 : 24 écrans, 0 défaut en clair et en sombre. Images :
  `docs/captures/lancement-images.png`, `docs/captures/lancement.gif`.
- Travail C9 en cours mis de côté sur la branche `c9-recalage` (pas mélangé), repris ensuite.

## 19/12/2026 — C9 (partiel) : clips recalés, 45 → 26 défauts graves

- Lu d'abord `origin/c2-defauts-graves` (d810a4d, 2c31929, 90515ed, 75fe4b9). Constat : elle
  part de 6224b22, AVANT la fusion des corrections C2/C3/C5 dans main ; ses lots 1 et 2
  (243 → 180) sont dépassés par main (45). Repris, adapté à main : (1) dans
  `clip-builder.ts`, les extrémités bloquées sont replacées APRÈS la mise au sol à chaque image
  (`applyLocks`, 90515ed) : les mains posées sur le dossier ne montent plus avec le corps ;
  (2) l'aide `withHandsOn` (75fe4b9), appliquée aux deux montées sur la pointe des pieds.
  Essayé puis **abandonné** : les longueurs de jambe MPFB dans `legTo` (d810a4d) — sur main,
  4 défauts en moins mais 8 nouveaux (marche genoux hauts, équilibre yeux fermés) et d'autres
  fonctions de common.ts gardent les anciennes mesures ; à refaire en une fois (idée C9b).
- Corrigés à la place, clip par clip : chevilles des fentes et des montées de marche placées
  par l'IK du vrai corps (`lock` + `free`, cible calculée comme avant) — l'avant du pied
  arrière d'une fente ne décolle plus de 4 cm, un pied ne glisse plus de 18 cm sur la marche ;
  pieds fixés au sol dans les deux soulevés de terre ; bras écartés de 14° (enroulements
  d'épaules) et départ à 10° (ouverture thoracique) pour que les mains ne frottent plus
  l'assise ; chaise du pendulaire décalée de 6 cm (la main qui tourne la frôlait).
- Aucun seuil du contrôle relâché ; `known-grave-defects.json` raccourci (45 → 26), 0 défaut
  nouveau. Restent : posture de l'enfant (10), poignets à 90° en quadrupédie (6 : appui
  réel sur la paume, voir question à Nathan dans le backlog), genoux vers la poitrine
  (5), table de glissement d'épaule (2), ischios assis (2), montées de genoux assis (2),
  bras croisé (1).
- Vérification à l'image : 14 vignettes refaites dans le vrai lecteur, planche avant/après
  `docs/captures/c9-avant-apres.jpg` (regardée : mains sur le dossier, chaise du pendulaire,
  fentes et marches correctes ; rien qui flotte à l'œil sur ces images fixes). `make:clips`
  relancé, cahier B4 régénéré.
- Suite le 19/12 : coudes des deux montées sur la pointe des pieds fléchis à 25° (au lieu de
  10°) — avec les mains bloquées sur le dossier, le bras presque tendu ne suivait plus la
  montée (test « appuis en place » à 1,53 cm pour 1,5 cm toléré : corrigé, pas de seuil
  touché). Vignettes refaites (regardées : mains posées sur le dossier, coudes souples).
  Cahier B4 régénéré en entier (148 fiches animées). 26 défauts graves, 0 nouveau.

## 19/12/2026 — Graphisme du lecteur : 2 essais de rendu (non fusionnés)

- Branche `lecteur-rendus` (jamais fusionnée) : A « salle claire » (78c8e9a : murs, sol et
  fond gris clair) et B « contour orange » (ffe168e : contre-jour à la couleur d'accent, salle
  plus sombre). Planche `docs/captures/lecteur-rendus.jpg` (squat et fente, même instant).
- Lecture honnête : A rend la pièce plus « hôpital », mais le personnage gris se détache
  MOINS du fond (mauvais pour les malvoyants) ; B dessine un liseré chaud sur l'épaule et la
  tête, mais la lumière orange teinte aussi le sol en brun : gain faible. Avis du pilote :
  garder la salle actuelle ; si Nathan veut un contour, le faire par un vrai trait de
  silhouette (post-traitement) plutôt que par une lumière colorée. À trancher par Nathan.

## 19/12/2026 — C9c : décision de Nathan « borne en charge », source pas encore trouvée

- Décision de Nathan (19/12) : poignet en appui sur la paume (quadrupédie, autres appuis
  mains à plat) = borne « en charge » d'environ 90° avec une source vérifiée en ligne ; 70°
  gardé pour le poignet libre ; les mains ne sont PAS avancées.
- Recherche faite (5 recherches web) : aucune étude humaine trouvée dont la VALEUR d'extension
  du poignet en appui soit lisible et vérifiable depuis ici. Pistes trouvées, non utilisables
  en l'état : Polovinets, Wolf, Wollstein, J Hand Ther 2018;31(3):322-30 (pompes poignet en
  hyperextension vs neutre, PMID 28684196) — le résumé ne donne pas l'angle ; McLaren et al.
  2015 (gymnastes, flip arrière, angle moyen de 95° à l'impact) — la convention de mesure n'est
  pas claire dans le résumé et il s'agit d'un impact, pas d'un appui tenu. Les sites qui disent
  « 90° en appui » sont des blogs, pas des sources.
- Décision du pilote : **la borne n'est pas ajoutée sans source vérifiée** (règle
  d'honnêteté) ; `known-grave-defects.json` inchangé ; C9c reste bloqué. Ce qui débloquerait :
  autoriser l'accès réseau à pmc.ncbi.nlm.nih.gov et pubmed.ncbi.nlm.nih.gov (texte intégral
  de ces articles), ou une référence que Nathan connaît (cours, goniométrie en charge).

## 19/12/2026 — C14 Contenu de référence synchronisé à chaque mise en ligne (priorité de Nathan)

- Constat de Nathan : « Pas de possibilité de voir les différents modèles » dans l'app en
  ligne. Cause : modèles, fiches de la bibliothèque, clips, vignettes et dosages n'entraient en
  base QUE par le seed, que la mise à jour automatique ne lance jamais (et ne doit pas lancer :
  il remet aussi les comptes et les patients de démo).
- Choix : **paquet livré avec la version + hook au démarrage** plutôt qu'une étape de script
  avec un compte de service. Raisons : aucun mot de passe admin à stocker sur le VPS ; même
  chemin pour `vps.sh deploy` et la mise à jour automatique ; écriture directe en base dans le
  processus PocketBase (aucun envoi HTTP de 15 Mo, aucune limite de débit) ; le retour arrière
  d'`apply-release.sh` couvre tout (copie `pre-deploy` faite AVANT le démarrage).
  - `deploy/pack-release.sh` fabrique `pb_content/` (`scripts/make-reference-content.js` :
    `manifest.json` + `files/<slug>.glb|.jpg`, 156 exercices, 30 modèles, 296 fichiers,
    13 Mo par version). Sur le VPS, c'est root qui le lance sur SA copie du dépôt avec le Node
    épinglé (jamais le résultat du build) ; rien de plus en mémoire pendant le build.
  - `pb_hooks/reference_content.pb.js` (onBootstrap) : PocketBase ne lance les migrations
    qu'APRÈS ce hook (vérifié : « no rows » sur une base neuve) → le hook lance d'abord
    `runAllMigrations()` (le passage de PocketBase ne trouve ensuite rien à faire ; une
    migration en échec empêche le démarrage exactement comme avant). Une erreur de
    synchronisation n'empêche jamais le démarrage : journal + nouvel essai au démarrage suivant.
  - Valeurs communes au seed et au paquet : `scripts/reference-content.js`.
- Règles (décisions pures `pb_hooks/lib/reference-sync-rules.js`, mémoire `reference_sync`,
  admin seulement) :
  - écrit seulement `exercises`, `exercise_dosages`, `program_templates`, fiche par fiche,
    retrouvée par slug (dosage : par exercice) ; **jamais de suppression** ;
  - champs de référence seulement (texte, zones, type, niveau, matériel, muscles, sources ;
    clip et vignette) ; jamais `status`, `validated_by`, `default_view`, `easier`/`harder`,
    `author` (choix du kiné) ;
  - **fiche modifiée par un kiné** depuis la dernière synchronisation (empreinte des champs ou
    nom du fichier différent) ou **validée** : plus jamais écrasée, listée « gardée » ;
  - première synchronisation d'une base (pas de mémoire) : seules les fiches du seed
    (identifiant `seed…`) restées « à valider » sont reprises — limite connue : une fiche de la
    bibliothèque modifiée par un kiné AVANT cette version est remise au texte du dépôt (données
    fictives, copie `pre-deploy` disponible) ; repère de dosage : suit son exercice (ceux de la
    migration A1 ont un identifiant aléatoire : trouvé par l'essai à blanc, corrigé) ;
  - empreinte du paquet : rien à faire au redémarrage s'il n'a pas changé ;
  - le seed retrouve désormais les fiches par slug (aucun doublon) et efface la mémoire de la
    synchronisation (sinon ses fiches passeraient pour des fiches de kiné).
- Vérifié : 20 tests purs (`reference-sync-rules.test.ts`, dont accord des champs entre le
  paquet et le serveur) ; essai réel dans PocketBase (`tests/rules/reference-sync.test.ts`,
  4 tests : contenu remis à jour sur une base de démo existante, modèle validé gardé, modèle et
  dosage absents créés, AUCUNE donnée de kiné ou de patient modifiée (12 collections, date de
  modification de chaque enregistrement), redémarrage sans écriture, fiche modifiée par un
  kiné gardée et l'autre mise à jour avec son nouveau clip, seed relancé sans doublon) ; grille
  de règles `reference_sync` ; `pack-release.sh` (archive avec le paquet, pas d'archive si Node
  échoue) ; **essai à blanc complet** `sudo bash deploy/dry-run-auto-update.sh --from 85fd164`
  (base, hooks et seed de la version du 12/12, vrai build, vrai apply-release) : 30 modèles
  créés, 148 fiches mises à jour (clips corrigés compris), 164 inchangées, 0 gardée, 0 erreur ;
  2e passage : rien à faire.
- En attendant que la version arrive en ligne, Nathan peut lancer `bash scripts/vps.sh seed`
  (ce qu'il écrase : `docs/DEPLOIEMENT.md`, section 5).

## 19/12/2026 — C6 : corps qui flotte et geste parasite détectés par le contrôle

- Deux nouveaux contrôles dans `viewer/qc/clip-qc.ts` :
  - **corps qui flotte** (`flotte`) : à chaque image, le point le plus bas du corps entier doit
    toucher le sol ou le matériel (aucun exercice de la bibliothèque ne saute ; vérifié : aucun
    clip actuel n'est signalé) ; et, par clip, les os déclarés dans `spec.qc.contacts` doivent
    toucher, à chaque image, le sol ou le matériel (`on: 'support'`) ou une partie du corps
    (`on: 'body'`, `targets` = le ventre…). Seuils : ceux de la pénétration (1,5 cm modéré,
    3 cm grave) ;
  - **geste parasite** (`parasite`) : les articulations déclarées dans `spec.qc.still` ne
    s'éloignent pas de leur position de départ de plus de `tolerance` (modéré), du double
    (grave).
  - Les repères sont des EXCEPTIONS écrites à la main, avec leur raison, listées dans le
    rapport comme les autres : le contrôle ne devine pas ce qui doit toucher.
- Critère de fin vérifié (`viewer/qc/c6-floating.test.ts`) : les anciennes versions des clips
  corrigés à l'image en C2 bis (tirées de l'historique Git, gardées dans `qc/fixtures-c6/`,
  250 ko) sont signalées en **grave** : livre ouvert (cuisse du dessous à 28 cm du tapis),
  bascule du bassin (mains à distance du ventre), transfert de poids (mains 7,3 cm au-dessus du
  dossier), talon-fesse debout et étirement du quadriceps debout (genou qui part de 21 et
  26 cm) ; les versions actuelles n'ont aucun grave de ce type.
- **Deux défauts encore présents** trouvés par ces repères (et visibles sur les vignettes
  regardées) :
  - transfert de poids : mains 5,6 cm au-dessus et en avant de la barre du dossier (la chaise de
    C2 bis avait été calée avant le corps MPFB). Chaise recalée comme `chairUnderHand` (barre
    18 cm vers le patient, haut 3,5 cm sous le poignet) : mains posées, seul reste un glissement
    modéré de 1,2 cm quand le poids passe sur les talons ;
  - livre ouvert : le corps reposait sur le seul bras du dessous, jambe du dessous 3 à 5 cm
    au-dessus du tapis ; cuisses rapprochées du sol de 6° : hanche, jambe, bras et main du
    dessous au contact (< 1,5 cm). Repère sur la cuisse et non sur le bassin : la forme du
    bassin du mannequin de contrôle est plus étroite que les hanches. Vérification à l'image :
    hanche sur le tapis ; le contact des jambes ne se juge pas bien à l'œil sous ces angles
    (le chiffre fait foi ici).
- Restent en **modéré** (dans le rapport) : mains à 2,8 cm du ventre (bascule du bassin : forme
  du ventre du mannequin de contrôle plus plate que l'avatar, à regarder), genou qui avance de
  7 cm au début du talon-fesse (5 cm tolérés).
- Clips refaits (`make:clips` : 2 fichiers changent), vignettes et cahier B4 de ces 2 fiches
  refaits (`make-review-sheet.mjs --only=…`, nouvelle option : les pages sont refaites en
  entier, seules ces fiches sont recapturées). `qc:clips` : 26 défauts graves, 0 nouveau.
- Vu en passant : `npm run seed` relancé un autre jour sur la même base échoue sur
  `daily_activities` (jour déjà pris par une autre ligne de démo) ; noté au backlog (C15).

## 19/12/2026 — C9c débloquée : borne « en charge » du poignet, sourcée

- Accès à PubMed et PMC ouvert par Nathan. PubMed répond par une page anti-robot ; les pages
  d'articles PMC aussi (reCAPTCHA) ; le service OAI de PMC (`pmc.ncbi.nlm.nih.gov/api/oai`)
  donne les résumés, et le texte intégral des articles en accès libre.
- Source retenue (texte intégral relu, tableau 1) : **Mullerpatan RP et al., Kinematics of
  Suryanamaskar Using Three-Dimensional Motion Capture, Int J Yoga 2019;12(2):124-31,
  doi:10.4103/ijoy.IJOY_26_18, PMID 31143020, PMC6521759** — capture 3D (Vicon, 10 pratiquants
  de yoga entraînés) : extension du poignet **85,4° ± 13,4° (61,6° à 105°)** dans la posture
  « huit points » (Ashtanganamaskara), paumes à plat au sol sous les épaules ; 66,5° ± 44,2°
  en posture du cobra. Écartées : Polovinets 2018 (pas d'angle dans le résumé), l'étude IRM de
  la douleur dorsale du poignet en appui (J Wrist Surg 2017, PMC5658215 : aucune mesure
  d'angle), McLaren 2015 (impact, pas appui tenu).
- Décision : borne « en charge » de l'extension du poignet = **85°** (la moyenne mesurée), avec
  la marge de mesure habituelle (5°) : grave seulement au-delà de 90°, ce qui rejoint le
  « environ 90° » de Nathan. 70° reste la borne du poignet libre. Limite à relire par Nathan :
  sujets entraînés et souples, petit effectif. `joint-limits.ts` (SOURCE.mullerpatan2019,
  `WEIGHT_BEARING_WRIST_EXTENSION`), référence aussi dans `scripts/exercises/refs.js`.
- Ce que la borne seule ne suffisait pas à régler : pour le contrôle, les paumes du dos rond /
  dos creux et de la quadrupédie restaient **2,3 cm au-dessus du tapis** (mesuré avec les
  repères de C6), donc le poignet n'était jamais « en charge » et gardait la borne de 70°.
  Corrigé en basculant le corps de 3° vers l'avant (les épaules descendent, les paumes se
  posent) ; les mains ne sont PAS avancées. Vu à l'image : paumes à plat, épaules au-dessus des
  mains.
- Le poignet mesure 90,00000000000003° : un défaut « grave » par bruit de calcul. Le contrôle
  compare maintenant le dépassement arrondi au dixième de degré (aucun autre défaut n'a changé :
  26 − 4 = 22).
- Résultat : 4 défauts graves retirés de `known-grave-defects.json` (extension du poignet,
  gauche et droit, des deux clips) ; `qc:clips` : 22 défauts graves, 0 nouveau. Clips, vignettes
  et cahier B4 de ces 2 fiches refaits.
- Fusionné dans `main` (0f39f25) après check (0 erreur), test (2196), test:rules (157), lint,
  build et build natif verts sur le résultat de la fusion.

## 20/12/2026 — Mise en ligne bloquée depuis C14 : cause trouvée et reproduite, corrigée

- Constat (coordinateur, lecture du site public) : `version.json` toujours en 12be523 (19/12,
  08:20 UTC) ; C14, C6 et C9c jamais en ligne, donc aucun modèle visible pour Nathan.
- Hypothèse examinée d'abord : la synchro du contenu (dans `onBootstrap`, avant que le serveur
  réponde) trop lente pour les 40 s d'`apply-release.sh`. Mesurée : base de 85fd164 seedée,
  PocketBase sur un cœur saturé par un autre processus → `/api/health` en 1,5 s, synchro
  comprise. Pas la cause (à elle seule).
- **Cause trouvée** : la mise à jour automatique lance le `pack-release.sh` du NOUVEAU commit,
  mais avec l'`auto-update.sh` DÉJÀ installé dans `/opt/kine-app/bin` (celui de 12be523 : les
  scripts ne sont remplacés que par une mise en ligne réussie). Celui-là ne donne pas
  `KINE_NODE` ; root, sous systemd, n'a pas de `node` dans son PATH (le Node épinglé n'est
  donné qu'à l'utilisateur de build) → `node: command not found`, « Échec de l'assemblage »,
  commit abandonné au 2e essai ; de même pour chaque commit suivant. Mon essai à blanc du 19/12
  ne l'avait pas vu : il installait les scripts du commit essayé et gardait le Node de l'essai
  dans le PATH.
- **Reproduit** avec l'essai à blanc complété (`--installed 12be523` : scripts en place comme
  sur le VPS, PATH de systemd sans Node ; `--slow` ; base de 12be523) sur 0f39f25 :
  `pack-release.sh: line 39: node: command not found` → « Échec de l'assemblage — essai 1/2 ».
  Sans les journaux du VPS je ne peux pas prouver que c'est la même ligne là-bas ; Nathan peut le
  voir avec `bash scripts/vps.sh auto-update-status` (attendu : « Échec de l'assemblage »).
- **Correctifs** :
  1. `deploy/pack-release.sh` trouve seul son Node : `KINE_NODE`, sinon le Node épinglé
     `/opt/kine-app/updater/node-v<version de update-lib.sh>`, sinon `node` du PATH, sinon
     échec clair. Pris dans le dépôt : effectif dès le prochain passage du timer, avec l'ancien
     auto-update.sh. Tests : `deploy-scripts.test.ts` (appel comme l'ancien auto-update, sans
     Node nulle part).
  2. Par sécurité (demande du coordinateur), la synchro du contenu ne se fait plus pendant le
     démarrage : tâche planifiée (`cronAdd`, chaque minute) + route admin `POST
/api/kinesuivi/reference-sync` ; une seule à la fois ; décisions pures
     `syncRunDecision`/`memoryAfterSync` (`lib/reference-sync-rules.js`, 5 tests) : paquet déjà
     traité → une lecture de date par minute ; échec → retenté 15 min plus tard ou au
     redémarrage, jamais de retour arrière ; mémoire vide au redémarrage → reprise. Plus de
     `runAllMigrations()` dans le hook : PocketBase les lance lui-même. Test réel : le serveur
     répond AVANT toute synchro, puis la tâche planifiée synchronise (≈ 1 min d'attente).
  3. `apply-release.sh` : attente de 120 s (`KINE_HEALTH_WAIT`) au lieu de 40, pour les
     migrations sur un serveur lent.
- **Vérifié** : essai à blanc `--from 12be523 --installed 12be523 --slow` sur a46ac63 → Node
  épinglé trouvé, archive faite, « KinéSuivi répond » (serveur prêt en 1 s), synchro par la
  tâche planifiée à la minute suivante (3 s sur le cœur saturé : 148 fiches mises à jour, 0
  erreur), 30 modèles et 156 fiches en ligne, 2e passage « rien à faire ». Compteur d'échecs : par
  commit, remis à zéro pour un nouveau commit (test existant, repassé) : la fusion de ce
  correctif part donc en ligne seule au prochain passage du timer.
- Fusionné dans `main` (45cfaef) après check (0 erreur), test (2203), test:rules (158), lint,
  build et build natif verts sur le résultat de la fusion.

## 20/12/2026 — C9b : longueurs de jambe du vrai corps dans `legTo` et les aides de common.ts

- `clips/common.ts` : cuisse, jambe, écart et descente de la hanche, avant-pied lus dans
  `skeleton.ts` (÷ `bodyScale`) au lieu des mesures de l'ancien squelette (0,42 / 0,40 / 9 cm /
  5 cm) : `THIGH`, `SHIN`, `HIP_X`, `HIP_DROP` exportés ; `ANKLE_Y` et `STAND_PELVIS` en découlent
  (cheville debout 7,2 cm au lieu de 8). Mêmes valeurs dans `curlLeg`, `liftLeg`, la marche
  (`walkAnkle`, `walkLeg`) et `straightLift` (abduction / extension de hanche debout).
- Pivot de l'avant-pied (`heelRaise`) : décision prise à la mesure. L'os `ball` (5,1 cm sous la
  cheville) donnait une IK exacte mais un pied qui « roule » : le bout de la semelle (rigide, les
  orteils ne plient pas) descend sous l'os et touchait le sol pendant que le pied se déplaçait
  encore (4 à 5 cm de glissement dans les fentes). Retenu : le centre de la sphère avant du pied
  du mannequin de contrôle (3,4 cm sous la cheville, 11 cm devant), autour duquel la semelle
  garde la même hauteur. Essayé et écarté : 14 cm devant (+7 défauts graves).
- `peelOff` : le pied part à k = 0,32 (et non 0,25) et arrive à 0,82, bosse de 5 cm : avec le
  vrai pivot, la pointe n'était qu'à 0,5 cm du sol au départ du déplacement.
- Montées de marche : la marche (matériel et sol) est en mètres, le bassin et les chevilles en
  unité de clip : le pied se posait 2,3 cm DANS la marche (17 × 0,87). Hauteur passée en unité
  de clip (`STEP_RISE`).
- **Plus aucun `lock` de contournement** dans les fentes avant/arrière et les montées de marche
  (critère de C9b) : l'IK seule place les pieds.
- Contrôle : 22 défauts graves (0 nouveau, liste connue inchangée), modérés 199 → 180, sans défaut
  76 → 83 (fentes latérale et arrière, marche arrière, équilibres, portée avant…). Restent
  modérés : la fente avant (avant-pied arrière qui roule de 2,6 cm, pied rigide), la montée de
  côté (cheville à 22-23° de flexion dorsale en l'air).
- Vérification à l'image : 47 vignettes refaites dans le vrai lecteur, planches regardées
  (fentes, marches, squats, marche genoux hauts, étirement du quadriceps, équilibre, abduction et
  extension de hanche : pieds posés, jambe d'appui tendue, rien qui flotte). `make:clips`,
  vignettes, cahier B4 des 47 fiches refaits. Test de repères « jambe presque tendue » (abduction,
  extension) : il échouait à 31,8° tant que `straightLift` gardait l'ancienne jambe de 0,82 m.
- Fusionné dans `main` (2ac6473) après check (0 erreur), test (2203), test:rules (158), lint,
  build et build natif verts sur le résultat de la fusion. Branche `c9b-jambes` fusionnée.

## 20/12/2026 — C12 : échec de mise à jour visible dans l'espace kiné

- Choix : un fichier d'état écrit par `auto-update.sh` HORS des versions
  (`/opt/kine-app/status/update-status.json`, 0644 ; il survit au retour arrière d'apply-release),
  lu par une route réservée aux kinés (`GET /api/kinesuivi/update-status`,
  `pb_hooks/update_status.pb.js`). Pas dans `pb_public` : pas de fichier public de plus, et rien
  à recopier à chaque version. Pas de collection : `auto-update.sh` n'a pas d'accès à la base.
- Contenu : commits refusé et en ligne, essais / maximum, date UTC, **cause = code d'une liste
  fermée** (`build`, `assemblage`, `demarrage`, `preparation`, choisi par `public_cause` dans
  `update-lib.sh`) : jamais un chemin, un message brut ou une ligne de journal. Le serveur
  revérifie chaque champ (`lib/update-status-rules.js`) et ne renvoie que l'état résumé ; un
  commit refusé qui est en fait celui en ligne n'est pas montré. Fichier effacé après une mise à
  jour réussie.
- Bandeau sobre en tête de l'espace kiné (`UpdateStatusBanner.svelte`, phrases pures
  `update-status.ts`) : titre « La dernière mise à jour n'a pas pu être installée. », version en
  ligne, version refusée, date, cause, et ce qui va se passer (nouvel essai ou abandon). Icône +
  texte, `role="status"`, couleurs de `.notice-warn` (variables de la charte). Vu à l'image
  (mobile sombre, tablette claire) ; axe-core sur le bandeau : 0 défaut.
- Limite assumée (même raison que la panne du 19/12) : c'est l'`auto-update.sh` INSTALLÉ qui
  écrit l'état ; il ne le fait donc qu'une fois C12 en ligne. Jusque-là, rien ne s'affiche.
- Tests : `deploy-scripts.test.ts` (cause, JSON refusé si une valeur est inattendue, fichier
  écrit au 1er et 2e échec puis effacé après réussite, droits 0644), `update-status-rules.test.ts`,
  `update-status.test.ts`, `tests/rules/update-status.test.ts` (kiné lit, patient 403, visiteur
  401, champ en trop jamais renvoyé, fichier illisible → rien).
- Fusionné dans `main` (b00d828) : check 0 erreur, test 2211, test:rules 162, lint, build et
  build natif verts sur le résultat de la fusion.

## 20/12/2026 — C15 : seed relançable un autre jour sur la même base

- Cause : les jours du carnet d'activité de démo sont recalculés depuis la date du seed ; le
  lendemain, la ligne de démo n° 4 prenait le jour qu'occupait encore une autre ligne de démo →
  index unique (patient, jour, type) violé, seed arrêté.
- Correctif (`scripts/seed.js`) : les lignes de démo (`seedacti…`) sont effacées puis réécrites ;
  une ligne saisie par un patient sur le même jour est gardée (seules ses minutes reçoivent la
  valeur de démo). Rien d'autre n'est effacé.
- Test réel `tests/rules/seed-rerun.test.ts` (PocketBase à part) : seed le 18/12, saisie d'un
  patient, puis seed le 19 et le 20 : aucune erreur, aucun doublon, la saisie du patient est
  toujours là. Vérifié qu'il échoue sans le correctif (même erreur `validation_not_unique`).
- Fusionné dans `main` (90ddc72) : check 0 erreur, test 2211, test:rules 163, lint, build et
  build natif verts sur le résultat de la fusion.

## 20/12/2026 — A5b (première ouverture plus rapide) : essayé, aucun gain, abandonné

- Méthode A5 (Playwright hors dépôt, première visite sans service worker, 390 px, CPU ×4,
  « 3G rapide » 563 ms / 1,44 Mbit/s, médiane de 3), page de connexion jusqu'au champ e-mail.
  Mesurée aussi derrière un petit proxy **HTTP/2 + TLS** local : le site en ligne (PocketBase en
  HTTPS) sert en HTTP/2, alors que la mesure A5 passait par le HTTP/1.1 local (6 connexions,
  33 fichiers : d'où les 4,7 s).

  | Mesure (médiane de 3)                             | HTTP/1.1 | HTTP/2 |
  | ------------------------------------------------- | -------- | ------ |
  | Aujourd'hui                                       | 4,62 s   | 3,13 s |
  | + préchargement de tous les fichiers de démarrage | 5,57 s   | 3,19 s |
  | HTTP/2, réseau 3G seul (CPU normal)               |          | 2,96 s |
  | HTTP/2, CPU ×4 seul (réseau local)                |          | 0,81 s |

- Conclusion : le réseau (allers-retours) fait l'essentiel ; précharger les 22 fichiers du
  démarrage (liens `modulepreload` dans index.html) ne gagne rien en HTTP/2 et fait perdre
  0,9 s en HTTP/1.1 (les fichiers se disputent les 6 connexions). Rien n'est changé dans le
  code. Sur le site en ligne, l'ouverture est donc plutôt de l'ordre de 3,1 s que de 4,7 s.
  Piste restante, plus lourde (à ne reprendre que si un vrai téléphone le montre) : moins de
  fichiers au démarrage (regroupement des petits morceaux par Rolldown).

## 20/12/2026 — D3 (exercices qui manquaient aux programmes modèles), première partie

- Liste de départ = champ « missing » des 30 modèles. Choisi ce qui sert le plus de modèles
  avec une source vérifiable : **7 fiches** (statut « à valider »), dans
  `scripts/exercises/complements-d3.js`, chargé EN DERNIER (l'ordre fixe les identifiants du
  seed : les fiches et programmes de démo existants ne bougent pas).
  - `velo-appartement` (OMS 2020, Spruit 2013, Ambrosetti 2021, Kolasinski 2020) ;
  - `marche-double-tache` (**Strouwen 2017**, essai DUALITY, PMID 28440888 ; Osborne 2022) ;
  - `lever-rapide-chaise` (puissance, Izquierdo 2021 ; Jones 1999) ;
  - `pied-court` (**Wei 2022**, revue systématique PLoS One, PMID 35442981) ;
  - `abduction-hanche-isometrique-couche` (Mellor 2018, Rio 2015 : extrapolation dite) ;
  - `squat-declive-excentrique` (**Kongsgaard 2009**, PMID 19793213 ; protocole 25°, 3 × 15,
    2 fois par jour d'après les revues, méthode de l'article non relue : écrit « à vérifier ») ;
  - `abduction-pouce-elastique` (Kloppenburg 2019).
    Les trois nouvelles références ont été relues (résumé PubMed ou PMC) avant d'être ajoutées à
    `refs.js`. Les chiffres de dosage que je n'ai pas pu relire ont été retirés des fiches.
- **Sans animation** : aucun de ces gestes ne se fait proprement avec le moteur actuel sans
  nouveau matériel (vélo, planche inclinée) ou sans travail de détail (pied, pouce). Je n'ai pas
  voulu livrer un clip approximatif : fiches seules, clips notés en **D3b**.
- Matériel : migration `1797080000_equipment_more.js` ajoute `velo` (« Vélo d’appartement ») et
  `plan_incline` (« Plan incliné ») au champ `exercises.equipment` (types, libellés, test de la
  bibliothèque). Aucune règle d'accès ne change. Le contenu de référence en ligne arrive par la
  synchronisation (les migrations passent avant) ; aucun nouveau champ, `FIELDS` inchangé.
- **13 modèles complétés** : vélo dans gonarthrose, PTG (« seulement quand la flexion le
  permet »), coxarthrose, méniscectomie, BPCO, réadaptation cardiaque, insuffisance cardiaque
  (avec la note « autre choix que la marche : le kiné garde l'un ou l'autre ») ; double tâche
  dans Parkinson ; lever rapide dans sarcopénie ; pied court dans fasciite plantaire ; squat
  déclive dans tendinopathie rotulienne ; abduction statique dans douleur latérale de hanche ;
  abduction du pouce dans rhizarthrose. Champs « missing » mis à jour, références des fiches
  ajoutées aux sources des modèles concernés. Aucun seuil ajouté, rien d'automatique.
- Décisions : pas de double tâche dans AVC et sarcopénie (la source est dans la maladie de
  Parkinson) ; pas de sauts dans le modèle LCA (il couvre les semaines 2 à 12).
- Restent (D3b) : sauts et course, changements de direction, transferts, escalier avec canne,
  plancher pelvien, aquagym (hors domicile), muscles inspiratoires (matériel), clips des 7 fiches.
- Cahier des modèles régénéré (`npm run make:templates-review`). Cahier B4 des fiches non
  régénéré (il demande PocketBase + seed + captures) : à faire avec les clips en D3b.
- Comment tester : `npm run seed` puis, côté kiné, Bibliothèque → filtre matériel « Vélo
  d’appartement » ; Nouveau programme → modèle « Gonarthrose » : le vélo est dans le brouillon.
- Fusionné dans `main` (d1703f2) : check 0 erreur, test 2239, test:rules 163 (dont la vraie
  synchronisation du contenu de référence avec les 163 fiches et la nouvelle migration), lint,
  build et build natif verts sur le résultat de la fusion. En ligne au moment de la fusion :
  90ddc72 (C15, déployé à 21:02 UTC), donc C12 est en place sur le serveur.

## 20/12/2026 — C16 : affichage stable sur téléphone (« décalages et possibilités de mouvement »)

- Demande de Nathan : « il y a des décalages de l'affichage et des possibilités de mouvement sur
  l'appli ». Interprétation : sur téléphone, la page bouge alors qu'elle ne devrait pas.
- **Audit rejouable** `web/scripts/layout-audit.mjs` (`npm run audit:layout`, Playwright hors
  dépôt comme pour l'audit A4) : téléphones émulés en vrai mode mobile (`isMobile`, `hasTouch` :
  Chrome dézoome alors la page entière dès qu'un élément déborde, c'est le « décalage » vu sur
  un vrai téléphone). Patient : 360×640, 390×844, 412×915, paysage 844×390, tablette 768×1024 ×
  sombre/clair × avec/sans lecture facile (connexion, activation, accueil, historique, rappels,
  séance : douleur, exercice avec le 3D, fin). Kiné : 360, 390, tablette, ordinateur × 2 thèmes,
  15 écrans. Par écran : largeur de la page, éléments hors écran (volets « Voir les données »
  ouverts), CLS > 0,1, rebond, zoom bloqué ; mannequin tourné au doigt (événements tactiles CDP)
  sans que la page défile. Code de sortie 1 s'il reste un défaut.
- **Avant : 288 vérifications, 230 en défaut.** Côté patient : aucun débordement, aucun saut de
  mise en page, le 3D ne fait pas défiler la page (`touch-action: none` déjà posé sur le
  canevas), mais la page rebondit et se recharge en tirant vers le bas. Côté kiné sur téléphone :
  la liste « Couleurs de l'écran » sortait de la barre (page dézoomée, 438 px pour 390), la fiche
  patient poussait à 543 px (`grid-template-columns: 1fr` ne descend pas sous son contenu), les
  tableaux du rapport et de la fiche imprimable jusqu'à 630 px.
- **Corrections à la racine** :
  - `app.css` : `overscroll-behavior: none` sur la page (plus de rebond ni de rechargement par
    erreur pendant une séance ; les zones internes gardent leur défilement) ;
    `touch-action: manipulation` sur boutons, liens, champs et groupes de choix (un « Fait » tapé
    deux fois vite ne zoome plus ; le zoom à deux doigts reste permis : rien n'a été touché dans
    la balise viewport, WCAG 1.4.4) ; `max-width: 100%` sur images, svg, vidéos, canevas ;
    champs à 16 px minimum sur écran tactile (`pointer: coarse`) : en dessous, l'iPhone zoome au
    toucher d'un champ et la page reste décalée (espace kiné en 15 px) — non vérifiable ici (pas
    de Safari iOS), c'est le comportement documenté de Safari ;
  - grilles : `minmax(0, 1fr)` pour les colonnes uniques, `minmax(min(100%, Nrem), 1fr)` pour
    les grilles de cartes (12 composants) ; liste du thème et zone du nom qui passent à la ligne ;
  - tableaux larges dans `.table-wrap` (défilement dans leur cadre) : rapport, fiche imprimable,
    et tous les tableaux « Voir les données » des graphiques (`ChartCanvas`) ; à l'impression le
    cadre ne coupe rien (`overflow: visible`).
- **Après : 288 vérifications, 0 en défaut.** Captures avant/après (×2) :
  `docs/affichage-mobile/` (barre kiné, fiche patient, rapport à 390 px).
- Décision : pas de `overflow-x: hidden` global sur la page. Il aurait caché le symptôme en
  coupant du contenu (un texte agrandi coupé = défaut WCAG 1.4.10) ; les causes sont corrigées
  et l'audit échoue si une page redéborde.
- À regarder par Nathan sur son téléphone : en paysage, le lecteur 3D occupe toute la hauteur
  pendant la séance (rien ne déborde, mais il faut défiler pour atteindre « Fait ») ; idée
  notée dans docs/IDEES.md.
- Vérifié : check 0 erreur, test 2239, test:rules 163, lint, build, build natif verts.

## 20/12/2026 — D4, D5, D6 : recherche de patient, menu de la barre, K articulé dans le nom

Trois demandes de Nathan transmises en cours de session, faites ensemble (mêmes fichiers : barres
kiné et patient) sur la branche `claude/recherche-patients`.

- **D4 — Recherche de patient** : logique pure `patient-search.ts` (accents, casse et apostrophes
  ignorés ; chaque mot tapé doit se trouver dans le prénom, le nom, l'identifiant de connexion
  ou le motif ; d'abord les noms qui commencent par le premier mot ; testée). Fiche d'un modèle :
  la liste déroulante « Patient » est remplacée par `PatientPicker.svelte` (champ de recherche
  avec libellé et aide, nombre de résultats annoncé par une zone `status`, résultats = liens
  ordinaires « Ouvrir le brouillon pour … » vers `/kine/programs/new?patient=…&modele=…`,
  8 au plus puis « affine ta recherche ») ; patient venu de sa fiche montré en premier ; lien
  « Utiliser pour un patient » en haut de la fiche sur téléphone (le choix est en bas).
  Tableau de bord : champ « Chercher un patient » au-dessus de « Mes patients » (même logique).
  L'identifiant de connexion vient de `expand: 'user'` (règle existante : le kiné voit le compte
  de ses patients) ; aucune règle d'accès ne change.
- **D5 — Menu de la barre** : `AppMenu.svelte`, modèle « disclosure » du W3C (APG) plutôt
  qu'un `role="menu"` (liens et réglages ordinaires, aucun mode spécial pour les lecteurs
  d'écran) : bouton « Menu » écrit, `aria-expanded`/`aria-controls`, 48 px, focus au premier
  élément à l'ouverture, Échap ferme et rend le focus, toucher dehors ou changement de page
  ferme ; panneau sous la barre, jamais plus large que l'écran (zones sûres), qui défile en
  lui-même (`overscroll-behavior: contain`). Kiné : rubriques (dans la barre sur tablette et
  ordinateur, dans le menu seulement sur téléphone), « + Nouveau patient », réglages de
  l'appareil (thème, taille du texte), compte (déconnexion, version). Patient : menu à droite
  du nom ; rubriques et « Lecture facile » restent visibles dans la barre (un réglage
  d'accessibilité ne se cache pas) ; le menu range taille du texte, thème, guide vocal, compte ;
  le pied de page (thème, déconnexion, version) disparaît (déplacé dans le menu).
  **Taille du texte** (nouveau réglage, demandé dans la liste de Nathan) : `text-scale.ts`
  (normale, grande ×1,15, très grande ×1,3), réglage de l'appareil, posé sur `<html>` par un
  petit script d'`app.html` AVANT le premier affichage (pas de texte qui grandit sous les yeux),
  s'ajoute à la taille du téléphone et à la lecture facile.
- **D6 — Le K articulé devient le K de « KinéSuivi »** : plus de logo à côté du mot ; SVG en
  ligne `.wordmark` (styles dans app.css, tracés de `MARK_PATHS` recadrés y 12 → 52), haut
  comme une capitale d'Archivo (0,69 em, mesuré sur la police servie), posé sur la ligne de
  base ; fût = couleur du texte, branches = orange du thème (lisible en clair comme en sombre).
  Barres kiné et patient, connexion, écran de lancement (1,85 s inchangé, mêmes règles ; « iné »
  blanc et « Suivi » orange comme avant). Lecteurs d'écran : dessin et « inéSuivi » cachés, un
  texte caché « KinéSuivi » (non épelé : `text-transform: none`). Pas de composant (règle A5) :
  le balisage est écrit dans les trois fichiers et vérifié contre `brand.ts` par `brand.test.ts`.
  Favicon et icônes restent le K seul. Pages imprimables : pas de nom en titre, rien à changer.
  Trouvé en route : la règle `svg { max-width: 100% }` de C16 réduisait le SVG recadré de
  l'écran de lancement (corrigé par `max-width: none` sur ce SVG seulement).
- Captures : `docs/charte-nom/` (avant/après : connexion clair et sombre, barres, lancement).
- `layout-audit.mjs` ouvre aussi le menu (rien ne déborde, focus dans le panneau, Échap ferme
  et rend le focus) sur l'accueil patient et le tableau de bord kiné.

## 20/12/2026 — D7 : « Pour qui » des programmes modèles plus clair

Demande de Nathan transmise en cours de session (branche `claude/pour-qui`).

- **Contenu** : `scripts/program-templates/for-whom.js`, une entrée par modèle (30) : profil
  visé, stade ou phase, critères à vérifier avant de l'utiliser, ce que le modèle ne couvre pas,
  et les numéros des sources du modèle dont ces textes viennent (`refs`). Tout est tiré des
  sources DÉJÀ citées par chaque modèle (refs.js, vérifiées) ; aucune nouvelle référence (le
  réseau de la session bloque PubMed, HAS et DOI : rien n'a pu être relu en ligne). Contenu
  « à valider » par Nathan, comme les modèles.
- **Ce n'est jamais une suggestion** (règle 3) : le texte décrit pour qui le modèle a été
  ÉCRIT ; l'app ne propose aucun modèle à partir d'un diagnostic. Testé : pas de formule de
  recommandation (« recommandé », « indiqué pour », « idéal »…) ni de seuil (FC, SpO2, Borg)
  dans ces textes (`program-templates.test.ts`), chaque modèle a son entrée complète et des
  numéros de sources valides.
- **Base** : champ JSON `program_templates.for_whom` (migration `1797100000`, aucune règle
  d'accès changée : les kinés lisent, personne n'écrit depuis l'app). Ajouté à `FIELDS` de la
  synchronisation du contenu de référence (C14) : il arrive en ligne sans seed.
- **Écran** (fiche d'un modèle) : le bloc « Pour qui » réunit situation, résumé, profil visé,
  stade ou phase, catégorie, objectif, fréquence, « À vérifier avant de l'utiliser »,
  « Précautions et contre-indications » (les drapeaux rouges, déplacés dans ce bloc, toujours
  avec leur barre rouge et leur titre écrit), « Ce que ce modèle ne couvre pas » et « D'après les
  sources n° … », puis « Contenu à valider par Nathan ». Sans le champ (base pas encore
  synchronisée), le bloc s'affiche comme avant.
- **Cahier de relecture** des modèles régénéré (`npm run make:templates-review`) avec ces
  nouvelles lignes.

## 20/12/2026 — A15 : tests de terrain, conditions de passation notées

Demande de la session (priorité 2) : suivre le test de marche de 6 minutes, le lever de chaise en
30 s et le TUG dans le temps. Ces trois tests existaient déjà (A8 : saisie par le kiné, courbe,
résumé, tableau, export, rapport). Ce qui manquait pour que deux mesures soient **comparables** :
les conditions de passation, que les protocoles demandent de garder identiques (ATS 2002 pour le
6MWT : longueur du couloir, oxygène, arrêts, SpO2 et dyspnée de Borg en fin de test ; Podsiadlo
1991 pour le TUG : aide technique habituelle). Aucune nouvelle référence (déjà citées).

- **Base** : 6 champs facultatifs sur `assessments` (migration `1797090000`) : `aid` (aucune,
  canne, deux cannes, déambulateur, autre), `stops` et `dyspnea` en `select` "0"…"10" (vide =
  non noté, même raison que `effort_rpe`), `track_m`, `oxygen_lpm`, `spo2` (0 = non noté).
  Règles d'accès inchangées (kiné du patient écrit, patient lit) ; test de règles ajouté
  (`coverage.test.ts` : le kiné écrit, le patient lit sans modifier, valeurs hors bornes refusées).
- **Quels champs pour quel test** (`CONDITION_FIELDS`, `assessments.ts`) : TUG = aide technique ;
  6MWT = les six ; lever de chaise = aucun (protocole sans aide, bras croisés). Un champ qui ne
  concerne pas le test est vidé à l'enregistrement.
- **Écran kiné** : groupe « Conditions du test (facultatif) » sous le résultat ; la note devient
  « Remarques ». Dans la liste et le tableau : les conditions en clair, et une phrase
  « Conditions différentes de la mesure précédente : … » quand l'aide, le couloir ou l'oxygène
  ont changé. C'est un constat, jamais un jugement : pas de couleur, pas de norme, pas
  d'interprétation de l'écart.
- **Export CSV et rapport imprimable** : colonnes Aide technique, Arrêts, Couloir, Oxygène, SpO2,
  Essoufflement, Remarques. **Historique patient** : l'aide technique est rappelée.
- Données de démo : le TUG de Léo passe d'une canne à sans aide (la phrase s'affiche) ; les deux
  6MWT de Rose ont leurs conditions.
- Vérifié à l'image (téléphone 390 px et ordinateur, clair et sombre) : fiche de Léo et de Rose,
  groupe des conditions du 6MWT, aucun débordement.

## 20/12/2026 — D3b (première partie) : fiches de reprise du sport

- **3 fiches « à valider », sans animation** (`scripts/exercises/complements-d3b.js`, chargé en
  dernier) : « Reprise de la course (marche et course alternées) », « Petits sauts avec
  réception amortie », « Pas chassés et changements de direction ». Elles comblent le champ
  « missing » des modèles LCA, entorse du genou et tendinopathies (sauts, course, changements de
  direction).
- **Source** : guide KNGF (van Melick 2016), déjà vérifié dans `refs.js` et cité par le modèle
  LCA, plus les repères généraux ACSM / OMS déjà utilisés. Le réseau de la session refuse
  PubMed, HAS, DOI, Crossref et Cochrane : je n'ai pas pu relire le texte intégral, donc **aucun
  chiffre de critère** n'est écrit (« à relire dans la recommandation ») ; seule la logique du
  guide est reprise (phases franchies sur critères décidés par le kiné). Chaque fiche dit
  « seulement quand ton kiné te l'a proposé ».
- **Pas fait, faute de source vérifiable accessible** : transferts lit/voiture, escalier avec
  canne, plancher pelvien. Je n'écris pas de contenu clinique sur une source que je ne peux pas
  relire (charte). Reste au backlog (D3b) avec la question pour Nathan.
- **Pas fait : clips 3D des 7 fiches D3** (et des 3 nouvelles) : chaque clip demande le contrôle
  `qc:clips`, une vérification à l'image et une vignette ; pas le temps dans cette session.
- **Modèles non modifiés** : ajouter ces fiches à un modèle est un choix clinique de phase
  (après critères) ; à faire après la relecture de Nathan.
- Cahier de relecture B4 régénéré en texte (`make-review-sheet.mjs --text-only`) : il contient
  maintenant les 7 fiches D3 et les 3 nouvelles (« Pas d'animation pour cette fiche »).

## 20/12/2026 — Liste d'idées priorisée (`docs/IDEES.md`)

29 idées rangées par intérêt pour le patient et le kiné (tout de suite, réentraînement à
l'effort, patient, kiné, technique), chacune avec son effort et son autonomie (🟢🟡🔴), plus les
idées gardées en 🔴 parce que l'app déciderait à la place du kiné, et ce qui attend Nathan.
Document de travail : le backlog reste le plan ; une idée y entre quand elle est choisie.

## 21/12/2026 — Retouches de lisibilité (demande de Nathan)

- Fiche modèle, bloc « Pour qui » : intitulés (Catégorie, Objectif proposé, Fréquence, Durée indicative, Profil visé, Stade) en gras.
- Menu de la barre : fond plus clair que la page (`--color-surface-alt`) et liseré orange (`--color-primary`) pour qu'il se détache. Vérifié à l'image (390 px, sombre). check, test (2281), test:rules (164), lint, build verts.
- « Pour qui » réorganisé (même jour, photo annotée de Nathan) : public visé en sous-titre (1,25 rem), résumé atténué, tuiles « en bref » (fréquence et durée en gros chiffres, catégorie), tableau à intitulés en gras (profil, stade, objectif ; empilé sous 30 rem), plus d'espace avant les sous-titres. Vérifié à l'image (390 et 1280 px), aucun débordement ; check, test (2281), test:rules (164), lint, build verts.

## 21/12/2026 — D3c : clips 3D des fiches D3 et D3b (6 sur 10)

Validé par Nathan (idée 29 de `docs/IDEES.md`). Branche `claude/clips-d3`, partie de `main` 41c524f.

- **6 clips** (`web/src/lib/viewer/clips/complements.ts`, plus `lever-rapide-chaise` dans
  `exercise-clips.ts`) : vélo d'appartement, lever rapide de chaise, marche en double tâche, pas
  chassés, abduction de hanche statique allongé, squat sur plan incliné.
- **Matériel nouveau** dans `viewer/props.ts` : planche inclinée `incline` (25°, 60 × 50 cm, sur
  une cale ; `inclineTop(z)` donne le dessus) et vélo `bike` (selle, cadre, guidon, volant,
  pédalier ; repères `BIKE` depuis la selle). Le contrôle qualité les connaît (« plan incliné »,
  « vélo ») ; tests dans `props.test.ts`. Un ancien lecteur ignore un accessoire inconnu
  (`readPropData`) : pas de plugin natif, rien à changer côté Android.
- **Contrôle** : `npm run qc:clips` = 22 défauts graves, tous déjà dans la liste connue (aucun
  nouveau, la liste ne s'allonge pas). Modérés restants : lever rapide (les mêmes que
  l'assis-debout dont il reprend le geste), vélo (cuisse qui touche le buste penché et le bec de selle, 2 cm au plus). Exceptions
  écrites dans `spec.qc`, avec leur raison : cuisse qui frôle le bec de selle (comme les montées
  de genoux assis), main DROITE sur le dossier pour le squat incliné (la chaise cachait les
  jambes en vue de profil : vérifié à l'image, puis corrigé). Repères C6 : `contacts` (pieds sur
  la planche, bassin sur la selle, dos et tête au sol) et `still` (genoux immobiles pendant
  l'abduction statique ; bassin et épaules immobiles sur le vélo).
- **Vérification à l'image** de chaque clip, de profil et de face (6 images par boucle) :
  `docs/clips-d3/`. Ce qu'elle a changé : chaise du squat passée de l'autre côté, posture
  « prête » des pas chassés, pied détendu (25°) dans l'abduction statique.
- **Pas de clip, et pourquoi** : pied court (le geste est DANS le pied : un seul os de pied et un
  d'avant-pied, rien ne bougerait) ; écarter le pouce (le squelette n'a pas de doigts) ; petits
  sauts et reprise de la course (phase en l'air, que le contrôle C6 prendrait pour un corps qui
  flotte). Une course sans phase de vol a été faite et contrôlée (0 grave), puis **retirée** après
  l'image : elle se lisait comme une marche raide, bras tendus en avant, mains ouvertes. Mieux
  vaut pas d'animation qu'un geste faux.
- Vignettes (`make-thumbnails.mjs`) et cahier B4 (`make-review-sheet.mjs --only=…`) régénérés.

## 21/12/2026 — D8 : séance en paysage (idée 1)

Lot « tout de suite » de `docs/IDEES.md`, demandé par Nathan le 21/12. Branche
`claude/seance-paysage`, partie de `main` bcf4af6.

- **Problème** (vu pendant C16) : téléphone couché (posé au sol pour un exercice allongé), le
  bouton « Série faite » était à 858 px du haut sur un écran de 390 px : il fallait défiler à
  chaque série, mains au sol.
- **Décision** : dans `ExerciseStep.svelte`, quand l'écran est en paysage ET bas (`orientation:
landscape`, largeur ≥ 36rem, hauteur ≤ 32rem — un téléphone couché, pas une tablette), la
  séance passe en deux colonnes : animation 3D à gauche (collante, hauteur de l'écran moins la
  barre), à droite le titre, les consignes resserrées et une rangée de boutons (« J'ai mal »,
  « Fait », « Pas fait »), le compteur de séries et « Série faite » sur une ligne. Rien ne
  change en portrait ni sur tablette. Le contenu n'est ni coupé ni réécrit : on resserre les
  marges, on ne cache rien.
- **Vérifié à l'image** (Playwright, patient de démo `leo`) : `docs/seance-paysage/` — avant
  (844×390 : bouton hors écran), après 844×390 et 740×360 (« Série faite » entre 234 et 290 px,
  la rangée de boutons visible), portrait 390×844 identique à avant.
- **PWA installée** : le manifeste disait `orientation: 'portrait'`, ce qui bloquait l'app
  installée en portrait (le paysage n'aurait marché que dans le navigateur). Passé à `'any'`
  (`vite.config.ts`). Les autres pages restent utilisables couchées (audit C16 en 844×390).
- Natif : simple CSS (pas de plugin, rien à changer côté Android) ; l'activité Android ne fixe
  pas d'orientation, le paysage y marche déjà.
- **Audit C16** (`npm run audit:layout`) : 344 vérifications, d'abord 2 en défaut (« séance fin »
  en paysage, CLS 0,149). Cause trouvée en relevant les rectangles déplacés : c'est l'AUDIT qui
  ouvre puis referme par script tous les volets `<details>` ; en paysage, « Comment faire » est
  au-dessus de « Série faite », qui sortait puis revenait dans l'écran, compté comme deux sauts
  (sans geste, donc dans le CLS). Chez le patient, c'est son toucher qui ouvre le volet, et un
  déplacement qui suit un geste n'entre pas dans le CLS (définition web.dev). Correction de
  l'audit, pas de l'app : après ses propres ouvertures/fermetures, il rend le compteur de sauts
  tel qu'il était avant (`layout-audit.mjs`). Re-passé en paysage : 40 vérifications, 0 en défaut.
- **Comment tester** : séance patient sur téléphone, tourner le téléphone : le bouton « Série
  faite » reste à l'écran ; en portrait, rien ne bouge.

## 21/12/2026 — D9 : carte « dernière séance » sur la fiche patient (idée 6)

Branche `claude/derniere-seance`, partie de `main` 14431a9.

- **Pourquoi** : au cabinet, le kiné ouvre la fiche juste avant la séance ; la dernière séance
  du patient était au bas de la page, dans un tableau large (à faire défiler de côté sur
  téléphone). Elle est maintenant dans une carte en haut, juste sous les alertes.
- **Contenu** (`last-session.ts`, logique pure) : quand (« hier », « il y a 2 jours » + date),
  douleur avant → après, effort et durée, mesures de fin (FC, essoufflement, saturation),
  ressenti, exercices faits (« 2 sur 3 — pas faits : … »), douleur signalée pendant un
  exercice, remarque du patient entre guillemets ; une séance d'un ancien programme est
  signalée. Les valeurs non saisies sont omises (pas de « — » à lire pour rien).
- **Ligne « le kiné décide »** : aucune interprétation. Seul repère : « au seuil fixé (X/10) ou
  au-dessus » quand la douleur d'après atteint le seuil de douleur du programme actif, déjà
  affiché ainsi dans l'historique ; écrit en toutes lettres avec ⚠️ (pas seulement en couleur).
  Pas de programme actif = pas de seuil = pas de repère.
- **Aucune requête en plus** : la page chargeait déjà les séances et leurs exercices ; aucune
  règle d'accès nouvelle (donc pas de test de règles à ajouter).
- **Vérifié** : `last-session.test.ts` (7 tests) ; à l'image (`docs/derniere-seance/` :
  téléphone sombre, repère de seuil, tablette claire) ; audit C16 des pages kiné : 144
  vérifications, 0 en défaut.
- **Comment tester** : connecté en kiné de démo, ouvrir la fiche de Léo puis de Rose : la carte
  « Dernière séance » est en haut ; pour Rose, le repère de seuil apparaît.

## 21/12/2026 — D10 : tri et filtres du tableau de bord (idée 19)

Branche `claude/tableau-tri`, partie de `main` 818feaf.

- **Tri** (liste déroulante native, gardée sur l'appareil) : « À voir d'abord » (par défaut :
  alerte non lue, puis seuil d'inactivité du kiné atteint, puis palier prêt ; à égalité, par
  nom), « Nom » (accents ignorés), « Dernière séance la plus ancienne » (jamais de séance en
  tête). **Filtre** (boutons radio, `use:radioGroup`) : Tous, Alerte non lue, Sans séance,
  Palier prêt, chacun avec son nombre ; il repart de « Tous » à chaque visite (un patient
  caché par un filtre oublié serait un piège). La phrase lue par les lecteurs d'écran dit
  combien de patients sont affichés et avec quel filtre.
- **Colonne « Dernière séance »** : « ⏱ ton seuil de N j atteint », « programme en pause », et un
  lien « Palier prêt » vers les paliers de la fiche.
- **Décision : « sans séance » = le seuil du kiné, rien d'autre.** Nouveau module pur
  `inactivity.ts`, copie côté app de la règle d'alerte du serveur (`inactivityCheck` :
  dernière séance sinon début du programme, rien pendant une pause, décompte repris après) ;
  `inactivity.test.ts` compare les deux sur 1 125 cas. Il servira aussi au rappel patient
  (idée 3). Pas de programme actif = pas de seuil = jamais « sans séance ».
- **Ligne « le kiné décide »** : un ordre de rangement d'après ses alertes, ses seuils et ses
  paliers ; pas de score, pas de note du patient.
- Aucune requête nouvelle (les paliers prêts étaient déjà chargés) ; aucune règle d'accès.
- **Vérifié** : `dashboard.test.ts` (tri, filtres, compteurs, phrase), `inactivity.test.ts` ;
  à l'image (`docs/tableau-tri/` : téléphone sombre, tablette filtrée « Palier prêt ») ;
  audit C16 des pages kiné : 144 vérifications, 0 en défaut.
- **Comment tester** : tableau de bord kiné de démo, toucher « Palier prêt » : seul Léo reste ;
  changer le tri en « Nom », recharger : le tri est gardé, le filtre revient à « Tous ».

## 21/12/2026 — D11 : copier le programme d'un patient vers un autre (idée 5)

Branche `claude/copie-programme`, partie de `main` 9b54bb9.

- **Parcours** : fiche patient (programme actif : « Copier vers un autre patient » ; anciens
  programmes : « copier ») ou éditeur d'un programme → page `/kine/programs/<id>/copier`
  (exercices copiés, ce qui ne l'est pas, choix du patient avec la recherche D4) → brouillon
  `/kine/programs/new?patient=<id>&copie=<id>`, le même que pour les modèles.
- **Règle 3, comme les modèles** : brouillon seulement, rien d'enregistré ni d'envoyé au
  patient avant « Enregistrer » ; programme créé **inactif** ; le programme d'origine n'est
  jamais modifié (test : l'enregistrement ne fait que des créations).
- **Décisions prises seul** (logique `program-copy.ts`) :
  - **côté gauche ou droit à rechoisir** (le brouillon refuse l'enregistrement sans choix) :
    le genou opéré de l'un n'est pas celui de l'autre ; « les deux » et « sans objet » gardés ;
  - **non copiés** : seuils FC, saturation, essoufflement, effort, pause, consigne de sécurité
    (réglés pour un patient précis, d'après ses tests à lui) ; seuil de douleur, pause
    automatique et jours d'inactivité reprennent les valeurs de départ de l'éditeur, comme
    pour un programme neuf ; le kiné les règle ;
  - exercice **en pause** : repart actif, sans le motif (la douleur était celle de l'autre) ;
    exercice **arrêté** ou supprimé de la bibliothèque : non copié, signalé ;
  - **paliers pas encore appliqués** : repris au même écart en jours depuis le début (« 20
    jours après le début »), case cochée par défaut comme pour les modèles ; les paliers déjà
    appliqués sont de l'histoire, pas copiés.
- Aucune règle d'accès nouvelle : la lecture du programme d'origine passe par les règles
  existantes (un kiné ne lit que les programmes de ses patients, déjà testé dans
  `tests/rules/`).
- **Vérifié** : `program-copy.test.ts` (6 tests) ; essai complet dans le navigateur (copie de
  « Genou droit — phase 2 » de Léo vers Rose : enregistrement refusé tant que les 2 côtés ne
  sont pas choisis, puis programme inactif créé avec ses 3 exercices et 2 paliers datés ;
  copie supprimée ensuite) ; captures `docs/copie-programme/` ; audit C16 des pages kiné
  (2 pages ajoutées à l'audit) : 160 vérifications, 0 en défaut.
- **Comment tester** : fiche de Léo → « Copier vers un autre patient » → chercher « rose » →
  « Ouvrir le brouillon » → choisir les côtés → « Enregistrer » : le programme apparaît dans
  « Autres programmes, inactifs » de Rose.

## 21/12/2026 — D12 : rappel patient « pas de séance depuis X jours » (idée 3)

Branche `claude/rappel-sans-seance`, partie de `main` 14ef1c6.

- **Quoi** : sur l'accueil du patient, une carte « Une séance quand tu peux » quand le seuil
  d'inactivité **fixé par le kiné** dans le programme est atteint. Calcul commun avec le
  tableau de bord (`inactivity.ts`, concordant avec l'alerte du serveur) ; logique de la carte
  `idle-reminder.ts`.
- **Jamais de seuil inventé** : seuil 0 ou absent = jamais de rappel. Rien pendant une pause
  décidée par le kiné ; rien quand une séance attend d'être envoyée (hors ligne).
- **Texte** (🟡 à relire par Nathan) : un constat (« Ta dernière séance date d'il y a 5
  jours. »), « Ta séance t'attend ci-dessous, à ton rythme. », puis « Si quelque chose t'en
  empêche (douleur, fatigue, emploi du temps), parles-en à ton kiné : il en sera prévenu lui
  aussi, pour pouvoir t'aider. » Pas de point d'exclamation, pas de « tu as manqué », pas de
  « il faut » (test : liste de mots interdits). Être transparent sur l'alerte du kiné m'a paru
  plus honnête que de la taire ; « en sera » car l'alerte du kiné part à 6 h (tâche du
  serveur), pas à la seconde. Bordure orange de la charte, pas rouge : ce n'est pas une alerte.
- **Masquable** : « Masquer ce rappel » le cache pour CETTE période sans séance (clé =
  programme + date de la dernière séance, gardée sur le téléphone) ; après la séance suivante,
  un nouveau rappel peut revenir si le seuil est de nouveau atteint. Décision : pas d'option
  « ne plus jamais afficher » — le seuil est un choix de soin du kiné ; le patient peut le
  cacher chaque fois, et en parler à son kiné, qui peut changer le seuil.
- **Vérifié** : `idle-reminder.test.ts` (7 tests) ; à l'image (`docs/rappel-sans-seance/`,
  seuil de Léo baissé à 2 jours le temps des captures puis remis à 4) ; masquage vérifié
  dans le navigateur (caché, toujours caché après rechargement) ; audit C16 des pages patient
  avec la carte visible (seuil de Léo à 2 jours pendant l'audit) : 200 vérifications, 0 en
  défaut.
- **Comment tester** : en kiné, mettre « alerte après 2 jours sans séance » dans le programme
  de Léo ; se connecter en `leo` : la carte est en haut de l'accueil ; « Masquer ce rappel ».

## 21/12/2026 — D13 : séance d'endurance fractionnée guidée (idée 8)

Branche `claude/fractionne`, partie de `main` 8df430a.

- **Quoi** : dans l'éditeur de programme, une case « Fractionné » par exercice (marche, vélo…).
  Le kiné y écrit le nombre d'intervalles, la durée active (s), la récupération (s),
  l'échauffement et le retour au calme (min) ; la durée totale s'affiche. Côté patient, une
  carte « Démarrer (25 min) » lance un chrono : nom de l'étape, intervalle « 1 sur 6 », temps
  restant en grand, Pause/Reprendre, « Étape suivante ». À chaque changement : vibration, et
  annonce à la voix si le guide vocal est activé (`platform.speak`, même réglage que B3) ;
  « dans 10 secondes : récupération » avant chaque changement. L'écran reste allumé (déjà
  le cas pendant toute la séance). Les intervalles actifs terminés remplissent « séries faites » (le kiné voit 6 sur 6).
  En fin de séance, effort, FC, essoufflement et SpO2 sont demandés comme d'habitude, selon
  les réglages du kiné (rien de nouveau à régler).
- **Modèle de données** : migration `1797110000_interval_training.js`, trois nombres dans
  `program_items` (`work_seconds` 0–3600, `warmup_minutes` et `cooldown_minutes` 0–60) ;
  `work_seconds` > 0 = fractionné. Réutilisés : `sets` = nombre d'intervalles,
  `rest_seconds` = récupération (pas de nouveau champ en double). Aucune règle d'accès
  changée ; test ajouté dans `tests/rules/` : le patient lit les durées, ne peut pas les
  modifier.
- **L'app ne fixe jamais l'intensité** : aucune allure, zone de FC ou note de Borg proposée ;
  l'annonce dit « à l'intensité indiquée par ton kiné » (test : aucun « % », « Borg »,
  « pulsations »…). L'aide de l'éditeur invite le kiné à écrire l'intensité dans la consigne.
  Repères cités : EAPC (Ambrosetti 2021) et ATS/ERS (Spruit 2013), ACSM (Garber 2011) dans
  `intervals.ts` (références déjà dans `refs.js`) ; aucun dosage par défaut inventé (les
  champs vides doivent être remplis par le kiné : actif 10 s à 1 h, 1 à 20 intervalles).
- **Logique pure** : `intervals.ts` (plan des étapes, état à l'instant t, textes, lecture
  facile) et `interval-timer.svelte.ts` (chrono par horodatage, juste même si le téléphone
  ralentit l'onglet). Copie de programme (D11) et lecture facile (B8) gèrent le fractionné.
  Paliers (B7) : ils ne changent pas (encore) les durées actives — idée gardée pour plus tard.
- **Seed** : le programme de Léo reçoit un 4ᵉ exercice, vélo d'appartement en 6 × (2 min /
  1 min), échauffement 5 min, retour au calme 3 min, avec un identifiant à part
  (`seeditemfrac001`) : ajouté dans la liste numérotée, il décalait les identifiants des
  autres exercices et détails de séance (14 tests de règles en échec, base locale mélangée au
  re-seed). Tests de règles mis à jour : Léo voit 4 exercices de programme (dont l'exercice 157).
- **Vérifié** : `intervals.test.ts` (8), `interval-timer.svelte.test.ts` (4),
  `program-draft.test.ts` (+3) ; enregistrement réel depuis l'éditeur (durée active 120 → 150
  → 120 lue dans la base ; 5 s refusé avec le message d'erreur) ; captures téléphone, paysage
  et tablette dans `docs/fractionne/` ; `npm run audit:layout` complet (kiné + patient, téléphone,
  paysage, tablette, deux thèmes, lecture facile) : 360 vérifications, 0 en défaut.
- **Saut de mise en page trouvé en passant** (`audit:layout`, « séance fin » en échec sur
  téléphone avec 4 exercices : CLS 0,12) : à chaque exercice, la carte sous le mannequin
  descendait d'environ 170 px quand l'animation finissait de charger, car les commandes du
  lecteur (Lecture, Vitesse, Vue, aide) n'apparaissaient qu'à ce moment. Avec 3 exercices
  le cumul (3 × 0,03) restait juste sous le seuil de 0,1 ; le 4ᵉ l'a fait voir. Correction
  dans `Viewer3D.svelte` : commandes affichées dès le chargement (Lecture et Vitesse grisées
  jusqu'au clip ; Vue et Miroir utilisables, appliqués au démarrage du lecteur). Mesuré : plus
  aucun décalage à l'arrivée de l'animation (0 au lieu de 0,029 par exercice).
- **Comment tester** : se connecter en `leo` → séance → 4ᵉ exercice « Vélo d'appartement » →
  « Démarrer » ; en kiné, programme de Léo → exercice 4 → case « Fractionné ».

### 21/12/2026 — Fusion et mise en ligne de D13

`claude/fractionne` fusionnée dans `main` (d749c8f) après check, 2362 tests, 164 tests de
règles, lint, build et build natif verts. Mise à jour automatique du VPS vérifiée :
`version.json` en ligne = d749c8f (déployé à 14:45 UTC), page de connexion en 200. La
migration ajoute les champs du fractionné ; le seed n'est pas lancé en ligne (la démo du vélo
fractionné existe en local seulement, ou dès que Nathan relance `npm run seed`).

## 21/12/2026 — D14 : historique de l'activité au quotidien lisible pour le kiné

Branche `claude/activite-kine`, partie de `main` b8dfe4a. Proposition du pilote validée par
Nathan le 21/12.

- **Avant** : un graphique de 8 semaines (dont des semaines vides AVANT le début du programme,
  car la fiche ne passait pas la date de début), tableau caché sous « Voir les données ».
- **Maintenant** (fiche patient, carte « Activité au quotidien ») :
  - chiffres clés : semaine en cours (avec ses dates, « jours sur 7 »), semaine précédente,
    moyenne des 4 dernières semaines complètes au plus (la semaine en cours n'y entre pas :
    elle n'est pas finie), objectif fixé dans le programme ou « aucun » ;
  - graphique (barres par semaine, ligne pointillée de l'objectif s'il existe, semaine en
    cours marquée « en cours ») avec résumé lu par les lecteurs d'écran ;
  - tableau visible semaine par semaine : minutes par activité (marche, vélo, autre : seules
    les colonnes utilisées), total / objectif, jours actifs, séances (et leur durée notée),
    écart avec la semaine d'avant (« +40 min », « −15 min » : une soustraction, sans couleur) ;
    semaine touchée par une pause du kiné signalée « pause décidée » ;
  - grille jour par jour des 4 dernières semaines (régularité : on voit les jours sans rien) ;
    jours à venir de la semaine en cours laissés vides, pas « – » ;
  - période 8, 12 ou 26 semaines, proposée seulement quand le programme est assez long (la
    démo ne dure que 3 semaines : choix invisible, vérifié par test seulement).
- **Aucune interprétation** : pas de norme, pas de « bien/insuffisant », pas de couleur de
  jugement, pas d'alerte ; seul repère = objectif du kiné (test : liste de mots interdits dans
  le résumé). Logique pure `activity-history.ts` ; données : jusqu'à 26 semaines chargées.
- **Seed** : Léo note aussi les premières semaines, du vélo et une autre activité (lignes
  ajoutées à la fin de `walks`, identifiants des lignes existantes inchangés).
  `tests/rules/seed-rerun.test.ts` comptait les doublons par patient et jour ; avec plusieurs
  activités le même jour, la clé devient patient + jour + activité, comme l'index unique de
  la collection (le contrôle reste aussi strict : ni doublon, ni ligne de démo en plus, saisie
  du patient jamais effacée).
- **Défaut trouvé à l'audit** : le texte caché « à venir » (lecteurs d'écran) des cellules de
  la grille sortait du cadre qui défile et élargissait la page sur téléphone (443 px pour
  390). Corrigé : cadre du tableau en `position: relative`.
- **Vérifié** : `activity-history.test.ts` (8 tests) ; captures tablette, téléphone et
  ordinateur sombre dans `docs/activite-kine/` (avec l'état d'avant) ; `npm run audit:layout`
  complet : 360 vérifications, 0 en défaut.
- **Comment tester** : en kiné, fiche de Léo → « Activité au quotidien ».

## 21/12/2026 — D15 : paliers d'un fractionné (idée 11)

Branche `claude/paliers-fractionne`, partie de `main` 78d112e.

- **Quoi** : les paliers de progression (B7) servent aussi au fractionné (D13). Pour un
  exercice fractionné, le formulaire du palier demande intervalles, actif (s), récupération
  (s), échauffement et retour au calme (min) au lieu de séries, répétitions, maintien. La
  liste dit « Actif : 2 min → 2 min 30 s », « Intervalles : 6 → 8 », « Récupération… ». Le
  kiné prépare, l'app rappelle le jour venu, le kiné applique (rien d'automatique).
- **Données** : migration `1797120000_stage_intervals.js` (trois nombres dans `item_stages`,
  mêmes bornes que `program_items`). Aucune règle d'accès changée ; test ajouté dans
  `tests/rules/coverage.test.ts` (durées enregistrées et bornées, palier toujours invisible
  pour le patient).
- **Décisions** :
  - un palier garde la nature de l'exercice : on ne transforme pas un exercice ordinaire en
    fractionné (ou l'inverse) par un palier ; c'est un changement de programme, fait dans
    l'éditeur ;
  - un palier préparé avant D15 sur un fractionné (sans durées) ne peut pas casser le
    fractionné à l'application : les durées en place sont gardées ;
  - l'app ne propose aucune progression (ni +10 %, ni durée suivante) : chaque valeur est
    écrite par le kiné ;
  - copie d'un programme (D11) : les durées des paliers sont copiées ; modèles (D2) : aucun
    modèle n'a de fractionné, rien ne change.
- **Seed** : palier du vélo de Léo dans 7 jours (actif 2 min → 2 min 30 s), identifiant à
  part `seedstagfrac001`.
- **Vérifié** : `stages.test.ts` (14 tests, dont 4 nouveaux), `program-copy.test.ts` (+1) ;
  essai réel dans le navigateur : durée active de 5 s refusée avec son message ; application
  du palier du vélo → exercice passé à 150 s, palier marqué appliqué avec l'ancien dosage
  gardé, message « Palier appliqué » ; démo remise en état par le seed. Captures
  `docs/paliers-fractionne/` ; `npm run audit:layout` complet : 360 vérifications, 0 en défaut.
- **Comment tester** : en kiné, fiche de Léo → « Paliers de progression » → palier
  « Vélo d'appartement » → « Modifier » ou « Appliquer maintenant ».

## 21/12/2026 — D16 : « intervalles » au lieu de « séries » dans l'historique du kiné

Branche `claude/historique-intervalles` (partie de D15, puis mise à jour depuis `main`).

- **Quoi** : dans le détail d'une séance (fiche patient), un fractionné s'affiche « fait ·
  6 intervalles » au lieu de « 6 série(s) » ; le pluriel est maintenant juste partout
  (« 1 série », « 3 séries »). Helper pur `formatSetsDone` (`program-items.ts`).
- **Export CSV détaillé** : l'exercice est marqué « Vélo d'appartement (fractionné) » et les
  colonnes deviennent « Séries (ou intervalles) faites / prescrites ». Décision : garder les
  mêmes colonnes (un tableur déjà préparé par le kiné continue de marcher) plutôt qu'ajouter
  des colonnes à part pour le fractionné.
- **Limite connue** : le mot suit la nature ACTUELLE de l'exercice du programme (le détail de
  séance ne garde pas une copie de la prescription) ; un exercice ne change pas de nature par
  un palier (D15), seulement si le kiné le modifie dans l'éditeur.
- **Vérifié** : `program-items.test.ts` (+1), `sessions-export.test.ts` (+1) ; à l'image avec
  une séance de test de Léo contenant le vélo (créée par le compte de Léo, supprimée ensuite) :
  « Vélo d'appartement : fait · 6 intervalles · douleur 1/10 » et « 3 séries » pour l'exercice
  ordinaire. Captures `docs/historique-intervalles/` ; `npm run audit:layout` complet : 360
  vérifications, 0 en défaut.
- **Comment tester** : faire une séance en `leo` jusqu'au vélo, puis en kiné : fiche de Léo →
  tableau des séances → détail.

### 21/12/2026 — Fusions et mises en ligne D14, D15, D16

- D14 fusionnée (78d112e) : en ligne à 20:19 UTC (`version.json` vérifié).
- D15 fusionnée (1e218d7) : en ligne à 20:51 UTC (`version.json` vérifié) ; la migration des
  durées de palier s'applique au démarrage.
- D16 fusionnée (b967662) : en ligne à 21:07 UTC (`version.json` vérifié, connexion en 200).
- Chaque fusion après check, tests, tests de règles, lint, build et build natif verts.

## 28/12/2026 — Session pilote : plan de la journée

Demande de Nathan (28/12) : catégorie « Étirements et souplesse » côté kiné et patient, rubrique
« Tests » côté kiné (complétée le même jour : testing musculaire, neurologique, positionnement,
« pour réviser mes examens »), modèles par pathologie plus nombreux, puis l'idée 10 si le temps
le permet. **Ordre choisi et pourquoi** :

1. **D17 Étirements** d'abord : c'est la demande la plus visible pour le patient et elle pose le
   modèle de données (catégorie de modèles `souplesse`, collection `patient_routines`) dont le
   reste ne dépend pas ; les fiches et clips d'étirement existent déjà (19 fiches, toutes
   animées), il suffit de les ranger et de les rendre utilisables.
2. **D18 Tests** ensuite : utile au kiné en séance ET à Nathan pour réviser ; le contenu demande
   des sources que je peux réellement lire (voir plus bas), on commence par un lot cohérent.
3. **D19 Modèles** (lots 7 et 8) : contenu pur, sans risque pour le code, fait en dernier.
4. Idée 10 (essoufflement et effort avant la séance) si le temps le permet.

**Accès aux sources** : PubMed, HAS et les DOI restent bloqués depuis le cloud (vérifié :
PubMed renvoie une page « Checking your browser » puis 403 même dans un vrai navigateur sans
interface). En revanche la **recherche web** de l'outil répond, et **PMC** (texte intégral
libre) est lisible : chaque nouvelle référence a été vérifiée par l'une ou l'autre, et le
texte intégral est relu quand il est sur PMC. Ce qui a été relu est dit référence par
référence dans `scripts/exercises/refs.js`.

## 28/12/2026 — D17 : étirements et souplesse (kiné et patient)

Branche `claude/etirements`, partie de `main` eab4632.

- **Côté kiné, rubrique « Étirements »** (`/kine/etirements`, lien dans la barre) :
  - **routines d'étirement par zone du corps** (8) : cou et haut du dos, épaules, bas du dos,
    hanches et fessiers, cuisses, mollets-chevilles-pieds, avant-bras et poignets, et une
    routine « douce, sur une chaise » (sans se coucher au sol ni tenir en équilibre, maintiens
    de 60 s d'après Feland 2001 chez les plus de 65 ans) ;
  - **fiches d'étirement rangées par zone** (filtre par zone, option « mobilité douce »), à
    partir des zones déjà saisies sur chaque fiche (`STRETCH_ZONES`, rien n'est deviné) ;
  - une routine s'ouvre comme un modèle (Pour qui, précautions, exercices, sources) avec deux
    gestes : **« Rendre disponible à un patient »** et « l'ajouter dans un programme » (brouillon
    inactif, comme les modèles).
- **Modèle de données** : les routines sont des **programmes modèles de la catégorie
  `souplesse`** (migration `1797130000_stretch_routines.js`) : même relecture, même « Pour qui »,
  même synchronisation en ligne (C14), même copie en brouillon. La page « Modèles » ne montre
  plus que les modèles par pathologie.
- **Côté patient : seulement ce que le kiné ouvre** (décision, à valider par Nathan). J'ai
  suivi la recommandation de Nathan plutôt qu'un catalogue libre : règle 3 (le kiné décide),
  et un patient qui s'étire seul une zone opérée ou douloureuse peut se faire mal. Nouvelle
  collection **`patient_routines`** : copie faite par le kiné (titre, exercices, dosage, mot
  du kiné), lisible par le patient, écrite par le kiné du patient seulement. Le serveur
  écrit lui-même la liste des fiches (`exercises`, hook `patient_routines.pb.js`, règles pures
  `lib/routine-rules.js`) : c'est elle qui ouvre au patient la lecture de ces fiches (règle
  d'accès des `exercises` étendue), le client ne peut donc pas s'ouvrir une autre fiche.
- **Fiche patient** : carte « Routines d'étirement » (rendre disponible avec un mot, retirer).
- **Espace patient** : carte « Mes étirements » sur l'accueil (même sans programme), puis la
  routine : présentation (durée estimée, mot du kiné, consigne « un étirement tire, il ne fait
  pas mal »), un étirement par écran, **côté gauche puis côté droit** (animation en miroir à
  droite), minuteur de maintien avec vibration et guide vocal s'il est activé, « Comment faire ».
  **Rien n'est enregistré** (ni séance, ni alerte) : idée D17b au backlog si Nathan veut que le
  kiné voie quand la routine est faite.
- **Contenu** (à valider par Nathan) : 2 fiches nouvelles **sans animation** (quadriceps couché
  sur le côté, fessier assis sur une chaise), pour la routine sur chaise ; 3 références
  ajoutées et vérifiées (Page 2012, Feland 2001 : notice PubMed via recherche web). Les 6 autres
  références ajoutées servent à D19. Aucun nouveau clip (pas de `qc:clips` à rejouer) : les
  deux fiches attendent leur clip (D17c au backlog).
- **Défaut évité en passant** : ma clé `page2012` existait déjà (Cochrane canal carpien, citée
  par le modèle « Canal carpien ») et l'aurait remplacée sans erreur à l'exécution ; vu par
  `svelte-check`, renommée `pageStretch2012`. La source du modèle « Canal carpien » est intacte.
- **Vérifié** : `stretch-routines.test.ts` et `routine-rules.test.ts` (31 tests à eux deux),
  `program-templates.test.ts` (routines comptées à part), tests de règles
  `tests/rules/patient-routines.test.ts` (6 : lecture, écriture, kiné d'un autre patient,
  liste envoyée par le client ignorée, fiche ouverte puis refermée par la routine) ; audit de
  mise en page avec les nouvelles pages ; captures `docs/etirements/` (téléphone et tablette,
  sombre) ; cahiers de relecture régénérés (`docs/relecture/`, 38 modèles).
- **Comment tester** : en kiné, « Étirements » → « Routine d'étirement : hanches et fessiers »
  → « Choisir » Léo → « Rendre disponible » ; en `leo`, accueil → « Mes étirements ».

## 28/12/2026 — D18 : rubrique « Tests » côté kiné (lot 1 : examen neurologique)

Demande de Nathan relayée le 28/12 : « selon chaque muscle, le test le plus sourcé et précis
à effectuer afin de compléter les révisions lors de mes examens (testing musculaire,
neurologique, positionnement…) ». Branche `claude/tests-kine`, partie de `claude/etirements`.

- **Page `/kine/tests`** (lien « Tests » dans la barre) : fiches de référence, sans aucune donnée
  patient. Recherche par muscle, nerf, repère ou racine (accents ignorés), filtres type de test,
  région et racine nerveuse (boutons C5 à S2, gros boutons au doigt), échelles de cotation
  dépliables en haut, fiches fermées par défaut (une ligne par test sur téléphone). **Mode
  révision** : la racine est cachée tant que la fiche est fermée (on se pose la question, on
  ouvre pour vérifier) ; c'est pour ça que les points sensitifs ont un titre sans racine
  (« Point sensitif clé : pouce »).
- **Lot 1 choisi** (cohérent plutôt que survolé, comme demandé) : l'examen neurologique
  standardisé **ISNCSCI 2011** — les 10 muscles clés (myotomes C5 à T1, L2 à S1) avec leur
  position de test, et les 10 points sensitifs clés (dermatomes) ; 6 réflexes ostéotendineux
  (bicipital, brachioradial, tricipital, rotulien, ischio-jambiers internes, achilléen) ; les 3
  mesures de suivi déjà dans l'app y sont rangées. Cotations décrites telles quelles : force
  0 à 5 (+ 5* et NT) comme ISNCSCI la définit, sensibilité 0-1-2-NT, réflexes 0 à 4 du NINDS.
- **Sources lues** : Kirshblum 2011 (standards ISNCSCI) et son article compagnon, **texte
  intégral sur PMC** ; Ooi 2021 (réflexes : racines, nerfs, position, technique, échelle du
  NINDS), texte intégral sur PMC ; Hallett 1993 (échelle NINDS) cité et reproduit par Ooi 2021 ;
  mémorandum du MRC 1976 vérifié par recherche web (notice). Tout est écrit avec nos mots ;
  rien n'est recopié d'un manuel.
- **Honnêteté sur la « prise du kiné »** : ISNCSCI dit de stabiliser le segment testé mais ne
  décrit pas la prise main par main ; la fiche le dit au lieu d'inventer. J'ai retiré de mes
  premiers jets ce que la source ne disait pas (position assise du bicipital, « à genoux sur
  une chaise » pour l'achilléen, yeux fermés pour la sensibilité).
- **Non écrit faute de source lisible depuis le cloud** : testing musculaire analytique muscle
  par muscle (Kendall 5e éd. 2005, Daniels et Worthingham, Hislop) : les références existent
  (ISBN vérifié pour Kendall) mais je n'ai pas pu lire leur contenu, donc pas de fiche ; tests
  de positionnement et d'identification (palpation, tests spécifiques d'épaule, de genou) ;
  tests de souplesse (chaise assis-atteinte, « back scratch », fente en charge). Proposés en
  lots suivants (D18b à D18d).
- **Vérifié** : `clinical-tests.test.ts` (11 : sources présentes et datées, un muscle et un
  point sensitif par racine, cotation selon le type, aucun mot de conclusion, recherche et
  filtres) ; page ajoutée à l'audit de mise en page ; captures `docs/tests-kine/`.
- **Comment tester** : en kiné, « Tests » → bouton « L4 » (3 fiches : moteur, sensibilité,
  réflexe) ; chercher « quadriceps » ; cocher « Mode révision ».

## 28/12/2026 — D19 : modèles par pathologie, lots 7 et 8 (38 modèles + 8 routines)

Branche `claude/modeles-lots-7-8`, partie de `claude/tests-kine`. Demande de Nathan : « renforcer
notre bibliothèque de modèles avec pathologies pour qu'elle soit plus complète ».

- **Choix des 8 situations** : celles que la liste des 30 laissait de côté alors qu'elles
  arrivent souvent en cabinet et qu'une recommandation d'exercice sérieuse existe, lue par
  recherche web le 28/12 (notices, et texte intégral sur PMC pour Kalb 2020) :
  - lot 7 (appareil locomoteur) : **spondyloarthrite axiale** (ASAS-EULAR, Ramiro 2023),
    **fibromyalgie** (EULAR, Macfarlane 2017), **ostéoporose** (Too Fit To Fracture,
    Giangregorio 2014 ; Sherrington 2019 pour l'équilibre), **instabilité chronique de
    cheville** (APTA, Martin 2021 ; Vuurberg 2018) ;
  - lot 8 (maladies chroniques) : **diabète de type 2** (ACSM, Kanaley 2022 ; OMS, Bull 2020),
    **artériopathie avec claudication** (AHA, Treat-Jacobson 2019 ; ACSM 2009 pour le
    renforcement), **après un cancer** (Campbell 2019 ; Bull 2020), **sclérose en plaques**
    (Kalb 2020 ; Bull 2020).
- **Nouvelle catégorie `chronique`** (« Maladies chroniques (activité adaptée) », migration
  `1797140000_template_category_chronique.js`) pour fibromyalgie, diabète et cancer : aucune
  catégorie existante ne leur allait. Rangement seulement, règles d'accès inchangées.
- **Écarté** : cervicalgie post-traumatique (« coup du lapin ») : une seule source de la liste
  vérifiée la couvre (Blanpied 2017), or chaque modèle en demande deux. À reprendre avec une
  seconde source.
- Règles respectées et testées (`program-templates.test.ts`) : exercices de la bibliothèque
  seulement, sources de `refs.js` seulement (2 au moins), « Pour qui » rempli et appuyé sur
  ses sources, aucun seuil (glycémie, FC, effort) ni mot de suggestion. Les seuils et les
  consignes d'hypoglycémie restent ceux du médecin et du kiné ; la douleur de claudication
  « modérée » est le protocole de l'AHA, le kiné dit jusqu'où aller.
- Ajoutés À LA FIN de la liste (après les routines) : les identifiants du seed ne bougent pas.
  Arrivent en ligne sans seed par la synchronisation du contenu de référence (C14).
- Relecture : `docs/relecture/modeles.html` régénéré (46 modèles).

## 28/12/2026 — Fusions dans `main` et mise en ligne (D17, D18, D19)

- Vérifié sur la dernière branche (`claude/modeles-lots-7-8`, qui contient les deux autres) :
  check 0 erreur ; `npm test` 84 fichiers, 2 427 tests ; `test:rules` 6 fichiers, 174 tests ;
  lint ; build ; build natif (avec l'adresse HTTPS du VPS en variable, `web/.env.native`
  absent du cloud) ; `audit:layout` complet **432 vérifications, 0 en défaut** (nouvelles
  pages : étirements, routine, fiche patient avec routine, tests, et côté patient la routine
  en présentation et en étape, dans toutes les tailles, thèmes et en lecture facile).
- Fusions `--no-ff` : `9a33867` (D17), `e1c4e47` (D18), `6da25fa` (D19). L'arbre fusionné est
  identique à la branche vérifiée ; check, lint et build relancés sur `main` : verts.
- **En ligne** : `version.json` = `6da25fa`, déployé à 11:07 UTC par la mise à jour automatique ;
  `/login`, `/kine/tests`, `/kine/etirements` répondent 200, `/api/health` en bonne santé.
  Non vérifié depuis le cloud (pas de compte sur le serveur en ligne) : l'arrivée des 8
  routines et des 8 nouveaux modèles par la synchronisation du contenu de référence ; à
  regarder par Nathan dans « Étirements » et « Modèles ».

## 28/12/2026 — D18b : testing musculaire analytique (rubrique « Tests »)

Réponse de Nathan à la question D18b : il ne fournit pas ses cours ; « cherche avec internet et
sois exhaustif pour minimum chaque grand groupe musculaire ». Branche `claude/testing-analytique`.

- **Accès réel aux sources depuis le cloud** : seuls `pmc.ncbi.nlm.nih.gov` et
  `pubmed.ncbi.nlm.nih.gov` répondent ; StatPearls, les livres du NCBI, Physiopedia, l'UKRI
  (mémorandum du MRC) sont bloqués, et PMC renvoie parfois une page de vérification
  (« reCAPTCHA ») : certains articles n'ont pas pu être lus du tout (voir « non couverts »).
  Les fichiers supplémentaires de PMC (PDF) ne se téléchargent pas. Aucun manuel (Kendall,
  Daniels et Worthingham) n'est lisible : rien n'en est tiré.
- **Contenu** (`web/src/lib/clinical-tests-mmt.ts`, 24 fiches « Testing musculaire
  analytique », toutes « à valider ») : position du patient, stabilisation et prise du kiné,
  mouvement demandé, point d'appui de la résistance, test contre pesanteur, position
  facilitée, substitutions, cotation, racine quand la source la donne (ISNCSCI), liens vers
  les fiches myotomes et réflexes. **Tout point qu'aucune source lue ne décrit est écrit
  « Non décrit par les sources lues »** au lieu d'être complété de mémoire. Les mots-clés de
  recherche (noms des muscles d'un groupe) relèvent de l'anatomie, pas des sources.
- **Deux familles de sources, dites telles quelles** :
  - testing manuel coté 0 à 5 avec positions contre pesanteur et facilitée, prise et
    palpation : **Ciesla 2011** (abducteurs d'épaule, fléchisseurs du coude, extenseurs du
    poignet, fléchisseurs de hanche, quadriceps, tibial antérieur) et **Kirshblum 2011**
    (triceps) ;
  - mesure au dynamomètre (position, stabilisation, point d'appui précis, mais une force en
    newtons ou en kilos, pas de cote 0 à 5 : la fiche le dit) : **Mentiplay 2015** (hanche,
    genou, cheville), **Beshara 2022** (rotateurs externes d'épaule), **Mazzocato 2025**
    (poignet, inclinaisons, prono-supination), **Magni 2023** (poigne, position attribuée à
    l'ASHT), **El-gohary 2019** (pince latérale), **Krause 2019** (cou), **Juan-Recio 2023**
    (tronc) ; plus **Reinold 2007** (supra-épineux, « full can », substitution du deltoïde) et
    **Walker-Santiago 2019** (rotation interne résistée de hanche, tenseur du fascia lata).
    Les 11 références sont dans `scripts/exercises/refs.js` (test de concordance mot pour mot).
- **Non couverts, et pourquoi** : fléchisseurs, extenseurs, adducteurs et rotateurs internes
  d'épaule (la seule source lue, González-Rosalén 2021, ne donne que « couché sur le dos ») ;
  trapèzes, rhomboïdes, dentelé antérieur (IJspeert 2019) et fibulaires / tibial postérieur
  (inversion-éversion) : articles trouvés sur PMC mais pages bloquées par la vérification ;
  rotateurs externes de hanche, grand dorsal, grand pectoral, muscles intrinsèques de la main
  et du pied : pas de source lisible trouvée ; grand fessier isolé (genou fléchi) : non décrit.
- **Présentation** : filtre « Groupe musculaire » (21 groupes), région « Tronc et cou »,
  mode révision à trois choix (tout afficher, cacher la racine, cacher le muscle : on voit
  « Flexion de hanche : quel muscle ? »), liens « Voir aussi » qui ouvrent la fiche liée.
- **Vérifié** : `clinical-tests.test.ts` (fiches complètes, sources dans refs.js, liens
  valides, 21 grands groupes présents, filtre par groupe, aucun mot de conclusion) ; captures
  `docs/tests-kine/analytique-*.png`.

## 28/12/2026 — Fusion de D18b et mise en ligne

Vérifié sur la branche : check, `npm test` (2 432 tests), `test:rules` (174), lint, build, build
natif, `audit:layout` complet (432 vérifications, 0 en défaut). Fusion `--no-ff` `34f8410` (arbre
identique à la branche ; check et lint relancés sur `main`). En ligne : `version.json` =
`34f8410`, déployé à 12:44 UTC ; `/login` et `/kine/tests` répondent 200.
