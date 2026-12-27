// Vos créations : un spectacle de feux d'artifice (280), une piste (281) et un stand à vos règles (282).
// Chacune se partage par un petit code, que l'on copie et que l'on colle : rien ne part tout seul.
import { THREE } from './core.js';
import { sound } from './audio.js';
import { Courses } from './park/courses.js';
import { GAMES } from './stands/index.js';
import { sharingAllowed } from './compte.js';

const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};
const next = (list, i, step = 1) => (i + step + list.length) % list.length;
// Le choix suivant quand l'ordre proposé n'est pas celui des numéros enregistrés.
const follow = (order, value) => order[(order.indexOf(value) + 1) % order.length];

// ---------- Les feux ----------
const SHAPES = [[0, 'Boule'], [1, 'Anneaux'], [2, 'Cœur'], [3, 'Pluie d’étincelles'], [4, 'Étoile'], [5, 'Votre prénom']];
const HUES = [['#ff4f8b', 'Rose'], ['#ffc531', 'Or'], ['#12d0bc', 'Turquoise'], ['#4aa8ff', 'Bleu'], ['#9b7bff', 'Violet'], ['#ff7a45', 'Orange'], ['#ffffff', 'Blanc']];
const HEIGHTS = [[18, 'Bas'], [26, 'Moyen'], [36, 'Haut'], [12, 'Très bas'], [48, 'Très haut']];
const BY_HEIGHT = [3, 0, 1, 2, 4];
const WAITS = [[0.2, 'aussitôt'], [0.6, 'après un instant'], [1, 'après 1 s'], [2, 'après 2 s'], [3, 'après 3 s']];
const STARTER = [[0, 0, 1, 0], [2, 1, 2, 2], [4, 2, 1, 2], [1, 3, 2, 2]];
const fireCode = (show) => `FEU-${show.map((b) => b.join('')).join('.')}`;
const readFire = (code) => {
  const m = /^FEU-((?:[0-5][0-6][0-4][0-4])(?:\.[0-5][0-6][0-4][0-4]){0,11})$/.exec(code.trim().toUpperCase());
  return m ? m[1].split('.').map((b) => [...b].map(Number)) : null;
};

// ---------- La piste ----------
const POINTS = 10;
const FEATURES = ['Rien', 'Bosses', 'Colline', 'Tremplin', 'Arche'];
const MARKS = ['', 'B', 'C', 'T', 'A'];
const PLAIN = { radius: [2, 3, 2, 1, 2, 3, 2, 1, 2, 2], feature: [0, 4, 0, 1, 0, 2, 0, 3, 0, 4] };
export const CUSTOM = { x: 2000, z: 2000 };
const trackCode = (t) => `PISTE-${t.radius.join('')}-${t.feature.join('')}`;
const readTrack = (code) => {
  const m = /^PISTE-([0-4]{10})-([0-4]{10})$/.exec(code.trim().toUpperCase());
  return m ? { radius: [...m[1]].map(Number), feature: [...m[2]].map(Number) } : null;
};
function trackDef(t) {
  const def = {
    id: 'perso', name: 'Ma piste', music: 'kermesse', ground: '#8ccf6a', road: ['#c9b8e8', '#ffffff'], side: '#6aa850', banner: '#8b4fc4',
    points: t.radius.map((r, i) => {
      const a = (i / POINTS) * Math.PI * 2;
      return [Math.sin(a) * (32 + r * 9), Math.cos(a) * (32 + r * 9)];
    }),
    bumps: [], hills: [], kicks: [], arches: [],
  };
  t.feature.forEach((f, i) => {
    const u = i / POINTS;
    if (f === 1) def.bumps.push([u + 0.01, 4, 4.5, 0.4]);
    else if (f === 2) def.hills.push([u, 30, 3]);
    else if (f === 3) def.kicks.push([u + 0.03, i % 2 ? 1.7 : -1.7, 0.8]);
    else if (f === 4) def.arches.push(u + 0.02);
  });
  return def;
}

