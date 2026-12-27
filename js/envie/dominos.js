// Les ateliers de dominos : composer son parcours (192), trouver la pièce manquante (193) et monter une
// réaction en chaîne avec une bille, une bascule et un ballon (194).
import { THREE, mat, mesh } from '../core.js';
import { Layout } from '../dominoes.js';
import { sound } from '../audio.js';
import { PUZZLES } from './catalogue.js';
import { node } from './outils.js';

const W = 560, H = 420, PX = 20; // 20 pixels pour un mètre
const COLORS = [['arc', 'Arc-en-ciel'], ['rose', 'Rose et blanc'], ['mer', 'Bleus de la mer'], ['or', 'Or et rouge'], ['nuit', 'Violet et argent']];
const SIZES = [['petits', 0.7], ['moyens', 1], ['grands', 1.6], ['minuscules', 0.45], ['géants', 2.3]];
const BY_SIZE = [3, 0, 1, 2, 4]; // du plus petit au plus grand
const paint = (color, rough = 0.5, metal = 0) => mat(color, { rough, metal });
const clamp = THREE.MathUtils.clamp;

const hue = new THREE.Color();
function shade(id, u, i) {
  if (id === 'rose') return i % 6 < 4 ? '#ff4f8b' : '#fff4e0';
  if (id === 'mer') return `#${hue.setHSL(0.5 + ((u * 3) % 1) * 0.14, 0.75, 0.52).getHexString()}`;
  if (id === 'or') return i % 8 < 5 ? '#ffc531' : '#d8203a';
  if (id === 'nuit') return i % 6 < 3 ? '#7a3fd0' : '#d9def0';
  return `#${hue.setHSL((u * 1.2) % 1, 0.85, 0.55).getHexString()}`;
}

const EXAMPLES = [
  [[-12, 6], [-6, -6], [0, 6], [6, -6], [12, 6]],
  [[-11, 0], [-7, -7], [3, -8], [10, -2], [8, 6], [0, 8], [-5, 4], [-3, -2], [3, -2], [4, 2]],
  [[-12, -8], [12, -8], [12, -3], [-12, -3], [-12, 3], [12, 3], [12, 8], [-12, 8]],
];

// ---------- Les trois maillons de la machine ----------
// Chacun occupe quatre mètres : « build » le pose, « run » le joue de 0 à 1.
const LINKS = {
  bille: {
    name: 'La bille sur la rampe',
    build(g) {
      mesh(new THREE.BoxGeometry(3.25, 0.08, 0.6), paint('#d99a5b', 0.7), { parent: g, pos: [1.98, 0.52, 0], rot: [0, 0, -0.232] });
      for (const [x, h] of [[0.6, 0.8], [2, 0.5], [3.3, 0.18]]) mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 8), paint('#8a5630', 0.8), { parent: g, pos: [x, h / 2, 0] });
      const ball = mesh(new THREE.SphereGeometry(0.22, 22, 16), paint('#c8d4e8', 0.15, 0.9), { parent: g });
      return { ball };
    },
    run(m, p) {
      const k = Math.min(1, p / 0.85) ** 2;
      const end = clamp((p - 0.85) / 0.15, 0, 1);
      m.ball.position.set(0.5 + k * 2.95 + end * 0.3, 1.13 - k * 0.72 - end * 0.19, 0);
      m.ball.rotation.z = -m.ball.position.x * 4;
    },
  },
  bascule: {
    name: 'La bascule',
    build(g) {
      mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.7, 3).rotateX(Math.PI / 2), paint('#7c4fc0'), { parent: g, pos: [1.7, 0.16, 0], rot: [0, 0, Math.PI] });
      const plank = mesh(new THREE.BoxGeometry(2.8, 0.09, 0.5), paint('#ffc531'), { parent: g, pos: [1.7, 0.4, 0] });
      const ball = mesh(new THREE.SphereGeometry(0.2, 20, 14), paint('#e2475f', 0.3), { parent: g });
      return { plank, ball };
    },
    run(m, p) {
      const tip = clamp(p / 0.15, 0, 1), fly = clamp((p - 0.15) / 0.85, 0, 1);
      m.plank.rotation.z = -0.24 + tip * 0.48;
      m.ball.position.set(2.85 + fly * 1.05, 0.33 + Math.sin(fly * Math.PI) * 2.6 - (fly > 0 ? fly * 0.08 : 0), 0);
    },
  },
  ballon: {
    name: 'Le ballon et le poids',
    build(g) {
      for (const x of [1.3, 2.7]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 8), paint('#35457e'), { parent: g, pos: [x, 1.7, 0.45] });
      mesh(new THREE.BoxGeometry(1.6, 0.1, 0.1), paint('#35457e'), { parent: g, pos: [2, 3.4, 0.45] });
      mesh(new THREE.ConeGeometry(0.09, 0.4, 8).rotateX(Math.PI), paint('#cfd6e0', 0.2, 0.9), { parent: g, pos: [2, 3.15, 0] });
      const balloon = mesh(new THREE.SphereGeometry(0.42, 24, 18).scale(1, 1.18, 1), paint('#ff4f8b', 0.25), { parent: g });
      const string = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 5), paint('#fff4e0'), { parent: g });
      const weight = mesh(new THREE.SphereGeometry(0.2, 18, 12), paint('#3a3f55', 0.35, 0.8), { parent: g });
      return { balloon, string, weight, popped: false };
    },
    run(m, p, arena, g) {
      const up = clamp(p / 0.55, 0, 1), fall = clamp((p - 0.55) / 0.3, 0, 1), roll = clamp((p - 0.85) / 0.15, 0, 1);
      const y = 1.15 + up * up * 1.45;
      const popped = p >= 0.55;
      m.balloon.visible = m.string.visible = !popped;
      m.balloon.position.set(2, y, 0);
      m.string.position.set(2, y - 0.8, 0);
      m.weight.position.set(2 + roll * 1.8, popped ? (y - 1.1) * (1 - fall * fall) + 0.2 * fall * fall : y - 1.1, 0);
      if (popped && !m.popped) {
        sound.pop();
        arena.confetti.burst(g.localToWorld(new THREE.Vector3(2, 2.6, 0)), 130, 7, 0.9);
      }
      m.popped = popped;
    },
  },
};

