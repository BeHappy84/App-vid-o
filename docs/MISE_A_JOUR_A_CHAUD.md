# Mise à jour « à chaud » de l'app native (étude C7)

> **Mis en œuvre le 18/12/2026** avec la solution recommandée (2.5, `@capawesome/capacitor-live-update`
> 9.0.2, MIT), après l'accord de Nathan. Différences avec le plan du § 6 : la clé privée de
> signature est créée et gardée **sur le VPS** (pas sur le PC) et le paquet est signé au moment
> de la mise en ligne (`deploy/server/publish-app-update.sh`), car c'est le VPS qui construit
> chaque version de `main` (mise à jour automatique) ; les anciennes archives ne sont pas
> gardées à part : chaque version en garde une, dans son dossier `releases/`. Mode d'emploi :
> `docs/APPS_NATIVES.md` (« Mise à jour à chaud ») et `docs/DEPLOIEMENT.md` (« Mise à jour
> automatique »). Le texte ci-dessous est l'étude d'origine.
>
> Étude d'origine : aucune dépendance ajoutée, rien de codé ; Nathan choisit d'abord.
> Rédigée le 18/12/2026 par le pilote. Sources consultées le même jour (liens en fin de
> document). Quelques sites n'étaient pas joignables depuis la session cloud (capgo.app,
> support.google.com, play.google.com, ionic.zendesk.com) : les points qui en dépendent sont
> marqués **[non vérifié en direct]** et devront être relus depuis le PC de Nathan.

## 1. Le problème

- **Navigateur (PWA)** : un `scripts/vps.sh deploy` met à jour l'interface ; le service
  worker (`registerType: 'autoUpdate'`, `web/vite.config.ts`) prend la nouvelle version.
- **App Android (Capacitor 9)** : l'APK **embarque** les écrans (`web/build-native`, copiés
  dans l'APK par `cap sync`). Une nouvelle interface oblige donc à refaire l'APK et à le
  réinstaller sur chaque téléphone.
- **Ce que veut Nathan** : que l'app native prenne la nouvelle interface publiée sur le VPS,
  **sans perdre une séance faite hors ligne** (file d'attente `session-send.ts` dans le
  stockage local de la webview) ni le cache d'animations (`viewer/file-cache.ts`, Cache
  Storage de la webview).

Point clé pour le hors ligne (vérifié dans le code de Capacitor, source [C2]) : en Android,
Capacitor sert l'interface depuis une origine locale (`https://localhost` par défaut) et
peut changer le **dossier** d'où il lit les fichiers (`setServerBasePath`) **sans changer
d'origine**. Le stockage local (file d'attente des séances) et le Cache Storage (animations)
sont liés à l'origine : ils survivent donc à un changement de dossier. Ils ne survivent PAS à
un changement d'origine (cas `server.url`, § 2.4).

## 2. Les solutions

### 2.1 `@capgo/capacitor-updater`, auto-hébergé

