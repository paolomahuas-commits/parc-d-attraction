// 286. Des saisons de contenu, annoncées à l'avance : chacune apporte son ciel de flocons, de pétales
// ou de feuilles, et son décor le long des allées. La date du jour choisit, sauf si le joueur préfère.
import { THREE, applyStyle, rng, reducedMotion } from './core.js';
import { paint, glow, box, cyl, ball, cone, put, group, bake } from './park/kit.js';
import { nearCycle, surTrajet } from './layout.js';
import { grain } from './effects.js';

export const SEASONS = [
  { id: 'printemps', name: 'Printemps', from: [3, 20], when: 'du 20 mars au 20 juin', text: 'Pétales dans le vent et jardinières de tulipes le long des allées.', flakes: ['#ffc2dd', '#ffffff', '#ff8ab8'], fall: 0.5 },
  { id: 'ete', name: 'Été', from: [6, 21], when: 'du 21 juin au 22 septembre', text: 'Parasols rayés, et des lucioles à la tombée du jour.', flakes: ['#fff3a0', '#d6ff8a'], fall: -0.12 },
  { id: 'automne', name: 'Automne', from: [9, 23], when: 'du 23 septembre au 20 décembre', text: 'Feuilles rousses et citrouilles lanternes.', flakes: ['#e2782f', '#c0462a', '#e3b454'], fall: 0.75 },
  { id: 'hiver', name: 'Hiver', from: [12, 21], when: 'du 21 décembre au 19 mars', text: 'Flocons, bonshommes de neige et sapins décorés.', flakes: ['#ffffff', '#dceeff'], fall: 0.65 },
];

export function seasonOf(date = new Date()) {
  const n = (date.getMonth() + 1) * 100 + date.getDate();
  let found = SEASONS[3]; // du 1er janvier au 19 mars, c'est encore l'hiver
  for (const s of SEASONS) if (n >= s.from[0] * 100 + s.from[1]) found = s;
  return found;
}

function nextAfter(date = new Date()) {
  const now = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const list = SEASONS.flatMap((s) => [0, 1].map((y) => ({ s, day: new Date(now.getFullYear() + y, s.from[0] - 1, s.from[1]) })));
  const next = list.filter((e) => e.day > now).sort((a, b) => a.day - b.day)[0];
  return { ...next, days: Math.round((next.day - now) / 86400000) };
}

const COUNT = 700, SPAN = 44, TALL = 14;

// Ce qui fait un vrai bonhomme de neige : yeux et sourire en charbon, boutons et bras en branches.
// « head » et « r » : hauteur et rayon de la tête ; « mid » et « R » : ceux de la boule du milieu.
export function snowFace(g, head, r, mid, R) {
  const coal = paint('#23232b', { rough: 0.6 }), wood = paint('#6a4527', { rough: 0.95 });
  const front = (y, center, radius) => Math.sqrt(Math.max(0, radius * radius - (y - center) ** 2)) + 0.004;
  const dot = (x, y, center, radius, size) => put(g, ball(size, 10, 8), coal, [x, y, Math.sqrt(Math.max(0, front(y, center, radius) ** 2 - x * x))]);
  for (const s of [-1, 1]) dot(s * r * 0.36, head + r * 0.34, head, r, r * 0.13);
  for (let k = -2; k <= 2; k++) dot(k * r * 0.2, head - r * 0.42 + Math.abs(k) ** 2 * r * 0.045, head, r, r * 0.07);
  for (const k of [0.34, 0, -0.34]) dot(0, mid + k * R, mid, R, R * 0.12);
  for (const s of [-1, 1]) {
    const arm = group(g, s * R * 0.88, mid + R * 0.25, 0);
    arm.rotation.z = -s * 1.05;
    put(arm, cyl(R * 0.06, R * 0.09, R * 1.6, 6), wood, [0, R * 0.8, 0]);
    for (const t of [-1, 1]) put(arm, cyl(R * 0.04, R * 0.05, R * 0.55, 5), wood, [t * R * 0.16, R * 1.55, 0], [0, 0, -t * 0.65]);
  }
}

export class Saisons {
  constructor(scene, park, walk, { store, recall }) {
    this.park = park;
    this.walk = walk;
    this.store = store;
    this.wanted = recall('saison') ?? 'auto';
    this.root = group(scene);
    this.built = new Map();
    this.solids = [];
    const rand = rng(71);
    this.flakes = Array.from({ length: COUNT }, () => ({ x: (rand() - 0.5) * SPAN, y: rand() * TALL, z: (rand() - 0.5) * SPAN, p: rand() * 7, s: 0.7 + rand() * 0.6, c: rand() }));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    this.points = new THREE.Points(g, grain({ size: 0.17, vertexColors: true, opacity: 0.92 }));
    this.points.frustumCulled = false;
    this.points.visible = false;
    scene.add(this.points);
    this.apply();
  }

