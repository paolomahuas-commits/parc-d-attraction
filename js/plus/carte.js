// La carte du parc : la petite, dans le coin, en trois styles au choix, et le grand plan avec la
// liste des manèges rangée par quartier. Elle sait aussi vous guider jusqu'à l'endroit choisi.
import { THREE } from '../core.js';
import { QUARTIERS, quartierAt, LAGOON, PLAZA_RADIUS, RIVER_POINTS, WORLD_RADIUS, MER, GREVE, FETE } from '../layout.js';
import { t as tr } from '../fete/langue.js';

export const MAP_STYLES = [['affiche', 'Affiche'], ['boussole', 'Boussole'], ['schema', 'Schéma'], ['non', 'Aucune']];
const INK = '#1d2150', PAPER = '#fff8ee';
const ZOOMS = [1, 2, 4], SPAN = (WORLD_RADIUS + 8) * 2, SIZE = 900;

// ---------- Les petits dessins (dans un carré de -10 à 10) ----------
const line = (g, pts, close) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const ICONS = {
  roue(g) { g.beginPath(); g.arc(0, -1, 7, 0, Math.PI * 2); g.stroke(); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; line(g, [[Math.cos(a) * -7, -1 - Math.sin(a) * 7], [Math.cos(a) * 7, -1 + Math.sin(a) * 7]]); g.stroke(); } line(g, [[-4, 9], [0, -1], [4, 9]]); g.stroke(); },
  huit(g) { g.beginPath(); g.moveTo(-9, 7); g.bezierCurveTo(-6, -10, -1, -9, 1, 1); g.arc(4, 1, 3, Math.PI, Math.PI * 3); g.moveTo(7, 1); g.lineTo(9, 7); g.stroke(); },
  fantome(g) { g.beginPath(); g.moveTo(-6, 8); g.lineTo(-6, -2); g.arc(0, -2, 6, Math.PI, 0); g.lineTo(6, 8); g.lineTo(3, 5); g.lineTo(0, 8); g.lineTo(-3, 5); g.closePath(); g.fill(); g.fillStyle = g.back; dot(g, -2.2, -2, 1.4); dot(g, 2.2, -2, 1.4); },
  maison(g) { line(g, [[-8, 0], [0, -8], [8, 0], [5, 0], [5, 8], [-5, 8], [-5, 0]], true); g.fill(); g.fillStyle = g.back; g.fillRect(-1.5, 2, 3, 6); },
  miroir(g) { line(g, [[0, -9], [6, -3], [6, 9], [-6, 9], [-6, -3]], true); g.stroke(); line(g, [[-2, 4], [3, -2]]); g.stroke(); },
  eau(g) { for (const y of [-3, 3]) { g.beginPath(); g.moveTo(-9, y); g.quadraticCurveTo(-4.5, y - 5, 0, y); g.quadraticCurveTo(4.5, y + 5, 9, y); g.stroke(); } },
  toboggan(g) { g.beginPath(); g.moveTo(-6, -8); g.lineTo(-6, 8); g.moveTo(-6, -8); g.bezierCurveTo(2, -8, -1, 6, 9, 6); g.stroke(); },
  tour(g) { g.fillRect(-1.5, -8, 3, 16); g.fillRect(-6, -1, 12, 3); g.fillRect(-5, 7, 10, 2); },
  saut(g) { line(g, [[-7, -8], [3, -8]]); g.stroke(); line(g, [[2, -8], [-1, -4], [3, -1], [0, 3]]); g.stroke(); dot(g, 0, 6, 3); },
  vent(g) { for (const [y, l] of [[-5, 6], [0, 9], [5, 4]]) { g.beginPath(); g.moveTo(-9, y); g.lineTo(l - 3, y); g.arc(l - 3, y - 2.2, 2.2, Math.PI / 2, -Math.PI, true); g.stroke(); } },
  cable(g) { line(g, [[-9, -8], [9, 6]]); g.stroke(); line(g, [[0, -1], [0, 3]]); g.stroke(); dot(g, 0, 5.5, 2.8); },
  auto(g) { g.beginPath(); g.roundRect(-9, -2, 18, 7, 3); g.fill(); line(g, [[-4, -2], [-2, -7], [4, -7], [6, -2]]); g.stroke(); dot(g, -5, 6, 2.6); dot(g, 5, 6, 2.6); },
  cible(g) { for (const r of [8, 4.5]) { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); } dot(g, 0, 0, 1.6); },
  carrousel(g) { line(g, [[-9, -2], [0, -9], [9, -2]], true); g.fill(); for (const x of [-6, 0, 6]) { line(g, [[x, -2], [x, 8]]); g.stroke(); } g.fillRect(-8, 7, 16, 2); },
  pieuvre(g) { g.beginPath(); g.arc(0, -2, 5, Math.PI, 0); g.fill(); for (const x of [-4, 0, 4]) { g.beginPath(); g.moveTo(x, -2); g.quadraticCurveTo(x * 2.6, 4, x * 1.6, 9); g.stroke(); } },
  tasse(g) { g.beginPath(); g.moveTo(-7, -4); g.lineTo(5, -4); g.quadraticCurveTo(5, 7, -1, 7); g.quadraticCurveTo(-7, 7, -7, -4); g.fill(); g.beginPath(); g.arc(6, 0, 3, -1.2, 1.6); g.stroke(); },
  stand(g) { line(g, [[-9, -3], [-6, -8], [6, -8], [9, -3]], true); g.fill(); line(g, [[-7, -3], [-7, 8], [7, 8], [7, -3]]); g.stroke(); },
  ballon(g) { g.beginPath(); g.ellipse(0, -3, 6, 7, 0, 0, Math.PI * 2); g.fill(); line(g, [[-3, 3], [-2, 6], [2, 6], [3, 3]]); g.stroke(); g.fillRect(-2.5, 6, 5, 3); },
  skate(g) { g.beginPath(); g.moveTo(-9, -4); g.quadraticCurveTo(-7, 2, 0, 2); g.quadraticCurveTo(7, 2, 9, -4); g.stroke(); dot(g, -4, 6, 2); dot(g, 4, 6, 2); },
  etoile(g) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 4 : 9; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); },
};

