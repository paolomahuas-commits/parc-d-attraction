// 51. L'atelier des grands huit : on enchaîne les éléments sur un plan, puis on monte à bord.
import { THREE, mat, mesh, settings, applyStyle, rng } from '../core.js';
import { sound } from '../audio.js';
import { Builder, FLAG, sample, frame } from '../track.js';
import { PLUS } from '../layout.js';
import { cloth, ball, cone, ring, beam, lamps, swag } from '../park/kit.js';
import { paint, box, cyl, put, group, bake, board, gold, white, dark, chrome, wood, stone, COLORS, neighbour, banner } from './outils.js';
import { trackRide, buildTrack } from './rail.js';
import { composeDrawing, makeSheet, empty, RELIEFS, FIGURES } from './dessin.js';

const GROUND = { x: 0, z: 2600 };
export const PIECES = {
  montee: { name: 'Montée', what: 'Monte de dix mètres', icon: 'M6 34 L18 34 C30 34 34 10 46 10 L58 10', add: (b) => b.straight(26, Math.min(10, 44 - b.pos.y), FLAG.LIFT) },
  descente: { name: 'Grande descente', what: 'On plonge !', icon: 'M6 6 L16 6 C32 6 32 36 48 36 L58 36', add: (b) => b.straight(30, -Math.min(14, b.pos.y - 2)) },
  gauche: { name: 'Virage à gauche', what: 'Tourne à gauche', icon: 'M46 38 L46 22 C46 12 38 10 28 10 L12 10 M20 3 L11 10 L20 17', add: (b) => b.turn(90, 16, 0, 40) },
  droite: { name: 'Virage à droite', what: 'Tourne à droite', icon: 'M18 38 L18 22 C18 12 26 10 36 10 L52 10 M44 3 L53 10 L44 17', add: (b) => b.turn(-90, 16, 0, 40) },
  bosses: { name: 'Bosses', what: 'Trois sauts de lapin', icon: 'M4 34 C10 34 10 12 17 12 C24 12 23 34 30 34 C37 34 36 18 43 18 C49 18 48 34 54 34 L60 34', add: (b) => b.camel(42, Math.min(5, 46 - b.pos.y), 3) },
  looping: { name: 'Looping', what: 'La tête en bas', icon: 'M4 36 L26 36 C50 36 50 4 32 4 C14 4 14 36 38 36 L60 36', add: (b) => b.loop(8, 5) },
  vrille: { name: 'Vrille', what: 'Un tour sur soi', icon: 'M4 22 C10 2 18 2 24 22 C30 42 38 42 44 22 C48 9 54 8 60 16', add: (b) => b.corkscrew(30, 3.2) },
  spirale: { name: 'Spirale', what: 'Un tour en descendant', icon: 'M32 22 C32 18 38 18 38 22 C38 30 24 30 24 20 C24 8 46 8 46 24 C46 40 16 40 14 22 C13 10 24 3 34 3', add: (b) => b.turn(360, 12, -Math.min(8, b.pos.y - 2), 50) },
  droit: { name: 'Ligne droite', what: 'Tout droit', icon: 'M6 22 L58 22 M50 15 L59 22 L50 29', add: (b) => b.straight(22, 0) },
};
const picture = (d) => `<svg viewBox="0 0 64 44" aria-hidden="true"><path d="${d}" /></svg>`;
const COLOURS = [['Cerise', '#e2475f', '#3f2a8e'], ['Lagon', '#17a8d8', '#0b3a5a'], ['Prairie', '#2fbf6a', '#0b4a3a'], ['Soleil', '#ffb52e', '#8a4a10'], ['Raisin', '#9a55d8', '#2a1a4a']];
const DEFAULT = ['descente', 'looping', 'gauche', 'bosses', 'gauche', 'vrille', 'droit', 'gauche'];

// Le retour tout seul : une grande courbe douce du dernier élément jusqu'au quai.
export function boucle(b) {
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
}

