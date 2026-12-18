# KinéSuivi — Cahier des charges pour Claude Code

> Nom provisoire : **KinéSuivi**. Dossier du projet : `kine-app/`.
> Auteur : Nathan, étudiant en kinésithérapie. Ce document est la référence du projet : en cas de doute, c'est lui qui fait foi.

---

## 0. Comment utiliser ce document

- Ce fichier va dans `kine-app/docs/CAHIER_DES_CHARGES.md`.
- Claude Code le lit en entier avant de commencer, puis travaille **phase par phase** (section 13).
- Les décisions prises en cours de route sont notées dans `docs/JOURNAL.md` (date, décision, raison).
- Si quelque chose ici est faux ou impossible, Claude Code le signale et propose une alternative au lieu de contourner en silence.

---

## 1. Le projet en bref

Une application web (PWA), conçue pour devenir aussi une app Android et iOS avec la même base de code (section 12 bis), avec deux espaces :

- **Espace kiné** : registre de patients, bibliothèque d'exercices, création de programmes personnalisés (séries, répétitions, repos, fréquence), tableau de suivi (assiduité, douleur, alertes).
- **Espace patient** : programme du jour, chaque exercice montré par une **animation 3D** avec ses consignes, validation de la séance, note de douleur.

Toutes les animations 3D partagent **une seule direction artistique** : même personnage, même rendu, même lumière, mêmes angles de caméra (section 9).

### Ce que l'app N'EST PAS (important)

- Elle **ne pose aucun diagnostic**.
- Elle **ne recommande pas** d'exercice et **ne modifie jamais** un programme d'elle-même (pas de progression automatique, pas d'IA qui ajuste la charge, pas d'évaluation automatique de la qualité du mouvement).
- Elle **affiche, enregistre et alerte** selon des seuils que **le kiné fixe**. C'est le kiné qui décide de tout.

Raison : une app d'observance reste en dehors du statut de dispositif médical, alors qu'un logiciel qui propose un traitement ou analyse le patient pour décider bascule dans le règlement européen MDR (marquage CE, très coûteux). La qualification se fait au cas par cas : en cas de doute, ne pas coder la fonctionnalité et la noter dans `docs/JOURNAL.md`.

---

## 2. Contraintes non négociables

1. **Budget : 0 €.** Uniquement des outils gratuits ou open source. Aucun service qui demande une carte bancaire. Aucune API payante. Demander à Nathan avant d'ajouter toute dépendance. Seule exception future, décidée par Nathan : les comptes développeur des stores (section 12 bis).
2. **Données fictives uniquement.** Le prototype ne contient que des patients inventés. Le VPS de Nathan n'est pas certifié HDS : y mettre de vraies données de santé serait illégal. Un bandeau visible sur toutes les pages rappelle : « Prototype — données fictives uniquement ».
3. **Le kiné décide** (voir section 1).
4. **La meilleure solution, pas la plus simple** : Claude Code choisit l'approche la plus robuste et la plus maintenable, même si elle est avancée (TypeScript, abstractions utiles, architecture propre). Nathan pose ses questions quand il ne comprend pas, et Claude Code explique alors en détail. Les parties complexes sont commentées pour qu'on puisse les relire plus tard.
5. **Sécurité de base** dès le début : règles d'accès strictes (un patient ne voit que ses données, un kiné que ses patients), secrets hors du dépôt Git, HTTPS en ligne.
6. **Prêt pour Android et iOS dès le départ** : l'app est d'abord une PWA, mais tout le code doit pouvoir être emballé en applications natives avec Capacitor sans réécriture (section 12 bis).

---

## 3. Stack technique (tout gratuit)

