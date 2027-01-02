// Le train fantôme : un souterrain refait à chaque départ, des apparitions au hasard, et une lanterne.
import { THREE, applyStyle, mat, rng } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, put, group, board, bakeByArea } from '../park/kit.js';
import { mount } from '../hiver/commun.js';
import { C, SOUS, COULEURS, attraction, survol, voie, etire, clamp, lerp, wipe, repose, oeil, pierre, bloc } from './lieu.js';

const AT = [25.5, -11], HALF = 4.3, HIGH = 5.6;
const DECORS = [['Mélange surprise', null], ['La crypte', 'crypte'], ['La bibliothèque hantée', 'livres'], ['Le cimetière', 'tombes'], ['Le laboratoire', 'labo'], ['La salle au trésor', 'tresor']];
const WAGONS = [['Citrouille', 'citrouille'], ['Cercueil', 'cercueil'], ['Carrosse', 'carrosse'], ['Chaudron', 'chaudron'], ['Crâne géant', 'crane'], ['Chauve-souris', 'chauve']];
const ALLURES = [['Promenade', 0.65], ['Tranquille', 0.82], ['Normale', 1], ['Rapide', 1.25], ['Infernale', 1.55]];
const LONGUEURS = [['Très court', 110], ['Court', 160], ['Normal', 220], ['Long', 300], ['Interminable', 420]];
const PEURS = [['Presque rien', 0.5], ['Quelques frissons', 0.75], ['Normal', 1], ['Beaucoup de monde', 1.4], ['Une foule de fantômes', 2]];
const WALLS = { crypte: ['#6d6488', '#4b4468', '#9a8fc0'], livres: ['#8a5a3c', '#5a3826', '#c98a5a'], tombes: ['#3f5a78', '#31465a', '#6f93b8'], labo: ['#4a7a5a', '#33523f', '#7fd08a'], tresor: ['#9a7434', '#6a4c22', '#e8b84a'] };