// La voie complète : le quai, la première montée, vos éléments, puis le retour tout seul.
export function compose(pieces) {
  const b = new Builder(GROUND.x, 2, GROUND.z, 90);
  b.mark('quai').straight(16, 0, FLAG.STATION).straight(40, 22, FLAG.LIFT).straight(6, 0);
  const parts = [];
  for (const id of pieces) {
    const from = b.pts.length - 1;
    PIECES[id]?.add(b);
    parts.push([from, b.pts.length - 1]);
  }
  boucle(b);
  const track = b.open();
  track.raw = b.pts.map((o) => o.p);
  track.parts = parts;
  return track;
}

export function buildWorkshop(ctx) {
  let pieces = [], colour = 0, hand = false; // « hand » : la voie est dessinée à main levée
  const draw = empty();
  try {
    const saved = JSON.parse(ctx.recall('huit') ?? 'null');
    if (saved?.pieces?.every((id) => PIECES[id])) (pieces = saved.pieces), (colour = saved.colour % COLOURS.length || 0);
    if (saved?.draw?.pts?.every((p) => p.length === 2 && p.every(Number.isFinite))) Object.assign(draw, { pts: saved.draw.pts.slice(0, 400), relief: RELIEFS[saved.draw.relief] ? saved.draw.relief : 0, figures: FIGURES[saved.draw.figures] ? saved.draw.figures : 1, seed: saved.draw.seed || 1 }), (hand = Boolean(saved.hand && draw.pts.length));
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

  const plan = () => (hand && draw.pts.length ? composeDrawing(GROUND, draw) : compose(pieces));
  let track = plan();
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
    sizes: [['mini', 0.7], ['petit', 0.85], ['normal', 1], ['grand', 1.2], ['géant', 1.35]], sizeTitle: 'Taille des wagons',
  });
  ride.built = true;

  // ---------- Le plan de travail ----------
  const panel = document.createElement('div');
  panel.id = 'atelier';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Atelier des grands huit');
  panel.innerHTML = `<div class="feuille">
    <header><h2>Votre grand huit</h2>
      <p class="modes"><button type="button" class="chip" data-do="assemble">Assembler des pièces</button><button type="button" class="chip" data-do="sketch">Dessiner à main levée</button></p>
      <p class="etapes"><span><b>1</b> Choisissez une pièce</span><span><b>2</b> Elle s’ajoute au bout, en jaune</span><span><b>3</b> Construisez et montez</span></p></header>
    <div class="corps">
      <div class="maquette"><canvas role="img" aria-label="La maquette de votre grand huit"></canvas><p class="dit" role="status"></p></div>
      <div class="palette"></div>
      <div class="planche"><p class="choix"><button type="button" class="chip" data-do="relief"></button><button type="button" class="chip" data-do="figures"></button></p></div>
    </div>
    <div class="ruban"><span class="titre"></span><ol class="suite"></ol></div>
    <footer><button type="button" class="chip" data-do="close">Fermer</button><button type="button" class="chip" data-do="undo">Retirer la dernière</button><button type="button" class="chip" data-do="random">Au hasard</button><button type="button" class="chip" data-do="clear">Tout effacer</button><button type="button" class="chip" data-do="colour">Couleur</button><strong class="resume"></strong><button type="button" class="chip big" data-do="ride">Construire et monter</button></footer>
  </div>`;
  document.body.append(panel);
  const canvas = panel.querySelector('canvas'), list = panel.querySelector('.suite'), palette = panel.querySelector('.palette'), says = panel.querySelector('.dit');
  const MOST = 18;
  const say = (text) => (says.textContent = text);
  const sheet = makeSheet(draw, (full) => {
    redraw();
    if (full) say('La feuille est pleine : construisez, ou retirez le dernier trait.');
    else if (draw.pts.length) say('Regardez la maquette : le relief et le retour se font tout seuls.');
  });
  panel.querySelector('.planche').prepend(sheet.canvas);
  for (const [id, piece] of Object.entries(PIECES)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'piece';
    b.dataset.piece = id;
    b.innerHTML = `${picture(piece.icon)}<strong>${piece.name}</strong><small>${piece.what}</small>`;
    b.addEventListener('click', () => {
      if (pieces.length >= MOST) return say('Le parcours est plein : retirez une pièce pour en ajouter une autre.');
      pieces.push(id);
      sound.note(4 + (pieces.length % 8), 0.12);
      redraw(pieces.length - 1);
      say(`${piece.name} : pièce n° ${pieces.length}, en jaune sur la maquette.`);
    });
    palette.append(b);
  }
  // La maquette en relief, qui tourne doucement, avec un petit train dessus.
  let fresh = -1, turning = 0.6, frame = 0, last = 0, run = 0;
  const paintModel = (time) => {
    // Le dessin suit la taille du cadre, et la finesse de l'écran.
    const W = canvas.clientWidth, H = canvas.clientHeight, fine = Math.min(2, devicePixelRatio || 1);
    if (!W || !H) return;
    if (canvas.width !== Math.round(W * fine) || canvas.height !== Math.round(H * fine)) (canvas.width = Math.round(W * fine)), (canvas.height = Math.round(H * fine));
    const g = canvas.getContext('2d');
    g.setTransform(fine, 0, 0, fine, 0, 0);
    const pts = track.raw;
    const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const top = Math.max(12, ...pts.map((p) => p.y));
    const reach = Math.max(30, ...pts.map((p) => Math.hypot(p.x - cx, p.z - cz)));
    const k = Math.min((W - 44) / (2 * reach), (H - 70) / (reach + top * 0.9));
    const cos = Math.cos(turning), sin = Math.sin(turning);
    const base = (H + top * 0.9 * k) / 2;
    const at = (x, y, z) => {
      const dx = x - cx, dz = z - cz;
      return [W / 2 + (dx * cos - dz * sin) * k, base + ((dx * sin + dz * cos) * 0.5 - y * 0.9) * k, dx * sin + dz * cos];
    };
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#8fd0ff');
    sky.addColorStop(1, '#e8f7ff');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    // La pelouse ronde sous le manège.
    g.fillStyle = '#6fbf5a';
    g.beginPath();
    g.ellipse(W / 2, base, (reach + 8) * k, (reach + 8) * k * 0.5, 0, 0, Math.PI * 2);
    g.fill();
    g.lineCap = g.lineJoin = 'round';
    const line = (a, b, color, width) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(b[0], b[1]);
      g.stroke();
    };
    const step = 4, segments = [];
    for (let i = 0; i < pts.length - 1; i += step) {
      const p = pts[i], q = pts[Math.min(pts.length - 1, i + step)];
      line(at(p.x, 0, p.z), at(q.x, 0, q.z), 'rgba(20, 60, 30, 0.25)', 5);
      const a = at(p.x, p.y, p.z), b = at(q.x, q.y, q.z);
      segments.push({ a, b, i, p, depth: a[2] + b[2] });
    }
    const [, rail, spine] = COLOURS[colour];
    const mark = track.parts[fresh >= 0 ? fresh : track.parts.length - 1];
    segments.sort((m, n) => m.depth - n.depth);
    for (const s of segments) {
      if ((s.i / step) % 7 === 0 && s.p.y > 1.5) line(s.a, at(s.p.x, 0, s.p.z), spine, 2);
      const isNew = mark && s.i >= mark[0] && s.i < mark[1];
      line(s.a, s.b, isNew ? '#ffd23f' : '#1d2150', isNew ? 11 : 7);
      line(s.a, s.b, isNew ? (Math.sin(time * 6) > 0 ? '#fff7c0' : '#ffb000') : rail, isNew ? 6 : 4);
    }
    // La gare.
    const gare = at(pts[0].x, pts[0].y, pts[0].z);
    g.fillStyle = '#1d2150';
    g.font = '800 17px Figtree, system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillRect(gare[0] - 28, gare[1] - 36, 56, 22);
    g.fillStyle = '#ffd23f';
    g.fillText('Gare', gare[0], gare[1] - 20);
    line([gare[0], gare[1] - 14, 0], gare, '#1d2150', 3);
    // Les wagons d'essai.
    for (let n = 0; n < 4; n++) {
      const i = Math.floor((((run - n * 2.2) % track.length) + track.length) % track.length / track.length * (track.N - 1));
      const p = track.P[i], c = at(p.x, p.y, p.z);
      g.fillStyle = n ? '#fff7ef' : '#ffc531';
      g.strokeStyle = '#1d2150';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(c[0], c[1] - 6, 7, 0, Math.PI * 2);
      g.fill();
      g.stroke();
    }
    g.textAlign = 'left';
    g.fillStyle = '#1d2150';
    g.fillText(`Sommet : ${Math.round(top)} m`, 14, 26);
  };
  const animate = (now) => {
    if (panel.hidden) return (frame = 0);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    turning += dt * 0.12;
    const at = track.P[Math.floor((run % track.length) / track.length * (track.N - 1))];
    run += dt * (10 + Math.max(0, 30 - (at?.y ?? 0)) * 0.9);
    paintModel(now / 1000);
    frame = requestAnimationFrame(animate);
  };
  const redraw = (added = -1) => {
    track = plan();
    fresh = added;
    panel.classList.toggle('libre', hand);
    for (const [name, on] of [['assemble', !hand], ['sketch', hand]]) panel.querySelector(`[data-do="${name}"]`).classList.toggle('on', on);
    panel.querySelector('[data-do="relief"]').textContent = `Relief : ${RELIEFS[draw.relief][0]}`;
    panel.querySelector('[data-do="figures"]').textContent = `Figures : ${FIGURES[draw.figures][0]}`;
    if (hand) sheet.paint();
    // Le ruban : la gare, vos pièces dans l'ordre, puis le retour.
    list.textContent = '';
    const end = (text) => {
      const li = document.createElement('li');
      li.className = 'bout';
      li.textContent = text;
      list.append(li);
    };
    end('Gare et montée');
    pieces.forEach((id, i) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.className = i === (added >= 0 ? added : pieces.length - 1) ? 'neuve' : '';
      b.innerHTML = `${picture(PIECES[id].icon)}<span>${i + 1}. ${PIECES[id].name}</span><i aria-hidden="true">✕</i>`;
      b.setAttribute('aria-label', `Retirer la pièce ${i + 1} : ${PIECES[id].name}`);
      b.addEventListener('click', () => {
        pieces.splice(i, 1);
        sound.note(2, 0.1);
        redraw();
        say(`${PIECES[id].name} retirée.`);
      });
      li.append(b);
      list.append(li);
    });
    end('Retour automatique');
    // La dernière pièce posée reste en vue.
    list.scrollLeft = list.scrollWidth;
    panel.querySelector('.titre').textContent = `Votre parcours : ${pieces.length} sur ${MOST}`;
    panel.querySelector('.resume').textContent = hand ? `${Math.round(track.length)} m de voie` : `${pieces.length} éléments, ${Math.round(track.length)} m de voie`;
    panel.querySelector('[data-do="colour"]').textContent = `Couleur : ${COLOURS[colour][0]}`;
    paintModel(performance.now() / 1000);
  };
  const actions = {
    close: () => workshop.close(),
    undo: () => (hand ? sheet.undo() : (pieces.pop(), redraw())),
    clear: () => (hand ? sheet.clear() : ((pieces = []), redraw())),
    assemble: () => ((hand = false), redraw(), say('Choisissez une pièce à droite. Touchez une pièce du ruban pour la retirer.')),
    sketch: () => ((hand = true), redraw(), say('Tracez la voie vue d’en haut : au doigt, à la souris ou au stick droit.')),
    relief: () => ((draw.relief = (draw.relief + 1) % RELIEFS.length), (draw.seed += 1), redraw()),
    figures: () => ((draw.figures = (draw.figures + 1) % FIGURES.length), redraw()),
    random: () => {
      if (hand) return sheet.random();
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
      ctx.store('huit', JSON.stringify({ pieces, colour, hand, draw }));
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
    get drawing() { return !panel.hidden && hand; },
    steer: (x, y, dt) => sheet.steer(x, y, dt),
    open(who) {
      this.who = who;
      panel.hidden = false;
      redraw();
      say(hand ? 'Tracez la voie vue d’en haut : au doigt, à la souris ou au stick droit.' : 'Choisissez une pièce à droite. Touchez une pièce du ruban pour la retirer.');
      last = 0;
      if (!frame) frame = requestAnimationFrame(animate);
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