// Le genre de chaque lieu : une couleur, la même sur la petite carte, le grand plan et la légende.
// Le dessin de la pastille, lui, reste propre au manège.
export const GENRES = [
  { id: 'manege', name: 'Manèges', one: 'Manège', color: '#d9338a', icon: 'carrousel', ids: [] },
  { id: 'sensation', name: 'Sensations', one: 'Sensations', color: '#d94a1c', icon: 'huit', ids: ['toboggan', 'pirate', 'chute', 'pieuvre', 'mine', 'grand', 'faucon', 'atelier', 'tyrolienne', 'elastique', 'catapulte', 'soufflerie', 'fantome', 'manoir'] },
  { id: 'eau', name: 'Jeux d’eau', one: 'Jeu d’eau', color: '#1577c8', icon: 'eau', ids: ['rafting', 'aquagliss', 'plage'] },
  { id: 'jeu', name: 'Jeux et défis', one: 'Jeu et défi', color: '#a86f00', icon: 'cible', ids: ['pistes', 'skate', 'branches', 'labyrinthe', 'balles', 'escalade', 'trampolines', 'arcade', 'cibles', 'golf'] },
  { id: 'visite', name: 'Visites et boutiques', one: 'Visite', color: '#1f8454', icon: 'maison', ids: ['voyages', 'merveilles', 'glaces', 'ticket', 'boutique', 'station', 'ferme', 'travaux', 'marche', 'concert'] },
];
const genreOf = (p) => GENRES.find((g) => g.id === p.genre) ?? (p.icon === 'stand' ? GENRES[3] : GENRES.find((g) => g.ids.includes(p.id)) ?? GENRES[0]);
// La petite carte montre ce qu'il y a à moins de « AUTOUR » mètres.
const AUTOUR = 78;

// Une pastille ronde avec son dessin.
export function pin(g, x, y, r, color, icon, back = PAPER) {
  g.save();
  g.translate(x, y);
  g.fillStyle = back;
  dot(g, 0, 0, r + Math.max(1, r * 0.18));
  g.fillStyle = color;
  dot(g, 0, 0, r);
  g.scale(r / 13, r / 13);
  g.fillStyle = g.strokeStyle = back;
  g.back = color;
  g.lineWidth = 2.1;
  g.lineCap = g.lineJoin = 'round';
  ICONS[icon]?.(g);
  g.restore();
}

// Le fond du plan : les quartiers en aplats, l'eau, les allées. « k » pixels par mètre.
function background(k, routes, cycle) {
  const size = Math.ceil(SPAN * k);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.translate(size / 2, size / 2);
  g.scale(k, k);
  drawGround(g, routes, cycle);
  return { canvas: c, k, size };
}

// Le même fond, tracé en mètres : net à tous les grossissements du grand plan.
function drawGround(g, routes, cycle) {
  g.fillStyle = '#d6e8b6';
  g.beginPath();
  g.arc(0, 0, WORLD_RADIUS + 6, 0, Math.PI * 2);
  g.fill();
  for (const q of QUARTIERS) {
    g.fillStyle = `${q.color}55`;
    g.beginPath();
    if (q.r) g.arc(q.x, q.z, q.r, 0, Math.PI * 2);
    else g.roundRect(q.x - q.w / 2, q.z - q.d / 2, q.w, q.d, 16);
    g.fill();
  }
  const stroke = (pts, width, color, close) => {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineJoin = g.lineCap = 'round';
    g.beginPath();
    pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z)));
    if (close) g.closePath();
    g.stroke();
  };
  stroke(RIVER_POINTS, 11, '#8fd0ee', true);
  g.fillStyle = '#8fd0ee';
  g.beginPath();
  g.arc(LAGOON.x, LAGOON.z, LAGOON.r, 0, Math.PI * 2);
  g.fill();
  // La mer, plus sombre au large, et le sable qui la borde.
  const deep = g.createLinearGradient(MER.x0, 0, MER.x0 + 45, 0);
  deep.addColorStop(0, '#8fd0ee');
  deep.addColorStop(1, '#3f8fc4');
  g.fillStyle = deep;
  g.fillRect(MER.x0, MER.z - MER.half, MER.x1 - MER.x0, MER.half * 2);
  g.fillStyle = '#f3dca6';
  for (const s of [{ x: FETE.plage.x - 4, z: FETE.plage.z, w: 22, d: 82 }, ...GREVE]) g.fillRect(s.x - s.w / 2, s.z - s.d / 2, s.w, s.d);
  for (const route of routes) stroke(route, 4.6, '#fbf2dc');
  stroke(cycle, 2.6, '#d59a86', true);
  g.fillStyle = '#f3e6c8';
  g.beginPath();
  g.arc(0, 0, PLAZA_RADIUS, 0, Math.PI * 2);
  g.fill();
}

const SORTS = [['score', 'Frisson', ''], ['speed', 'Vitesse', ' km/h'], ['height', 'Hauteur', ' m'], ['g', 'Force', ' g'], ['tours', 'Tours', '']];

