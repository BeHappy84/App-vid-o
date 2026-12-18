"""
KinéSuivi — importe des clips existants (<slug>.glb) dans Blender pour les RETOUCHER.

Chaque clip devient une action nommée <slug> (avec « Fake User ») sur le squelette de la
scène, prête à être modifiée puis réexportée avec export_clips.py. Le matériel du clip
(Empties prop_*) est rangé dans une collection <slug>, comme export_clips.py l'attend.

Pourquoi ce n'est pas un simple import glTF : un clip n'a pas de maillage, Blender en fait
une chaîne d'Empties (un par os), pas un squelette. Le script recopie, image par image, la
position et l'orientation de chaque Empty sur l'os du même nom (en tenant compte de
l'orientation que Blender donne aux os à l'import), puis supprime les Empties.

Utilisation :
  - dans Blender : onglet Scripting > Ouvrir > ce fichier > ▶ : une fenêtre demande le ou les
    fichiers .glb ;
  - en ligne de commande (PowerShell) :
      & "C:\\Program Files\\Blender Foundation\\Blender 5.3\\blender.exe" mon_fichier.blend `
        --background --python import_clip.py -- [--save] [--replace] clip1.glb clip2.glb

Squelette : celui de la scène (un seul). S'il n'y en a pas, l'avatar de l'app
(web/static/3d/avatar.glb : mêmes os que skeleton.ts) est importé d'abord.
Images par seconde : celles du clip (30 pour les clips générés par le code). Un clip à une
autre cadence que la scène est signalé : un .blend par exercice évite le problème.
Rotations en angles X/Y/Z (plus lisibles) ; positions gardées pour root et pelvis seulement
(les seules que l'app utilise).

Testé avec Blender 5.3. Licence du script : la même que le projet.
"""

import json
import os
import struct
import sys

import bpy
from mathutils import Matrix

ROOT_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
DEFAULT_AVATAR = os.path.join(ROOT_DIR, "web", "static", "3d", "avatar.glb")
MOVABLE = {"root", "pelvis"}  # os dont la position compte (voir PIPELINE_3D.md, section 2)


def glb_fps(path):
    """Cadence d'échantillonnage du clip : (nombre de clés − 1) / durée de la 1re piste."""
    with open(path, "rb") as f:
        data = f.read()
    length = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20:20 + length])
    anims = gltf.get("animations") or []
    if not anims:
        raise SystemExit(f"{os.path.basename(path)} : aucune animation dans ce fichier.")
    accessor = gltf["accessors"][anims[0]["samplers"][0]["input"]]
    duration = accessor["max"][0] - accessor["min"][0]
    if accessor["count"] < 2 or duration <= 0:
        return None
    return round((accessor["count"] - 1) / duration)


def find_or_import_armature():
    armatures = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    if len(armatures) > 1:
        raise SystemExit("Il faut un seul squelette dans la scène "
                         f"(trouvés : {', '.join(a.name for a in armatures)}).")
    if armatures:
        return armatures[0]
    print(f"  Pas de squelette : import de l'avatar ({DEFAULT_AVATAR})")
    bpy.ops.import_scene.gltf(filepath=DEFAULT_AVATAR)
    armature = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
    armature.name = "avatar"
    for pb in armature.pose.bones:
        pb.rotation_mode = "XYZ"
        if pb.name not in MOVABLE:
            pb.lock_location = (True, True, True)
        pb.lock_scale = (True, True, True)
    return armature


def depth(bone):
    d = 0
    while bone.parent:
        bone, d = bone.parent, d + 1
    return d


