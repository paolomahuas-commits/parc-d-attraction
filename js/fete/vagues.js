// Les grandes vagues, au-delà de la ligne de bouées : une houle qui roule vers la plage, dont on
// choisit la hauteur, le rythme et la couleur, et qui porte les nageurs. La mer est commune aux deux
// joueurs : ils voient les mêmes vagues, même en écran partagé.
// Une grosse crête renverse le nageur qui ne l'esquive pas (il ne se noie jamais), et plus la mer est
// forte, plus l'eau monte sur le sable.
import { THREE } from '../core.js';
import { MER, FETE } from '../layout.js';
import { spot, banner } from './outils.js';
import { sound } from '../audio.js';

const HEIGHTS = [
  { name: 'mer d’huile', label: 'Mer d’huile', h: 0.05 },
  { name: 'clapotis', label: 'Clapotis', h: 0.3 },
  { name: 'belles vagues', label: 'Belles vagues', h: 0.85 },
  { name: 'grosses vagues', label: 'Grosses vagues', h: 1.7 },
  { name: 'vagues géantes', label: 'Vagues géantes', h: 3 },
];
const PACES = [
  { name: 'très lente', label: 'Très lente', k: 0.45 },
  { name: 'tranquille', label: 'Tranquille', k: 0.7 },
  { name: 'normale', label: 'Normale', k: 1 },
  { name: 'vive', label: 'Vive', k: 1.45 },
  { name: 'déchaînée', label: 'Déchaînée', k: 2 },
];
const TINTS = [
  { name: 'turquoise', label: 'Lagon turquoise', deep: '#1795ad', high: '#57dccb' },
  { name: 'bleu océan', label: 'Bleu océan', deep: '#1b4fa8', high: '#4d9ae8' },
  { name: 'émeraude', label: 'Vert émeraude', deep: '#0f7a58', high: '#4fd39a' },
  { name: 'couchant', label: 'Rose du couchant', deep: '#a84a86', high: '#ffa18f' },
  { name: 'nuit', label: 'Violet de nuit', deep: '#3b2f8c', high: '#8f7cf0' },
];

const sea = { height: 2, pace: 2, tint: 0, now: HEIGHTS[2].h, clock: 0 };

const FROM = MER.x0 + 16.5, TO = FROM + 56, SIDE = MER.half - 0.6; // au-delà : le grand large, calme et profond
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// Plate au ras des bouées et sur les bords, pleine au large.
const envelope = (x, z) => smooth(FROM, FROM + 8, x) * (1 - smooth(TO - 5, TO, x)) * (1 - smooth(SIDE - 8, SIDE, Math.abs(z - MER.z)));
// De 0 (creux) à 1 (crête) : des rouleaux un peu tordus qui avancent vers le sable.
const swell = (x, z, t) => (Math.sin(x * 0.58 + t * 1.25 + Math.sin(z * 0.11) * 1.3 + Math.sin(z * 0.043 + 1.7) * 1.1) + 1) / 2;
export const waveHeight = (x, z, ahead = 0) => sea.now * envelope(x, z) * swell(x, z, sea.clock + ahead) ** 2.2;

export const seaPower = () => sea.now; // la force de la mer, en mètres de crête
const BIG = 1.1; // au-delà, une crête renverse qui la prend de face
const RUNUP = [0, 0.8, 2.2, 4.2, 6.5]; // de combien l'eau avance sur le sable, en mètres
let reach = RUNUP[2];
// Le bord de l'eau sur la plage : il avance quand une crête arrive, puis se retire.
const shore = (z) => MER.x0 - reach * (0.3 + 0.7 * swell(MER.x0, z, sea.clock - 0.5));

// L'eau qui monte sur le sable, et son liseré d'écume.
function runup(ctx) {
  const strip = (color, opacity, y, order) => {
    const geo = new THREE.PlaneGeometry(1, MER.half * 2, 1, 180).rotateX(-Math.PI / 2);
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.25, transparent: true, opacity, depthWrite: false });
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(0, y, MER.z);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    ctx.moving.add(mesh);
    return Object.assign(geo.attributes.position, { material });
  };
  const water = strip('#57dccb', 0.55, 0.075, 1), foam = strip('#ffffff', 0.85, 0.09, 2);
  const shape = () => {
    for (let i = 0; i < water.count; i++) {
      const z = water.getZ(i) + MER.z, front = shore(z), left = i % 2 === 0;
      water.setX(i, left ? front : MER.x0 + 1.2);
      foam.setX(i, left ? front - 0.1 : front + Math.min(0.45, 0.1 + reach * 0.09));
    }
    water.needsUpdate = foam.needsUpdate = true;
  };
  return { shape, tint: (color) => water.material.color.set(color) };
}

