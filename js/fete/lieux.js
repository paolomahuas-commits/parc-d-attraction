// Les nouveaux lieux : entrée monumentale (104), île et grotte secrètes (131), ferme et plage (133),
// marché gourmand (134), boutique (135), concert (136), accrobranche (137), labyrinthe (138),
// piscine à balles (139), mur d'escalade (140, dans aventures.js), trampolines (141), arcade (142), chantier (148).
import { dressCounter } from './vitrines.js';
import { starry } from './constellations.js';
import { glide } from './glisse.js';
import { THREE, applyStyle, rng, canvasTexture, instanced, setInstance, mat, rocky } from '../core.js';
import { FETE, ILE, PASSERELLE, MER, GREVE } from '../layout.js';
import { water } from '../world.js';
import { broadleaf, tinted, foliage, bark } from '../arbres.js';
import { palm as palmTree, leafPair } from '../rides/props.js';
import { lamps, swag, bakeByArea } from '../park/kit.js';
import { addSurface, trampolines } from './sols.js';
import { drawLogo, drawPoster, POSTERS } from './identite.js';
import {
  paint, box, cyl, ball, cone, ring, put, group, beam, board, cloth, sheet, glow, gold, white, dark, wood, stone, leaf, sand, COLORS,
  actor, poses, stall, spot, railing, patch, disc, banner as banner2,
} from './outils.js';
import { maze, icePalace } from './dedales.js';
import { ropeCourse, climbingWalls } from './aventures.js';
import { trampolinePark } from './jouer.js';
import { ballPool } from './balles.js';
import { swimming } from './nage.js';
import { floating } from './flottants.js';
import { stepSquats, squat } from './epreuves.js';
import { sound } from '../audio.js';
import { sandPlay } from './sable.js';
import { farm } from './ferme.js';
import { miniGolf } from './golf.js';
import { CARTES, compose } from './comptoir.js';
import { bigWaves, waveDesk, seaPower } from './vagues.js';
import { beachLife, gear } from './baigneurs.js';
import { meetings } from './rencontres.js';
import { sunLounge } from './bronzette.js';
import { volleyball, COURT } from './volley.js';
import { sandContests } from './concours.js';

const tmp = new THREE.Vector3();
const flat = (texture, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));

// Les arbres des nouveaux lieux se soudent avec eux.
function tree(ctx, x, z, s = 1, tone = '#3f8a4a') {
  const one = broadleaf(1 + (Math.abs(Math.round(x + z)) % 3)), k = s * 0.66, turn = (x * 5 + z * 11) % 6.28;
  const green = '#' + new THREE.Color(tone).lerp(new THREE.Color('#8ac24a'), 0.45).getHexString();
  put(ctx.still, one.trunk, bark(), [x, 0, z], [0, turn, 0], [k, k, k]);
  put(ctx.still, tinted(one.crown, green), bark(), [x, 0, z], [0, turn, 0], [k, k, k]);
  put(ctx.still, tinted(one.leaves, green), foliage(), [x, 0, z], [0, turn, 0], [k, k, k]);
}
function palm(ctx, x, z, lean = 0.2) {
  const one = palmTree(), turn = lean > 0 ? 0 : Math.PI;
  put(ctx.still, one.trunk, bark(), [x, 0, z], [0, turn, 0], [0.7, 0.7, 0.7]);
  put(ctx.still, one.fronds, leafPair('frond'), [x, 0, z], [0, turn, 0], [0.7, 0.7, 0.7]);
  const top = [x + Math.cos(turn) * 0.98, 4.4, z];
  for (let i = 0; i < 3; i++) put(ctx.still, ball(0.19, 10, 8), paint('#8a5a2a'), [top[0] + Math.cos(i * 2.1) * 0.24, top[1], top[2] + Math.sin(i * 2.1) * 0.24]);
}

