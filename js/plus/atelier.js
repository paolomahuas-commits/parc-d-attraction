// 51. L'atelier des grands huit : on enchaîne les éléments sur un plan, puis on monte à bord.
import { THREE, mat, mesh, settings, applyStyle, rng } from '../core.js';
import { sound } from '../audio.js';
import { Builder, FLAG, sample, frame } from '../track.js';
import { PLUS } from '../layout.js';
import { cloth, ball, cone, ring, beam, lamps, swag } from '../park/kit.js';
import { paint, box, cyl, put, group, bake, board, gold, white, dark, chrome, wood, stone, COLORS, neighbour, banner } from './outils.js';
import { trackRide, buildTrack } from './rail.js';

const GROUND = { x: 0, z: 2600 };
export const PIECES = {
  montee: { name: 'Montée', add: (b) => b.straight(26, Math.min(10, 44 - b.pos.y), FLAG.LIFT) },
  descente: { name: 'Grande descente', add: (b) => b.straight(30, -Math.min(14, b.pos.y - 2)) },
  gauche: { name: 'Virage à gauche', add: (b) => b.turn(90, 16, 0, 40) },
  droite: { name: 'Virage à droite', add: (b) => b.turn(-90, 16, 0, 40) },
  bosses: { name: 'Bosses', add: (b) => b.camel(42, Math.min(5, 46 - b.pos.y), 3) },
  looping: { name: 'Looping', add: (b) => b.loop(8, 5) },
  vrille: { name: 'Vrille', add: (b) => b.corkscrew(30, 3.2) },
  spirale: { name: 'Spirale', add: (b) => b.turn(360, 12, -Math.min(8, b.pos.y - 2), 50) },
  droit: { name: 'Ligne droite', add: (b) => b.straight(22, 0) },
};
const COLOURS = [['Cerise', '#e2475f', '#3f2a8e'], ['Lagon', '#17a8d8', '#0b3a5a'], ['Prairie', '#2fbf6a', '#0b4a3a'], ['Soleil', '#ffb52e', '#8a4a10']];
const DEFAULT = ['descente', 'looping', 'gauche', 'bosses', 'gauche', 'vrille', 'droit', 'gauche'];

// La voie complète : le quai, la première montée, vos éléments, puis le retour tout seul.
export function compose(pieces) {
  const b = new Builder(GROUND.x, 2, GROUND.z, 90);
  b.mark('quai').straight(16, 0, FLAG.STATION).straight(40, 22, FLAG.LIFT).straight(6, 0);
  for (const id of pieces) PIECES[id]?.add(b);
  const start = b.p0.clone(), dir0 = new THREE.Vector3(1, 0, 0);
  const from = b.pos.clone(), dir = new THREE.Vector3(Math.sin(b.yaw), 0, Math.cos(b.yaw));
  const reach = Math.max(36, from.distanceTo(start) * 0.55);
  const curve = new THREE.CubicBezierCurve3(from, from.clone().addScaledVector(dir, reach), start.clone().addScaledVector(dir0, -reach), start);
  const steps = Math.ceil(curve.getLength() / 0.5);
  const UP = new THREE.Vector3(0, 1, 0);
  for (let i = 1; i <= steps; i++) {
    const u = i / steps;
    const p = curve.getPoint(u);
    p.y = THREE.MathUtils.lerp(from.y, start.y, THREE.MathUtils.smoothstep(u, 0, 0.92)) + Math.sin(Math.PI * u) ** 2 * 6;
    b.v = u > 0.82 ? 7 : 14;
    b.push(p, UP, u > 0.9 ? FLAG.BRAKE : FLAG.GLIDE);
  }
  return b.open();
}

