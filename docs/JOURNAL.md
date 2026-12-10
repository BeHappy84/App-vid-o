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
- **2026-12-10 — Phase 0 terminée, en attente de validation par Nathan.**
