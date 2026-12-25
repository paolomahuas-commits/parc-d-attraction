# Créatures, cheval et personnage articulé, modelés avec Blender (module bpy).
# Usage : python3 tools/make_creatures.py js/creatures-data.js
# Coordonnées du jeu : x vers le côté, y vers le haut, z vers l'avant. Chaque modèle tient
# dans un cube de quatre unités de demi-côté ; le jeu l'agrandit à la bonne taille.
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_models import V, make, blob, box, ellipsoid, capsule, pack, bpy, bmesh, SCALE  # noqa: E402


def chain(points, radii, seg=12):
    """Une suite de capsules de rayon variable : cou, queue, patte."""
    return [capsule(points[i], points[i + 1], radii[i], radii[i + 1], seg) for i in range(len(points) - 1)]


def cone(a, b, r, seg=10):
    pa, pb = V(*a), V(*b)
    d = pb - pa
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=0.002, depth=d.length)
    from mathutils import Vector
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Vector((0, 0, 1)).rotation_difference(d).to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(pa + pb) / 2, verts=bm.verts)
    return make(bm)


def slab(outline, thickness, axis='y'):
    """Plaque mince d'après un contour : aile, nageoire, crête."""
    bm = bmesh.new()
    top, bottom = [], []
    for p in outline:
        o = {'y': (0, thickness / 2, 0), 'x': (thickness / 2, 0, 0)}[axis]
        top.append(bm.verts.new(V(p[0] + o[0], p[1] + o[1], p[2] + o[2])))
        bottom.append(bm.verts.new(V(p[0] - o[0], p[1] - o[1], p[2] - o[2])))
    bm.faces.new(top)
    bm.faces.new(list(reversed(bottom)))
    n = len(outline)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((top[i], bottom[i], bottom[j], top[j]))
    return make(bm)


def eyes(x, y, z, r):
    return [ellipsoid((s * x, y, z), (r, r, r), 2) for s in (-1, 1)]


def organic(objs, voxel=0.045, ratio=0.16, smooth=3):
    return [blob(objs, voxel=voxel, smooth=smooth, ratio=ratio)]


def brachio():
    body = [ellipsoid((0, 1.45, 0), (0.55, 0.62, 1.0)), ellipsoid((0, 1.6, 0.55), (0.48, 0.58, 0.6))]
    body += chain([(0, 1.75, 0.8), (0, 2.45, 1.25), (0, 3.1, 1.5), (0, 3.65, 1.75)], [0.36, 0.23, 0.17, 0.14])
    body += [ellipsoid((0, 3.74, 1.98), (0.16, 0.15, 0.3)), ellipsoid((0, 3.67, 2.18), (0.12, 0.09, 0.17))]
    body += chain([(0, 1.45, -0.8), (0, 1.3, -1.7), (0, 0.95, -2.6), (0, 0.75, -3.5)], [0.42, 0.24, 0.12, 0.03])
    for s in (-1, 1):
        for z, top in ((0.6, 1.35), (-0.55, 1.15)):
            body += chain([(s * 0.36, top, z), (s * 0.4, 0.62, z + 0.04), (s * 0.4, 0.16, z)], [0.27, 0.17, 0.16])
            body.append(ellipsoid((s * 0.4, 0.09, z + 0.05), (0.2, 0.09, 0.22), 2))
    return {'skin': organic(body), 'dark': eyes(0.13, 3.8, 2.1, 0.035)}