// ---------- Le stand ----------
// Ce qu'il faut régler dans chaque jeu : le compteur et ce qu'il compte.
const COUNTERS = { chamboule: ['throws', 'balles'], basket: ['shots', 'ballons'], anneaux: ['throws', 'anneaux'], canards: ['time', 'secondes'], carabine: ['shots', 'bouchons'], flechettes: ['shots', 'fléchettes'], marteau: ['tries', 'coups'], taupes: ['time', 'secondes'], pince: ['tries', 'essais'] };
const TIMES = [15, 20, 30, 45, 60];
const TRIES = [1, 2, 3, 5, 8, 10, 15];
const GOALS = [1, 3, 5, 10, 50, 100, 200, 500, 1000, 2000, 3000];
const NAMES = ['Le stand à moi', 'Le défi maison', 'La baraque en folie', 'Le stand des champions', 'Chez nous', 'La pêche miracle'];
const PRIZES = ['un tour de grande roue', 'une crêpe', 'le choix du manège', 'un câlin', 'un jus de fruits', 'la gloire'];
const WINDS = ['Sans vent', 'Vent léger', 'Vent fort', 'Brise', 'Tempête'];
const BY_WIND = [0, 3, 1, 2, 4];
const BY_LEVEL = [3, 0, 1, 2, 4];
const WINDY = ['anneaux', 'carabine', 'flechettes']; // les seuls jeux que le vent dérange
const stallCode = (s) => `STAND-${[s.game, s.tries, s.goal, s.level, s.wind, s.name, s.prize].join('.')}`;
const readStall = (code) => {
  const m = /^STAND-(\d)\.(\d)\.(\d{1,2})\.([0-4])\.([0-4])\.([0-5])\.([0-5])$/.exec(code.trim().toUpperCase());
  if (!m) return null;
  const [game, tries, goal, level, wind, name, prize] = m.slice(1).map(Number);
  return tries < TRIES.length && goal < GOALS.length ? { game, tries, goal, level, wind, name, prize } : null;
};

export class Creations {
  // « api » : { show, close, toast, store, recall, scene, walk, players, fireworks, stands, app, setMode, goArea, areas }
  constructor(api) {
    this.api = api;
    const read = (key, fallback) => {
      try { return JSON.parse(api.recall(key)) ?? fallback; } catch { return fallback; }
    };
    this.fire = read('feux', STARTER);
    this.track = read('piste', PLAIN);
    this.stall = read('stand-perso', { game: 0, tries: 2, goal: 3, level: 0, wind: 0, name: 0, prize: 0 });
    this.point = 0;
    this.area = null;
    this.built = '';
  }

  show(title, text, items, extra = null) { this.api.show({ title, text, items, extra, keep: true }); }
  save(key, value) { this.api.store(key, JSON.stringify(value)); }

  home() {
    this.show('Mes créations', 'Composez, essayez, puis partagez un code avec vos proches.', [
      { label: 'Mon feu d’artifice', sub: `${this.fire.length} bouquets`, run: () => this.fireworks() },
      { label: 'Ma piste', sub: 'Dessiner, puis rouler', run: () => this.trackEditor() },
      { label: 'Mon stand', sub: NAMES[this.stall.name], run: () => this.stallEditor() },
    ]);
  }

  // Le code : à copier, ou à saisir.
  codes(title, code, accept, back) {
    const box = el('div', 'defi'), input = el('input');
    input.type = 'text';
    input.maxLength = 90;
    input.value = code;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', 'Code à copier ou à coller');
    input.addEventListener('keydown', (e) => e.stopPropagation());
    input.addEventListener('focus', () => input.select());
    box.append(input);
    if (!sharingAllowed()) return this.show(title, 'Le contrôle parental a désactivé le partage.', [{ label: 'Retour', run: back }]);
    this.show(title, 'Copiez ce code pour le donner, ou collez-en un autre puis « Utiliser ».', [
      {
        label: 'Copier', run: () => {
          const byHand = () => { input.focus(); input.select(); this.api.toast('Sélectionnez le code, puis copiez-le.'); };
          if (navigator.clipboard?.writeText) navigator.clipboard.writeText(input.value).then(() => this.api.toast('Code copié.'), byHand);
          else byHand();
        },
      },
      { label: 'Utiliser', run: () => (accept(input.value) ? back() : this.api.toast('Ce code n’est pas reconnu.')) },
      { label: 'Retour', run: back },
    ], box);
  }

