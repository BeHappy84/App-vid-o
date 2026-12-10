"""
KinéSuivi — export des animations Blender en fichiers .glb pour le lecteur 3D.

Ce que fait le script :
  1. trouve le squelette (armature) de la scène ;
  2. vérifie qu'il porte bien les noms d'os de KinéSuivi (voir docs/PIPELINE_3D.md) ;
  3. exporte CHAQUE action (= un exercice) dans son propre fichier `slug.glb`, avec seulement
     le squelette et l'animation (sans maillage : fichier léger) ;
  4. signale les boucles qui « sautent » (pose de fin différente de la pose de début) et les
     fichiers trop lourds pour l'app (3 Mo maximum).

Option --avatar : exporte aussi l'avatar complet (maillage + squelette, sans animation) dans
`avatar.glb`, à copier dans web/static/3d/.

Utilisation (détails dans docs/PIPELINE_3D.md) :
  - dans Blender : onglet Scripting > Ouvrir > ce fichier > bouton ▶ (Exécuter). Les fichiers
    vont dans un dossier `export_glb` à côté du fichier .blend ;
  - en ligne de commande (PowerShell) :
      & "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" mon_fichier.blend `
        --background --python export_clips.py -- --out C:\\chemin\\export_glb [--avatar]

Une action dont le nom commence par « _ » est ignorée (brouillon, pose de test…).
Testé avec Blender 5.3. Licence du script : la même que le projet.
"""

import os
import re
import sys
import unicodedata

import bpy
from mathutils import Matrix

# Mêmes noms que web/src/lib/viewer/skeleton.ts (style « Game engine », comme MakeHuman).
REQUIRED_BONES = [
    "root", "pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head",
    "clavicle_l", "upperarm_l", "lowerarm_l", "hand_l",
    "thigh_l", "calf_l", "foot_l", "ball_l",
    "clavicle_r", "upperarm_r", "lowerarm_r", "hand_r",
    "thigh_r", "calf_r", "foot_r", "ball_r",
]
MAX_FILE_SIZE = 3 * 1024 * 1024  # limite d'envoi dans la fiche exercice
LOOP_TOLERANCE = 1e-3  # écart toléré entre la première et la dernière image


def slugify(name):
    """Même règle que l'app : « Pont fessier » → « pont-fessier »."""
    text = unicodedata.normalize("NFD", name)
    text = "".join(c for c in text if unicodedata.category(c) != "Mn").lower()
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    out, avatar = None, False
    i = 0
    while i < len(argv):
        if argv[i] == "--out" and i + 1 < len(argv):
            out = argv[i + 1]
            i += 1
        elif argv[i] == "--avatar":
            avatar = True
        i += 1
    if out is None:
        if not bpy.data.filepath:
            raise SystemExit("Enregistre d'abord le fichier .blend (ou donne --out).")
        out = os.path.join(os.path.dirname(bpy.data.filepath), "export_glb")
    return os.path.abspath(out), avatar


def find_armature():
    active = bpy.context.view_layer.objects.active
    if active is not None and active.type == "ARMATURE":
        return active
    armatures = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    if len(armatures) != 1:
        raise SystemExit(
            f"Il faut exactement un squelette dans la scène (trouvés : {len(armatures)}). "
            "Sinon, sélectionne celui à exporter avant de lancer le script."
        )
    return armatures[0]


def check_bones(armature):
    names = {b.name for b in armature.data.bones}
    missing = [b for b in REQUIRED_BONES if b not in names]
    if missing:
        raise SystemExit(
            "Noms d'os manquants (le lecteur ne pourrait pas animer ces parties) : "
            + ", ".join(missing)
            + "\nRenomme les os comme dans docs/PIPELINE_3D.md, puis relance."
        )
    extra = sorted(names - set(REQUIRED_BONES))
    if extra:
        print(f"  (info) os supplémentaires, ignorés par le lecteur s'ils ne sont pas animés : "
              f"{', '.join(extra[:12])}{' …' if len(extra) > 12 else ''}")


def assign_action(armature, action):
    """Rend `action` active sur le squelette (Blender 4.4+ : il faut aussi choisir un « slot »)."""
    anim = armature.animation_data or armature.animation_data_create()
    anim.action = action
    if hasattr(anim, "action_slot") and anim.action_slot is None:
        slots = list(getattr(anim, "action_suitable_slots", [])) or list(action.slots)
        if slots:
            anim.action_slot = slots[0]