def trex():
    body = [ellipsoid((0, 1.6, -0.05), (0.44, 0.55, 0.85)), ellipsoid((0, 1.75, 0.5), (0.36, 0.45, 0.5))]
    body += chain([(0, 1.9, 0.75), (0, 2.3, 1.05)], [0.33, 0.24])
    body += [ellipsoid((0, 2.46, 1.35), (0.28, 0.27, 0.45)), ellipsoid((0, 2.4, 1.75), (0.2, 0.17, 0.35)),
             ellipsoid((0, 2.62, 1.2), (0.3, 0.14, 0.2), 2)]
    jaw = [ellipsoid((0, 2.0, 1.35), (0.22, 0.11, 0.38)), ellipsoid((0, 1.97, 1.72), (0.15, 0.085, 0.3)), capsule((0, 2.1, 1.0), (0, 2.0, 1.2), 0.2, 0.13)]
    body += chain([(0, 1.55, -0.75), (0, 1.5, -1.6), (0, 1.35, -2.5), (0, 1.45, -3.4)], [0.38, 0.22, 0.1, 0.025])
    for s in (-1, 1):
        body += chain([(s * 0.34, 1.55, -0.15), (s * 0.46, 1.0, 0.3), (s * 0.45, 0.45, -0.12), (s * 0.45, 0.1, 0.12)], [0.31, 0.19, 0.11, 0.1])
        body += chain([(s * 0.45, 0.1, 0.05), (s * 0.45, 0.07, 0.55)], [0.11, 0.07])
        body += chain([(s * 0.28, 1.55, 0.8), (s * 0.36, 1.2, 1.0), (s * 0.32, 1.22, 1.25)], [0.11, 0.065, 0.045])
    teeth, lower = [], []
    for s in (-1, 1):
        for k in range(6):
            z = 1.45 + k * 0.11
            x = s * (0.185 - k * 0.013)
            teeth.append(cone((x, 2.29, z), (x, 2.17, z + 0.01), 0.026, 6))
            lower.append(cone((x * 0.82, 2.06, z + 0.04), (x * 0.82, 2.16, z + 0.04), 0.022, 6))
    return {'skin': organic(body, voxel=0.04), 'jaw': organic(jaw, voxel=0.03, ratio=0.25), 'white': teeth, 'jawteeth': lower,
            'mouth': [ellipsoid((0, 2.2, 1.45), (0.15, 0.09, 0.42), 2)], 'dark': eyes(0.235, 2.58, 1.45, 0.055)}


def trike():
    body = [ellipsoid((0, 1.05, -0.1), (0.62, 0.62, 0.95)), ellipsoid((0, 1.1, 0.45), (0.52, 0.52, 0.55)),
            ellipsoid((0, 1.0, 1.15), (0.34, 0.36, 0.42)), ellipsoid((0, 0.86, 1.5), (0.19, 0.22, 0.3)), ellipsoid((0, 0.74, 1.72), (0.09, 0.13, 0.13), 2)]
    body += chain([(0, 1.05, -0.9), (0, 0.85, -1.6), (0, 0.5, -2.3)], [0.36, 0.17, 0.03])
    for s in (-1, 1):
        for z in (0.55, -0.6):
            body += chain([(s * 0.42, 0.9, z), (s * 0.48, 0.45, z + 0.03), (s * 0.48, 0.14, z)], [0.28, 0.18, 0.17])
    frill = [ellipsoid((0, 1.42, 0.95), (0.62, 0.55, 0.1)), ellipsoid((0, 1.28, 1.05), (0.4, 0.36, 0.16))]
    horns = [cone((s * 0.19, 1.25, 1.3), (s * 0.34, 1.82, 1.95), 0.09) for s in (-1, 1)] + [cone((0, 0.98, 1.68), (0, 1.3, 1.85), 0.08)]
    horns += [cone((math.cos(a) * 0.55, 1.42 + math.sin(a) * 0.5, 0.95), (math.cos(a) * 0.76, 1.42 + math.sin(a) * 0.7, 0.9), 0.07, 8)
              for a in (0.2, 0.75, 1.3, 1.84, 2.39, 2.94)]
    return {'skin': organic(body, voxel=0.042), 'accent': organic(frill, voxel=0.03, ratio=0.22), 'white': horns, 'dark': eyes(0.33, 1.1, 1.3, 0.045)}


def stego():
    body = [ellipsoid((0, 1.1, -0.1), (0.5, 0.65, 1.05)), ellipsoid((0, 0.9, 0.7), (0.36, 0.42, 0.45))]
    body += chain([(0, 0.85, 0.95), (0, 0.66, 1.5), (0, 0.6, 1.85)], [0.25, 0.14, 0.12])
    body.append(ellipsoid((0, 0.6, 2.0), (0.14, 0.13, 0.25), 2))
    body += chain([(0, 1.15, -1.0), (0, 0.95, -1.8), (0, 0.8, -2.7)], [0.34, 0.17, 0.05])
    for s in (-1, 1):
        for z, top, r in ((0.55, 0.85, 0.2), (-0.55, 1.05, 0.29)):
            body += chain([(s * 0.36, top, z), (s * 0.42, 0.45, z + 0.04), (s * 0.42, 0.13, z)], [r, r * 0.68, r * 0.62])
    plates = []
    for k, (z, y, h) in enumerate([(1.05, 1.18, 0.22), (0.62, 1.52, 0.38), (0.15, 1.72, 0.52), (-0.35, 1.72, 0.58), (-0.85, 1.56, 0.5), (-1.35, 1.25, 0.36), (-1.8, 1.05, 0.24)]):
        x = 0.07 if k % 2 else -0.07
        plates.append(slab([(x, y - 0.1, z + h * 0.45), (x, y + h * 0.55, z + h * 0.2), (x, y + h, z), (x, y + h * 0.55, z - h * 0.35), (x, y - 0.1, z - h * 0.45)], 0.05, 'x'))
    spikes = [cone((s * 0.05, 0.85, -2.5), (s * 0.45, 1.2, -2.75), 0.055, 8) for s in (-1, 1)] + [cone((s * 0.04, 0.82, -2.75), (s * 0.4, 1.05, -3.1), 0.05, 8) for s in (-1, 1)]
    return {'skin': organic(body, voxel=0.04), 'accent': plates, 'white': spikes, 'dark': eyes(0.125, 0.65, 2.1, 0.03)}


