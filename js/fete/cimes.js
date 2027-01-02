// La forêt des cimes : les grands parcours de l'accrobranche, dans une forêt à part. Un parcours est une
// suite de plateformes reliées par des passages tirés au sort selon le thème choisi : ponts, rondins,
// poutres, tyroliennes, lianes, murs à grimper… On y court, on y saute et l'on s'y rattrape au bord.
import { THREE, applyStyle, mat, noise3, rng, settings as look } from '../core.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, beam, board, lamps, bake, bakeByArea } from '../park/kit.js';
import { canopy, conifer, tinted, foliage, bark as treeBark } from '../arbres.js';
import { apercu } from '../hiver/piste.js';
import { mount, cue, chrono, clamp, lerp, COLOURS } from '../hiver/commun.js';
import { sound } from '../audio.js';
import { critter } from './compagnons.js';

const BX = -3600, BZ = 2600, R = 1.7, HALF = 1.35;
const SAISONS = [
  ['Été', { leaves: ['#2f7a3c', '#3f9447', '#54a04e', '#6db35a'], ground: '#5d8a45' }], ['Automne', { leaves: ['#c8621f', '#e08a2a', '#b5432a', '#e8b53a'], ground: '#a8743c' }],
  ['Neige', { leaves: ['#8fb0a6', '#a9c4ba', '#c6d8d2', '#dfeae6'], ground: '#eef4fb', snow: true }], ['Nuit aux lanternes', { leaves: ['#2a5f48', '#33704f', '#3f7f5a', '#4a8c64'], ground: '#3f6a48', night: true }],
  ['Cerisiers en fleurs', { leaves: ['#ff9ac4', '#ffb3d4', '#ff7fb0', '#ffd1e6'], ground: '#7fae5a', flower: true }], ['Forêt magique', { leaves: ['#5a4ac8', '#8a5ad8', '#3f9ad0', '#c86ad8'], ground: '#3f5a7a', night: true }],
];
// Un thème : ses passages (un nom répété revient plus souvent), ses supports et son décor.
const THEMES = [
  ['Les premiers pas', { mix: 'pont pont plots pont rondins tunnel trous', help: -0.15, mot: 'des ponts larges et de petits sauts' }],
  ['Le royaume des lianes', { mix: 'liane liane pont liane plots mur tyro', wood: ['#7a5a34', '#8a6a3c', '#6a4c2c'], vines: true, mot: 'on se balance d’arbre en arbre' }],
  ['Les rondins fous', { mix: 'tonneaux rondins tonneaux plots rondins trous', mot: 'tout roule et tout se balance' }],
  ['Le grand vide', { mix: 'poutre vent poutre fil trous vent', high: 1.4, mot: 'des poutres étroites et des rafales' }],
  ['La fabrique aux marteaux', { mix: 'marteaux mobile marteaux disques ascenseur plots', gears: true, wood: ['#8a7a6a', '#9a8872', '#7a6c60'], mot: 'passez entre les marteaux' }],
  ['L’envol', { mix: 'tyro pont tremplin tyro plots tremplin', mot: 'tyroliennes et trampolines' }],
  ['La tour des géants', { mix: 'mur ascenseur pont mur tremplin rondins tyro', trunk: '#8a4630', giant: true, high: 1.25, mot: 'on grimpe le long des séquoias' }],
  ['Le village perché', { mix: 'pont tunnel pont plots rondins tyro', cabins: true, mot: 'de cabane en cabane' }],
  ['Le temple englouti', { mix: 'disques marteaux plots disques poutre mur', stone: true, vines: true, wood: ['#9a9a8a', '#a8a696', '#88897c'], mot: 'les dalles s’enfoncent sous vos pas' }],
  ['Les îles du ciel', { mix: 'mobile plots tremplin liane disques tyro mobile', sky: true, high: 1.5, mot: 'plus un arbre, rien que des îles' }],
  ['Le parcours du combattant', { mix: 'marteaux poutre tonneaux disques fil mobile vent trous liane mur', help: 0.15, mot: 'tous les passages, sans répit' }],
  ['Parcours surprise', { random: true, mot: 'personne ne sait ce qui vous attend' }],
];
const LONGUEURS = [['Petit : 1 minute', 60], ['Moyen : 2 minutes', 120], ['Grand : 3 minutes', 180], ['Très grand : 5 minutes', 300], ['Immense : 7 minutes', 420], ['Légendaire : 10 minutes', 600]];
const HAUTEURS = [['Au ras du sol : 3 m', 3], ['Dans les branches : 8 m', 8], ['Haute : 15 m', 15], ['Très haute : 25 m', 25], ['Vertigineuse : 40 m', 40]];
const NIVEAUX = [['Facile', 0.08], ['Moyen', 0.35], ['Difficile', 0.62], ['Expert', 0.85], ['Légendaire', 1.08]];
const TYROS = [['Comme prévu', null], ['Aucune', 0], ['Une de temps en temps', 0.1], ['Beaucoup', 0.28], ['Partout', 0.5]];
const VIES = [['Sans limite', Infinity], ['Dix', 10], ['Cinq', 5], ['Trois', 3], ['Une seule', 1]];
const ETAPES = [['À chaque plateforme', 1], ['Toutes les trois', 3], ['Toutes les six', 6], ['Toutes les douze', 12], ['Aucune : retour au départ', 0]];
const SAUTS = [['Naturels', 1, 1], ['Plus hauts', 1.14, 1], ['De chat', 1.12, 0.84], ['Sur la Lune', 1, 0.6], ['Lourds', 0.96, 1.08]].map(([name, up, pull]) => [name, { up, pull }]);
const COMPAGNONS = [['Un écureuil', 'ecureuil'], ['Un singe', 'singe'], ['Un perroquet', 'perroquet'], ['Un panda roux', 'panda'], ['Un hibou', 'hibou'], ['Un petit robot', 'robot'], ['Personne', null]];
const AIDES = [['Cercle doré et conseils', [1, 1]], ['Cercle doré seulement', [1, 0]], ['Conseils seulement', [0, 1]], ['Au début seulement', [0.2, 0.2]], ['Aucune', [0, 0]]];
const CASQUES = [...COLOURS];

const RUN = 4.7, LEAP = 5.6, PULL = 13.5;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const box0 = (w, h, d) => box(w, h, d, Math.min(0.02, h / 3));

