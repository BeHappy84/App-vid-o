# Guide StableGen — retravailler la texture de l'avatar avec l'IA (en local)

Objectif : améliorer la texture du personnage `assets-3d/avatar/femme.blend` (surtout le
visage) à partir de l'image de référence, **sur ton PC**, sans service payant.

Fait pour ta machine : Windows 11, NVIDIA RTX 3060 Ti 8 Go, Blender 5.3.

> Sources : README et wiki officiels de StableGen (github.com/sakalond/StableGen, lus le
> 12/12/2026). Les menus peuvent changer d'une version à l'autre : en cas de doute, le wiki
> fait foi.

---

## 0. Avant de commencer : ce qu'il faut savoir

| Point                | Détail                                                                                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Ce que c'est         | Un module Blender (licence **GPL-3.0**, gratuit) qui envoie le travail à **ComfyUI**, un logiciel qui fait tourner les modèles d'IA      |
| Modèle utilisable    | **SDXL** uniquement : environ 8 Go de mémoire vidéo, juste ce que tu as. Les modèles Qwen demandent 16 Go ou plus : à éviter             |
| Espace disque        | Environ **5 Go** pour ComfyUI + **20 à 27 Go** pour les modèles SDXL                                                                     |
| Blender 5.3          | Compatible d'après la doc (« Blender 4.2 à 4.5, ou 5.1 et plus »), mais la 5.3 n'est pas citée comme testée                             |
| Licences des modèles | Chaque modèle (checkpoint SDXL) a sa propre licence, à lire sur sa page avant usage. Le code GPL ne couvre pas les modèles               |
| Ce que ça ne fait pas | Changer la **forme** du modèle (grands yeux, chignon) : uniquement la texture (les couleurs peintes)                                   |
| Budget               | 0 € : tout tourne en local, aucun compte, aucune carte bancaire                                                                          |

Ce n'est **pas** une dépendance de l'app : StableGen sert à fabriquer la texture, le code de
KinéSuivi n'en a pas besoin.

---

## 1. Sauvegarder d'abord

L'IA peut abîmer la texture : on travaille sur une copie.

1. Ouvre `assets-3d/avatar/femme.blend` dans Blender.
2. _File › Save As_ → `assets-3d/avatar/femme-stablegen.blend`.
3. Les textures actuelles restent intactes :
   - `femme-texture.jpg` : l'originale ;
   - `femme-texture-propre.png` : la version nettoyée (tissus, peau, ourlets).

---

## 2. Installer le module StableGen

1. Va sur la page **Releases** du dépôt `github.com/sakalond/StableGen`.
2. Télécharge le ZIP marqué **`windows-x64`**. **Ne le décompresse pas.**
3. Dans Blender : _Edit › Preferences › Get Extensions_ (ou _Add-ons_).
4. En haut à droite, ouvre le petit menu déroulant → **Install from Disk** → choisis le ZIP.
   (Tu peux aussi glisser le ZIP dans la fenêtre de Blender.)
5. Toujours dans les préférences : _System › Network_ → coche **Allow Online Access**.
   Sans ça, le module ne peut rien télécharger.
6. _Preferences › Add-ons › StableGen_ → remplis **Output Directory**, par exemple
   `C:\Users\natha\StableGen\sorties`. **Tant qu'il est vide, la génération est bloquée.**

---

## 3. Installer ComfyUI et les modèles (depuis Blender)

1. Dans la vue 3D, appuie sur `N` → onglet **StableGen**. La page **ComfyUI setup** s'ouvre
   au premier lancement (ensuite : bouton **•••** › **ComfyUI setup**).
2. Choisis **Install StableGen's own (Recommended)**. Il installe son propre Python et ne
   touche pas au reste de ton PC.