def ptero():
    body = [ellipsoid((0, 0, 0), (0.2, 0.2, 0.55)), ellipsoid((0, 0.14, 0.62), (0.13, 0.15, 0.2))]
    body += chain([(0, 0.02, 0.38), (0, 0.15, 0.6)], [0.13, 0.09])
    body += chain([(0, 0.12, 0.7), (0, 0.04, 1.45)], [0.1, 0.015])
    body += chain([(0, 0.24, 0.55), (0, 0.5, 0.0)], [0.08, 0.012])
    for s in (-1, 1):
        body += chain([(s * 0.1, -0.1, -0.35), (s * 0.14, -0.2, -0.85)], [0.055, 0.02])
    wings = []
    for s in (-1, 1):
        wings.append(slab([(s * 0.14, 0.03, 0.35), (s * 1.3, 0.09, 0.46), (s * 2.9, 0.02, 0.02), (s * 1.9, 0.0, -0.1), (s * 1.1, 0.0, -0.42), (s * 0.6, 0.0, -0.28), (s * 0.14, 0.0, -0.45)], 0.025))
    return {'skin': organic(body, voxel=0.028, ratio=0.2), 'wing': wings, 'dark': eyes(0.11, 0.2, 0.72, 0.028)}


def whale():
    prof = [(3.5, 0.12, 0.14), (3.15, 0.45, 0.38), (2.55, 0.68, 0.6), (1.6, 0.85, 0.8), (0.5, 0.88, 0.84), (-0.6, 0.72, 0.68), (-1.6, 0.46, 0.45), (-2.5, 0.22, 0.24), (-3.3, 0.1, 0.12)]
    body = []
    for (z0, rx0, ry0), (z1, rx1, ry1) in zip(prof, prof[1:]):
        for k in range(6):
            t = k / 6
            z, rx, ry = z0 + (z1 - z0) * t, rx0 + (rx1 - rx0) * t, ry0 + (ry1 - ry0) * t
            body.append(ellipsoid((0, 0, z), (rx, ry, max(0.16, rx * 0.55)), 2))
    fins = []
    for s in (-1, 1):
        fins.append(slab([(s * 0.6, -0.42, 1.55), (s * 1.5, -0.7, 1.05), (s * 2.35, -0.98, 0.05), (s * 2.15, -0.98, -0.1), (s * 1.2, -0.72, 0.45), (s * 0.55, -0.5, 0.85)], 0.09))
        fins.append(slab([(s * 0.04, 0.0, -3.05), (s * 0.7, 0.02, -3.35), (s * 1.6, 0.04, -4.0), (s * 0.75, 0.02, -3.85), (s * 0.04, 0.0, -3.62)], 0.08))
    fins.append(slab([(0, 0.55, -1.2), (0, 0.92, -1.6), (0, 0.82, -1.72), (0, 0.45, -2.0)], 0.07, 'x'))
    return {'skin': organic(body, voxel=0.06, ratio=0.12, smooth=8), 'fin': fins, 'dark': eyes(0.74, -0.14, 2.35, 0.06)}


