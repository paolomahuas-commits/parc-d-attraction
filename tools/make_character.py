# Le promeneur et le cheval, modelés avec Blender (module bpy), écrits dans js/character-data.js.
# Usage : python3 tools/make_character.py js/character-data.js
# Coordonnées du jeu : x vers le côté, y vers le haut, z vers l'avant. Chaque pièce du
# personnage a son origine à l'articulation qui la porte.
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_models import V, make, mod, bake, blob, box, ellipsoid, capsule, tube, loft, shell, pack, bpy, bmesh, SCALE  # noqa: E402


def chain(points, radii, seg=12):
    return [capsule(points[i], points[i + 1], radii[i], radii[i + 1], seg) for i in range(len(points) - 1)]


def organic(objs, voxel, ratio=0.25, smooth=3):
    return [blob(objs, voxel=voxel, smooth=smooth, ratio=ratio)]


def ring(c, rx, rz, r, n=20):
    """Un jonc elliptique horizontal : col, poignet, ourlet, ceinture."""
    pts = [(c[0] + rx * math.cos(2 * math.pi * i / n), c[1], c[2] + rz * math.sin(2 * math.pi * i / n)) for i in range(n + 1)]
    return tube(pts, r, 8, 3)


def cone(a, b, r0, r1=0.002, seg=12):
    pa, pb = V(*a), V(*b)
    d = pb - pa
    from mathutils import Vector
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r0, radius2=r1, depth=d.length)
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Vector((0, 0, 1)).rotation_difference(d).to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(pa + pb) / 2, verts=bm.verts)
    return make(bm)


# ---------- Tête ----------
def head():
    skin = [ellipsoid((0, 0.21, -0.006), (0.118, 0.126, 0.122), 4),  # crâne
            ellipsoid((0, 0.158, 0.016), (0.102, 0.088, 0.098), 4),  # joues et mâchoire
            ellipsoid((0, 0.11, 0.055), (0.052, 0.04, 0.05)),  # menton
            ellipsoid((0.052, 0.148, 0.062), (0.04, 0.034, 0.036)), ellipsoid((-0.052, 0.148, 0.062), (0.04, 0.034, 0.036)),
            ellipsoid((0, 0.163, 0.119), (0.019, 0.016, 0.019)),  # nez
            capsule((0, 0.195, 0.108), (0, 0.166, 0.122), 0.009, 0.012),
            capsule((0, -0.02, -0.004), (0, 0.11, 0.004), 0.05, 0.047)]
    ears, inner = [], []
    for s in (-1, 1):
        ears.append(ellipsoid((s * 0.118, 0.182, -0.006), (0.017, 0.036, 0.025)))
        inner.append(ellipsoid((s * 0.131, 0.182, -0.002), (0.006, 0.022, 0.014), 2))
    return {'skin': organic(skin, voxel=0.0068, ratio=0.3, smooth=4), 'ear': ears, 'earIn': inner}


# ---------- Coiffures ----------
C, R = (0, 0.214, -0.012), (0.126, 0.134, 0.131)


def cap_shape(low=0.15, face=0.42, back=0.75, extra=(), voxel=0.0072):
    return shell(C, R, lambda x, y, z: y > low + max(0, z) * face - max(0, -z) * back, voxel=voxel, extra=extra)


def lock(a, b, c, r0, r1):
    return chain([a, b, c], [r0, (r0 + r1) / 2, r1], 8)


def hair_court():
    locks = []
    for i, x in enumerate((-0.072, -0.038, -0.004, 0.03, 0.064)):
        h = 0.362 - abs(x) * 0.35
        locks += lock((x - 0.018, h - 0.035, -0.02), (x, h, 0.045), (x + 0.04, h - 0.058 - (i % 2) * 0.012, 0.118), 0.03, 0.008)
    locks += lock((0.02, 0.33, -0.08), (-0.02, 0.36, -0.03), (-0.07, 0.33, 0.04), 0.035, 0.01)
    return [cap_shape(extra=locks)]


def hair_rase():
    return [cap_shape()]


def hair_queue():
    tail = lock((0, 0.27, -0.13), (0, 0.24, -0.215), (0, 0.13, -0.225), 0.038, 0.052)
    tail += lock((0, 0.13, -0.225), (0.005, 0.05, -0.2), (0.012, -0.03, -0.165), 0.05, 0.012)
    bang = lock((-0.06, 0.33, 0.035), (0.01, 0.34, 0.09), (0.085, 0.285, 0.09), 0.026, 0.012)
    return [cap_shape(extra=tail + bang)], [ring((0, 0.263, -0.155), 0.036, 0.036, 0.011)]