// ---------- 104. L'entrée monumentale, son guichet et ses tickets ----------
function entrance(ctx) {
  const c = FETE.entree, ry = Math.atan2(-0.26, 0.97), cos = Math.cos(ry), sin = Math.sin(ry);
  const at = (u, v) => ({ x: c.x + u * cos + v * sin, z: c.z - u * sin + v * cos });
  const g = group(ctx.still, c.x, 0, c.z, ry);
  for (const side of [-1, 1]) {
    put(g, cyl(0.95, 1.15, 6.4, 14), paint('#fff0e0', { rough: 0.85 }), [side * 4.8, 3.2, 0]);
    for (let i = 0; i < 4; i++) put(g, ring(1.08 - i * 0.03, 0.09, 24), gold(), [side * 4.8, 1.2 + i * 1.5, 0]);
    put(g, cone(1.55, 2.4, 14), paint('#e2475f'), [side * 4.8, 7.6, 0]);
    put(g, ball(0.22), gold(), [side * 4.8, 8.95, 0]);
    put(g, box(0.9, 0.5, 0.06), paint(side < 0 ? '#3f7fd8' : '#ffb52e'), [side * 4.8 + 0.45, 9.5, 0]);
    beam(g, [side * 4.8, 8.9, 0], [side * 4.8, 9.8, 0], 0.035, dark(), 5);
    const p = at(side * 4.8, 0);
    ctx.solids.push({ x: p.x, z: p.z, r: 1.15, tall: 8, h: 6 });
  }
  put(g, new THREE.TorusGeometry(4.8, 0.32, 10, 40, Math.PI), paint('#e2475f', { rough: 0.5 }), [0, 5.9, 0], null, [1, 0.62, 1]);
  put(g, box(9.6, 0.5, 0.5), gold(), [0, 5.9, 0]);
  // Le nom du parc, lisible en arrivant comme en repartant.
  const logo = canvasTexture(1024, 256, (x, w, h) => drawLogo(x, w, h, { plate: true }));
  for (const turn of [0, Math.PI]) {
    const sign = flat(logo, 7.6, 1.9);
    sign.material.transparent = true;
    const p = at(0, turn ? 0.3 : -0.3);
    sign.position.set(p.x, 7.3, p.z);
    sign.rotation.y = ry + Math.PI + turn;
    ctx.root.add(sign);
  }
  // Une petite roue d'or qui tourne au sommet.
  const wheel = group(ctx.moving, c.x, 10.1, c.z, ry);
  const rim = group(wheel);
  put(rim, new THREE.TorusGeometry(1.35, 0.08, 8, 32), gold(), [0, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    beam(rim, [0, 0, 0], [Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0], 0.03, gold(), 4);
    put(rim, ball(0.17), glow(COLORS[i % 6], 0.7, 2.6), [Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0]);
  }
  ctx.updaters.push((dt, time) => (rim.rotation.z = time * 0.5));
  for (let i = 0; i < 22; i++) {
    const a = (i / 21) * Math.PI, p = at(Math.cos(a) * 4.8, -0.42);
    ctx.bulbs.push([p.x, 5.9 + Math.sin(a) * 2.95, p.z]);
  }
  // Le guichet.
  const b = at(-8, 0.5);
  const booth = group(ctx.still, b.x, 0, b.z, ry + Math.PI);
  put(booth, box(2.8, 1.1, 2), paint('#d8476a', { rough: 0.8 }), [0, 0.55, 0]);
  put(booth, box(3, 0.12, 2.2), wood(), [0, 1.16, 0]);
  for (const sx of [-1.3, 1.3]) for (const sz of [-0.9, 0.9]) put(booth, cyl(0.07, 0.07, 1.6, 8), white(), [sx, 1.95, sz]);
  put(booth, box(2.8, 1.6, 0.14), paint('#fff0d8'), [0, 1.95, -0.95]);
  put(booth, cone(2.45, 1.3, 4), paint('#3f7fd8'), [0, 3.4, 0], [0, Math.PI / 4, 0]);
  put(booth, ball(0.18), gold(), [0, 4.12, 0]);
  const plate = board('Billets', '#3f7fd8', 2.6, 0.62);
  const front = at(-8, -0.55);
  plate.position.set(front.x, 2.72, front.z);
  plate.rotation.y = ry + Math.PI;
  ctx.root.add(plate);
  ctx.solids.push({ x: b.x, z: b.z, r: 1.7 });
  const clerk = actor(ctx.moving, b.x, b.z, ry + Math.PI, 1.02);
  clerk.group.position.y = 0.15;
  ctx.updaters.push((dt, time) => poses.wave(clerk, time * 0.4));
  const s = at(-8, -2.9);
  spot(ctx, s.x, s.z, 'Guichet : poinçonner mon billet', 'Poinçonner', (guest) => ctx.open('ticket', guest), 1.5);
  ctx.points.ticket = s;
}

// ---------- 131. L'île secrète, au bout d'une passerelle cachée dans les roseaux ----------
function island(ctx) {
  const { x0, x1, z, w } = PASSERELLE;
  const planks = Math.round((x1 - x0) / 0.55);
  for (let i = 0; i < planks; i++) put(ctx.still, box(0.5, 0.08, w, 0.01), paint(i % 3 ? '#9a6a3c' : '#86592f', { rough: 0.9 }), [x0 + (i + 0.5) * ((x1 - x0) / planks), 0.09, z]);
  for (const side of [-1, 1]) railing(ctx, x0 + 0.6, z + (side * w) / 2 + side * 0.15, x1, z + (side * w) / 2 + side * 0.15, { height: 0.8 });
  addSurface(x0, z - w / 2, x1, z + w / 2, 0.13);
  const r = rng(91);
  for (let i = 0; i < 90; i++) {
    const side = i % 2 ? 1 : -1, px = 44.6 + r() * 4.4, pz = z + side * (w / 2 + 0.5 + r() * 2.6), h = 1.3 + r() * 1.6;
    put(ctx.still, cyl(0.03, 0.05, h, 5), leaf(), [px, h / 2, pz], [r() * 0.2 - 0.1, 0, r() * 0.2 - 0.1]);
    if (i % 3 === 0) put(ctx.still, cyl(0.07, 0.07, 0.34, 7), paint('#6b3f22'), [px, h + 0.05, pz]);
  }
  disc(ctx, ILE.x, ILE.z, ILE.r + 0.5, sand(), 0.08);
  disc(ctx, ILE.x + 1, ILE.z, ILE.r - 2.2, paint('#6fae45', { rough: 1 }), 0.095);
  // Le bord de l'île retient les passants, pas les promeneurs : ils se baignent d'où ils veulent.
  for (let a = 0; a < Math.PI * 2; a += 0.12) {
    const px = ILE.x + Math.cos(a) * (ILE.r + 0.45), pz = ILE.z + Math.sin(a) * (ILE.r + 0.45);
    if (px < ILE.x && Math.abs(pz - z) < w / 2 + 0.9) continue;
    const boulder = Math.round(a / 0.12) % 3 === 0;
    ctx.solids.push(boulder ? { x: px, z: pz, r: 0.52, top: 0.62, wet: true } : { x: px, z: pz, r: 0.55, shore: true });
    if (boulder) put(ctx.still, rocky(new THREE.IcosahedronGeometry(0.55, 1), 0.3, 1.8), stone(), [px, 0.15, pz]);
  }
  palm(ctx, ILE.x + 4.6, ILE.z - 3.2, 0.3);
  palm(ctx, ILE.x + 5, ILE.z + 2.6, -0.25);
  palm(ctx, ILE.x - 1.2, ILE.z - 5.4, 0.15);
  // La cabane du vieux marin.
  put(ctx.still, box(3, 1.9, 2.4), wood(), [ILE.x + 1.6, 1, ILE.z + 3.9]);
  put(ctx.still, cone(2.7, 1.5, 4), paint('#c9a24a', { rough: 1 }), [ILE.x + 1.6, 2.7, ILE.z + 3.9], [0, Math.PI / 4, 0]);
  put(ctx.still, box(0.8, 1.3, 0.1), dark(), [ILE.x + 1.6, 0.65, ILE.z + 2.68]);
  // « tall » : la caméra ne passe pas non plus à travers la cabane.
  ctx.solids.push({ x: ILE.x + 1.6, z: ILE.z + 3.9, hw: 1.75, hd: 1.45, tall: 3.2 });
  put(ctx.still, box(1, 0.55, 0.7), paint('#7a4a22'), [ILE.x + 3, 0.36, ILE.z - 0.6]);
  put(ctx.still, box(1.02, 0.1, 0.72), gold(), [ILE.x + 3, 0.68, ILE.z - 0.6]);
  ctx.solids.push({ x: ILE.x + 3, z: ILE.z - 0.6, r: 0.6 });
  spot(ctx, ILE.x + 1.4, ILE.z - 0.6, 'Ouvrir le coffre de l’île', 'Ouvrir', (guest) => ctx.open('chest', guest, 'ile'), 1.3);
  ctx.points.ile = { x: PASSERELLE.x0 - 1.5, z }; // le pied de la passerelle
}

// ---------- 131. La grotte derrière la cascade ----------
function grotto(ctx) {
  const c = FETE.grotte;
  const r = rng(57);
  const rock = paint('#7d7590', { rough: 0.98 }), rock2 = paint('#655e78', { rough: 0.98 });
  const roof = group(ctx.root);
  // La falaise : un anneau de blocs, ouvert à l'est.
  for (let a = 0.42; a < Math.PI * 2 - 0.42; a += 0.21) {
    const x = c.x + Math.cos(a) * 9, z = c.z + Math.sin(a) * 9;
    for (let k = 0; k < 3; k++) {
      put(ctx.still, rocky(new THREE.IcosahedronGeometry(2.1 - k * 0.3, 2), 0.45, 1.4), k % 2 ? rock2 : rock, [x + (r() - 0.5), 1 + k * 2.2, z + (r() - 0.5)], [r() * 3, r() * 3, 0]);
    }
    ctx.solids.push({ x, z, r: 1.6, tall: 7 });
  }
  for (let i = 0; i < 34; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 8;
    put(roof, rocky(new THREE.IcosahedronGeometry(2.3, 2), 0.45, 1.4), i % 2 ? rock2 : rock, [c.x + Math.cos(a) * d, 6.6 + (1 - d / 8) * 1.6, c.z + Math.sin(a) * d], [r() * 3, r() * 3, 0], [1, 0.62, 1]);
  }
  disc(ctx, c.x, c.z, 8.4, paint('#4a4560', { rough: 1 }), 0.05);
  // La cascade, devant l'entrée : on la traverse.
  const flow = canvasTexture(64, 256, (g, w, h) => {
    g.fillStyle = 'rgba(150,215,240,0.55)';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.55})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 12 + r() * 42);
    }
  }, [2, 1]);
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 6.6), new THREE.MeshBasicMaterial({ map: flow, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false }));
  fall.position.set(c.x + 8.9, 3.3, c.z);
  fall.rotation.y = Math.PI / 2;
  ctx.moving.add(fall);
  for (const s of [-4.6, 4.6]) {
    put(ctx.still, rocky(new THREE.IcosahedronGeometry(2, 2), 0.45, 1.4), rock, [c.x + 8.6, 1.4, c.z + s]);
    put(ctx.still, rocky(new THREE.IcosahedronGeometry(1.7, 2), 0.45, 1.4), rock2, [c.x + 8.4, 4.2, c.z + s]);
    ctx.solids.push({ x: c.x + 8.6, z: c.z + s, r: 1.6, tall: 6 });
  }
  put(ctx.still, box(1.8, 1.2, 9), rock, [c.x + 8.7, 7.1, c.z]);
  disc(ctx, c.x + 11.6, c.z, 3, paint('#2f9ad6', { rough: 0.1, metal: 0.3 }), 0.05);
  // Les cristaux et le coffre.
  for (let i = 0; i < 26; i++) {
    const a = 0.6 + r() * (Math.PI * 2 - 1.2), d = 6 + r() * 1.4, h = 0.5 + r() * 1.3;
    put(ctx.still, cone(0.16 + r() * 0.2, h, 5), glow(['#66e0ff', '#c58bff', '#7dffb0'][i % 3], 0.9, 2.6), [c.x + Math.cos(a) * d, h / 2, c.z + Math.sin(a) * d], [r() * 0.5 - 0.25, 0, r() * 0.5 - 0.25]);
  }
  put(ctx.still, box(1.5, 0.8, 1), paint('#7a4a22'), [c.x - 4.4, 0.45, c.z]);
  put(ctx.still, box(1.55, 0.14, 1.05), gold(), [c.x - 4.4, 0.9, c.z]);
  ctx.solids.push({ x: c.x - 4.4, z: c.z, r: 0.8 });
  spot(ctx, c.x - 2.4, c.z, 'Ouvrir le coffre de la grotte', 'Ouvrir', (guest) => ctx.open('chest', guest, 'grotte'), 1.3);
  ctx.points.grotte = { x: c.x + 12, z: c.z }; // devant la cascade
  const wet = new Set();
  ctx.updaters.push((dt) => {
    flow.offset.y = (flow.offset.y + dt * 0.9) % 1;
    for (const { walk, guest } of ctx.walkers()) {
      const p = walk.pos, inside = Math.hypot(p.x - c.x, p.z - c.z) < 8.6;
      if (inside) walk.indoor = { pitch: 0.5, dist: 6, by: 'grotte' };
      else if (walk.indoor?.by === 'grotte') walk.indoor = null;
      const through = Math.abs(p.x - c.x - 8.9) < 0.9 && Math.abs(p.z - c.z) < 4;
      if (through && !wet.has(walk)) {
        ctx.effects.spray.emit?.(tmp.set(p.x, 1.6, p.z), new THREE.Vector3(0, 2, 0), '#dff6ff', 0.8);
        ctx.open('splash', guest);
      }
      through ? wet.add(walk) : wet.delete(walk);
    }
  });
  // Le toit s'efface pour qui est dedans.
  ctx.views.push((viewer) => (roof.visible = !(viewer && Math.hypot(viewer.walk.pos.x - c.x, viewer.walk.pos.z - c.z) < 10)));
}