const ORDER = Object.keys(LINKS);
// Les quatre files de la machine ; entre deux, quatre mètres pour le maillon.
const LINES = [
  [[-10, -4], [-3, -4]],
  [[1, -4], [6, -4], [8, -2], [8, 1]],
  [[8, 5], [6, 7], [1, 7]],
  [[-3, 7], [-7, 7], [-10, 5], [-9, 2], [-6, 1.6], [-4.6, 3.4]],
];
const PLACES = [[-3, -4, 1, 0], [8, 1, 0, 1], [1, 7, -1, 0]];

export class Ateliers {
  constructor(envie) {
    this.envie = envie;
    this.editor = null;
    this.draft = { points: [], color: 0, size: 1 };
  }

  get data() { return this.envie.data; }

  // Mettre un numéro sur la scène, puis le lancer.
  launch(def) {
    const { app, setMode, arena } = this.envie.game;
    this.envie.close();
    app.rideFrom = app.mode === 'walk' ? 'walk' : app.rideFrom;
    if (app.mode !== 'domino') setMode('domino');
    arena.play(def);
    arena.wait = 1.4;
  }

  // ---------- 192. Son parcours ----------
  trackShow(track) {
    const [color] = COLORS[track.color], [, h] = SIZES[track.size];
    return {
      id: 'perso', cat: 'grands', name: 'Mon parcours', info: 'Le tracé que vous avez dessiné.', pace: 1.1,
      build: () => {
        const L = new Layout();
        const line = L.path(track.points, { h, color: (u, i) => shade(color, u, i) });
        L.starts.push(line.first);
        return L;
      },
    };
  }