def hair_long():
    extra = []
    for s in (-1, 1):
        extra += lock((s * 0.085, 0.28, 0.02), (s * 0.128, 0.16, -0.01), (s * 0.118, 0.02, -0.02), 0.04, 0.026)
        extra += lock((s * 0.06, 0.27, -0.07), (s * 0.1, 0.12, -0.085), (s * 0.085, -0.04, -0.075), 0.05, 0.028)
    extra += [ellipsoid((0, 0.11, -0.092), (0.108, 0.15, 0.048))]
    extra += lock((-0.02, 0.35, 0.02), (0.05, 0.33, 0.095), (0.1, 0.24, 0.08), 0.03, 0.012)
    return [cap_shape(low=-0.1, face=0.68, back=0.7, extra=extra)]


def hair_boucles():
    curls = []
    n = 150
    for i in range(n):
        y = 1 - (i + 0.5) * 1.45 / n
        rad = math.sqrt(max(0, 1 - y * y))
        a = i * 2.399963
        x, z = math.cos(a) * rad, math.sin(a) * rad
        if y > 0.12 + max(0, z) * 0.46 - max(0, -z) * 0.72:
            curls.append(ellipsoid((C[0] + x * 0.142, C[1] + y * 0.152, C[2] + z * 0.146), (0.028, 0.028, 0.028), 2))
    return [blob([cap_shape()] + curls, voxel=0.0075, smooth=1, ratio=0.22)]


def hair_chignons():
    buns = []
    for s in (-1, 1):
        buns += [ellipsoid((s * 0.09, 0.348, -0.035), (0.054, 0.05, 0.052))]
    bang = lock((0, 0.335, 0.06), (-0.05, 0.325, 0.095), (-0.095, 0.27, 0.075), 0.024, 0.01)
    bang += lock((0, 0.335, 0.06), (0.05, 0.325, 0.095), (0.095, 0.27, 0.075), 0.024, 0.01)
    ties = [ring((s * 0.082, 0.318, -0.033), 0.034, 0.034, 0.01) for s in (-1, 1)]
    return [cap_shape(extra=buns + bang)], ties


def casquette():
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.02], context='VERTS')
    bmesh.ops.scale(bm, vec=(0.138, 0.142, 0.108), verts=bm.verts)
    bmesh.ops.translate(bm, vec=V(0, 0.262, -0.01), verts=bm.verts)
    dome = make(bm)
    mod(dome, 'SOLIDIFY', thickness=0.008, offset=1.0)
    # Visière : un croissant légèrement plongeant.
    secs = []
    for z, w, y, t in ((0.1, 0.118, 0.272, 0.007), (0.14, 0.112, 0.268, 0.007), (0.18, 0.092, 0.262, 0.006), (0.208, 0.055, 0.256, 0.005)):
        top = [(x * w, y + t - x * x * 0.012, z - x * x * 0.02) for x in (-1, -0.6, -0.2, 0.2, 0.6, 1)]
        under = [(p[0], p[1] - t, p[2]) for p in reversed(top)]
        secs.append(top + under)
    return {'cap': [dome, loft(secs, 1)], 'capTrim': [ellipsoid((0, 0.373, -0.01), (0.017, 0.01, 0.017), 2), ring((0, 0.268, -0.01), 0.139, 0.143, 0.007, 28)]}


# ---------- Corps ----------
def torso():
    shirt = [capsule((0, 0.05, 0), (0, 0.33, 0), 0.118, 0.148), ellipsoid((0, 0.365, 0.004), (0.17, 0.13, 0.112)),
             capsule((-0.145, 0.438, -0.006), (0.145, 0.438, -0.006), 0.068, 0.068), ellipsoid((0, 0.47, -0.01), (0.09, 0.05, 0.07))]
    trim = [ring((0, 0.508, 0), 0.058, 0.058, 0.016)]
    zipper = [tube([(0, 0.07, 0.121), (0, 0.18, 0.129), (0, 0.3, 0.146), (0, 0.4, 0.119), (0, 0.475, 0.078)], 0.0055, 6)]
    zipper.append(box((0, 0.425, 0.116), (0.013, 0.028, 0.008), 0.003))
    pocket = [tube([(s * 0.092, 0.075, 0.093), (s * 0.072, 0.135, 0.117), (s * 0.028, 0.175, 0.129)], 0.0075, 6) for s in (-1, 1)]
    return {'shirt': organic(shirt, voxel=0.01, ratio=0.22), 'trim': trim + pocket, 'metal': zipper}