function foamTexture(r) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 1024;
  const g = c.getContext('2d');
  for (let i = 0; i < 2600; i++) {
    const y = r() * c.height, lean = r() ** 2;
    const x = 12 + Math.sin(y * 0.021) * 6 + Math.sin(y * 0.067) * 4 + lean * 46;
    g.fillStyle = `rgba(245, 252, 255, ${(1 - lean) * (0.25 + r() * 0.6) * (0.55 + 0.45 * Math.sin(y * 0.013) ** 2)})`;
    g.beginPath();
    g.arc(x, y, 0.8 + r() * (3.2 - lean * 2), 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Une cage de water-polo, ouverte vers le milieu du terrain ; « back » : le côté du filet.
function polocage(ctx, x, z, back, team) {
  const W = 1.9, H = 1.45, D = 1.05, zb = z + back * D;
  const stripes = (from, to, n) => {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    for (let i = 0; i < n; i++) {
      const p = a.clone().lerp(b, i / n), q = a.clone().lerp(b, (i + 1) / n);
      beam(ctx.still, p.toArray(), q.toArray(), 0.1, paint(i % 2 ? '#fff7ef' : team, { rough: 0.3 }), 10);
    }
  };
  for (const s of [-1, 1]) {
    const px = x + s * W;
    // Un long flotteur sous chaque côté, arrondi aux deux bouts.
    put(ctx.still, cyl(0.26, 0.26, D + 0.3, 16), paint(team, { rough: 0.25 }), [px, 0.1, z + back * D / 2], [Math.PI / 2, 0, 0]);
    for (const end of [z - back * 0.15, zb + back * 0.15]) put(ctx.still, new THREE.SphereGeometry(0.26, 14, 10), paint('#ffd23f', { rough: 0.3 }), [px, 0.1, end]);
    stripes([px, 0.25, z], [px, H, z], 6);
    beam(ctx.still, [px, H, z], [px, 0.3, zb], 0.05, white(), 8);
    put(ctx.still, new THREE.SphereGeometry(0.16, 14, 10), gold(), [px, H + 0.02, z]);
    // Un fanion au sommet.
    put(ctx.still, cyl(0.02, 0.02, 0.6, 6), white(), [px, H + 0.45, z]);
    put(ctx.still, cone(0.16, 0.4, 3), paint(team), [px + s * 0.2, H + 0.62, z], [0, 0, s * -Math.PI / 2], [1, 1, 0.15]);
  }
  stripes([x - W, H, z], [x + W, H, z], 10);
  beam(ctx.still, [x - W, 0.3, zb], [x + W, 0.3, zb], 0.05, white(), 8);
  // Le filet : des mailles en losanges tendues sur le dos, puis deux joues.
  const points = [];
  const face = (at, nu, nv) => {
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const u = i / nu, v = j / nv, du = 1 / nu, dv = 1 / nv;
      points.push(at(u + du / 2, v), at(u + du, v + dv / 2), at(u + du, v + dv / 2), at(u + du / 2, v + dv), at(u + du / 2, v + dv), at(u, v + dv / 2), at(u, v + dv / 2), at(u + du / 2, v));
    }
  };
  face((u, v) => new THREE.Vector3(x - W + u * 2 * W, H - v * (H - 0.3), z + back * v * D), 16, 8);
  for (const s of [-1, 1]) face((u, v) => new THREE.Vector3(x + s * W, H + (0.3 - H) * u * (1 - v) - v * (H - 0.3), z + back * u * D * (1 - v)), 5, 6);
  ctx.root.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })));
}

