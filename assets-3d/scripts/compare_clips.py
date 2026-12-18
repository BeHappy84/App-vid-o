"""
KinéSuivi — compare deux clips .glb os par os, image par image.

Sert à prouver qu'un aller-retour Blender (import_clip.py puis export_clips.py) ne déforme
pas une animation : même rotation de chaque os, même déplacement de root et pelvis.

Utilisation (Python 3, bibliothèque standard seulement, sans Blender) :
    python assets-3d/scripts/compare_clips.py original.glb retour.glb [--tol 0.001]

Ce qui est comparé, à chaque image du plus fin des deux échantillonnages (interpolation
linéaire entre les clés, comme le lecteur) :
  - la rotation locale de chaque os (quaternion, écart par composante ; un os sans piste est
    au repos, rotation nulle) ;
  - la translation de root et pelvis, RELATIVE à leur position de repos (c'est ainsi que le
    lecteur l'applique), en mètres.
Les os de nos squelettes ont une rotation de repos nulle : les quaternions des deux fichiers
sont donc directement comparables. Le matériel (nœuds prop_*) est comparé à part : type,
réglages (kinesuivi_prop), position et orientation.
Code de sortie 0 si tout est sous la tolérance, 1 sinon.
"""

import json
import math
import struct
import sys

MOVABLE = ("root", "pelvis")
COMPONENTS = {"SCALAR": 1, "VEC3": 3, "VEC4": 4}


def read_glb(path):
    with open(path, "rb") as f:
        data = f.read()
    json_len = struct.unpack_from("<I", data, 12)[0]
    gltf = json.loads(data[20:20 + json_len])
    bin_start = 20 + json_len + 8
    return gltf, data[bin_start:]


def accessor_values(gltf, binary, index):
    acc = gltf["accessors"][index]
    if acc["componentType"] != 5126:
        raise SystemExit("Seules les données en flottants 32 bits sont gérées.")
    view = gltf["bufferViews"][acc["bufferView"]]
    n = COMPONENTS[acc["type"]]
    offset = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = view.get("byteStride", 4 * n)
    return [struct.unpack_from(f"<{n}f", binary, offset + i * stride) for i in range(acc["count"])]


def is_prop(node):
    """Matériel (prop_chair, prop_mat.003…) : orienté librement, comparé à part."""
    return node.get("name", "").startswith("prop_")


def load(path):
    """{(os, 'rotation'|'translation'): (temps, valeurs)}, repos des nœuds, durée."""
    gltf, binary = read_glb(path)
    nodes = gltf["nodes"]
    bones = [n for n in nodes if not is_prop(n)]
    rest = {n.get("name"): tuple(n.get("translation", (0, 0, 0))) for n in bones}
    rest_rot = {n.get("name"): tuple(n.get("rotation", (0, 0, 0, 1))) for n in bones}
    props = sorted(
        (n["name"].split(".")[0], json.dumps(n.get("extras", {}).get("kinesuivi_prop"), sort_keys=True),
         tuple(n.get("translation", (0, 0, 0))), tuple(n.get("rotation", (0, 0, 0, 1))))
        for n in nodes if is_prop(n))
    anim = gltf["animations"][0]
    tracks, duration = {}, 0.0
    for ch in anim["channels"]:
        path_ = ch["target"]["path"]
        if path_ not in ("rotation", "translation"):
            continue
        name = nodes[ch["target"]["node"]].get("name")
        sampler = anim["samplers"][ch["sampler"]]
        times = [t[0] for t in accessor_values(gltf, binary, sampler["input"])]
        values = accessor_values(gltf, binary, sampler["output"])
        tracks[(name, path_)] = (times, values)
        duration = max(duration, times[-1])
    return tracks, rest, rest_rot, duration, props


def value_at(track, t, default):
    if track is None:
        return default
    times, values = track
    if t <= times[0]:
        return values[0]
    if t >= times[-1]:
        return values[-1]
    lo, hi = 0, len(times) - 1
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if times[mid] <= t:
            lo = mid
        else:
            hi = mid
    k = (t - times[lo]) / (times[hi] - times[lo])
    a, b = values[lo], values[hi]
    if len(a) == 4 and sum(x * y for x, y in zip(a, b)) < 0:
        b = tuple(-x for x in b)  # même hémisphère avant d'interpoler
    v = [x + (y - x) * k for x, y in zip(a, b)]
    if len(v) == 4:
        norm = math.sqrt(sum(x * x for x in v))
        v = [x / norm for x in v]
    return tuple(v)


