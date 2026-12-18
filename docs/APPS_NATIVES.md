# Apps Android et iOS (phase 7)

KinéSuivi existe aussi en **vraie application** Android (et iOS), construite avec Capacitor à
partir du même code que la PWA. Ce guide explique comment la construire et l'installer sur **ton
propre téléphone**, gratuitement, sans passer par les stores.

> ⚠️ Toujours **données fictives uniquement** : l'app parle au même serveur (ton VPS).

## Ce que l'app apporte en plus de la PWA

- **Rappels de séance** : le patient choisit l'heure et les jours (menu « Rappels »). Ce sont
  des notifications locales : elles sont programmées sur le téléphone, sans serveur de
  notifications. Le texte ne contient aucune information de santé, car il s'affiche sur l'écran
  verrouillé. Ces rappels ne changent rien au programme : c'est le kiné qui le décide.
- Une icône et un écran de démarrage, comme une app classique.
- Les fichiers de l'app sont **dans** l'app. Seules les données et les animations des exercices
  viennent du VPS, et les animations restent ensuite en mémoire sur le téléphone.
- Le bouton « retour » d'Android revient à la page précédente et ne ferme plus l'app au milieu
  d'une séance.
- Rien n'est copié dans les sauvegardes Google (connexion, séances en attente).
- **Export CSV** (espace kiné) : le fichier est créé dans l'app puis la feuille de partage du
  téléphone s'ouvre (Drive, e-mail, Sheets…), car une app installée ne « télécharge » pas.
- **Mode sombre** : la barre d'état passe en icônes claires quand l'app est en sombre.

## 0. Une fois : préparer ton PC (Windows)

1. **Node.js 24** (Capacitor 9 l'exige). Vérifie :

   ```bash
   node -v
   ```

   Si la réponse commence par `v22`, mets à jour (puis ferme et rouvre le terminal) :

   ```bash
   winget upgrade OpenJS.NodeJS.LTS
   ```

2. **Android Studio** (gratuit, environ 3 Go avec le SDK Android) :

   ```bash
   winget install Google.AndroidStudio
   ```

   Au premier lancement, choisis l'installation **Standard** et **accepte les licences** du SDK
   Android (c'est toi qui les acceptes, pas moi).

3. **Java 21** (gratuit et libre, licence GPLv2 avec « Classpath Exception »). Les modules de
   Capacitor 9 sont compilés en Java 21 précisément, et le Java fourni avec Android Studio est
   souvent plus récent :

   ```bash
   winget install EclipseAdoptium.Temurin.21.JDK
   ```

   Puis, dans Android Studio : **File › Settings › Build, Execution, Deployment › Build Tools ›
   Gradle**, champ **Gradle JDK**. Choisis la ligne « 21 » (Temurin). Si elle n'y est pas :
   **Add JDK from disk…**, puis le dossier `C:\Program Files\Eclipse Adoptium\jdk-21…`.

4. Dans le dossier `web` du projet, réinstalle les dépendances (il y en a de nouvelles) :

   ```bash
   cd web
   npm ci
   ```

5. **Adresse du serveur** pour l'app. Copie le fichier d'exemple :

   ```bash
   cp .env.native.example .env.native
   ```

   Ouvre `web/.env.native` et mets l'adresse HTTPS de ton VPS (la même que `DOMAIN` dans
   `deploy/vps.env`), par exemple `PUBLIC_PB_URL=https://ton-domaine`. Ce fichier n'est jamais
   commité. Sans lui, ou avec une adresse en `http://`, le build s'arrête avec un message clair :
   Android et iOS refusent le HTTP simple.

## 1. Préparer ton téléphone Android

1. **Réglages › À propos du téléphone** : touche **7 fois** « Numéro de build ». Le message
   « Vous êtes développeur » apparaît. Selon la marque, c'est parfois dans
   « Informations sur le logiciel ».
2. **Réglages › Système › Options pour les développeurs** : active **Débogage USB**.
3. Branche le téléphone au PC en USB, et accepte « Autoriser le débogage USB » sur le téléphone.

## 2. Construire et lancer l'app

Dans `web` :

```bash
npm run android
```

Cette commande :

1. construit l'interface en mode « app » (dans `web/build-native`, avec l'adresse de
   `.env.native`, sans service worker) ;
2. la copie dans le projet Android (`cap sync`) ;
3. ouvre **Android Studio** sur `web/android`.

Dans Android Studio :

- attends la fin de la synchronisation Gradle, en bas de la fenêtre. La première fois, elle peut
  prendre plusieurs minutes (téléchargements). Si Android Studio propose d'installer un
  composant ou une licence manquants, accepte ;