// La mer : des vagues qui roulent vers le sable, des nageurs, des bouées, des ballons et un water-polo.
function seaLife(ctx, c) {
  const x0 = MER.x0, things = [], tmpA = new THREE.Vector3(), up = new THREE.Vector3(0, 2.4, 0);
  const push = (mesh, radius, box, y, phase = things.length * 1.7) => {
    const t = { mesh, radius, box, y, phase, vel: new THREE.Vector2(), home: mesh.position.clone() };
    things.push(t);
    return t;
  };
  // Les vagues : quatre crêtes d'écume irrégulières.
  const r = rng(63);
  const foam = foamTexture(r);
  const waves = [0, 1, 2, 3].map((i) => {
    const material = new THREE.MeshBasicMaterial({ map: foam, transparent: true, opacity: 0, depthWrite: false });
    const g = group(ctx.moving, x0, 0.1, MER.z);
    const crest = new THREE.Mesh(new THREE.PlaneGeometry(2.4, MER.half * 2 - 1).rotateX(-Math.PI / 2), material);
    if (i % 2) crest.scale.z = -1;
    crest.material.side = THREE.DoubleSide;
    g.add(crest);
    return { g, material, at: i / 4, hit: new WeakSet() };
  });
  // La ligne de bouées, au large.
  const buoys = [];
  for (let z = -MER.half + 4; z <= MER.half - 4; z += 5.5) {
    const b = group(ctx.moving, x0 + 15, 0.16, MER.z + z);
    put(b, new THREE.SphereGeometry(0.42, 14, 10), paint((z / 5.5) & 1 ? '#fff7ef' : '#e2475f', { rough: 0.35 }), [0, 0, 0]);
    put(b, cyl(0.04, 0.04, 0.5, 6), dark(), [0, 0.6, 0]);
    put(b, box(0.34, 0.2, 0.03), paint('#ffc531'), [0.19, 0.75, 0]);
    buoys.push(b);
  }
  // Des bouées gonflables et des ballons que l'on pousse en nageant.
  ['#ff5d97', '#ffc531', '#12b5a5', '#7c5cd6', '#ff7a45'].forEach((color, i) => {
    const ring = group(ctx.moving, x0 + 3 + (i % 3) * 3.4, 0.14, c.z - 30 + i * 6.5);
    put(ring, new THREE.TorusGeometry(0.72, 0.24, 10, 24).rotateX(Math.PI / 2), paint(color, { rough: 0.3 }), [0, 0, 0]);
    if (i === 1) { // le canard jaune
      put(ring, new THREE.SphereGeometry(0.3, 12, 10), paint('#ffc531'), [0.72, 0.42, 0]);
      put(ring, cone(0.1, 0.22, 8), paint('#ff7a45'), [1.06, 0.4, 0], [0, 0, -Math.PI / 2]);
    }
    push(ring, 0.95, [x0 + 1, x0 + 14, c.z - 40, c.z + 8], 0.14);
  });
  ['#3f7fd8', '#ff5d97', '#ffc531'].forEach((color, i) => {
    const ring = group(ctx.moving, x0 + 8 + (i % 2) * 4, 0.14, c.z + 60 + i * 14);
    put(ring, new THREE.TorusGeometry(0.72, 0.24, 10, 24).rotateX(Math.PI / 2), paint(color, { rough: 0.3 }), [0, 0, 0]);
    push(ring, 0.95, [x0 + 6, x0 + 14, c.z + 46, c.z + 100], 0.14);
  });
  for (let i = 0; i < 4; i++) {
    const ball = group(ctx.moving, x0 + 4 + i * 2.6, 0.4, c.z - 2 + (i % 2) * 4);
    for (let k = 0; k < 6; k++) put(ball, new THREE.SphereGeometry(0.4, 6, 10, (k / 6) * Math.PI * 2, Math.PI / 3), paint(k % 2 ? ['#e2475f', '#3f7fd8', '#2fae5f', '#ff7a45'][i] : '#fff7ef'), [0, 0, 0]);
    push(ball, 0.45, [x0 + 0.5, x0 + 14, c.z - 12, c.z + 10], 0.32).rolls = true;
  }
  // Le water-polo : deux cages flottantes et le ballon jaune.
  const px = x0 + 7, south = c.z + 16, north = c.z + 38, score = [0, 0];
  // Chaque équipe a sa cage : flotteurs, poteaux à bandes, cadre arrière, filet en losanges et fanions.
  for (const [z, back, team] of [[south, -1, '#2b6fd6'], [north, 1, '#e2475f']]) polocage(ctx, px, z, back, team);
  const polo = group(ctx.moving, px, 0.34, (south + north) / 2);
  put(polo, new THREE.SphereGeometry(0.42, 18, 14), paint('#ffd23f', { rough: 0.35 }), [0, 0, 0]);
  for (const rot of [[0, 0, 0], [Math.PI / 2, 0, 0]]) put(polo, new THREE.TorusGeometry(0.42, 0.018, 6, 36), dark(), [0, 0, 0], rot);
  const ball = push(polo, 0.5, [x0 + 0.5, x0 + 14, south - 1.4, north + 1.4], 0.34);
  ball.rolls = true;
  ctx.floats = things;
  // Des baigneurs qui nagent leurs longueurs.
  const swimmers = [0, 1, 2].map((i) => ({ who: actor(ctx.moving, x0 + 9 + i * 2.2, c.z - 34 + i * 5, 0, 1.05), at: r() * 40, x: x0 + 9 + i * 2.2, z: c.z - 34 + i * 5, speed: 0.9 + r() * 0.5 }));
  ctx.updaters.push((dt, time) => {
    const walkers = [...ctx.walkers()];
    for (const w of waves) {
      w.at = (w.at + dt * 0.075) % 1;
      const x = x0 + 17 - 17 * w.at;
      w.g.position.set(x, 0.09 + Math.sin(w.at * Math.PI) * 0.05, MER.z + Math.sin(time * 0.4 + w.at * 9) * 0.6);
      w.material.opacity = Math.sin(w.at * Math.PI) * 0.95;
      if (w.at < 0.02) w.hit = new WeakSet();
      for (const { walk } of walkers) {
        // Elle bouscule aussi celui qui a pied.
        if (walk.wading && Math.abs(walk.pos.x - x) < 0.8 && Math.abs(walk.pos.z - MER.z) < MER.half && !w.hit.has(walk)) {
          w.hit.add(walk);
          walk.waveHit(seaPower());
        }
        // La vague soulève le nageur qu'elle traverse.
        if (walk.stance?.kind === 'swim' && walk.pos.x > x0 - 0.5 && Math.abs(walk.pos.x - x) < 0.8 && !w.hit.has(walk)) {
          w.hit.add(walk);
          walk.stance.bob = 1;
          ctx.effects.spray.emit?.(tmpA.copy(walk.pos).setY(0.4), up, '#e9fbff', 0.6);
        }
      }
    }
    buoys.forEach((b, i) => { b.position.y = 0.16 + Math.sin(time * 1.9 + i) * 0.07; b.rotation.z = Math.sin(time * 1.4 + i * 2) * 0.16; });
    for (const t of things) {
      if (t.ridden) continue; // tenu en main, en vol ou occupé par quelqu'un
      const m = t.mesh;
      for (const { walk } of walkers) {
        const dx = m.position.x - walk.pos.x, dz = m.position.z - walk.pos.z, d = Math.hypot(dx, dz);
        // On s'approche sans chasser : seul un promeneur qui avance pousse.
        if (d < t.radius + 0.45 && d > 0.01 && walk.pos.y < 1 && Math.abs(walk.speed) + walk.vel.length() > 0.3) t.vel.set(dx / d, dz / d).multiplyScalar(2.2 + Math.abs(walk.speed) * 1.1);
      }
      const [ax, bx, az, bz] = t.box;
      m.position.x += t.vel.x * dt;
      m.position.z += t.vel.y * dt;
      if (m.position.x < ax || m.position.x > bx) t.vel.x = -t.vel.x * 0.6;
      if (m.position.z < az || m.position.z > bz) t.vel.y = -t.vel.y * 0.6;
      m.position.x = THREE.MathUtils.clamp(m.position.x, ax, bx);
      m.position.z = THREE.MathUtils.clamp(m.position.z, az, bz);
      m.position.y = t.y + Math.sin(time * 2.1 + t.phase) * 0.05;
      if (t.rolls) { m.rotation.x += t.vel.y * dt * 1.6; m.rotation.z -= t.vel.x * dt * 1.6; }
      else m.rotation.y += t.vel.length() * dt * 0.5;
      t.vel.multiplyScalar(Math.exp(-0.9 * dt));
    }
    // Un but : le ballon franchit la ligne entre les poteaux.
    const b = ball.mesh.position;
    if (!ball.ridden && b.x > x0 && Math.abs(b.x - px) < 1.75 && ((b.z < south - 0.15 && b.z > south - 2) || (b.z > north + 0.15 && b.z < north + 2))) {
      score[b.z < south ? 1 : 0]++;
      b.copy(ball.home);
      ball.box = ball.calm ?? ball.box;
      ball.vel.set(0, 0);
      const near = walkers.find((w) => Math.hypot(w.walk.pos.x - px, w.walk.pos.z - (south + north) / 2) < 24);
      if (near) ctx.open('polo', near.guest, score);
    }
    for (const s of swimmers) {
      // Aller et retour le long de la plage, couchés sur l'eau, les bras en moulinet.
      s.at += dt * s.speed;
      const go = s.at % 40, back = go > 20;
      const v = s.who, z = s.z + (back ? 40 - go : go) - 2;
      v.group.position.set(s.x, -0.72 + Math.sin(time * 3 + s.x) * 0.05, z);
      v.group.rotation.set(1.3, back ? Math.PI : 0, 0, 'YXZ');
      v.arms.forEach((arm, i) => arm.rotation.set(-time * 4 * s.speed + i * Math.PI, 0, (i ? 1 : -1) * 0.2));
      v.legs.forEach((leg, i) => (leg.rotation.x = Math.sin(time * 9 + i * Math.PI) * 0.4));
    }
  });
}