3. Choisis un dossier **sur un disque avec au moins 35 Go libres** → **Install ComfyUI**
   (environ 5 Go). Un autre disque que `C:` convient très bien, par exemple
   `D:\StableGen\ComfyUI` : les modèles se rangent **dans ce dossier** (`models\`), donc tout
   le poids part sur ce disque. Préfère un SSD (chargement des modèles bien plus rapide qu'un
   disque dur), et évite une clé USB ou un disque externe débranché de temps en temps.
4. Carte **Models** : choisis le paquet
   - **Complete SDXL** (environ 26 Go) : le plus simple, il contient tout, y compris le modèle
     **RealVisXL V5.0** utilisé par le préréglage par défaut ;
   - ou **Full SDXL Setup** (environ 19 Go) si tu veux choisir toi-même ton modèle SDXL
     (par exemple un modèle au style « dessin animé 3D », plus proche de ton personnage que
     RealVisXL qui est photoréaliste). Il faut alors le télécharger et le placer toi-même.
5. Laisse télécharger (long : plusieurs dizaines de Go).

**Si la carte graphique manque de mémoire** (erreur « out of memory » / « CUDA OOM ») :
_Preferences › Add-ons › StableGen_ → **Port and arguments** → ajoute `--lowvram`, puis
relance ComfyUI. Plus lent, mais tient dans 8 Go.

---

## 4. Préparer la scène

1. Ouvre `femme-stablegen.blend`, mode Objet.
2. Sélectionne **seulement** le maillage `femme` (pas l'armature).
3. Garde la pose en T : c'est la plus facile à peindre (rien ne cache rien).
4. Onglet **StableGen** → **Add cameras**.
   - **Placement mode** : laisse **Auto (Normal-Weighted)**.
   - Laisse **Remove Existing Cameras** et **Review Camera Placement** cochés.
   - Vérifie que des caméras voient bien **le visage de face** et de trois quarts : c'est la
     zone qu'on veut améliorer.

> Les caméras ajoutées remplacent la caméra de la scène : c'est pour ça qu'on travaille sur une
> copie du fichier.

---

## 5. Générer la texture

Page **Texture** du panneau StableGen :

1. **Target objects** : _selected meshes_ (seulement `femme`).
2. **Architecture** : **SDXL**.
3. **Preset** : commence par **Quick Draft** (rapide, basse résolution) pour vérifier que tout
   marche, puis **Characters** (il garde la même apparence d'une vue à l'autre).
4. **Texture prompt** (en anglais, ça marche mieux), par exemple :

   ```
   stylized 3D animated young woman, warm tan skin, big brown eyes, soft smile,
   dark brown hair in a messy bun, charcoal grey sports bra and leggings with
   burgundy panels, white sneakers, clean even lighting, high quality
   ```

5. **Texture workflow** (ou **Generation Mode**) :
   - **Generate Sequentially** : chaque vue complète ce que les précédentes n'ont pas peint
     (le plus cohérent) ;
   - **Generate Using Grid** : plus rapide et plus léger pour 8 Go, mais moins net.
6. **Generate textures**. Passe la vue en **Rendered** pour voir le résultat.

**Repeindre juste le visage** : utilise ensuite **Masked Edit** ou **Local Edit** (même
menu) sur la tête, avec un prompt centré sur le visage. **Refine/Restyle Texture (Img2Img)**
améliore une texture existante sans tout changer.

**Ton image de référence** : avec SDXL, la doc ne dit pas comment fournir ta propre image
comme modèle (l'option **Use External Image as Style** n'existe que pour les modèles Qwen,
trop lourds pour ta carte). Le prompt doit donc décrire l'image.

---

## 6. Enregistrer le résultat dans la texture du personnage (« bake »)

Important pour l'app : **garder les UV actuelles** (`femmeDiffuseUVLayer`).

1. Bouton **Bake** (en bas du panneau).
2. **Texture Resolution** : **2048** (assez pour un téléphone).
3. **Unwrap Method** : **None** (« utiliser les UV existantes »). **Ne laisse pas Smart UV
   Project**, la valeur par défaut, qui refait tout le dépliage.
4. L'image est enregistrée dans `baked/femme.png` (dans ton **Output Directory**).
5. **Add Material** crée un matériau `femme_baked`.

Ensuite, **dis-le-moi** : je vérifierai dans Blender que la texture tombe bien sur les UV
d'origine, je comparerai avec la version actuelle, et je la brancherai sur le matériau
`peaumat` si elle est meilleure. Je peux aussi garder le meilleur des deux (visage de l'IA,
tissus de la version nettoyée).

N'utilise **pas** le bouton **Export** de StableGen pour l'app : l'export de l'avatar suit
`docs/PIPELINE_3D.md`.

---

## 7. En cas de problème

| Symptôme                             | Que faire                                                                                   |
| ------------------------------------ | ------------------------------------------------------------------------------------------- |
| Le bouton de génération est grisé    | **Output Directory** vide (étape 2.6)                                                       |
| Rien ne se télécharge                | **Allow Online Access** décoché (étape 2.5)                                                 |
| « out of memory » / CUDA OOM         | Ajoute `--lowvram` (section 3), passe en **Generate Using Grid**, ferme les autres logiciels |
| Visage différent selon le côté       | Preset **Characters**, ou **Generate Sequentially**                                          |
| Texture décalée après le bake        | **Unwrap Method** n'était pas sur **None** : refais le bake                                  |
| Bugs bizarres dans Blender 5.3       | La 5.3 n'est pas citée comme testée : signale-le-moi, on verra avec une 5.1                  |