export class Carte {
  constructor(scene, { routes, cycle, players, recall, store, onTravel, onTour, ranking }) {
    Object.assign(this, { players, store, onTravel, onTour, ranking });
    this.style = MAP_STYLES.some(([id]) => id === recall('map')) ? recall('map') : 'affiche';
    this.places = [];
    this.target = null;
    this.chosen = null;
    this.routes = routes;
    this.cycle = cycle;
    this.base = background(2.4, routes, cycle);
    this.clock = 0;
    this.zoom = 1;
    this.view = { x: 0, z: 0 };

    this.el = document.createElement('button');
    this.el.type = 'button';
    this.el.id = 'carte';
    this.el.setAttribute('aria-label', 'Ouvrir le plan du parc');
    this.el.innerHTML = '<canvas></canvas><span class="touche" aria-hidden="true">▲</span><span class="lieu"></span><span class="cap"></span>';
    document.body.append(this.el);
    this.canvas = this.el.querySelector('canvas');
    this.el.addEventListener('click', () => { this.el.blur(); this.open(); });

    // 243. La boussole : une aiguille vers le lieu choisi, la distance, et de quoi abandonner.
    this.compass = document.createElement('div');
    this.compass.id = 'cap-but';
    this.compass.hidden = true;
    this.compass.innerHTML = '<i aria-hidden="true">▲</i><span></span><button type="button" aria-label="Arrêter le guidage">✕</button>';
    this.compass.querySelector('button').addEventListener('click', () => { this.target = null; this.compass.hidden = true; });
    document.body.append(this.compass);
    this.directs = []; // voyages, balades, dominos : on y part directement

    this.plan = document.createElement('div');
    this.plan.id = 'plan';
    this.plan.hidden = true;
    this.plan.setAttribute('role', 'dialog');
    this.plan.setAttribute('aria-label', 'Plan du parc');
    this.plan.innerHTML = `<div class="feuille">
      <header><h2>Le plan du parc</h2><div class="onglets"><button type="button" class="chip" data-tab="lieux" aria-pressed="true">Les lieux</button><button type="button" class="chip" data-tab="notes" aria-pressed="false">Carnet</button></div><button type="button" class="chip" id="plan-close">Fermer</button></header>
      <div class="corps"><div class="vue"><div class="cadre"><canvas></canvas><div class="zooms"><button type="button" class="chip" data-zoom="-1" aria-label="Dézoomer">−</button><b id="plan-echelle">×1</b><button type="button" class="chip" data-zoom="1" aria-label="Zoomer">+</button><button type="button" class="chip" data-zoom="moi">Me situer</button></div></div><div class="legende" role="group" aria-label="Montrer un seul genre">${GENRES.map((g) => `<button type="button" data-genre="${g.id}" aria-pressed="false" style="--c:${g.color}"><i></i><span>${g.name}</span></button>`).join('')}</div><p class="manette">Gâchettes : zoomer. Stick droit : déplacer le plan.</p></div><div class="liste"></div></div>
      <footer><strong id="plan-choix">Choisissez un lieu</strong><button type="button" class="chip" id="plan-guide">Montrer le chemin</button><button type="button" class="chip big" id="plan-go">M’y emmener</button><button type="button" class="chip" id="plan-tour">Visite guidée de 5 manèges</button></footer>
    </div>`;
    document.body.append(this.plan);
    this.sheet = this.plan.querySelector('canvas');
    this.list = this.plan.querySelector('.liste');
    this.tab = 'lieux';
    const on = (id, fn) => this.plan.querySelector(id).addEventListener('click', (e) => { fn(); e.currentTarget.blur(); });
    on('#plan-close', () => this.close());
    on('#plan-guide', () => { if (this.chosen) { this.guide(this.chosen); this.close(); } });
    on('#plan-go', () => { if (this.chosen) { const place = this.chosen; this.close(); this.onTravel(place); } });
    on('#plan-tour', () => { this.close(); this.onTour(); });
    for (const b of this.plan.querySelectorAll('[data-tab]')) b.addEventListener('click', () => { this.tab = b.dataset.tab; this.fill(); });
    for (const b of this.plan.querySelectorAll('[data-zoom]')) b.addEventListener('click', () => (b.dataset.zoom === 'moi' ? this.locate() : this.zoomStep(Number(b.dataset.zoom))));
    for (const b of this.plan.querySelectorAll('[data-genre]')) b.addEventListener('click', () => {
      this.only = this.only === b.dataset.genre ? null : b.dataset.genre;
      this.tab = 'lieux';
      this.fill();
    });
    this.bindSheet();
    this.buildGuide(scene);
  }

  // « places » : { id, name, x, z, icon, quartier? }.
  setPlaces(places) {
    this.places = places.map((p, n) => ({ ...p, n, quartier: QUARTIERS.find((q) => q.id === p.quartier) ?? quartierAt(p.x, p.z) ?? QUARTIERS[0], genre: genreOf(p) }));
    // Les stands, serrés côte à côte, ne font qu'une pastille tant qu'on les regarde de loin.
    const stands = this.places.filter((p) => p.icon === 'stand');
    const mean = (k) => stands.reduce((sum, p) => sum + p[k], 0) / stands.length;
    this.group = stands.length ? { name: 'Stands de jeux', x: mean('x'), z: mean('z'), icon: 'stand', genre: GENRES[3] } : null;
  }

  setStyle(style) {
    this.style = style;
    this.store('map', style);
    this.drawn = null;
  }