def pelvis():
    return {'pants': organic([ellipsoid((0, -0.005, 0), (0.135, 0.105, 0.104))], voxel=0.01, ratio=0.3),
            'belt': [ring((0, 0.062, 0), 0.121, 0.099, 0.017, 28)], 'metal': [box((0, 0.062, 0.115), (0.038, 0.028, 0.012), 0.005)]}


def upper_arm():
    return {'shirt': organic([capsule((0, 0.0, 0), (0, -0.17, 0), 0.062, 0.047), ellipsoid((0, -0.01, 0), (0.064, 0.062, 0.062))], voxel=0.008, ratio=0.3),
            'trim': [ring((0, -0.183, 0), 0.043, 0.043, 0.011)],
            'skin': organic([capsule((0, -0.17, 0), (0, -0.285, 0), 0.038, 0.033)], voxel=0.007, ratio=0.3)}


def fore_arm():
    hand = [capsule((0, 0.0, 0), (0, -0.13, 0.002), 0.036, 0.031), capsule((0, -0.13, 0.002), (0, -0.262, 0), 0.031, 0.022),
            ellipsoid((0, -0.3, 0.002), (0.02, 0.044, 0.034))]
    for k, z in enumerate((-0.024, -0.008, 0.008, 0.024)):
        ln = 0.036 if k in (0, 3) else 0.047
        hand += chain([(0, -0.325, z), (-0.0, -0.325 - ln * 0.7, z * 1.12), (0.0, -0.325 - ln, z * 1.16 + 0.002)], [0.0092, 0.0086, 0.0078], 8)
    hand += chain([(0.0, -0.285, 0.03), (0.0, -0.316, 0.055), (0.0, -0.343, 0.062)], [0.014, 0.011, 0.0085], 8)
    # La même main refermée sur une barre : paume à plat, doigts repliés par-dessous, pouce à la rencontre.
    fist = [capsule((0, 0.0, 0), (0, -0.13, 0.002), 0.036, 0.031), capsule((0, -0.13, 0.002), (0, -0.262, 0), 0.031, 0.022),
            ellipsoid((0, -0.298, 0.004), (0.036, 0.04, 0.02))]
    for x in (-0.024, -0.008, 0.008, 0.024):
        fist += chain([(x, -0.318, 0.01), (x * 1.04, -0.352, -0.004), (x * 1.05, -0.344, -0.034), (x * 1.04, -0.316, -0.044)],
                      [0.0098, 0.0092, 0.0086, 0.008], 8)
    fist += chain([(0.034, -0.28, -0.004), (0.04, -0.3, -0.03), (0.02, -0.308, -0.046)], [0.014, 0.011, 0.0088], 8)
    return {'skin': organic(hand, voxel=0.0042, ratio=0.22, smooth=1), 'grip': organic(fist, voxel=0.0042, ratio=0.22, smooth=1)}


def thigh():
    return {'pants': organic([capsule((0, 0.0, 0), (0, -0.2, 0.003), 0.084, 0.068), capsule((0, -0.2, 0.003), (0, -0.425, 0), 0.068, 0.055)], voxel=0.01, ratio=0.25)}


def shin():
    pants = [capsule((0, 0.0, 0), (0, -0.18, -0.003), 0.056, 0.052), capsule((0, -0.18, -0.003), (0, -0.375, 0), 0.052, 0.046)]
    shoe = [ellipsoid((0, -0.436, 0.056), (0.058, 0.046, 0.118)), ellipsoid((0, -0.412, 0.0), (0.053, 0.056, 0.064)),
            ellipsoid((0, -0.445, 0.13), (0.052, 0.036, 0.05))]
    sole = [box((0, -0.474, 0.047), (0.12, 0.028, 0.255), 0.013, 3)]
    laces = [tube([(-0.027, -0.402 - k * 0.006, 0.062 + k * 0.026), (0, -0.392 - k * 0.008, 0.064 + k * 0.026), (0.027, -0.402 - k * 0.006, 0.062 + k * 0.026)], 0.0048, 6) for k in range(3)]
    stripe = [tube([(s * 0.058, -0.452, -0.02), (s * 0.061, -0.43, 0.06), (s * 0.05, -0.452, 0.135)], 0.0065, 6) for s in (-1, 1)]
    return {'pants': organic(pants, voxel=0.009, ratio=0.25), 'trim': [ring((0, -0.372, 0), 0.043, 0.043, 0.012)],
            'sock': organic([capsule((0, -0.35, 0), (0, -0.41, 0.004), 0.038, 0.038)], voxel=0.008, ratio=0.3),
            'shoe': organic(shoe, voxel=0.0075, ratio=0.25), 'sole': sole + laces, 'stripe': stripe}