| Critère | Constat | Source |
| --- | --- | --- |
| Licence | **MPL-2.0** (fichier LICENSE et `package.json`) : libre, compatible avec un projet non publié ; une modification du plugin lui-même devrait rester publique | [G1], [G2] |
| Coût | Plugin gratuit. Le serveur Capgo est payant, mais le plugin accepte « your own server » (`updateUrl`) ou un mode manuel (« Download update distribution zipfiles from a custom URL ») : **0 €** si les archives sont sur le VPS | [G3] |
| Capacitor 9 | Version 9.1.4, `peerDependencies` `@capacitor/core ^9.0.0` ; « The major version simply follows your Capacitor version » ; iOS 16 minimum | [G2], [G3] |
| Android / iOS | « Platforms: iOS and Android. Web is a stub for development. » | [G3] |
| Stores | Le README rappelle que les mises à jour de JS/HTML/CSS sont admises sur Google Play et l'App Store, sous conditions (voir § 3) | [G3], [A1], [A2] |
| Hors ligne | Le plugin change le dossier servi, l'origine reste la même : file d'attente et cache d'animations conservés (déduit de [C2], à vérifier sur téléphone). Un téléchargement interrompu est repris plus tard (« retries incomplete downloads after app kill ») | [G3], [C2] |
| Sécurité | Somme de contrôle SHA-256 vérifiée ; chiffrement optionnel, mais le README prévient qu'il « does NOT make the bundle unreadable to someone who has your app binary ». **Pas de signature à clé publique au sens strict** dans ce qui a été lu : l'intégrité repose sur HTTPS + somme de contrôle | [G3] |
| Retour arrière | `notifyAppReady()` à chaque démarrage, sinon retour à la dernière version qui marchait (délai par défaut 10 s) ; `reset()` revient à la version `builtin` (celle de l'APK), qui ne peut pas être supprimée | [G3] |
| Réglages par défaut piégeux | `updateUrl` et `statsUrl` pointent par défaut vers `plugin.capgo.app` : il faudrait les remplacer (ou couper les statistiques) pour qu'aucune donnée ne parte chez un tiers | [G3] |

### 2.2 Mises à jour en direct d'Ionic (Appflow / `@capacitor/live-updates`)

| Critère | Constat | Source |
| --- | --- | --- |
| Licence | Paquet npm `@capacitor/live-updates` 0.6.0 : licence **« Commercial »** | [N1] |
| Coût | Service Appflow payant ; arrêt annoncé d'Appflow au **31/12/2027** et plus de nouveaux clients depuis 2025 **[non vérifié en direct]** (page d'aide Ionic non joignable ; repris par des concurrents) | [I1] |
| Conclusion | **Écartée** : contraire au budget 0 €, service en fin de vie, données chez un tiers | |

### 2.3 Solution faite main (archive sur le VPS + bascule de dossier)

Principe : le VPS publie `app/manifest.json` (version, taille, SHA-256, signature) et
`app/web-<version>.zip` ; l'app lit le manifeste au démarrage ou au retour en ligne,
télécharge l'archive, la vérifie, la décompresse dans un dossier privé, puis bascule **au
prochain démarrage** avec l'API native de Capacitor `WebView.setServerBasePath` +
`persistServerBasePath`.