| Besoin                                      | Outil                                                                                                                                         | Pourquoi                                                                                                                 |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Interface (kiné + patient)                  | **SvelteKit** en **TypeScript**, mode application statique (`adapter-static`, SPA avec `fallback: 'index.html'`, pas de rendu serveur) + Vite | Proche du HTML/CSS, rapide, typage pour un code fiable, et le build statique est exactement ce qu'il faut pour Capacitor |
| Application installable                     | **@vite-pwa/sveltekit**                                                                                                                       | PWA installable sur téléphone, cache des fichiers                                                                        |
| Applications Android / iOS                  | **Capacitor** (open source, équipe Ionic)                                                                                                     | Emballe la même app web en vraie app native, avec accès aux fonctions du téléphone (notifications locales, etc.)         |
| 3D                                          | **Three.js** (GLTFLoader, AnimationMixer, OrbitControls)                                                                                      | Standard du web, gratuit, lit les fichiers `.glb`                                                                        |
| Backend, base de données, comptes, fichiers | **PocketBase** (un seul exécutable, SQLite) + SDK JS `pocketbase`                                                                             | Très léger (tourne avec ~256 Mo de RAM), auth intégrée, règles d'accès, interface d'admin, migrations et hooks en JS     |
| Graphiques                                  | **Chart.js** (ou SVG fait main si plus simple)                                                                                                | Gratuit                                                                                                                  |
| Tests                                       | **Vitest**                                                                                                                                    | Tests de la logique (assiduité, alertes)                                                                                 |
| Code source                                 | **Git + GitHub** (dépôt privé gratuit)                                                                                                        | Historique, sauvegarde                                                                                                   |
| Hébergement du prototype                    | **VPS de Nathan**                                                                                                                             | Déjà payé                                                                                                                |
| HTTPS                                       | **Let's Encrypt** (automatique via PocketBase ou via le reverse proxy déjà présent sur le VPS)                                                | Gratuit                                                                                                                  |
| Modélisation / animation                    | **Blender**                                                                                                                                   | Gratuit                                                                                                                  |
| Personnage de base                          | **MakeHuman** (les exports sont sous licence CC0, usage commercial libre) ou mannequin stylisé fait dans Blender                              | Gratuit                                                                                                                  |
| Capture de mouvement                        | **Rokoko Vision** (offre gratuite limitée), **FreeMoCap** (open source), ou **animation à la main** dans Blender                              | Gratuit                                                                                                                  |

### Notes sur PocketBase