// ---------- Les passages ----------
// « size(h, r) » : la longueur, la montée et la durée estimée ; « build(B) » : les appuis et le décor.
// B : le repère du passage (d mètres depuis la plateforme de départ, « l » vers la droite).
const KINDS = {
  pont: {
    size: (h, r) => [6 + r() * 4, (r() - 0.5) * 1.2, 2.2],
    build(B) {
      const w = 0.8;
      B.floor(0, B.len, 0, w, { rail: true });
      const n = Math.round(B.len / 0.42);
      for (let k = 0; k < n; k++) { const d = ((k + 0.5) * B.len) / n; put(B.still, box0(w * 2, 0.11, B.len / n - 0.06), B.plank(k), [0, B.y(d) - 0.06, d]); }
      B.ropes(w);
    },
  },
  tunnel: {
    size: (h, r) => [6 + r() * 3, (r() - 0.5) * 0.8, 2.3],
    build(B) {
      const tint = paint(['#ffb52e', '#3f7fd8', '#e2475f', '#2fbf6a'][B.i % 4], { rough: 0.5 });
      B.floor(0, B.len, 0, 0.62, { rail: true });
      put(B.still, box0(1.3, 0.12, B.len), B.plank(1), [0, B.y(B.len / 2) - 0.06, B.len / 2], [-Math.atan2(B.yb - B.ya, B.len), 0, 0]);
      for (let d = 0.3; d < B.len; d += 0.62) put(B.still, new THREE.TorusGeometry(1.12, 0.07, 7, 22, Math.PI * 1.36).rotateZ(-Math.PI * 0.18), tint, [0, B.y(d) + 0.92, d]);
      for (const a of [-0.9, -0.2, 0.5, 1.2, 1.9, 2.6, 3.3, 4]) { const x = Math.cos(a) * 1.1, y = 0.92 + Math.sin(a) * 1.1; beam(B.still, [x, B.y(0.2) + y, 0.2], [x, B.y(B.len - 0.2) + y, B.len - 0.2], 0.025, B.rope, 5); }
    },
  },
  trous: {
    size: (h, r) => [8 + r() * 3, (r() - 0.5) * 0.8, 3.6],
    build(B) {
      const gap = 0.95 + B.hard * 1.25, n = Math.max(2, Math.round((B.len - gap) / (1.5 + gap))), size = (B.len - gap * (n + 1)) / n;
      for (let k = 0; k < n; k++) {
        const d = gap + k * (size + gap);
        B.floor(d, d + size, 0, 0.62);
        for (let q = 0; q < 4; q++) put(B.still, box0(1.24, 0.11, size / 4 - 0.05), B.plank(k + q), [0, B.y(d + ((q + 0.5) * size) / 4) - 0.06, d + ((q + 0.5) * size) / 4]);
        put(B.still, box0(0.1, 0.1, size), B.flag, [0, B.y(d + size / 2) - 0.16, d + size / 2]);
      }
      B.ropes(0.95);
    },
  },
  plots: {
    size: (h, r) => [7 + r() * 4, (r() - 0.4) * 1.4, 4],
    build(B) {
      const gap = 0.75 + B.hard * 0.95, n = Math.max(2, Math.round((B.len - gap) / (0.95 + gap))), step = B.len / (n + 1), side = 0.35 + B.hard * 0.5;
      for (let k = 1; k <= n; k++) {
        const d = k * step, l = (k % 2 ? 1 : -1) * side * (0.6 + B.r() * 0.4), y = B.y(d);
        B.floor(d - 0.48, d + 0.48, l, 0.48);
        put(B.still, cyl(0.5, 0.5, 0.14, 18), B.plank(k), [-l, y - 0.07, d]);
        put(B.still, cyl(0.53, 0.53, 0.05, 18), B.flag, [-l, y - 0.13, d]);
        const deep = Math.min(y - 0.1, 9);
        put(B.still, cyl(0.16, 0.2, deep, 9), B.bark, [-l, y - 0.15 - deep / 2, d]);
        if (deep < y - 0.3) put(B.still, cone(0.2, 1.2, 9), B.bark, [-l, y - 0.15 - deep - 0.55, d], [Math.PI, 0, 0]);
      }
    },
  },
  poutre: {
    size: (h, r) => [6 + r() * 3.5, (r() - 0.5) * 0.6, 3],
    build(B) {
      const w = clamp(0.34 - B.hard * 0.14, 0.17, 0.34);
      B.floor(-0.05, B.len + 0.05, 0, w, { sway: 0.14 + B.hard * 0.5 });
      beam(B.still, [0, B.ya - w, -0.1], [0, B.yb - w, B.len + 0.1], w, B.bark, 12);
      for (let d = 0.8; d < B.len; d += 1.1) put(B.still, new THREE.TorusGeometry(w + 0.01, 0.035, 6, 18), B.flag, [0, B.y(d) - w, d]);
    },
  },
  fil: {
    size: (h, r) => [5.5 + r() * 2.5, 0, 3.4],
    build(B) {
      B.floor(-0.05, B.len + 0.05, 0, 0.16, { sway: 0.25 + B.hard * 0.55 });
      beam(B.still, [0, B.ya - 0.05, 0], [0, B.yb - 0.05, B.len], 0.055, paint('#ffd23f', { rough: 0.6 }), 8);
      for (const s of [-1, 1]) beam(B.still, [s * 0.75, B.ya + 1.15, 0], [s * 0.75, B.yb + 1.15, B.len], 0.03, B.rope, 6);
      for (let d = 0.9; d < B.len; d += 1.3) for (const s of [-1, 1]) beam(B.still, [s * 0.75, B.y(d) + 1.15, d], [0, B.y(d) - 0.02, d], 0.014, B.rope, 4);
    },
  },
  vent: {
    size: (h, r) => [8 + r() * 3, (r() - 0.5) * 0.6, 4],
    build(B) {
      B.floor(0, B.len, 0, 0.72, { gust: 1.1 + B.hard * 1.7, phase: B.r() * 6 });
      const n = Math.round(B.len / 0.5);
      for (let k = 0; k < n; k++) { const d = ((k + 0.5) * B.len) / n; put(B.still, box0(1.44, 0.1, B.len / n - 0.1), B.plank(k), [0, B.y(d) - 0.05, d]); }
      // Les manches à air annoncent le sens de la rafale.
      for (const d of [1, B.len - 1]) {
        put(B.still, cyl(0.045, 0.05, 2.9, 7), B.bark, [1.05, B.y(d) + 1.3, d]);
        const sock = B.mover(B.len / 2, {});
        const pivot = group(sock, 1.05, B.y(d) + 2.65, d);
        for (let k = 0; k < 4; k++) put(pivot, cyl(0.2 - k * 0.03, 0.17 - k * 0.03, 0.34, 12).rotateZ(Math.PI / 2), paint(k % 2 ? '#ffffff' : '#ff6a2e'), [0.25 + k * 0.33, 0, 0]);
        sock.userData.tick = (t) => { const g = gustAt(t); pivot.rotation.y = g > 0 ? Math.PI : 0; pivot.rotation.z = -(1 - Math.min(1, Math.abs(g) * 1.6)) * 1.25; };
      }
    },
  },
  rondins: {
    size: (h, r) => [8 + r() * 3, (r() - 0.5) * 0.8, 4.4],
    build(B) {
      const gap = 0.7 + B.hard * 0.75, n = Math.max(2, Math.round((B.len - gap) / (1.35 + gap))), size = (B.len - gap * (n + 1)) / n;
      B.gantry();
      for (let k = 0; k < n; k++) {
        const d = gap + k * (size + gap) + size / 2, amp = 0.3 + B.hard * 0.75, speed = 1.05 + B.hard * 0.55, phase = k * 1.9 + B.r() * 2, y = B.y(d);
        const g = B.mover(d, { l: (t) => Math.sin(t * speed + phase) * amp });
        B.floor(d - size / 2, d + size / 2, 0, 0.62, { on: g });
        for (const s of [-0.31, 0.31]) put(g, cyl(0.28, 0.28, size, 12).rotateX(Math.PI / 2), B.bark, [s, y - 0.28, d]);
        for (const q of [-1, 1]) for (const s of [-0.58, 0.58]) beam(g, [s, y - 0.1, d + q * (size / 2 - 0.1)], [s * 0.25, y + 3, d + q * (size / 2 - 0.1)], 0.02, B.rope, 4);
      }
    },
  },
  mobile: {
    size: (h, r) => [7.5 + r() * 2, (r() - 0.5) * 0.6, 5],
    build(B) {
      const gap = 0.7 + B.hard * 0.6, amp = B.len / 2 - 0.95 - gap, speed = 0.8 + B.hard * 0.45, d = B.len / 2, y = (B.ya + B.yb) / 2, phase = B.r() * 6;
      const g = B.mover(d, { s: (t) => Math.sin(t * speed + phase) * amp });
      B.floor(d - 0.95, d + 0.95, 0, 0.95, { on: g, y });
      put(g, box0(1.9, 0.16, 1.9), B.plank(0), [0, y - 0.08, d]);
      put(g, box0(2, 0.07, 2), B.flag, [0, y - 0.18, d]);
      put(g, cyl(0.08, 0.5, 0.5, 14), B.iron, [0, y - 0.45, d]);
      for (const s of [-1, 1]) for (const q of [-1, 1]) beam(g, [s * 0.9, y, d + q * 0.9], [s * 0.15, y + 2.9, d], 0.022, B.rope, 4);
      put(g, cyl(0.16, 0.16, 0.12, 14).rotateZ(Math.PI / 2), B.iron, [0, y + 3, d]);
      beam(B.still, [0, B.ya + 3.1, -0.4], [0, B.yb + 3.1, B.len + 0.4], 0.035, B.iron, 6);
      B.posts();
    },
  },
  ascenseur: {
    size: (h, r) => [3.6, 2.6 + r() * 2.2, 4.6],
    build(B) {
      const d = B.len / 2, mid = (B.ya + B.yb) / 2, amp = (B.yb - B.ya) / 2 + 0.1, speed = 0.85 + B.hard * 0.4, phase = B.r() * 6;
      const g = B.mover(d, { y: (t) => Math.sin(t * speed + phase) * amp });
      B.floor(d - 1.05, d + 1.05, 0, 1.05, { on: g, y: mid, lift: true });
      put(g, cyl(1.1, 1, 0.18, 22), B.plank(1), [0, mid - 0.09, d]);
      put(g, ring(1.1, 0.06, 26), B.flag, [0, mid - 0.04, d]);
      for (const s of [-1, 1]) {
        put(g, box0(0.2, 0.3, 0.3), B.iron, [s * 1.2, mid - 0.1, d]);
        beam(B.still, [s * 1.3, B.ya - 1, d], [s * 1.3, B.yb + 2.4, d], 0.07, B.iron, 8);
      }
      beam(B.still, [-1.3, B.yb + 2.4, d], [1.3, B.yb + 2.4, d], 0.07, B.iron, 8);
      put(B.still, cyl(0.3, 0.3, 0.1, 18).rotateX(Math.PI / 2), B.flag, [0, B.yb + 2.4, d]);
    },
  },
  disques: {
    size: (h, r) => [8 + r() * 3, (r() - 0.5) * 0.6, 3.8],
    build(B) {
      const gap = 0.7 + B.hard * 0.85, n = Math.max(2, Math.round((B.len - gap) / (1.3 + gap))), step = B.len / (n + 1);
      for (let k = 1; k <= n; k++) {
        const d = k * step, l = (B.r() - 0.5) * B.hard * 1.2, y = B.y(d), g = B.mover(d, { sink: 0.9 + B.hard * 1.6 });
        B.floor(d - 0.65, d + 0.65, l, 0.65, { on: g });
        put(g, cyl(0.68, 0.6, 0.2, 20), B.stone, [-l, y - 0.1, d]);
        put(g, ring(0.5, 0.03, 24), glow('#7dffd0', 0.9, 2.4), [-l, y + 0.01, d]);
        put(g, cyl(0.12, 0.3, 1.1, 10), B.stone, [-l, y - 0.7, d]);
      }
    },
  },
  tonneaux: {
    size: (h, r) => [7 + r() * 3, (r() - 0.5) * 0.4, 3.4],
    build(B) {
      const n = B.len > 8.4 ? 3 : 2, size = B.len / n - 0.22;
      for (let k = 0; k < n; k++) {
        const d = (k + 0.5) * (B.len / n), turn = (k + B.i) % 2 ? 1 : -1, v = 0.55 + B.hard * 1.25, y = B.y(d), g = B.mover(d, {}), drum = group(g, 0, y - 0.62, d);
        B.floor(d - size / 2 - 0.05, d + size / 2 + 0.05, 0, 0.5, { spin: turn * v });
        put(drum, cyl(0.62, 0.62, size, 20).rotateX(Math.PI / 2), B.plank(k), [0, 0, 0]);
        for (let a = 0; a < 8; a++) put(drum, box0(0.1, 0.05, size), B.plank(k + 1), [Math.cos((a * Math.PI) / 4) * 0.62, Math.sin((a * Math.PI) / 4) * 0.62, 0], [0, 0, (a * Math.PI) / 4 + Math.PI / 2]);
        for (const q of [-1, 1]) put(drum, new THREE.TorusGeometry(0.63, 0.05, 7, 26), B.iron, [0, 0, q * (size / 2 - 0.15)]);
        g.userData.tick = (t) => { drum.rotation.z = (turn * v * t) / 0.62; };
      }
      beam(B.still, [0, B.ya - 0.62, -0.1], [0, B.yb - 0.62, B.len + 0.1], 0.09, B.iron, 8);
    },
  },
  marteaux: {
    size: (h, r) => [9 + r() * 3, 0, 5],
    build(B) {
      B.floor(0, B.len, 0, 1.05);
      const n = Math.round(B.len / 0.46);
      for (let k = 0; k < n; k++) { const d = ((k + 0.5) * B.len) / n; put(B.still, box0(2.1, 0.12, B.len / n - 0.05), B.plank(k), [0, B.y(d) - 0.06, d]); }
      const many = B.len > 10.5 ? 3 : 2;
      for (let k = 0; k < many; k++) {
        const d = ((k + 0.5) * B.len) / many, y = B.y(d), speed = 1.25 + B.hard * 0.75, phase = k * 2.1 + B.r() * 2, g = B.mover(d, {}), arm = group(g, 0, y + 4.1, d);
        put(arm, cyl(0.06, 0.06, 3.2, 8), B.iron, [0, -1.6, 0]);
        put(arm, cyl(0.42, 0.42, 1, 18).rotateZ(Math.PI / 2), B.bark, [0, -3.3, 0]);
        for (const s of [-1, 1]) put(arm, cyl(0.45, 0.45, 0.1, 18).rotateZ(Math.PI / 2), paint('#e2475f', { rough: 0.5 }), [s * 0.45, -3.3, 0]);
        g.userData.tick = (t) => { arm.rotation.z = Math.sin(t * speed + phase) * 1.02; };
        // Au plus bas, le marteau balaie la passerelle à hauteur de poitrine.
        B.hit(d, (t) => { const a = Math.sin(t * speed + phase) * 1.02; return { l: -Math.sin(a) * 3.3, y: y + 4.1 - Math.cos(a) * 3.3, v: -Math.cos(t * speed + phase) }; }, 0.5);
        for (const s of [-1, 1]) beam(B.still, [s * 1.5, y - 0.3, d], [s * 1.2, y + 4.1, d], 0.1, B.bark, 8);
        beam(B.still, [-1.4, y + 4.1, d], [1.4, y + 4.1, d], 0.11, B.bark, 8);
      }
    },
  },
  tremplin: {
    size: (h, r) => [7.4, 1.8 + r(), 3.4],
    build(B) {
      for (const [k, d] of [[0, 2.1], [1, 5.1]]) {
        const y = lerp(B.ya, B.yb, k ? 0.4 : 0) - 0.5;
        B.floor(d - 1, d + 1, 0, 1, { y, bounce: k ? 8.2 : 7.4 });
        put(B.still, ring(1.02, 0.1, 30), B.flag, [0, y, d]);
        put(B.still, cyl(0.95, 0.95, 0.04, 26), paint('#2b3350', { rough: 0.9 }), [0, y - 0.02, d]);
        put(B.still, ring(0.45, 0.03, 24), glow('#7dffea', 1, 2.4), [0, y + 0.02, d]);
        for (let a = 0; a < 4; a++) { const x = Math.cos(a * 1.571 + 0.78), z = Math.sin(a * 1.571 + 0.78); beam(B.still, [x, y, d + z], [x * 1.5, y + 4.6, d + z * 1.3], 0.025, B.rope, 4); }
      }
    },
  },
  liane: {
    size: (h, r) => [6.6 + h * 1.2, (r() - 0.5) * 0.6, 4.2],
    build(B) {
      const mid = B.len / 2, amp = mid - 0.55, speed = 1.35, phase = B.r() * 6, high = 6.2, y = (B.ya + B.yb) / 2;
      const g = B.mover(mid, {}), rope = group(g, 0, y + high + 1.1, mid), long = high - 0.4;
      for (let k = 0; k < 9; k++) put(rope, cyl(0.055, 0.055, long / 9 + 0.02, 7), paint(k % 2 ? '#5f8a3a' : '#6f9a44', { rough: 1 }), [Math.sin(k * 1.7) * 0.03, (-long * (k + 0.5)) / 9, 0]);
      for (let k = 2; k < 9; k += 2) put(rope, cone(0.09, 0.3, 4), paint('#7fb84a', { rough: 0.9 }), [0.1, (-long * k) / 9, 0], [0, 0, -1.3]);
      put(rope, ball(0.13), glow('#ffd23f', 0.9, 2.2), [0, -long, 0]);
      const swing = (t) => Math.sin(t * speed + phase);
      g.userData.tick = (t) => { rope.rotation.x = -Math.asin((swing(t) * amp) / long); };
      B.span.rope = (t) => { const x = swing(t) * amp; return { s: B.a + mid + x, y: y + high + 1.1 - Math.sqrt(long * long - x * x), v: Math.cos(t * speed + phase) * amp * speed }; };
      beam(B.still, [0, B.ya + high + 1.1, -0.4], [0, B.yb + high + 1.1, B.len + 0.4], 0.1, B.bark, 8);
      B.posts(high + 1.1);
    },
  },
  tyro: {
    size: (h, r) => { const long = 24 + r() * 26; return [long, -long * 0.13, 2.2 + long / 9.5]; },
    build(B) {
      const sag = (k) => lerp(B.ya, B.yb, k) + 2.15 - Math.sin(Math.PI * k) * B.len * 0.03;
      B.span.cable = sag;
      for (let k = 0; k < 14; k++) beam(B.still, [0, sag(k / 14), (k / 14) * B.len], [0, sag((k + 1) / 14), ((k + 1) / 14) * B.len], 0.035, B.iron, 6);
      for (const [d, y] of [[-0.9, B.ya], [B.len + 0.9, B.yb]]) { for (const s of [-1, 1]) beam(B.still, [s * 1.1, y, d], [0, y + 2.35, d], 0.1, B.bark, 8); }
      // De quoi pencher d'un côté ou de l'autre.
      for (let d = 9; d < B.len - 7; d += 7.5 - B.hard * 2) {
        const l = (B.r() < 0.5 ? -1 : 1) * 0.85, k = d / B.len;
        if (B.r() < 0.35 + B.hard * 0.5) {
          put(B.still, ball(0.62, 12, 9), B.leaf(B.r() * 4 | 0), [-l, sag(k) - 1.25, d], null, [1, 1.1, 0.8]);
          beam(B.still, [-l, sag(k) - 0.7, d], [-l * 2.4, sag(k) + 2.4, d], 0.05, B.bark, 6);
          B.span.brush = [...(B.span.brush ?? []), { s: B.a + d, l }];
        }
      }
    },
  },
  mur: {
    size: (h, r) => [1.5, 3 + r() * 2.6, 3.6],
    build(B) {
      B.floor(-0.05, B.len, 0, 1.3);
      for (let k = 0; k < 3; k++) put(B.still, box0(2.6, 0.13, 0.46), B.plank(k), [0, B.ya - 0.07, 0.25 + k * 0.5]);
      const z = B.len - 0.06, tall = B.yb - B.ya;
      B.span.wall = true;
      put(B.still, box0(2.9, tall, 0.12), B.theme.stone ? B.stone : B.plank(2), [0, B.ya + tall / 2 - 0.05, z + 0.08]);
      for (let y = 0.35, k = 0; y < tall - 0.1; y += 0.42, k++) for (const x of [-0.95, -0.32, 0.32, 0.95]) put(B.still, ball(0.1, 8, 6), paint(['#ffb52e', '#e2475f', '#3f7fd8', '#2fbf6a'][(k + Math.round(x * 3) + 8) % 4], { rough: 0.5 }), [x + ((k % 2) - 0.5) * 0.24, B.ya + y, z - 0.02], null, [1.3, 0.8, 0.8]);
    },
  },
};
// Le vent souffle par rafales, tantôt d'un côté, tantôt de l'autre : même rafale pour tout le monde.
export const gustAt = (t) => { const k = t / 3.4, n = Math.floor(k), u = k - n; return u < 0.35 ? 0 : (noise3(n * 3.7, 2, 5) > 0.5 ? 1 : -1) * Math.sin(((u - 0.35) / 0.65) * Math.PI); };