def import_one(path, armature, replace):
    slug = os.path.splitext(os.path.basename(path))[0]
    scene = bpy.context.scene
    existing = bpy.data.actions.get(slug)
    if existing is not None and not replace:
        print(f"  ✘ {slug} : une action porte déjà ce nom (option --replace pour la remplacer).")
        return False

    fps = glb_fps(path)
    if fps and fps != scene.render.fps:
        has_other = any(a.name != slug and not a.name.startswith("_") for a in bpy.data.actions)
        if has_other:
            print(f"  ⚠ {slug} : clip à {fps} im/s, scène à {scene.render.fps} im/s "
                  "(les autres actions changeraient de durée) : un .blend par exercice.")
        else:
            scene.render.fps, scene.render.fps_base = fps, 1.0

    before = set(bpy.data.objects)
    actions_before = set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=path)
    created = [o for o in bpy.data.objects if o not in before]
    imported_actions = [a for a in bpy.data.actions if a not in actions_before]
    for a in imported_actions:  # libère le nom <slug> pour l'action finale
        a.name = f"_import_{slug}"
    by_name = {o.name: o for o in created}
    props = [o for o in created if o.type == "EMPTY" and o.name.split(".")[0].startswith("prop_")]

    bones = sorted(armature.data.bones, key=depth)
    sources = {b.name: by_name.get(b.name) for b in bones}
    missing = [n for n, o in sources.items() if o is None]
    if missing:
        print(f"  ⚠ {slug} : os absents du clip (gardés au repos) : {', '.join(missing)}")

    # Repos des os de l'app : orientation nulle (glTF). Blender réoriente les os à l'import :
    # `correction` passe de l'orientation « glTF » d'un nœud à celle de l'os Blender.
    correction = {b.name: Matrix.Translation(b.matrix_local.translation).inverted() @ b.matrix_local
                  for b in bones}

    if imported_actions:
        start, end = (int(round(f)) for f in imported_actions[0].frame_range)
    else:
        start, end = scene.frame_start, scene.frame_end
    animated = {n for n, o in sources.items()
                if o is not None and o.animation_data and o.animation_data.action}

    # Nouvelle action sur le squelette.
    if existing is not None:
        existing.name = f"_ancien_{slug}"
    action = bpy.data.actions.new(slug)
    action.use_fake_user = True
    anim = armature.animation_data or armature.animation_data_create()
    previous_action = anim.action
    anim.action = action
    for pb in armature.pose.bones:
        pb.rotation_mode = "XYZ"

    arm_inv = armature.matrix_world.inverted()
    last_euler = {}
    for frame in range(start, end + 1):
        scene.frame_set(frame)
        bpy.context.view_layer.update()
        for bone in bones:
            pb = armature.pose.bones[bone.name]
            src = sources[bone.name]
            if src is None:
                pb.matrix_basis = Matrix.Identity(4)
            else:
                world = src.matrix_world.normalized()
                pb.matrix = arm_inv @ world @ correction[bone.name]
                bpy.context.view_layer.update()  # les enfants partent de la pose du parent
            # Clés à chaque image pour les os animés, au début et à la fin pour les autres.
            if bone.name in animated or frame in (start, end):
                prev = last_euler.get(bone.name)
                euler = (pb.matrix_basis.to_euler("XYZ", prev) if prev is not None
                         else pb.matrix_basis.to_euler("XYZ"))
                last_euler[bone.name] = euler
                pb.rotation_euler = euler
                pb.keyframe_insert("rotation_euler", frame=frame, group=bone.name)
                if bone.name in MOVABLE:
                    pb.keyframe_insert("location", frame=frame, group=bone.name)

    # Interpolation linéaire, comme le clip d'origine (clés denses).
    from bpy_extras import anim_utils
    for slot in action.slots:
        bag = anim_utils.action_get_channelbag_for_slot(action, slot)
        for fc in bag.fcurves if bag else []:
            for k in fc.keyframe_points:
                k.interpolation = "LINEAR"

    # Matériel : collection <slug>, comme export_clips.py l'attend.
    if props:
        collection = bpy.data.collections.get(slug) or bpy.data.collections.new(slug)
        if collection.name not in scene.collection.children:
            scene.collection.children.link(collection)
        for p in props:
            world = p.matrix_world.copy()
            p.parent = None
            p.matrix_world = world
            for c in list(p.users_collection):
                c.objects.unlink(p)
            collection.objects.link(p)

    # Ménage : Empties des os, actions importées.
    for o in created:
        if o not in props:
            bpy.data.objects.remove(o, do_unlink=True)
    for a in imported_actions:
        bpy.data.actions.remove(a)

    anim.action = action if previous_action is None else previous_action
    scene.frame_start, scene.frame_end = start, end
    scene.frame_set(start)
    seconds = (end - start) / scene.render.fps
    extra = f", matériel : {len(props)}" if props else ""
    print(f"  ✔ action « {slug} » ({seconds:.1f} s, images {start} à {end}, "
          f"{scene.render.fps} im/s{extra})")
    return True


def run(paths, save=False, replace=False):
    if bpy.context.object is not None and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")
    print("\nKinéSuivi — import de clips pour retouche")
    armature = find_or_import_armature()
    ok = 0
    for path in paths:
        if not os.path.isfile(path):
            print(f"  ✘ fichier introuvable : {path}")
            continue
        ok += import_one(os.path.abspath(path), armature, replace)
    if save and bpy.data.filepath:
        bpy.ops.wm.save_mainfile()
        print(f"  Enregistré : {bpy.data.filepath}")
    print(f"Terminé ({ok}/{len(paths)}).\n")


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    flags = {a for a in argv if a.startswith("--")}
    return [a for a in argv if not a.startswith("--")], "--save" in flags, "--replace" in flags


class KINESUIVI_OT_import_clips(bpy.types.Operator):
    """Importer des clips KinéSuivi (.glb) comme actions à retoucher"""
    bl_idname = "kinesuivi.import_clips"
    bl_label = "Importer des clips KinéSuivi"

    filepath: bpy.props.StringProperty(subtype="FILE_PATH")
    directory: bpy.props.StringProperty(subtype="DIR_PATH")
    files: bpy.props.CollectionProperty(type=bpy.types.OperatorFileListElement)
    filter_glob: bpy.props.StringProperty(default="*.glb", options={"HIDDEN"})
    replace: bpy.props.BoolProperty(name="Remplacer une action du même nom", default=False)

    def invoke(self, context, event):
        context.window_manager.fileselect_add(self)
        return {"RUNNING_MODAL"}

    def execute(self, context):
        paths = [os.path.join(self.directory, f.name) for f in self.files if f.name]
        run(paths or [self.filepath], replace=self.replace)
        return {"FINISHED"}


if __name__ == "__main__":
    clip_paths, save_flag, replace_flag = parse_args()
    if clip_paths or bpy.app.background:
        run(clip_paths, save=save_flag, replace=replace_flag)
    else:
        if not hasattr(bpy.types, "KINESUIVI_OT_import_clips"):
            bpy.utils.register_class(KINESUIVI_OT_import_clips)
        bpy.ops.kinesuivi.import_clips("INVOKE_DEFAULT")