- PocketBase est encore en version 0.x : **épingler une version précise** (notée dans `pb/VERSION`) et lire la documentation **de cette version**, car l'API des hooks JS change entre versions.
- Le schéma de la base est décrit par des **migrations JS** dans `pb/pb_migrations/` (jamais modifié seulement à la main dans l'admin), pour pouvoir tout recréer à l'identique.
- La logique serveur (alertes, invitations) va dans `pb/pb_hooks/` pour qu'un patient ne puisse pas la contourner.
- En production, PocketBase sert aussi l'interface compilée depuis `pb_public/` : **un seul processus** à faire tourner sur le VPS.

---

## 4. Architecture

```
 Téléphone du patient               Ordinateur / tablette du kiné
 (PWA, puis app Android/iOS)        (PWA)
            \                                   /
             \_________ HTTPS ________________/
                            |
                 VPS de Nathan (prototype)
                 PocketBase (un seul exécutable)
                  ├─ API REST + temps réel
                  ├─ Authentification (kiné / patient)
                  ├─ Règles d'accès par collection
                  ├─ Hooks JS (alertes, invitations)
                  ├─ Fichiers (animations .glb, vignettes)
                  ├─ SQLite (pb_data/)
                  └─ pb_public/ = interface SvelteKit compilée
```

---

## 5. Structure du dépôt

```
kine-app/
├─ CLAUDE.md                  # règles courtes pour Claude Code (≤ 80 lignes)
├─ README.md                  # comment lancer le projet (pour Nathan)
├─ .gitignore                 # pb_data/, binaire pocketbase, .env, node_modules, *.blend1
├─ docs/
│  ├─ CAHIER_DES_CHARGES.md   # ce fichier
│  ├─ JOURNAL.md              # décisions prises, avec date et raison
│  └─ PIPELINE_3D.md          # guide pas à pas pour produire une animation (phase 3)
├─ web/                       # application SvelteKit (TypeScript)
│  ├─ src/lib/                # composants (Viewer3D, PainScale, etc.), client PocketBase
│  ├─ src/lib/platform.ts     # tout ce qui diffère entre PWA et app native
│  ├─ android/, ios/          # (phase 7) projets natifs générés par Capacitor
│  ├─ src/routes/kine/…       # espace kiné
│  ├─ src/routes/patient/…    # espace patient
│  └─ static/3d/avatar.glb    # le personnage unique
├─ pb/
│  ├─ VERSION                 # version épinglée de PocketBase
│  ├─ pb_migrations/          # schéma de la base
│  ├─ pb_hooks/               # logique serveur
│  └─ pb_public/              # (généré) build de web/
├─ assets-3d/                 # fichiers sources Blender (pas servis)
│  ├─ avatar/
│  ├─ exercices/
│  └─ scripts/export_clips.py # script Blender d'export des animations
└─ scripts/
   ├─ get-pocketbase.sh       # télécharge la version épinglée (Linux/Mac) + .ps1 pour Windows
   ├─ seed.js                 # données de démo fictives
   └─ deploy.sh               # build + envoi sur le VPS + redémarrage
```

---

## 6. Modèle de données (collections PocketBase)

Les règles d'accès ci-dessous expriment l'intention ; Claude Code les traduit dans la syntaxe de filtres PocketBase et **les teste** (phase 1).

### `users` (collection d'authentification intégrée)

| Champ | Type                       | Notes       |
| ----- | -------------------------- | ----------- |
| name  | texte                      |             |
| role  | select : `kine`, `patient` | obligatoire |

L'administrateur (Nathan) est le _superuser_ PocketBase, distinct des comptes de l'app.

### `patients`

| Champ                 | Type             | Notes                                                              |
| --------------------- | ---------------- | ------------------------------------------------------------------ |
| kine                  | relation → users | le kiné responsable                                                |
| user                  | relation → users | compte patient lié (vide tant que l'invitation n'est pas utilisée) |
| first_name, last_name | texte            | **fictifs**                                                        |
| birth_year            | nombre           | optionnel                                                          |
| reason                | texte            | motif de prise en charge, ex. « Rééducation genou après PTG »      |

Accès : le kiné voit et modifie ses patients ; le patient voit sa propre fiche (lecture seule).

### `patient_notes`

Notes privées du kiné (PocketBase gère les droits par enregistrement, pas par champ : d'où une collection séparée).
`patient`, `kine`, `text`. Accès : kiné responsable uniquement.

### `invitations`

`patient`, `code` (unique, 8 caractères faciles à lire), `expires_at`, `used` (booléen).
Accès : kiné uniquement. Le patient l'utilise via une **route personnalisée** (`pb_hooks`) : il saisit le code, choisit un mot de passe, son compte est créé et lié à sa fiche. **Pas d'e-mail nécessaire.**

### `exercises` (bibliothèque commune)

| Champ           | Type                 | Notes                                                                                          |
| --------------- | -------------------- | ---------------------------------------------------------------------------------------------- |
| slug            | texte unique         | kebab-case, ex. `pont-fessier`                                                                 |
| title           | texte                |                                                                                                |
| body_areas      | select multiple      | cheville, genou, hanche, rachis_lombaire, rachis_cervical, epaule, coude, poignet_main, global |
| type            | select               | mobilite, renforcement, etirement, proprioception, cardio, respiratoire                        |
| level           | nombre 1–3           |                                                                                                |
| start_position  | texte                | position de départ                                                                             |
| instructions    | éditeur              | déroulé du mouvement                                                                           |
| breathing       | texte                |                                                                                                |
| common_errors   | texte                | erreurs fréquentes                                                                             |
| precautions     | texte                | contre-indications, précautions                                                                |
| equipment       | select multiple      | aucun, chaise, elastique, ballon, step, tapis, poids                                           |
| animation       | fichier `.glb`       | max 3 Mo, clip d'animation seul (voir section 8)                                               |
| thumbnail       | fichier image        | vignette                                                                                       |
| easier / harder | relation → exercises | variante plus facile / plus difficile, choisie par le kiné (aucune bascule automatique)        |
| status          | select               | brouillon, a_valider, valide                                                                   |
| validated_by    | texte                | nom du kiné diplômé qui a validé le contenu                                                    |
| author          | relation → users     |                                                                                                |

Accès : tout utilisateur connecté lit les exercices `valide` ; les kinés lisent tout et créent/modifient.

### `daily_activities` (activité au quotidien — ajout du 17/12/2026, B6)

`patient`, `day` (« AAAA-MM-JJ », jour du calendrier du patient, ni futur ni plus de 30 jours —
hook), `kind` (marche, velo, autre), `minutes` (1–600) ; une ligne par patient, jour et activité.
Le patient crée, corrige et supprime les siennes ; son kiné les lit seulement.

### `exercise_dosages` (repères de dosage, kinés seulement — ajout du 17/12/2026)

| Champ            | Type                 | Notes                                                                              |
| ---------------- | -------------------- | ---------------------------------------------------------------------------------- |
| exercise         | relation → exercises | unique (un repère par exercice), supprimé avec l'exercice                          |
| dosage_reference | texte                | repères de la littérature, information pour le kiné, jamais appliquée au programme |

Accès : kinés seulement (lecture, création, modification) ; suppression réservée à l'admin.
Un patient ne l'obtient par aucune requête (ni lecture, ni `expand`, ni filtre).

### `programs`

| Champ                 | Type          | Notes                                                                                             |
| --------------------- | ------------- | ------------------------------------------------------------------------------------------------- |
| patient               | relation      |                                                                                                   |
| kine                  | relation      |                                                                                                   |
| title, goal           | texte         |                                                                                                   |
| start_date, end_date  | date          | fin optionnelle                                                                                   |
| active                | booléen       | un seul programme actif par patient                                                               |
| sessions_per_week     | nombre 1–14   | fréquence prévue                                                                                  |
| pain_threshold        | nombre 0–10   | défaut 6, fixé par le kiné                                                                        |
| auto_pause_on_pain    | booléen       | défaut vrai, fixé par le kiné                                                                     |
| inactivity_days_alert | nombre        | défaut 4, fixé par le kiné                                                                        |
| activity_goal_minutes | nombre 0–3000 | objectif d'activité hebdomadaire fixé par le kiné ; 0 = aucun (défaut) — ajout du 17/12/2026 (B6) |
| effort_threshold      | nombre 0–10   | seuil d'effort perçu fixé par le kiné ; 0 = pas d'alerte (défaut) — ajout du 17/12/2026           |

### `program_items`

`program`, `exercise`, `order`, `sets`, `reps` (optionnel), `hold_seconds` (optionnel, pour les maintiens), `rest_seconds`, `side` (gauche, droite, les_deux, sans_objet), `load` (texte, ex. « élastique rouge »), `custom_instructions`, `status` (actif, en_pause, arrete), `pause_reason`.

Accès : kiné responsable en lecture/écriture ; patient en lecture seule.

### `sessions` (une séance réalisée)

`patient`, `program`, `pain_before` (0–10), `pain_after` (0–10), `feeling` (facile, adapte, difficile), `comment`, `created` (auto),
`effort_rpe` (effort perçu CR10 de Borg, « 0 » à « 10 », vide = non renseigné) et `duration_minutes` (0 = non renseignée) — ajout du 17/12/2026 (B5).
Accès : le patient crée les siennes ; le kiné responsable les lit. Personne ne les modifie après coup.

### `session_items`

`session`, `program_item`, `done` (booléen), `sets_done`, `pain` (0–10, optionnel).

### `alerts`

`patient`, `kine`, `program_item` (optionnel), `type` (douleur_elevee, douleur_en_hausse, inactivite, effort_eleve), `message`, `read` (booléen).
Créées **uniquement par les hooks serveur**. Le kiné les lit et les marque comme lues.

---

## 7. Fonctionnalités

### 7.1 Espace kiné (ordinateur et tablette d'abord)

- **Connexion.**
- **Tableau de bord** : alertes non lues en haut, puis liste des patients avec : assiduité sur 7 jours (pastille), date de la dernière séance, nombre d'alertes.
- **Fiche patient** : informations, programme actif, assiduité (7 jours et depuis le début), courbe de douleur (avant/après par séance), historique des séances, notes privées, bouton « Créer une invitation » (affiche le code en grand pour le donner au patient).
- **Éditeur de programme** : recherche dans la bibliothèque (filtres zone, type, matériel, niveau), ajout d'exercices, réglages par exercice (séries, répétitions ou maintien, repos, côté, charge, consignes perso), réordonnancement, aperçu 3D, réglages de sécurité du programme (seuil de douleur, pause automatique, jours d'inactivité).
- **Remettre en route** un exercice mis en pause (avec motif).
- **Bibliothèque** : liste avec vignettes, fiche exercice, création/modification, envoi du fichier d'animation, aperçu 3D, statut de validation.
- **Imprimer le programme** : page d'impression propre (CSS `@media print`) avec vignettes et consignes, pour les patients sans smartphone. Pas de librairie PDF : l'impression du navigateur suffit.

### 7.2 Espace patient (téléphone d'abord)

- **Première connexion** avec le code d'invitation, choix du mot de passe.
- **Accueil** : « Ma séance du jour », bouton « Commencer », nombre de séances faites cette semaine sur l'objectif (ex. 2/3).
- **Déroulé de la séance** :
  1. Douleur avant (échelle 0–10, gros boutons).
  2. Pour chaque exercice : animation 3D en boucle, consignes, séries × répétitions (ou durée du maintien), côté, charge ; bouton « Série faite » qui compte ; minuteur de repos automatique ; boutons « Fait » / « Pas fait ».
  3. Fin : douleur après, ressenti (facile / adapté / difficile), commentaire libre.
  4. Envoi, message d'encouragement.
- **Si la douleur dépasse le seuil du kiné** : message clair « Arrête cet exercice et contacte ton kiné. Il a été prévenu. » L'exercice concerné apparaît « en pause » si le kiné a activé la pause automatique.
- **Historique** : calendrier simple des séances faites.
- **Installable** sur l'écran d'accueil (PWA).

### 7.3 Sécurité et alertes (règles exactes, dans `pb_hooks`)

Déclenchées à la création d'une `session` (et par une tâche planifiée quotidienne pour l'inactivité) :