  // ---------- 280. Le spectacle ----------
  describe(b) { return `${SHAPES[b[0]][1]} · ${HUES[b[1]][1]} · ${HEIGHTS[b[2]][1]}`; }
  fireworks() {
    this.show('Mon feu d’artifice', 'Chaque ligne est un bouquet. Appuyez pour le modifier.', [
      ...this.fire.map((b, i) => ({ label: `${i + 1}. ${this.describe(b)}`, sub: WAITS[b[3]][1], run: () => this.bouquet(i) })),
      { label: 'Ajouter un bouquet', disabled: this.fire.length >= 12, run: () => { this.fire = [...this.fire, [this.fire.length % 5, this.fire.length % 7, 1, 2]]; this.save('feux', this.fire); this.bouquet(this.fire.length - 1); } },
      { label: 'Lancer le spectacle', run: () => this.launch() },
      { label: 'Code à partager', run: () => this.codes('Code du spectacle', fireCode(this.fire), (c) => { const f = readFire(c); if (f) this.save('feux', (this.fire = f)); return f; }, () => this.fireworks()) },
      { label: 'Retour', run: () => this.home() },
    ]);
  }
  bouquet(i) {
    const b = this.fire[i];
    const turn = (at, list) => () => {
      this.fire = this.fire.map((q, k) => (k === i ? q.map((v, n) => (n === at ? next(list, v) : v)) : q));
      this.save('feux', this.fire);
      this.bouquet(i);
    };
    this.show(`Bouquet ${i + 1}`, this.describe(b), [
      { label: 'Forme', sub: SHAPES[b[0]][1], run: turn(0, SHAPES) },
      { label: 'Couleur', sub: HUES[b[1]][1], run: turn(1, HUES) },
      {
        label: 'Hauteur', sub: HEIGHTS[b[2]][1],
        run: () => {
          this.fire = this.fire.map((q, k) => (k === i ? q.map((v, n) => (n === 2 ? follow(BY_HEIGHT, v) : v)) : q));
          this.save('feux', this.fire);
          this.bouquet(i);
        },
      },
      { label: 'Départ', sub: WAITS[b[3]][1], run: turn(3, WAITS) },
      { label: 'Retirer ce bouquet', disabled: this.fire.length <= 1, run: () => { this.fire = this.fire.filter((_, k) => k !== i); this.save('feux', this.fire); this.fireworks(); } },
      { label: 'Retour', run: () => this.fireworks() },
    ]);
  }
  launch() {
    const { fireworks, app, walk } = this.api;
    this.api.close();
    if (app.mode !== 'walk') this.api.setMode('walk');
    const center = new THREE.Vector3(walk.pos.x + Math.sin(walk.facing) * 8, 0, walk.pos.z + Math.cos(walk.facing) * 8);
    let delay = 0.5;
    for (const [shape, hue, height, wait] of this.fire) {
      delay += WAITS[wait][0];
      fireworks.queue.push({ delay, center, shape, color: HUES[hue][0], target: HEIGHTS[height][0] });
    }
    fireworks.timeLeft = Math.max(fireworks.timeLeft, delay + 5);
    fireworks.aim.set(center.x, 0, center.z);
    walk.aimShow();
    sound.star();
    this.api.toast('Que le spectacle commence !');
  }