// ---------- 133. La plage ----------
function beach(ctx) {
  const c = FETE.plage, x0 = c.x - 15, z0 = c.z - 41, z1 = c.z + 41;
  patch(ctx, c.x - 4, c.z, 22, 82, sand(), 0.03);
  const wide = MER.x1 - MER.x0 + 1;
  // Le fond : du sable clair près du bord, puis le bleu. Les vagues (vagues.js) sont dessinées par-dessus.
  patch(ctx, MER.x0 + 7, MER.z, 20, MER.half * 2, sand(), 0.028);
  const sea = put(ctx.moving, new THREE.PlaneGeometry(wide - 16, MER.half * 2), water(), [MER.x0 + 15 + (wide - 16) / 2, 0.05, MER.z], [-Math.PI / 2, 0, 0]);
  sea.receiveShadow = false;
  // La grève, à droite : le sable continue derrière le mini-golf.
  for (const g of GREVE) patch(ctx, g.x, g.z, g.w, g.d, sand(), 0.032);
  // Le sable borde la baie de chaque côté : pas d'herbe qui trempe.
  for (const s of [-1, 1]) patch(ctx, (MER.x0 + MER.x1) / 2, MER.z + s * (MER.half + 1.7), MER.x1 - MER.x0, 3.6, sand(), 0.06);
  // Les passants restent sur le sable ; les promeneurs entrent dans la mer.
  for (let z = MER.z - MER.half + 1; z <= MER.z + MER.half; z += 1.4) ctx.solids.push({ x: c.x + 7.4, z, r: 0.75, shore: true });
  seaLife(ctx, c);
  bigWaves(ctx);
  waveDesk(ctx, c.x - 0.4, c.z - 6);
  // Neuf parasols, chacun avec son transat tourné vers la mer : on peut s'y allonger.
  for (let i = 0; i < 9; i++) {
    const x = c.x - 6 + (i % 3) * 3.6, z = z0 + 8 + i * 8.2;
    ctx.solids.push(...gear(ctx, ctx.still, 1, x + 0.3, z - 0.75, 0, i % 6, 0).solids);
    ctx.solids.push(...gear(ctx, ctx.still, 2, x + 1.3, z + 0.3, Math.PI / 2, i % 6, 0).solids);
  }
  // Au bout de la grève : trois parasols de plus, et deux palmiers.
  for (let i = 0; i < 3; i++) {
    const x = 162 + i * 6.5, z = 115.4;
    ctx.solids.push(...gear(ctx, ctx.still, 1, x + 0.3, z - 0.75, 0, (i + 3) % 6, 0).solids);
    ctx.solids.push(...gear(ctx, ctx.still, 2, x + 1.3, z + 0.3, Math.PI / 2, (i + 3) % 6, 0).solids);
  }
  palm(ctx, 160, 85, 0.2);
  palm(ctx, 160, 112, -0.25);
  beachLife(ctx, c);
  meetings(ctx);
  sunLounge(ctx);
  volleyball(ctx);
  sandContests(ctx);
  banner2(ctx, COURT.x - 7.4, COURT.z, 'Volley', '#e2475f', Math.PI / 2, 3.4);
  palm(ctx, x0 + 1.5, z0 + 4, 0.25);
  palm(ctx, x0 + 1.5, z1 - 4, -0.2);
  palm(ctx, x0 + 2.5, c.z + 9, 0.2);
  // La tour du sauveteur.
  const tx = c.x + 2, tz = c.z - 6;
  for (const sx of [-0.8, 0.8]) for (const sz of [-0.8, 0.8]) beam(ctx.still, [tx + sx * 1.4, 0, tz + sz * 1.4], [tx + sx, 2.8, tz + sz], 0.09, white(), 7);
  put(ctx.still, box(2.2, 0.2, 2.2), wood(), [tx, 2.85, tz]);
  put(ctx.still, box(1.6, 1.3, 1.6), paint('#e2475f'), [tx, 3.6, tz]);
  put(ctx.still, cone(1.5, 0.8, 4), white(), [tx, 4.65, tz], [0, Math.PI / 4, 0]);
  ctx.solids.push({ x: tx, z: tz, r: 1.6 });
  const ballGeo = group(ctx.moving, c.x - 7, 0.55, c.z - 14);
  for (let i = 0; i < 6; i++) put(ballGeo, new THREE.SphereGeometry(0.55, 6, 10, (i / 6) * Math.PI * 2, Math.PI / 3), paint(i % 2 ? '#e2475f' : '#fff7ef'), [0, 0, 0]);
  const vel = new THREE.Vector2();
  ctx.updaters.push((dt) => {
    for (const { walk } of ctx.walkers()) {
      const dx = ballGeo.position.x - walk.pos.x, dz = ballGeo.position.z - walk.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.95 && d > 0.01) vel.set(dx / d, dz / d).multiplyScalar(3 + Math.abs(walk.speed));
    }
    ballGeo.position.x = THREE.MathUtils.clamp(ballGeo.position.x + vel.x * dt, x0 + 1, c.x + 6);
    ballGeo.position.z = THREE.MathUtils.clamp(ballGeo.position.z + vel.y * dt, z0 + 1, z1 - 1);
    ballGeo.rotation.x += vel.y * dt * 1.6;
    ballGeo.rotation.z -= vel.x * dt * 1.6;
    vel.multiplyScalar(Math.exp(-1.2 * dt));
  });
  banner2(ctx, x0 - 0.5, c.z - 20, 'La Plage', '#1f9ad6', Math.PI / 2);
  ctx.points.plage = { x: x0 + 1, z: c.z - 16 };
}

// ---------- 134. Le marché gourmand : dix spécialités ----------
export const SPECIALITES = [
  ['gaufre', 'Gaufres', '#d8933a'], ['churros', 'Churros', '#c9772e'], ['glace', 'Glaces', '#ff7ab8'], ['crepes', 'Crêpes', '#e2475f'],
  ['barbe', 'Barbe à papa', '#d8476a'], ['pommes', 'Pommes d’amour', '#a8283c'], ['popcorn', 'Pop-corn', '#3f7fd8'], ['fraises', 'Fraises au chocolat', '#7a3f5a'],
  ['bretzel', 'Bretzels', '#8a5a2a'], ['limonade', 'Limonade', '#2fae5f'],
];
function market(ctx) {
  const c = FETE.marche;
  patch(ctx, c.x, c.z, 28, 18, paint('#c9b48f', { rough: 1 }), 0.03);
  SPECIALITES.forEach(([kind, name, color], i) => {
    const row = i < 5 ? 0 : 1, x = c.x - 10.4 + (i % 5) * 5.2, z = c.z + (row ? 6.2 : -6.2);
    const s = stall(ctx, x, z, row ? Math.PI : 0, { name, color, width: 3.8, keeper: i !== 3 });
    const taste = (guest) => ctx.open('taste', guest, kind);
    spot(ctx, s.x, s.z, `Goûter : ${name}`, 'Goûter', (guest) => (CARTES[kind] ? compose(ctx.park, guest, kind, () => taste(guest)) : (guest.take(kind), taste(guest))), 1.3);
    const turn = row ? -1 : 1, [ex, ez] = dressCounter(group(ctx.still, x, 0, z, row ? Math.PI : 0), kind, color, { w: 3.8, y: 1.15, z: 0.72, front: 1.2, wall: -0.9, crown: [0, 4.02, 1.05], side: i % 2 ? 1 : -1, slateAt: 0.18, closed: true });
    ctx.solids.push({ x: x + ex * turn, z: z + ez * turn, r: 0.45, h: 1.4 });
  });
  for (let k = 0; k < 2; k++) {
    for (const p of swag([c.x - 13, 4.2, c.z - 4 + k * 8], [c.x + 13, 4.2, c.z - 4 + k * 8], 30, 0.8)) ctx.bulbs.push(p);
    for (const sx of [-13, 13]) put(ctx.still, cyl(0.1, 0.12, 4.4, 8), dark(), [c.x + sx, 2.2, c.z - 4 + k * 8]);
  }
  for (const sx of [-6, 0, 6]) {
    put(ctx.still, cyl(0.85, 0.85, 0.08, 20), white(), [c.x + sx, 1, c.z]);
    put(ctx.still, cyl(0.08, 0.1, 1, 8), dark(), [c.x + sx, 0.5, c.z]);
    ctx.solids.push({ x: c.x + sx, z: c.z, r: 0.9, h: 1.1 });
  }
  banner2(ctx, c.x - 15.6, c.z, 'Le Marché Gourmand', '#e2475f', -Math.PI / 2, 6.4);
  ctx.points.marche = { x: c.x - 13.5, z: c.z };
}

// ---------- 135. La boutique de souvenirs ----------
function shop(ctx) {
  const c = FETE.boutique;
  const s = stall(ctx, c.x, c.z + 1, Math.PI, { name: 'Boutique Tourbillon', color: '#7c5cd6', width: 6.4 });
  for (let i = 0; i < 7; i++) {
    const x = c.x - 2.7 + i * 0.9;
    put(ctx.still, ball(0.26, 10, 8), paint(COLORS[i % 6]), [x, 2.1, c.z + 1.8]);
    put(ctx.still, ball(0.17, 10, 8), paint(COLORS[i % 6]), [x, 2.45, c.z + 1.8]);
    for (const e of [-0.11, 0.11]) put(ctx.still, ball(0.07), paint(COLORS[i % 6]), [x + e, 2.62, c.z + 1.8]);
    put(ctx.still, cone(0.2, 0.4, 8), paint(COLORS[(i + 2) % 6]), [x, 1.36, c.z + 0.3]);
  }
  spot(ctx, s.x, s.z, 'Boutique de souvenirs', 'Entrer', (guest) => ctx.open('shop', guest), 1.6);
  ctx.points.boutique = s;
}