1. **Douleur élevée** : si `pain_after` ≥ `pain_threshold` du programme, ou si un `session_items.pain` ≥ seuil → alerte `douleur_elevee`. Si `auto_pause_on_pain` est activé, le ou les `program_items` concernés passent `en_pause` avec le motif « Douleur X/10 le JJ/MM ». (Si la douleur après est élevée sans exercice précis, on alerte sans mettre de pause.)
2. **Douleur en hausse** : `pain_after` strictement croissant sur les 3 dernières séances → alerte `douleur_en_hausse` (information seulement, aucune pause).
3. **Inactivité** : aucune séance depuis `inactivity_days_alert` jours → alerte `inactivite` (une seule alerte tant qu'il n'y a pas de nouvelle séance).
4. **Effort ressenti** (17/12/2026) : si le kiné a fixé `effort_threshold` (> 0) et que l'effort de fin de séance l'atteint ou le dépasse → alerte `effort_eleve`, information seulement (aucune pause, aucun changement).

Aucune autre règle. **Jamais** de modification des séries, répétitions ou charges par le système.

### 7.4 Calcul de l'assiduité (fonction pure, testée avec Vitest)

- **7 derniers jours** : `min(100 %, séances réalisées sur 7 jours / sessions_per_week)`.
- **Depuis le début** : `séances réalisées / (semaines écoulées depuis start_date × sessions_per_week)`, plafonné à 100 %.
- **Par exercice** : `fois où l'exercice est « fait » / nombre de séances réalisées`.
- Couleurs des pastilles : ≥ 80 % vert, 50–79 % orange, < 50 % rouge (toujours accompagnées du chiffre, jamais la couleur seule).