  // ---------- 281. La piste ----------
  drawTrack(canvas) {
    const g = canvas.getContext('2d'), w = canvas.width, mid = w / 2, scale = w / 160;
    const points = trackDef(this.track).points.map(([x, z]) => [mid + x * scale, mid + z * scale]);
    g.clearRect(0, 0, w, w);
    g.fillStyle = '#8ccf6a';
    g.beginPath();
    g.roundRect(0, 0, w, w, 24);
    g.fill();
    const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal');
    g.strokeStyle = '#c9b8e8';
    g.lineWidth = 7 * scale;
    g.lineJoin = 'round';
    g.beginPath();
    curve.getSpacedPoints(160).forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.closePath();
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 17px "Figtree", system-ui, sans-serif';
    points.forEach(([x, y], i) => {
      g.fillStyle = i === this.point ? '#ff4f8b' : '#1d2150';
      g.beginPath();
      g.arc(x, y, i === this.point ? 17 : 13, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffffff';
      g.fillText(MARKS[this.track.feature[i]] || String(i + 1), x, y + 1);
    });
    return points;
  }
  trackEditor() {
    const box = el('div', 'dessin'), canvas = el('canvas');
    canvas.width = canvas.height = 420;
    canvas.setAttribute('aria-label', 'Plan de votre piste vu du dessus');
    box.append(canvas);
    this.drawTrack(canvas);
    const change = (key, at, value) => {
      this.track = { ...this.track, [key]: this.track[key].map((v, i) => (i === at ? value : v)) };
      this.save('piste', this.track);
      this.trackEditor();
    };
    // Au doigt ou à la souris : on attrape un point et on le tire vers l'extérieur ou le centre.
    let held = -1;
    const where = (e) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height];
    };
    canvas.addEventListener('pointerdown', (e) => {
      const [x, y] = where(e), points = this.drawTrack(canvas);
      const gap = points.map(([px, py]) => Math.hypot(px - x, py - y));
      held = gap.indexOf(Math.min(...gap));
      if (gap[held] > 40) return (held = -1);
      this.point = held;
      canvas.setPointerCapture(e.pointerId);
      this.drawTrack(canvas);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (held < 0) return;
      const [x, y] = where(e), mid = canvas.width / 2;
      const radius = THREE.MathUtils.clamp(Math.round((Math.hypot(x - mid, y - mid) / (canvas.width / 160) - 32) / 9), 0, 4);
      if (radius === this.track.radius[held]) return;
      this.track = { ...this.track, radius: this.track.radius.map((v, i) => (i === held ? radius : v)) };
      this.drawTrack(canvas);
    });
    canvas.addEventListener('pointerup', () => {
      if (held < 0) return;
      held = -1;
      this.save('piste', this.track);
      this.trackEditor();
    });
    const i = this.point;
    this.show('Ma piste', 'Choisissez un point, éloignez-le ou rapprochez-le, et donnez-lui un élément. B : bosses, C : colline, T : tremplin, A : arche.', [
      { label: `Point ${i + 1}`, sub: 'Passer au suivant', run: () => { this.point = next(this.track.radius, i); this.trackEditor(); } },
      { label: 'Éloigner', disabled: this.track.radius[i] >= 4, run: () => change('radius', i, this.track.radius[i] + 1) },
      { label: 'Rapprocher', disabled: this.track.radius[i] <= 0, run: () => change('radius', i, this.track.radius[i] - 1) },
      { label: 'Élément', sub: FEATURES[this.track.feature[i]], run: () => change('feature', i, next(FEATURES, this.track.feature[i])) },
      { label: 'Au hasard', run: () => { const r = () => Math.floor(Math.random() * 5); this.save('piste', (this.track = { radius: Array.from({ length: POINTS }, r), feature: Array.from({ length: POINTS }, r) })); this.trackEditor(); } },
      { label: 'Rouler sur ma piste', run: () => this.drive() },
      { label: 'Code à partager', run: () => this.codes('Code de la piste', trackCode(this.track), (c) => { const t = readTrack(c); if (t) this.save('piste', (this.track = t)); return t; }, () => this.trackEditor()) },
      { label: 'Retour', run: () => this.home() },
    ], box);
  }
  drive() {
    const code = trackCode(this.track);
    this.api.close();
    this.api.goArea(() => {
      if (this.built !== code) {
        // La piste a changé : on démonte l'ancienne avant de bâtir la nouvelle.
        this.area?.group.removeFromParent();
        this.area?.group.traverse((o) => o.geometry?.dispose());
        this.area = new Courses(this.api.scene, { defs: [trackDef(this.track)], origin: CUSTOM, gate: false });
        this.area.id = 'perso';
        this.area.far = 1000;
        this.area.story = 'Votre piste. Pour revenir : « Retour à l’entrée », puis « Promenade ».';
        this.built = code;
      }
      return this.area;
    }, 'Préparation de votre piste…');
  }

  // ---------- 282. Le stand ----------
  rules() {
    const s = this.stall, game = GAMES[s.game] ?? GAMES[0], counter = COUNTERS[game.id];
    const count = counter?.[0] === 'time' ? TIMES[s.tries % TIMES.length] : TRIES[s.tries];
    return { game, counter, count, goal: GOALS[s.goal], level: s.level, wind: s.wind, name: NAMES[s.name], prize: PRIZES[s.prize] };
  }
  stallEditor() {
    const s = this.stall, r = this.rules();
    const turn = (key, list) => () => {
      this.stall = { ...this.stall, [key]: next(list, this.stall[key]) };
      this.save('stand-perso', this.stall);
      this.stallEditor();
    };
    const then = (key, order) => () => {
      this.stall = { ...this.stall, [key]: follow(order, this.stall[key]) };
      this.save('stand-perso', this.stall);
      this.stallEditor();
    };
    const text = `${r.name} : ${r.game.name}. Objectif ${r.goal} points${r.counter ? `, ${r.count} ${r.counter[1]}` : ''}. À gagner : ${r.prize}.`;
    this.show('Mon stand', text, [
      { label: 'Nom', sub: r.name, run: turn('name', NAMES) },
      { label: 'Jeu', sub: r.game.name, run: turn('game', GAMES.filter((g) => !g.together)) },
      ...(r.counter ? [{ label: r.counter[0] === 'time' ? 'Durée' : 'Nombre d’essais', sub: `${r.count} ${r.counter[1]}`, run: turn('tries', TRIES) }] : []),
      { label: 'Objectif', sub: `${r.goal} points`, run: turn('goal', GOALS) },
      { label: 'Difficulté', sub: ['Facile', 'Moyenne', 'Difficile', 'Très facile', 'Experte'][s.level], run: then('level', BY_LEVEL) },
      ...(WINDY.includes(r.game.id) ? [{ label: 'Vent', sub: WINDS[s.wind], run: then('wind', BY_WIND) }] : []),
      { label: 'Récompense', sub: r.prize, run: turn('prize', PRIZES) },
      { label: 'Jouer à mon stand', run: () => this.play() },
      { label: 'Code à partager', run: () => this.codes('Code du stand', stallCode(this.stall), (c) => { const t = readStall(c); if (t) this.save('stand-perso', (this.stall = t)); return t; }, () => this.stallEditor()) },
      { label: 'Retour', run: () => this.home() },
    ]);
  }
  play() {
    const { stands, app } = this.api;
    this.api.close();
    const rules = this.rules();
    if (app.mode !== 'stands') {
      app.rideFrom = null;
      this.api.setMode('stands');
    }
    stands.playCustom(rules);
  }
}