# ---------- Cheval ----------
def horse():
    trunk = [ellipsoid((0, 1.19, 0.0), (0.265, 0.3, 0.6), 4), ellipsoid((0, 1.22, 0.43), (0.265, 0.34, 0.3), 4),
             ellipsoid((0, 1.29, -0.45), (0.3, 0.32, 0.35), 4), ellipsoid((0, 1.4, 0.33), (0.11, 0.12, 0.22)),
             capsule((0, 1.3, 0.45), (0, 1.52, 0.68), 0.22, 0.17)]
    for s in (-1, 1):
        trunk += [ellipsoid((s * 0.16, 1.13, -0.5), (0.135, 0.24, 0.18)), ellipsoid((s * 0.15, 1.13, 0.45), (0.12, 0.23, 0.15))]
    neck = chain([(0, 1.36, 0.56), (0, 1.62, 0.8), (0, 1.82, 0.93), (0, 1.97, 1.03)], [0.215, 0.158, 0.125, 0.105])
    neck += [ellipsoid((0, 1.945, 1.09), (0.108, 0.115, 0.135)), ellipsoid((0, 1.855, 1.13), (0.098, 0.12, 0.12))]  # front et ganaches
    neck += chain([(0, 1.9, 1.15), (0, 1.76, 1.28), (0, 1.645, 1.375)], [0.092, 0.068, 0.062])
    neck += [ellipsoid((0, 1.615, 1.405), (0.079, 0.07, 0.084)), ellipsoid((0, 1.585, 1.37), (0.052, 0.038, 0.06))]
    ears, inner = [], []
    for s in (-1, 1):
        ears.append(cone((s * 0.062, 2.02, 1.02), (s * 0.108, 2.2, 0.995), 0.047, 0.004))
        inner.append(cone((s * 0.066, 2.045, 1.038), (s * 0.101, 2.17, 1.02), 0.026, 0.002, 8))
    # Crinière : des mèches qui retombent d'un côté.
    crest = [(0, 2.09, 1.02), (0, 1.99, 0.9), (0, 1.86, 0.79), (0, 1.72, 0.67), (0, 1.6, 0.54), (0, 1.53, 0.41)]
    mane = chain(crest, [0.04, 0.052, 0.055, 0.052, 0.045, 0.028], 10)
    for i in range(22):
        t = i / 21 * (len(crest) - 1.001)
        k, f = int(t), t - int(t)
        a = [crest[k][j] * (1 - f) + crest[k + 1][j] * f for j in range(3)]
        sway = math.sin(i * 2.1) * 0.03
        mane += lock((a[0], a[1] + 0.012, a[2]), (0.135 + sway * 0.5, a[1] - 0.09, a[2] - 0.05), (0.16 + sway, a[1] - 0.25 - (i % 3) * 0.035, a[2] - 0.085 + sway), 0.034, 0.006)
    for i, x in enumerate((-0.035, 0.0, 0.035)):
        mane += lock((x * 0.4, 2.1, 1.035), (x, 2.075, 1.14), (x * 1.9 + 0.012, 1.965 - (i == 1) * 0.04, 1.215), 0.03, 0.006)
    tail = chain([(0, 1.46, -0.75), (0, 1.43, -0.89), (0, 1.3, -0.98)], [0.075, 0.075, 0.085], 10)
    for i in range(13):
        a = i * 2.399963
        dx, dz = math.cos(a) * 0.075, math.sin(a) * 0.075
        end = 0.46 + (i % 4) * 0.075
        tail += chain([(dx * 0.4, 1.34, -0.95 + dz * 0.4), (dx, 1.08, -1.09 + dz), (dx * 1.5, 0.8, -1.09 + dz * 1.4), (dx * 1.1, end, -1.0 + dz)], [0.055, 0.052, 0.036, 0.005], 8)
    upper = chain([(0, 0.07, 0), (0, -0.14, 0.012), (0, -0.34, 0.0), (0, -0.52, 0.0)], [0.135, 0.092, 0.058, 0.056])
    upper += [ellipsoid((0, -0.5, 0.006), (0.058, 0.07, 0.066))]  # genou
    lower = chain([(0, 0.0, 0), (0, -0.14, -0.002), (0, -0.33, 0.0), (0, -0.425, 0.032)], [0.054, 0.04, 0.04, 0.047])
    lower += [ellipsoid((0, -0.345, -0.006), (0.052, 0.052, 0.056))]  # boulet
    hoof = [cone((0, -0.535, 0.046), (0, -0.41, 0.036), 0.083, 0.055, 16)]

    # Harnachement : tapis, selle et bride.
    def wrap(z, w, y, drop, t=0.016):
        top = [(w * math.sin(a), y - drop + drop * math.cos(a), z) for a in [(-1.25 + 2.5 * i / 10) for i in range(11)]]
        return top + [(p[0] * 0.95, p[1] - t, p[2]) for p in reversed(top)]

    blanket = [loft([wrap(-0.35, 0.3, 1.555, 0.3), wrap(-0.15, 0.3, 1.525, 0.31), wrap(0.1, 0.29, 1.535, 0.3), wrap(0.3, 0.27, 1.575, 0.27)], 1)]
    seat = [loft([wrap(-0.3, 0.2, 1.67, 0.17, 0.05), wrap(-0.2, 0.235, 1.595, 0.19, 0.05), wrap(-0.02, 0.2, 1.57, 0.16, 0.05),
                  wrap(0.14, 0.15, 1.59, 0.13, 0.05), wrap(0.21, 0.08, 1.645, 0.09, 0.05)], 2), ellipsoid((0, 1.655, 0.215), (0.03, 0.04, 0.03), 2)]
    girth = [ring_x(0.04, 1.2, 0.278, 0.33, 0.019)]
    bridle = [ring_z(1.66, 1.368, 0.083, 0.083, 0.011), ring_z(1.87, 1.17, 0.108, 0.13, 0.011)]
    for s in (-1, 1):
        bridle.append(tube([(s * 0.082, 1.66, 1.37), (s * 0.105, 1.83, 1.2), (s * 0.092, 2.0, 1.05)], 0.009, 6))
    bit = [ellipsoid((s * 0.084, 1.635, 1.37), (0.012, 0.024, 0.024), 2) for s in (-1, 1)]
    return {'trunk': organic(trunk, voxel=0.019, ratio=0.22), 'neck': organic(neck, voxel=0.012, ratio=0.2, smooth=3), 'ears': ears, 'earIn': inner,
            'mane': organic(mane, voxel=0.0095, ratio=0.14, smooth=1), 'tail': organic(tail, voxel=0.013, ratio=0.18, smooth=1),
            'upper': organic(upper, voxel=0.012, ratio=0.22), 'lower': organic(lower, voxel=0.009, ratio=0.25), 'hoof': hoof,
            'blanket': blanket, 'saddle': seat, 'girth': girth, 'bridle': bridle, 'bit': bit}


