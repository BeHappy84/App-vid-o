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
  - l'alias `$lib` est remplacé par `#lib` (*subpath imports* de Node, défini dans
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
- **2026-12-10 — Phase 2 terminée, en attente de validation par Nathan.**