// ---------- 132. La gare des excursions ----------
function station(ctx) {
  const c = FETE.station;
  patch(ctx, c.x, c.z, 8, 6, paint('#b7a893', { rough: 1 }), 0.03);
  for (let i = 0; i < 12; i++) put(ctx.still, box(0.3, 0.07, 1.6), wood(), [c.x - 3.6 + i * 0.66, 0.07, c.z + 1.9]);
  for (const s of [-0.55, 0.55]) put(ctx.still, box(8, 0.08, 0.1), dark(), [c.x, 0.14, c.z + 1.9 + s]);
  const train = group(ctx.moving, c.x, 0, c.z + 1.9);
  put(train, box(1.9, 0.9, 1.2), paint('#2fae5f'), [-0.6, 0.8, 0]);
  put(train, cyl(0.55, 0.55, 1.5, 16), paint('#e2475f'), [1.1, 0.95, 0], [0, 0, Math.PI / 2]);
  put(train, cyl(0.18, 0.26, 0.7, 10), dark(), [1.55, 1.7, 0]);
  put(train, box(1.2, 0.14, 1.35), paint('#ffb52e'), [-0.85, 1.9, 0]);
  for (const sx of [-1.35, -0.3, -1.35, -0.3]) put(train, cyl(0.05, 0.05, 0.7, 6), white(), [sx, 1.5, 0.55]);
  for (const sx of [-1.2, -0.1, 1.2]) for (const sz of [-0.66, 0.66]) put(train, cyl(0.3, 0.3, 0.14, 14), dark(), [sx, 0.36, sz], [Math.PI / 2, 0, 0]);
  ctx.solids.push({ x: c.x, z: c.z + 1.9, hw: 2.1, hd: 0.8 });
  banner2(ctx, c.x, c.z - 2.6, 'Gare des lointains', '#2fae5f', 0, 5.6);
  spot(ctx, c.x + 3.2, c.z - 0.6, 'Partir en excursion', 'Embarquer', (guest) => ctx.open('excursions', guest), 1.4);
  ctx.points.station = { x: c.x + 3.2, z: c.z - 0.6 };
}

// ---------- 136. La scène du concert ----------
function concert(ctx) {
  const c = FETE.concert, sz = c.z + 6;
  patch(ctx, c.x, c.z, 24, 19, paint('#6b5f7a', { rough: 1 }), 0.025);
  put(ctx.still, box(16, 1.1, 6), dark(), [c.x, 0.55, sz]);
  put(ctx.still, box(16.2, 0.12, 6.2), wood(), [c.x, 1.16, sz]);
  ctx.solids.push({ x: c.x, z: sz, hw: 8.1, hd: 3.1, tall: 8 });
  for (const sx of [-8, 8]) {
    put(ctx.still, box(0.4, 7, 0.4), stone(), [c.x + sx, 3.5, sz + 2.6]);
    put(ctx.still, box(1.6, 2.6, 1.2), dark(), [c.x + sx * 0.93, 2.5, sz - 2.3]);
    for (const y of [1.8, 2.9]) put(ctx.still, cyl(0.45, 0.45, 0.06, 18), paint('#55506a'), [c.x + sx * 0.93, y, sz - 2.93], [Math.PI / 2, 0, 0]);
  }
  put(ctx.still, box(16.4, 0.45, 0.45), stone(), [c.x, 7, sz + 2.6]);
  put(ctx.still, box(16, 5.6, 0.2), paint('#3a2a5e', { rough: 1 }), [c.x, 4, sz + 2.9]);
  const title = board('Scène des Lucioles', '#f0559d', 8, 1.5);
  title.position.set(c.x, 5.6, sz + 2.7);
  title.rotation.y = Math.PI;
  ctx.root.add(title);
  const lightsRow = Array.from({ length: 9 }, (_, i) => {
    const lamp = put(ctx.moving, cone(0.42, 0.7, 12), glow(COLORS[i % 6], 0.8, 3), [c.x - 7 + i * 1.75, 6.55, sz + 2.2]);
    return lamp;
  });
  const band = [-4.5, -1.5, 1.5, 4.5].map((sx, i) => {
    const v = actor(ctx.moving, c.x + sx, sz + (i % 3 === 0 ? -0.4 : 0.8), Math.PI, 1.05);
    v.group.position.y = 1.22;
    if (i === 0 || i === 3) put(v.group, box(0.28, 0.62, 0.1, 0.12), paint(COLORS[i]), [0, 0.95, 0.3], [0, 0, i ? -0.8 : 0.8]);
    if (i === 1) { put(v.group, cyl(0.42, 0.42, 0.4, 16), paint('#e2475f'), [0, 0.7, 0.55]); put(v.group, cyl(0.43, 0.43, 0.04, 16), white(), [0, 0.92, 0.55]); }
    if (i === 2) { beam(v.group, [0, 0, 0.42], [0, 1.45, 0.34], 0.025, dark(), 5); put(v.group, ball(0.08), dark(), [0, 1.5, 0.32]); }
    return v;
  });
  const crowd = [];
  const r = rng(362);
  for (let i = 0; i < 22; i++) {
    const x = c.x - 8 + (i % 8) * 2.3 + (r() - 0.5), z = c.z - 6.5 + Math.floor(i / 8) * 2.6 + (r() - 0.5) * 0.8;
    crowd.push(actor(ctx.moving, x, z, (r() - 0.5) * 0.4, 0.9 + r() * 0.2));
  }
  // Pendant le concert, les projecteurs de la rampe éclairent les musiciens.
  const beams = lightsRow.map((lamp, i) => {
    const light = new THREE.MeshBasicMaterial({ color: COLORS[i % 6], transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.95, 5.2, 14, 1, true).translate(0, -2.6, 0), light);
    ray.position.copy(lamp.position);
    ray.visible = false;
    ctx.moving.add(ray);
    return ray;
  });
  ctx.stage = { x: c.x, z: sz, y: 1.22, front: { x: c.x, z: c.z - 1 }, band, crowd, live: false };
  ctx.updaters.push((dt, time) => {
    const live = ctx.stage.live;
    const close = ctx.walkers().some(({ walk }) => Math.hypot(walk.pos.x - c.x, walk.pos.z - c.z) < 90);
    if (!close) return;
    band.forEach((v, i) => {
      v.group.position.y = 1.22;
      if (!live) return poses.stand(v);
      if (i === 1) poses.drum(v, time);
      else if (i === 2) poses.dance(v, time);
      else poses.hold(v);
      if (i === 2) v.group.position.y = 1.22 + Math.abs(Math.sin(time * 4)) * 0.1;
    });
    crowd.forEach((v, i) => {
      v.group.position.y = 0;
      if (!live) return void (i % 3 ? poses.stand(v) : poses.wave(v, time * 0.3));
      if (i % 3 === 0) poses.cheer(v, time);
      else if (i % 3 === 1) poses.clap(v, time);
      else poses.dance(v, time);
    });
    lightsRow.forEach((l, i) => (l.scale.setScalar(live ? 1 + Math.max(0, Math.sin(time * 7 + i * 1.4)) * 0.6 : 1)));
    beams.forEach((ray, i) => {
      ray.visible = live;
      if (live) ray.rotation.set(-0.34 + Math.sin(time * 1.3 + i) * 0.14, 0, Math.sin(time * 0.9 + i * 1.7) * 0.32);
    });
  });
  spot(ctx, c.x, c.z - 9.4, 'Concert et tombola', 'Regarder', (guest) => ctx.open('stage', guest), 1.6);
  ctx.points.concert = { x: c.x, z: c.z - 8 };
}

