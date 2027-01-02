// Les grandes vagues, au-delà de la ligne de bouées : une houle qui roule vers la plage, dont on
// choisit la hauteur, le rythme et la couleur, et qui porte les nageurs. La mer est commune aux deux
// joueurs : ils voient les mêmes vagues, même en écran partagé.
// Une grosse crête renverse le nageur qui ne l'esquive pas (il ne se noie jamais), et plus la mer est
// forte, plus l'eau monte sur le sable.
import { THREE } from '../core.js';
import { MER, FETE } from '../layout.js';
import { spot, banner } from './outils.js';
import { sound } from '../audio.js';
import { water, waterUniforms } from '../world.js';
import { dressWater } from '../fx/onde.js';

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
  { name: 'turquoise', label: 'Lagon turquoise', deep: '#0b7f9e', high: '#3fd0cb' },
  { name: 'bleu océan', label: 'Bleu océan', deep: '#1b4fa8', high: '#4d9ae8' },
  { name: 'émeraude', label: 'Vert émeraude', deep: '#0f7a58', high: '#4fd39a' },
  { name: 'couchant', label: 'Rose du couchant', deep: '#a84a86', high: '#ffa18f' },
  { name: 'nuit', label: 'Violet de nuit', deep: '#3b2f8c', high: '#8f7cf0' },
];

const sea = { height: 2, pace: 2, tint: 0, now: HEIGHTS[2].h, clock: 0 };

const FROM = MER.x0 + 16.5, TO = MER.x1 - 2, SIDE = MER.half - 0.6; // la ligne de bouées, et le large d'où partent les vagues
const smooth = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// Les vagues naissent au large, grossissent, déferlent avant les bouées et meurent en clapotis sur le sable.
const envelope = (x, z) => (0.1 * smooth(MER.x0 - 1, MER.x0 + 5, x) + 0.9 * smooth(FROM - 3, FROM + 13, x)) * (1 - 0.75 * smooth(FROM + 30, TO, x)) * (1 - smooth(TO - 6, TO, x)) * (1 - smooth(SIDE - 8, SIDE, Math.abs(z - MER.z)));
// Jamais deux pareilles de suite : six moyennes, trois deux fois plus hautes, puis trois petites pour souffler.
const SIZES = [0.5, 0.38, 0.55, 0.42, 0.5, 0.46, 1, 0.92, 1.06, 0.22, 0.3, 0.2];
const GAP = 15.5, SPEED = 3.1; // mètres entre deux crêtes, mètres par seconde
// Une vague : le front raide du côté de la plage, le dos en pente douce. De 0 (creux) à 1 (crête).
const swell = (x, z, t) => {
  const u = (x + Math.sin(z * 0.11) * 1.5 + Math.sin(z * 0.043 + 1.7) * 2.2 + t * SPEED) / GAP, k = Math.floor(u), d = u - k - 0.5;
  const w = d < 0 ? 0.115 : 0.2;
  return SIZES[((k % 12) + 12) % 12] * Math.exp(-(d * d) / (w * w));
};
export const waveHeight = (x, z, ahead = 0) => sea.now * envelope(x, z) * swell(x, z, sea.clock + ahead);

