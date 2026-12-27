// Les grandes vagues, au-delà de la ligne de bouées : une houle qui roule vers la plage, dont on
// choisit la hauteur, le rythme et la couleur, et qui porte les nageurs. La mer est commune aux deux
// joueurs : ils voient les mêmes vagues, même en écran partagé.
import { THREE } from '../core.js';
import { MER } from '../layout.js';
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

const FROM = MER.x0 + 16.5, TO = MER.x1 - 0.4, SIDE = MER.half - 0.6;
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// Plate au ras des bouées et sur les bords, pleine au large.
const envelope = (x, z) => smooth(FROM, FROM + 8, x) * (1 - smooth(TO - 5, TO, x)) * (1 - smooth(SIDE - 8, SIDE, Math.abs(z - MER.z)));
// De 0 (creux) à 1 (crête) : des rouleaux un peu tordus qui avancent vers le sable.
const swell = (x, z, t) => (Math.sin(x * 0.58 + t * 1.25 + Math.sin(z * 0.11) * 1.3 + Math.sin(z * 0.043 + 1.7) * 1.1) + 1) / 2;
export const waveHeight = (x, z) => sea.now * envelope(x, z) * swell(x, z, sea.clock) ** 2.2;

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
  const wide = TO - FROM, deep = SIDE * 2, nx = 56, nz = 130;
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
      c.copy(low).lerp(high, s * s);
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

  const rumble = new WeakMap();
  ctx.updaters.push((dt, time) => {
    const walkers = [...ctx.walkers()];
    // La houle ne se recalcule que si quelqu'un peut la voir.
    const near = walkers.some(({ walk }) => Math.hypot(walk.pos.x - mesh.position.x, walk.pos.z - MER.z) < 150);
    sea.clock += dt * PACES[sea.pace].k;
    const want = HEIGHTS[sea.height].h;
    sea.now += (want - sea.now) * Math.min(1, dt * 1.6);
    if (near || shown !== sea.tint) shape();
    for (const { walk, guest } of walkers) {
      const s = walk.stance;
      if (s?.kind !== 'swim') continue;
      const y = waveHeight(walk.pos.x, walk.pos.z);
      s.wave = y;
      // Une grosse crête passe sur le nageur : de l'écume et un grondement.
      const wait = (rumble.get(walk) ?? 0) - dt;
      if (wait <= 0 && sea.now > 1.2 && y > sea.now * 0.8) {
        rumble.set(walk, 2.5);
        for (let i = 0; i < 5; i++) ctx.effects.spray.emit?.(tmp.set(walk.pos.x + (Math.random() - 0.5) * 2, y + 0.3, walk.pos.z + (Math.random() - 0.5) * 2), up, '#eefcff', 0.7);
        sound.hiss(0.7, { freq: 700, q: 0.6, gain: 0.22, to: 260 });
      } else rumble.set(walk, wait);
    }
  });

  banner(ctx, FROM - 0.5, MER.z - 12, 'Les Grandes Vagues', '#1795ad', Math.PI / 2, 4.6);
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