export function buildWorkshop(ctx) {
  let pieces = [], colour = 0;
  try {
    const saved = JSON.parse(ctx.recall('huit') ?? 'null');
    if (saved?.pieces?.every((id) => PIECES[id])) (pieces = saved.pieces), (colour = saved.colour % COLOURS.length || 0);
  } catch { /* plan illisible : on repart du modèle */ }
  if (!pieces.length) pieces = [...DEFAULT];

  // ---------- La cabane de l'atelier, dans le parc ----------
  const still = group(ctx.still);
  const { x, z } = PLUS.atelier;
  put(still, box(6, 0.2, 4.4), wood(), [x, 0.1, z]);
  for (const [sx, sz] of [[-2.8, -2], [2.8, -2], [-2.8, 2], [2.8, 2]]) beam(still, [x + sx, 0, z + sz], [x + sx, 3, z + sz], 0.11, wood(), 8);
  put(still, box(6.8, 0.2, 5.2), cloth('#17a8d8', '#fff4e4', 18), [x, 3.15, z]);
  put(still, box(3.4, 0.14, 1.4), wood(), [x - 0.6, 1, z - 0.6]);
  for (const sx of [-2.1, 0.9]) beam(still, [x + sx, 0, z - 0.6], [x + sx, 1, z - 0.6], 0.07, wood(), 6);
  put(still, box(2.6, 0.02, 1.1), paint('#2f6fbf', { rough: 0.9 }), [x - 0.6, 1.09, z - 0.6]);
  // La maquette sur l'établi.
  const model = Array.from({ length: 30 }, (_, i) => {
    const a = (i / 30) * Math.PI * 2;
    return new THREE.Vector3(x - 0.6 + Math.sin(a) * 1.15, 1.4 + Math.sin(a * 3) * 0.22, z - 0.6 + Math.cos(a) * 0.45);
  });
  put(still, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(model, true), 90, 0.035, 5, true), paint('#e2475f', { rough: 0.3, metal: 0.6 }), [0, 0, 0]);
  for (let i = 0; i < 30; i += 3) beam(still, [model[i].x, 1.08, model[i].z], model[i].toArray(), 0.015, chrome(), 4);
  // 2. La guirlande du toit, sur les deux façades.
  for (const sz of [-2.66, 2.66]) ctx.bulbs.push(...swag([x - 3.4, 3.1, z + sz], [x + 3.4, 3.1, z + sz], 18, 0.3));
  const sign = board('L’Atelier des grands huit', '#17a8d8', 6, 1.2);
  sign.position.set(x, 3.95, z + 2.62);
  const back = sign.clone();
  back.position.z = z - 2.62;
  back.rotation.y = Math.PI;
  ctx.root.add(sign, back);
  ctx.solids.push({ x: x - 0.6, z: z - 0.6, hw: 1.8, hd: 0.8 });

  // ---------- Le terrain d'essai, à l'écart, où s'élève votre grand huit ----------
  const field = group(ctx.root);
  const bulbs = ctx.bulbs;
  let built = null;
  const build = (track) => {
    built?.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    built?.removeFromParent();
    built = group(field);
    const [, rail, spine] = COLOURS[colour];
    const box3 = new THREE.Box3().setFromPoints(track.P);
    const mid = box3.getCenter(new THREE.Vector3()), size = box3.getSize(new THREE.Vector3());
    const radius = Math.max(size.x, size.z) / 2 + 46;
    put(built, new THREE.CircleGeometry(radius, 72).rotateX(-Math.PI / 2), paint('#6fbf5a', { rough: 1 }), [mid.x, -0.05, mid.z]);
    const free = (px, pz, gap) => !track.P.some((p, i) => i % 3 === 0 && Math.abs(p.x - px) < gap && Math.abs(p.z - pz) < gap);
    buildTrack({ free: (px, pz) => true, solids: [] }, built, track, { rail, spine, tie: '#fff7ef', every: 8 });
    const r = rng(51);
    for (let i = 0; i < 150; i++) {
      const a = r() * Math.PI * 2, d = 12 + Math.sqrt(r()) * (radius - 14);
      const px = mid.x + Math.cos(a) * d, pz = mid.z + Math.sin(a) * d;
      if (!free(px, pz, 4)) continue;
      const h = 2.4 + r() * 3;
      put(built, cyl(0.18, 0.26, 1.2, 7), wood(), [px, 0.6, pz]);
      put(built, i % 2 ? cone(h * 0.36, h, 9) : new THREE.IcosahedronGeometry(h * 0.34, 1), paint(i % 3 ? '#2e8b57' : '#57b05a', { rough: 1 }), [px, i % 2 ? 1.2 + h / 2 : 1.2 + h * 0.28, pz]);
    }
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2, px = mid.x + Math.cos(a) * (radius - 6), pz = mid.z + Math.sin(a) * (radius - 6);
      beam(built, [px, 0, pz], [px, 7, pz], 0.14, white(), 6);
      put(built, box(2.2, 1.3, 0.08), paint(COLORS[i % 6], { rough: 0.8 }), [px + 1.1, 6.3, pz]);
    }
    const start = track.P[0];
    put(built, box(18, 1.2, 1.8), paint('#c98a50', { rough: 0.85 }), [start.x + 8, 0.6, start.z - 2]);
    bake(built, { cast: true });
    applyStyle(built);
  };

  let track = compose(pieces);
  build(track);
  const tracks = [track];
  const car = (g, n) => {
    const shape = group(g);
    const body = paint('#fff7ef', { rough: 0.3, metal: 0.3 }), edge = paint('#ffc531', { rough: 0.3, metal: 0.6 });
    put(shape, box(1.5, 0.42, 1.9, 0.18), body, [0, 0.3, 0]);
    put(shape, box(1.56, 0.1, 1.96, 0.04), edge, [0, 0.53, 0]);
    for (const s of [-0.36, 0.36]) put(shape, box(0.62, 0.8, 0.16, 0.07), body, [s, 0.98, -0.66]);
    if (!n) put(shape, ball(0.62), edge, [0, 0.36, 0.86], null, [1.15, 0.55, 0.95]);
    for (const sx of [-0.66, 0.66]) for (const sz of [-0.62, 0.62]) put(shape, cyl(0.15, 0.15, 0.12, 12).rotateZ(Math.PI / 2), dark(), [sx, 0.06, sz]);
    const mate = group(g);
    for (const s of n ? [-0.36, 0.36] : [0.36]) neighbour(mate, s, 0.64, -0.34);
    return { shape, mate, seat: [-0.36, 0.17, -0.34], seat2: [0.36, 0.17, -0.34] };
  };
  const spot = { x, z: z + 3.6 };
  const { ride } = trackRide(ctx, {
    id: 'atelier', name: 'Votre grand huit', track, tracks, stop: 7, spot, cars: 4, gap: 2.2, distance: 10, car, wait: 5, pitch0: 0.2,
  });
  ride.built = true;

  // ---------- Le plan de travail ----------
  const panel = document.createElement('div');
  panel.id = 'atelier';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Atelier des grands huit');
  panel.innerHTML = `<div class="feuille">
    <header><h2>Votre grand huit</h2><button type="button" class="chip" data-do="close">Fermer</button></header>
    <div class="corps"><canvas width="520" height="420"></canvas>
      <div class="cote"><p class="aide">Ajoutez des éléments : la gare, la première montée et le retour sont déjà prévus.</p>
        <div class="palette"></div>
        <p class="titre">Votre tracé</p><ol class="suite"></ol>
        <div class="outils"><button type="button" class="chip" data-do="undo">Retirer le dernier</button><button type="button" class="chip" data-do="random">Au hasard</button><button type="button" class="chip" data-do="clear">Tout effacer</button><button type="button" class="chip" data-do="colour">Couleur</button></div>
      </div>
    </div>
    <footer><strong class="resume"></strong><button type="button" class="chip big" data-do="ride">Construire et monter</button></footer>
  </div>`;
  document.body.append(panel);
  const canvas = panel.querySelector('canvas'), list = panel.querySelector('.suite'), palette = panel.querySelector('.palette');
  for (const [id, piece] of Object.entries(PIECES)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = piece.name;
    b.addEventListener('click', () => {
      if (pieces.length >= 18) return;
      pieces.push(id);
      sound.note(4 + (pieces.length % 8), 0.12);
      redraw();
    });
    palette.append(b);
  }
  // Le plan vu de dessus, et le profil en hauteur.
  const redraw = () => {
    track = compose(pieces);
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, 520, 420);
    g.fillStyle = '#1f4a7a';
    g.fillRect(0, 0, 520, 420);
    g.strokeStyle = '#ffffff22';
    g.lineWidth = 1;
    for (let i = 0; i <= 520; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 420); g.stroke(); }
    for (let i = 0; i <= 420; i += 26) { g.beginPath(); g.moveTo(0, i); g.lineTo(520, i); g.stroke(); }
    const xs = track.P.map((p) => p.x), zs = track.P.map((p) => p.z);
    const lx = Math.min(...xs), hx = Math.max(...xs), lz = Math.min(...zs), hz = Math.max(...zs);
    const k = Math.min(480 / Math.max(1, hx - lx), 270 / Math.max(1, hz - lz));
    const at = (p) => [260 + (p.x - (lx + hx) / 2) * k, 150 + (p.z - (lz + hz) / 2) * k];
    g.lineCap = g.lineJoin = 'round';
    for (let i = 1; i < track.N; i++) {
      g.strokeStyle = `hsl(${Math.max(0, 50 - track.P[i].y * 1.2)} 95% ${55 + track.P[i].y * 0.6}%)`;
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(...at(track.P[i - 1]));
      g.lineTo(...at(track.P[i]));
      g.stroke();
    }
    const [sx, sz] = at(track.P[0]);
    g.fillStyle = '#ffd23f';
    g.fillRect(sx - 7, sz - 7, 14, 14);
    const top = Math.max(...track.P.map((p) => p.y));
    g.strokeStyle = '#ffd23f';
    g.lineWidth = 3;
    g.beginPath();
    track.P.forEach((p, i) => (i ? g.lineTo : g.moveTo).call(g, 20 + (i / track.N) * 480, 402 - (p.y / Math.max(10, top)) * 92));
    g.stroke();
    g.fillStyle = '#ffffff';
    g.font = '700 14px Figtree, system-ui, sans-serif';
    g.fillText('Vu de dessus', 14, 22);
    g.fillText(`Hauteur (sommet : ${Math.round(top)} m)`, 14, 300);
    list.textContent = '';
    pieces.forEach((id) => {
      const li = document.createElement('li');
      li.textContent = PIECES[id].name;
      list.append(li);
    });
    panel.querySelector('.resume').textContent = `${pieces.length} éléments, ${Math.round(track.length)} m de voie`;
    panel.querySelector('[data-do="colour"]').textContent = `Couleur : ${COLOURS[colour][0]}`;
  };
  const actions = {
    close: () => workshop.close(),
    undo: () => (pieces.pop(), redraw()),
    clear: () => ((pieces = []), redraw()),
    random: () => {
      const ids = Object.keys(PIECES);
      pieces = Array.from({ length: 8 + Math.floor(Math.random() * 5) }, () => ids[Math.floor(Math.random() * ids.length)]);
      redraw();
    },
    colour: () => ((colour = (colour + 1) % COLOURS.length), redraw()),
    ride: () => {
      redraw();
      tracks[0] = track;
      ride.length = track.length;
      build(track);
      ctx.store('huit', JSON.stringify({ pieces, colour }));
      const who = workshop.who;
      workshop.close();
      ctx.events.board(who, ride);
    },
  };
  for (const b of panel.querySelectorAll('[data-do]')) b.addEventListener('click', () => actions[b.dataset.do]());

  const workshop = {
    who: null,
    selector: '#atelier button',
    get isOpen() { return !panel.hidden; },
    open(who) {
      this.who = who;
      panel.hidden = false;
      redraw();
      this.onOpen?.();
    },
    close() {
      panel.hidden = true;
      this.onClose?.();
    },
  };
  ctx.spots.push({ kind: 'use', verb: 'Dessiner', x, z: z + 3.6, r: 1.9, label: 'Atelier : construire un grand huit', use: (who) => workshop.open(who) });
  return workshop;
}