def pose_matrices(armature, frame):
    bpy.context.scene.frame_set(frame)
    return {b.name: Matrix(b.matrix_basis) for b in armature.pose.bones}


def loop_gap(armature, start, end):
    """Écart maximal entre la pose de début et la pose de fin (0 = boucle parfaite)."""
    first, last = pose_matrices(armature, start), pose_matrices(armature, end)
    gap = 0.0
    for name, m in first.items():
        diff = m - last[name]
        gap = max(gap, max(abs(v) for row in diff for v in row))
    return gap


def select_only(objects):
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def props_for(slug):
    """Matériel d'un clip : Empties « prop_* » rangés dans une collection nommée comme le clip."""
    collection = bpy.data.collections.get(slug)
    if collection is None:
        return []
    return [o for o in collection.all_objects
            if o.type == "EMPTY" and o.name.startswith("prop_")]


def export_glb(filepath, animations):
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_animations=animations,
        export_animation_mode="ACTIVE_ACTIONS",
        export_frame_range=True,
        export_force_sampling=True,
        export_optimize_animation_size=True,
        export_materials="EXPORT",
        # Propriétés personnalisées (réglages du matériel : `kinesuivi_prop`).
        export_extras=True,
    )


def main():
    out_dir, with_avatar = parse_args()
    os.makedirs(out_dir, exist_ok=True)
    scene = bpy.context.scene
    if bpy.context.object is not None and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

    armature = find_armature()
    print(f"\nKinéSuivi — squelette « {armature.name} », export vers {out_dir}")
    check_bones(armature)

    anim = armature.animation_data or armature.animation_data_create()
    saved = (anim.action, scene.frame_start, scene.frame_end, scene.frame_current)
    problems = []
    try:
        if with_avatar:
            # Avatar : squelette + maillages qui en dépendent, en pose de repos, sans animation.
            anim.action = None
            for b in armature.pose.bones:
                b.matrix_basis = Matrix.Identity(4)
            meshes = [o for o in scene.objects if o.type == "MESH" and (
                o.parent == armature or any(
                    m.type == "ARMATURE" and m.object == armature for m in o.modifiers))]
            select_only([armature] + meshes)
            path = os.path.join(out_dir, "avatar.glb")
            export_glb(path, animations=False)
            print(f"  ✔ avatar.glb ({len(meshes)} maillage(s), "
                  f"{os.path.getsize(path) / 1024:.0f} Ko)")

        actions = [a for a in bpy.data.actions if not a.name.startswith("_")]
        if not actions:
            print("  Aucune action à exporter (une action = une animation d'exercice).")
        seen = {}
        for action in actions:
            slug = slugify(action.name)
            if not slug:
                problems.append(f"« {action.name} » : nom vide une fois simplifié, ignorée.")
                continue
            if slug in seen:
                problems.append(f"« {action.name} » et « {seen[slug]} » donnent le même fichier "
                                f"{slug}.glb : renomme l'une des deux.")
                continue
            seen[slug] = action.name

            assign_action(armature, action)
            start, end = (int(round(f)) for f in action.frame_range)
            scene.frame_start, scene.frame_end = start, end
            gap = loop_gap(armature, start, end)

            props = props_for(slug)
            select_only([armature] + props)
            path = os.path.join(out_dir, f"{slug}.glb")
            export_glb(path, animations=True)
            size = os.path.getsize(path)
            seconds = (end - start) / (scene.render.fps / scene.render.fps_base)
            extra = f", matériel : {len(props)}" if props else ""
            print(f"  ✔ {slug}.glb ({seconds:.1f} s, {size / 1024:.0f} Ko{extra})")
            if gap > LOOP_TOLERANCE:
                problems.append(f"{slug} : la dernière image ne reprend pas la première pose "
                                "(la boucle va « sauter »).")
            if not 1.5 <= seconds <= 5:
                problems.append(f"{slug} : {seconds:.1f} s par répétition (charte : 2 à 4 s).")
            if size > MAX_FILE_SIZE:
                problems.append(f"{slug} : {size / 1024 / 1024:.1f} Mo, au-dessus de 3 Mo.")
    finally:
        anim.action = saved[0]
        scene.frame_start, scene.frame_end = saved[1], saved[2]
        scene.frame_set(saved[3])

    if problems:
        print("\n⚠ À vérifier :")
        for p in problems:
            print(f"  - {p}")
    print("Terminé.\n")


if __name__ == "__main__":
    main()