def quat_gap(a, b):
    """Écart par composante, au signe près (q et −q sont la même rotation)."""
    return min(max(abs(x - y) for x, y in zip(a, b)), max(abs(x + y) for x, y in zip(a, b)))


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    tol = float(sys.argv[sys.argv.index("--tol") + 1]) if "--tol" in sys.argv else 1e-3
    if len(args) < 2:
        raise SystemExit(__doc__)
    a_path, b_path = args[0], args[1]
    if "--tol" in sys.argv:
        args = [x for x in args if x != str(tol)]
    a_tracks, a_rest, a_rest_rot, a_dur, a_props = load(a_path)
    b_tracks, b_rest, b_rest_rot, b_dur, b_props = load(b_path)

    problems = []
    for name, rot in list(a_rest_rot.items()) + list(b_rest_rot.items()):
        if name and quat_gap(rot, (0, 0, 0, 1)) > 1e-6:
            problems.append(f"{name} : rotation de repos non nulle {rot}")
    if [(k, e) for k, e, _, _ in a_props] != [(k, e) for k, e, _, _ in b_props]:
        problems.append(f"matériel différent : {[p[:2] for p in a_props]} / {[p[:2] for p in b_props]}")
    else:
        for pa, pb in zip(a_props, b_props):
            if max(abs(x - y) for x, y in zip(pa[2], pb[2])) > tol or quat_gap(pa[3], pb[3]) > tol:
                problems.append(f"{pa[0]} : placé autrement ({pa[2]}, {pa[3]} / {pb[2]}, {pb[3]})")
    if abs(a_dur - b_dur) > 1e-3:
        problems.append(f"durées différentes : {a_dur:.3f} s / {b_dur:.3f} s")

    bones = sorted({n for n, _ in a_tracks} | {n for n, _ in b_tracks})
    times = sorted({round(t, 6) for tr in list(a_tracks.values()) + list(b_tracks.values())
                    for t in tr[0]})
    worst_rot, worst_pos = (0.0, "", 0.0), (0.0, "", 0.0)
    for t in times:
        for bone in bones:
            qa = value_at(a_tracks.get((bone, "rotation")), t, (0, 0, 0, 1))
            qb = value_at(b_tracks.get((bone, "rotation")), t, (0, 0, 0, 1))
            gap = quat_gap(qa, qb)
            if gap > worst_rot[0]:
                worst_rot = (gap, bone, t)
            if bone in MOVABLE:
                pa = value_at(a_tracks.get((bone, "translation")), t, a_rest.get(bone, (0, 0, 0)))
                pb = value_at(b_tracks.get((bone, "translation")), t, b_rest.get(bone, (0, 0, 0)))
                da = [p - r for p, r in zip(pa, a_rest.get(bone, (0, 0, 0)))]
                db = [p - r for p, r in zip(pb, b_rest.get(bone, (0, 0, 0)))]
                gap = max(abs(x - y) for x, y in zip(da, db))
                if gap > worst_pos[0]:
                    worst_pos = (gap, bone, t)

    print(f"{len(times)} instants, {len(bones)} os comparés ({a_dur:.2f} s), "
          f"matériel : {len(a_props)} objet(s)")
    print(f"  rotation : écart max {worst_rot[0]:.6f} ({worst_rot[1]} à {worst_rot[2]:.3f} s)")
    print(f"  déplacement root/pelvis : écart max {worst_pos[0] * 1000:.3f} mm "
          f"({worst_pos[1]} à {worst_pos[2]:.3f} s)")
    if worst_rot[0] > tol:
        problems.append(f"rotation : {worst_rot[0]:.6f} > {tol}")
    if worst_pos[0] > tol:
        problems.append(f"déplacement : {worst_pos[0]:.6f} m > {tol} m")
    if problems:
        print("✘ DIFFÉRENTS :")
        for p in problems:
            print(f"  - {p}")
        sys.exit(1)
    print(f"✔ identiques (tolérance {tol})")


if __name__ == "__main__":
    main()