// ---------- 142. La salle d'arcade ----------
function arcade(ctx) {
  const c = FETE.arcade, wall = paint('#2e2458', { rough: 0.9 }), x0 = c.x - 8, x1 = c.x + 8, z0 = c.z - 6, z1 = c.z + 6;
  const roof = group(ctx.root);
  patch(ctx, c.x, c.z, 16, 12, paint('#1d1840', { rough: 1 }), 0.04);
  const wallAt = (x, z, w, d) => {
    put(ctx.still, box(w, 3.4, d), wall, [x, 1.7, z]);
    ctx.solids.push({ x, z, hw: w / 2, hd: d / 2, tall: 3.6 });
  };
  wallAt(c.x, z0, 16.4, 0.35);
  wallAt(x0, c.z, 0.35, 12);
  wallAt(x1, c.z, 0.35, 12);
  wallAt(x0 + 2.8, z1, 5.6, 0.35);
  wallAt(x1 - 2.8, z1, 5.6, 0.35);
  put(roof, box(16.8, 0.3, 12.6), paint('#4a3a8a'), [c.x, 3.55, c.z]);
  for (let i = 0; i < 9; i++) put(roof, ball(0.3), glow(COLORS[i % 6], 1, 2.8), [x0 + 0.8 + i * 1.8, 3.9, z1 + 0.2]);
  const sign = board('Arcade Rétro', '#8b4fc4', 6, 1.2);
  sign.position.set(c.x, 4.6, z1 + 0.35);
  roof.add(sign);
  const games = [['ver', 'Le Ver gourmand', '#2fae5f'], ['mur', 'Mur de bonbons', '#e2475f'], ['pluie', 'Pluie d’étoiles', '#3f7fd8']];
  games.forEach(([id, name, color], i) => {
    const x = c.x - 4.6 + i * 4.6, z = z0 + 0.95;
    put(ctx.still, box(1.5, 2.2, 0.9), paint(color), [x, 1.1, z]);
    put(ctx.still, box(1.6, 0.45, 1), dark(), [x, 2.42, z]);
    const art = canvasTexture(128, 128, (g) => {
      g.fillStyle = '#0d0a24';
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = color;
      if (i === 0) for (let k = 0; k < 9; k++) g.fillRect(20 + Math.min(k, 5) * 13, 64 - Math.max(0, k - 5) * 13, 11, 11);
      else if (i === 1) { for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) { g.fillStyle = COLORS[(a + b) % 6]; g.fillRect(10 + a * 18, 18 + b * 12, 16, 9); } g.fillStyle = '#fff'; g.fillRect(46, 108, 36, 8); }
      else for (let k = 0; k < 14; k++) { g.fillStyle = k % 4 ? '#ffd23a' : '#ffffff'; g.beginPath(); g.arc((k * 37) % 116 + 6, (k * 53) % 100 + 8, 5, 0, 7); g.fill(); }
    });
    const screen = flat(art, 1.15, 0.95);
    screen.position.set(x, 1.65, z + 0.47);
    ctx.root.add(screen);
    put(ctx.still, box(1.4, 0.12, 0.5), white(), [x, 1.05, z + 0.62], [0.2, 0, 0]);
    put(ctx.still, ball(0.09), paint('#e2475f'), [x - 0.35, 1.2, z + 0.65]);
    for (const b of [0.15, 0.4]) put(ctx.still, cyl(0.08, 0.08, 0.07, 12), gold(), [x + b, 1.14, z + 0.66]);
    ctx.solids.push({ x, z, hw: 0.8, hd: 0.6 });
    spot(ctx, x, z + 2.1, `Jouer : ${name}`, 'Jouer', (guest) => ctx.open('arcade', guest, id), 1.2);
  });
  ctx.views.push((viewer) => (roof.visible = !(viewer && viewer.walk.pos.x > x0 - 1 && viewer.walk.pos.x < x1 + 1 && viewer.walk.pos.z > z0 - 1 && viewer.walk.pos.z < z1 + 2)));
  ctx.updaters.push(() => {
    for (const { walk } of ctx.walkers()) {
      const p = walk.pos;
      if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) walk.indoor = { pitch: 0.85, dist: 7, by: 'arcade' };
      else if (walk.indoor?.by === 'arcade') walk.indoor = null;
    }
  });
  ctx.points.arcade = { x: c.x, z: z1 + 3 };
}

