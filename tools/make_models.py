# Fabrique les wagons et les passagers réalistes avec Blender (module bpy), puis les écrit dans js/models-data.js.
# Usage : python3 tools/make_models.py js/models-data.js
# Les coordonnées sont celles du jeu : x vers le côté, y vers le haut, z vers l'avant.
import base64
import json
import math
import struct
import sys

import bpy  # à importer avant bmesh et mathutils, que bpy met à disposition
import bmesh
from mathutils import Matrix, Vector, noise

bpy.ops.wm.read_factory_settings(use_empty=True)


def V(x, y, z):
    return Vector((x, -z, y))


def make(bm, name='o'):
    me = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def mod(ob, kind, **props):
    m = ob.modifiers.new(kind, kind)
    for k, v in props.items():
        setattr(m, k, v)
    return ob


def bake(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    ob.modifiers.clear()
    ob.data = me
    return ob


def join(objs):
    bm = bmesh.new()
    for ob in objs:
        bm.from_mesh(bake(ob).data)
        bpy.data.objects.remove(ob)
    me = bpy.data.meshes.new('joined')
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('joined', me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def blob(objs, voxel=0.018, smooth=4, ratio=0.4):
    """Fond plusieurs volumes en une seule forme organique, puis allège le maillage."""
    ob = join(objs)
    mod(ob, 'REMESH', mode='VOXEL', voxel_size=voxel)
    mod(ob, 'SMOOTH', factor=0.6, iterations=smooth)
    mod(ob, 'DECIMATE', ratio=ratio)
    return bake(ob)


def box(c, size, bevel=0.0, seg=2, rx=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(size[0], size[2], size[1]), verts=bm.verts)
    if rx:
        bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(rx, 3, 'X'), verts=bm.verts)
    bmesh.ops.translate(bm, vec=V(*c), verts=bm.verts)
    ob = make(bm)
    if bevel:
        mod(ob, 'BEVEL', width=bevel, segments=seg)
    return ob


def ellipsoid(c, r, sub=3):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    bmesh.ops.scale(bm, vec=(r[0], r[2], r[1]), verts=bm.verts)
    bmesh.ops.translate(bm, vec=V(*c), verts=bm.verts)
    return make(bm)


def capsule(a, b, r0, r1, seg=14):
    pa, pb = V(*a), V(*b)
    bm = bmesh.new()
    d = pb - pa
    bmesh.ops.create_cone(bm, cap_ends=False, segments=seg, radius1=r0, radius2=r1, depth=d.length)
    bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Vector((0, 0, 1)).rotation_difference(d).to_matrix(), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(pa + pb) / 2, verts=bm.verts)
    for p, r in ((pa, r0), (pb, r1)):
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r, matrix=Matrix.Translation(p))
    return make(bm)


def catmull(pts, per=8):
    out = []
    n = len(pts)
    for i in range(n - 1):
        p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(n - 1, i + 2)]
        for k in range(per):
            t = k / per
            out.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    out.append(pts[-1])
    return out


def tube(points, r, seg=8, per=5):
    path = catmull([V(*p) for p in points], per)
    bm = bmesh.new()
    rings = []
    up = Vector((0.3, 0.2, 0.93)).normalized()
    side = None
    for i, p in enumerate(path):
        t = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
        side = t.orthogonal().normalized() if side is None else (side - t * side.dot(t)).normalized()
        other = t.cross(side)
        rings.append([bm.verts.new(p + (side * math.cos(a) + other * math.sin(a)) * r) for a in (2 * math.pi * j / seg for j in range(seg))])
    for a, b in zip(rings, rings[1:]):
        for j in range(seg):
            bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1])
    return make(bm)