def manta():
    wing = []
    for s in (-1, 1):
        wing.append(slab([(0, 0.0, 1.0), (s * 0.55, 0.0, 0.95), (s * 1.5, 0.02, 0.35), (s * 2.9, 0.0, -0.25), (s * 1.7, 0.0, -0.4), (s * 0.7, 0.0, -0.85), (0, 0.0, -1.05)], 0.07))
    body = [ellipsoid((0, 0.04, 0.05), (0.55, 0.22, 1.0))] + chain([(0, 0.02, -0.9), (0, 0.0, -2.9)], [0.07, 0.012])
    body += chain([(0.28, 0.0, 0.92), (0.33, -0.05, 1.3)], [0.09, 0.035]) + chain([(-0.28, 0.0, 0.92), (-0.33, -0.05, 1.3)], [0.09, 0.035])
    return {'skin': organic(body, voxel=0.035, ratio=0.2), 'wing': wing, 'dark': eyes(0.5, 0.05, 0.85, 0.045)}


def turtle():
    shell = [ellipsoid((0, 0.08, 0), (0.62, 0.3, 0.78))]
    body = [ellipsoid((0, -0.08, 0), (0.54, 0.17, 0.68)), ellipsoid((0, 0.02, 1.0), (0.17, 0.15, 0.24))]
    body += chain([(0, -0.02, 0.6), (0, 0.0, 0.9)], [0.14, 0.11])
    flippers = []
    for s in (-1, 1):
        flippers.append(slab([(s * 0.42, -0.08, 0.55), (s * 1.05, -0.1, 0.62), (s * 1.55, -0.12, 0.1), (s * 1.0, -0.1, 0.12), (s * 0.45, -0.08, 0.2)], 0.06))
        flippers.append(slab([(s * 0.35, -0.1, -0.5), (s * 0.85, -0.12, -0.82), (s * 0.62, -0.12, -0.98), (s * 0.22, -0.1, -0.68)], 0.05))
    return {'accent': organic(shell, voxel=0.03, ratio=0.25), 'skin': organic(body, voxel=0.025, ratio=0.25), 'wing': flippers, 'dark': eyes(0.14, 0.07, 1.1, 0.035)}


def horse():
    body = [ellipsoid((0, 1.2, 0.0), (0.3, 0.33, 0.66)), ellipsoid((0, 1.24, 0.42), (0.29, 0.36, 0.33)), ellipsoid((0, 1.27, -0.46), (0.31, 0.35, 0.36))]
    body += chain([(0, 1.34, 0.6), (0, 1.66, 0.88), (0, 1.9, 1.02)], [0.23, 0.14, 0.11])
    body += chain([(0, 1.94, 1.05), (0, 1.78, 1.27), (0, 1.62, 1.42)], [0.13, 0.095, 0.07])
    ears = [cone((s * 0.075, 2.0, 1.0), (s * 0.1, 2.19, 0.97), 0.042, 8) for s in (-1, 1)]
    hair = chain([(0, 2.04, 1.04), (0, 1.9, 0.86), (0, 1.66, 0.68), (0, 1.52, 0.46)], [0.04, 0.075, 0.075, 0.035])
    hair += chain([(0, 2.04, 1.06), (0, 1.98, 1.16)], [0.05, 0.02])
    tail = chain([(0, 1.45, -0.76), (0, 1.3, -0.98), (0, 0.95, -1.07), (0, 0.58, -1.02)], [0.07, 0.12, 0.11, 0.025])
    upper = chain([(0, 0.02, 0), (0, -0.22, 0.01), (0, -0.52, 0.0)], [0.14, 0.085, 0.058])
    lower = chain([(0, 0.0, 0), (0, -0.34, 0.0), (0, -0.42, 0.03)], [0.06, 0.038, 0.05])
    hoof = [cone((0, -0.53, 0.04), (0, -0.3, 0.035), 0.085, 12)]
    return {'skin': organic(body, voxel=0.028, ratio=0.2), 'ears': ears, 'hair': organic(hair, voxel=0.016, ratio=0.22, smooth=2),
            'tail': organic(tail, voxel=0.02, ratio=0.22, smooth=2), 'dark': eyes(0.115, 1.93, 1.14, 0.028),
            'upper': organic(upper, voxel=0.018, ratio=0.3), 'lower': organic(lower, voxel=0.012, ratio=0.3), 'hoof': hoof}