- en haut, choisis ton téléphone dans la liste des appareils ;
- clique sur **▶ Run**.

L'app **KinéSuivi** s'installe et s'ouvre sur le téléphone. Elle reste installée même une fois le
câble débranché. Elle cohabite avec la PWA si tu l'avais déjà installée.

### Variante : un fichier APK à installer sans câble

Dans Android Studio : **Build › Generate App Bundles or APKs › Generate APKs**. Clique ensuite
sur « locate » dans la notification : le fichier est
`web/android/app/build/outputs/apk/debug/app-debug.apk`. Copie-le sur le téléphone (câble, Drive,
e-mail à toi-même), ouvre-le et autorise l'installation d'applications inconnues pour cette
source. C'est une version de **test**, signée avec ta clé de débogage : elle n'est pas faite pour
être distribuée.

## 3. Tester (critères de validation de la phase 7)

- [ ] L'app démarre avec l'écran bleu au logo « K », puis la page de connexion.
- [ ] Connexion en patient (`leo` et ton `SEED_PASSWORD`) : les données viennent bien du VPS.
- [ ] Une séance : la **3D est fluide** (rotation au doigt, vitesse, vues).
- [ ] **Rappels** : menu « Rappels », coche « Activer les rappels », choisis l'heure et les
      jours, puis « Enregistrer ». Android demande l'autorisation d'envoyer des notifications :
      accepte.
- [ ] « Tester un rappel », puis verrouille le téléphone : la notification arrive environ
      10 secondes plus tard. Touche-la : l'app s'ouvre sur l'accueil patient.
- [ ] Le bouton retour d'Android revient à la page précédente.
- [ ] Après « Se déconnecter », les rappels sont supprimés du téléphone.
- [ ] **Export CSV** (A10) : en kiné, fiche d'un patient → « Séances (CSV) » : la feuille de
      partage s'ouvre ; choisis Drive ou Sheets : le fichier s'ouvre avec les accents et les
      colonnes justes. Fermer la feuille sans choisir n'affiche aucune erreur.
- [ ] **Guide vocal** (B3) : en séance, active « Guide vocal » : la voix annonce l'exercice,
      chaque série et la fin du repos (vérifie que le volume « média » est monté).
- [ ] **Mode sombre** (B1b) : téléphone en sombre → l'app est en sombre, icônes de la barre
      d'état lisibles.

## Mettre à jour l'app

**Depuis le 18/12/2026 (C7), l'interface se met à jour toute seule** dès que la mise à jour
automatique du VPS est en place (`docs/DEPLOIEMENT.md`, « Mise à jour automatique ») et que
l'APK contient la clé publique de signature (`web/live-update-public.pem`). Voir « Mise à jour
à chaud » ci-dessous. Refaire l'APK reste nécessaire dans les cas qui y sont listés.

À la main, après un `git pull` :

```bash
npm run android
```

