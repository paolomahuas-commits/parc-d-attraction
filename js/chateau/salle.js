// La grande salle du donjon : le banquet du roi (proposition 2) et le bal masqué (8).
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board, bake } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { poses } from '../fete/outils.js';
import { mount, cue } from '../hiver/commun.js';
import { outfit, wearAll } from '../hiver/tenue.js';
import { MASQUES, TEINTES, makeMasque } from '../deguisements.js';
import { C, KEEP, addRooms, attraction, survol, clamp, wipe, repose, oeil, pierre, pave, bloc } from './lieu.js';
import { PLATS, GARNITURES, DESSERTS, BOISSONS, VAISSELLES, mets, assiette, gobelet } from './plats.js';
import { miroir } from './costumes.js';

const H = { x: 0, z: -640 }, W = 17, D = 12.5, TABLE = [0, -4.6], BAL = [0, 3.2], PISTE = [-7, 5.4], DOOR = [-7.3, -10.9]; // PISTE : d'où l'on entre en danse
const HUMEURS = [['Gourmands', 2], ['Curieux', 1], ['Difficiles', 0], ['Capricieux', -1], ['Affamés', 3]], ORDRES = [['3 commandes', 3], ['5 commandes', 5], ['7 commandes', 7], ['10 commandes', 10], ['15 commandes', 15]], PRESSE = [['Très calme', 1.6], ['Calme', 1.25], ['Normal', 1], ['Pressé', 0.78], ['En cuisine !', 0.58]];
const DANSES = [['La valse des nuages', { bpm: 96, mesure: 3, notes: [0, 4, 7, 12, 7, 4], son: 'triangle', base: 262 }], ['Le menuet des souris', { bpm: 112, mesure: 3, notes: [7, 5, 4, 2, 4, 0], son: 'sine', base: 392 }], ['Le tango du dragon', { bpm: 104, mesure: 4, notes: [0, 3, 7, 8, 7, 3, 2, 0], son: 'sawtooth', base: 220 }], ['La polka des bouffons', { bpm: 138, mesure: 4, notes: [0, 4, 7, 4, 9, 7, 4, 2], son: 'square', base: 330 }], ['Le rock du donjon', { bpm: 126, mesure: 4, notes: [0, 0, 7, 0, 10, 7, 5, 3], son: 'sawtooth', base: 165 }], ['La samba des épices', { bpm: 118, mesure: 4, notes: [0, 7, 4, 9, 7, 12, 9, 4], son: 'triangle', base: 294 }]];
const CAVALIERS = [['Surprise', null], ['La princesse', ['#ff9ac8', '#ff7ab8', '#ffd23f', 'couronne']], ['Le chevalier', ['#b9c0cc', '#7d8596', '#b9c0cc', 'plumet']], ['Le magicien', ['#7c4fd0', '#4a2f8a', '#7c4fd0', 'chapeau']], ['Le bouffon', ['#e2475f', '#ffb52e', '#2fbf6a', 'grelots']], ['La reine des neiges', ['#dff2ff', '#a8d8ff', '#ffffff', 'couronne']], ['L’épouvantail', ['#c98a3a', '#7a5a2a', '#e3c264', 'chapeau']]];
const LUMIERES = [['Chandelles', ['#ffcf7a', '#ffcf7a']], ['Clair de lune', ['#8ab4ff', '#dfe9ff']], ['Arc-en-ciel', ['#ff5d8f', '#4fb4ff', '#ffe45e', '#4fd08a']], ['Rose et or', ['#ff9ac8', '#ffd23f']], ['Forêt magique', ['#5fd86a', '#b0ffd0']], ['Feu de dragon', ['#ff6a1f', '#ff3a2a', '#ffc531']]];
const NIVEAU = [['Premiers pas', 0.5], ['Danseur', 0.7], ['Bon danseur', 1], ['Étoile', 1.25], ['Virtuose', 1.6]], LONG = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 minute 30', 90], ['2 minutes', 120]];
const WAYS = ['left', 'up', 'down', 'right'], TONES = { left: '#ff5d8f', up: '#4fb4ff', down: '#4fd08a', right: '#ffc531' }, STEP = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }, FLECHES = { left: '←', right: '→', up: '↑', down: '↓' };