def loft(sections, sub=2):
    """Surface tendue entre des profils fermés successifs, lissée par subdivision."""
    bm = bmesh.new()
    rings = [[bm.verts.new(V(*p)) for p in s] for s in sections]
    n = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for j in range(n):
            bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]))
    bm.faces.new(rings[0])
    bm.faces.new(rings[-1])
    ob = make(bm)
    if sub:
        mod(ob, 'SUBSURF', levels=sub, render_levels=sub)
    return ob


def wheel(c, axis, r, w, tire=True):
    """Renvoie (pneu, moyeu)."""
    def disc(radius, depth, bevel):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=radius, radius2=radius, depth=depth)
        if axis == 'x':
            bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'), verts=bm.verts)
        bmesh.ops.translate(bm, vec=V(*c), verts=bm.verts)
        ob = make(bm)
        mod(ob, 'BEVEL', width=bevel, segments=1)
        return ob
    return disc(r, w, min(r, w) * 0.22), disc(r * 0.52, w + 0.03, r * 0.08)


# ---------- Wagon ----------
def car(lead):
    paint, accent, black, chrome, dark, lamp, seat = [], [], [], [], [], [], []

    # Plancher et châssis
    paint.append(box((0, 0.29, -0.02), (1.52, 0.16, 1.98), 0.07, 3))
    dark.append(box((0, 0.19, 0), (0.7, 0.12, 1.9), 0.03))

    # Flancs moulés : hauts à l'arrière, échancrés à la montée, relevés à l'avant
    keys = [(-1.02, 0.86, 0.72), (-0.82, 0.98, 0.81), (-0.5, 0.86, 0.84), (-0.12, 0.66, 0.85), (0.28, 0.63, 0.85), (0.6, 0.78, 0.84), (0.86, 0.82, 0.8), (1.04, 0.70, 0.72)]
    for s in (-1, 1):
        secs = []
        for z, top, w in keys:
            secs.append([(s * (w - 0.22), 0.22, z), (s * (w - 0.03), 0.22, z), (s * w, 0.36, z), (s * w, top - 0.12, z),
                         (s * (w - 0.04), top, z), (s * (w - 0.13), top + 0.02, z), (s * (w - 0.18), top - 0.06, z), (s * (w - 0.19), 0.38, z)])
        paint.append(loft(secs))
        accent.append(tube([(s * (w + 0.004), 0.3 + (top - 0.62) * 0.75, z) for z, top, w in keys[1:-1]], 0.022, 8))
        chrome.append(tube([(s * (w - 0.1), top + 0.035, z) for z, top, w in keys[1:6]], 0.02, 8))

    # Capot avant
    front = [(0.56, 0.90, 0.70), (0.74, 0.90, 0.72), (0.94, 0.80, 0.70), (1.07, 0.60, 0.62)]
    if lead:
        front = [(0.56, 0.90, 0.72), (0.86, 0.94, 0.76), (1.2, 0.82, 0.70), (1.55, 0.66, 0.55), (1.82, 0.50, 0.32), (1.92, 0.40, 0.14)]
    secs = []
    for z, h, w in front:
        low = 0.22 if z < 1.6 else 0.22 + (z - 1.6) * 0.35
        secs.append([(-w * 0.9, low, z), (-w, low + 0.14, z), (-w * 0.97, h - 0.16, z), (-w * 0.72, h - 0.03, z), (0, h + 0.03, z),
                     (w * 0.72, h - 0.03, z), (w * 0.97, h - 0.16, z), (w, low + 0.14, z), (w * 0.9, low, z), (0, low - 0.02, z)])
    paint.append(loft(secs))
    accent.append(tube([(0, h + 0.022, z) for z, h, w in front], 0.035, 8))
    if lead:
        for s in (-1, 1):
            lamp.append(ellipsoid((s * 0.33, 0.52, 1.715), (0.075, 0.042, 0.055)))
            chrome.append(tube([(s * 0.245, 0.52, 1.735), (s * 0.33, 0.57, 1.73), (s * 0.415, 0.52, 1.69), (s * 0.33, 0.47, 1.73), (s * 0.245, 0.52, 1.735)], 0.011, 6))
        chrome.append(tube([(-0.62, 0.3, 1.38), (-0.3, 0.27, 1.72), (0, 0.3, 1.9), (0.3, 0.27, 1.72), (0.62, 0.3, 1.38)], 0.03, 8))

    # Dossier arrière
    paint.append(loft([[(-0.7, 0.24, z), (-0.72, h - 0.3, z), (-0.55, h - 0.04, z), (0, h, z), (0.55, h - 0.04, z), (0.72, h - 0.3, z), (0.7, 0.24, z)]
                       for z, h in ((-1.05, 0.82), (-0.98, 0.98), (-0.82, 0.96), (-0.76, 0.8))]))
    accent.append(tube([(-0.6, 0.72, -1.075), (0, 0.78, -1.085), (0.6, 0.72, -1.075)], 0.03, 8))

    # Sièges baquets, harnais et barre de maintien
    for x in (-0.36, 0.36):
        seat.append(box((x, 0.45, -0.24), (0.52, 0.13, 0.56), 0.055, 3))
        backs = []
        for y, w, z, t in ((0.46, 0.25, -0.53, 0.07), (0.72, 0.24, -0.56, 0.07), (0.98, 0.27, -0.58, 0.065), (1.14, 0.2, -0.6, 0.055), (1.24, 0.11, -0.61, 0.05), (1.36, 0.14, -0.6, 0.055), (1.47, 0.11, -0.6, 0.045)):
            backs.append([(x - w, y, z + t * 0.6), (x - w * 0.7, y, z - t), (x, y, z - t), (x + w * 0.7, y, z - t), (x + w, y, z + t * 0.6), (x + w * 0.55, y, z + t), (x, y, z + t * 0.55), (x - w * 0.55, y, z + t)])
        seat.append(loft(backs))
        for s in (-1, 1):
            accent.append(tube([(x + s * 0.245, 0.5, -0.47), (x + s * 0.235, 0.74, -0.5), (x + s * 0.265, 0.98, -0.52), (x + s * 0.18, 1.15, -0.55)], 0.027, 8))
            black.append(tube([(x + s * 0.1, 1.3, -0.55), (x + s * 0.135, 1.27, -0.35), (x + s * 0.125, 1.08, -0.19), (x + s * 0.115, 0.86, -0.13), (x + s * 0.09, 0.72, -0.07)], 0.038, 8))
        black.append(capsule((x - 0.11, 0.72, -0.05), (x + 0.11, 0.72, -0.05), 0.055, 0.055))
        chrome.append(tube([(x, 0.5, 0.06), (x, 0.68, -0.03)], 0.028, 8))
    chrome.append(tube([(-0.72, 0.62, 0.42), (-0.6, 0.8, 0.22), (0, 0.82, 0.2), (0.6, 0.8, 0.22), (0.72, 0.62, 0.42)], 0.028, 8))

    # Trains de roues : roulement, guidage et anti-soulèvement
    for z in (-0.7, 0.7):
        dark.append(box((0, 0.17, z), (1.76, 0.07, 0.13), 0.02))
        for s in (-1, 1):
            for c, axis, r, w in (((s * 0.6, 0.14, z), 'x', 0.15, 0.1), ((s * 0.8, -0.12, z), 'y', 0.085, 0.07), ((s * 0.6, -0.31, z), 'x', 0.08, 0.08)):
                for dz in ((-0.14, 0.14) if axis == 'y' else (0,)):
                    t, h = wheel((c[0], c[1], c[2] + dz), axis, r, w)
                    black.append(t)
                    chrome.append(h)
            dark.append(box((s * 0.9, -0.085, z), (0.035, 0.52, 0.12), 0.015))
            for y in (0.14, -0.31):
                dark.append(box((s * 0.78, y, z), (0.27, 0.05, 0.07), 0.012))
            for dz in (-0.14, 0.14):
                dark.append(box((s * 0.87, -0.19, z + dz), (0.13, 0.035, 0.05), 0.008))

    # Attelage
    dark.append(capsule((0, 0.2, -1.0), (0, 0.2, -1.28), 0.055, 0.055))

    return {'paint': paint, 'accent': accent, 'black': black, 'chrome': chrome, 'dark': dark, 'lamp': lamp, 'seat': seat}