def ring_x(z, y, rx, ry, r, n=26):
    """Sangle : une ellipse autour du corps."""
    return tube([(rx * math.cos(2 * math.pi * i / n), y + ry * math.sin(2 * math.pi * i / n), z) for i in range(n + 1)], r, 6, 3)


def ring_z(y, z, rx, ry, r, n=20):
    return tube([(rx * math.cos(2 * math.pi * i / n), y + ry * math.sin(2 * math.pi * i / n) * 0.8, z + ry * math.sin(2 * math.pi * i / n) * 0.6) for i in range(n + 1)], r, 6, 3)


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

    take('head', head())
    for name, fn in (('court', hair_court), ('rase', hair_rase), ('queue', hair_queue), ('long', hair_long), ('boucles', hair_boucles), ('chignons', hair_chignons)):
        out = fn()
        parts = {'hair': out[0], 'tie': out[1]} if isinstance(out, tuple) else {'hair': out}
        take(f'hair_{name}', parts)
    take('cap', casquette())
    for name, fn in (('torso', torso), ('pelvis', pelvis), ('upperArm', upper_arm), ('foreArm', fore_arm), ('thigh', thigh), ('shin', shin), ('horse', horse)):
        take(name, fn())
    print('total', total)
    with open(sys.argv[1], 'w') as f:
        f.write('// Fichier produit par tools/make_character.py (Blender) : ne pas modifier à la main.\n')
        f.write(f'export const SCALE = {SCALE};\n')
        f.write('export const MODELS = ')
        json.dump(data, f, separators=(',', ':'))
        f.write(';\n')


main()