# ---------- Personnage : une pièce par segment, origine à l'articulation ----------
def head_parts():
    head = [ellipsoid((0, 0.175, 0.012), (0.098, 0.125, 0.108)), ellipsoid((0, 0.13, 0.035), (0.072, 0.062, 0.08)),
            capsule((0, 0.19, 0.11), (0, 0.15, 0.132), 0.012, 0.018), capsule((0, -0.01, 0), (0, 0.1, 0.01), 0.05, 0.048),
            ellipsoid((-0.099, 0.165, 0.005), (0.016, 0.033, 0.022)), ellipsoid((0.099, 0.165, 0.005), (0.016, 0.033, 0.022))]
    hair = [ellipsoid((0, 0.218, -0.008), (0.11, 0.105, 0.122)), ellipsoid((0, 0.17, -0.045), (0.1, 0.1, 0.085)), ellipsoid((0, 0.268, 0.05), (0.075, 0.045, 0.065), 2)]
    return {'skin': organic(head, voxel=0.0085, ratio=0.22),
            'white': [ellipsoid((s * 0.035, 0.188, 0.11), (0.018, 0.011, 0.01), 2) for s in (-1, 1)],
            'dark': [ellipsoid((s * 0.035, 0.188, 0.1205), (0.0075, 0.0078, 0.004), 2) for s in (-1, 1)],
            'brow': [capsule((s * 0.018, 0.213, 0.119), (s * 0.058, 0.215, 0.108), 0.0058, 0.0048, 8) for s in (-1, 1)],
            'mouth': [capsule((-0.024, 0.107, 0.11), (0.024, 0.107, 0.11), 0.007, 0.007, 8)],
            'hair': organic(hair, voxel=0.011, ratio=0.2)}


def character():
    parts = {
        'pelvis': {'pants': organic([ellipsoid((0, 0, 0), (0.158, 0.11, 0.115))], voxel=0.014, ratio=0.3),
                   'belt': organic([ellipsoid((0, 0.075, 0), (0.15, 0.028, 0.11))], voxel=0.01, ratio=0.3)},
        'torso': {'shirt': organic([capsule((0, 0.06, 0), (0, 0.34, 0), 0.128, 0.16), ellipsoid((0, 0.37, 0), (0.185, 0.14, 0.12)),
                                    capsule((-0.155, 0.45, -0.005), (0.155, 0.45, -0.005), 0.072, 0.072)], voxel=0.014, ratio=0.22)},
        'head': head_parts(),
        'upperArm': {'shirt': organic([capsule((0, 0.0, 0), (0, -0.28, 0), 0.062, 0.044)], voxel=0.01, ratio=0.3)},
        'foreArm': {'skin': organic([capsule((0, 0.0, 0), (0, -0.24, 0.0), 0.042, 0.028), ellipsoid((0, -0.3, 0.004), (0.026, 0.048, 0.04)),
                                     capsule((0.0, -0.28, 0.03), (0.0, -0.32, 0.058), 0.012, 0.009, 8), ellipsoid((0, -0.345, 0.008), (0.022, 0.035, 0.036), 2)], voxel=0.0075, ratio=0.25, smooth=2)},
        'thigh': {'pants': organic([capsule((0, 0.0, 0), (0, -0.42, 0), 0.088, 0.06)], voxel=0.012, ratio=0.25)},
        'shin': {'pants': organic([capsule((0, 0.0, 0), (0, -0.37, 0), 0.062, 0.046)], voxel=0.01, ratio=0.25),
                 'shoe': organic([ellipsoid((0, -0.43, 0.055), (0.056, 0.048, 0.12)), ellipsoid((0, -0.405, 0.0), (0.052, 0.052, 0.062)), box((0, -0.466, 0.05), (0.1, 0.03, 0.23), 0.012)], voxel=0.008, ratio=0.25)},
    }
    return parts


MODELS = {
    'brachio': brachio, 'trex': trex, 'trike': trike, 'stego': stego, 'ptero': ptero,
    'whale': whale, 'manta': manta, 'turtle': turtle, 'horse': horse,
}


def main():
    data = {}
    total = 0

    def take(name, parts):
        nonlocal total
        data[name] = {}
        for part, objs in parts.items():
            data[name][part], tris = pack(objs)
            total += tris
            print(f'{name}.{part}: {tris} triangles')
            for o in objs:
                bpy.data.objects.remove(o)

    for name, fn in MODELS.items():
        take(name, fn())
    for segment, parts in character().items():
        take(segment, parts)
    print('total', total)
    with open(sys.argv[1], 'w') as f:
        f.write('// Fichier produit par tools/make_creatures.py (Blender) : ne pas modifier à la main.\n')
        f.write(f'export const SCALE = {SCALE};\n')
        f.write('export const MODELS = ')
        json.dump(data, f, separators=(',', ':'))
        f.write(';\n')


main()