const ASTUCES = {
  pont: 'Stick en avant : courez jusqu’au bout', tunnel: 'Stick en avant : traversez le tunnel', trous: 'A : sautez par-dessus les trous', plots: 'A : sautez de plot en plot',
  poutre: 'Gardez l’équilibre : redressez-vous avec le stick', fil: 'Le fil tangue : corrigez doucement avec le stick', vent: 'Rafale ! Penchez-vous contre le vent', rondins: 'Attendez que le rondin revienne, puis A',
  mobile: 'Attendez la plateforme, sautez, puis ressautez', ascenseur: 'Montez sur l’ascenseur et descendez tout en haut', disques: 'Les dalles s’enfoncent : ne vous arrêtez pas', tonneaux: 'Le tonneau tourne : courez de l’autre côté',
  marteaux: 'Laissez passer le marteau, puis foncez', tremplin: 'Rebondissez de toile en toile, stick en avant', liane: 'Sautez sur la liane quand elle approche, puis A pour la lâcher', tyro: 'Avancez : vous attrapez la poignée', mur: 'Stick en avant : grimpez',
};

export function treetops(ctx, { home, gestes }) {
  const root = group(ctx.moving);
  root.visible = false;
  let scene = null, V = [], S = [], H = [], spans = [], pieces = [], movers = [], hits = [], length = 0, seconds = 0, built = '', seed = 11, clock = 0, live = 0, look0 = null, hard = 0, theme = THEMES[0][1];
  const inside = new Set(); // ceux qui jouent
  const eyes = new Map(); // où se trouve chacun sur le parcours : on n'anime que ce qui est proche
  const index = (s) => { let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (S[mid] <= s) lo = mid; else hi = mid; } return lo; };
  // Un point du parcours : « s » mètres depuis le départ, « l » vers la droite.
  const at = (s, l = 0) => {
    const i = index(s), a = V[i], h0 = H[i], d = s - S[i], e = S[i + 1] - s, px = a.x + Math.sin(h0) * d, pz = a.z + Math.cos(h0) * d;
    let h = h0;
    if (d < R && i) h = h0 - wrap(h0 - H[i - 1]) * (0.5 - d / R / 2);
    else if (e < R && i < H.length - 1) h = h0 + wrap(H[i + 1] - h0) * (0.5 - e / R / 2);
    return { x: px - Math.cos(h) * l, y: line(s), z: pz + Math.sin(h) * l, heading: h };
  };
  const line = (s) => { const i = index(s), d = s - S[i] - R, n = S[i + 1] - S[i] - R * 2; return lerp(V[i].y, V[i + 1].y, clamp(d / n, 0, 1)); };
  const top = (p, s) => (typeof p.y === 'number' ? p.y : p.y(s - (p.m?.os ?? 0))) + (p.m?.oy ?? 0);
  const covers = (p, s, l, more = 0) => { const os = p.m?.os ?? 0, ol = p.m?.ol ?? 0; return s >= p.a + os - more && s <= p.b + os + more && Math.abs(l - p.l - ol) <= p.w + more; };
  // Les appuis rangés par tranche de huit mètres.
  let shelf = new Map();
  const shelve = () => { shelf = new Map(); for (const p of pieces) { const more = p.m ? 4 : 0; for (let k = Math.floor((p.a - more) / 8); k <= Math.floor((p.b + more) / 8); k++) { if (!shelf.has(k)) shelf.set(k, []); shelf.get(k).push(p); } } };
  const near = (s) => shelf.get(Math.floor(s / 8)) ?? [];
  const earth = (x, z, dx) => (noise3(x * 0.045, 2, z * 0.045) - 0.5) * 5 * THREE.MathUtils.smoothstep(Math.abs(dx), 9, 30) + THREE.MathUtils.smoothstep(Math.abs(dx), 34, 95) * 22;

  // ---------- Le tracé ----------
  const plan = (r) => {
    const names = Object.keys(KINDS), list = theme.random ? Array.from({ length: 7 }, () => names[Math.floor(r() * names.length)]) : theme.mix.split(' ');
    const rate = opt('tyros'), pool = list.filter((k) => rate === null || k !== 'tyro'), base = opt('hauteur') * (theme.high ?? 1), low = Math.max(2.8, base * 0.72), high = base * 1.6 + 4;
    V = [{ x: BX, y: clamp(base, low, high), z: BZ }];
    S = [0];
    H = [];
    spans = [];
    let time = 0, h = 0, aim = 0, last = '', bag = [];
    while (time < opt('longueur')) {
      // Un sac que l'on vide : tous les passages du thème reviennent, jamais deux fois de suite.
      if (!bag.length) bag = [...(pool.length ? pool : ['pont'])].sort(() => r() - 0.5);
      let kind = spans.length ? bag.pop() : 'pont';
      if (kind === last && bag.length) { bag.unshift(kind); kind = bag.pop(); }
      if (rate && r() < rate) kind = 'tyro';
      const from = V.at(-1);
      let [len, dy, secs] = KINDS[kind].size(hard, r);
      if (dy > 1.5 && from.y + dy > high) { kind = 'pont'; [len, dy, secs] = KINDS.pont.size(hard, r); }
      const up = kind === 'mur' || kind === 'ascenseur' || kind === 'tremplin';
      dy = up ? dy : clamp(from.y + dy + (base - from.y) * 0.1, low, high) - from.y;
      if (spans.length % 3 === 0) aim = (r() - 0.5) * 2.1;
      h = spans.length ? clamp(h + clamp(aim - h, -0.7, 0.7) * (0.55 + r() * 0.45), -1.1, 1.1) : 0;
      const d = len + R * 2;
      V.push({ x: from.x + Math.sin(h) * d, y: from.y + dy, z: from.z + Math.cos(h) * d });
      S.push(S.at(-1) + d);
      H.push(h);
      spans.push({ i: spans.length, kind, a: S.at(-2) + R, b: S.at(-1) - R, len });
      time += (secs + 0.9) * (1 + hard * 0.1);
      last = kind;
    }
    length = S.at(-1);
    seconds = time;
  };

  // ---------- Le décor ----------
  const build = () => {
    const r = rng(seed * 7919 + chosen.parcours * 131 + 5), season = opt('saison'), [, th] = THEMES[chosen.parcours];
    theme = th;
    hard = clamp(opt('niveau') + (theme.help ?? 0), 0.02, 1.25);
    plan(r);
    if (scene) { scene.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); scene.removeFromParent(); }
    scene = group(root);
    pieces = [];
    movers = [];
    hits = [];
    const still = group(scene), alive = group(scene), bulbs = [];
    const woods = theme.wood ?? ['#b07a45', '#a06c3a', '#bd8a55'], plank = (k) => paint(woods[Math.abs(k) % 3], { rough: theme.stone ? 1 : 0.9 }), trunkTone = theme.trunk ?? (season.flower ? '#5a4038' : '#6e4a2c');
    const bark = paint(trunkTone, { rough: 1 }), rope = paint('#d2ad66', { rough: 1 }), iron = paint('#6a7284', { metal: 0.7, rough: 0.35 }), stone = paint('#9a9c8c', { rough: 1 }), snow = paint('#f4f8fc', { rough: 0.9 });
    const leaf = (k) => paint(season.leaves[Math.abs(k) % 4], { rough: 1 });
    const tone = ['#2fae5f', '#3f7fd8', '#ffb52e', '#e2475f', '#8b4fc4'][chosen.niveau];
    const flag = paint(tone, { rough: 0.7 });

    V.forEach((v, i) => {
      const h0 = H[Math.max(0, i - 1)], h1 = H[Math.min(H.length - 1, i)], side = i % 2 ? 1 : -1, g = group(still, v.x, 0, v.z, h1), y = v.y;
      pieces.push({ a: S[i] - R, b: S[i] + R, l: 0, w: HALF + 0.12, y, rail: true, ledge: true, plat: i });
      // La plateforme ronde, sa ceinture et son garde-corps, ouvert à l'entrée et à la sortie.
      for (let k = 0; k < 7; k++) { const x = (k - 3) * 0.49, half = Math.sqrt(Math.max(0.1, R * R - x * x)); put(g, box0(0.46, 0.13, half * 2), plank(k + i), [x, y - 0.065, 0]); }
      put(g, ring(R, 0.07, 30), flag, [0, y - 0.1, 0]);
      const turn = wrap(h0 + Math.PI - h1), posts = [];
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2, shut = (i < V.length - 1 && Math.abs(wrap(a)) < 0.72) || (i > 0 && Math.abs(wrap(a - turn)) < 0.72);
        posts.push(shut ? null : [Math.sin(a) * R * 0.97, Math.cos(a) * R * 0.97]);
      }
      posts.forEach((q, k) => {
        if (!q) return;
        put(g, cyl(0.045, 0.05, 1, 7), bark, [q[0], y + 0.5, q[1]]);
        const n = posts[(k + 1) % 14];
        if (n) for (const up of [0.94, 0.5]) beam(g, [q[0], y + up, q[1]], [n[0], y + up, n[1]], 0.028, rope, 5);
      });
      if (season.snow) put(g, cyl(R * 0.8, R * 0.8, 0.02, 22), snow, [0, y + 0.006, 0]);
      if (season.night) for (let k = 0; k < 14; k += 3) if (posts[k]) { const q = at0(v, h1, posts[k][0], posts[k][1]); bulbs.push([q[0], y + 1.08, q[1]]); }
      // Ce qui porte la plateforme : un arbre, un séquoia, une colonne ou une île.
      if (theme.sky) {
        put(g, cyl(2.3, 2, 0.5, 18), leaf(i), [0, y - 0.42, 0]);
        put(g, new THREE.DodecahedronGeometry(1.8, 1), stone, [0, y - 2, 0], [0, i * 2, 0], [1, 0.75, 1]);
        put(g, cone(1.5, 3.2, 9), stone, [0, y - 3.6, 0], [Math.PI, i, 0]);
        put(g, cyl(0.1, 0.16, 1.4, 8), bark, [side * 1.95, y + 0.3, 0]);
        put(g, ball(0.75, 12, 9), leaf(i + 1), [side * 1.95, y + 1.5, 0], null, [1, 0.9, 1]);
      } else if (theme.stone) {
        put(g, cyl(1.15, 1.35, y + 3, 14), stone, [0, (y - 3.3) / 2, 0]);
        for (let q = 1.2; q < y - 0.6; q += 2.1) put(g, ring(1.24, 0.1, 22), plank(q | 0), [0, q, 0]);
        put(g, box0(3.1, 0.3, 3.1), stone, [0, y - 0.3, 0]);
        for (let k = 0; k < 4; k++) put(g, cyl(0.05, 0.03, 1.6 + (k % 3) * 0.7, 6), leaf(k), [Math.cos(k * 1.6 + 0.4) * 1.6, y - 1.1, Math.sin(k * 1.6 + 0.4) * 1.6]);
      } else {
        const big = theme.giant ? 1.35 : 0.5, off = R + big * (theme.giant ? 1.25 : 0.95), up = theme.giant ? 16 : 8.5 + r() * 2;
        put(g, cyl(big * 0.72, big * 1.2, y + up + 3, theme.giant ? 16 : 11), bark, [side * off, (y + up - 3) / 2, 0]);
        for (const q of [-0.9, 0.9]) beam(g, [side * R * 0.7, y - 0.15, q], [side * off, Math.max(0.3, y - 1.9), 0], 0.08, bark, 7);
        for (let k = 0; k < (theme.giant ? 5 : 4); k++) {
          const a = k * 1.9 + i, d = k ? 1.5 * (theme.giant ? 1.5 : 1) : 0, c = canopy([[0, 0, 0, (theme.giant ? 2.3 : 1.55) + r() * 0.5]], 11 + k, { density: 20, card: 0.95 });
          const where = [side * off + Math.cos(a) * d, y + up + 0.6 + r() * 1.2, Math.sin(a) * d];
          put(g, tinted(c.crown, season.leaves[(k + i) % 4]), treeBark(), where);
          put(g, tinted(c.leaves, season.leaves[(k + i) % 4]), foliage(season.flower ? 'fleur' : 'feuille'), where);
        }
      }
      if (theme.vines) for (let k = 0; k < 3; k++) { const x = (k - 1) * 2.6 + side, z = 2.4 + k; put(g, cyl(0.035, 0.035, 5 + k, 5), leaf(k + 1), [x + side * 2, y + 4.6, z]); put(g, ball(0.13, 8, 6), paint(['#ff7ab8', '#ffd23f', '#ff8a2e'][k]), [x + side * 2, y + 2.1 - k * 0.5, z]); }
      if (theme.cabins && i % 2 === 0) {
        // Une cabane, de l'autre côté de l'arbre, avec ses fenêtres allumées.
        const x = -side * 3.5, c = ['#c0453a', '#3f7fb8', '#d8892e', '#4f9a5a'][(i / 2) % 4 | 0];
        put(g, cyl(0.3, 0.42, y + 3, 10), bark, [x, (y - 3) / 2, 0]);
        put(g, box0(2.6, 0.16, 2.6), plank(1), [x, y - 0.08, 0]);
        put(g, box0(2.1, 1.9, 2.1), plank(0), [x, y + 0.95, 0]);
        put(g, new THREE.ConeGeometry(2.1, 1.35, 4), paint(c, { rough: 0.85 }), [x, y + 2.55, 0], [0, Math.PI / 4, 0]);
        for (const q of [-1, 1]) put(g, box0(0.62, 0.6, 0.06), glow('#ffdf8a', 0.7, 2.6), [x, y + 1.1, q * 1.06]);
        put(g, box0(0.06, 1.25, 0.66), paint('#5b3a28'), [x + side * 1.06, y + 0.63, 0]);
        put(g, cyl(0.14, 0.16, 0.9, 8), stone, [x + 0.5, y + 2.9, 0.5]);
      }
      if (theme.gears && i % 2) {
        const m = { g: group(group(alive, v.x, 0, v.z, h1), -side * 3.4, y + 0.4, 0), at: S[i] }, wheel = group(m.g), teeth = 12, size = 1.3 + (i % 3) * 0.3;
        put(wheel, cyl(size, size, 0.3, 26).rotateZ(Math.PI / 2), paint('#b8803a', { metal: 0.7, rough: 0.35 }), [0, 0, 0]);
        for (let k = 0; k < teeth; k++) { const a = (k / teeth) * Math.PI * 2; put(wheel, box0(0.28, 0.34, 0.3), paint('#b8803a', { metal: 0.7, rough: 0.35 }), [0, Math.cos(a) * (size + 0.12), Math.sin(a) * (size + 0.12)], [a, 0, 0]); }
        put(wheel, cyl(0.3, 0.3, 0.44, 14).rotateZ(Math.PI / 2), iron, [0, 0, 0]);
        beam(still, at3(v, h1, -side * 3.4, 0, -2), at3(v, h1, -side * 3.4, 0, y + 0.4), 0.16, iron, 8);
        m.g.userData.tick = (t) => { wheel.rotation.x = t * (i % 4 === 1 ? 0.7 : -0.7); };
        movers.push(m);
      }
      // Les étapes : un drapeau qui brille.
      const step = opt('etapes');
      if (i && i < V.length - 1 && step > 1 && i % step === 0) { put(g, cyl(0.05, 0.06, 2.6, 8), iron, [-side * 1.3, y + 1.3, 0]); put(g, box0(0.9, 0.55, 0.05), glow('#ffd23f', 1, 2.6), [-side * 1.78, y + 2.3, 0]); }
      if (!i || i === V.length - 1) {
        for (const s of [-1, 1]) { put(g, cyl(0.12, 0.15, 4.3, 10), bark, [s * 2.3, y + 2, i ? 0.6 : -0.4]); put(g, ball(0.25), glow('#ffd23f', 1, 2.6), [s * 2.3, y + 4.25, i ? 0.6 : -0.4]); }
        for (const q of [0, Math.PI]) { const sign = board(i ? 'Arrivée' : 'Départ', i ? '#e2475f' : '#2fae5f', 4.4, 0.95); sign.position.set(0, y + 4.2, (i ? 0.6 : -0.4) + (q ? -0.06 : 0.06)); sign.rotation.y = q; g.add(sign); }
      }
      // Devant le départ, un petit mur de verdure : on ne part pas à l'envers.
    });

    for (const span of spans) {
      const v = V[span.i], h = H[span.i], g = group(group(still, v.x, 0, v.z, h), 0, 0, R), ya = v.y, yb = V[span.i + 1].y;
      const B = {
        still: g, i: span.i, a: span.a, len: span.len, ya, yb, span, hard, r, theme, plank, leaf, bark, rope, iron, stone, flag,
        y: (d) => lerp(ya, yb, clamp(d / span.len, 0, 1)),
        floor: (d0, d1, l, w, o = {}) => pieces.push({ ...o, a: span.a + d0, b: span.a + d1, l, w, y: o.y ?? ((s) => B.y(s - span.a)), m: o.on?.userData.m }),
        mover(d, move) {
          const own = group(group(group(alive, v.x, 0, v.z, h), 0, 0, R)), m = { ...move, g: own, at: span.a + d, ol: 0, os: 0, oy: 0, dl: 0, ds: 0, load: 0, held: false };
          own.userData.m = m;
          movers.push(m);
          return own;
        },
        hit: (d, where, size) => hits.push({ s: span.a + d, where, size }),
        ropes(w) {
          for (const s of [-1, 1]) {
            for (const up of [1, 0.5]) beam(g, [s * (w + 0.05), ya + up, -0.1], [s * (w + 0.05), yb + up, span.len + 0.1], 0.028, rope, 5);
            for (let d = 0.7; d < span.len; d += 1.4) put(g, cyl(0.022, 0.022, 1, 5), rope, [s * (w + 0.05), B.y(d) + 0.5, d]);
          }
          if (season.night) for (let d = 0.8; d < span.len; d += 1.5) for (const s of [-1, 1]) { const p = at3(v, h, s * (w + 0.05), d + R, B.y(d) + 1.08); bulbs.push(p); }
        },
        posts(tall = 3.1) {
          for (const [d, y] of [[-0.4, ya], [span.len + 0.4, yb]]) {
            for (const s of [-1, 1]) beam(g, [s * 1.35, y - 0.2, d], [s * 1.2, y + tall, d], 0.1, bark, 8);
            beam(g, [-1.3, y + tall, d], [1.3, y + tall, d], 0.11, bark, 8);
          }
        },
        gantry() { B.posts(3.1); beam(g, [0, ya + 3.1, -0.4], [0, yb + 3.1, span.len + 0.4], 0.09, bark, 8); },
      };
      KINDS[span.kind].build(B);
    }
    // Chaque pièce qui bouge est soudée à part ; ce qui tourne dedans aussi.
    for (const m of movers) {
      const inner = m.g.children.filter((o) => o.isGroup);
      inner.forEach((o) => m.g.remove(o));
      bake(m.g);
      for (const o of inner) { m.g.add(o); bake(o); }
    }
    forest(r, season, still);
    bakeByArea(still, 60);
    if (bulbs.length) lamps(scene, bulbs, ['#ffdf8a', '#ffb0d8', '#a8e0ff'], 0.1);
    shelve();
    applyStyle(root);
  };
  // Du repère d'une plateforme (x vers sa gauche, z devant) au monde.
  const at0 = (v, h, x, z) => [v.x + Math.cos(h) * x + Math.sin(h) * z, v.z - Math.sin(h) * x + Math.cos(h) * z];
  const at3 = (v, h, x, z, y) => { const q = at0(v, h, x, z); return [q[0], y, q[1]]; };

  let crowns = null;
  const forest = (r, season, still) => {
    const dummy = new THREE.Object3D(), instances = (geo, pair, list, cast = true) => {
      const im = new THREE.InstancedMesh(geo, pair[look.style], list.length);
      im.userData.pair = pair;
      im.castShadow = cast;
      im.receiveShadow = true;
      list.forEach((m, i) => im.setMatrixAt(i, m));
      im.computeBoundingSphere();
      scene.add(im);
    };
    const spot = (x, y, z, ry, sx, sy, sz) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); return dummy.matrix.clone(); };
    const packs = new Map(), pack = (key, m) => { if (!packs.has(key)) packs.set(key, []); packs.get(key).push(m); };
    if (theme.sky) {
      // Rien dessous, qu'une mer de nuages et des îles lointaines.
      const mid = at(length / 2), sea = put(still, cyl(length * 0.5 + 420, length * 0.5 + 420, 0.5, 48), paint('#dcebf8', { rough: 1 }), [mid.x, Math.min(...V.map((v) => v.y)) - 27, mid.z]);
      sea.castShadow = false;
      for (let i = 0; i < length * 0.5; i++) {
        const s = r() * length, p = at(s), a = (r() < 0.5 ? -1 : 1) * (9 + r() * 46), q = at(s, a), size = 2 + r() * 4.5;
        for (let k = 0; k < 4; k++) pack(`n,${Math.floor(s / 90)}`, spot(q.x + (k - 1.5) * size * 0.8, p.y - 9 - r() * 14 + (k % 2) * size * 0.25, q.z + r() * size, 0, size, size * 0.62, size));
      }
      for (const [, list] of packs) instances(new THREE.SphereGeometry(1, 12, 9), paint('#ffffff', { rough: 1 }), list, false);
      for (let s = 20; s < length; s += 34) {
        const side = r() < 0.5 ? -1 : 1, q = at(s, side * (15 + r() * 16)), y = line(s) - 3 + r() * 8, size = 1.5 + r() * 1.8, g = group(still, q.x, y, q.z, r() * 6);
        put(g, cyl(2 * size, 1.7 * size, 0.5 * size, 16), paint(season.ground, { rough: 1 }), [0, 0, 0]);
        put(g, cone(1.75 * size, 3.4 * size, 9), paint('#8a8478', { rough: 1 }), [0, -1.9 * size, 0], [Math.PI, 0, 0]);
        put(g, cyl(0.14 * size, 0.2 * size, 1.5 * size, 8), paint('#6e4a2c', { rough: 1 }), [0.5 * size, 0.9 * size, 0]);
        put(g, ball(0.95 * size, 12, 9), paint(season.leaves[s % 4 | 0], { rough: 1 }), [0.5 * size, 2.1 * size, 0]);
      }
      return;
    }
    // Le sol, sa rivière et la forêt alentour.
    const z0 = V[0].z - 70, rows = Math.ceil((V.at(-1).z + 80 - z0) / 6), arms = [-120, -85, -60, -42, -30, -21, -14, -8, -3, 3, 8, 14, 21, 30, 42, 60, 85, 120], n = arms.length;
    const pos = [], col = [], idx = [], c = new THREE.Color(), base = new THREE.Color(season.ground), other = new THREE.Color(season.leaves[0]), mid = [];
    for (let i = 0, k = 0; i <= rows; i++) {
      const z = z0 + i * 6;
      while (k < V.length - 2 && V[k + 1].z < z) k++;
      const a = V[k], b = V[k + 1], x = a.x + (b.x - a.x) * clamp((z - a.z) / (b.z - a.z), 0, 1);
      mid.push(x);
      arms.forEach((dx, j) => {
        const wide = noise3((x + dx) * 0.06, 4, z * 0.06);
        pos.push(x + dx, earth(x + dx, z, dx) - 0.4, z);
        c.copy(base).lerp(other, clamp(wide * 1.3 - 0.35, 0, 0.75)).multiplyScalar(0.85 + noise3((x + dx) * 0.3, 1, z * 0.3) * 0.3);
        col.push(c.r, c.g, c.b);
        if (i < rows && j < n - 1) { const q = i * n + j; idx.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); }
      });
    }
    const sheet = (points, colors, faces, pair) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      g.setIndex(faces);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, pair[look.style]);
      m.userData.pair = pair;
      m.receiveShadow = true;
      scene.add(m);
    };
    sheet(pos, col, idx, soil);
    const wet = [], flow = [];
    mid.forEach((x, i) => { const z = z0 + i * 6, off = Math.sin(z * 0.045) * 4.5, w = 2.6 + Math.sin(z * 0.11); wet.push(x + off - w, -0.3, z, x + off + w, -0.3, z); if (i < mid.length - 1) flow.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); });
    sheet(wet, null, flow, season.snow ? paint('#a9d4f2', { rough: 0.15 }) : paint('#2f8fc8', { rough: 0.12, metal: 0.1 }));
    crowns ??= [0, 1, 2].map((k) => canopy([[0, 0, 0, 1.5], [1.1, -0.5, 0.3, 1], [-1, -0.35, -0.5, 1.05], [0.1, 0.9, 0.1, 1]], 40 + k, { density: 13, card: 1.5 }));
    const many = Math.min(1500, Math.round(length * 1.15) + 60), tall = opt('hauteur');
    for (let i = 0; i < many; i++) {
      const s = -30 + r() * (length + 60), side = r() < 0.5 ? -1 : 1, q = at(clamp(s, 0, length - 0.1), side * (9 + r() ** 1.5 * 42)), x = q.x, z = q.z + (s < 0 ? s : Math.max(0, s - length));
      const k = index(clamp(s, 0, length - 1));
      let free = Infinity, dx = Infinity;
      for (let j = Math.max(0, k - 5); j < Math.min(H.length, k + 6); j++) {
        const a = V[j], d = clamp((x - a.x) * Math.sin(H[j]) + (z - a.z) * Math.cos(H[j]), 0, S[j + 1] - S[j]);
        free = Math.min(free, Math.hypot(a.x + Math.sin(H[j]) * d - x, a.z + Math.cos(H[j]) * d - z));
      }
      dx = free;
      const big = theme.giant ? 1.6 : 1, size = (1.5 + r() * 0.9) * big;
      if (free < 5.2 + size * 2) continue;
      const y = Math.max(5, q.y + (r() - 0.55) * (8 + tall * 0.5)) + (dx > 30 ? 3 : 0), girth = (0.28 + r() * 0.25) * big * (theme.giant ? 2.3 : 1) * (1 + tall / 60), chunk = Math.floor(s / 80);
      pack(`t,${chunk}`, spot(x, (y - 2) / 2, z, r() * 6, girth, y + 4, girth));
      pack(`c${i % 3},${chunk}`, spot(x, y + size * 0.5, z, r() * 6, size, size * (theme.giant ? 1.5 : 1), size));
      if (tall > 12 && i % 3 === 0) pack(`c${(i + 1) % 3},${chunk}`, spot(x, y * 0.52, z, r() * 6, size * 0.8, size * 0.7, size * 0.8));
    }
    const trunk = new THREE.CylinderGeometry(0.75, 1.25, 1, 9), wood = paint(theme.trunk ?? '#5f4128', { rough: 1 });
    for (const [key, list] of packs) {
      if (key[0] === 't') { instances(trunk.clone(), wood, list); continue; }
      const k = Number(key[1]);
      instances(tinted(crowns[k].crown.clone(), season.leaves[k + (theme.vines ? 0 : 1)]), treeBark(), list);
      instances(tinted(crowns[k].leaves.clone(), season.leaves[k + (theme.vines ? 0 : 1)]), foliage(season.flower ? 'fleur' : 'feuille'), list, false);
    }
  };
  const soil = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 });

  // ---------- Les réglages ----------
  const SETTINGS = [
    ['parcours', 'Parcours', THEMES], ['longueur', 'Longueur', LONGUEURS, 1], ['niveau', 'Difficulté', NIVEAUX, 1], ['hauteur', 'Hauteur', HAUTEURS, 1], ['saison', 'Saison', SAISONS], ['tyros', 'Tyroliennes', TYROS],
    ['vies', 'Chutes permises', VIES, 1], ['etapes', 'Points de reprise', ETAPES], ['sauts', 'Sauts', SAUTS], ['compagnon', 'Compagnon', COMPAGNONS], ['casque', 'Casque', CASQUES], ['aide', 'Aide', AIDES],
  ];
  const chosen = Object.fromEntries(SETTINGS.map(([key, , , start = 0]) => [key, start])), lists = Object.fromEntries(SETTINGS.map(([key, , list]) => [key, list]));
  const opt = (key) => lists[key][chosen[key]][1];
  const SHAPE = ['parcours', 'longueur', 'niveau', 'hauteur', 'saison', 'tyros', 'etapes'];
  const ready = (fresh = false) => {
    const sign = () => SHAPE.map((k) => chosen[k]).join() + seed;
    if (fresh && scene && live === 0 && built === `${sign()}!`) { seed++; }
    if (built.replace('!', '') !== sign()) { build(); built = sign(); }
    if (fresh) built = `${sign()}!`;
  };
  const minutes = () => (seconds < 90 ? 'une minute environ' : `${Math.round(seconds / 60)} minutes environ`);
  const tell = (key) => {
    if (SHAPE.includes(key)) ready();
    const name = `${lists[key][chosen[key]][0]}`;
    if (key === 'parcours') return `${name} : ${theme.mot}. ${spans.length} passages, ${Math.round(length)} mètres.`;
    if (SHAPE.includes(key)) return `${name}. ${spans.length} passages, ${Math.round(length)} mètres, ${minutes()}.`;
    return `${name}.`;
  };
  const helmet = (parent) => { const c = paint(opt('casque'), { rough: 0.3 }); const g = group(parent); put(g, new THREE.SphereGeometry(0.185, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), c, [0, 0.19, 0]); put(g, cyl(0.2, 0.2, 0.025, 22), c, [0, 0.195, 0.03]); put(g, box0(0.05, 0.03, 0.34), paint('#ffffff'), [0, 0.365, 0]); applyStyle(g); return g; };

  // Le prochain sol où se poser, et où passe le compagnon.
  const follow = (s) => {
    s = clamp(s, 0, length);
    let before = null, after = null;
    const list = [...new Set([...near(s - 8), ...near(s), ...near(s + 8)])];
    for (const p of list) {
      const a = p.a + (p.m?.os ?? 0), b = p.b + (p.m?.os ?? 0);
      if (s >= a && s <= b) return { l: p.l + (p.m?.ol ?? 0), y: top(p, s) };
      if (b < s && (!before || b > before.b)) before = { b, p };
      if (a > s && (!after || a < after.a)) after = { a, p };
    }
    const span = spans[Math.min(index(s), spans.length - 1)];
    if (span?.cable && s > span.a) return { l: 0.5, y: span.cable((s - span.a) / span.len) - 0.5 };
    if (!before || !after) return { l: 0, y: line(s) };
    const k = (s - before.b) / (after.a - before.b), side = (p) => p.l + (p.m?.ol ?? 0);
    return { l: lerp(side(before.p), side(after.p), k), y: lerp(top(before.p, before.p.b), top(after.p, after.p.a), k) + Math.sin(Math.PI * k) * 0.75 };
  };

  // ---------- La partie ----------
  const SAY = { traversee: 'Courez, sautez, grimpez jusqu’à la dernière plateforme.', recolte: 'Ramassez les glands dorés : il en faut sept sur dix à l’arrivée.', tornade: 'Une tornade de feuilles vous poursuit : arrivez avant elle.' };
  const defi = (mode, name) => ({
    id: `cimes-${mode}`, name, kind: 'monde', verb: 'Sauter', low: mode !== 'recolte', freeze: true, rule: SAY[mode],
    buttons: [{ key: 'a', label: 'Sauter' }],
    result: (run) => (mode === 'recolte' ? `Glands dorés : ${run.s?.got ?? 0} sur ${run.s?.total ?? 0}` : `Temps : ${chrono(run.score)} · Chutes : ${run.s?.falls ?? 0}`),
    start(run) {
      if (!run.match || run.p.n === run.match.players[0].n) ready(true);
      live++;
      inside.add(run.p.guest);
      root.visible = true;
      run.p.guest.cut = true;
      ctx.park.rideau?.();
      const own = group(ctx.moving), thing = new THREE.Group(), ride = mount({ moving: ctx.moving, floor: () => 0 }, run, thing, { pose: 'course', seat: [0, 0, 0], cam: [7.4, 0.42] });
      const mate = opt('compagnon') ? critter(opt('compagnon')) : null, r = rng((seed * 91 + 17) | 0), nuts = [];
      run.p.walk.indoor.high = true; // la vue monte avec le joueur
      helmet(ride.rider.body.neck);
      if (mate) own.add(mate.group);
      const nut = (s, l, y) => { const p = at(s, l), g = group(own, p.x, y, p.z); put(g, ball(0.2, 12, 9), glow('#ffc531', 0.8, 2.2), [0, 0, 0], null, [0.9, 1.15, 0.9]); put(g, ball(0.17, 12, 6), paint('#8a5a2a', { rough: 0.9 }), [0, 0.13, 0], null, [1.1, 0.6, 1.1]); nuts.push({ g, s, l, y }); };
      for (const span of spans) {
        if (span.cable) { for (let s = span.a + 5, k = 0; s < span.b - 3; s += 5, k++) { const b = (span.brush ?? []).find((q) => Math.abs(q.s - s) < 2.6); nut(s, b ? -b.l : k % 2 ? 0.75 : -0.75, span.cable((s - span.a) / span.len) - 1.15); } continue; }
        if (r() < (mode === 'recolte' ? 0.95 : 0.6)) { const q = pieces.filter((p) => !p.m && p.a >= span.a - 0.1 && p.b <= span.b + 0.1); const p = q.length ? q[Math.floor(r() * q.length)] : null, s = p ? (p.a + p.b) / 2 : (span.a + span.b) / 2; nut(s, p?.l ?? 0, (p ? top(p, s) : line(s)) + 1); }
      }
      const halo = put(own, ring(0.55, 0.05, 30), glow('#ffd23f', 1.3, 3), [0, -50, 0]);
      let storm = null;
      if (mode === 'tornade') {
        storm = group(own);
        for (let k = 0; k < 90; k++) { const a = k * 2.4, y = (k / 90) * 7, d = 0.5 + y * 0.42, leaf = put(storm, box0(0.34, 0.03, 0.22), paint(['#c8621f', '#e8b53a', '#6db35a', '#8a5a2a'][k % 4], { rough: 1 }), [Math.cos(a) * d, y - 1.5, Math.sin(a) * d], [a, a * 2, a]); leaf.castShadow = false; }
        put(storm, new THREE.CylinderGeometry(3.4, 0.4, 7.4, 22, 1, true), new_mist(), [0, 2, 0]);
      }
      applyStyle(own);
      const side = run.match ? (run.p.n === 1 ? -0.5 : 0.5) : 0;
      run.s = { ride, own, mate, nuts, halo, storm, mode: 'sol', m: 0, lat: side, y: V[0].y, vs: 0, vl: 0, vy: 0, on: null, coy: 0, want: 0, stun: 0, t: 0, wait: 2.2, lives: opt('vies'), falls: 0, save: 0, deck: 0, got: 0, total: nuts.length, look: H[0], yaw: H[0], front: -16, mm: 1.5, joy: 0, help: 0, seen: {}, told: null, hang: 0, course: { spans, hits, near, top, length, now: () => clock } };
      pose(run, 0.02);
    },
    action(run) { run.s.want = 0.16; },
    update: (run, dt) => step(run, dt, mode),
    stop(run) {
      const s = run.s;
      if (!s) return;
      eyes.delete(run);
      inside.delete(run.p.guest);
      s.own.removeFromParent();
      live = Math.max(0, live - 1);
      if (!live) root.visible = false;
      run.p.guest.cut = true;
      s.ride.release();
      const w = run.p.walk;
      w.pos.set(home.x + (run.match && run.p.n === 2 ? 1.2 : 0), 0, home.z);
      w.vel.set(0, 0, 0);
      w.facing = Math.PI / 2;
      w.camYaw = -Math.PI / 2;
    },
  });
  let mist = null;
  const new_mist = () => { if (!mist) { mist = mat('#d8c8a0', { rough: 1, side: THREE.DoubleSide }); for (const m of [mist.toon, mist.real]) Object.assign(m, { transparent: true, opacity: 0.24, depthWrite: false }); } return mist; };

  const pose = (run, dt) => {
    const s = run.s, p = at(clamp(s.m, 0, length - 0.01), s.lat);
    s.look += wrap(p.heading - s.look) * Math.min(1, 3.2 * dt);
    const fast = Math.hypot(s.vs, s.vl);
    if (s.mode === 'tyro' || s.mode === 'mur' || s.mode === 'liane') s.yaw += wrap(p.heading - s.yaw) * Math.min(1, 12 * dt);
    else if (fast > 0.5) { const h = p.heading, to = Math.atan2(s.vs * Math.sin(h) - s.vl * Math.cos(h), s.vs * Math.cos(h) + s.vl * Math.sin(h)); s.yaw += wrap(to - s.yaw) * Math.min(1, 12 * dt); }
    const rider = s.ride.rider;
    rider.pose = s.mode === 'sol' || s.mode === 'bord' ? 'course' : 'hang';
    rider.speed = s.mode === 'sol' ? (s.on ? Math.max(fast, s.want > 9 ? 1 : 0) : 2.4) : 0;
    if (!s.on && s.mode === 'sol') rider.armsUp = run.time + 0.05;
    const down = s.mode === 'tyro' || s.mode === 'liane' ? -1.42 : s.mode === 'mur' ? -0.35 : 0;
    s.ride.place(p.x, s.y + down, p.z, s.look, run.time);
    s.ride.thing.rotation.set(s.mode === 'mur' ? 0 : clamp(-s.vy * 0.02, -0.12, 0.12), s.yaw, s.mode === 'tyro' ? -s.lat * 0.35 : (s.tilt ?? 0), 'YXZ');
    eyes.set(run, s.m);
  };

  const step = (run, dt, mode) => {
    const s = run.s, st = s.wait > 0 || s.stun > 0 ? { x: 0, y: 0 } : s.ride.steer(), leap = opt('sauts'), g = PULL * leap.pull, [halo, tips] = opt('aide');
    if (s.wait > 0) { s.wait -= dt; s.want = 0; } else s.t += dt;
    s.want -= dt;
    s.stun -= dt;
    s.help -= dt;
    s.joy -= dt;
    s.coy -= dt;
    s.tilt = 0;
    const say = (text, time = 1.2) => { s.told = [text, time]; };
    const i = Math.min(index(clamp(s.m, 0, length - 0.01)), spans.length - 1), span = spans[i], inside = s.m > span.a && s.m < span.b;
    const fall = () => {
      s.falls++;
      sound.boing?.();
      const saved = s.mate && s.help <= 0;
      const every = opt('etapes'), back = saved ? s.deck : every ? Math.floor(s.deck / every) * every : 0;
      if (saved) { s.help = 35; s.joy = 1.4; say(`${COMPAGNONS[chosen.compagnon][0].replace(/^Une? /, 'Votre ')} vous rattrape : chute gratuite !`, 2); } else { s.lives--; say(s.lives === Infinity ? 'On repart du dernier point de reprise' : s.lives > 0 ? `Encore ${s.lives} chute${s.lives > 1 ? 's' : ''} permise${s.lives > 1 ? 's' : ''}` : 'Plus de chute permise', 1.8); }
      run.flash();
      s.m = S[back];
      s.lat = 0;
      s.y = V[back].y;
      s.vs = s.vl = s.vy = 0;
      s.mode = 'sol';
      s.deck = back;
      s.stun = 0.35;
      s.rope = null;
      if (mode === 'tornade') s.front = Math.min(s.front, s.m - 9);
      run.p.guest.cut = true;
      s.look = s.yaw = at(s.m).heading;
    };

    if (s.mode === 'tyro') {
      // Le long du câble : on se penche pour ramasser et pour éviter les branches.
      const k = clamp((s.m - span.a) / span.len, 0, 1);
      s.vs += ((7 + Math.min(4, span.len * 0.1)) * (st.y < -0.3 ? 0.7 : 1) - s.vs) * Math.min(1, 1.3 * dt);
      s.m += s.vs * dt;
      s.lat += (st.x * 0.95 - s.lat) * Math.min(1, 4.5 * dt);
      s.y = span.cable(k) - 0.1;
      for (const b of span.brush ?? []) if (!run.s.seen[`b${b.s}`] && Math.abs(s.m - b.s) < 0.6) { run.s.seen[`b${b.s}`] = 1; if (Math.abs(s.lat - b.l) < 0.75) { s.vs *= 0.35; run.flash(); sound.click?.(0.5); say('Une branche ! Penchez-vous de l’autre côté'); } else { sound.note(15, 0.1); } }
      if (s.m >= span.b) { s.mode = 'sol'; s.y = V[i + 1].y + 0.5; s.vy = 0; s.vs = 3; s.m = span.b + 0.1; }
    } else if (s.mode === 'liane') {
      const q = s.rope.rope(clock);
      s.m = q.s;
      s.y = q.y;
      s.lat += -s.lat * Math.min(1, 6 * dt);
      s.vs = q.v;
      if (s.want > 0) { s.want = 0; s.mode = 'sol'; s.y -= 1.35; s.vy = 4.2; s.vs = Math.max(1.5, q.v * 1.1 + 1.4); s.hang = 0.7; sound.hiss?.(0.3, { freq: 900, gain: 0.1 }); }
    } else if (s.mode === 'mur') {
      s.y += st.y * 2.3 * dt;
      s.lat = clamp(s.lat + st.x * 1.7 * dt, -1.1, 1.1);
      if (s.want > 0) { s.want = 0; s.y += 0.5; sound.click?.(0.3); }
      if (s.y >= V[i + 1].y - 0.05) { s.y = V[i + 1].y; s.m = span.b + 0.3; s.mode = 'sol'; s.vs = 1; s.vy = 0; } else if (s.y <= V[i].y) { s.y = V[i].y; s.vy = 0; s.mode = 'sol'; s.m = span.b - 0.6; }
    } else if (s.mode === 'bord') {
      // Rattrapé au bord de la plateforme : on se hisse.
      s.pull -= dt;
      s.y += (s.edge.y - s.y) * Math.min(1, 9 * dt);
      s.m += (s.edge.m - s.m) * Math.min(1, 7 * dt);
      if (s.pull <= 0) { s.mode = 'sol'; s.y = s.edge.y; s.vy = 0; s.vs = 1; }
    } else {
      const on = s.on, grip = on ? 15 : 6.5;
      if (!on && st.y > 0.2) s.vs += (st.y * (s.cap ?? RUN) - s.vs) * Math.min(1, 12 * dt);
      else s.vs += clamp(st.y * RUN - s.vs, -grip * dt * (on ? 1 : 2), grip * dt);
      s.vl += clamp(st.x * 3.5 - s.vl, -Math.max(13, grip) * dt, Math.max(13, grip) * dt);
      let nm = s.m + s.vs * dt, nl = s.lat + s.vl * dt;
      if (on) {
        if (on.m) { nm += on.m.ds; nl += on.m.dl; on.m.held = true; }
        if (on.spin) nl += on.spin * dt;
        if (on.sway) { const w = Math.sin(s.t * 1.15 + on.a) + Math.sin(s.t * 2.3 + on.a * 2) * 0.5; nl += w * on.sway * dt; s.tilt = clamp(w * 0.11 + (s.lat / on.w) * 0.16, -0.3, 0.3); }
        if (on.gust) { const w = gustAt(clock); nl += w * on.gust * dt; s.tilt = w * 0.14; if (Math.abs(w) > 0.4) { s.seen.gust ??= 0; if ((s.seen.gust -= dt) < 0) (s.seen.gust = 0.5), sound.hiss?.(0.6, { freq: 500, q: 0.7, gain: 0.1, to: 1100 }); } }
        if (on.rail) { const c = on.l + (on.m?.ol ?? 0); nl = clamp(nl, c - on.w + 0.05, c + on.w - 0.05); }
      }
      if (s.want > 0 && (on || s.coy > 0)) { s.want = 0; s.coy = 0; s.vy = LEAP * leap.up; s.cap = reach(s, g); s.on = null; sound.tone?.(380, 0.13, { type: 'sine', gain: 0.06, to: 660 }); }
      // Un marteau : il vous pousse hors de la passerelle.
      for (const h of hits) if (Math.abs(h.s - s.m) < 0.62 && s.stun <= 0) { const q = h.where(clock); if (Math.abs(q.l - s.lat) < h.size + 0.3 && Math.abs(q.y - s.y - 0.9) < 0.95) { s.vl = Math.sign(q.v) * 5.4; s.vs *= 0.3; s.vy = 3; s.on = null; s.stun = 0.6; run.flash(); sound.boing?.(); say('Le marteau ! Laissez-le passer'); } }
      // Une plateforme prise par le flanc : on s'agrippe au bord, ou l'on bute dessous.
      for (const p of near(nm)) if (p.ledge && nm >= p.a && s.m < p.a && s.y < p.y - 0.42) {
        if (s.y > p.y - 1.25 && Math.abs(nl) < p.w + 0.3) { s.mode = 'bord'; s.pull = 0.42; s.edge = { y: p.y, m: p.a + 0.35 }; s.vs = s.vl = s.vy = 0; say('Rattrapé de justesse !', 0.9); sound.click?.(0.4); } else { nm = p.a - 0.01; s.vs = Math.min(0, s.vs); }
      }
      if (span.wall && nm > span.b - 0.42 && s.m <= span.b && s.y < V[i + 1].y - 0.1) { nm = span.b - 0.42; s.vs = 0; if (st.y > 0.25) { s.mode = 'mur'; s.y = Math.max(s.y, V[i].y) + 0.05; s.vy = 0; s.on = null; } }
      s.m = clamp(nm, -R + 0.2, length);
      s.lat = nl;
      if (s.mode === 'sol') {
        // Ce qu'il y a sous les pieds.
        const was = s.y;
        if (!on || s.vy > 0) { s.vy -= g * dt; s.y += s.vy * dt; }
        let best = null, high = -Infinity;
        for (const p of near(s.m)) { if (!covers(p, s.m, s.lat, 0.13)) continue; const y = top(p, s.m); if (y > high && y <= Math.max(was, s.y) + 0.43) (best = p), (high = y); }
        if (best && s.vy <= 0 && (on ? s.y <= high + 0.45 : s.y <= high)) {
          const hit = !on && s.vy < -2.5;
          s.y = high;
          if (best.bounce) { s.vy = best.bounce * Math.sqrt(leap.pull); s.on = best; s.cap = reach(s, g); s.on = null; sound.boing?.(); s.joy = 0.4; } else {
            s.vy = 0;
            s.on = best;
            s.coy = 0.17;
            if (hit) sound.click?.(0.25);
          }
        } else if (on && s.vy <= 0) s.on = null;
        if (s.on?.plat !== undefined && s.on.plat > s.deck) { s.deck = s.on.plat; sound.note(4 + (s.deck % 9), 0.1); const e = opt('etapes'); if (e > 1 && s.deck % e === 0) { say('Point de reprise !', 1.2); ctx.effects.confetti.burst(s.ride.thing.position.clone().setY(s.y + 2), 30, 3, 0.4); } }
        // La poignée d'une tyrolienne, la liane qui passe.
        const next = spans[Math.min(spans.length - 1, index(clamp(s.m, 0, length - 0.01)))];
        if (next.cable && s.m > next.a - 0.3 && s.m < next.a + 3 && s.y > V[next.i].y - 1 && st.y > -0.2) { s.mode = 'tyro'; s.vs = Math.max(2, s.vs); s.on = null; s.m = Math.max(s.m, next.a); sound.hiss?.(1.6, { freq: 1400, q: 0.8, gain: 0.14, to: 500 }); }
        if (next.rope && !s.on && (s.hang -= dt) < 0) { const q = next.rope(clock); if (Math.abs(q.s - s.m) < 0.85 && Math.abs(q.y - s.y - 1.35) < 1.3 && Math.abs(s.lat) < 1) { s.mode = 'liane'; s.rope = next; s.want = 0; sound.note(12, 0.1); } }
        if (s.y < line(clamp(s.m, 0, length)) - 5.5) fall();
      }
    }

    for (const n of s.nuts) {
      const d = n.s - s.m;
      n.g.visible = !n.got && d > -6 && d < 60;
      if (n.got || Math.abs(d) > 1) continue;
      if (Math.abs(n.l - s.lat) < 0.8 && Math.abs(n.y - s.y - (s.mode === 'tyro' ? -1 : 0.9)) < 1.15) { n.got = true; s.got++; sound.note(9 + (s.got % 8), 0.1); }
      n.g.rotation.y += dt * 3;
    }
    // Le compagnon court devant, attend et montre la suite.
    if (s.mate) {
      const to = clamp(s.m + (s.mode === 'tyro' ? -1.6 : 2.5), 0.8, length - 0.3), go = clamp(to - s.mm, -9 * dt, 9 * dt);
      s.mm = Math.abs(to - s.mm) > 14 ? to : s.mm + go;
      const q = follow(s.mm), p = at(s.mm, q.l + 0.3);
      s.mate.group.position.set(p.x, q.y, p.z);
      const moving = Math.min(1, Math.abs(go) / Math.max(dt, 0.001) / 4);
      s.mate.group.rotation.y += wrap((moving > 0.15 ? p.heading : p.heading + Math.PI) - s.mate.group.rotation.y) * Math.min(1, 7 * dt);
      s.mate.tick(run.time, moving, s.joy > 0);
    }
    // Le cercle doré marque le prochain appui.
    const shown = halo && s.m < length * halo;
    let goal = null;
    if (shown && s.mode === 'sol') { const after = (s.on?.b ?? s.m) + 0.02; for (const p of [...near(s.m), ...near(s.m + 8)]) { const a = p.a + (s.on === p ? 99 : 0); if (p !== s.on && a >= after - 0.1 && (!goal || p.a < goal.a)) goal = p; } }
    s.halo.visible = Boolean(goal);
    if (goal) { const mid = Math.min((goal.a + goal.b) / 2, goal.a + 0.9) + (goal.m?.os ?? 0), p = at(clamp(mid, 0, length - 0.01), goal.l + (goal.m?.ol ?? 0)), k = Math.min(1, goal.w / 0.6); s.halo.position.set(p.x, top(goal, mid) + 0.06, p.z); s.halo.scale.setScalar(k * (1 + Math.sin(run.time * 6) * 0.07)); }
    // La tornade gagne du terrain, d'autant plus vite qu'elle est loin.
    if (s.storm) {
      if (s.wait <= 0) s.front += dt * (1.25 + hard * 0.9 + clamp((s.m - s.front - 9) / 9, 0, 3.4));
      const q = at(clamp(s.front, 0, length - 0.01));
      s.storm.position.set(q.x - (s.front < 0 ? 0 : 0), q.y, q.z + Math.min(0, s.front));
      s.storm.rotation.y -= dt * 7;
      if (s.front > s.m - 0.6) return void run.end(false, 'La tornade vous a emporté');
    }
    pose(run, dt);
    if (s.told && (s.told[1] -= dt) <= 0) s.told = null;
    const ahead = s.on?.plat !== undefined ? spans[Math.min(s.on.plat, spans.length - 1)] : span;
    if (ahead !== s.was) { if (s.was) s.seen[s.was.kind] = (s.seen[s.was.kind] ?? 0) + 1; s.was = ahead; }
    const hint = tips && s.m < length * tips && (s.seen[ahead.kind] ?? 0) < 2 ? (s.mode === 'liane' ? 'A : lâchez au plus loin' : s.mode === 'tyro' ? 'Stick à gauche ou à droite : penchez-vous' : ASTUCES[ahead.kind]) : '';
    const text = s.wait > 0 ? (s.wait > 0.7 ? 'Prêt ?' : 'Partez !') : s.told?.[0] ?? hint;
    cue(run, text);
    run.stage.querySelector('.consigne').hidden = !text;
    const hearts = s.lives === Infinity ? `${s.falls} chute${s.falls > 1 ? 's' : ''}` : `${s.lives} vie${s.lives > 1 ? 's' : ''}`;
    run.status(mode === 'recolte' ? `Glands ${s.got} / ${s.total}` : mode === 'tornade' ? `Tornade à ${Math.max(0, Math.round(s.m - s.front))} m` : `Plateforme ${s.deck} / ${V.length - 1}`, `${hearts} · ${chrono(s.t)} · ${Math.max(0, Math.round(length - s.m))} m`);
    run.score = mode === 'recolte' ? s.got : Math.round(s.t * 10) / 10;
    if (s.lives <= 0) return void run.end(false, 'Plus de chute permise');
    if (s.deck === V.length - 1 && s.on) {
      ctx.effects.confetti.burst(s.ride.thing.position.clone().setY(s.y + 2.5), 110, 6, 0.6);
      s.ride.rider.cheer?.();
      if (mode === 'recolte') run.end(s.got >= s.total * 0.7, s.got >= s.total ? 'Tous les glands dorés !' : `${s.got} glands sur ${s.total}`);
      else run.end(true, s.falls ? 'Parcours terminé !' : 'Parcours parfait, sans une chute !');
    }
  };

  // La portée d'un saut se dose toute seule : stick en avant, on retombe au milieu du prochain appui.
  const reach = (s, g) => {
    let goal = null;
    const from = s.on ? s.on.b + (s.on.m?.os ?? 0) : s.m + 0.3;
    for (const p of [...near(s.m), ...near(s.m + 8)]) { const a = p.a + (p.m?.os ?? 0); if (p !== s.on && a > from + 0.1 && a - s.m < 4.6 && (!goal || a < goal.a)) goal = { a, p }; }
    if (!goal) return RUN;
    const { p } = goal, rise = top(p, p.a) - s.y, room = s.vy * s.vy - 2 * g * rise;
    if (room < 0) return RUN;
    const T = (s.vy + Math.sqrt(room)) / g, os = p.m?.s ? p.m.s(clock + T) : 0;
    return clamp((Math.min((p.a + p.b) / 2, p.a + 0.9) + os - s.m) / T, 1, RUN + 0.4);
  };

  // Ce qui bouge, près de quelqu'un seulement.
  ctx.updaters.push((dt) => {
    if (!root.visible) return;
    clock += dt;
    const from = [...eyes.values()];
    for (const m of movers) {
      m.g.visible = from.some((s) => m.at > s - 22 && m.at < s + 75);
      if (!m.g.visible) continue;
      const l = m.l?.(clock) ?? 0, s = m.s?.(clock) ?? 0;
      if (m.sink) { m.load = m.held ? Math.min(3.2, m.load + dt * m.sink) : Math.max(0, m.load - dt * 1.4); m.held = false; m.oy = -Math.max(0, m.load - 0.35); } else m.oy = m.y?.(clock) ?? 0;
      m.dl = l - m.ol;
      m.ds = s - m.os;
      if (Math.abs(m.dl) > 1 || Math.abs(m.ds) > 1) m.dl = m.ds = 0;
      m.ol = l;
      m.os = s;
      m.g.position.set(m.g.userData.m ? -l : m.g.position.x, m.g.userData.m ? m.oy : m.g.position.y, m.g.userData.m ? s : m.g.position.z);
      m.g.userData.tick?.(clock);
    }
  });

  // ---------- L'aperçu pendant les réglages ----------
  const WAY = { root, half: 4.5, at: (m) => at(clamp(m, 0, length - 0.01)), floor: () => 0, get length() { return length; }, leave: () => { eyes.delete('vue'); if (!live) root.visible = false; } };
  let last = 'parcours', since = 0, buddy = null, spinAt = 0;
  const vue = apercu(ctx, WAY, {
    ready: () => ready(false), first: true, front: SETTINGS.map((q) => q[0]),
    dress: (g) => {
      buddy = null;
      const p = at(0.5, 0.9);
      if (!opt('compagnon')) return;
      buddy = critter(opt('compagnon'), 1.7);
      buddy.group.position.set(p.x, V[0].y, p.z);
      buddy.group.rotation.y = H[0] + Math.PI * 0.8;
      g.add(buddy.group);
    },
    tick: (dt, time) => { since += dt; buddy?.tick(time, 0, Math.sin(time * 0.8) > 0.6); },
    near: (spin, show) => {
      if (spin < spinAt) since = 0;
      spinAt = spin;
      if (last === 'compagnon' || last === 'casque' || last === 'aide') {
        const p = at(0.3, 0.5), a = H[0] + 0.5 + Math.sin(since * 0.5) * 0.4;
        show.pos.set(p.x + Math.sin(a) * 4.2, V[0].y + 1.6, p.z + Math.cos(a) * 4.2);
        show.target.set(p.x, V[0].y + 0.6, p.z);
        eyes.set('vue', 2);
        return;
      }
      if (last === 'longueur') {
        // De haut, tout le chemin d'un seul regard : plus il est long, plus on recule.
        const end = Math.min(length, 420), mid = at(end * 0.45), far = at(end), up = 16 + end * 0.3;
        show.pos.set(V[0].x - 10 - end * 0.1, V[0].y + up, V[0].z - 14 - end * 0.06);
        show.target.set((mid.x + far.x) / 2, mid.y - 2, mid.z + Math.sin(since * 0.4) * end * 0.06);
        eyes.set('vue', 20);
        return;
      }
      // Un travelling le long des premiers passages, de trois quarts.
      const s = (since * 6.5) % Math.max(30, Math.min(length, 190)), here = at(clamp(s + 7, 0, length - 0.01)), back = at(clamp(s - 3, 0, length - 0.01), last === 'hauteur' ? 7 : 4.6);
      if (s < 0.2) show.cut = true;
      show.pos.set(back.x, back.y + (last === 'hauteur' ? -1.2 : 3.6), back.z);
      show.target.set(here.x, here.y + 0.4, here.z);
      eyes.set('vue', s);
    },
  });
  const changed = vue.changed;
  vue.changed = (key, p) => { last = key; since = 0; root.visible = true; changed(key, p); };
  const open = vue.open;
  vue.open = (p) => { last = 'parcours'; since = 0; open(p); };

  const defis = [defi('traversee', 'La grande traversée'), defi('recolte', 'La récolte des glands dorés'), defi('tornade', 'La fuite devant la tornade')];
  const place = (p) => ({
    id: 'cimes', name: 'La forêt des cimes', defis, apercu: vue, gestes: gestes(p),
    settings: SETTINGS.map(([key, title, list]) => ({ id: key, title, names: list.map((v) => v[0]), at: chosen[key], set: (i, who) => { chosen[key] = i; ctx.open('toast', who.guest, tell(key)); } })),
  });
  ctx.dark.push((guest) => (root.visible && opt('saison').night && guest && (inside.has(guest) || guest.walk?.vitrine) ? 0.62 : 0));
  // Pendant une partie, le lieu reste celui du jeu, même si l'on est très loin de l'accueil.
  return {
    place,
    playing(p) { const run = ctx.park.croix?.defis.runs.get(p); return Boolean(run && run.host.id === 'cimes' && !run.over); },
  };
}