export const seaPower = () => sea.now; // la force de la mer, en mètres de crête
const BIG = 1.1; // au-delà, une crête renverse qui la prend de face
const RUNUP = [0, 0.8, 2.2, 4.2, 6.5]; // de combien l'eau avance sur le sable, en mètres
let reach = RUNUP[2];
// Le bord de l'eau sur la plage : il avance quand une crête arrive, puis se retire.
const shore = (z) => MER.x0 - reach * (0.3 + 0.7 * swell(MER.x0, z, sea.clock - 0.5));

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
  // Une seule nappe, du sable jusqu'au large ; la carte graphique dessine les vagues, avec la même
  // formule que « waveHeight » pour que les nageurs montent et descendent avec elles.
  const west = MER.x0 - 9, wide = TO + 2 - west, deep = MER.half * 2;
  const geo = new THREE.PlaneGeometry(wide, deep, 250, 120).rotateX(-Math.PI / 2);
  const f = (v) => v.toFixed(4);
  const material = new THREE.MeshStandardMaterial({ transparent: true, normalMap: water().normals });
  dressWater(material, waterUniforms, { calm: 0.3 });
  const own = { uMer: { value: sea.now }, uTemps: { value: 0 }, uBord: { value: reach } };
  const plain = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    plain(shader, renderer);
    Object.assign(shader.uniforms, own);
    const wave = `
      uniform float uMer, uTemps, uBord;
      float merTaille(float k) {
        float i = mod(k, 12.0);
        ${SIZES.map((v, i) => `${i ? 'else ' : ''}if (i < ${i}.5) return ${f(v)};`).join('\n        ')}
        return 0.0;
      }
      float merPli(vec2 p) { return p.x + sin(p.y * 0.11) * 1.5 + sin(p.y * 0.043 + 1.7) * 2.2; }
      float merHoule(vec2 p) {
        float u = (merPli(p) + uTemps * ${f(SPEED)}) / ${f(GAP)}, k = floor(u), d = u - k - 0.5, w = d < 0.0 ? 0.115 : 0.2;
        return merTaille(k) * exp(-(d * d) / (w * w));
      }
      float merPlace(vec2 p) {
        return (0.1 * smoothstep(${f(MER.x0 - 1)}, ${f(MER.x0 + 5)}, p.x) + 0.9 * smoothstep(${f(FROM - 3)}, ${f(FROM + 13)}, p.x)) * (1.0 - 0.75 * smoothstep(${f(FROM + 30)}, ${f(TO)}, p.x))
          * (1.0 - smoothstep(${f(TO - 6)}, ${f(TO)}, p.x)) * (1.0 - smoothstep(${f(SIDE - 8)}, ${f(SIDE)}, abs(p.y - ${f(MER.z)})));
      }
      float merHaut(vec2 p) { return uMer * merPlace(p) * merHoule(p); }`;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\n${wave}`)
      .replace('#include <beginnormal_vertex>', `
        vec2 lieu = position.xz + vec2(${f(west + wide / 2)}, ${f(MER.z)});
        float haut = merHaut(lieu);
        vec3 objectNormal = normalize(vec3(haut - merHaut(lieu + vec2(0.35, 0.0)), 0.35, haut - merHaut(lieu + vec2(0.0, 0.35))));`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3(position.x, haut, position.z);
        vOnde = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader.replace('uniform vec3 uDeep, uClear;', `uniform vec3 uDeep, uClear;\n${wave}`)
      .replace('float froth = 0.0;', `
        vec2 lieu = vOnde.xz;
        float u = (merPli(lieu) + uTemps * ${f(SPEED)}) / ${f(GAP)}, rang = floor(u), d = u - rang - 0.5, place = merPlace(lieu), taille = merTaille(rang);
        float creux = merHoule(lieu), force = clamp(uMer * taille * 1.1, 0.0, 1.0);
        // Le fond clair près du sable ; la vague laisse passer la lumière sous sa crête.
        float pres = 1.0 - smoothstep(${f(MER.x0)}, ${f(MER.x0 + 30)}, lieu.x);
        eau = mix(mix(eau, uDeep * 0.72, smoothstep(${f(FROM + 14)}, ${f(TO)}, lieu.x) * 0.8), uClear * 1.08 + web * uClear * 0.35, pres * 0.75);
        eau = mix(eau, uClear * 1.25, smoothstep(0.15, 0.9, creux / max(0.2, taille)) * place * 0.75);
        // L'écume : un liseré net sur la crête, un rideau qui coule sur le front, une dentelle derrière.
        float grain = ondeN(vec2(lieu.y * 1.1, lieu.x * 2.4) + rang * 3.1) * 0.5 + ondeN(lieu * 4.3 + vec2(uTemps * 0.6, 0.0)) * 0.32 + ondeN(lieu * 11.0) * 0.18;
        float casse = force * place * (1.0 - smoothstep(${f(FROM + 12)}, ${f(FROM + 42)}, lieu.x) * 0.65);
        float crete = smoothstep(0.05, 0.0, abs(d + 0.012) - 0.018 * casse) * smoothstep(0.12, 0.3, casse + grain * 0.2);
        float rideau = smoothstep(-0.16, -0.02, d) * step(d, 0.0) * smoothstep(0.62 - casse * 0.3, 0.72 - casse * 0.24, grain + casse * 0.16);
        float traine = smoothstep(0.34, 0.0, d) * step(0.0, d) * smoothstep(0.66 - casse * 0.17, 0.72 - casse * 0.15, grain);
        float froth = max(crete, max(rideau * smoothstep(0.15, 0.5, casse), traine * smoothstep(0.1, 0.4, casse) * 0.85));
        // Le bord de l'eau sur le sable : il avance et se retire avec chaque vague.
        float bord = lieu.x - (${f(MER.x0)} - uBord * (0.3 + 0.7 * merHoule(vec2(${f(MER.x0)}, lieu.y) - vec2(0.5 * ${f(SPEED)}, 0.0)))) + (grain - 0.5) * 0.9;
        if (bord < 0.0) discard;
        froth = max(froth, smoothstep(0.55, 0.3, bord) + smoothstep(0.62, 0.68, grain) * (1.0 - smoothstep(0.5, 3.4, bord)) * 0.8);
        diffuseColor.a = max(mix(0.4, 1.0, smoothstep(0.0, 9.0, bord)), clamp(froth, 0.0, 1.0)) * (1.0 - smoothstep(${f(TO - 3)}, ${f(TO + 2)}, lieu.x));`);
  };
  material.customProgramCacheKey = () => 'mer';
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(west + wide / 2, 0.085, MER.z);
  mesh.receiveShadow = true;
  ctx.moving.add(mesh);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.5, 0), Math.hypot(wide, deep) / 2 + 3);
  const tmp = new THREE.Vector3(), up = new THREE.Vector3(0, 3, 0);
  const tinted = (i) => {
    material.userData.onde.uDeep.value.set(TINTS[i].deep);
    material.userData.onde.uClear.value.set(TINTS[i].high);
  };

  const rumble = new WeakMap(), crests = new WeakMap(), taught = new WeakSet();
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
    sea.clock += dt * PACES[sea.pace].k;
    const want = HEIGHTS[sea.height].h;
    sea.now += (want - sea.now) * Math.min(1, dt * 1.6);
    reach += (RUNUP[sea.height] - reach) * Math.min(1, dt * 0.8);
    if (wet !== sea.tint) tinted((wet = sea.tint));
    own.uMer.value = sea.now;
    own.uTemps.value = sea.clock % ((GAP * 12) / SPEED); // douze vagues, et la série recommence
    own.uBord.value = reach;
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