| Critère | Constat | Source |
| --- | --- | --- |
| Licence / coût | Rien à ajouter côté Capacitor : `setServerBasePath`, `getServerBasePath`, `persistServerBasePath` font partie du cœur (`@capacitor/core` 9.2.0, licence MIT) ; 0 € | [C1], [N3] |
| Capacitor 9 / Android | Au démarrage, Android relit le dossier enregistré (`CAP_SERVER_PATH`) **seulement s'il existe** et si l'APK n'a pas changé (`isNewBinary()` remet le chemin à vide après une mise à jour par le store) : une nouvelle APK repart toujours de ses propres écrans | [C2], [C3] |
| iOS | Même API côté JS ; le détail du code iOS n'a pas pu être relu (fichier déplacé dans le dépôt) **[non vérifié]** | [C1] |
| Hors ligne | Même origine : file d'attente et cache d'animations conservés. Sans réseau, l'app garde la dernière version installée | [C2] |
| Sécurité | À écrire nous-mêmes : HTTPS + SHA-256 + **signature** (clé privée sur le PC de Nathan, clé publique dans l'APK). Il faut aussi un dézippage qui refuse les chemins `../` | — |
| Retour arrière | À écrire nous-mêmes : marqueur « démarrage réussi » posé par l'interface ; sinon retour au dossier précédent ou aux écrans de l'APK. **C'est la partie la plus délicate** | — |
| Défaut principal | Le téléchargement et le dézippage demandent du code natif ou un plugin de fichiers ; c'est réécrire, en moins éprouvé, ce que font 2.1 et 2.5 | — |

### 2.4 `server.url` vers le VPS (pour comparaison)

| Critère | Constat | Source |
| --- | --- | --- |
| Principe | La webview charge directement le site du VPS au lieu des écrans de l'APK | [C4] |
| Avis de Capacitor | « This is intended for use with live-reload servers. **This is not intended for use in production.** » | [C4] |
| Hors ligne | **Cassé** : sans réseau au lancement, pas d'interface ; l'origine change (`https://domaine` au lieu de `https://localhost`), donc la file d'attente des séances et le cache d'animations repartent de zéro | [C4], déduit de [C2] |
| Stores | Apple refuse les apps qui ne sont qu'un site emballé (règle 4.2, non relue ici) **[non vérifié en direct]** | — |
| Conclusion | **Écartée** : contraire à l'exigence « sans perdre la séance hors ligne » | |

### 2.5 Découvert pendant l'étude : `@capawesome/capacitor-live-update`

| Critère | Constat | Source |
| --- | --- | --- |
| Licence | **MIT** (paquet npm 9.0.2 et README : « Licensed under the MIT License ») | [N2], [W1] |
| Coût | « Download bundles from any URL, no Capawesome Cloud dependency required » ; le nuage n'est utile que pour `sync`, les canaux et les déploiements progressifs : **0 €** avec le VPS | [W1] |
| Capacitor 9 | `peerDependencies` `@capacitor/core >=9.0.0` | [N2] |
| Android / iOS | Android, iOS (et Electron) | [N2] |
| Sécurité | `checksum` SHA-256 **et** `signature` (SHA-256 signé, clé publique RSA `publicKey` dans l'app) ; « We recommend enabling code signing via `publicKey` in production » | [W1] |
| Retour arrière | `readyTimeout` (désactivé par défaut, 10 000 ms conseillé) : si `ready()` n'est pas appelé à temps, retour aux écrans de l'APK | [W1] |
| Hors ligne | Même principe de bascule de dossier : origine inchangée (à vérifier sur téléphone) | déduit de [C2] |

## 3. Règles des stores

- **Apple** (contrat développeur, § 3.3.1 B) : « Interpreted code may be downloaded to an
  Application but only so long as such code: (a) does not change the primary purpose of the
  Application … (b) does not bypass signing, sandbox, or other security features of the OS;
  and (c) … does not create a store or storefront for other Applications. » [A2]. Règle 2.5.2
  des App Review Guidelines : pas de code qui « introduces or changes features or
  functionality » [A1]. En pratique : correctifs et améliorations d'écrans **oui**, nouveau
  but de l'app **non**, et jamais de code natif.
- **Google Play** : la règle « Device and Network Abuse » interdit qu'une app se mette à jour
  hors de Google Play, avec une exception pour le code exécuté dans une webview (JavaScript)
  **[non vérifié en direct : support.google.com et play.google.com bloqués depuis le
  cloud]** ; le README de Capgo affirme « Live updates of JavaScript, HTML, and CSS are
  allowed on Google Play and the App Store » [G3] (source intéressée : à relire sur le site de
  Google).
- **Pour KinéSuivi aujourd'hui** : l'APK est installée à la main (pas de store) ; ces règles
  compteront le jour d'une publication. Une mise à jour à chaud ne peut **jamais** apporter un
  nouveau plugin natif (ex. un futur capteur) : il faudra toujours une nouvelle APK pour ça.

## 4. Ce qu'il faudrait ajouter à `vps.sh deploy`

Commun aux solutions 2.1, 2.3 et 2.5 (la 2.4 n'a besoin de rien, c'est son seul atout) :

1. `npm run build -- --mode native` (même build que l'APK, `PUBLIC_PB_URL` du VPS) ;
2. zip de `web/build-native` → `web-<version>.zip` (version = date + commit court) ;
3. SHA-256 de l'archive ; pour 2.5 (ou 2.3), **signature** avec une clé privée gardée sur le
   PC de Nathan (`deploy/`, jamais commitée, comme `vps.env`) ;
4. `manifest.json` : version, URL, SHA-256, signature, **version minimale d'APK** (une
   interface qui suppose un nouveau plugin natif ne doit pas être proposée à une ancienne APK) ;
5. envoi dans `pb_public/app/` (servi en HTTPS par PocketBase, cache court pour le manifeste,
   long pour l'archive : règles `lib/http-rules.js`) ; garder les 3 dernières archives pour
   pouvoir revenir en arrière côté serveur.

## 5. Recommandation

**`@capawesome/capacitor-live-update` en mode auto-hébergé (2.5)**, parce que :

- **licence MIT** (la plus simple) et **0 €** sans aucun compte ni service tiers ; rien ne part
  chez un fournisseur (contrairement aux URL par défaut de Capgo) ;
- **vraie signature** de l'archive par clé publique (Capgo ne fait que somme de contrôle +
  chiffrement dont il dit lui-même les limites) : pour une app de santé, même fictive, c'est
  ce qui empêche d'injecter une fausse interface si le VPS était compromis ;
- **retour automatique** aux écrans de l'APK si la nouvelle version ne démarre pas ;
- la bascule garde l'origine : la **séance hors ligne** et le **cache d'animations** ne sont
  pas touchés (à prouver par un test sur téléphone, voir plan) ;
- la solution faite main (2.3) ferait la même chose avec plus de code natif et moins de
  recul ; `server.url` (2.4) casse le hors ligne ; Ionic (2.2) est payant et en fin de vie.

Capgo (2.1) reste un bon second choix (plus de fonctions, MPL-2.0), à condition de remplacer
ses URL par défaut.

## 6. Plan de mise en œuvre (après accord de Nathan sur la dépendance)

1. Ajouter le plugin (MIT) : noter nom, licence et raison au journal ; `cap sync`.
2. `platform.ts` : `appUpdate.check()` / `ready()` (navigateur : rien, le service worker
   s'en charge) ; appel de `ready()` une fois l'écran d'accueil affiché.
3. Logique pure `app-update.ts` (testée Vitest) : comparer versions, refuser un manifeste
   sans signature, refuser si `minNativeVersion` > version de l'APK, ne jamais basculer
   pendant une séance en cours (on attend le prochain démarrage).
4. `vps.sh deploy` : étapes du § 4 ; clé de signature créée une fois par Nathan.
5. Tests sur téléphone (Android Studio) : (a) séance faite hors ligne, mise à jour publiée,
   retour en ligne → la séance part bien ; (b) animations en cache toujours là ; (c) version
   volontairement cassée → retour automatique aux écrans de l'APK en moins de 10 s ;
   (d) nouvelle APK installée → elle repart de ses propres écrans.
6. Rien côté store tant que l'APK est installée à la main ; relire les règles Google Play
   depuis le PC de Nathan avant toute publication.

## Sources (consultées le 18/12/2026)

- [G1] Licence de capacitor-updater : https://raw.githubusercontent.com/Cap-go/capacitor-updater/main/LICENSE
- [G2] `package.json` de capacitor-updater (9.1.4, MPL-2.0, `@capacitor/core ^9.0.0`) : https://raw.githubusercontent.com/Cap-go/capacitor-updater/main/package.json
- [G3] README de capacitor-updater : https://github.com/Cap-go/capacitor-updater
- [N1] Paquet `@capacitor/live-updates` (licence « Commercial ») : https://registry.npmjs.org/@capacitor/live-updates
- [N2] Paquet `@capawesome/capacitor-live-update` (9.0.2, MIT) : https://registry.npmjs.org/@capawesome/capacitor-live-update
- [N3] Paquet `@capacitor/core` (licence MIT) : https://registry.npmjs.org/@capacitor/core
- [W1] README de capacitor-live-update : https://github.com/capawesome-team/capacitor-plugins/tree/main/packages/live-update
- [C1] API WebView de Capacitor (`setServerBasePath`, `persistServerBasePath`) : https://github.com/ionic-team/capacitor/blob/main/core/src/core-plugins.ts
- [C2] Android, enregistrement du dossier : https://github.com/ionic-team/capacitor/blob/main/android/capacitor/src/main/java/com/getcapacitor/plugin/WebView.java
- [C3] Android, lecture au démarrage et `isNewBinary()` : https://github.com/ionic-team/capacitor/blob/main/android/capacitor/src/main/java/com/getcapacitor/Bridge.java
- [C4] `server.url` « not intended for use in production » : https://github.com/ionic-team/capacitor/blob/main/cli/src/declarations.ts
- [A1] App Review Guidelines (2.5.2, 4.7) : https://developer.apple.com/app-store/review/guidelines/
- [A2] Apple Developer Program License Agreement § 3.3.1 B : https://developer.apple.com/support/terms/apple-developer-program-license-agreement/
- [I1] Arrêt d'Appflow (page d'aide Ionic, non joignable depuis le cloud) : https://ionic.zendesk.com/hc/en-us/articles/29907381079831