# ---------- Passagers (assis) ----------
def shell(center, radii, keep, voxel=0.014, extra=()):
    """Coque de cheveux : une sphère dont on retire ce qui couvrirait le visage."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(v.co.x, v.co.z, -v.co.y)], context='VERTS')
    bmesh.ops.scale(bm, vec=(radii[0], radii[2], radii[1]), verts=bm.verts)
    bmesh.ops.translate(bm, vec=V(*center), verts=bm.verts)
    ob = make(bm)
    mod(ob, 'SOLIDIFY', thickness=0.016, offset=0.0)
    parts = [ob, *extra]
    h = blob(parts, voxel=voxel, smooth=2, ratio=0.3)
    for v in h.data.vertices:  # mèches
        n = noise.noise(Vector((v.co.x * 55, v.co.y * 55, v.co.z * 18)))
        v.co += (v.co - V(*center)).normalized() * n * 0.008
    return h


def rider():
    parts = {}
    torso = [ellipsoid((0, 0.63, -0.07), (0.16, 0.11, 0.13)), capsule((0, 0.66, -0.09), (0, 0.96, -0.16), 0.13, 0.15),
             ellipsoid((0, 0.97, -0.15), (0.18, 0.15, 0.12)), capsule((-0.15, 1.06, -0.17), (0.15, 1.06, -0.17), 0.072, 0.072)]
    parts['shirt'] = [blob(torso, ratio=0.22)]

    head = [ellipsoid((0, 1.335, -0.155), (0.102, 0.128, 0.112)), ellipsoid((0, 1.29, -0.125), (0.074, 0.062, 0.082)),
            capsule((0, 1.345, -0.052), (0, 1.308, -0.032), 0.012, 0.019), capsule((0, 1.1, -0.17), (0, 1.23, -0.16), 0.052, 0.05),
            ellipsoid((-0.103, 1.325, -0.16), (0.016, 0.034, 0.023)), ellipsoid((0.103, 1.325, -0.16), (0.016, 0.034, 0.023))]
    skin = [blob(head, voxel=0.0085, smooth=3, ratio=0.22)]
    parts['skin'] = skin

    parts['white'] = [ellipsoid((s * 0.037, 1.348, -0.052), (0.019, 0.011, 0.01), 2) for s in (-1, 1)]
    parts['dark'] = [ellipsoid((s * 0.037, 1.348, -0.0415), (0.0075, 0.0078, 0.004), 2) for s in (-1, 1)]
    parts['brow'] = [capsule((s * 0.018, 1.372, -0.045), (s * 0.06, 1.374, -0.056), 0.0058, 0.0048, 8) for s in (-1, 1)]

    pants = [ellipsoid((0, 0.6, -0.05), (0.165, 0.09, 0.125))]
    for s in (-1, 1):
        pants += [capsule((s * 0.085, 0.61, -0.04), (s * 0.11, 0.625, 0.33), 0.082, 0.062), capsule((s * 0.11, 0.61, 0.35), (s * 0.115, 0.29, 0.44), 0.058, 0.044)]
    parts['pants'] = [blob(pants, ratio=0.2)]
    parts['shoes'] = [blob([ellipsoid((s * 0.115, 0.25, 0.49), (0.055, 0.045, 0.11)), ellipsoid((s * 0.115, 0.275, 0.44), (0.05, 0.05, 0.06))], voxel=0.012, ratio=0.3) for s in (-1, 1)]

    c = (0, 1.342, -0.163)
    size = (0.113, 0.14, 0.123)
    parts['hairA'] = [shell(c, size, lambda x, y, z: y > 0.02 + max(0, z) * 0.62 - max(0, -z) * 0.55)]
    parts['hairB'] = [shell(c, size, lambda x, y, z: y > 0.0 + max(0, z) * 0.68 - max(0, -z) * 0.5,
                            extra=[capsule((0, 1.40, -0.27), (0, 1.34, -0.335), 0.045, 0.052), capsule((0, 1.34, -0.335), (0, 1.15, -0.325), 0.052, 0.018)])]
    parts['hairC'] = [shell(c, size, lambda x, y, z: y > -0.05 + max(0, z) * 0.82 - max(0, -z) * 0.75,
                            extra=[capsule((s * 0.085, 1.35, -0.2), (s * 0.1, 1.12, -0.21), 0.05, 0.035) for s in (-1, 1)] + [ellipsoid((0, 1.21, -0.25), (0.11, 0.13, 0.045))])]

    # Bras : origine à l'épaule, pendant vers le bas (le jeu les fait tourner)
    parts['sleeve'] = [blob([capsule((0, 0.0, 0), (0, -0.16, 0.004), 0.062, 0.05)], voxel=0.012, ratio=0.3)]
    hand = [capsule((0, -0.14, 0.004), (0, -0.28, 0), 0.044, 0.037), capsule((0, -0.28, 0), (0, -0.49, 0.05), 0.039, 0.025),
            ellipsoid((0, -0.54, 0.062), (0.03, 0.045, 0.017)), capsule((0.026, -0.52, 0.065), (0.052, -0.565, 0.085), 0.011, 0.008, 8)]
    for k, x in enumerate((-0.022, -0.0075, 0.0075, 0.022)):
        ln = 0.05 if k in (0, 3) else 0.062
        hand.append(capsule((x, -0.565, 0.064), (x * 1.15, -0.565 - ln, 0.075), 0.0085, 0.007, 8))
    parts['arm'] = [blob(hand, voxel=0.007, smooth=1, ratio=0.22)]
    return parts


# ---------- Écriture ----------
SCALE = 8000.0


def pack(objs):
    pos, nor, idx, seen = [], [], [], {}
    for ob in objs:
        bake(ob)
        me = ob.data
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(42))
        me.calc_loop_triangles()
        normals = me.corner_normals
        for tri in me.loop_triangles:
            for li in tri.loops:
                vi = me.loops[li].vertex_index
                n = normals[li].vector
                nq = (round(n.x * 127), round(n.z * 127), round(-n.y * 127))
                key = (ob.name, vi, nq[0] >> 3, nq[1] >> 3, nq[2] >> 3)
                i = seen.get(key)
                if i is None:
                    i = seen[key] = len(pos) // 3
                    co = me.vertices[vi].co
                    pos.extend((round(co.x * SCALE), round(co.z * SCALE), round(-co.y * SCALE)))
                    nor.extend(nq)
                idx.append(i)
    assert len(pos) // 3 < 65536
    b64 = lambda fmt, a: base64.b64encode(struct.pack(f'<{len(a)}{fmt}', *a)).decode()
    return {'p': b64('h', pos), 'n': b64('b', nor), 'i': b64('H', idx)}, len(idx) // 3


def main():
    data = {}
    for name, parts in (('car', car(False)), ('lead', car(True)), ('rider', rider())):
        data[name] = {}
        for part, objs in parts.items():
            if not objs:
                continue
            data[name][part], tris = pack(objs)
            print(f'{name}.{part}: {tris} triangles')
    with open(sys.argv[1], 'w') as f:
        f.write('// Fichier produit par tools/make_models.py (Blender) : ne pas modifier à la main.\n')
        f.write(f'export const SCALE = {SCALE};\n')
        f.write('export const MODELS = ')
        json.dump(data, f, separators=(',', ':'))
        f.write(';\n')


if __name__ == '__main__':
    main()