  // ---------- Le guidage dans le parc ----------
  buildGuide(scene) {
    const shape = new THREE.Shape([[0, 0.9], [0.62, 0.05], [0.24, 0.05], [0.24, -0.6], [-0.24, -0.6], [-0.24, 0.05], [-0.62, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)));
    const flat = new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
    const material = new THREE.MeshBasicMaterial({ color: '#ff4f8b', toneMapped: false, side: THREE.DoubleSide, transparent: true, opacity: 0.92, depthWrite: false });
    this.arrows = [0, 1].map(() => {
      const m = new THREE.Mesh(flat, material);
      m.visible = false;
      m.renderOrder = 4;
      scene.add(m);
      return m;
    });
    this.beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 36, 24, 1, true).translate(0, 18, 0), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
    this.beacon.visible = false;
    scene.add(this.beacon);
  }

  guide(place) {
    if (place.run) return;
    this.target = place;
    this.onGuide?.(place);
  }

  // Le prochain point à viser : on contourne le lagon plutôt que de le traverser.
  aim(from, to) {
    const dx = to.x - from.x, dz = to.z - from.z, len = Math.hypot(dx, dz) || 1;
    const t = THREE.MathUtils.clamp(((LAGOON.x - from.x) * dx + (LAGOON.z - from.z) * dz) / (len * len), 0, 1);
    const px = from.x + dx * t - LAGOON.x, pz = from.z + dz * t - LAGOON.z, gap = Math.hypot(px, pz), room = LAGOON.r + 6;
    if (gap >= room || t <= 0 || t >= 1) return to;
    const nx = gap > 0.1 ? px / gap : -dz / len, nz = gap > 0.1 ? pz / gap : dx / len;
    return { x: LAGOON.x + nx * (room + 6), z: LAGOON.z + nz * (room + 6) };
  }

  // ---------- Le grand plan ----------
  get isOpen() { return !this.plan.hidden; }

  open() {
    this.plan.hidden = false;
    this.cursor = null;
    this.only = null;
    this.tab = 'lieux';
    this.chosen ??= this.target;
    this.zoom = 1;
    this.view = { x: 0, z: 0 };
    this.fill();
    this.onOpen?.();
  }

  close() {
    this.plan.hidden = true;
    this.onClose?.();
  }

  fill() {
    for (const b of this.plan.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', String(b.dataset.tab === this.tab));
    for (const b of this.plan.querySelectorAll('[data-genre]')) b.setAttribute('aria-pressed', String(b.dataset.genre === this.only));
    this.list.textContent = '';
    const add = (tag, parent, text, cls) => {
      const el = document.createElement(tag);
      if (text) el.textContent = text;
      if (cls) el.className = cls;
      parent.append(el);
      return el;
    };
    if (this.tab === 'notes') {
      // 16. Le carnet de sensations : chaque manège mesuré, rangé selon ce que l'on préfère.
      const rows = this.ranking(), key = (this.sortKey ??= 'score');
      const done = rows.filter((r) => r.tours || r.score).sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0));
      add('p', this.list, done.length ? `Votre carnet de sensations : ${done.length} manèges essayés sur ${rows.length}.` : 'Faites un tour de manège : ses sensations apparaîtront ici.', 'aide');
      const sorts = add('div', this.list, '', 'tri');
      for (const [id, name] of SORTS) {
        const b = add('button', sorts, name, 'chip');
        b.type = 'button';
        b.setAttribute('aria-pressed', String(id === key));
        b.addEventListener('click', () => { this.sortKey = id; this.fill(); });
      }
      const table = add('ol', this.list, '', 'notes carnet');
      const most = Object.fromEntries(SORTS.map(([id]) => [id, Math.max(1, ...done.map((r) => r[id] ?? 0))]));
      done.forEach((row, i) => {
        const li = add('li', table);
        add('i', li, String(i + 1), i < 3 ? `rang rang${i + 1}` : 'rang');
        add('span', li, row.name);
        add('b', li, `${'★'.repeat(Math.max(1, Math.ceil((row.score ?? 0) / 20)))}`);
        const bars = add('div', li, '', 'mesures');
        for (const [id, name, unit] of SORTS.slice(0, 4)) {
          const m = add('p', bars);
          add('em', m, name);
          const bar = add('u', m);
          bar.style.setProperty('--k', String((row[id] ?? 0) / most[id]));
          add('small', m, row[id] === undefined ? '–' : `${String(row[id]).replace('.', ',')}${unit}`);
        }
      });
      const left = rows.filter((r) => !r.tours && !r.score);
      if (left.length) add('p', this.list, `À découvrir : ${left.map((r) => r.name).join(', ')}.`, 'aide');
    } else {
      // La liste est rangée par genre ; « only » n'en garde qu'un.
      for (const genre of GENRES) {
        const inside = this.places.filter((p) => p.genre === genre);
        if (!inside.length || (this.only && this.only !== genre.id)) continue;
        const section = add('section', this.list);
        section.style.setProperty('--c', genre.color);
        add('h3', section, genre.name);
        const row = add('div', section);
        for (const p of inside) this.button(add, row, p);
      }
      for (const group of this.only ? [] : this.directs) {
        const section = add('section', this.list);
        section.style.setProperty('--c', group.color);
        add('h3', section, group.name);
        const row = add('div', section);
        for (const p of group.items) this.button(add, row, p);
      }
    }
    this.say();
    this.paint();
  }

  button(add, row, p) {
    const b = add('button', row, p.name, 'lieu');
    b.type = 'button';
    b.dataset.id = p.id;
    b.setAttribute('aria-pressed', String(p === this.chosen));
    b.addEventListener('click', () => this.choose(p));
  }

  // « directs » : [{ name, color, items : [{ id, name, run }] }].
  setDirects(directs) {
    this.directs = directs.map((group) => ({ ...group, items: group.items.map((item) => ({ ...item, quartier: group })) }));
  }

  // ---------- Le zoom du grand plan ----------
  // Sans point donné, on grossit autour du lieu choisi, ou autour de soi.
  setZoom(zoom, at) {
    const chosen = this.chosen && !this.chosen.run ? this.chosen : null;
    const focus = at ?? (this.zoom === 1 ? chosen ?? this.players[0].walk.pos : this.view);
    this.zoom = THREE.MathUtils.clamp(zoom, 1, ZOOMS.at(-1));
    this.centre(focus);
  }

  zoomStep(dir) {
    const next = dir > 0 ? ZOOMS.find((z) => z > this.zoom + 0.01) : ZOOMS.findLast((z) => z < this.zoom - 0.01);
    if (next) this.setZoom(next);
  }

  centre({ x, z }) {
    const room = (SPAN / 2) * (1 - 1 / this.zoom);
    this.view = { x: THREE.MathUtils.clamp(x, -room, room), z: THREE.MathUtils.clamp(z, -room, room) };
    this.paint();
  }

  // « dx, dz » en écrans par seconde du stick.
  pan(dx, dz) {
    const step = (SPAN / this.zoom) * 0.9;
    this.centre({ x: this.view.x + dx * step, z: this.view.z + dz * step });
  }

  locate() {
    this.zoom = Math.max(this.zoom, 2);
    this.centre(this.players[0].walk.pos);
  }

  // ---------- À la manette : un viseur sur le plan ----------
  // « dx, dz » : le stick droit, intégré sur la durée.
  viser(dx, dz) {
    const span = SPAN / this.zoom, half = SPAN / 2 - 3, from = this.zoom > 1 ? this.view : this.players[0].walk.pos;
    const c = (this.cursor ??= { x: from.x, z: from.z });
    c.x = THREE.MathUtils.clamp(c.x + dx * span * 0.7, -half, half);
    c.z = THREE.MathUtils.clamp(c.z + dz * span * 0.7, -half, half);
    // La vue suit le viseur quand il approche du bord.
    const edge = span * 0.36;
    this.centre({ x: THREE.MathUtils.clamp(this.view.x, c.x - edge, c.x + edge), z: THREE.MathUtils.clamp(this.view.z, c.z - edge, c.z + edge) });
  }

  // Le lieu sous le viseur.
  get hovered() {
    if (!this.cursor) return null;
    const near = this.places.map((p) => [Math.hypot(p.x - this.cursor.x, p.z - this.cursor.z), p]).sort((a, b) => a[0] - b[0])[0];
    return near && near[0] < Math.max(6, 18 / this.zoom) ? near[1] : null;
  }

  // Le point du parc sous le pointeur.
  under(e) {
    const r = this.sheet.getBoundingClientRect(), span = SPAN / this.zoom;
    return { x: this.view.x + ((e.clientX - r.left) / r.width - 0.5) * span, z: this.view.z + ((e.clientY - r.top) / r.height - 0.5) * span };
  }

  // À la souris et au doigt : glisser déplace, la molette zoome, un simple appui choisit.
  bindSheet() {
    const sheet = this.sheet;
    let drag = null, moved = false;
    sheet.addEventListener('pointerdown', (e) => {
      drag = { x: e.clientX, y: e.clientY, view: { ...this.view } };
      moved = false;
      sheet.setPointerCapture?.(e.pointerId);
    });
    sheet.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 6) moved = true;
      if (!moved || this.zoom === 1) return;
      const k = SPAN / this.zoom / sheet.getBoundingClientRect().width;
      this.centre({ x: drag.view.x - dx * k, z: drag.view.z - dy * k });
    });
    for (const end of ['pointerup', 'pointercancel']) sheet.addEventListener(end, () => (drag = null));
    sheet.addEventListener('click', (e) => { if (!moved) this.pick(e); });
    sheet.addEventListener('wheel', (e) => {
      e.preventDefault();
      const at = this.under(e), before = this.zoom;
      const zoom = THREE.MathUtils.clamp(before * (e.deltaY < 0 ? 1.25 : 0.8), 1, ZOOMS.at(-1));
      // Le point sous le pointeur reste sous le pointeur.
      this.setZoom(zoom, { x: at.x + (this.view.x - at.x) * (before / zoom), z: at.z + (this.view.z - at.z) * (before / zoom) });
    }, { passive: false });
  }

  choose(place) {
    this.chosen = place;
    if (this.zoom > 1 && !place.run) this.centre(place);
    for (const b of this.list.querySelectorAll('.lieu')) b.setAttribute('aria-pressed', String(b.dataset.id === place.id));
    this.say();
    this.paint();
    this.onChoose?.(place);
  }

  say() {
    const p = this.chosen;
    this.plan.querySelector('#plan-choix').textContent = p ? `${tr(p.name)} (${tr(p.quartier.name)})` : 'Choisissez un lieu';
    this.plan.querySelector('#plan-guide').disabled = !p || Boolean(p.run);
    this.plan.querySelector('#plan-go').disabled = !p;
  }

  pick(e) {
    const { x, z } = this.under(e);
    const near = this.places.map((p) => [Math.hypot(p.x - x, p.z - z), p]).sort((a, b) => a[0] - b[0])[0];
    if (near && near[0] < Math.max(5, 16 / this.zoom)) {
      this.choose(near[1]);
      this.list.querySelector(`[data-id="${near[1].id}"]`)?.scrollIntoView({ block: 'nearest' });
    }
  }

  // Le grand plan dessiné : quartiers nommés, un dessin par manège, et vous.
  paint() {
    if (this.plan.hidden) return;
    const size = SIZE, c = this.sheet, zoom = this.zoom, view = this.view;
    c.width = c.height = size;
    const g = c.getContext('2d'), k = (size / SPAN) * zoom;
    g.save();
    g.translate(size / 2, size / 2);
    g.scale(k, k);
    g.translate(-view.x, -view.z);
    drawGround(g, this.routes, this.cycle);
    g.restore();
    const at = (x, z) => [size / 2 + (x - view.x) * k, size / 2 + (z - view.z) * k];
    const inside = (x, y, margin = 20) => x > -margin && y > -margin && x < size + margin && y < size + margin;
    const shown = (p) => !this.only || p.genre.id === this.only || p === this.chosen;
    for (const p of [...this.places, ...(zoom === 1 && this.group ? [this.group] : [])]) {
      const [x, y] = at(p.x, p.z), chosen = p === this.chosen;
      if ((p.icon === 'stand' && p !== this.group && !chosen && zoom === 1) || !inside(x, y) || !shown(p)) continue;
      pin(g, x, y, chosen ? 17 : zoom > 1 ? 14 : p === this.group ? 14 : 11, chosen ? '#ff4f8b' : p.genre.color, p.icon);
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    // Les étiquettes déjà posées : on n'en pose pas une seconde par-dessus.
    const used = [];
    const tag = (text, x, y, fill, color, h) => {
      const w = g.measureText(text).width + 18;
      const cx = THREE.MathUtils.clamp(x, w / 2 + 4, size - w / 2 - 4);
      const box = [cx - w / 2, y - h / 2, cx + w / 2, y + h / 2];
      if (used.some((u) => box[0] < u[2] && box[2] > u[0] && box[1] < u[3] && box[3] > u[1])) return;
      used.push(box);
      g.fillStyle = fill;
      g.beginPath();
      g.roundRect(cx - w / 2, y - h / 2, w, h, h / 2);
      g.fill();
      g.fillStyle = color;
      g.fillText(text, cx, y + 1);
    };
    g.font = '800 17px Figtree, system-ui, sans-serif';
    for (const q of QUARTIERS) {
      const [x, y] = at(q.x, q.z - (q.r ? q.r * 0.6 : q.d / 2 - 3) + (q.label ?? 0));
      if (inside(x, y, 0)) tag(tr(q.name), x, y, q.color, PAPER, 26);
    }
    // De près, chaque lieu porte son nom.
    if (zoom > 1) {
      g.font = `700 ${zoom > 2 ? 19 : 15}px Figtree, system-ui, sans-serif`;
      const order = this.places.filter(shown).sort((a, b) => (b === this.chosen) - (a === this.chosen) || (a.icon === 'stand') - (b.icon === 'stand'));
      for (const p of order) {
        const [x, y] = at(p.x, p.z), chosen = p === this.chosen;
        if (inside(x, y, -6)) tag(tr(p.name), x, y + (zoom > 2 ? 29 : 24), chosen ? INK : 'rgba(255, 248, 238, 0.92)', chosen ? PAPER : INK, zoom > 2 ? 27 : 22);
      }
    }
    this.marks(g, at, 1.7);
    if (this.chosen && !this.chosen.run) {
      const [x, y] = at(this.chosen.x, this.chosen.z);
      g.strokeStyle = '#ff4f8b';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(x, y, 24, 0, Math.PI * 2);
      g.stroke();
    }
    if (this.cursor) {
      const [x, y] = at(this.cursor.x, this.cursor.z);
      for (const [color, width] of [[INK, 7], [PAPER, 3]]) {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        g.arc(x, y, 15, 0, Math.PI * 2);
        for (const [a, b] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
          g.moveTo(x + a * 10, y + b * 10);
          g.lineTo(x + a * 25, y + b * 25);
        }
        g.stroke();
      }
      const p = this.hovered;
      if (p) {
        used.length = 0;
        g.font = '800 20px Figtree, system-ui, sans-serif';
        tag(tr(p.name), x, y - 42, INK, PAPER, 32);
      }
    }
    this.plan.querySelector('#plan-echelle').textContent = `×${String(Math.round(zoom * 10) / 10).replace('.', ',')}`;
    this.plan.querySelector('[data-zoom="-1"]').disabled = zoom <= 1;
    this.plan.querySelector('[data-zoom="1"]').disabled = zoom >= ZOOMS.at(-1);
    this.sheet.classList.toggle('glisse', zoom > 1);
  }

  // Les flèches des promeneurs.
  marks(g, at, scale, turn = 0) {
    this.players.forEach((p, i) => {
      if (p.walk.cache) return; // à cache-cache, la carte ne trahit personne
      const [x, y] = at(p.walk.pos.x, p.walk.pos.z);
      g.save();
      g.translate(x, y);
      g.rotate(Math.PI - p.walk.facing + turn);
      g.scale(scale, scale);
      g.fillStyle = i ? '#0c9a8f' : '#ff4f8b';
      g.strokeStyle = PAPER;
      g.lineWidth = 2.4;
      line(g, [[0, -9], [7, 7], [0, 3], [-7, 7]], true);
      g.stroke();
      g.fill();
      g.restore();
    });
  }

  // Au parc des neiges : un plan blanc, la montagne, les patinoires et un point par activité.
  castleMap(walk, lieu = 'chateau') {
    const baie = lieu === 'baie', maison = lieu === 'maison', ton = baie ? '#1c9fc4' : maison ? '#8b4fc4' : '#c0405a';
    const css = this.canvas.clientWidth || 176, ratio = Math.min(2, window.devicePixelRatio || 1), size = Math.round(css * ratio);
    if (this.canvas.width !== size) this.canvas.width = this.canvas.height = size;
    const { x: cx, z: cz } = walk.course.center, g = this.canvas.getContext('2d'), k = maison ? 1.6 : baie ? 1.42 : 1.5, at = (x, z) => [(maison ? 82 : 100) + x * k, (maison ? 98 : baie ? 84 : 82) + z * k];
    const block = (color, x, z, w, d) => { g.fillStyle = color; g.fillRect(...at(x - w / 2, z - d / 2), w * k, d * k); };
    g.setTransform(size / 200, 0, 0, size / 200, 0, 0);
    if (maison) {
      g.fillStyle = '#8fc861'; g.fillRect(0, 0, 200, 200);
      g.strokeStyle = '#fff7ef'; g.lineWidth = 2; g.strokeRect(...at(-42, -31), 106 * k, 64 * k);
      g.fillStyle = '#4fb6d8'; g.beginPath(); g.ellipse(...at(-33, 19), 10 * k, 7.4 * k, 0, 0, 7); g.fill();
      block('#d8cdb8', 0, -10, 3.4, 42); block('#e2475f', 0, 14, 17, 11); block('#c0354a', 0, 14, 17, 1.4); // l'allée et la maison
      block('#ff9ac4', 18, -14, 11, 6); block('#8b4fc4', 20, 20, 9, 9); block('#5f8fd0', -17, 17, 8, 8);
      g.strokeStyle = '#ffb26a'; g.lineWidth = 7 * k; g.beginPath(); g.moveTo(...at(39, -13)); g.lineTo(...at(39, 21)); g.arc(...at(46, 21), 7 * k, Math.PI, 0, true); g.lineTo(...at(53, -13)); g.stroke();
    } else if (baie) {
      g.fillStyle = '#f0d9a4';
      g.fillRect(0, 0, 200, 200);
      block('#9cc46a', 0, -48, 200, 30);
      block('#3fc4cf', 0, 64, 200, 96); // la mer
      block('#2a9fc4', 0, 96, 200, 80);
      block('#d9bd84', -49, 30, 22, 31); // l'estran
      block('#e0cd9c', 55, 12, 20, 28); // le cap
      block('#9a6a3c', -27, 27, 5, 40); // la jetée
      g.fillStyle = '#ff5d97';
      for (const [x, z] of [[-15, 25], [-10, 30], [-14, 35], [-9, 40]]) { g.beginPath(); g.arc(...at(x, z), 4, 0, 7); g.fill(); }
      g.fillStyle = '#d8364a'; g.beginPath(); g.arc(...at(55, 16), 7, 0, 7); g.fill();
      g.fillStyle = '#fff7ef'; g.beginPath(); g.arc(...at(55, 16), 4, 0, 7); g.fill();
    } else {
    g.fillStyle = '#a9cf7a';
    g.fillRect(0, 0, 200, 200);
    block('#6cc3d8', 0, -3, 88, 86); // les douves
    block('#a9cf7a', 0, -3, 74, 72);
    block('#a9997f', 0, -3, 71, 69); // les remparts
    block('#dccaa6', 0, -3, 65, 63);
    block('#9a6a3c', 0, 36, 7, 16); // le pont
    block('#dccaa6', 0, 58, 34, 24);
    block('#b04a5c', 0, 22, 5, 44);
    block('#8c7f9c', 0, -20, 18, 14); // le donjon
    g.fillStyle = '#3f5fae';
    for (const [x, z] of [[-34, -36], [34, -36], [-34, 30], [34, 30], [-7, 30], [7, 30]]) { g.beginPath(); g.arc(...at(x, z), 5.5, 0, Math.PI * 2); g.fill(); }
    }
    let best = null, far = Infinity;
    for (const spot of walk.course.spots ?? []) {
      g.fillStyle = '#ff4f8b';
      g.beginPath();
      g.arc(...at(spot.x - cx, spot.z - cz), 4.5, 0, Math.PI * 2);
      g.fill();
      const d = Math.hypot(spot.x - walk.pos.x, spot.z - walk.pos.z);
      if (d < far && spot.label !== 'Reprendre le petit train') (best = spot), (far = d);
    }
    this.marks(g, (x, z) => at(x - cx, z - cz), 1);
    const name = this.el.querySelector('.lieu');
    name.textContent = tr(baie ? 'La baie du Phare' : maison ? 'Chez vous' : 'Le château');
    name.style.background = ton;
    const cap = this.el.querySelector('.cap');
    cap.hidden = !best || far > 120;
    if (best) {
      const text = `${tr(best.label)} : ${Math.round(far)} m`;
      if (cap.dataset.text !== text) {
        cap.dataset.text = text;
        cap.textContent = text;
        cap.style.setProperty('--c', ton);
      }
    }
  }
  snowMap(walk) {
    const css = this.canvas.clientWidth || 176, ratio = Math.min(2, window.devicePixelRatio || 1), size = Math.round(css * ratio);
    if (this.canvas.width !== size) this.canvas.width = this.canvas.height = size;
    const g = this.canvas.getContext('2d'), k = 1.05, at = (x, z) => [100 + x * k, 108 + z * k];
    g.setTransform(size / 200, 0, 0, size / 200, 0, 0);
    g.fillStyle = '#eef6ff';
    g.fillRect(0, 0, 200, 200);
    g.fillStyle = '#cfdcf0';
    g.fillRect(...at(-46, -96), 92 * k, 50 * k); // la montagne
    g.fillStyle = '#9fd4f2';
    for (const [x, z, rx, rz] of [[-21, -3, 15, 11], [-55, 16, 9, 9]]) {
      g.beginPath();
      g.ellipse(...at(x, z), rx * k, rz * k, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.fillRect(...at(-61, -30), 18 * k, 26 * k);
    g.strokeStyle = '#b9875a';
    g.lineWidth = 3;
    g.lineCap = 'round';
    for (const [a, b, c, d] of [[0, 32, 0, 2], [0, 2, -7.6, -22], [0, 2, 7.6, -23], [0, 6, -5.4, -3], [0, 12, -21, 10], [0, 2, 14, -10]]) {
      g.beginPath();
      g.moveTo(...at(a, b));
      g.lineTo(...at(c, d));
      g.stroke();
    }
    let best = null, far = Infinity;
    for (const spot of this.snowSpots?.() ?? []) {
      const [x, y] = at(spot.x - walk.course.center.x, spot.z - walk.course.center.z);
      g.fillStyle = '#ff4f8b';
      g.beginPath();
      g.arc(x, y, 4, 0, Math.PI * 2);
      g.fill();
      const d = Math.hypot(spot.x - walk.pos.x, spot.z - walk.pos.z);
      if (d < far && spot.label !== 'Reprendre le téléphérique') (best = spot), (far = d);
    }
    this.marks(g, (x, z) => at(x - walk.course.center.x, z - walk.course.center.z), 1);
    const name = this.el.querySelector('.lieu');
    name.textContent = tr('Le Parc des neiges');
    name.style.background = '#2f6fb8';
    const cap = this.el.querySelector('.cap');
    cap.hidden = !best;
    if (best) {
      const text = `${tr(best.label)} : ${Math.round(far)} m`;
      if (cap.dataset.text !== text) {
        cap.dataset.text = text;
        cap.textContent = text;
        cap.style.setProperty('--c', '#2f6fb8');
      }
    }
  }

  // ---------- La petite carte ----------
  update(dt, time, { walking, inside, duo }) {
    const shown = walking && this.style !== 'non';
    this.el.hidden = !shown;
    this.el.classList.toggle('duo', Boolean(duo));
    const walk = this.players[0].walk;
    // La flèche au sol, devant chacun, et la colonne de lumière sur le lieu choisi.
    const target = this.target;
    this.arrows.forEach((arrow, i) => {
      const p = this.players[i];
      arrow.visible = false;
      if (!target || !p || !inside || p.guest.riding) return;
      const from = p.walk.pos, far = Math.hypot(target.x - from.x, target.z - from.z);
      if (far < 3.2) {
        this.target = null;
        this.onArrive?.(target);
        return;
      }
      const via = this.aim(from, target), a = Math.atan2(via.x - from.x, via.z - from.z);
      const reach = 1.9 + Math.sin(time * 6) * 0.18;
      arrow.position.set(from.x + Math.sin(a) * reach, from.y + 0.16, from.z + Math.cos(a) * reach);
      arrow.rotation.y = a;
      arrow.visible = true;
    });
    this.point(walking && inside && Boolean(this.target), walk);
    this.beacon.visible = Boolean(this.target) && inside;
    if (this.beacon.visible) {
      this.beacon.position.set(this.target.x, 0, this.target.z);
      this.beacon.rotation.y = time;
    }
    if (!shown) return;
    this.clock -= dt;
    if (this.clock > 0 && this.drawn === this.style) return;
    this.clock = 1 / 20;
    this.drawn = this.style;
    this.el.dataset.style = this.style;
    if (walk.course?.id === 'neiges') return this.snowMap(walk);
    if (walk.course?.id === 'chateau') return this.castleMap(walk);
    if (walk.course?.id === 'baie' || walk.course?.id === 'maison') return this.castleMap(walk, walk.course.id);
    const pos = walk.pos, q = quartierAt(pos.x, pos.z);
    this.el.querySelector('.lieu').textContent = q?.name ?? 'Le parc';
    this.el.querySelector('.lieu').style.background = q?.color ?? INK;
    // Sous la carte : le lieu visé ; sinon, ce qu'il y a de plus près, avec son genre.
    const cap = this.el.querySelector('.cap');
    const close = this.target ?? this.nearest(pos);
    cap.hidden = !close;
    if (close) {
      const far = Math.round(Math.hypot(close.x - pos.x, close.z - pos.z));
      const text = `${tr(close.name).replace(/\s*\(.*\)$/, '')} : ${far} m`, kind = this.target || !close.genre ? '' : tr(close.genre.one);
      if (cap.dataset.text !== text + kind) {
        cap.dataset.text = text + kind;
        cap.textContent = '';
        if (kind) cap.append(Object.assign(document.createElement('b'), { textContent: kind }));
        cap.append(text);
        cap.style.setProperty('--c', close.genre?.color ?? '#ff4f8b');
      }
    }
    const css = this.canvas.clientWidth || 176, ratio = Math.min(2, window.devicePixelRatio || 1), size = Math.round(css * ratio);
    if (this.canvas.width !== size) this.canvas.width = this.canvas.height = size;
    const g = this.canvas.getContext('2d');
    g.setTransform(size / 200, 0, 0, size / 200, 0, 0);
    g.clearRect(0, 0, 200, 200);
    this[this.style](g, walk, q, time);
  }

  point(shown, walk) {
    this.compass.hidden = !shown;
    if (!shown) return;
    const to = this.target, dx = to.x - walk.pos.x, dz = to.z - walk.pos.z;
    const sin = Math.sin(walk.camYaw), cos = Math.cos(walk.camYaw);
    // Devant la caméra : l'aiguille vers le haut ; à droite de l'écran : vers la droite.
    const angle = Math.atan2(dx * cos - dz * sin, -dx * sin - dz * cos);
    this.compass.querySelector('i').style.transform = `rotate(${angle.toFixed(3)}rad)`;
    const text = `${tr(to.name)} · ${Math.round(Math.hypot(dx, dz))} m`;
    const span = this.compass.querySelector('span');
    if (span.textContent !== text) span.textContent = text;
  }

  // Ce qu'il y a de plus près de « pos », à portée de vue.
  nearest(pos) {
    let best = null, near = 60;
    for (const p of [...this.places.filter((x) => x.icon !== 'stand'), ...(this.group ? [this.group] : [])]) {
      const d = Math.hypot(p.x - pos.x, p.z - pos.z);
      if (d < near) (near = d), (best = p);
    }
    return best;
  }

  // « Affiche » : les alentours, le nord en haut. Chaque lieu y porte la couleur de son genre.
  affiche(g, walk, q, time) {
    const k = 196 / (AUTOUR * 2), pos = walk.pos;
    const at = (x, z) => [100 + (x - pos.x) * k, 100 + (z - pos.z) * k];
    g.save();
    g.beginPath();
    g.roundRect(2, 2, 196, 196, 16);
    g.clip();
    g.fillStyle = '#c3daa0';
    g.fillRect(0, 0, 200, 200);
    const span = (WORLD_RADIUS + 8) * 2 * k;
    g.drawImage(this.base.canvas, 100 - pos.x * k - span / 2, 100 - pos.z * k - span / 2, span, span);
    g.restore();
    // Les pastilles qui se toucheraient s'écartent un peu.
    const near = this.nearest(pos), pins = [];
    for (const p of [...this.places.filter((x) => x.icon !== 'stand'), ...(this.group ? [this.group] : [])]) {
      let [x, y] = at(p.x, p.z);
      if (x < -6 || y < -6 || x > 206 || y > 206) continue;
      x = THREE.MathUtils.clamp(x, 13, 187);
      y = THREE.MathUtils.clamp(y, 13, 187);
      for (const o of pins) {
        const d = Math.hypot(x - o.x, y - o.y);
        if (d >= 23) continue;
        const a = d > 0.5 ? Math.atan2(y - o.y, x - o.x) : pins.length;
        x = o.x + Math.cos(a) * 23;
        y = o.y + Math.sin(a) * 23;
      }
      pins.push({ x, y, p });
    }
    for (const { x, y, p } of pins) pin(g, x, y, p === near ? 13.5 : 11, p.genre.color, p.icon, p === near ? '#fff' : PAPER);
    this.spot(g, at, time, 86);
    this.marks(g, at, 1.15);
  }

  // « Boussole » : ce qui vous entoure, tourné comme la caméra, avec les manèges proches.
  boussole(g, walk, q, time) {
    const k = 96 / 62, yaw = walk.camYaw;
    g.save();
    g.beginPath();
    g.arc(100, 100, 97, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = '#b9d29a';
    g.fillRect(0, 0, 200, 200);
    g.translate(100, 100);
    g.rotate(yaw);
    const span = (WORLD_RADIUS + 8) * 2 * k;
    g.drawImage(this.base.canvas, -span / 2 - walk.pos.x * k, -span / 2 - walk.pos.z * k, span, span);
    g.restore();
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const at = (x, z) => {
      const dx = (x - walk.pos.x) * k, dz = (z - walk.pos.z) * k;
      return [100 + dx * cos - dz * sin, 100 + dx * sin + dz * cos];
    };
    for (const p of this.places) {
      const [x, y] = at(p.x, p.z);
      if (Math.hypot(x - 100, y - 100) < 82 && p.icon !== 'stand') pin(g, x, y, 10, p.genre.color, p.icon);
    }
    this.spot(g, at, time, 86);
    this.marks(g, at, 1.1, yaw);
    // La lettre N reste au nord.
    g.fillStyle = INK;
    g.beginPath();
    g.arc(100 + sin * 84, 100 - cos * 84, 10, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = PAPER;
    g.font = '800 13px Figtree, system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('N', 100 + sin * 84, 101 - cos * 84);
  }

  // « Schéma » : les quartiers en stations reliées, comme un plan de métro.
  schema(g, walk, q) {
    const P = { place: [100, 100], fete: [100, 56], frissons: [58, 92], roues: [22, 108], envol: [36, 38], eaux: [164, 36], lagon: [172, 90], sensations: [152, 134], farwest: [160, 176], carrousel: [124, 140], glisse: [88, 146], circuit: [34, 164], hauteurs: [96, 182], portes: [14, 66], plage: [186, 126] };
    g.fillStyle = PAPER;
    g.beginPath();
    g.roundRect(2, 2, 196, 196, 18);
    g.fill();
    const links = [['place', 'fete'], ['place', 'frissons'], ['frissons', 'roues'], ['roues', 'envol'], ['fete', 'eaux'], ['place', 'lagon'], ['place', 'carrousel'], ['carrousel', 'sensations'], ['sensations', 'farwest'], ['place', 'glisse'], ['glisse', 'hauteurs'], ['roues', 'circuit'], ['circuit', 'hauteurs'], ['lagon', 'eaux'], ['roues', 'portes'], ['lagon', 'plage']];
    g.strokeStyle = '#d8cfe8';
    g.lineWidth = 6;
    g.lineCap = 'round';
    for (const [a, b] of links) { line(g, [P[a], P[b]]); g.stroke(); }
    const goal = this.target?.quartier.id;
    for (const place of QUARTIERS) {
      const [x, y] = P[place.id], here = place === q;
      g.fillStyle = here ? INK : place.color;
      g.beginPath();
      g.arc(x, y, here ? 15 : 11, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = here || goal === place.id ? place.color : PAPER;
      g.beginPath();
      g.arc(x, y, here ? 9 : 4, 0, Math.PI * 2);
      g.fill();
      if (goal === place.id) {
        g.strokeStyle = '#ff4f8b';
        g.lineWidth = 3.5;
        g.beginPath();
        g.arc(x, y, 19, 0, Math.PI * 2);
        g.stroke();
      }
    }
  }

  // Le lieu visé, ramené au bord quand il est hors du cadre.
  spot(g, at, time, reach = 0) {
    if (!this.target) return;
    let [x, y] = at(this.target.x, this.target.z);
    const d = Math.hypot(x - 100, y - 100);
    if (reach && d > reach) (x = 100 + ((x - 100) / d) * reach), (y = 100 + ((y - 100) / d) * reach);
    pin(g, x, y, 9 + Math.sin(time * 6) * 2, '#ff4f8b', 'etoile');
  }
}