export function grandeSalle(ctx) {
  const hall = group(ctx.root, C.x + H.x, 0, C.z + H.z), fixed = group(hall), life = group(hall), b = {}, d = {};
  const gold = paint('#ffc531', { rough: 0.28, metal: 0.65 }), wood = paint('#7a4a2a', { rough: 0.8 }), cloth = paint('#fff7ef', { rough: 1 }), red = paint('#a8354a', { rough: 0.9 }), dark = paint('#2b2440'), stone = pierre('#d9cbb4', '#9f8f7c'), pale = pierre('#efe4d0', '#c0b09a');
  hall.visible = false;
  // ---------- La salle ----------
  const flames = [], orbs = [];
  {
    const floor = put(fixed, new THREE.PlaneGeometry(W * 2, D * 2).rotateX(-Math.PI / 2), pave('#b98d5e', '#7a5636')), uv = floor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 3.6); floor.receiveShadow = true;
    put(fixed, cyl(5.6, 5.6, 0.04, 56), paint('#f6ead2', { rough: 0.25 }), [BAL[0], 0.03, BAL[1]]); for (const [r, c] of [[5.3, '#a8354a'], [3.6, '#2f4f9c'], [1.5, '#ffc531']]) put(fixed, ring(r, 0.09, 60), paint(c, { rough: 0.4 }), [BAL[0], 0.06, BAL[1]], null, [1, 0.25, 1]); for (let i = 0; i < 16; i++) put(fixed, box(0.3, 0.02, 1.7, 0.01), paint(i % 2 ? '#a8354a' : '#2f4f9c', { rough: 0.4 }), [BAL[0] + Math.sin(i * 0.3927) * 4.45, 0.055, BAL[1] + Math.cos(i * 0.3927) * 4.45], [0, i * 0.3927, 0]);
    // Les murs ne se voient que de l'intérieur : la caméra peut passer derrière sans être gênée.
    const mur = (w, x, z, ry) => { const g = new THREE.PlaneGeometry(w, 11), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 4, uv.getY(i) * 2.75); put(fixed, g, stone, [x, 5.5, z], [0, ry, 0]); };
    put(hall, new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2), paint('#3a2a20', { rough: 1 }), [0, -0.3, 0]);
    for (const s of [-1, 1]) { mur(D * 2, s * W, 0, -s * Math.PI / 2); mur(W * 2, 0, s * D, s > 0 ? Math.PI : 0); put(fixed, box(0.5, 1.1, D * 2, 0.05), wood, [s * (W - 0.1), 0.55, 0]); put(fixed, box(W * 2, 1.1, 0.5, 0.05), wood, [0, 0.55, s * (D - 0.1)]); }
    for (let i = -2; i <= 2; i++) { put(fixed, box(W * 2, 0.55, 0.5, 0.06), wood, [0, 9.3, i * 5]); for (const s of [-1, 1]) put(fixed, box(4, 0.4, 0.4, 0.06), wood, [s * (W - 1.5), 8.2, i * 5], [0, 0, s * 0.75]); } put(fixed, new THREE.PlaneGeometry(W * 2, D * 2).rotateX(Math.PI / 2), paint('#7a5236', { rough: 1 }), [0, 10.6, 0]);
    for (const s of [-1, 1]) for (const z of [-7.5, 0, 7.5]) { put(fixed, cyl(0.55, 0.65, 9, 18), pale, [s * (W - 0.7), 4.5, z]); put(fixed, cyl(0.9, 0.55, 0.7, 18), pale, [s * (W - 0.7), 8.7, z]); put(fixed, cyl(0.8, 0.95, 0.5, 18), pale, [s * (W - 0.7), 0.25, z]); }
    for (const s of [-1, 1]) for (const z of [-3.75, 3.75]) { put(fixed, box(0.3, 5, 2.4, 0.1), pale, [s * (W - 0.05), 4.9, z]); for (let y = 0; y < 5; y++) for (let k = 0; k < 2; k++) put(fixed, box(0.34, 0.86, 0.96, 0.02), glow(['#5f8fff', '#ff7ab8', '#ffd25a', '#5fd8a0', '#b88aff'][(y * 2 + k + (s > 0 ? 1 : 0)) % 5], 0.45, 1), [s * (W - 0.1), 2.95 + y * 0.95, z + (k - 0.5) * 1.04]); }
    // L'estrade, les trônes et les bannières ; la cheminée au fond de la salle.
    put(fixed, bloc(18, 0.35, 4.6), pale, [0, 0.17, -D + 2.5]); put(fixed, box(18, 0.03, 4.6, 0.01), red, [0, 0.36, -D + 2.5]);
    for (const x of [-1.3, 1.3]) { put(fixed, box(1.3, 2.7, 0.25, 0.06), gold, [x, 1.7, -D + 1.1]); put(fixed, box(1, 2.1, 0.3, 0.05), red, [x, 1.7, -D + 1.13]); put(fixed, cone(0.32, 0.6, 5), gold, [x, 3.35, -D + 1.1]); }
    for (const x of [-5.6, 5.6]) { const g = put(hall, new THREE.PlaneGeometry(1.9, 4.4), ctx.blasons?.[x > 0 ? 1 : 0] ?? red, [x, 5.6, -D + 0.35]); g.castShadow = false; }
    put(fixed, bloc(5, 3.4, 1.4), pale, [0, 1.7, D - 0.7]); put(fixed, box(3.2, 2.2, 1.5, 0.1), dark, [0, 1.1, D - 0.75]); put(fixed, box(5.6, 0.35, 1.8, 0.08), wood, [0, 3.5, D - 0.8]); for (const x of [-0.6, 0, 0.6]) put(fixed, cyl(0.18, 0.18, 2, 9).rotateZ(Math.PI / 2), wood, [0, 0.25, D - 1.4 + x * 0.4]); for (let i = 0; i < 5; i++) flames.push(put(hall, cone(0.3, 1.1, 9), glow(i % 2 ? '#ffc531' : '#ff7a2a', 1.3, 3), [-0.9 + i * 0.45, 0.9, D - 1.35]));
    // Les tables en fer à cheval, leurs nappes et leurs bougies.
    for (const [x, z, w, l] of [[0, -D + 3.3, 10.5, 1.3], [-11.4, 0, 1.4, 11], [11.4, 0, 1.4, 11]]) { const y = z < -5 ? 0.36 : 0; put(fixed, box(w, 0.12, l, 0.04), wood, [x, 1.02 + y, z]); put(fixed, box(w + 0.1, 0.62, l + 0.1, 0.05), cloth, [x, 0.79 + y, z]); put(fixed, box(w > l ? w : w + 0.14, 0.05, w > l ? l + 0.14 : l, 0.02), red, [x, 1.1 + y, z], null, [w > l ? 1 : 0.4, 1, w > l ? 0.4 : 1]); for (let i = 0; i < 4; i++) { const k = (i + 0.5) / 4 - 0.5, px = x + (w > l ? k * w : 0), pz = z + (w > l ? 0 : k * l); put(fixed, cyl(0.1, 0.14, 0.08, 12), gold, [px, 1.15 + y, pz]); put(fixed, cyl(0.035, 0.035, 0.3, 8), cloth, [px, 1.33 + y, pz]); flames.push(put(hall, cone(0.035, 0.12, 7), glow('#ffcf6a', 1.4, 3), [px, 1.55 + y, pz])); } ctx.solid(H.x + x, H.z + z, { hw: w / 2 + 0.3, hd: l / 2 + 0.3 }); }
    // Les lustres, dont la couleur suit l'ambiance choisie.
    for (const [x, z] of [[-6.5, 2.5], [6.5, 2.5], [0, -2.5], [0, 8]]) { put(fixed, cyl(0.03, 0.03, 2.4, 6), dark, [x, 8, z]); put(fixed, ring(1.15, 0.07, 28), gold, [x, 6.8, z]); put(fixed, ball(0.2), gold, [x, 6.75, z]); for (let i = 0; i < 8; i++) { const a = i * 0.785; put(fixed, cyl(0.025, 0.025, 1.1, 5).rotateX(Math.PI / 2), gold, [x + Math.sin(a) * 0.57, 6.8, z + Math.cos(a) * 0.57], [0, a, 0]); const o = group(hall, x + Math.sin(a) * 1.15, 7, z + Math.cos(a) * 1.15); orbs.push({ o, i }); } }
    for (const [x, z] of [[-14.5, 10.4], [14.5, 10.4], [-14.5, -10.6], [14.5, -10.6]]) { put(fixed, cyl(0.45, 0.35, 0.7, 14), gold, [x, 0.35, z]); for (let i = 0; i < 12; i++) put(fixed, ball(0.22, 9, 7), paint(i % 3 ? '#4f9a4a' : ['#ff7ab8', '#ffffff', '#ffd23f', '#e2475f'][i % 4]), [x + Math.sin(i * 2.4) * 0.35, 0.9 + (i % 4) * 0.2, z + Math.cos(i * 2.4) * 0.35]); ctx.solid(H.x + x, H.z + z, { r: 0.6 }); }
    bake(fixed, { cast: false });
  }
  const eclaire = () => { const tones = d.opt?.('lumiere') ?? LUMIERES[0][1]; for (const { o, i } of orbs) { wipe(o.children[0]); const m = put(o, ball(0.11, 10, 8), glow(tones[i % tones.length], 1.4, 3), [0, 0, 0]); m.castShadow = false; } applyStyle(hall); };
  // ---------- Les convives ----------
  const coiffe = (v, kind) => { const g = group(v.body, 0, 1.86, 0); if (kind === 'couronne') { put(g, cyl(0.15, 0.14, 0.07, 16), gold, [0, 0, 0]); for (let i = 0; i < 6; i++) put(g, cone(0.035, 0.12, 5), gold, [Math.sin(i * 1.047) * 0.14, 0.09, Math.cos(i * 1.047) * 0.14]); } else if (kind === 'plumet') put(g, cone(0.07, 0.42, 6), red, [0, 0.18, -0.04]); else if (kind === 'chapeau') { put(g, cyl(0.28, 0.28, 0.02, 20), paint('#4a2f8a'), [0, -0.04, 0]); put(g, cone(0.15, 0.42, 14), paint('#4a2f8a'), [0, 0.17, 0]); } else for (const s of [-1, 1]) { put(g, cone(0.1, 0.42, 7), paint(s > 0 ? '#ffd23f' : '#2fbf6a'), [s * 0.17, 0, 0], [0, 0, -s * 0.9]); put(g, ball(0.06), gold, [s * 0.36, -0.12, 0]); } };
  const convives = [];
  const convive = (x, y, z, ry, wear, hat) => { const v = new Visitor(life, { scale: 1.08, wear }); v.group.position.set(x, y, z); v.group.rotation.y = ry; v.legs.forEach((l) => (l.visible = false)); if (hat) coiffe(v, hat); convives.push({ v, x, y, z, ry, joy: 0, gout: null }); return v; };
  convive(-1.3, 0.28, -D + 1.75, 0, { top: '#c8334a', pants: '#7a1f38', cap: '#ffc531' }, 'couronne'); convive(1.3, 0.28, -D + 1.75, 0, { top: '#7c4fd0', pants: '#4a2f8a', cap: '#ffc531' }, 'couronne');
  for (const x of [-3.9, 3.9]) convive(x, 0.28, -D + 1.9, 0); for (const s of [-1, 1]) for (const z of [-4, -1.4, 1.2, 3.8]) convive(s * 12.7, -0.1, z, -s * Math.PI / 2);
  for (const q of convives) { const t = gobelet(BOISSONS[Math.floor(ctx.rand() * 6)][1], 'or'), side = Math.abs(q.x) > 8; t.position.set(side ? q.x - Math.sign(q.x) * 1 : q.x + 0.35, side ? 1.13 : 1.49, side ? q.z + 0.35 : -D + 2.9); t.scale.setScalar(1.3); life.add(t); const a = mets(PLATS[Math.floor(ctx.rand() * 6)][1]); a.position.copy(t.position).add(new THREE.Vector3(side ? 0.1 : -0.4, 0, side ? -0.45 : 0.1)); life.add(a); }
  const gouts = () => { for (const q of convives) q.gout = [PLATS, GARNITURES, DESSERTS, BOISSONS].map((l) => l[Math.floor(Math.random() * l.length)][1]); };
  gouts();
  // ---------- Entrer et sortir ----------
  const move = (guest, x, z, f) => { ctx.rideau(); const w = guest.walk; w.pos.set(C.x + x, 0, C.z + z); w.vel.set(0, 0, 0); w.facing = f; w.camYaw = f + Math.PI; guest.cut = true; };
  const own = (x, z) => { const m = ctx.spots.at(-1).mark; hall.add(m); m.position.set(x, 0.16, z); };
  put(ctx.still, box(1.5, 2.7, 0.3, 0.05), wood, [DOOR[0], 1.35, KEEP.z + KEEP.d / 2 + 0.85]); put(ctx.still, new THREE.TorusGeometry(0.85, 0.16, 8, 20, Math.PI), pierre('#e2d7c4', '#b8a995'), [DOOR[0], 2.65, KEEP.z + KEEP.d / 2 + 0.9]); put(ctx.still, ball(0.09), gold, [DOOR[0] + 0.5, 1.3, KEEP.z + KEEP.d / 2 + 1.05]);
  { const sign = board('La grande salle', '#a8354a', 3.1, 0.66); sign.position.set(DOOR[0], 4, KEEP.z + KEEP.d / 2 + 1.1); ctx.live.add(sign); }
  ctx.spot(DOOR[0], DOOR[1], 'Entrer dans la grande salle', 'Entrer', (guest) => { move(guest, H.x - 9, H.z + 7.4, Math.PI - 0.5); sound.cheer?.(); ctx.say('Bienvenue dans la grande salle : le banquet à gauche du roi, le bal au milieu.'); }, 1.3);
  ctx.spot(H.x - 9, H.z + 10.6, 'Retourner dans la cour', 'Sortir', (guest) => move(guest, DOOR[0], DOOR[1] + 2.4, 0), 1.3); own(-9, 10.6);
  { const sign = board('La cour', '#2fbf6a', 2, 0.55); sign.position.set(-9, 3, D - 0.6); sign.rotation.y = Math.PI; hall.add(sign); }
  addRooms([[C.x + H.x - W + 1.3, C.z + H.z - 6.9, C.x + H.x + W - 1.3, C.z + H.z + D - 1.2]], 'salle');
  ctx.names.push([H.x, H.z, 24, 'La grande salle']);
  // Pendant un jeu vu d'en face, le joueur ne reste pas planté devant la caméra.
  const cacher = (p, on) => { p.walk.away = on; p.walk.hero.group.visible = !on; };
  const inHall = (w) => w.pos.z < C.z + H.z + 60 && w.pos.z > C.z + H.z - 60;

  // Les couples qui tournent sur la piste.
  const couples = Array.from({ length: 5 }, (_, i) => ({ a: i * 1.257, pair: [0, 1].map(() => { const v = new Visitor(life, { scale: 1.05 }), k = 1 + Math.floor(Math.random() * (MASQUES.length - 1)), m = makeMasque(MASQUES[k][1], TEINTES[Math.floor(Math.random() * 8)][1]); m.position.set(0, 1.62, 0.02); v.body.add(m); return { v, m, k }; }) }));
  let toast = 0, happy = 0, fast = 1, hideCouples = 0;
  const at = new THREE.Vector3(), vel = new THREE.Vector3();
  ctx.updaters.push((dt, time, guests) => {
    const on = guests.some(inHall); hall.visible = on;
    for (const w of guests) { if (inHall(w)) w.indoor ??= { dist: 6.4, pitch: 0.34, by: 'salle' }; else if (w.indoor?.by === 'salle') w.indoor = null; }
    if (!on) return;
    toast = Math.max(0, toast - dt); happy = Math.max(0, happy - dt);
    flames.forEach((f, i) => f.scale.set(1 + Math.sin(time * 11 + i) * 0.12, 1 + Math.sin(time * 14 + i * 2) * 0.25, 1));
    for (const q of convives) { q.joy = Math.max(0, q.joy - dt); (q.joy > 0 ? poses.cheer : toast > 0 ? poses.wave : q.sad > 0 ? poses.hold : poses.stand)(q.v, time); q.sad = Math.max(0, (q.sad ?? 0) - dt); q.v.group.position.set(q.x, q.y + (q.joy > 0 ? Math.abs(Math.sin(time * 6 + q.x)) * 0.16 : 0), q.z); q.v.body.rotation.z = q.sad > 0 ? Math.sin(time * 20) * 0.08 : Math.sin(time * 0.9 + q.x * 2 + q.z) * 0.04; }
    for (const c of couples) { c.a += dt * 0.34 * fast; const x = BAL[0] + Math.sin(c.a) * 4.3, z = BAL[1] + Math.cos(c.a) * 4.3, spin = time * 1.7 * fast + c.a * 3; c.pair.forEach(({ v }, k) => { v.group.visible = !hideCouples; const s = k ? 1 : -1; v.group.position.set(x + Math.sin(spin) * 0.42 * s, Math.abs(Math.sin(time * 4.2 * fast)) * 0.07, z + Math.cos(spin) * 0.42 * s); v.group.rotation.y = spin + (k ? Math.PI : 0); poses.hold(v, time); v.legs.forEach((l, n) => (l.rotation.x = Math.sin(time * 6 * fast + n * Math.PI) * 0.35)); }); }
    if (Math.random() < dt * 5) ctx.sparks.emit(at.set(C.x + H.x + (Math.random() - 0.5) * 24, 1 + Math.random() * 5, C.z + H.z + (Math.random() - 0.5) * 18), vel.set(0, 0.3, 0), '#ffe08a', 2, 0.6);
  });

  // ========== Le banquet ==========
  const plate = group(hall, TABLE[0], 1.02, TABLE[1]); put(hall, cyl(1.15, 1.15, 0.1, 30), wood, [TABLE[0], 0.95, TABLE[1]]); put(hall, cyl(1.22, 1.3, 0.35, 30), cloth, [TABLE[0], 0.8, TABLE[1]]); put(hall, cyl(0.2, 0.5, 0.8, 14), wood, [TABLE[0], 0.4, TABLE[1]]); ctx.solid(H.x + TABLE[0], H.z + TABLE[1], { r: 1.35 });
  const choix = () => ['plat', 'garniture', 'dessert', 'boisson', 'vaisselle'].map((k) => b.opt(k));
  const dresse = () => { wipe(plate.children[0]); const g = assiette(choix()); g.scale.setScalar(1.55); applyStyle(g); plate.add(g); };
  function servir(p) {
    const mine = choix(), indul = b.opt('humeur'); let sum = 0;
    for (const q of convives) { const good = mine.slice(0, 4).filter((v, i) => v === q.gout[i]).length, n = clamp(Math.round(5 + good * 2.5 + indul + (Math.random() - 0.5) * 4), 0, 10); sum += n; if (n >= 6) q.joy = 3 + Math.random(); else if (n < 4) q.sad = 3; }
    const note = Math.round(sum / convives.length * 2), best = convives[0].gout, nom = (l, v) => l.find((o) => o[1] === v)[0].toLowerCase();
    sound[note >= 12 ? 'cheer' : 'pop']?.(); if (note >= 12) ctx.confetti.burst(at.set(C.x + H.x, 3, C.z + H.z - 7), 90, 8, 0.6, '#ffd23f'); p.walk.emote?.('coucou');
    ctx.say(note >= 16 ? `La salle se lève ! Votre assiette reçoit ${note} sur 20.` : note >= 12 ? `Quel festin ! Votre assiette reçoit ${note} sur 20.` : `Votre assiette reçoit ${note} sur 20. Le roi murmure : « J’aurais préféré ${nom(DESSERTS, best[2])}… »`);
  }
  const B = { roi: ['Plaire au roi', 'Retenez la commande du roi, puis servez les plats dans l’ordre'], service: ['Le coup de feu', 'Chaque convive réclame un plat : envoyez-lui le bon avant qu’il ne boude'] };
  const TOUT = [...PLATS, ...DESSERTS];
  const repas = (mode) => ({
    id: `banquet-${mode}`, name: B[mode][0], kind: 'monde', verb: 'Servir', freeze: true, rule: B[mode][1], buttons: [{ key: 'a', label: 'Servir' }], arrows: { left: 'Plat de gauche', right: 'Plat de droite', up: '—', down: '—' },
    result: (run) => `Plats servis : ${run.score}`,
    start(run) {
      const g = group(hall), s = (run.s = { g, eye: oeil(run.p, mode === 'roi' ? 46 : 50, 6), at: 2, round: 0, t: 0, phase: 'pause', wait: 1, flying: [], order: [], step: 0, served: 0 });
      plate.visible = false; hideCouples++; cacher(run.p, true); run.lives = 3; s.dishes = [];
      for (let i = 0; i < 6; i++) { const q = group(g, -2.6 + i * 1.04, 1.12, TABLE[1] + 1.9); s.dishes.push({ g: q, x: -2.6 + i * 1.04 }); }
      put(g, box(6.8, 0.12, 1, 0.04), wood, [0, 1.02, TABLE[1] + 1.9]); put(g, box(6.9, 0.5, 1.08, 0.04), cloth, [0, 0.8, TABLE[1] + 1.9]);
      s.hand = put(g, cone(0.13, 0.3, 4), glow('#ffcf3a', 1, 2.2), [0, 2, 0], [Math.PI, 0, 0]); s.bulle = group(g); applyStyle(g);
      const e = s.eye.view; if (mode === 'roi') { e.pos.set(C.x + H.x, 3.3, C.z + H.z + 1.7); e.target.set(C.x + H.x, 2.15, C.z + H.z - 8); } else { e.pos.set(C.x + H.x, 3.9, C.z + H.z + 2.4); e.target.set(C.x + H.x, 2, C.z + H.z - 7.4); }
      carte(run); if (mode === 'service') s.ask = null;
    },
    dir(run, way) { const s = run.s; if (way === 'left') s.at = (s.at + 5) % 6; if (way === 'right') s.at = (s.at + 1) % 6; sound.click(1); },
    action(run) {
      const s = run.s, k = s.menu[s.at]; if (mode === 'roi' ? s.phase !== 'choix' : !s.ask) return;
      const good = mode === 'roi' ? k === s.order[s.step] : k === s.ask.k, who = mode === 'roi' ? convives[s.round % 2] : s.ask.q;
      const m = mets(k); m.scale.setScalar(1.7); applyStyle(m); s.g.add(m); s.flying.push({ m, t: 0, from: new THREE.Vector3(s.dishes[s.at].x, 1.2, TABLE[1] + 1.9), to: new THREE.Vector3(who.x - Math.sign(who.x) * (Math.abs(who.x) > 8 ? 1.2 : 0), 1.4, who.z + (Math.abs(who.x) > 8 ? 0 : 1.2)), who, good });
      if (good) { run.score++; sound.note(5 + (run.score % 9), 0.18); if (mode === 'roi') { if (++s.step >= s.order.length) { s.phase = 'pause'; s.wait = 1.7; who.joy = 2.4; cue(run, 'Sa Majesté se régale !'); } } else { s.served++; s.ask = null; s.wait = 0.35; } } else { run.lives--; run.flash(); sound.boing(); who.sad = 2; if (mode === 'roi') { s.phase = 'pause'; s.wait = 1.7; s.again = true; cue(run, 'Ce n’était pas la commande !'); } else { s.ask = null; s.wait = 0.5; cue(run, 'Il voulait autre chose…'); } }
      wipe(s.bulle.children[0]);
    },
    update(run, dt) {
      const s = run.s, speed = b.opt('presse'); s.t += dt; s.wait -= dt;
      const st = run.p.steer?.x ?? 0; if (Math.abs(st) > 0.5 && !s.moved) { s.moved = true; repasDir(s, st); } if (Math.abs(st) < 0.3) s.moved = false;
      s.dishes.forEach((q, i) => { const on = i === s.at; q.g.scale.setScalar(on ? 1.28 : 1); q.g.rotation.y = on ? run.time * 1.5 : 0; }); s.hand.position.set(s.dishes[s.at].x, 2.15 + Math.sin(run.time * 5) * 0.07, TABLE[1] + 1.9);
      for (const f of [...s.flying]) { f.t += dt * 1.7; f.m.position.lerpVectors(f.from, f.to, Math.min(1, f.t)).y += Math.sin(Math.min(1, f.t) * Math.PI) * 1.8; f.m.rotation.y += dt * 6; if (f.t >= 1) { if (f.good) { f.who.joy = Math.max(f.who.joy, 1.6); sound.pop(); ctx.confetti.burst(at.copy(f.to).add(hall.position), 16, 4, 0.4, '#ffd23f'); } wipe(f.m); s.flying.splice(s.flying.indexOf(f), 1); } }
      if (run.lives <= 0) return void run.end(false, mode === 'roi' ? 'Le roi commande une pizza…' : 'La cuisine est débordée !');
      if (s.bulle.children[0]) s.bulle.children[0].rotation.y = Math.sin(run.time * 2) * 0.5;
      if (mode === 'roi') {
        if (s.phase === 'pause' && s.wait <= 0) { if (!s.again && s.round >= b.opt('ordres')) return void run.end(true, 'Le roi vous nomme grand chef !'); if (!s.again) s.round++; s.again = false; carte(run); s.order = Array.from({ length: Math.min(6, 1 + Math.ceil(s.round / 1.6)) }, () => run.pick(s.menu)); s.phase = 'montre'; s.show = -1; s.wait = 0; s.step = 0; cue(run, s.round % 2 ? 'La reine commande…' : 'Le roi commande…'); }
        if (s.phase === 'montre' && s.wait <= 0) { s.show++; wipe(s.bulle.children[0]); if (s.show >= s.order.length) { s.phase = 'choix'; cue(run, 'À vous : gauche, droite, puis A.'); } else { s.wait = 1.15 * speed; bulle(s, convives[s.round % 2], s.order[s.show]); sound.note(4 + s.show, 0.14); } }
        run.status(`Commande ${Math.max(1, s.round)} sur ${b.opt('ordres')}`, s.phase === 'choix' ? `Plat ${s.step + 1} sur ${s.order.length}` : 'Regardez bien…');
      } else {
        const total = b.opt('ordres') * 2; if (s.served >= total) return void run.end(true, 'Tout le monde est repu !');
        if (!s.ask && s.wait <= 0) { const q = run.pick(convives.filter((o) => o !== s.last && Math.abs(o.x) < 8)), k = run.pick(s.menu); s.last = q; s.ask = { q, k, left: (5.2 - Math.min(2.4, s.served * 0.12)) * speed }; s.ask.full = s.ask.left; bulle(s, q, k); sound.note(9, 0.1); cue(run, 'Servez ce qu’il montre, vite !'); }
        if (s.ask && (s.ask.left -= dt) <= 0) { s.ask.q.sad = 2; s.ask = null; s.wait = 0.5; run.lives--; run.flash(); sound.boing(); wipe(s.bulle.children[0]); cue(run, 'Trop tard : il boude.'); }
        if (s.ask && s.bulle.children[0]) s.bulle.children[0].scale.setScalar(0.55 + 0.45 * (s.ask.left / s.ask.full));
        run.status(`Plats servis : ${s.served} sur ${total}`, s.ask ? `${Math.max(0, s.ask.left).toFixed(1).replace('.', ',')} s` : '…');
      }
    },
    stop(run) { const s = run.s; if (!s) return; plate.visible = true; hideCouples--; cacher(run.p, false); s.eye.rendre(); wipe(s.g); repose(run.p, H.x - 2.6, H.z + TABLE[1] + 1.6, 2.6); },
  });
  const repasDir = (s, st) => { s.at = (s.at + (st > 0 ? 1 : 5)) % 6; sound.click(1); };
  function carte(run) { const s = run.s; s.menu = run.shuffle(TOUT.map((o) => o[1])).slice(0, 6); s.dishes.forEach((q, i) => { wipe(q.g.children[0]); const m = mets(s.menu[i]); m.scale.setScalar(1.75); applyStyle(m); q.g.add(m); }); }
  function bulle(s, q, k) { wipe(s.bulle.children[0]); const g = group(s.bulle, q.x - (Math.abs(q.x) > 8 ? Math.sign(q.x) * 1.1 : 0), q.y + 2.75, q.z + 0.4); const m = mets(k); m.scale.setScalar(2.7); m.position.y = -0.3; m.rotation.x = 0.5; g.add(m); put(g, new THREE.TorusGeometry(0.85, 0.07, 9, 36), glow('#ffcf3a', 0.9, 2), [0, 0, 0]); for (const [y, r] of [[-1.02, 0.1], [-1.25, 0.06]]) put(g, ball(r), glow('#ffcf3a', 0.9, 2), [0, y, 0]); applyStyle(g); }
  Object.assign(b, attraction(ctx, {
    id: 'banquet', name: 'Le banquet du roi', at: [H.x - 2.6, H.z + TABLE[1] + 1.6, 2], label: 'S’asseoir au banquet', verb: 'Festoyer',
    settings: [['plat', 'Plat', PLATS], ['garniture', 'Garniture', GARNITURES], ['dessert', 'Dessert', DESSERTS], ['boisson', 'Boisson', BOISSONS], ['vaisselle', 'Vaisselle', VAISSELLES], ['humeur', 'Convives', HUMEURS, 1], ['ordres', 'Commandes', ORDRES, 1], ['presse', 'Rythme', PRESSE, 2]],
    defis: ['roi', 'service'].map(repas), onSet: (k) => { if (['plat', 'garniture', 'dessert', 'boisson', 'vaisselle'].includes(k)) dresse(); if (k === 'humeur') gouts(); },
    gestes: () => ({ up: { label: 'Servir votre assiette', run: servir }, down: { label: 'Porter un toast', run: () => { toast = 2.6; for (const [i, f] of [392, 494, 587].entries()) setTimeout(() => sound.tone(f, 0.5, { type: 'triangle', gain: 0.1 }), i * 160); ctx.say('« À la santé du château ! »'); } } }),
    apercu: survol(ctx, { around: (key) => (['humeur', 'ordres', 'presse'].includes(key) ? { x: C.x + H.x, y: 1.6, z: C.z + H.z - 9, far: 8.5, high: 1.5, from: 0, span: 0.5 } : { x: C.x + H.x + TABLE[0], y: 1.15, z: C.z + H.z + TABLE[1], far: 2.5, high: 1.5, from: 0.2, span: 0.5 }) }),
  })); own(-2.6, TABLE[1] + 1.6); dresse();

  // ========== Le bal ==========
  const partenaire = (run) => { const [top, pants, cap, hat] = d.opt('cavalier') ?? run.pick(CAVALIERS.slice(1))[1], v = new Visitor(run.s.g, { scale: 1.05, wear: { top, pants, cap } }); coiffe(v, hat); const m = makeMasque(run.pick(MASQUES.slice(1))[1], run.pick(TEINTES)[1]); m.position.set(0, 1.62, 0.02); v.body.add(m); return v; };
  const masque = (p) => { if (!outfit(p.n).masque) { outfit(p.n).masque = 1; wearAll(ctx.park, p); } };
  const G = { danse: ['La danse du bal', 'Appuyez sur la flèche quand elle entre dans le cercle'], miroir: ['Répétez après moi', 'Votre cavalier montre des pas : refaites-les dans le même ordre'], masque: ['Qui est sous le masque ?', 'Retenez le masque montré, puis retrouvez-le parmi les danseurs'] };
  const bal = (mode) => ({
    id: `bal-${mode}`, name: G[mode][0], kind: 'monde', verb: mode === 'masque' ? 'C’est lui !' : 'Saluer', freeze: true, rule: G[mode][1], buttons: [{ key: 'a', label: mode === 'masque' ? 'C’est lui !' : 'Saluer' }], arrows: mode === 'masque' ? { left: 'Danseur précédent', right: 'Danseur suivant', up: '—', down: '—' } : { left: 'Pas à gauche', right: 'Pas à droite', up: 'Pas en avant', down: 'Pas en arrière' },
    result: (run) => (mode === 'danse' ? `Pas justes : ${run.score} · Meilleure série : ${run.s?.best ?? 0}` : mode === 'miroir' ? `Figures réussies : ${run.score}` : `Masques reconnus : ${run.score}`),
    start(run) {
      const g = group(hall), s = (run.s = { g, t: 0, px: 0, pz: 0, gx: 0, gz: 0, spin: 0, combo: 0, best: 0, notes: [], tiles: {}, bows: 0, wait: 1.2, round: 0, step: 0, phase: 'pause', miss: 0 }); hideCouples++; masque(run.p);
      if (mode === 'masque') { cacher(run.p, true); run.lives = 3; s.eye = oeil(run.p, 48, 6); s.eye.view.pos.set(C.x + H.x, 4.2, C.z + H.z + BAL[1] + 8.1); s.eye.view.target.set(C.x + H.x, 1.15, C.z + H.z + BAL[1] - 0.6); s.crowd = []; s.show = group(g, 0, 2.3, BAL[1] + 3.2); s.hand = put(g, cone(0.18, 0.42, 4), glow('#ffcf3a', 1, 2.2), [0, 0, 0], [Math.PI, 0, 0]); applyStyle(g); ronde(run); return; }
      for (const w of WAYS) { const [x, z] = STEP[w], q = group(g, BAL[0] + x * 1.5, 0.09, BAL[1] + z * 1.5), t = put(q, box(1.3, 0.05, 1.3, 0.1), glow(TONES[w], 0.25, 0.5), [0, 0, 0]); put(q, cone(0.36, 0.6, 3), paint('#ffffff'), [0, 0.06, 0], [-Math.PI / 2, 0, { up: 0, down: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[w]], [1, 1, 0.1]); s.tiles[w] = { q, t, k: 0 }; }
      s.ride = mount(ctx, run, new THREE.Group(), { pose: 'stand', seat: [0, 0, 0] }); s.mate = partenaire(run); s.eye = oeil(run.p, 46, 6); s.eye.view.pos.set(C.x + H.x, 3.9, C.z + H.z + BAL[1] + 6.1); s.eye.view.target.set(C.x + H.x, 0.7, C.z + H.z + BAL[1] - 0.1); applyStyle(g);
      if (mode === 'danse') { const k = (s.canvas = document.createElement('canvas')); k.width = 760; k.height = 130; k.className = 'danse'; run.stage.append(k); const D0 = d.opt('danse'); s.beat = 60 / D0.bpm; s.end = d.opt('temps'); ecrire(run, D0); } else run.lives = 3;
      placer(run, 0);
    },
    dir(run, way) { const s = run.s; if (mode === 'masque') { if (s.phase === 'choix' && (way === 'left' || way === 'right')) { const list = [...s.crowd].sort((a, c) => a.v.group.position.x - c.v.group.position.x), i = list.indexOf(s.pick); s.pick = list[(i + (way === 'left' ? list.length - 1 : 1)) % list.length]; sound.click(1); } return; } pas(run, mode, way); },
    action(run) { const s = run.s; if (mode !== 'masque') { s.bows = 1; sound.note(9, 0.1); return; } if (s.phase !== 'choix') return; const good = s.pick.k === s.goal && s.pick.t === s.tint; s.phase = 'fin'; s.wait = 1.6; if (good) { run.score++; sound.star(); ctx.confetti.burst(at.copy(s.pick.v.group.position).add(hall.position).setY(1.8), 50, 6, 0.5, '#ffd23f'); cue(run, 'Démasqué !'); } else { run.lives--; run.flash(); sound.boing(); cue(run, 'Ce n’était pas le bon masque.'); } },
    button() {},
    update(run, dt) { const s = run.s; s.t += dt; if (mode === 'masque') return chercher(run, dt); stickPas(run, mode); (mode === 'danse' ? danser : repeter)(run, dt); placer(run, dt); },
    stop(run) { const s = run.s; if (!s) return; hideCouples--; if (mode === 'masque') cacher(run.p, false); s.ride?.release(); s.eye.rendre(); wipe(s.g); repose(run.p, H.x + PISTE[0], H.z + PISTE[1], 1.9); },
  });
  function stickPas(run, mode) { const s = run.s, st = run.p.steer ?? { x: 0, y: 0 }, m = Math.hypot(st.x, st.y); if (m > 0.6 && !s.moved) { s.moved = true; pas(run, mode, Math.abs(st.x) > Math.abs(st.y) ? (st.x > 0 ? 'right' : 'left') : st.y > 0 ? 'up' : 'down'); } if (m < 0.3) s.moved = false; }
  function ecrire(run, D0) { const s = run.s, lvl = d.opt('niveau'); let last = ''; for (let n = 4, t = 0; t < s.end - 2; n++) { t = n * s.beat; if (run.random() > 0.45 + lvl * 0.3) continue; let w = run.pick(WAYS); if (w === last && run.random() < 0.6) w = run.pick(WAYS); last = w; s.notes.push({ t, w }); if (lvl > 0.9 && run.random() < (lvl - 0.7) * 0.4) s.notes.push({ t: t + s.beat / 2, w: run.pick(WAYS) }); } s.D0 = D0; s.total = s.notes.length; }
  function bouge(s, way) { const [x, z] = STEP[way]; s.gx = x * 1.1; s.gz = z * 1.1; s.tiles[way].k = 1; s.spin += way === 'left' ? -1.57 : way === 'right' ? 1.57 : 0; s.back = 0.34; }
  function pas(run, mode, way) {
    const s = run.s;
    if (mode === 'danse') { const n = s.notes.filter((o) => !o.done && Math.abs(o.t - s.t) < 0.24).sort((a, c) => Math.abs(a.t - s.t) - Math.abs(c.t - s.t)).find((o) => o.w === way); bouge(s, way); if (!n) { s.combo = 0; s.miss++; sound.click(0.6); return; } n.done = 'ok'; const off = Math.abs(n.t - s.t); run.score++; s.combo++; s.best = Math.max(s.best, s.combo); sound.note(4 + (s.combo % 10), 0.13); cue(run, off < 0.08 ? 'Parfait !' : off < 0.15 ? 'Très bien !' : 'Bien !'); if (s.combo % 10 === 0) { ctx.confetti.burst(at.set(C.x + H.x + BAL[0], 2.4, C.z + H.z + BAL[1]), 60, 7, 0.6, '#ff7ab8'); convives.forEach((q) => (q.joy = 1.5)); } return; }
    if (s.phase !== 'choix') return; bouge(s, way); sound.note(3 + WAYS.indexOf(way) * 2, 0.18);
    if (way !== s.seq[s.step]) { run.lives--; run.flash(); sound.boing(); s.phase = 'pause'; s.wait = 1.3; s.again = true; cue(run, 'Presque ! On recommence la figure.'); return; }
    if (++s.step >= s.seq.length) { run.score++; s.phase = 'pause'; s.wait = 1.2; s.bows = 1; sound.star(); convives.forEach((q) => (q.joy = 1.3)); cue(run, 'Quelle élégance !'); }
  }
  function danser(run, dt) {
    const s = run.s, D0 = s.D0, n = Math.floor(s.t / s.beat);
    if (n !== s.n) { s.n = n; const f = (k) => D0.base * 2 ** (k / 12); if (n % D0.mesure === 0) sound.tone(f(0) / 2, s.beat * 0.9, { type: 'triangle', gain: 0.15 }); else sound.tone(f(n % 2 ? 7 : 4), s.beat * 0.3, { type: 'sine', gain: 0.05 }); sound.tone(f(D0.notes[n % D0.notes.length] + (Math.floor(n / 12) % 2 ? 5 : 0)), s.beat * 0.7, { type: D0.son, gain: D0.son === 'sine' || D0.son === 'triangle' ? 0.09 : 0.035 }); if (n % D0.mesure === 0) sound.hiss(0.05, { freq: 5000, gain: 0.05 }); }
    for (const o of s.notes) { if (!o.done && s.t - o.t > 0.24) { o.done = 'raté'; s.combo = 0; } if (!o.done && o.t - s.t < s.beat * 0.9 && o.t > s.t - 0.1) s.tiles[o.w].k = Math.max(s.tiles[o.w].k, 0.55 * (1 - (o.t - s.t) / s.beat)); }
    const g = s.canvas.getContext('2d'), L = 130; g.clearRect(0, 0, 760, 130); g.fillStyle = 'rgba(25,22,60,.72)'; g.beginPath(); g.roundRect(0, 10, 760, 110, 55); g.fill(); g.lineWidth = 7; g.strokeStyle = s.combo > 4 ? '#ffd23f' : '#ffffff'; g.beginPath(); g.arc(L, 65, 42 + Math.max(0, 1 - ((s.t / s.beat) % 1) * 4) * 5, 0, 7); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 52px system-ui, sans-serif';
    for (const o of s.notes) { const x = L + (o.t - s.t) * 260; if (x < -40 || x > 740 || o.done === 'ok') continue; g.globalAlpha = o.done ? 0.25 : 1; g.fillStyle = TONES[o.w]; g.beginPath(); g.arc(x, 65, 34, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.fillText(FLECHES[o.w], x, 64); } g.globalAlpha = 1;
    fast = 1.2; run.status(`Pas justes : ${run.score} sur ${s.total}`, `Série : ${s.combo}`);
    if (s.t >= s.end) run.end(run.score >= s.total * 0.55, run.score >= s.total * 0.85 ? 'Vous êtes l’étoile du bal !' : run.score >= s.total * 0.55 ? 'La cour applaudit !' : 'Vos pieds ont deux chaussures gauches…');
  }
  function repeter(run, dt) {
    const s = run.s; s.wait -= dt;
    if (s.phase === 'pause' && s.wait <= 0) { if (run.lives <= 0) return void run.end(run.score >= 5, run.score >= 5 ? 'Une belle soirée !' : 'Le cavalier a mal aux pieds.'); if (!s.again) s.round++; if (s.round > 10) return void run.end(true, 'Dix figures sans faute de goût !'); s.again = false; s.seq = Array.from({ length: 2 + Math.floor(s.round * 0.8) }, () => run.pick(WAYS)); s.show = -1; s.step = 0; s.phase = 'montre'; cue(run, 'Regardez les pas…'); }
    if (s.phase === 'montre' && s.wait <= 0) { s.show++; if (s.show >= s.seq.length) { s.phase = 'choix'; cue(run, 'À vous de danser !'); } else { const w = s.seq[s.show]; s.tiles[w].k = 1; s.mateStep = w; s.wait = Math.max(0.26, 0.72 / d.opt('niveau') ** 0.6 - s.round * 0.02); sound.note(3 + WAYS.indexOf(w) * 2, 0.18); } }
    run.status(`Figure ${Math.max(1, s.round)} sur 10`, s.phase === 'choix' ? `Pas ${s.step + 1} sur ${s.seq.length}` : `Figures réussies : ${run.score}`);
  }
  function placer(run, dt) {
    const s = run.s; s.back = (s.back ?? 0) - dt; if (s.back <= 0) s.gx = s.gz = 0;
    s.px += (s.gx - s.px) * Math.min(1, dt * 11); s.pz += (s.gz - s.pz) * Math.min(1, dt * 11); s.yaw = (s.yaw ?? 0) + (s.spin - (s.yaw ?? 0)) * Math.min(1, dt * 6); s.bows = Math.max(0, s.bows - dt * 0.9);
    for (const w of WAYS) { const o = s.tiles[w]; o.k = Math.max(0, o.k - dt * 2.6); o.q.scale.set(1 + o.k * 0.12, 1 + o.k * 5, 1 + o.k * 0.12); }
    const beat = Math.abs(Math.sin(run.time * 5)) * 0.07, x = C.x + H.x + BAL[0] + s.px - 0.5, z = C.z + H.z + BAL[1] + s.pz; s.ride.place(x, 0.1 + beat, z, Math.PI / 2 + s.yaw, run.time);
    const h = s.ride.rider.body; if (s.bows > 0) h.posture?.(0.86, 0.6 * Math.sin(Math.min(1, s.bows * 1.4) * Math.PI), 0, 0); h.hand?.(0, -0.3, 1.25, 0.3); h.hand?.(1, 0.3, 1.25, 0.3);
    const [mx, mz] = s.phase === 'montre' && s.mateStep && s.wait > 0.1 ? STEP[s.mateStep] : [0, 0]; s.mx = (s.mx ?? 0) + (mx * 1.1 - (s.mx ?? 0)) * Math.min(1, dt * 12); s.mz = (s.mz ?? 0) + (mz * 1.1 - (s.mz ?? 0)) * Math.min(1, dt * 12);
    s.mate.group.position.set(BAL[0] + 0.5 + (s.canvas ? s.px : s.mx), 0.1 + beat, BAL[1] + (s.canvas ? s.pz : s.mz)); s.mate.group.rotation.y = -Math.PI / 2 + (s.canvas ? s.yaw : 0); poses.hold(s.mate, run.time); s.mate.body.rotation.x = s.bows > 0 ? 0.5 * Math.sin(Math.min(1, s.bows * 1.4) * Math.PI) : 0;
  }
  function ronde(run) {
    const s = run.s, n = Math.min(10, 4 + s.round), lvl = d.opt('niveau'); s.round++; for (const c of s.crowd) wipe(c.v.group); wipe(s.show.children[0]);
    s.goal = 1 + Math.floor(run.random() * (MASQUES.length - 1)); s.tint = Math.floor(run.random() * TEINTES.length); const used = new Set([`${s.goal},${s.tint}`]);
    s.crowd = Array.from({ length: n }, (_, i) => { let k = s.goal, t = s.tint; if (i) do { k = lvl > 1 && i % 2 ? s.goal : 1 + Math.floor(run.random() * (MASQUES.length - 1)); t = Math.floor(run.random() * TEINTES.length); } while (used.has(`${k},${t}`) || (k === s.goal && ['soleil', 'paon', 'hibou', 'renard', 'lune'].includes(MASQUES[k][1]))); if (i) used.add(`${k},${t}`); const v = new Visitor(s.g, { scale: 1.1 }), m = makeMasque(MASQUES[k][1], TEINTES[t][1]); m.position.set(0, 1.62, 0.02); m.scale.setScalar(1.35); v.body.add(m); applyStyle(v.group); return { v, k, t, a: 0 }; }); run.shuffle(s.crowd).forEach((c, i) => (c.a = (i / n) * 6.283)); s.pick = s.crowd[0];
    const big = makeMasque(MASQUES[s.goal][1], TEINTES[s.tint][1]); big.scale.setScalar(4.6); put(big, ball(0.165, 22, 16), paint('#f2d9bd', { rough: 0.7 }), [0, 0.02, -0.015], null, [1, 1.12, 1]); applyStyle(big); big.rotation.x = -0.38; s.show.add(big); s.phase = 'montre'; s.wait = 2.8 / lvl ** 0.5 + (s.round === 1 ? 2 : 0); cue(run, 'Retenez bien ce masque.');
  }
  function chercher(run, dt) {
    const s = run.s, lvl = d.opt('niveau'); s.wait -= dt; s.show.visible = s.phase === 'montre'; s.show.rotation.y = Math.sin(run.time * 2) * 0.35; s.hand.visible = s.phase !== 'montre';
    const pace = s.phase === 'choix' ? 0.16 * lvl + s.round * 0.025 : 0.5;
    for (const c of s.crowd) { c.v.group.visible = s.phase !== 'montre'; c.a += dt * pace; c.v.group.position.set(BAL[0] + Math.sin(c.a) * 4.1, 0.05 + Math.abs(Math.sin(run.time * 5 + c.a)) * 0.08, BAL[1] + Math.cos(c.a) * 2.6); c.v.group.rotation.y = Math.sin(run.time * 1.5 + c.a * 2) * 0.35; poses.stand(c.v); c.v.legs.forEach((l, i) => (l.rotation.x = Math.sin(run.time * 7 + i * Math.PI) * 0.3)); }
    s.hand.position.copy(s.pick.v.group.position).setY(2.7 + Math.sin(run.time * 5) * 0.1);
    if (s.phase === 'montre' && s.wait <= 0) { s.phase = 'choix'; s.left = 14; cue(run, 'Où est-il ? Gauche, droite, puis A.'); }
    if (s.phase === 'choix' && (s.left -= dt) <= 0) { run.lives--; run.flash(); s.phase = 'fin'; s.wait = 1.2; cue(run, 'Il s’est éclipsé !'); }
    const st = run.p.steer?.x ?? 0; if (Math.abs(st) > 0.5 && !s.moved) { s.moved = true; run.def.dir(run, st > 0 ? 'right' : 'left'); } if (Math.abs(st) < 0.3) s.moved = false;
    if (s.phase === 'fin' && s.wait <= 0) { if (run.lives <= 0) return void run.end(run.score >= 5, 'Les masques gardent leur secret.'); if (s.round >= 8) return void run.end(true, 'Aucun masque ne vous résiste !'); ronde(run); }
    run.status(`Masque ${s.round} sur 8`, s.phase === 'choix' ? `${Math.ceil(s.left)} s` : `Masques reconnus : ${run.score}`);
  }
  Object.assign(d, attraction(ctx, {
    id: 'bal', name: 'Le bal masqué', at: [H.x + PISTE[0], H.z + PISTE[1], 2], label: 'Ouvrir le bal', verb: 'Danser',
    settings: [['masque', 'Votre masque', MASQUES], ['teinte', 'Couleurs', TEINTES], ['cavalier', 'Cavalier', CAVALIERS], ['danse', 'Danse', DANSES], ['lumiere', 'Ambiance', LUMIERES], ['niveau', 'Niveau', NIVEAU, 1], ['temps', 'Durée', LONG, 1]],
    defis: ['danse', 'miroir', 'masque'].map(bal), lire: (key, p) => (key === 'masque' || key === 'teinte' ? outfit(p.n)[key] : undefined),
    onSet(key, v, chosen, p) { if (key === 'masque' || key === 'teinte') { outfit(p.n)[key] = chosen[key]; wearAll(ctx.park, p); } if (key === 'lumiere') eclaire(); },
    gestes: () => ({ up: { label: 'Inviter toute la salle', run: () => { fast = fast > 1.5 ? 1 : 2; convives.forEach((q) => (q.joy = 3)); sound.cheer?.(); ctx.say(fast > 1.5 ? 'Tout le monde en piste !' : 'On reprend son souffle.'); } }, down: { label: 'Un masque au hasard', run: (p) => { Object.assign(outfit(p.n), { masque: 1 + Math.floor(Math.random() * (MASQUES.length - 1)), teinte: Math.floor(Math.random() * 8) }); wearAll(ctx.park, p); sound.star(); ctx.say(`${MASQUES[outfit(p.n).masque][0]} !`); } } }),
    apercu: miroir(ctx, (key) => (key === 'masque' || key === 'teinte' ? { y: 1.55, far: 1.5, high: 0.1, span: 0.5 } : { x: C.x + H.x, y: 1.5, z: C.z + H.z + 1, far: 12, high: 3.6, from: 0, span: 0.35 })),
  })); own(...PISTE); eclaire();
  ctx.salle = { b, d, convives, couples };
}