const choose = (ctx, guest, key, list, i, text) => {
  sea[key] = i;
  sound.note(5 + i * 2, 0.12);
  ctx.open('toast', guest, text(list[i]));
};
const SAID = {
  height: (o) => `Mer réglée : ${o.name}.`,
  pace: (o) => `Allure de la houle : ${o.name}.`,
  tint: (o) => `Couleur de l’eau : ${o.name}.`,
};

// Les trois réglages, pour le menu « Personnaliser » du nageur.
export const waveSettings = (ctx, walk) => [
  ['height', 'Vagues', HEIGHTS], ['pace', 'Houle', PACES], ['tint', 'Eau', TINTS],
].map(([key, title, list]) => ({
  id: `mer-${key}`, title, names: list.map((o) => o.name), at: sea[key],
  set: (i, p) => choose(ctx, p.guest, key, list, i, SAID[key]),
}));

export function bigWaves(ctx) {
  const wide = TO - FROM, deep = SIDE * 2, nx = 76, nz = 150;
  const geo = new THREE.PlaneGeometry(wide, deep, nx, nz).rotateX(-Math.PI / 2);
  const count = geo.attributes.position.count;
  const colors = new THREE.BufferAttribute(new Float32Array(count * 4), 4);
  geo.setAttribute('color', colors);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.08, transparent: true, depthWrite: true }));
  mesh.position.set(FROM + wide / 2, 0.065, MER.z);
  mesh.receiveShadow = false;
  ctx.moving.add(mesh);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), Math.hypot(wide, deep) / 2 + 3);
  const at = geo.attributes.position;
  const low = new THREE.Color(), high = new THREE.Color(), white = new THREE.Color('#f4fdff'), c = new THREE.Color();
  const tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 3, 0);
  let shown = -1;

  const shape = () => {
    const tint = TINTS[sea.tint];
    low.set(tint.deep);
    high.set(tint.high);
    const foam = Math.min(1, sea.now * 1.3);
    for (let i = 0; i < count; i++) {
      const x = at.getX(i) + mesh.position.x, z = at.getZ(i) + MER.z;
      const env = envelope(x, z), s = swell(x, z, sea.clock);
      at.setY(i, sea.now * env * s ** 2.2);
      // Plus on est loin, plus l'eau est profonde, et sombre.
      c.copy(low).lerp(high, s * s).multiplyScalar(1 - 0.5 * smooth(FROM + 6, TO - 6, x));
      // L'écume coiffe les crêtes, d'autant plus que la mer est forte.
      const lip = Math.max(0, s - 0.86) / 0.14;
      c.lerp(white, lip * lip * foam * env);
      colors.setXYZW(i, c.r, c.g, c.b, Math.min(1, env * 1.6) * 0.94);
    }
    at.needsUpdate = colors.needsUpdate = true;
    geo.computeVertexNormals();
    shown = sea.tint;
  };
  shape();

  const rumble = new WeakMap(), crests = new WeakMap(), taught = new WeakSet();
  const beach = runup(ctx);
  let wet = -1;

  // La crête renverse le nageur : il se débat, remonte en appuyant sur A, puis reprend son souffle.
  const knock = (walk, guest, s) => {
    Object.assign(s, { dive: undefined, leap: undefined, float: false, under: 0, splashing: 0, hit: { t: 0, taps: 0, need: walk.level === 'enfant' ? 2 : 4 } });
    for (let i = 0; i < 26; i++) ctx.effects.water.emit(tmp.set(walk.pos.x + (Math.random() - 0.5) * 2.4, (s.wave ?? 0) + 0.4, walk.pos.z + (Math.random() - 0.5) * 2.4), up, '#eefcff', 0.9);
    sound.splash();
    sound.hiss(1.4, { freq: 600, q: 0.6, gain: 0.35, to: 180 });
    ctx.open('toast', guest, 'La vague vous emporte ! Appuyez vite sur A pour remonter.');
  };
  const struggle = (dt, walk, guest, s) => {
    const hit = s.hit;
    hit.t += dt;
    // La vague pousse vers la plage, de moins en moins fort.
    walk.pos.x -= Math.max(0, 4.5 - hit.t * 2.4) * dt;
    walk.vel.set(0, 0, 0);
    if (Math.random() < dt * 16) ctx.effects.water.emit(tmp.set(walk.pos.x + (Math.random() - 0.5), (s.wave ?? 0) + 0.15, walk.pos.z + (Math.random() - 0.5)), up, '#ffffff', 0.25);
    if ((hit.t > 1.4 && hit.taps >= hit.need) || hit.t > 6) {
      delete s.hit;
      s.tired = 5;
      walk.splash(1.4);
      ctx.open('toast', guest, 'Vous revoilà à la surface. Reprenez votre souffle et éloignez-vous.');
    } else guest.tell(`Appuyez sur A ! ${Math.min(hit.taps, hit.need)}/${hit.need}`);
  };
  // Guetter la crête : on prévient, puis on juge si elle a été esquivée.
  const watch = (dt, walk, guest, s) => {
    let c = crests.get(walk);
    if (!c) crests.set(walk, (c = { last: 0, rising: false, safe: 9, due: null, warned: false }));
    const y = s.wave, lead = 1.5 * PACES[sea.pace].k;
    const dodging = s.dive !== undefined || s.under > 0 || (s.leap !== undefined && s.leap > 0.08 && s.leap < 0.9);
    c.safe = dodging ? 0 : c.safe + dt;
    if (s.tired > 0) s.tired -= dt;
    if (!c.warned && !(s.tired > 2) && y < BIG * 0.7 && waveHeight(walk.pos.x, walk.pos.z, lead) > BIG) {
      c.warned = true;
      sound.note(3, 0.2);
      if (!taught.has(walk)) {
        taught.add(walk);
        ctx.open('toast', guest, 'Grosse vague ! A : sauter par-dessus. Croix vers le haut : plonger dessous. Ou filez vers la plage.');
      } else guest.tell('Grosse vague !');
    }
    if (c.rising && y < c.last && c.last > BIG) c.due = 0.3;
    c.rising = y > c.last;
    c.last = y;
    if (c.due === null || (c.due -= dt) > 0) return;
    c.due = null;
    c.warned = false;
    if (s.tired > 2) return; // on vient de remonter : un répit
    if (c.safe < 0.6) guest.tell('Esquivée !');
    else knock(walk, guest, s);
  };

  ctx.updaters.push((dt, time) => {
    const walkers = [...ctx.walkers()];
    // La houle ne se recalcule que si quelqu'un peut la voir.
    const near = walkers.some(({ walk }) => Math.hypot(walk.pos.x - mesh.position.x, walk.pos.z - MER.z) < 150);
    sea.clock += dt * PACES[sea.pace].k;
    const want = HEIGHTS[sea.height].h;
    sea.now += (want - sea.now) * Math.min(1, dt * 1.6);
    if (near || shown !== sea.tint) shape();
    reach += (RUNUP[sea.height] - reach) * Math.min(1, dt * 0.8);
    if (wet !== sea.tint) beach.tint(TINTS[(wet = sea.tint)].high);
    if (near) beach.shape();
    for (const { walk, guest } of walkers) {
      const s = walk.stance;
      if (!s && walk.hero.id === 'walk' && Math.abs(walk.pos.z - MER.z) < MER.half && walk.pos.x < MER.x0 + 1 && walk.pos.x > shore(walk.pos.z)) {
        // Les pieds dans l'eau montée sur le sable.
        if (Math.hypot(walk.vel.x, walk.vel.z) > 0.6 && Math.random() < dt * 8) ctx.effects.water.emit(tmp.set(walk.pos.x, 0.15, walk.pos.z), up, '#dff6ff', 0.18);
      }
      if (s?.kind !== 'swim') continue;
      const y = waveHeight(walk.pos.x, walk.pos.z);
      s.wave = y;
      if (s.hit) { struggle(dt, walk, guest, s); continue; }
      watch(dt, walk, guest, s);
      // Une grosse crête passe sur le nageur : de l'écume et un grondement.
      const wait = (rumble.get(walk) ?? 0) - dt;
      if (wait <= 0 && sea.now > 1.2 && y > sea.now * 0.8) {
        rumble.set(walk, 2.5);
        for (let i = 0; i < 5; i++) ctx.effects.water.emit(tmp.set(walk.pos.x + (Math.random() - 0.5) * 2, y + 0.3, walk.pos.z + (Math.random() - 0.5) * 2), up, '#eefcff', 0.7);
        sound.hiss(0.7, { freq: 700, q: 0.6, gain: 0.22, to: 260 });
      } else rumble.set(walk, wait);
    }
  });

  banner(ctx, FROM - 0.5, FETE.plage.z - 12, 'Les Grandes Vagues', '#1795ad', Math.PI / 2, 4.6);
}

// Au poste de secours, on règle la mer sans se mouiller.
export function waveDesk(ctx, x, z) {
  spot(ctx, x, z, 'Le poste de secours : régler les vagues', 'Régler', (guest) => {
    const menu = (title, text, items) => ctx.open('menu', guest, { title, text, items });
    const pick = (key, list, text) => () => menu('La mer', text, list.map((o, i) => ({ label: o.label, run: () => choose(ctx, guest, key, list, i, SAID[key]) })));
    menu('La mer', 'Que voulez-vous régler ?', [
      { label: 'La hauteur des vagues', sub: HEIGHTS[sea.height].label, run: pick('height', HEIGHTS, 'Quelle hauteur ?') },
      { label: 'L’allure de la houle', sub: PACES[sea.pace].label, run: pick('pace', PACES, 'Quelle allure ?') },
      { label: 'La couleur de l’eau', sub: TINTS[sea.tint].label, run: pick('tint', TINTS, 'Quelle couleur ?') },
    ]);
  }, 1.6);
}