export function train(ctx) {
  const root = group(ctx.root, C.x + SOUS.x, 0, C.z + SOUS.z), set = {}, gold = paint('#ffc531', { rough: 0.3, metal: 0.6 }), dark = paint('#241c33'), bone = paint('#f1ead8', { rough: 0.6 }), wood = paint('#7a4d2c', { rough: 0.9 });
  root.visible = false;
  // L'entrée, au pied du rempart de l'est : une gueule de monstre, et le wagon qui attend.
  {
    const g = group(ctx.still, 31.2, 0, AT[1], -Math.PI / 2), c = paint('#5a3f8a', { rough: 0.7 });
    put(g, bloc(7.6, 6.6, 1.8), pierre('#8d84a8', '#5b5374'), [0, 3.3, -0.4]);
    put(g, new THREE.CircleGeometry(2.35, 30), paint('#0d0818', { rough: 1 }), [0, 2.1, 0.53]);
    put(g, new THREE.TorusGeometry(2.5, 0.42, 10, 34), c, [0, 2.1, 0.55]);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.14 + (i / 8) * 0.72); put(g, cone(0.24, 0.9, 7), bone, [Math.cos(a) * 2.1, 2.1 + Math.sin(a) * 2.1, 0.75], [0, 0, a + Math.PI / 2 + Math.PI]); }
    for (const s of [-1, 1]) { put(g, ball(0.72, 20, 14), glow('#ffe04a', 0.9, 2.6), [s * 1.5, 5.5, 0.5]); put(g, ball(0.3, 12, 9), dark, [s * 1.4, 5.45, 1.1], null, [0.5, 1.4, 0.6]); put(g, box(1.8, 0.36, 0.5, 0.1), c, [s * 1.5, 6.2, 0.7], [0, 0, s * 0.28]); put(g, cone(0.5, 1.7, 8), c, [s * 2.9, 7.1, 0], [0, 0, -s * 0.35]); }
    ctx.solid(31.2, AT[1], { hw: 1.3, hd: 3.9, tall: 7 });
    const sign = board('Le train fantôme', '#7c4fd0', 4.8, 0.95);
    sign.position.set(29.9, 7.3, AT[1]);
    sign.rotation.y = -Math.PI / 2;
    ctx.live.add(sign);
    for (const s of [-0.6, 0.6]) put(ctx.still, box(4.4, 0.1, 0.1), paint('#8a909e', { metal: 0.8, rough: 0.3 }), [28.4, 0.1, AT[1] + s]);
    for (let i = 0; i < 6; i++) put(ctx.still, box(0.28, 0.07, 1.8), wood, [26.5 + i * 0.75, 0.06, AT[1]]);
  }

  // ---------- Le souterrain ----------
  let line = null, built = '', seed = 11, live = 0, tunnel = null, zones = [], movers = [];
  const side = (m, s, y = 0, q = {}) => { line.at(m, q); return { x: q.x - Math.cos(q.heading) * s, y: q.y + y, z: q.z + Math.sin(q.heading) * s, h: q.heading }; };
  const skull = (p, x, y, z, k = 1, ry = 0) => { const g = group(p, x, y, z, ry); g.scale.setScalar(k); put(g, ball(0.34, 16, 12), bone, [0, 0.34, 0], null, [0.9, 1, 1]); put(g, box(0.34, 0.2, 0.28, 0.06), bone, [0, 0.1, 0.12]); for (const s of [-1, 1]) put(g, ball(0.1, 10, 8), dark, [s * 0.13, 0.34, 0.28]); put(g, cone(0.05, 0.1, 4), dark, [0, 0.22, 0.34]); return g; };
  const candle = (p, x, y, z, h = 0.5) => { put(p, cyl(0.07, 0.08, h, 9), paint('#fff2d8'), [x, y + h / 2, z]); put(p, cone(0.07, 0.22, 7), glow('#ffb52e', 1.4, 3), [x, y + h + 0.11, z]); };
  // Chaque décor pose ses objets au bord de la voie ; « s » : -1 à gauche, 1 à droite.
  const PROPS = {
    crypte(p, s, r) { if (r() < 0.55) { put(p, box(1.5, 1, 2.8, 0.08), pierre('#8f88a8', '#5f5878'), [0, 0.5, 0]); put(p, box(1.7, 0.24, 3, 0.06), pierre('#a59ec0', '#6f6888'), [r() * 0.5 * s, 1.14, 0], [0, r() * 0.5, 0]); skull(p, 0, 1.25, -0.7, 0.8, -s * 1.5); } else { put(p, cyl(0.55, 0.65, 3.6, 12), pierre('#8f88a8', '#5f5878'), [0, 1.8, 0]); for (let i = 0; i < 5; i++) skull(p, Math.cos(i * 1.25) * 0.75, 0.05 + (i % 2) * 0.1, Math.sin(i * 1.25) * 0.75, 0.9, i); } for (let i = 0; i < 4; i++) candle(p, -s * (0.9 + r() * 0.3), 0, -1.2 + i * 0.7, 0.3 + r() * 0.5); },
    livres(p, s, r) { put(p, box(0.8, 3.9, 3.2, 0.05), wood, [s * 0.5, 1.95, 0]); for (let y = 0; y < 5; y++) for (let i = 0; i < 9; i++) { const h = 0.42 + r() * 0.2; put(p, box(0.3, h, 0.24, 0.02), paint(['#a8354a', '#2f5f9c', '#2f8a5a', '#d9963f', '#6a4a9c'][Math.floor(r() * 5)]), [s * 0.14 - s * 0.1, 0.25 + y * 0.76 + h / 2, -1.35 + i * 0.33], [0, 0, r() < 0.15 ? 0.3 : 0]); } for (let i = 0; i < 3; i++) { const b = group(p, -s * 0.9, 3.1 + i * 0.35, -1 + i); for (const k of [-1, 1]) put(b, box(0.36, 0.04, 0.5, 0.01), bone, [k * 0.17, 0.06, 0], [0, 0, k * 0.4]); b.userData.fly = r() * 6; movers.push(b); } candle(p, -s * 0.5, 0, 1.7, 0.9); },
    tombes(p, s, r) { for (let i = 0; i < 3; i++) { const z = -1.4 + i * 1.4, t = group(p, r() * 0.8 - 0.4, 0, z, -s * 1.57 + (r() - 0.5) * 0.4); put(t, box(0.9, 1.1, 0.22, 0.05), pierre('#9aa6b4', '#68727e'), [0, 0.55, 0], [0, 0, (r() - 0.5) * 0.25]); put(t, cyl(0.45, 0.45, 0.22, 18), pierre('#9aa6b4', '#68727e'), [0, 1.1, 0], [Math.PI / 2, 0, 0]); put(t, box(1, 0.16, 1.6, 0.06), paint('#4a3a2c', { rough: 1 }), [0, 0.06, 0.8]); } put(p, cyl(0.12, 0.24, 3.2, 7), paint('#4a3f46'), [s * 0.9, 1.6, 0.4], [0, 0, s * 0.1]); for (let i = 0; i < 5; i++) put(p, cyl(0.03, 0.08, 1.5, 5), paint('#4a3f46'), [s * 0.9 + Math.cos(i * 1.3) * 0.5, 2.6 + i * 0.2, 0.4 + Math.sin(i * 1.3) * 0.5], [Math.sin(i * 1.3) * 0.9, 0, -Math.cos(i * 1.3) * 0.9]); put(p, ball(0.35, 12, 9), glow('#8affc0', 0.7, 1.8), [-s * 0.6, 0.5, 2], null, [1, 1.2, 1]); },
    labo(p, s, r) { put(p, box(1.4, 0.14, 3.2, 0.03), wood, [0, 1.1, 0]); for (const a of [-0.5, 0.5]) for (const b of [-1.4, 1.4]) put(p, box(0.12, 1.1, 0.12), wood, [a, 0.55, b]); for (let i = 0; i < 5; i++) { const c = ['#7dff8a', '#ff7ae0', '#5fd8ff', '#ffc531', '#b08aff'][(i + Math.floor(r() * 5)) % 5], z = -1.2 + i * 0.6; put(p, ball(0.2, 14, 10), glow(c, 0.9, 2.2), [r() * 0.5 - 0.25, 1.36, z]); put(p, cyl(0.06, 0.06, 0.32, 8), glow(c, 0.5, 1.4), [0, 1.6, z]); } put(p, new THREE.SphereGeometry(0.75, 18, 12, 0, 6.3, 1.2, 1.95), paint('#2b2733', { side: THREE.DoubleSide }), [-s * 0.9, 0.8, 2.3]); put(p, cyl(0.66, 0.66, 0.05, 18), glow('#7dff8a', 1, 2.4), [-s * 0.9, 1, 2.3]); },
    tresor(p, s, r) { put(p, cone(1.7, 1.5, 18), glow('#f0b429', 0.28, 0.7), [0, 0.7, 0]); for (let i = 0; i < 16; i++) { const a = r() * 6.28, d = 1 + r() * 0.9; put(p, cyl(0.16, 0.16, 0.05, 12), gold, [Math.cos(a) * d, 0.1 + r() * 0.5 * (2 - d), Math.sin(a) * d], [r(), 0, r()]); } for (let i = 0; i < 4; i++) put(p, new THREE.OctahedronGeometry(0.2), glow(['#ff5d8f', '#5fd8ff', '#7dff8a', '#b08aff'][i], 0.8, 2), [Math.cos(i * 1.6) * 0.9, 1, Math.sin(i * 1.6) * 0.9]); const c = group(p, -s * 0.3, 0, 2.2, -s * 1.2); put(c, box(1.3, 0.7, 0.9, 0.05), wood, [0, 0.35, 0]); put(c, cyl(0.46, 0.46, 1.3, 16, 1, false, 0, Math.PI), wood, [0, 0.95, -0.35], [0.6, 0, Math.PI / 2]); put(c, box(1.1, 0.2, 0.7, 0.05), gold, [0, 0.75, 0]); },
  };
  function ready(fresh = false) {
    if (live) return;
    if (fresh) seed = Math.floor(Math.random() * 1e6);
    const key = `${set.chosen.decor},${set.chosen.longueur},${seed}`;
    if (key === built) return;
    built = key;
    wipe(tunnel);
    movers = [];
    tunnel = group(root);
    const r = rng(seed), points = [], long = set.opt('longueur'), one = set.opt('decor'), kinds = Object.keys(PROPS).map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    let x = 0, y = 0, z = 0, h = 0, bend = 0;
    for (let m = 0; m <= long + 30; m += 7) { points.push([x, y, z]); if (m > 10) { bend = clamp(bend + (r() - 0.5) * 0.34, -0.2, 0.2); if (Math.abs(h + bend) > 1.15) bend *= -1; h += bend; } x += Math.sin(h) * 7; z += Math.cos(h) * 7; y = Math.max(-2, Math.min(6, y + (m > 14 ? (r() - 0.5) * 2.2 : 0))); }
    line = voie(points);
    const span = 36, n = Math.ceil(line.length / span);
    zones = Array.from({ length: n }, (_, i) => one ?? kinds[i % kinds.length]);
    const arch = Array.from({ length: 17 }, (_, i) => { const a = Math.PI - (i / 16) * Math.PI; return [Math.cos(a) * HALF * -1, i === 0 || i === 16 ? 0 : 1.6 + Math.sin(a) * (HIGH - 1.6)]; }).map(([a, b], i) => (i === 0 || i === 16 ? [a, -0.1] : [a, b]));
    const tone = (at) => (k) => { const u = (k * line.length) / span, i = Math.min(n - 1, Math.floor(u)), c = new THREE.Color(WALLS[zones[i]][at]); return c.multiplyScalar(0.85 + 0.15 * Math.sin(k * line.length * 1.1)); };
    const stone = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', map: pierre('#e6e0ea', '#a79fb4').real.map, rough: 0.95, side: THREE.DoubleSide });
    put(tunnel, etire(line, arch, { color: tone(0) }), stone);
    put(tunnel, etire(line, [[HALF, 0], [-HALF, 0]], { color: tone(1) }), stone);
    const fixed = group(tunnel), q = {};
    for (const s of [-0.62, 0.62]) put(fixed, etire(line, [[s - 0.05, 0.12], [s + 0.05, 0.12]].reverse()), paint('#aab0bd', { metal: 0.8, rough: 0.3, side: THREE.DoubleSide }));
    for (let m = 1; m < line.length; m += 1.5) { line.at(m, q); put(fixed, box(1.9, 0.08, 0.28), wood, [q.x, q.y + 0.04, q.z], [0, q.heading, 0]); }
    for (let m = 8, i = 0; m < line.length - 8; m += 6.2, i++) { const s = i % 2 ? 1 : -1, kind = zones[Math.min(n - 1, Math.floor(m / span))], a = side(m, s * 2.95); PROPS[kind](group(fixed, a.x, a.y, a.z, a.h), -s, r); const b = side(m + 3, -s * 4, 2.6); put(fixed, ball(0.16, 10, 8), glow(WALLS[kind][2], 1.6, 3), [b.x, b.y, b.z]); }
    // Les arches qui séparent les salles.
    for (let i = 1; i < n; i++) { line.at(i * span, q); const g = group(fixed, q.x, q.y, q.z, q.heading), c = paint(WALLS[zones[i]][2], { rough: 0.8 }); put(g, new THREE.TorusGeometry(3.9, 0.4, 8, 26, Math.PI), c, [0, 1.4, 0]); for (const s of [-1, 1]) put(g, box(0.8, 1.6, 0.8), c, [s * 3.9, 0.7, 0]); for (const s of [-1, 1]) skull(g, s * 3.1, 3.6, -0.5, 1.4, Math.PI); }
    // La sortie : la lumière du jour.
    const e = side(line.length - 1, 0, 2.6);
    const light = new THREE.Mesh(new THREE.CircleGeometry(5.6, 30), new THREE.MeshBasicMaterial({ color: '#fff6d8', side: THREE.DoubleSide }));
    light.position.set(e.x, e.y, e.z); light.rotation.y = e.h; tunnel.add(light);
    bakeByArea(fixed, 50);
    applyStyle(tunnel);
  }

  ctx.props = PROPS;
  // ---------- Les apparitions ----------
  const sheetGeo = (() => { const pts = [[0, 1.5], [0.24, 1.44], [0.42, 1.22], [0.48, 0.9], [0.52, 0.5], [0.62, 0.1]].map(([a, b]) => new THREE.Vector2(a, b)).reverse(), g = new THREE.LatheGeometry(pts, 30), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = clamp((0.6 - p.getY(i)) / 0.5, 0, 1), a = Math.atan2(p.getX(i), p.getZ(i)); const w = 1 + Math.sin(a * 6) * 0.13 * k; p.setXYZ(i, p.getX(i) * w, p.getY(i) + Math.cos(a * 6) * 0.08 * k, p.getZ(i) * w); } g.computeVertexNormals(); return g; })();
  const ghost = (color, kind) => {
    const g = new THREE.Group(), skin = new THREE.Mesh(sheetGeo, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, transparent: true, opacity: 0.86, roughness: 0.6, side: THREE.DoubleSide }));
    g.add(skin);
    for (const s of [-1, 1]) { put(g, ball(0.1, 12, 10), dark, [s * 0.17, 1.14, 0.38], null, [0.8, 1.35, 0.5]); put(g, ball(0.05, 8, 6), paint('#ff9ab8'), [s * 0.28, 0.98, 0.37], null, [1.4, 0.8, 0.4]); const a = put(g, ball(0.16, 12, 9), paint(color), [s * 0.58, 0.85, 0.16], [0, 0, s * 0.7], [0.75, 1.7, 0.75]); a.userData.arm = s; }
    put(g, ball(0.09, 12, 9), dark, [0, 0.9, 0.42], null, [1, 1.3, 0.5]);
    if (kind === 1) { put(g, cyl(0.28, 0.28, 0.34, 14), paint('#3a2a5a'), [0, 1.66, 0]); put(g, cyl(0.46, 0.46, 0.05, 18), paint('#3a2a5a'), [0, 1.48, 0]); } else if (kind === 2) { put(g, cyl(0.24, 0.22, 0.2, 10, 1, true), gold, [0, 1.56, 0]); for (let i = 0; i < 5; i++) put(g, cone(0.06, 0.18, 5), gold, [Math.sin(i * 1.257) * 0.22, 1.72, Math.cos(i * 1.257) * 0.22]); } else if (kind === 3) { put(g, cone(0.42, 0.9, 12), paint('#5a3f8a'), [0, 1.9, -0.03], [-0.12, 0, 0.1]); put(g, cyl(0.58, 0.58, 0.05, 18), paint('#5a3f8a'), [0, 1.44, 0]); }
    return g;
  };
  const wagon = (kind, color) => {
    const g = new THREE.Group(), c = paint(color, { rough: 0.45 }), steel = paint('#8a909e', { metal: 0.8, rough: 0.3 });
    for (const x of [-0.62, 0.62]) for (const z of [-0.6, 0.6]) put(g, cyl(0.24, 0.24, 0.12, 14), steel, [x, 0.24, z], [0, 0, Math.PI / 2]);
    put(g, box(1.3, 0.16, 1.9, 0.05), dark, [0, 0.42, 0]);
    if (kind === 'citrouille') { for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; put(g, ball(0.48, 12, 10), c, [Math.sin(a) * 0.55, 0.75, Math.cos(a) * 0.62], null, [0.75, 0.85, 0.75]); } put(g, cyl(0.07, 0.1, 0.4, 8), paint('#4f8a3a'), [0, 1.05, 1]); for (const s of [-1, 1]) put(g, cone(0.13, 0.2, 3), glow('#ffe04a', 1, 2.5), [s * 0.28, 0.9, 1.1], [1.3, 0, 0]); } else if (kind === 'cercueil') { const sh = new THREE.Shape(); [[-0.45, -1.1], [0.45, -1.1], [0.75, 0.3], [0.45, 1.1], [-0.45, 1.1], [-0.75, 0.3]].forEach(([a, b], i) => sh[i ? 'lineTo' : 'moveTo'](a, b)); const hole = new THREE.Path(); [[-0.33, -0.96], [-0.6, 0.28], [-0.35, 0.96], [0.35, 0.96], [0.6, 0.28], [0.33, -0.96]].forEach(([a, b], i) => hole[i ? 'lineTo' : 'moveTo'](a, b)); sh.holes.push(hole); put(g, new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false }).rotateX(Math.PI / 2), c, [0, 1.15, 0]); put(g, box(0.1, 0.4, 0.05), gold, [0, 0.85, 1.13]); put(g, box(0.28, 0.1, 0.05), gold, [0, 0.92, 1.13]); } else if (kind === 'carrosse') { put(g, box(1.3, 0.7, 1.9, 0.25), c, [0, 0.72, 0]); put(g, box(1.1, 0.4, 1.5, 0.1), paint('#ffe9c9'), [0, 0.95, 0]); for (const s of [-1, 1]) for (const z of [-0.9, 0.9]) put(g, cyl(0.04, 0.04, 1.5, 7), gold, [s * 0.58, 1.75, z]); put(g, box(1.5, 0.12, 2.1, 0.05), c, [0, 2.5, 0]); put(g, ball(0.16), gold, [0, 2.66, 0]); } else if (kind === 'chaudron') { put(g, new THREE.SphereGeometry(0.95, 22, 14, 0, 6.3, 1.25, 1.9), paint('#2b2733', { rough: 0.4, metal: 0.3, side: THREE.DoubleSide }), [0, 1.1, 0]); put(g, new THREE.TorusGeometry(0.92, 0.09, 8, 28).rotateX(Math.PI / 2), c, [0, 1.38, 0]); } else if (kind === 'crane') { put(g, new THREE.SphereGeometry(0.95, 24, 14, 0, 6.3, 1.3, 1.85), paint('#f1ead8', { side: THREE.DoubleSide }), [0, 1, 0], null, [0.9, 1, 1.1]); for (const s of [-1, 1]) put(g, ball(0.22, 14, 10), glow(color, 0.9, 2.4), [s * 0.34, 0.85, 0.86]); for (let i = -2; i <= 2; i++) put(g, box(0.15, 0.22, 0.1, 0.03), bone, [i * 0.18, 0.42, 1.02]); } else { put(g, box(1.1, 0.7, 1.8, 0.3), paint('#3a2f55'), [0, 0.75, 0]); put(g, ball(0.5, 18, 12), paint('#3a2f55'), [0, 0.95, 1.05]); for (const s of [-1, 1]) { put(g, cone(0.17, 0.45, 5), paint('#3a2f55'), [s * 0.28, 1.5, 1.05], [0, 0, -s * 0.25]); put(g, ball(0.12, 12, 9), glow('#ffe04a', 1, 2.5), [s * 0.19, 1.02, 1.5]); const w = new THREE.Shape(); w.moveTo(0, 0.5); w.lineTo(s * 1.5, 0.9); w.quadraticCurveTo(s * 1.2, 0.3, s * 1.3, -0.3); w.quadraticCurveTo(s * 0.9, 0.05, s * 0.7, -0.5); w.quadraticCurveTo(s * 0.4, -0.1, 0, -0.5); put(g, new THREE.ShapeGeometry(w), paint(color, { side: THREE.DoubleSide }), [s * 0.5, 1, -0.1], [-0.5, 0, 0]); } }
    // La lanterne, à la proue.
    put(g, cyl(0.04, 0.04, 0.9, 7), steel, [0.5, 1.3, 0.95]); put(g, ball(0.16, 12, 9), glow('#ffdf7a', 1.4, 3), [0.5, 1.8, 0.95]);
    return g;
  };
  let wait = null, kept = '';
  const quay = () => { const k = `${set.chosen.wagon},${set.chosen.couleur}`; if (k === kept) return; kept = k; wipe(wait); wait = wagon(set.opt('wagon'), set.opt('couleur')); wait.position.set(28, 0.1, AT[1]); wait.rotation.y = Math.PI / 2; ctx.live.add(wait); applyStyle(wait); };

  const PLACES = { left: [2.5, 0.5], right: [-2.5, 0.5], up: [0, 3.3], down: [0, 0.35] }, TONES = ['#eaf4ff', '#c9f0ff', '#e6d4ff', '#d4ffe4', '#ffdce8'];
  const DEFS = { balade: ['La balade hantée', 'Laissez-vous porter : votre lanterne fait fuir les fantômes'], chasse: ['La chasse aux fantômes', 'Un fantôme surgit ? Éclairez-le avec la flèche du bon côté'], nerfs: ['Les nerfs d’acier', 'Trois fantômes manqués, et le train s’arrête'], oeil: ['L’œil du veilleur', 'Comptez les fantômes dorés, et eux seuls'] };
  const defi = (mode) => ({
    id: `train-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: mode === 'oeil' ? 'Un de plus' : 'Éclairer', freeze: true, rule: DEFS[mode][1],
    buttons: [{ key: 'a', label: mode === 'oeil' ? 'Un de plus' : 'Éclairer devant' }, { key: 'x', label: mode === 'oeil' ? 'Un de moins' : 'Klaxonner' }, { key: 'y', label: 'Lever les bras' }],
    arrows: { left: 'Éclairer à gauche', right: 'Éclairer à droite', up: 'Éclairer en haut', down: 'Éclairer devant' },
    result: (run) => (mode === 'oeil' ? `Compté : ${run.s?.count ?? 0} · En vérité : ${run.s?.truth ?? 0}` : `Fantômes éclairés : ${run.score}`),
    start(run) {
      ready(!run.match || run.p.n === run.match.players[0].n);
      live++;
      root.visible = true;
      run.p.guest.cut = true;
      ctx.rideau();
      const thing = new THREE.Group(), kind = set.opt('wagon');
      thing.add(wagon(kind, set.opt('couleur')));
      const ride = mount(ctx, run, thing, { pose: 'car', seat: [0, { citrouille: 0.75, cercueil: 0.5, carrosse: 0.75, chaudron: 0.7, crane: 0.55, chauve: 0.8 }[kind], -0.2] }), eye = oeil(run.p, 66, 9), things = group(root), list = [], gap = (mode === 'nerfs' ? 9.5 : 11.5) / set.opt('peur');
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6, 22, 1, true).translate(0, -3, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff0b0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      things.add(beam);
      let truth = 0;
      for (let m = 20; m < line.length - 14; m += gap * run.rand(0.75, 1.3)) { const way = run.pick(['left', 'right', 'up', 'down']), star = mode === 'oeil' && run.random() < 0.42; if (star) truth++; const g = ghost(star ? '#ffd23f' : run.pick(TONES), Math.floor(run.random() * 4)); g.visible = false; things.add(g); list.push({ m, way, star, g, at: run.random() * 6, from: run.pick(['mur', 'sol', 'plafond']) }); }
      applyStyle(things);
      run.s = { ride, eye, things, list, beam, truth, count: 0, m: 3 + (run.match && run.p.n === 2 ? 0 : run.match ? 4 : 0), v: 2, t: 0, flash: 0, way: 'down', shake: 0 };
      if (mode === 'nerfs') run.lives = 3;
      sound.trainWhistle?.();
      tick(run, 0, mode);
    },
    dir(run, way) { if (mode === 'oeil') return; lamp(run, way); },
    action(run) { if (mode === 'oeil') { run.s.count++; sound.note(6, 0.14); } else lamp(run, 'down'); },
    button(run, key) { if (key === 'y') { run.s.ride.rider.move?.('debout'); sound.note(9, 0.12); } else if (mode === 'oeil') { run.s.count = Math.max(0, run.s.count - 1); sound.click(0); } else sound.horn?.('auto', 0.6); },
    update(run, dt) { tick(run, dt, mode); },
    stop(run) { live--; if (!live) root.visible = false; const s = run.s; if (!s) return; s.ride.release(); s.eye.rendre(); wipe(s.things); repose(run.p, AT[0] - 1.5, AT[1] + 2, -Math.PI / 2); },
  });
  const at = new THREE.Vector3(), up = new THREE.Vector3();
  function lamp(run, way) {
    const s = run.s;
    s.way = way; s.flash = 0.34;
    const g = s.list.find((o) => !o.hit && !o.past && o.m - s.m < 10.5 && o.m - s.m > 0.5 && o.g.visible && o.way === way);
    if (!g) return void sound.click(0);
    g.hit = 0.001; run.score++;
    sound.note(5 + (run.score % 9), 0.2);
    at.copy(g.g.position).add(root.position); at.y += 1;
    for (let i = 0; i < 16; i++) ctx.sparks.emit(at, up.set((Math.random() - 0.5) * 6, Math.random() * 4, (Math.random() - 0.5) * 6), ['#fff0b0', '#c9f0ff', '#ffffff'][i % 3], 0.9, 1.5);
  }
  function tick(run, dt, mode) {
    const s = run.s, q = (s.q ??= {});
    s.t += dt;
    line.at(s.m, q);
    const goal = (s.t < 1 ? 2 : 7.4 - q.slope * 7) * set.opt('allure');
    s.v += (goal - s.v) * Math.min(1, dt * 1.3);
    s.m += s.v * dt;
    line.at(s.m, q);
    const ox = root.position.x, oz = root.position.z;
    s.ride.place(ox + q.x, q.y + 0.1, oz + q.z, q.heading, run.time);
    s.ride.thing.rotation.set(-q.slope, q.heading, Math.sin(run.time * 7) * 0.014 + Math.sin(run.time * 40) * s.shake * 0.05, 'YXZ');
    s.shake = Math.max(0, s.shake - dt * 2);
    const back = (s.back ??= {}), ahead = (s.fore ??= {});
    line.at(Math.max(0, s.m - 4.3), back); line.at(s.m + 7, ahead);
    s.eye.view.pos.set(ox + back.x, back.y + 2.95, oz + back.z); s.eye.view.target.set(ox + ahead.x, ahead.y + 1.5, oz + ahead.z);
    if (s.m < 5) { s.eye.view.pos.set(ox + q.x - Math.sin(q.heading) * 4, q.y + 2.8, oz + q.z - Math.cos(q.heading) * 4); }
    for (const b of movers) b.position.y += Math.sin(run.time * 2 + b.userData.fly) * 0.003;
    for (const o of s.list) {
      const d = o.m - s.m;
      if (o.past) continue;
      if (d < -3) { o.past = true; o.g.visible = false; continue; }
      if (!o.hit && !o.missed && d < 0.4) { o.missed = true; if (mode === 'nerfs') { run.lives--; run.flash(); s.shake = 1; sound.tone(140, 0.3, { type: 'triangle', gain: 0.12, to: 80 }); if (run.lives <= 0) return run.end(false, 'Ils vous ont eu !'); } }
      const shown = d < 17;
      o.g.visible = shown;
      if (!shown) continue;
      const [a, y] = PLACES[o.way], k = THREE.MathUtils.smoothstep(17 - d, 0, 4.5), b = side(o.m, lerp(a + (o.from === 'mur' ? Math.sign(a || (o.at > 3 ? 1 : -1)) * 4 : 0), a, k), lerp(o.from === 'sol' ? y - 3.5 : o.from === 'plafond' ? y + 4 : y, y, k));
      o.g.position.set(b.x, b.y + Math.sin(run.time * 3 + o.at) * 0.15, b.z);
      o.g.rotation.set(0, b.h + Math.PI + Math.sin(run.time * 2 + o.at) * 0.2, 0);
      o.g.scale.setScalar(1.35);
      if (o.hit) { o.hit += dt * 2.4; o.g.rotation.y += o.hit * 9; o.g.scale.setScalar(Math.max(0.01, 1.35 * (1 - o.hit))); o.g.position.y += o.hit * 2; if (o.hit >= 1) { o.past = true; o.g.visible = false; } }
      if (!o.said && d < 13) { o.said = true; sound.tone(300 + o.at * 30, 0.5, { type: 'sine', gain: 0.05, to: 480 }); }
    }
    s.flash = Math.max(0, s.flash - dt);
    const [a, y] = PLACES[s.way], b = side(s.m + 6.5, a, y + 1), f = side(s.m + 0.9, -0.5, 1.9);
    s.beam.position.set(f.x, f.y, f.z); s.beam.lookAt(ox + b.x, b.y, oz + b.z); s.beam.material.opacity = s.flash * 1.3;
    const left = `${Math.max(0, Math.round(line.length - s.m))} m`;
    run.status(mode === 'oeil' ? `Dorés comptés : ${s.count}` : `Éclairés : ${run.score}${mode === 'nerfs' ? '' : ` sur ${s.list.length}`}`, left);
    if (s.m >= line.length - 4) {
      if (mode === 'oeil') { const off = Math.abs(s.count - s.truth); run.score = off ? Math.max(0, 5 - off) : 10; return run.end(off === 0, off === 0 ? 'Le compte est bon !' : `Il y en avait ${s.truth}`); }
      const share = run.score / Math.max(1, s.list.length);
      run.end(mode !== 'chasse' || share >= 0.6, mode === 'chasse' ? (share >= 0.6 ? 'Chasseur de fantômes !' : 'Ils étaient trop rapides') : 'Retour à la lumière !');
    }
  }
  // Il fait sombre sous terre, mais jamais noir.
  ctx.dark.push((guest) => (live && guest?.walk?.course === ctx.area && [...(ctx.park.croix?.defis.runs.values() ?? [])].some((r) => r.p.guest === guest && !r.over && r.def.id.startsWith('train-')) ? 0.5 : 0));
  Object.assign(set, attraction(ctx, {
    id: 'train', name: 'Le train fantôme', at: [AT[0], AT[1], 3.8], label: 'Monter dans le train fantôme', verb: 'Embarquer',
    settings: [['decor', 'Décor', DECORS], ['wagon', 'Votre wagon', WAGONS], ['couleur', 'Couleur du wagon', [['Orange', '#ff8a2a'], ...COULEURS]], ['allure', 'Allure', ALLURES, 2], ['longueur', 'Longueur', LONGUEURS, 2], ['peur', 'Apparitions', PEURS, 2]],
    defis: ['balade', 'chasse', 'nerfs', 'oeil'].map(defi), onSet: () => void quay(),
    gestes: () => ({ up: ctx.cour.up, down: ctx.cour.down }),
    apercu: survol(ctx, {
      refresh() { quay(); ready(); root.visible = true; },
      around: (key) => { if (['wagon', 'couleur'].includes(key)) return { x: C.x + 28, y: 1.3, z: C.z + AT[1], far: 5.4, high: 2.2, from: -1.1, span: 0.8 }; const t = (performance.now() / 1000) % 14, a = side(10 + (t / 14) * (line.length - 30), 0, 1.6), b = side(4 + (t / 14) * (line.length - 30), 0, 3); const dx = b.x - a.x, dz = b.z - a.z; return { x: root.position.x + a.x, y: a.y, z: root.position.z + a.z, far: Math.hypot(dx, dz), high: b.y - a.y, from: Math.atan2(dx, dz), span: 0.0001 }; },
      close() { if (!live) root.visible = false; },
    }),
  }));
  quay();
}
