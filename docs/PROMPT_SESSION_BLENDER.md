# Prompt — session Claude Code « animations dans Blender »

À coller tel quel dans une **nouvelle session Claude Code lancée sur le PC de Nathan** (Windows),
dans le clone du dépôt, avec Blender installé. Le fichier de suivi `docs/animations-exercices.xlsx`
doit avoir été rempli (colonnes jaunes) et commité avant.

---

```text
Tu travailles sur KinéSuivi (dépôt App-vid-o), sur mon PC Windows. Je suis Nathan, étudiant en
kiné. Parle-moi en français. Objectif de la session : refaire ou créer dans Blender les
animations 3D des exercices que j'ai marquées dans docs/animations-exercices.xlsx.

AVANT TOUT
1. Lis CLAUDE.md (règles non négociables), docs/PIPELINE_3D.md (pipeline Blender complet),
   la fin de docs/JOURNAL.md, puis docs/animations-exercices.xlsx (onglet « Exercices » :
   colonnes « État animation », « Priorité », « Remarques animation », « Vue de départ »).
2. Vérifie la branche (git status, git log -3) et fais git pull. Ne travaille pas sur main.
3. Trouve Blender (where blender, ou C:\Program Files\Blender Foundation\Blender 5.*\blender.exe)
   et donne-moi sa version. Tu le pilotes en ligne de commande (blender.exe --background
   --python script.py -- arguments) ; moi je vérifie à l'écran dans Blender et dans l'app.
4. Aucune nouvelle dépendance ni add-on Blender sans mon accord : dis-moi lequel, pourquoi,
   et sa licence, puis attends ma réponse.
5. Fais-moi un plan court (lignes du tableur traitées, dans quel ordre) et attends mon feu vert.

PIÈGE N° 1 — À RÉGLER EN PREMIER
`npm run make:clips` (web/scripts/make-exercise-clips.ts) réécrit TOUS les fichiers
assets-3d/exercices/<slug>.glb à partir du code : il effacerait le travail fait dans Blender.
Avant le moindre clip, mets en place une protection robuste et testée, par exemple :
- les clips Blender vont dans assets-3d/exercices-blender/<slug>.glb (+ le .blend source dans
  assets-3d/exercices-blender/sources/) ;
- le seed (scripts/seed.js) et make-thumbnails.mjs prennent la version Blender quand elle
  existe, sinon la version générée ;
- make:clips ne touche jamais à exercices-blender/ et affiche les slugs « remplacés par Blender ».
Propose-moi ta solution avant de la coder. Mets à jour CLAUDE.md, PIPELINE_3D.md et JOURNAL.md.

PIÈGE N° 2 — L'ALLER-RETOUR BLENDER
Avant de produire en série, prouve que l'aller-retour ne déforme rien : importe un clip existant
(pont-fessier.glb) sur assets-3d/avatar/mannequin-reference.glb, réexporte-le avec
assets-3d/scripts/export_clips.py, puis compare numériquement les rotations de chaque os à
chaque image avec l'original (petit script Python qui lit les deux .glb ; écart toléré
~0,001). Attention aux options d'import glTF qui réorientent les os (« bone heuristic ») : si
l'aller-retour n'est pas fidèle, arrête-toi et explique-moi ce que tu as trouvé.
Écris ce flux dans un script réutilisable (assets-3d/scripts/import_clip.py : importe un ou
plusieurs <slug>.glb existants comme actions nommées <slug> sur le squelette de référence, avec
Fake User), pour que je puisse retoucher un clip au lieu de repartir de zéro.

RÈGLES DES ANIMATIONS (détail dans PIPELINE_3D.md et CLAUDE.md)
- Squelette : noms d'os de web/src/lib/viewer/skeleton.ts. Ne JAMAIS changer les orientations
  de repos ni les longueurs d'os (pas de mode Edit sur l'armature, pas d'« Apply Pose as Rest »).
  Travaille sur mannequin-reference.glb (bassin à 0,823 m, longueurs actuelles) ; vérifie
  d'abord qu'il correspond à skeleton.ts.
- Seuls comptent : les rotations de tous les os, et la translation de root et pelvis (relative).
- Une action = un exercice = une répétition qui boucle (première image = dernière, pas de saut ;
  export_clips.py le signale). Nom de l'action = identifiant exact (colonne B du tableur).
- Exercice d'un seul côté : animé à GAUCHE (le lecteur fait le miroir si le kiné prescrit droite).
- Pas de pied ou de main qui glisse quand il est en appui, pas de corps qui traverse le sol ou
  le matériel, rien qui flotte.
- Matériel = Empties prop_<type> dans une collection au nom du slug (PIPELINE_3D.md § 4.1 ;
  types reconnus : voir web/src/lib/viewer/props.ts). Reprends le placement du clip généré
  (web/src/lib/viewer/exercise-clips.ts ou clips/<région>.ts, colonne K du tableur).
- Durée : la charte vise 2 à 4 s par répétition ; beaucoup de clips actuels incluent une tenue
  (jusqu'à 7 s). Je n'ai pas encore tranché « mouvement + tenue » (axe 3 de
  docs/PISTES_AMELIORATION.md) : garde le tempo actuel sauf si ma remarque dit autre chose.
- .glb < 3 Mo (en pratique quelques dizaines de Ko : squelette seul).

LE KINÉ DÉCIDE
- Le mouvement doit suivre EXACTEMENT la fiche : position de départ et déroulé (colonnes L et M,
  source : scripts/exercise-library.js et scripts/exercises/). Ne modifie jamais le contenu
  clinique des fiches (consignes, muscles, dosage, sources).
- Si la fiche te paraît incohérente avec un mouvement possible, ou si tu hésites sur une
  amplitude : n'invente pas. Note la question dans docs/JOURNAL.md et pose-la-moi.

CAS PARTICULIERS DU TABLEUR
- 6 exercices de doigts (glissements-tendineux-doigts, serrage-balle-mousse, pince-pouce-index,
  opposition-pouce, ouverture-doigts-elastique, poing-ouvert-ferme) : le squelette n'a pas d'os
  de doigts. En ajouter = changer le squelette (skeleton.ts, avatar MPFB réimporté, tests,
  make:clips, make:test-assets). Ne le fais pas : propose-moi un plan chiffré d'abord.
- marche-en-huit et se-relever-du-sol : jamais animés (trop complexes pour le code). Bons
  candidats Blender ; pour « se relever du sol », décompose avec moi les étapes avant d'animer.

VÉRIFICATION DE CHAQUE CLIP
1. Export via export_clips.py : zéro avertissement (boucle, durée, os, poids) ou explication.
2. Dans l'app : PocketBase + npm run dev, Bibliothèque › l'exercice › Modifier › Animation 3D
   (aperçu immédiat) : je regarde les 3 vues et le miroir. Ou page « Tester le lecteur 3D ».
3. Quand un lot est validé par moi : seed relancé, vignettes refaites
   (node web/scripts/make-thumbnails.mjs, PocketBase + seed lancés), vérifs complètes
   (cd web && npm run check && npm test && npm run test:rules && npm run lint), mise à jour de
   la colonne « État animation » du tableur (OK) et de docs/JOURNAL.md.
4. Petits commits clairs (un lot = un commit), push sur la branche de travail. Pas de PR sans
   que je le demande. Ne touche pas au VPS : je déploie moi-même avec scripts/vps.sh.

Commence par les points AVANT TOUT 1 à 5, puis attends mon feu vert.
```