  get season() {
    if (this.wanted === 'aucune') return null;
    return SEASONS.find((s) => s.id === this.wanted) ?? seasonOf();
  }
  title() { return this.season?.name ?? 'Sans saison'; }
  announce() {
    const next = nextAfter(), date = next.day.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    return `D’après la date : ${seasonOf().name}. Prochaine saison : ${next.s.name}, le ${date} (dans ${next.days} jours).`;
  }
  calendar() { return SEASONS; }
  choices() { return [['auto', 'Suivre la date'], ...SEASONS.map((s) => [s.id, s.name]), ['aucune', 'Aucune']]; }
  set(id) {
    this.wanted = id;
    this.store('saison', id);
    this.apply();
  }

  // Les places du décor : de part et d'autre des allées, là où rien ne gêne.
  places() {
    if (this.free) return this.free;
    const solids = this.walk.solids, spots = this.park.spots;
    const clear = (x, z, r) => !nearCycle(x, z, r + 0.4) && !surTrajet(x, z, r + 2)
      && !spots.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + r + 0.6)
      && !solids.some((s) => !s.ghost && (s.hw ? Math.abs(x - s.x) < s.hw + r && Math.abs(z - s.z) < s.hd + r : Math.hypot(x - s.x, z - s.z) < s.r + r + 0.3));
    const wanted = [];
    for (let i = 0; i < 28; i++) {
      const a = (i + 0.5) * (Math.PI * 2) / 28;
      wanted.push([Math.sin(a) * 27.5, Math.cos(a) * 27.5]);
    }
    for (let z = -38; z > -96; z -= 7) wanted.push([-13.4, z], [13.4, z]);
    for (let z = 36; z < 84; z += 8) wanted.push([-7, z], [7, z]);
    return (this.free = wanted.filter(([x, z]) => clear(x, z, 0.8)).slice(0, 26));
  }

  decor(id) {
    if (this.built.has(id)) return this.built.get(id);
    const root = group(this.root), solids = [], rand = rng(9 + id.length);
    this.places().forEach(([x, z], i) => {
      // Le bonhomme de neige regarde l'allée ; les autres décors sont posés au hasard.
      const turn = rand() * 7, facing = Math.abs(x) < 15 ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : Math.atan2(-x, -z);
      const g = group(root, x, 0, z, id === 'hiver' && i % 2 ? facing : turn);
      if (id === 'printemps') {
        put(g, box(1.3, 0.4, 0.55), paint('#a86a3c'), [0, 0.2, 0]);
        for (let k = 0; k < 7; k++) {
          const px = -0.54 + k * 0.18, h = 0.55 + rand() * 0.18;
          put(g, cyl(0.018, 0.018, h - 0.35, 5), paint('#3f8a3a'), [px, (h + 0.35) / 2, 0]);
          put(g, ball(0.085).scale(1, 1.35, 1), paint(['#ff5d97', '#ffb52e', '#e2475f', '#8b4fc4'][(k + i) % 4]), [px, h + 0.04, 0]);
        }
        solids.push({ x, z, r: 0.6, h: 0.7 });
      } else if (id === 'ete') {
        put(g, cyl(0.04, 0.04, 2.3, 8), paint('#fff3df'), [0, 1.15, 0]);
        for (let k = 0; k < 8; k++) put(g, new THREE.ConeGeometry(1.15, 0.45, 4, 1, true, (k / 8) * Math.PI * 2, Math.PI / 4), paint(k % 2 ? '#fff4e4' : ['#e2475f', '#3f9bd8', '#ffb52e'][i % 3], { side: THREE.DoubleSide }), [0, 2.35, 0]);
        put(g, cyl(0.32, 0.32, 0.08, 16), paint('#fff3df'), [0, 0.72, 0]);
        solids.push({ x, z, r: 0.34, h: 2.4 });
      } else if (id === 'automne') {
        for (let k = 0; k < 3; k++) {
          const r = k === 0 ? 0.36 : 0.22, px = [0, 0.5, -0.42][k], pz = [0, 0.18, 0.28][k];
          put(g, ball(r, 16, 12).scale(1, 0.78, 1), paint('#e2782f', { rough: 0.6 }), [px, r * 0.76, pz]);
          put(g, cyl(0.03, 0.05, 0.14, 6), paint('#4f6a2a'), [px, r * 1.56, pz]);
          if (k === 0) for (const s of [-1, 1]) put(g, cone(0.06, 0.1, 3), glow('#ffd23f', 0.8, 2.6), [s * 0.11, 0.33, 0.335]);
        }
        solids.push({ x, z, r: 0.55, h: 0.6 });
      } else if (i % 2) {
        put(g, ball(0.42, 18, 14), paint('#f6fbff', { rough: 0.9 }), [0, 0.36, 0]);
        put(g, ball(0.3, 16, 12), paint('#f6fbff', { rough: 0.9 }), [0, 0.94, 0]);
        put(g, ball(0.22, 14, 10), paint('#f6fbff', { rough: 0.9 }), [0, 1.36, 0]);
        put(g, cone(0.045, 0.22, 8).rotateX(Math.PI / 2), paint('#ff7a2e'), [0, 1.36, 0.3]);
        put(g, cyl(0.26, 0.26, 0.05, 14), paint('#2b2b33'), [0, 1.55, 0]);
        put(g, cyl(0.16, 0.16, 0.26, 14), paint('#2b2b33'), [0, 1.69, 0]);
        put(g, new THREE.TorusGeometry(0.21, 0.05, 8, 18).rotateX(Math.PI / 2), paint('#e2475f'), [0, 1.17, 0]);
        put(g, box(0.1, 0.3, 0.05), paint('#e2475f'), [0.11, 1.02, 0.27], [-0.12, 0, 0.14]);
        snowFace(g, 1.36, 0.22, 0.94, 0.3);
        solids.push({ x, z, r: 0.45, h: 1.8 });
      } else {
        put(g, cyl(0.1, 0.12, 0.4, 8), paint('#6a4a2a'), [0, 0.2, 0]);
        for (let k = 0; k < 3; k++) put(g, cone(0.75 - k * 0.18, 0.8, 12), paint('#2f7a4a'), [0, 0.7 + k * 0.45, 0]);
        put(g, ball(0.12), glow('#ffd23f', 1, 2.8), [0, 2.05, 0]);
        for (let k = 0; k < 9; k++) {
          const a = k * 2.4, h = 0.55 + k * 0.14, r = 0.62 - k * 0.055;
          put(g, ball(0.06), glow(['#ff5d97', '#8fe0ff', '#ffd23f'][k % 3], 0.7, 2.4), [Math.sin(a) * r, h, Math.cos(a) * r]);
        }
        solids.push({ x, z, r: 0.6, h: 2 });
      }
    });
    bake(root);
    applyStyle(root);
    const entry = { root, solids };
    this.built.set(id, entry);
    return entry;
  }

  apply() {
    const season = this.season;
    for (const [id, entry] of this.built) entry.root.visible = id === season?.id;
    // Seul le décor de la saison en cours arrête la marche.
    const list = this.walk.solids;
    for (const s of this.solids) {
      const i = list.indexOf(s);
      if (i >= 0) list.splice(i, 1);
    }
    this.solids = [];
    this.points.visible = false;
    if (!season) {
      if (this.walk.grid) this.walk.grid.seen = -1;
      return;
    }
    const entry = this.decor(season.id);
    entry.root.visible = true;
    this.solids = entry.solids;
    list.push(...this.solids);
    if (this.walk.grid) this.walk.grid.seen = -1;
    const colors = this.points.geometry.attributes.color, tint = new THREE.Color();
    this.flakes.forEach((f, i) => tint.set(season.flakes[Math.floor(f.c * season.flakes.length)]).toArray(colors.array, i * 3));
    colors.needsUpdate = true;
  }

  // Les flocons suivent celui qui regarde ; « dusk » allume les lucioles de l'été.
  update(dt, time, focus, { outdoors, dusk, light }) {
    const season = this.season;
    this.root.visible = outdoors;
    const falling = season && outdoors && !reducedMotion && !light && (season.id !== 'ete' || dusk > 0.45);
    this.points.visible = Boolean(falling);
    if (!falling) return;
    const p = this.points.geometry.attributes.position, wrap = (v, c) => c + ((((v - c) % SPAN) + SPAN * 1.5) % SPAN) - SPAN / 2;
    this.flakes.forEach((f, i) => {
      f.y -= dt * season.fall * f.s;
      if (f.y < 0) f.y += TALL;
      else if (f.y > TALL) f.y -= TALL;
      const low = season.id === 'ete';
      p.setXYZ(i, wrap(f.x + Math.sin(time * 0.6 + f.p) * 0.8, focus.x), low ? 0.4 + (f.y % 3) + Math.sin(time * 2 + f.p) * 0.3 : f.y, wrap(f.z + Math.cos(time * 0.5 + f.p) * 0.8, focus.z));
    });
    p.needsUpdate = true;
  }
}