---

## 8. Le lecteur 3D (`web/src/lib/Viewer3D.svelte`)

- **Un seul personnage** (`static/3d/avatar.glb`) chargé une fois et mis en cache.
- **Chaque exercice = un clip d'animation seul** (squelette, sans maillage) dans un fichier `.glb` léger, avec **exactement les mêmes noms d'os** que l'avatar. Le lecteur applique le clip à l'avatar avec `AnimationMixer`. Avantage : fichiers légers et cohérence visuelle garantie.
- Contrôles : lecture/pause, vitesse (×0,5 / ×1), 3 vues prédéfinies (face, profil, trois-quarts) + rotation libre au doigt, **miroir gauche/droite** (inversion de l'échelle X du modèle, matériaux en double face).
- Boucle continue ; une boucle = une répétition.
- Indicateur de chargement ; message clair si le fichier manque.
- **Sans avatar disponible** (début du projet) : afficher un mannequin provisoire simple (formes géométriques) et un message « Animation à venir », pour que le reste de l'app avance sans attendre la 3D.
- Performance : viser 30 images/s sur un téléphone d'entrée de gamme ; limiter la résolution (`setPixelRatio(Math.min(devicePixelRatio, 2))`), une seule ombre douce, libérer la mémoire (`dispose`) en quittant la page.
- Les fichiers `.glb` sont mis en cache par la PWA pour fonctionner sans réseau une fois vus.
- Plus tard (hors prototype) : surbrillance des muscles ciblés.

---

## 9. Charte artistique 3D (à respecter pour chaque exercice)

- **Personnage** : mannequin neutre et stylisé, proportions réalistes (c'est de la rééducation), visage très simplifié, tenue de sport unie. Évite l'effet « faux humain ».
- **Matériau** : couleur unie mate (gris clair chaud), légère ombre portée au sol. Pas de texture réaliste.
- **Couleur d'accent** : une seule (définie dans `docs/JOURNAL.md` au moment du choix), réservée au matériel et plus tard aux muscles ciblés.
- **Décor** : fond uni clair, sol simple. Rien d'autre.
- **Matériel** (chaise, élastique, ballon, step, tapis, poids) : objets simples, mêmes règles de couleur.
- **Lumière** : même réglage pour tous (une lumière principale + lumière d'ambiance), défini une fois dans le lecteur.
- **Caméra** : mêmes 3 vues et même focale pour tous, cadrage du corps entier.
- **Rythme** : vitesse réelle (environ 2 à 4 s par répétition), même pose au début et à la fin pour une boucle sans à-coup.
- **Nommage** : `slug-de-l-exercice.glb`, identique au `slug` de la base.

---

## 10. Production des animations (travail de Nathan, outillé par Claude Code)

Chaîne gratuite :

1. **Personnage** : export depuis MakeHuman (CC0) ou mannequin fait dans Blender → squelette compatible avec les clips de capture (Claude Code aide à choisir et documente les noms d'os retenus).
2. **Mouvement**, au choix selon l'exercice :
   - animation **à la main** dans Blender (souvent le plus propre pour des mouvements simples comme une flexion de genou) ;
   - **Rokoko Vision** à partir d'une vidéo filmée au téléphone (offre gratuite limitée en secondes par mois) ;
   - **FreeMoCap** (open source, deux webcams).
     Conseils de tournage : trépied, bonne lumière, fond uni, corps entier dans le cadre, une vidéo par exercice.
3. **Nettoyage** dans Blender : pieds qui ne glissent pas, boucle propre, côté correct.
4. **Export** : `assets-3d/scripts/export_clips.py` (script Python pour Blender, écrit par Claude Code) exporte chaque action en `.glb` séparé, sans maillage, au bon nom.
5. **Envoi** dans la fiche de l'exercice depuis l'espace kiné.

Claude Code rédige `docs/PIPELINE_3D.md` : un guide pas à pas pour débutant, avec captures des réglages d'export.

---

## 11. Interface et accessibilité

- Interface **en français**, tutoiement côté patient, ton simple et rassurant.
- Patient : mobile d'abord, **gros boutons** (au moins 48 px), gros texte, contraste élevé, une action principale par écran (certains patients sont âgés).
- Kiné : tablette et ordinateur d'abord, informations denses mais lisibles.
- Jamais d'information portée uniquement par la couleur.
- Thème clair par défaut. Style sobre et cohérent, une couleur principale.
- Bandeau permanent « Prototype — données fictives uniquement ».

---

## 12. Hébergement sur le VPS (prototype)

**Règle d'or : Claude Code ne modifie rien sur le VPS sans l'accord explicite de Nathan, commande par commande pour tout ce qui touche à l'existant.**

1. **Audit en lecture seule** d'abord : système, RAM, disque, ports utilisés, services en place (`uname -a`, `free -h`, `df -h`, `ss -tlnp`, `systemctl list-units --type=service --state=running`, présence de Docker, nginx, Caddy). Rapport à Nathan.
2. **Ne jamais toucher aux services existants.** Installer l'app à part : utilisateur système dédié, dossier `/opt/kine-app/`.
3. **Domaine** : un sous-domaine du domaine de Nathan s'il en a un, sinon un sous-domaine gratuit (type DuckDNS). Le HTTPS est obligatoire (une PWA ne s'installe pas sans).
4. **HTTPS** :
   - si les ports 80/443 sont libres : PocketBase gère seul le certificat Let's Encrypt (`serve` avec le nom de domaine) ;
   - sinon : ajouter un bloc au reverse proxy existant (nginx/Caddy) vers `127.0.0.1:8090`, sans modifier le reste de sa configuration.
5. **Service systemd** pour redémarrer PocketBase automatiquement.
6. **Pare-feu** (si absent, le proposer), connexion SSH par clé.
7. **Sauvegardes** : sauvegardes intégrées de PocketBase + copie automatique quotidienne, en en gardant 7.
8. **Pas d'indexation** par les moteurs de recherche (`robots.txt` + balise `noindex`).
9. Interface d'admin PocketBase (`/_/`) protégée par un mot de passe fort.
10. `scripts/deploy.sh` : build de l'interface → copie dans `pb_public` → envoi des migrations, hooks et build → redémarrage du service.

---

## 12 bis. Applications Android et iOS (Capacitor)

Une seule base de code : la même app SvelteKit sert de PWA **et** d'app native. Capacitor génère les dossiers `web/android/` et `web/ios/`, qui sont de vrais projets natifs.

### Règles à respecter dès la phase 0 (pour ne rien réécrire plus tard)

- Build **100 % statique**, aucune dépendance au rendu serveur.
- **URL de l'API configurable** (`PUBLIC_PB_URL` dans `.env`) : dans l'app native, l'interface est servie depuis le téléphone, donc les appels vont vers l'URL complète du serveur. Configurer les origines autorisées (CORS) de PocketBase pour le domaine web et les origines Capacitor.
- **Couche `src/lib/platform.ts`** : tout ce qui dépend de la plateforme passe par elle (détection native/web, notifications, stockage, ouverture de liens). Le reste du code ne sait pas s'il tourne en PWA ou en app.
- **Zones sûres** (encoche, barre du bas) gérées en CSS avec `env(safe-area-inset-*)`.
- **Pas de service worker dans l'app native** (les fichiers sont déjà dans l'app) ; il reste actif pour la PWA.
- **Fichiers 3D** : l'avatar est embarqué dans l'app ; les clips sont téléchargés depuis le serveur puis gardés en cache.
- Navigation interne uniquement ; les liens externes s'ouvrent dans le navigateur du téléphone.

### Ce que les apps natives apportent

- **Rappels de séance** en notifications locales (plugin `@capacitor/local-notifications`, gratuit, sans serveur de notifications).
- Présence dans les stores, ce qui rassure les patients.
- Plus tard si besoin : retour haptique, maintien de l'écran allumé pendant la séance.

### Outils et coûts

| Étape                              | Gratuit ? | Notes                                                                                                                           |
| ---------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Construire et tester l'app Android | Oui       | Android Studio (Windows, Mac ou Linux) ; installation directe d'un fichier APK sur son propre téléphone                         |
| Construire et tester l'app iOS     | Oui       | Nécessite **un Mac avec Xcode** ; test gratuit sur son propre iPhone                                                            |
| Publier sur Google Play            | Non       | Frais d'inscription uniques ; les nouveaux comptes personnels doivent passer par une période de test fermé avant la publication |
| Publier sur l'App Store            | Non       | Abonnement annuel ; pour une app de santé, Apple exige un compte **organisation** (société), pas un compte individuel           |

Tant que l'app est un prototype aux données fictives, on reste sur la PWA et les tests directs sur téléphone : **0 €**.

---

## 13. Phases de développement

Chaque phase se termine par : un récapitulatif pour Nathan, **comment tester** (étapes concrètes), un commit Git, la mise à jour de `docs/JOURNAL.md`. Puis Claude Code **s'arrête** et attend le feu vert.

### Phase 0 — Installation (en local)

- Structure du dépôt, `.gitignore`, `README.md`, `CLAUDE.md`, `docs/JOURNAL.md`.
- Script de téléchargement de PocketBase (version épinglée), projet SvelteKit en mode statique.
- Une page d'accueil qui se connecte à PocketBase via `PUBLIC_PB_URL`, et un premier `platform.ts` (section 12 bis).
- ✅ Validé quand : Nathan lance PocketBase et l'interface avec 2 commandes décrites dans le README, ouvre l'admin, voit la page d'accueil.

### Phase 1 — Base de données et règles d'accès

- Migrations de toutes les collections de la section 6, avec leurs règles d'accès.
- `scripts/seed.js` : 2 kinés fictifs, 4 patients fictifs (noms manifestement inventés), 5 exercices de démo (section 16), 1 programme actif par patient, quelques séances passées.
- Test automatique des règles : un patient ne peut lire ni les données d'un autre patient, ni les notes du kiné ; un kiné ne voit pas les patients d'un autre kiné.
- ✅ Validé quand : les tests de règles passent et le seed se relance sans erreur.

### Phase 2 — Espace kiné

- Connexion, tableau de bord, patients (créer, modifier, voir), notes privées, invitations, bibliothèque (liste, fiche, édition, envoi de fichiers), éditeur de programme.
- ✅ Validé quand : Nathan crée un patient, lui compose un programme de 4 exercices et génère un code d'invitation.

### Phase 3 — Lecteur 3D et outillage

- Composant `Viewer3D` (section 8) avec mannequin provisoire.
- Script Blender `export_clips.py` et guide `docs/PIPELINE_3D.md`.
- ✅ Validé quand : un clip de test s'affiche sur un téléphone, avec vitesse, vues et miroir.

### Phase 4 — Espace patient

- Code d'invitation, accueil, déroulé complet de la séance, historique, PWA installable.
- ✅ Validé quand : Nathan, depuis son téléphone, active un compte patient, fait une séance complète et la retrouve côté kiné.

### Phase 5 — Suivi et sécurité

- Hooks d'alertes (section 7.3), tâche quotidienne d'inactivité, calculs d'assiduité testés (section 7.4), graphiques, page d'impression.
- ✅ Validé quand : une douleur au-dessus du seuil crée une alerte et met l'exercice en pause, et les tests Vitest passent.

### Phase 6 — Mise en ligne sur le VPS

- Section 12, étape par étape, avec l'accord de Nathan.
- ✅ Validé quand : l'app est accessible en HTTPS, installable sur téléphone, et une sauvegarde a été restaurée avec succès pour test.

### Phase 7 — Applications Android et iOS (tests, sans publication)

- Ajout de Capacitor, génération des projets `android/` et `ios/`, icônes et écran de démarrage, rappels de séance en notifications locales via `platform.ts`.
- Guide `docs/APPS_NATIVES.md` : comment construire et installer l'app sur son propre téléphone.
- ✅ Validé quand : l'app Android tourne sur le téléphone de Nathan (et l'app iOS si un Mac est disponible), connectée au serveur du VPS, avec la 3D fluide et un rappel de séance qui s'affiche.

### Plus tard (hors prototype)

Mode hors ligne complet avec synchronisation, surbrillance des muscles, plusieurs avatars, publication sur les stores, tests avec de vrais kinés.

---

## 14. Règles de travail pour Claude Code

- Parler **en français** à Nathan. Ne pas hésiter à utiliser du code avancé quand c'est la meilleure solution ; quand Nathan demande une explication, la donner en détail, avec des exemples.
- **Une phase à la fois.** Ne pas commencer la suivante sans feu vert.
- Avant d'écrire du code, poser les questions bloquantes (5 au maximum).
- Aucune dépendance payante ; demander avant toute nouvelle dépendance, en donnant sa licence.
- **Jamais de vraies données patients**, même pour tester.
- Aucune fonctionnalité qui diagnostique, recommande ou modifie un traitement automatiquement.
- Noms de code (variables, fonctions, champs) en anglais ; textes de l'interface et commentaires en français.
- Code typé (TypeScript), bien découpé, avec des abstractions quand elles servent vraiment (ex. `platform.ts`, client de données) ; commenter les parties complexes.
- Toujours vérifier qu'une fonctionnalité marche aussi dans l'app native (section 12 bis), pas seulement dans le navigateur.
- Tester la logique métier (assiduité, alertes, règles d'accès).
- Secrets dans `.env` (jamais commité) ; fournir un `.env.example`.
- Petits commits clairs.
- Sur le VPS : audit en lecture seule d'abord, rien sans accord, ne jamais toucher à l'existant.
- Mettre à jour `CLAUDE.md` et `docs/JOURNAL.md` quand une règle ou une décision change.

---

## 15. Avant de passer à de vrais patients (hors périmètre du prototype)

Ne pas coder, mais garder en tête :

- **Hébergement certifié HDS** obligatoire (OVHcloud, Scaleway, Clever Cloud, Scalingo, etc. ; vérifier le coût de l'offre HDS). PocketBase peut y être déplacé tel quel.
- **RGPD** : registre des traitements, information des patients, durée de conservation, droit d'accès et de suppression.
- **Structure juridique** (micro-entreprise ou société), conditions d'utilisation précisant que le kiné reste seul décisionnaire. Pour l'App Store, une société est nécessaire : Apple refuse les apps de santé publiées par un compte individuel.
- **Comptes développeur** Google Play et Apple, et formulaires spécifiques aux apps de santé des deux stores.
- **Validation clinique** de chaque fiche exercice par un kiné diplômé.
- Revoir la qualification « dispositif médical » si de nouvelles fonctionnalités sont envisagées.

---

## 16. Exercices de démo (contenu à faire valider par un kiné diplômé)

Statut `a_valider` dans le seed :

1. **Pont fessier** — renforcement, hanche/rachis lombaire, tapis.
2. **Assis-debout depuis une chaise** — renforcement, genou/hanche, chaise.
3. **Élévation jambe tendue allongé** — renforcement, genou, tapis.
4. **Flexion-extension de genou assis** — mobilité, genou, chaise.
5. **Rotation externe d'épaule à l'élastique** — renforcement, épaule, élastique.

Pour chacun, le seed remplit position de départ, déroulé, respiration, erreurs fréquentes et précautions avec un texte clair et prudent, en signalant qu'il doit être relu.