Puis **▶ Run** de nouveau. Les données ne sont pas perdues : elles sont sur le VPS. Côté serveur,
rien à changer : le VPS accepte déjà les apps (origines `https://localhost` pour Android et
`capacitor://localhost` pour iOS, réglées à l'installation de la phase 6).

Seulement si tu modifies le logo (`web/assets/*.svg`), refais les icônes et les écrans de
démarrage :

```bash
npm run make:native-assets
```

## Mise à jour à chaud (C7)

**Principe.** Le VPS publie `/app-update/manifest.json` (version, taille, SHA-256, signature)
et `/app-update/bundle-<version>.zip` (l'interface native). L'app, au démarrage puis quand le
réseau revient ou après 6 h en arrière-plan :

1. dit au plugin que l'écran s'est bien affiché (`ready()`). Sans cet appel dans les 10 s
   (interface cassée), le plugin **revient seul** aux écrans de l'APK et bloque ce paquet ;
2. lit le manifeste ; ne fait rien pendant une séance (`/patient/seance`), ni si la version
   n'est pas plus récente, ni si l'APK est trop ancienne (`minNativeVersion`) ;
3. télécharge le paquet : le plugin vérifie la **signature RSA** avec la clé publique de l'APK
   et refuse tout paquet modifié ;
4. le choisit pour le **prochain démarrage** (jamais de rechargement pendant l'utilisation).

La séance faite hors ligne (file d'attente) et le cache des animations restent : l'origine de
l'app (`https://localhost`) ne change pas, seul le dossier des fichiers change (non vérifié sur
téléphone : c'est le test 1 de la liste ci-dessous).

**Quand refaire l'APK quand même.** Une mise à jour à chaud ne change que l'interface (HTML,
JS, CSS, avatar). Il faut une nouvelle APK quand :

- un **plugin natif** est ajouté ou mis à jour (`@capacitor/*`, `@capacitor-community/*`,
  `@capawesome/*` dans `web/package.json`). Le test `app-bundle.test.ts` échoue alors tant que
  `web/native-compat.json` n'est pas mis à jour : augmenter `versionCode` dans
  `web/android/app/build.gradle` **et** `minNativeVersion`. Les anciennes APK ne recevront plus
  les nouvelles interfaces (elles affichent « il faut d'abord installer la nouvelle app ») ;
- `capacitor.config.ts`, le code Java (`MainActivity.java`), les icônes ou le nom de l'app changent.

**Tests sur le téléphone** (à faire une fois, après l'étape 4 de la mise en place) :

1. **Hors ligne** : mode avion, fais une séance ; publie une nouvelle version (un commit sur
   `main`) ; quitte l'app (balaye-la des applis récentes), réactive le réseau, rouvre-la deux
   fois → la séance part bien vers le kiné, et le pied de page affiche la nouvelle version ;
2. **Animations** : ouvre un exercice déjà vu avant la mise à jour, en mode avion → l'animation
   s'affiche (cache gardé) ;
3. **Version qui ne démarre pas** (sans rien casser sur le serveur) : une fois une mise à jour
   à chaud en place (pied de page = version plus récente que l'APK), téléphone branché, ouvre
   `chrome://inspect` dans Chrome sur le PC → **inspect** sous KinéSuivi → onglet Console :
   `localStorage.setItem('kinesuivi:test-skip-ready', '1')`. Quitte l'app et rouvre-la : elle
   ne dit pas « prêt » (réglage effacé aussitôt lu) → en moins de 10 s elle revient à la
   version de l'APK ; au démarrage suivant, le pied de page dit « La dernière version n'a pas
   démarré » et ce paquet n'est plus repris (le suivant, oui) ;
4. **Nouvelle APK** : installer une APK plus récente → elle repart de ses propres écrans (le
   plugin oublie les paquets d'une ancienne APK).

## iOS (iPhone, iPad)

Construire une app iOS exige **un Mac avec Xcode**, sans exception : un iPad ne suffit pas. Le
projet est quand même prêt dans `web/ios`. Avec un Mac un jour : `npm ci`, `.env.native`, puis
`npm run ios`, qui ouvre Xcode. Ensuite, branche l'iPhone, choisis ton identifiant Apple
(gratuit) dans « Signing & Capabilities », puis ▶.

**Sur ton iPad dès maintenant** : utilise la PWA. Ouvre `https://ton-domaine` dans Safari, puis
**Partager › Sur l'écran d'accueil**. L'espace kiné est justement pensé pour tablette. Les
rappels de séance, eux, n'existent que dans les apps.

## En cas de problème

- **« Serveur injoignable » dans l’app** : vérifie l'adresse dans
  `web/.env.native`. Elle doit être en `https://`, sans `/` à la fin. Vérifie aussi que le site
  s'ouvre dans le navigateur du téléphone. Relance ensuite `npm run android`.
- **Voir les erreurs de l'app** : téléphone branché, ouvre `chrome://inspect` dans Chrome sur le
  PC. L'app apparaît sous ton téléphone : clique sur « inspect » pour avoir la console, comme
  pour un site.
- **Le rappel n'arrive pas** :
  - vérifie que les notifications de KinéSuivi sont autorisées dans les réglages du téléphone ;
  - certains téléphones (Xiaomi, Huawei, Samsung…) bloquent les apps en arrière-plan : mets
    KinéSuivi en « Pas de restriction » dans les réglages de batterie ;
  - sur Android 14 et plus, un rappel peut arriver avec quelques minutes de retard (alarmes
    « non exactes ») : c'est normal pour un pense-bête.
- **`npm ci` refuse de s'installer (« Unsupported engine »)** : Node est trop ancien, passe à
  Node 24 (étape 0).
- **« Cannot find a Java installation … languageVersion=21 »** : Java 21 manque ou n'est pas
  choisi comme « Gradle JDK » (étape 0.3). Choisis-le, puis **File › Sync Project with Gradle
  Files**.
- **« Android SDK path not specified »** : le SDK n'est pas installé. Ferme le projet, puis
  **More Actions › SDK Manager**. À côté de « Android SDK Location », clique sur **Edit** et
  garde le dossier proposé (`C:\Users\<toi>\AppData\Local\Android\Sdk`). Accepte chaque
  licence, puis **Finish**.
- **Gradle échoue dans Android Studio** : **File › Sync Project with Gradle Files**. Si ça ne
  suffit pas, envoie-moi le message d'erreur (onglet « Build » en bas).