  addPoint(x, z) {
    const pts = this.draft.points;
    const last = pts[pts.length - 1];
    if (pts.length >= 24 || (last && Math.hypot(x - last[0], z - last[1]) < 2)) return;
    pts.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]);
    sound.note(6 + (pts.length % 10), 0.1);
    this.draw();
  }
  undo() {
    this.draft.points.pop();
    this.draw();
  }

  draw() {
    const e = this.editor;
    if (!e) return;
    const g = e.canvas.getContext('2d');
    g.fillStyle = '#1d2147';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(160,180,255,0.14)';
    g.lineWidth = 1;
    for (let x = 0; x <= W; x += 2 * PX) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 10; y <= H; y += 2 * PX) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const pts = this.draft.points;
    if (pts.length > 1) {
      // Les dominos tels qu'ils seront posés.
      const L = new Layout();
      L.path(pts, { h: SIZES[this.draft.size][1], color: (u, i) => shade(COLORS[this.draft.color][0], u, i) });
      for (const d of L.d) {
        g.save();
        g.translate(W / 2 + d.x * PX, H / 2 + d.z * PX);
        g.rotate(-d.yaw);
        g.fillStyle = d.color;
        g.fillRect(-d.h * PX * 0.25, -d.h * PX * 0.085, d.h * PX * 0.5, d.h * PX * 0.17);
        g.restore();
      }
    }
    pts.forEach(([x, z], i) => {
      g.fillStyle = i ? '#fff8f0' : '#3ce08a';
      g.beginPath();
      g.arc(W / 2 + x * PX, H / 2 + z * PX, i ? 4 : 7, 0, 7);
      g.fill();
    });
    g.strokeStyle = '#ffd23f';
    g.lineWidth = 2;
    const [cx, cy] = [W / 2 + e.at[0] * PX, H / 2 + e.at[1] * PX];
    g.beginPath(); g.arc(cx, cy, 9, 0, 7); g.moveTo(cx - 14, cy); g.lineTo(cx + 14, cy); g.moveTo(cx, cy - 14); g.lineTo(cx, cy + 14); g.stroke();
  }

  creator() {
    const canvas = node('canvas', 'envie-plan');
    canvas.width = W;
    canvas.height = H;
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', 'Plan du parcours : les flèches déplacent le repère, Entrée pose un point');
    const at = this.editor?.at ?? [0, 0];
    this.editor = { canvas, at };
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
      this.editor.at = [(x - W / 2) / PX, (y - H / 2) / PX];
      this.addPoint(...this.editor.at);
    });
    canvas.addEventListener('keydown', (e) => {
      const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (move) this.moveCursor(move[0], move[1]);
      else if (e.code === 'Enter' || e.code === 'Space') this.addPoint(...this.editor.at);
      else if (e.code === 'Backspace') this.undo();
      else return;
      e.preventDefault();
      e.stopPropagation();
    });
    const again = (change) => () => { change(); this.creator(); };
    const saved = this.data.myTracks ?? [];
    this.draw();
    this.envie.show('Mon parcours de dominos', 'Touchez le plan pour poser des points : la file passe par chacun. Manette : stick droit, puis RT pour poser et LT pour enlever.', [
      { label: 'Faire tomber', sub: 'Jouer ce tracé, dès deux points', run: () => this.playDraft() },
      { label: 'Enlever le dernier point', run: () => this.undo() },
      { label: 'Tout effacer', run: again(() => (this.draft.points = [])) },
      { label: 'Un tracé d’exemple', sub: 'Puis modifiez-le', run: again(() => (this.draft.points = EXAMPLES[(this.example = ((this.example ?? -1) + 1) % EXAMPLES.length)].map((p) => [...p]))) },
      { label: 'Couleurs', sub: COLORS[this.draft.color][1], run: again(() => (this.draft.color = (this.draft.color + 1) % COLORS.length)) },
      { label: 'Taille', sub: SIZES[this.draft.size][0], run: again(() => (this.draft.size = BY_SIZE[(BY_SIZE.indexOf(this.draft.size) + 1) % BY_SIZE.length])) },
      { label: 'Garder ce tracé', sub: `${saved.length} sur 3 gardés`, run: again(() => this.keep()) },
      ...saved.map((t, i) => ({ label: `Reprendre le tracé ${i + 1}`, sub: `${t.points.length} points`, run: again(() => (this.draft = structuredClone(t))) })),
      this.envie.back(() => this.home()),
    ], canvas);
  }

  moveCursor(dx, dz) {
    const at = this.editor.at;
    this.editor.at = [clamp(at[0] + dx, -13.5, 13.5), clamp(at[1] + dz, -10, 10)];
    this.draw();
  }

  keep() {
    if (this.draft.points.length < 2) return this.envie.game.toast('Posez au moins deux points sur le plan.');
    const list = (this.data.myTracks ??= []);
    list.unshift(structuredClone(this.draft));
    list.length = Math.min(3, list.length);
    this.envie.touch();
    this.envie.game.toast('Tracé gardé.');
  }

  playDraft() {
    if (this.draft.points.length < 2) return this.envie.game.toast('Posez au moins deux points sur le plan.');
    this.envie.add('parcours');
    this.launch(this.trackShow(structuredClone(this.draft)));
  }

  pad(p, gamepad) {
    const e = this.editor;
    if (!e || !e.canvas.isConnected) return false;
    if (gamepad.pressed.has('rt')) return this.addPoint(...e.at), true;
    if (gamepad.pressed.has('lt')) return this.undo(), true;
    if (Math.hypot(gamepad.rx, gamepad.ry) < 0.35) return false;
    this.moveCursor(gamepad.rx * 0.18, gamepad.ry * 0.18);
    return true;
  }

  // ---------- 193. Les énigmes ----------
  puzzles() {
    const solved = this.data.solved ?? {};
    this.envie.show('Énigmes de dominos', 'Il manque une pièce. Placez-la au bon endroit, ou la chaîne s’arrêtera.', [
      ...PUZZLES.map((p) => ({ label: p.name, sub: solved[p.id] ? 'Résolue' : 'À résoudre', run: () => this.puzzle(p) })),
      this.envie.back(() => this.home()),
    ]);
  }

  puzzle(def) {
    // L'ordre des propositions change à chaque essai.
    const order = [0, 1, 2].sort(() => Math.random() - 0.5);
    const canvas = node('canvas', 'envie-plan');
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('2d');
    g.fillStyle = '#1d2147';
    g.fillRect(0, 0, W, H);
    const all = [...def.before, ...def.after, ...def.choices];
    const xs = all.map((p) => p[0]), zs = all.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const k = Math.min(52, (W - 90) / (Math.max(...xs) - Math.min(...xs) + 1), (H - 90) / (Math.max(...zs) - Math.min(...zs) + 1));
    const at = (x, z) => [W / 2 + (x - cx) * k, H / 2 + (z - cz) * k];
    const domino = (x, z, yaw, color) => {
      const [px, py] = at(x, z);
      g.save();
      g.translate(px, py);
      g.rotate(-yaw);
      g.fillStyle = color;
      g.fillRect(-0.25 * k, -0.085 * k, 0.5 * k, 0.17 * k);
      g.restore();
    };
    for (const [line, color] of [[def.before, '#4aa8ff'], [def.after, '#9b7bff']]) {
      const L = new Layout();
      L.path(line, { h: 1, color });
      for (const d of L.d) domino(d.x, d.z, d.yaw, d.color);
    }
    const [sx, sy] = at(...def.before[0]);
    g.fillStyle = '#3ce08a';
    g.font = '700 18px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Départ', clamp(sx, 36, W - 36), sy - 22);
    order.forEach((c, i) => {
      const [px, py] = at(...def.choices[c]);
      g.fillStyle = 'rgba(255,210,63,0.9)';
      g.beginPath();
      g.arc(px, py, 14, 0, 7);
      g.fill();
      g.fillStyle = '#1d2147';
      g.fillText('ABC'[i], px, py + 1);
    });
    this.envie.show(def.name, 'Où poser la pièce manquante ?', [
      ...order.map((c, i) => ({ label: `Poser en ${'ABC'[i]}`, run: () => this.launch(this.puzzleShow(def, c)) })),
      this.envie.back(() => this.puzzles()),
    ], canvas);
  }

  puzzleShow(def, choice) {
    const right = choice === 0;
    let reported = false;
    return {
      id: 'enigme', cat: 'decouverte', name: def.name, info: 'La pièce est posée : regardons.', pace: 0.6,
      build: () => {
        const L = new Layout();
        const before = L.path(def.before, { h: 1, color: '#4aa8ff' });
        const [x, z] = def.choices[choice];
        const [bx, bz] = [L.d[before.last].x, L.d[before.last].z];
        const piece = L.add(x, z, Math.atan2(x - bx, z - bz), 1, '#ffc531');
        const after = L.path(def.after, { h: 1, color: '#9b7bff' });
        L.starts.push(before.first);
        // Un domino ne renverse que ce qu'il peut toucher.
        if (Math.hypot(x - bx, z - bz) <= 0.95) L.link(before.last, piece);
        if (Math.hypot(L.d[after.first].x - x, L.d[after.first].z - z) <= 0.95) L.link(piece, after.first);
        return L;
      },
      update: (dt, arena) => {
        if (reported || arena.state !== 'done') return;
        reported = true;
        if (!right) {
          this.envie.announce('La chaîne s’est arrêtée : essayez une autre place.');
        } else if (!(this.data.solved ??= {})[def.id]) {
          this.data.solved[def.id] = true;
          this.envie.add('énigmes');
          this.envie.announce('Énigme résolue !', true);
        } else this.envie.announce('Bravo, c’est toujours la bonne place.');
        const { app, arena: stage } = this.envie.game, mine = stage.show;
        this.envie.game.wait(3500, () => { if (app.mode === 'domino' && stage.custom === mine) this.puzzles(); });
      },
    };
  }

  // ---------- 194. La réaction en chaîne ----------
  get machine() { return (this.data.machine ??= [...ORDER]); }

  machineHome() {
    const chain = this.machine;
    this.envie.show('Réaction en chaîne', 'Quatre files de dominos, reliées par trois maillons de votre choix.', [
      { label: 'Lancer la machine', run: () => this.launch(this.machineShow([...chain])) },
      ...chain.map((id, i) => ({ label: `Maillon ${i + 1}`, sub: LINKS[id].name, run: () => { chain[i] = ORDER[(ORDER.indexOf(id) + 1) % ORDER.length]; this.envie.touch(); this.machineHome(); } })),
      this.envie.back(() => this.home()),
    ]);
  }

  machineShow(chain) {
    let parts = [], spans = [], counted = false, arenaNow = null;
    return {
      id: 'machine', cat: 'grands', name: 'La réaction en chaîne', info: 'Dominos, billes, bascules et ballons.', pace: 0.9,
      build: () => {
        const L = new Layout();
        const lines = LINES.map((points, i) => L.path(points, { h: 1, color: (u, k) => shade(COLORS[i][0], u, k) }));
        L.starts.push(lines[0].first);
        spans = [];
        for (let i = 0; i < 3; i++) {
          L.d[lines[i].last].delay = 1.5;
          L.link(lines[i].last, lines[i + 1].first);
          spans.push([lines[i].last, lines[i + 1].first]);
        }
        return L;
      },
      props: (group, arena) => {
        arenaNow = arena;
        parts = chain.map((id, i) => {
          const [x, z, dx, dz] = PLACES[i];
          const g = new THREE.Group();
          g.position.set(x, 0, z);
          g.rotation.y = Math.atan2(-dz, dx);
          group.add(g);
          const m = LINKS[id].build(g);
          LINKS[id].run(m, 0, arena, g);
          return { g, m, link: LINKS[id] };
        });
      },
      update: (dt, arena) => {
        const dom = arena.dominoes, at = dom.layout.at;
        const live = arena.state === 'falling' || arena.state === 'done';
        parts.forEach((part, i) => {
          const [from, to] = spans[i];
          const start = at[from] + 0.45, end = at[to];
          part.link.run(part.m, live ? clamp((dom.tau - start) / Math.max(0.3, end - start), 0, 1) : 0, arenaNow, part.g);
        });
        if (arena.state !== 'done') counted = false;
        else if (!counted) {
          counted = true;
          this.envie.add('machines');
        }
      },
    };
  }

  // ---------- L'écran ----------
  home() {
    this.editor = null;
    this.envie.show('Ateliers de dominos', 'Composez, réfléchissez, déclenchez.', [
      { label: 'Créer mon parcours', sub: 'Dessinez la file', run: () => this.creator() },
      { label: 'Énigmes', sub: 'Trouvez la pièce manquante', run: () => this.puzzles() },
      { label: 'Réaction en chaîne', sub: 'Billes, bascules et ballons', run: () => this.machineHome() },
      this.envie.back(),
    ]);
  }

  // Sorti des dominos, l'arène reprend son numéro ordinaire.
  update() {
    const { app, arena } = this.envie.game;
    if (app.mode !== 'domino' && arena.custom) arena.select(arena.index);
  }
}
