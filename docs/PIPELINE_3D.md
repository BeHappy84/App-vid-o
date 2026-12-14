# Guide 3D — de Blender au lecteur de KinéSuivi

Ce guide est écrit pour un débutant en 3D. Il explique comment fabriquer l'animation d'un
exercice et l'envoyer dans l'app. Tout est gratuit.

> **En une phrase** : un **avatar** unique (le personnage) + un petit fichier **clip** par
> exercice (seulement le squelette qui bouge). Le lecteur pose le clip sur l'avatar en
> associant les os **par leur nom**. Les noms d'os sont donc la règle n° 1.

---

## 1. Ce dont tu as besoin

| Outil                                                                   | Prix    | Licence                | Pour quoi              |
| ----------------------------------------------------------------------- | ------- | ---------------------- | ---------------------- |
| [Blender](https://www.blender.org/download/) (5.x)                      | gratuit | GPL                    | animer et exporter     |
| `assets-3d/avatar/mannequin-reference.glb` (dans le dépôt)              | —       | —                      | le squelette de départ |
| `assets-3d/scripts/export_clips.py` (dans le dépôt)                     | —       | —                      | l'export automatique   |
| [MakeHuman](http://www.makehumancommunity.org/) (données, déjà utilisé) | gratuit | CC0 (données du corps) | l'avatar définitif     |

Installe Blender sur Windows avec l'installeur `.msi` (ou depuis le Microsoft Store).

---

## 2. Les noms d'os (à respecter à la lettre)

Style « Game engine » (celui que MakeHuman exporte). `_l` = côté **gauche du patient**,
`_r` = côté droit. Le personnage regarde vers l'avant ; dans Blender, c'est la vue
« Front » (touche `1` du pavé numérique) qui le montre de face.

| Zone         | Os                                                                        |
| ------------ | ------------------------------------------------------------------------- |
| Centre       | `root` (au sol), `pelvis` (bassin)                                        |
| Colonne      | `spine_01`, `spine_02`, `spine_03`, `neck_01`, `head`                     |
| Bras gauche  | `clavicle_l`, `upperarm_l`, `lowerarm_l`, `hand_l`                        |
| Bras droit   | `clavicle_r`, `upperarm_r`, `lowerarm_r`, `hand_r`                        |
| Jambe gauche | `thigh_l` (cuisse), `calf_l` (jambe), `foot_l` (pied), `ball_l` (orteils) |
| Jambe droite | `thigh_r`, `calf_r`, `foot_r`, `ball_r`                                   |

Des os en plus (doigts…) ne gênent pas. Il en manque un, ou il est mal écrit ? Le script
d'export refuse d'exporter et te dit lequel.

**Ce qui est pris en compte dans un clip :**

- les **rotations** de tous les os ;
- la **position** de `root` et `pelvis` seulement (s'asseoir, se lever, transférer son poids).
  Elle est appliquée **en relatif** (« le bassin descend de 30 cm »), donc ça marche même
  si l'avatar n'a pas la même taille ;
- tout le reste (positions des membres, échelles) est ignoré.

---

## 3. Premier clip pas à pas (animation à la main)

C'est le plus simple et souvent le plus propre pour des mouvements de rééducation.

### 3.1 Préparer le fichier

**Raccourci** : `assets-3d/exercices/mes-animations.blend` est déjà prêt (non versionné). Il
contient le **vrai avatar** (`web/static/3d/avatar.glb` importé : mêmes os, mêmes
proportions que dans l'app, vérifié le 12/12/2026 : un clip exporté de ce fichier place la
main à 2 mm près au même endroit dans le lecteur). Os en angles X/Y/Z, positions bloquées
sauf `root` et `pelvis` (les seules exportées), sol gris non exporté, 24 im/s, images 1 à 73.

Repères dans Blender : le personnage regarde vers **−Y** ; son côté **gauche** est vers
**+X**. Avec `R` puis un axe (axes du monde par défaut) : flexion de hanche gauche
`thigh_l` → `R X -90` ; flexion du genou `calf_l` → `R X 90` ; abduction de l'épaule gauche
`upperarm_l` → `R Y -90`.

Pour repartir de zéro :

1. Ouvre Blender → _File › New › General_. Supprime le cube, la caméra et la lumière :
   `A` (tout sélectionner) puis `X` › _Delete_.
2. _File › Import › glTF 2.0 (.glb/.gltf)_ → choisis
   `assets-3d/avatar/mannequin-reference.glb`. Le mannequin gris apparaît avec son squelette.
3. _File › Save As_ → par exemple `assets-3d/exercices/genou.blend`. Un fichier `.blend`
   peut contenir **plusieurs exercices** (une action par exercice).

### 3.2 Animer

1. Clique sur le squelette (les os), puis `Ctrl+Tab` → **Pose Mode**.
2. En bas, ouvre la **Timeline**. Règle _Start_ = 1. La vitesse de la scène est de 24 images/s
   par défaut : une répétition de 3 s = image 1 à image 73.
3. Image 1 : sélectionne les os qui vont bouger, `I` → _Rotation_ (ou _Location & Rotation_
   pour `pelvis`) : c'est la **pose de départ**.
4. Avance (ex. image 30), tourne l'os (`R`, puis `X`, `Y` ou `Z` pour bloquer l'axe, puis
   l'angle au clavier, ex. `R X 90`), puis `I` à nouveau.
5. **Boucle propre** : à la dernière image (ex. 73), remets **exactement** la pose de départ.
   Le plus sûr : dans le _Dope Sheet_, sélectionne les clés de l'image 1, `Ctrl+C`, va à
   l'image 73, `Ctrl+V`.
6. Rythme : **2 à 4 secondes** par répétition, à vitesse réelle (charte, section 9 du cahier des
   charges).
7. **Exercice d'un seul côté : anime toujours le côté GAUCHE** (os `_l`). Quand le kiné prescrit
   l'exercice côté droit, l'espace patient affiche automatiquement l'animation en miroir. Un
   seul clip suffit donc pour les deux côtés. Pour un exercice « des deux côtés » ou sans côté,
   anime le mouvement tel quel.

### 3.3 Nommer l'action = nommer le fichier

1. Ouvre le **Dope Sheet** et passe-le en mode **Action Editor**.
2. Renomme l'action avec le **titre ou l'identifiant de l'exercice** : « Pont fessier » donne
   `pont-fessier.glb`, exactement comme l'**Identifiant** affiché sur la fiche de l'exercice
   dans l'app.
3. Clique sur l'**icône bouclier** (_Fake User_) à côté du nom : sans ça, Blender peut
   supprimer une action non utilisée à l'enregistrement.
4. Pour un autre exercice dans le même fichier : bouton _New_ (ou la copie) dans l'Action
   Editor, renomme, anime, bouclier.

Une action dont le nom commence par `_` (ex. `_brouillon`) n'est pas exportée.

### 3.4 Exporter avec le script

1. Enregistre le `.blend` (`Ctrl+S`).
2. Onglet **Scripting** (en haut) → _Open_ → `assets-3d/scripts/export_clips.py` → bouton
   **▶ (Run Script)**.
3. Les fichiers `.glb` sont créés dans un dossier `export_glb` à côté du `.blend`. Le compte
   rendu s'affiche dans la console (_Window › Toggle System Console_ sous Windows) :

   ```text
   KinéSuivi — squelette « mannequin », export vers …\export_glb
     ✔ flexion-genou-test.glb (3.0 s, 20 Ko)
   Terminé.
   ```

   Il prévient aussi si la boucle « saute », si la durée sort de 2 à 4 s ou si le fichier
   dépasse 3 Mo.

Tu n'as aucun réglage d'export à faire à la main : le script fixe ceux qu'il faut (GLB, Y vers
le haut, squelette seul, animation active, échantillonnage de chaque image).

Variante en ligne de commande (PowerShell), utile pour tout réexporter d'un coup :

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" assets-3d\exercices\genou.blend `
  --background --python assets-3d\scripts\export_clips.py -- --out assets-3d\exercices\export_glb
```

### 3.5 Envoyer dans l'app

1. Espace kiné → **Bibliothèque** → l'exercice → **Modifier**.
2. Section _Fichiers_ → _Animation 3D_ → choisis le `.glb`. **Un aperçu 3D apparaît tout de
   suite**, avant l'enregistrement : vérifie le mouvement, le côté (bouton _Miroir_) et les
   3 vues.
3. **Enregistrer**. La fiche de l'exercice joue maintenant l'animation.

### 3.6 Exercices de démo : où ranger un clip fait dans Blender

Les clips des exercices de démo sont **générés par le code** dans `assets-3d/exercices/`, et
`npm run make:clips` réécrit **tous** ces fichiers. Un clip fait ou retouché dans Blender va
donc ailleurs, dans un dossier qu'aucun script n'écrit :

```text
assets-3d/exercices-blender/<slug>.glb        ← clip exporté par export_clips.py
assets-3d/exercices-blender/sources/<slug>.blend   ← (optionnel) fichier Blender source
```

- Le seed (`scripts/seed.js`) et les vignettes (`make-thumbnails.mjs`) prennent la version
  Blender quand elle existe, sinon la version générée (`scripts/exercise-assets.js`).
- `make:clips` continue de générer la version de secours et affiche les exercices
  « remplacés par Blender ».
- `npm test` vérifie chaque clip de ce dossier, comme les clips générés
  (`web/src/lib/viewer/blender-clips.test.ts`) : fiche existante, tous les os, < 3 Mo,
  boucle sans saut (< 5 mm), ni sous le sol ni en l'air (2,5 cm, mesuré sur le mannequin),
  matériel de la fiche présent (chaise, tapis, élastique, marche, haltère).
- Vignette : `node scripts/make-thumbnails.mjs` refait celle d'un clip Blender plus récent
  qu'elle (PocketBase + seed relancé avant).
- **Un .blend par exercice** : la cadence (images/s) est commune à tout le fichier ; les
  clips générés sont à 30 im/s, un clip fait à la main souvent à 24.

### 3.7 Retoucher un clip existant (import_clip.py)

Pour partir d'un clip existant au lieu de repartir de zéro :

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" assets-3d\exercices-blender\sources\pont-fessier.blend `
  --background --python assets-3d\scripts\import_clip.py -- --save assets-3d\exercices\pont-fessier.glb
```

(ou dans Blender : onglet _Scripting_ › ouvrir `import_clip.py` › ▶, une fenêtre demande les
`.glb`). Le clip devient une action `<slug>` (bouclier activé) sur le squelette de la scène ;
s'il n'y en a pas, l'avatar de l'app est importé d'abord. Le matériel va dans une collection
`<slug>`. Les rotations sont en angles X/Y/Z, avec une clé par image (clips générés à
30 im/s) : pour retoucher plus facilement, _Graph Editor_ › _Key_ › _Decimate_ réduit le
nombre de clés.

Pourquoi un script : un clip n'a pas de maillage, et l'import glTF de Blender en fait une
chaîne d'Empties (un par os), pas un squelette. Le script recopie la pose de chaque Empty
sur l'os du même nom, image par image, en tenant compte de l'orientation que Blender donne
aux os à l'import.

**Aller-retour vérifié** (12/12/2026) : import puis `export_clips.py` redonne le même clip,
écart < 0,000001 sur les rotations et 0 mm sur les déplacements, matériel identique
(`assets-3d/scripts/compare_clips.py original.glb retour.glb`, Python seul, sans Blender).

---

## 4. Le clip de test et la page de test

- `web/static/3d/clip-test.glb` : flexion du genou gauche debout, 3 s. Il est fabriqué par le
  code (`cd web && npm run make:test-assets`, avec Node 22.18 ou plus récent), sans Blender.
- Page **Bibliothèque › Tester le lecteur 3D** : ce clip avec tous les contrôles, et la liste
  de ce qu'il faut vérifier.

- `assets-3d/exercices/<slug>.glb` : les animations des **15 exercices de démo**, elles aussi
  fabriquées par le code (`npm run make:clips`) à partir de poses clés décrites dans
  `web/src/lib/viewer/exercise-clips.ts` (moteur : `clip-builder.ts` — pieds et mains « posés »
  qui ne glissent pas, mannequin recalé au sol). Le seed les envoie dans la base avec leur
  vignette (`<slug>.jpg`). C'est une base de travail : un clip fait dans Blender (ou en capture
  de mouvement) peut remplacer n'importe laquelle, sur la fiche de l'exercice.

### 4.1 Le matériel (chaise, tapis, élastique…)

Le lecteur dessine lui-même le matériel, dans la couleur d'accent : il suffit d'ajouter un
**Empty** (objet vide) placé et orienté là où doit être l'objet, et de le ranger dans une
**collection qui porte le nom du fichier** du clip (ex. collection `assis-debout-chaise` pour
l'action « Assis debout chaise ») : le script d'export l'emporte alors avec ce clip, et
seulement celui-là. Nom de l'Empty :

| Nom de l'Empty | Objet dessiné                                           |
| -------------- | ------------------------------------------------------- |
| `prop_chair`   | chaise (assise de 45 cm, dossier du côté +Y de l'Empty) |
| `prop_mat`     | tapis de sol                                            |
| `prop_towel`   | serviette roulée                                        |
| `prop_wall`    | mur translucide                                         |
| `prop_band`    | point d'attache d'un élastique (relié à la main)        |

Blender ajoute `.001` en cas de doublon : c'est accepté. Réglages optionnels : sélectionne
l'Empty puis, dans la console Python de Blender (onglet _Scripting_), tape par exemple
`C.object["kinesuivi_prop"] = {"kind": "chair", "height": 0.5}` (hauteur d'assise) ou
`C.object["kinesuivi_prop"] = {"kind": "band", "attach": "hand_l"}` (os relié à l'élastique ;
sans lui, seule l'attache est dessinée). Le script d'export transmet ces réglages. Le miroir
gauche/droite s'applique aussi au matériel. Repère : le mannequin regarde vers −Y dans Blender ; une chaise dont l'Empty n'est
pas tourné a donc son dossier derrière lui.

---

## 5. L'avatar définitif

> **Depuis le 13/12/2026, l'app affiche le personnage gris** (`web/static/3d/avatar-gris.glb`) dans
> une salle de sport sombre (style `salle`, `VIEWER_SCENE` dans `web/src/lib/viewer/style.ts`).
> Il est **fabriqué à partir de l'avatar MPFB ci-dessous** par `npm run make:grey-avatar` : mêmes
> os, mêmes orientations de repos, mêmes matrices de liaison (test `gym-room.test.ts`) ; cheveux,
> yeux, cils retirés, peau gris mat, bracelet orange au-dessus de chaque poignet (couleur par
> sommet). Après tout réimport de l'avatar MPFB, relancer `npm run make:grey-avatar`. Le décor
> (murs anthracite, bande orange, espalier, râtelier d'haltères, kettlebells, tableau, ballon)
> est dessiné par le code (`gym-room.ts`) : aucun fichier. Revenir à l'ancien style : `studio`.

### 5.1 Avatar actuel : femme MPFB / MakeHuman (depuis le 12/12/2026)

`web/static/3d/avatar.glb` vient d'une femme créée dans Blender avec **MPFB 2.0.18** (module
MakeHuman pour Blender), recalée sur notre squelette par `web/scripts/import-mpfb.ts`.

- Fichier Blender : `assets-3d/avatar/avatar-mpfb.blend` (squelette **GameEngine** de MPFB :
  mêmes noms d'os que `skeleton.ts`, seul `Root` renommé en `root` ; bras et jambes posés
  verticalement, c'est la pose exportée).
- Sources de l'import, commitées dans `assets-3d/sources/mpfb/` :
  - `avatar-mpfb.json` : articulations MPFB, et pour chaque morceau (corps, baskets, yeux,
    cheveux, sourcils, cils) positions, UV, poids de peau, triangles, place dans la planche ;
  - `atlas-opaque.jpg` (2048 px) : peau (avec la tenue peinte), baskets, yeux ;
  - `atlas-cheveux.png` (1024 px, transparence) : queue de cheval, sourcils, cils.

```bash
cd web && node scripts/import-mpfb.ts ../assets-3d/sources/mpfb static/3d/avatar.glb
```

Ce que fait `import-mpfb.ts` : chaque segment du corps est posé sur nos articulations
(fonctions communes de `avatar-makehuman.ts`). Depuis le 12/12/2026, **nos os ont les
longueurs de ce corps MPFB** (`skeleton.ts`) : plus d'étirement, l'avatar garde ses vraies
proportions. Épaules arrondies, poids de la colonne répartis sur nos 4 vertèbres, doigts sur
la main. Deux maillages : `corps` (opaque) et `cheveux` (découpe alpha, bords adoucis par
`alphaToCoverage` dans le lecteur). Résultat ≈ 1,9 Mo (limite : 5 Mo, voir
`maximumFileSizeToCacheInBytes` dans `vite.config.ts` ; au-delà, le build PWA échoue).

**Changer les proportions du squelette** (autre corps) : modifier les `offset` de
`web/src/lib/viewer/skeleton.ts` (positions des articulations, bras le long du corps), puis
`npm run make:clips` (les 148 clips) et `npm run make:test-assets`, puis réimporter
l'avatar. Les positions du bassin et des appuis écrites dans les clips sont pensées pour un
corps de référence au bassin à 0,95 m et mises à l'échelle automatiquement (`bodyScale`,
`clip-builder.ts`) ; le matériel garde ses vraies dimensions. Lancer `npm test` : quelques
clips peuvent demander un petit réglage (main qui glisse, pied qui traverse le sol).

**La tenue est peinte sur la peau**, pas modélisée : le t-shirt MPFB `female_sportsuit01` se
déchirait aux aisselles dès que les bras bougeaient (poids de peau des manches faits pour la
pose en A). Seules les baskets sont un vêtement 3D (la peau cachée dessous est retirée).

- Brassière noire « maintien léger » (modèle choisi par Nathan) : encolure ronde en U,
  bretelles fines, dos nageur échancré, large bande élastique sous la poitrine avec une
  couture, liseré discret au bord.
- Legging anthracite, ceinture et bande latérale bordeaux.
- Poitrine arrondie comme sous une vraie brassière : cible MakeHuman `breast-point-decr` (et
  `nipple-point/size-decr`) dans le .blend, puis pointe lissée dans le JSON (lissage fait par
  script, absent du .blend : réexporter le corps depuis Blender oblige à le refaire).

Les scripts Blender qui ont fait le JSON et les planches (Python, hors dépôt) dépendaient de
la scène : la source qui fait foi est le JSON + les planches commités. Pour retoucher la
tenue : peindre directement dans `atlas-opaque.jpg` (zone peau = carré en bas à gauche,
1536 px), puis relancer la commande.

Licences : données MakeHuman du pack « makehuman system assets » en **CC0** ; MPFB (GPL-3.0)
est un outil de fabrication, rien de son code n'est livré dans l'app.

### 5.2 Avatar précédent : la femme « cartoon » (remplacée le 12/12/2026)

`web/static/3d/avatar.glb` vient d'un personnage riggé par Mixamo, recalé sur notre squelette
par `web/scripts/import-mixamo.ts`. Sources commitées dans `assets-3d/sources/femme/` :

- `femme-mixamo.fbx` : maillage riggé par Mixamo (version « v3 » de Nathan) ;
- `femme-texture.jpg` : texture finale (2048 × 2048, même dépliage UV que le FBX).

```bash
cd web && node scripts/import-mixamo.ts ../assets-3d/sources/femme/femme-mixamo.fbx \
  ../assets-3d/sources/femme/femme-texture.jpg static/3d/avatar.glb
```

Chaîne de fabrication (une fois, à la main) :

1. image de référence générée avec **Meshy** (plan gratuit, licence **CC BY 4.0** : citer Meshy) ;
2. modèle 3D texturé par **TRELLIS** (Microsoft, code sous licence MIT) ;
3. nettoyage : visage reprojeté depuis l'image, mains et chevilles repeintes, lissage ;
4. squelette et poids de peau posés par **Mixamo** (Adobe, gratuit) ;
5. retouches de texture de Nathan (v3), puis corrections par calcul sur la texture : mèches
   près de la mâchoire et plaques claires repassées en couleur cheveux, oreilles (simples
   moignons sur ce maillage) passées sous les cheveux, liserés aux coutures UV comblés. Ces
   scripts de retouche (Python, hors dépôt) dépendaient de fichiers intermédiaires ; la source
   qui fait foi est donc la texture finale commitée ;
6. `import-mixamo.ts` : chaque os Mixamo est amené sur le nôtre (pose de repos inchangée, les
   clips restent justes), texture intégrée au .glb (~1 Mo).

Pour une nouvelle version : retoucher dans Blender **sans toucher au squelette ni aux UV**,
exporter le FBX et la texture, relancer la commande ci-dessus, puis refaire les vignettes
(`web/scripts/make-thumbnails.mjs --all`).

Défauts connus de la texture (à reprendre au pinceau dans Blender) : petite dent foncée sur
l'encolure de la brassière, à gauche ; trait clair vertical derrière la nuque.

### 5.3 Ancien avatar : mannequin MakeHuman (toujours disponible)

Ce .glb peut aussi être fabriqué **par un script**, à partir des données libres de
**MakeHuman** (corps de base, morphologies, squelette et poids de peau, licence **CC0** :
aucune obligation, pas même de citer ; le logiciel MakeHuman, sous AGPL, n'est ni utilisé ni
livré). Version des données : commit `a8bc2d54ff0ac92e78ff71431b1023eda42bf482` du dépôt
`makehumancommunity/makehuman`.

```bash
git clone --depth 1 https://github.com/makehumancommunity/makehuman ../makehuman
cd web && npm run make:avatar -- ../../makehuman
```

Ce que fait `web/scripts/make-avatar.ts` :

1. **Morphologie** « mannequin type Westworld » : androgyne (50 % / 50 %), jeune adulte, très
   musclé, sec ; musculature dessinée (pectoraux, dos, épaules, bras, jambes, abdominaux),
   poitrine minimale, relief des muscles accentué. Réglages en tête du script (`MORPH`,
   `DETAILS`, `RELIEF`).
2. **Calage sur notre squelette** : chaque segment (bras, avant-bras, main, cuisse, jambe,
   pied) est tourné et étiré pour que ses articulations tombent exactement sur celles de
   `skeleton.ts`, bras le long du corps, paumes vers l'arrière. Les 148 clips existants restent
   donc justes, **sans rien refaire**.
3. **Poids de peau** : ceux de MakeHuman (163 os) regroupés sur nos 23 os (le tronc est
   réparti entre nos 4 os de colonne selon la hauteur).
4. **Fibres musculaires** (style « écorché ») : carte de normales calculée par
   `web/scripts/avatar-fibers.ts` (direction des fibres par zone, bruit étiré dans ce sens),
   ajoutée au .glb. Réglages `FIBER_MAP_SIZE`, `FIBER_DEPTH`. Garder le .glb sous 5 Mo
   (limite du cache hors ligne de la PWA).
5. **Visage et poitrine lissés** (charte : visage très simplifié), matière blanc ivoire satinée, export glTF binaire (~1,9 Mo dont ~0,9 Mo de fibres, 27 000 triangles).

Sans `avatar.glb`, le lecteur reprend le **mannequin provisoire** (formes simples, mêmes os).

> ⚠ **Important** : un clip anime des rotations **par rapport à la pose de repos** de son
> squelette. Les orientations d'os (os alignés sur le monde, bras le long du corps) ne
> changent jamais. Les longueurs des os, elles, peuvent changer : il suffit de regénérer les
> clips (voir 5.1). Un clip fait à la main dans Blender, lui, serait à refaire.

### 5.4 Avatar fait à la main

Pour un avatar fait à la main dans Blender (autre option) : garde exactement les noms d'os de
la section 2 et la même pose de repos, puis exporte avec `export_clips.py -- --avatar`.

---

## 6. Autres façons de créer le mouvement

- **Rokoko Vision** (offre gratuite limitée en secondes par mois) : capture à partir d'une
  vidéo filmée au téléphone. On récupère un fichier à **recibler** dans Blender sur notre
  squelette (onglet _Retarget_ de l'extension Rokoko pour Blender, gratuite).
- **FreeMoCap** (open source, deux webcams) : même principe, export puis reciblage.

**Conseils de tournage** : trépied, bonne lumière, fond uni, corps entier dans le cadre, une
vidéo par exercice. Ensuite, **nettoyage** dans Blender : pieds qui ne glissent pas, boucle
propre, bon côté.

---

## 7. Couleurs (charte)

| Usage                                       | Couleur                         |
| ------------------------------------------- | ------------------------------- |
| Mannequin                                   | gris clair chaud `#CFC6B8`, mat |
| Accent (matériel, plus tard muscles ciblés) | **orange `#E8761E`**            |
| Fond                                        | `#E8EBEE` · sol `#DDE1E5`       |

Les lumières et les caméras sont réglées une fois pour toutes dans le lecteur
(`web/src/lib/viewer/style.ts` et `views.ts`) : tu n'en mets pas dans les fichiers.

## 8. En cas de problème

| Message dans l'app                           | Cause probable                                                         |
| -------------------------------------------- | ---------------------------------------------------------------------- |
| « n'utilise pas le squelette de KinéSuivi »  | noms d'os différents (ex. `mixamorig:LeftLeg`)                         |
| « ne contient aucune animation »             | tu as envoyé l'avatar ou un fichier sans action                        |
| « Os du clip absents de l'avatar (ignorés) » | des os en plus (doigts…) : sans gravité                                |
| La jambe tourne dans le mauvais sens         | rotation faite sur le mauvais axe, ou clip fait sur un autre squelette |
| La boucle « saute »                          | la dernière image n'est pas identique à la première                    |