// ---------- 148. Le chantier de la prochaine attraction ----------
function worksite(ctx) {
  const c = FETE.travaux, x0 = c.x - 10, x1 = c.x + 10, z0 = c.z - 11, z1 = c.z + 11;
  patch(ctx, c.x, c.z, 20, 22, paint('#a58a66', { rough: 1 }), 0.02);
  const barrier = (ax, az, bx, bz) => {
    railing(ctx, ax, az, bx, bz, { height: 1.1, pair: paint('#ffb52e'), step: 2 });
  };
  barrier(x0, z0, x1, z0); barrier(x0, z1, x1, z1); barrier(x0, z0, x0, z1); barrier(x1, z0, x1, z1);
  // La future attraction : une spirale de rails à moitié posée.
  let prev = null;
  for (let i = 0; i <= 46; i++) {
    const a = i * 0.34, p = [c.x - 2 + Math.cos(a) * 4.6, 0.6 + i * 0.2, c.z + Math.sin(a) * 4.6];
    if (prev) beam(ctx.still, prev, p, 0.14, paint('#7c5cd6'), 7);
    if (i % 4 === 0) beam(ctx.still, [p[0], 0, p[2]], p, 0.11, stone(), 7);
    prev = p;
  }
  // La grue.
  const gx = c.x + 6.5, gz = c.z - 6;
  for (let y = 0; y < 16; y += 1.6) {
    for (const [sx, sz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) beam(ctx.still, [gx + sx, y, gz + sz], [gx + sx, y + 1.6, gz + sz], 0.07, paint('#ffb52e'), 5);
    beam(ctx.still, [gx - 0.5, y, gz + 0.5], [gx + 0.5, y + 1.6, gz + 0.5], 0.05, paint('#ffb52e'), 5);
  }
  const jib = group(ctx.moving, gx, 16.3, gz);
  put(jib, box(13, 0.4, 0.5), paint('#ffb52e'), [-4.6, 0, 0]);
  put(jib, box(1.6, 1.1, 1.1), dark(), [2.4, -0.2, 0]);
  const cable = put(jib, cyl(0.025, 0.025, 1, 5), dark(), [-9, -3, 0]);
  const load = put(jib, box(1.4, 0.3, 0.3), paint('#7c5cd6'), [-9, -6, 0]);
  ctx.updaters.push((dt, time) => {
    jib.rotation.y = Math.sin(time * 0.12) * 1.4;
    const drop = 6 + Math.sin(time * 0.31) * 3;
    cable.scale.y = drop;
    cable.position.y = -drop / 2;
    load.position.y = -drop;
  });
  const crew = [[-6, 5, 0.6], [1, 7, -2.3], [-7, -6, 1.8]].map(([sx, sz, ry]) => {
    const v = actor(ctx.moving, c.x + sx, c.z + sz, ry);
    put(v.group, new THREE.SphereGeometry(0.25, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint('#ffd23a'), [0, 1.68, 0]);
    return v;
  });
  ctx.updaters.push((dt, time) => crew.forEach((v, i) => (i === 2 ? poses.wave(v, time * 0.3) : poses.drum(v, time * 0.45))));
  banner2(ctx, x1 + 1.6, c.z, 'Bientôt : la Grande Spirale', '#7c4fc0', Math.PI / 2, 7);
  spot(ctx, x1 + 1.8, c.z + 5.2, 'Voir le chantier', 'Regarder', (guest) => ctx.open('worksite', guest), 1.4);
  ctx.points.travaux = { x: x1 + 3, z: c.z };
}

// ---------- 146. Les affiches du parc ----------
function posters(ctx) {
  const places = [[-4, 82.5, Math.PI], [-18, 66, 2.4], [20, 78, -2.6], [44, 8, -Math.PI / 2], [-44, 46, 0.9], [-66, -58, 1.57], [66, -84, 0.2], [-60, 104, 2.6]];
  places.forEach(([x, z, ry], i) => {
    const art = canvasTexture(256, 384, (g, w, h) => drawPoster(g, w, h, POSTERS[i % POSTERS.length]));
    const poster = flat(art, 1.6, 2.4);
    poster.position.set(x, 1.85, z);
    poster.rotation.y = ry;
    poster.translateZ(0.08);
    ctx.root.add(poster);
    put(ctx.still, box(1.8, 2.6, 0.12), dark(), [x, 1.85, z], [0, ry, 0]);
    put(ctx.still, cyl(0.09, 0.11, 0.7, 8), dark(), [x, 0.3, z]);
    ctx.solids.push({ x, z, r: 0.6 });
  });
}

// ---------- 143. Les figures du parc, chacune à sa place ----------
export const FIGURES = {
  rose: { name: 'Mamie Rose', role: 'la crêpière' },
  boulon: { name: 'Monsieur Boulon', role: 'le mécanicien' },
  lila: { name: 'Lila', role: 'la marchande de ballons' },
  moustache: { name: 'Capitaine Moustache', role: 'le passeur du lagon' },
};
function figures(ctx) {
  const marche = FETE.marche;
  const place = (id, x, z, ry, dress, at) => {
    const v = actor(ctx.moving, x, z, ry, 1.08);
    dress(v);
    ctx.solids.push({ x, z, r: 0.4 });
    spot(ctx, at.x, at.z, `Parler à ${FIGURES[id].name}`, 'Parler', (guest) => ctx.open('talk', guest, id), 1.3);
    ctx.updaters.push((dt, time) => poses.wave(v, time * 0.32 + id.length));
    ctx.points[id] = at;
  };
  // Mamie Rose tient le quatrième étal du marché.
  const rx = marche.x - 10.4 + 3 * 5.2;
  place('rose', rx, marche.z - 6.2, 0, (v) => {
    put(v.group, ball(0.13, 10, 8), white(), [0, 1.82, -0.05]);
    put(v.group, box(0.3, 0.45, 0.06), white(), [0, 0.95, 0.19]);
  }, { x: rx - 1.4, z: marche.z - 3.4 });
  place('boulon', FETE.travaux.x + 11.6, FETE.travaux.z - 5, Math.PI / 2, (v) => {
    put(v.group, new THREE.SphereGeometry(0.25, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), paint('#ffd23a'), [0, 1.68, 0]);
    put(v.group, box(0.1, 0.45, 0.06), stone(), [0.3, 0.8, 0.12]);
  }, { x: FETE.travaux.x + 13.2, z: FETE.travaux.z - 5 });
  place('lila', 40, 18, -Math.PI / 2, (v) => {
    for (let i = 0; i < 9; i++) {
      const x = 0.35 + Math.cos(i * 2.4) * 0.35, y = 2.5 + (i % 3) * 0.28, z = Math.sin(i * 2.4) * 0.35;
      beam(v.group, [0.3, 1, 0.1], [x, y, z], 0.006, white(), 4);
      put(v.group, ball(0.22, 10, 8), paint(COLORS[i % 6], { rough: 0.2 }), [x, y + 0.2, z], null, [1, 1.2, 1]);
    }
  }, { x: 38.4, z: 18 });
  place('moustache', 45.4, -9.6, -Math.PI / 2, (v) => {
    put(v.group, cyl(0.2, 0.24, 0.16, 14), dark(), [0, 1.82, 0]);
    put(v.group, box(0.3, 0.06, 0.1, 0.02), white(), [0, 1.49, 0.21]);
  }, { x: 43.8, z: -9.6 });
}

// ---------- 144. Les sept médaillons de la légende ----------
export const MEDAILLONS = ['grotte', 'ferme', 'plage', 'ile', 'labyrinthe', 'branches', 'arcade'];
function medals(ctx) {
  const lab = FETE.labyrinthe;
  const at = {
    grotte: [FETE.grotte.x - 1, 0, FETE.grotte.z - 5.6], ferme: [FETE.ferme.x + 7, 0, FETE.ferme.z + 4.2], plage: [FETE.plage.x - 12.5, 0, FETE.plage.z + 31],
    ile: [ILE.x - 1.5, 0, ILE.z + 4.6], labyrinthe: [lab.x + 9, 0, lab.z - 15.8], branches: [FETE.branches.x, 0, FETE.branches.z + 0.3], arcade: [FETE.arcade.x + 6, 0, FETE.arcade.z + 3],
  };
  ctx.medals = {};
  for (const id of MEDAILLONS) {
    const [x, y, z] = at[id];
    const coin = group(ctx.moving, x, y + 1, z);
    put(coin, cyl(0.34, 0.34, 0.08, 24), gold(), [0, 0, 0], [Math.PI / 2, 0, 0]);
    put(coin, ring(0.34, 0.04, 24), glow('#ffd23a', 1, 2.8), [0, 0, 0], [Math.PI / 2, 0, 0]);
    put(coin, ball(0.12), glow('#fff2b0', 1.2, 3), [0, 0, 0]);
    const s = spot(ctx, x, z, 'Ramasser le médaillon', 'Ramasser', (guest) => ctx.open('medal', guest, id), 1.1);
    if (y > 1) s.y = y + 0.06;
    ctx.updaters.push((dt, time) => (coin.rotation.y = time * 2));
    ctx.medals[id] = { coin, spot: s };
  }
}

// ---------- La colline aux constellations ----------
// Son observatoire est bâti avec les autres lieux de la promenade (js/envie/monde.js), qui donne sa place.
function stargazing(ctx) {
  const home = { x: -62, z: 86 };
  const gestes = {
    up: { label: 'Faire un vœu', run: (p) => { sound.star(); ctx.effects.confetti.burst(new THREE.Vector3(p.walk.pos.x, p.walk.pos.y + 2.4, p.walk.pos.z), 50, 4, 0.4, '#fff1a8'); } },
    down: { label: 'S’accroupir, les yeux au ciel', run: (p) => { squat(p.walk, 3); p.walk.camPitch = -0.9; } },
  };
  const sky = starry(ctx, { home, gestes: () => gestes });
  ctx.etoiles = sky;
  ctx.zones.push((p) => {
    if (p.guest.riding) return null;
    const at = p.walk.pos;
    return sky.playing(p) || (!p.walk.stance && !p.walk.course && at.y < 2 && Math.hypot(at.x - home.x, at.z - home.z) < 5.6) ? { place: sky.place(p) } : null;
  });
}

export function buildFete(park, world, effects) {
  const root = group(park.group), still = group(root), moving = group(root);
  const ctx = {
    park, world, effects, root, still, moving,
    solids: [], spots: [], updaters: [], views: [], zones: [], keepers: [], bulbs: [], points: {},
    // Le jeu branche ici ce qui se passe quand on agit dans un lieu.
    handler: null,
    open: (what, guest, data) => ctx.handler?.(what, guest, data),
    dark: [], // les lieux où la nuit tombe, pour certains réglages
    gloom: (guest) => ctx.dark.reduce((k, dark) => Math.max(k, dark(guest)), 0),
    walkers: () => park.guests.filter((g) => !g.riding && !g.walk.course).map((guest) => ({ walk: guest.walk, guest })),
  };
  entrance(ctx);
  island(ctx);
  grotto(ctx);
  farm(ctx);
  miniGolf(ctx);
  beach(ctx);
  sandPlay(ctx);
  market(ctx);
  shop(ctx);
  station(ctx);
  ropeCourse(ctx);
  maze(ctx);
  icePalace(ctx);
  ballPool(ctx);
  climbingWalls(ctx);
  trampolinePark(ctx);
  concert(ctx);
  arcade(ctx);
  worksite(ctx);
  posters(ctx);
  figures(ctx);
  medals(ctx);
  stargazing(ctx);
  glide(ctx);
  swimming(ctx);
  floating(ctx); // après la baignade : ses gestes passent devant
  // Ce que l'on promène à la main : la croix croque, lâche le ballon ou range.
  ctx.zones.push((p) => {
    const guest = p.guest, held = guest.held;
    if (!held?.keep) return null;
    if (held.kind === 'ballons') return { down: { label: 'Lâcher le ballon', run: () => guest.release() } };
    if (held.kind === 'boule') return { down: { label: 'Secouer', run: () => guest.bite() }, up: { label: 'Ranger', run: () => guest.release() } };
    return { down: { label: 'Croquer', run: () => guest.bite() }, up: { label: 'Jeter', run: () => guest.release() } };
  });
  lamps(ctx.still, ctx.bulbs);
  bakeByArea(ctx.still);
  ctx.update = (dt, time) => {
    ctx.keepers.forEach((v, i) => poses.wave(v, i % 3 ? 0 : time * 0.3));
    stepSquats(dt);
    for (const run of ctx.updaters) run(dt, time);
  };
  ctx.prepareView = (viewer) => { for (const view of ctx.views) view(viewer); };
  return ctx;
}
