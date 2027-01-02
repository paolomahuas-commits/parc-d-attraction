// Le village du Parc des neiges : les chalets gourmands, le marché d'hiver et ses vendeurs, et les
// allées de bois qui relient vraiment les lieux entre eux.
import { THREE, mat, canvasTexture } from '../core.js';
import { Visitor } from '../park/crowd.js';
import { compose } from '../fete/comptoir.js';
import { makeTreat } from '../fete/gourmandises.js';
import { poses } from '../fete/outils.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board, lamps, swag } from '../park/kit.js';
import { NEIGES as O } from './lieu.js';
import { BONNETS, makeBonnet, fitting } from './tenue.js';

const snow = () => paint('#f4f9ff', { rough: 0.95 });
const LOGS = ['#a06a40', '#94603a', '#aa7448'];

// Un pignon plein, en planches debout.
function gable(half, rise, depth) {
  const s = new THREE.Shape();
  s.moveTo(-half, 0);
  s.lineTo(half, 0);
  s.lineTo(0, rise);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
}
// La grande carte peinte : un titre, puis une ligne par douceur, avec son dessin. Lisible de loin, de jour comme de nuit.
const DRAW = {
  crepe(g, tint) {
    g.fillStyle = '#e8b45a';
    g.beginPath(); g.moveTo(-46, -30); g.quadraticCurveTo(0, -50, 46, -30); g.lineTo(4, 44); g.quadraticCurveTo(0, 48, -4, 44); g.closePath(); g.fill();
    g.strokeStyle = '#b97a2a'; g.lineWidth = 4; g.stroke();
    g.strokeStyle = tint; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-30, -22); g.lineTo(28, -14); g.lineTo(-16, 2); g.lineTo(14, 10); g.lineTo(-2, 24); g.stroke();
  },
  tasse(g, tint) {
    g.strokeStyle = '#fff7ef'; g.lineWidth = 11;
    g.beginPath(); g.arc(34, 6, 17, -1.3, 1.5); g.stroke();
    g.fillStyle = '#fff7ef';
    g.beginPath(); g.moveTo(-38, -22); g.lineTo(34, -22); g.lineTo(26, 36); g.quadraticCurveTo(-2, 46, -30, 36); g.closePath(); g.fill();
    g.fillStyle = tint;
    g.beginPath(); g.ellipse(-2, -22, 36, 11, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5; g.lineCap = 'round';
    for (const x of [-16, 8]) { g.beginPath(); g.moveTo(x, -38); g.quadraticCurveTo(x + 9, -46, x, -54); g.stroke(); }
  },
};
const carte = (title, icon, lines, color) => canvasTexture(768, 860, (g, w, h) => {
  const wash = g.createLinearGradient(0, 0, 0, h);
  wash.addColorStop(0, '#22343a');
  wash.addColorStop(1, '#16252c');
  g.fillStyle = wash;
  g.fillRect(0, 0, w, h);
  g.fillStyle = color;
  g.fillRect(0, 0, w, 168);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#ffffff';
  g.font = '800 104px "Baloo 2", sans-serif';
  g.fillText(title, w / 2, 92, w - 60);
  lines.forEach(([text, tint], i) => {
    const y = 262 + i * 158;
    if (i) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(50, y - 80, w - 100, 4); }
    g.save();
    g.translate(112, y);
    g.scale(1.25, 1.25);
    DRAW[icon](g, tint);
    g.restore();
    g.textAlign = 'left';
    g.fillStyle = '#fff6e0';
    g.font = '700 82px "Baloo 2", sans-serif';
    g.fillText(text, 208, y + 6, w - 240);
  });
});

export function village({ park, root, still, moving, solids, spot, smokes, floor }) {
  const sellers = [];
  const smoke = (x, y, z, size = 1) => {
    const veil = new THREE.MeshBasicMaterial({ color: '#dfe6f2', transparent: true, opacity: 0.5, depthWrite: false }), puff = new THREE.SphereGeometry(0.3 * size, 10, 8);
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(puff, veil.clone());
      root.add(m);
      smokes.push({ m, x, y, z, at: i / 5, size });
    }
  };
  // Un vendeur derrière son comptoir : il salue quand on approche.
  const seller = (g, x, y, z, color, hat) => {
    const v = new Visitor(moving, { scale: 1.08, wear: { top: color, pants: '#3a4460', cap: color } });
    g.updateWorldMatrix(true, false);
    const at = new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld);
    v.group.position.copy(at);
    v.group.rotation.y = g.rotation.y;
    if (hat) {
      const cap = makeBonnet(hat, color);
      cap.position.y = 1.3;
      cap.scale.setScalar(1.12);
      v.body.add(cap);
    }
    sellers.push({ v, at, turn: g.rotation.y });
  };

  // ---------- Les chalets ----------
  const chalet = (x, z, ry, { name, color, hat, menu, icon, emblem, shelf, counter, side = 1 }) => {
    const g = group(still, O.x + x, 0, O.z + z, ry), W = 2.75, D = 2.1, H = 2.75, RISE = 1.75;
    const log = (w, geo, at, rot) => put(g, geo, paint(LOGS[w % 3], { rough: 0.9 }), at, rot);
    const dark = paint('#5a3a26', { rough: 0.9 }), stone = paint('#9aa0ac', { rough: 1 }), trim = paint(color, { rough: 0.6 }), cream = paint('#fff3df', { rough: 0.8 });
    put(g, box(W * 2 + 0.3, 0.4, D * 2 + 0.3, 0.06), stone, [0, 0.2, 0]);
    // Les murs : des rondins croisés aux angles ; la façade s'ouvre sur le comptoir.
    for (let k = 0; k < 8; k++) {
      const y = 0.52 + k * 0.29;
      log(k, cyl(0.16, 0.16, W * 2 + 0.5, 10).rotateZ(Math.PI / 2), [0, y, -D]);
      for (const s of [-1, 1]) log(k + 1, cyl(0.16, 0.16, D * 2 + 0.5, 10).rotateX(Math.PI / 2), [s * W, y + 0.1, 0]);
      if (k < 2 || k > 6) log(k, cyl(0.16, 0.16, W * 2 + 0.5, 10).rotateZ(Math.PI / 2), [0, y, D]);
      else for (const s of [-1, 1]) log(k, cyl(0.16, 0.16, 1.25, 10).rotateZ(Math.PI / 2), [s * (W - 0.4), y, D]);
    }
    for (const s of [-1, 1]) {
      const wall = put(g, gable(W + 0.12, RISE, 0.16), paint('#c08a58', { rough: 0.9 }), [0, H - 0.05, s > 0 ? D - 0.1 : -D - 0.06]);
      wall.name = 'pignon';
      for (let i = -4; i <= 4; i++) put(g, box(0.035, Math.max(0.1, RISE * (1 - Math.abs(i) / 5) - 0.1), 0.03, 0.008), dark, [i * 0.56, H + RISE * (1 - Math.abs(i) / 5) / 2 - 0.08, s * (D + 0.09)]);
    }
    // Le toit, sa neige épaisse, ses planches de rive découpées et ses stalactites.
    const tilt = Math.atan2(RISE, W), run = Math.hypot(W, RISE) + 0.75;
    for (const s of [-1, 1]) {
      const at = (d, up) => [s * (Math.cos(tilt) * d + Math.sin(tilt) * up), H + RISE + 0.08 - Math.sin(tilt) * d + Math.cos(tilt) * up, 0];
      put(g, box(run, 0.14, D * 2 + 1.5, 0.03), dark, at(run / 2, 0), [0, 0, -s * tilt]);
      put(g, box(run - 0.12, 0.26, D * 2 + 1.36, 0.12), snow(), at(run / 2 - 0.1, 0.19), [0, 0, -s * tilt]);
      for (const f of [-1, 1]) {
        put(g, box(run, 0.26, 0.09, 0.03), trim, [...at(run / 2, -0.04).slice(0, 2), f * (D + 0.76)], [0, 0, -s * tilt]);
        for (let i = 0; i < 6; i++) { const p = at(0.45 + i * 0.58, -0.2); put(g, ball(0.085, 10, 8), cream, [p[0], p[1], f * (D + 0.8)], null, [1, 1, 0.4]); }
      }
      const low = at(run - 0.06, -0.06);
      for (let i = 0; i < 11; i++) {
        const long = 0.14 + ((i * 7) % 5) * 0.055;
        put(g, cone(0.035, long, 6), paint('#d6f0ff', { rough: 0.1 }), [low[0], low[1] - long / 2, -D - 0.55 + i * 0.53], [Math.PI, 0, 0]);
      }
    }
    put(g, ball(0.2, 14, 10), snow(), [0, H + RISE + 0.35, D + 0.55], null, [1.5, 1, 1.2]);
    // Le comptoir et l'intérieur, chaud et garni.
    put(g, box(W * 2 - 0.3, 0.1, D * 2 - 0.3, 0.02), paint('#8a5a3b'), [0, 0.45, 0]);
    put(g, box(W * 2 - 0.5, 2, 0.06, 0.01), glow('#ffcf8a', 0.75, 1.5), [0, 1.65, -D + 0.25]);
    for (const sx of [-1, 1]) put(g, box(0.06, 2, D * 2 - 0.9, 0.01), glow('#ffc078', 0.5, 1.2), [sx * (W - 0.3), 1.65, -0.1]);
    for (const y of [1.5, 2.05]) put(g, box(W * 2 - 0.9, 0.06, 0.34, 0.01), dark, [0, y, -D + 0.45]);
    shelf(g, [-1.9, -1.3, -0.7, 0.7, 1.3, 1.9], [1.53, 2.08], -D + 0.45);
    put(g, box(3.9, 0.12, 0.75, 0.03), paint('#e0b27a', { rough: 0.5 }), [0, 1.13, D + 0.12]);
    for (let i = 0; i < 7; i++) put(g, box(0.48, 0.34, 0.05, 0.02), i % 2 ? cream : trim, [-1.5 + i * 0.5, 0.86, D + 0.22]);
    counter(g, 1.19, D + 0.14);
    // Des lanternes au plafond, des casseroles de cuivre, et une guirlande de sapin piquée de houx.
    for (const lx of [-1.25, 0, 1.25]) {
      put(g, cyl(0.012, 0.012, 0.3, 5), dark, [lx, 2.56, 0.9]);
      put(g, ball(0.13, 14, 10), glow('#ffe2a0', 1.1, 2.8), [lx, 2.34, 0.9]);
      put(g, cone(0.17, 0.12, 14), paint('#b87333', { metal: 0.7, rough: 0.35 }), [lx, 2.46, 0.9]);
    }
    const fir = paint('#2c6b45', { rough: 1 }), berry = paint('#e2263f', { rough: 0.35 });
    for (let i = 0; i < 27; i++) {
      const u = i / 26, x = -1.95 + u * 3.9, y = 2.52 - Math.sin(Math.PI * ((u * 3) % 1)) * 0.17;
      put(g, cone(0.11, 0.24, 7), fir, [x, y, D + 0.22], [0.5 + (i % 3) * 0.7, 0, (i % 2 ? 1 : -1) * 1.2]);
      if (i % 3 === 1) for (const e of [-1, 1]) put(g, ball(0.045, 8, 6), berry, [x + e * 0.045, y - 0.02, D + 0.33]);
    }
    for (const s of [-1, 1]) {
      // Les volets ouverts, percés d'un cœur, et leurs jardinières.
      const fold = group(g, s * 2.06, 1.85, D + 0.2, -s * 0.35);
      put(fold, box(0.62, 1.3, 0.07, 0.02), trim, [s * 0.3, 0, 0]);
      for (const e of [-1, 1]) put(fold, ball(0.075, 10, 8), cream, [s * 0.3 + e * 0.05, 0.2, 0.04], null, [1, 1, 0.35]);
      put(fold, cone(0.118, 0.17, 4), cream, [s * 0.3, 0.1, 0.04], [Math.PI, 0, 0], [1, 1, 0.25]);
      const lamp = [s * 2.45, 2.35, D + 0.5];
      put(g, box(0.05, 0.05, 0.4, 0.01), dark, [lamp[0], lamp[1] + 0.3, lamp[2] - 0.15]);
      put(g, box(0.2, 0.28, 0.2, 0.04), glow('#ffdf9a', 0.8, 2.6), lamp);
      put(g, cone(0.19, 0.14, 4).rotateY(Math.PI / 4), dark, [lamp[0], lamp[1] + 0.21, lamp[2]]);
    }
    lamps(g, swag([-W - 0.1, H + 0.1, D + 0.84], [W + 0.1, H + 0.1, D + 0.84], 17, 0.3));
    // L'enseigne couronne le faîte, au-dessus du comptoir qu'elle ne cache plus ; l'emblème trône plus haut encore.
    for (const sx of [-1.35, 1.35]) put(g, cyl(0.06, 0.07, 1.5, 8), dark, [sx, H + 1.35, D + 0.84]);
    put(g, box(4.3, 1.06, 0.1, 0.05), dark, [0, H + 1.5, D + 0.9]);
    put(g, box(4.4, 0.16, 0.26, 0.08), snow(), [0, H + 2.08, D + 0.9]);
    const sign = board(name, color, 4.1, 0.88);
    sign.position.set(0, H + 1.5, D + 0.97);
    g.add(sign);
    emblem(group(g, 0, H + 2.12, D + 0.85));
    // Une petite lucarne en cœur sous l'enseigne, et la réserve de bûches sous la neige.
    put(g, cyl(0.42, 0.42, 0.06, 24).rotateX(Math.PI / 2), trim, [0, H + 0.45, D + 0.13]);
    put(g, cyl(0.33, 0.33, 0.07, 24).rotateX(Math.PI / 2), glow('#ffdf9a', 0.8, 2.2), [0, H + 0.45, D + 0.15]);
    for (const [w, d] of [[0.66, 0.05], [0.05, 0.66]]) put(g, box(w, d, 0.05, 0.01), dark, [0, H + 0.45, D + 0.2]);
    for (let row = 0; row < 4; row++) for (let k = 0; k < 7 - (row % 2); k++) {
      const z = -1.35 + k * 0.3 + (row % 2) * 0.15;
      put(g, cyl(0.14, 0.14, 0.62, 9).rotateZ(Math.PI / 2), paint(LOGS[(k + row) % 3], { rough: 1 }), [-W - 0.62, 0.16 + row * 0.25, z]);
      put(g, cyl(0.1, 0.1, 0.63, 9).rotateZ(Math.PI / 2), paint('#e4bd88', { rough: 1 }), [-W - 0.63, 0.16 + row * 0.25, z]);
    }
    put(g, box(0.8, 0.2, 2.25, 0.1), snow(), [-W - 0.62, 1.12, -0.45]);
    // La cheminée de pierre.
    for (let k = 0; k < 6; k++) put(g, box(0.66 - (k % 2) * 0.05, 0.36, 0.66 - (k % 2) * 0.05, 0.05), k % 2 ? stone : paint('#868c99', { rough: 1 }), [-1.55, H + 0.45 + k * 0.34, -0.9]);
    put(g, box(0.86, 0.2, 0.86, 0.07), snow(), [-1.55, H + 2.48, -0.9]);
    const c = Math.cos(ry), s = Math.sin(ry), world = (lx, lz) => [O.x + x + c * lx + s * lz, O.z + z - s * lx + c * lz];
    smoke(world(-1.55, -0.9)[0], H + 2.6, world(-1.55, -0.9)[1]);
    for (const lx of [-1.9, 0, 1.9]) for (const lz of [-1.1, 0.75]) { const [px, pz] = world(lx, lz); solids.push({ x: px, z: pz, r: 1.5, tall: 4.4 }); }
    for (const lx of [-2.6, 2.6]) { const [px, pz] = world(lx, 1.9); solids.push({ x: px, z: pz, r: 0.5, tall: 3 }); }
    // La grande carte éclairée, à hauteur d'yeux, et deux tonneaux pour s'accouder.
    const MX = side * 4.5, MZ = D + 1.5, MT = -side * 0.3, easel = group(g, MX, 0, MZ, MT);
    for (const sx of [-1.32, 1.32]) put(easel, cyl(0.1, 0.11, 3.5, 10), dark, [sx, 1.75, -0.06]);
    put(easel, box(2.72, 3, 0.12, 0.06), trim, [0, 1.95, -0.05]);
    for (const sx of [-1, 1]) {
      put(easel, box(1.75, 0.12, 0.62, 0.03), dark, [sx * 0.76, 3.72, 0], [0, 0, -sx * 0.34]);
      put(easel, box(1.72, 0.2, 0.58, 0.09), snow(), [sx * 0.76, 3.85, 0], [0, 0, -sx * 0.34]);
      put(easel, ball(0.3, 12, 8), snow(), [sx * 1.32, 0.05, 0], null, [1.4, 0.7, 1.2]);
    }
    lamps(easel, swag([-1.3, 3.5, 0.16], [1.3, 3.5, 0.16], 9, 0.06), ['#fff1a8'], 0.075);
    // Le dessin reste à part : le décor soudé perdrait son image.
    const sheet = group(group(root, O.x + x, 0, O.z + z, ry), MX, 0, MZ, MT);
    const page = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.8), new THREE.MeshBasicMaterial({ map: carte('À la carte', icon, menu, color), toneMapped: false }));
    page.position.set(0, 1.95, 0.03);
    sheet.add(page);
    for (const lx of [MX - 0.95, MX, MX + 0.95]) { const [px, pz] = world(lx, MZ - (lx - MX) * Math.tan(MT) * 1); solids.push({ x: px, z: pz, r: 0.5, tall: 3.6 }); }
    for (const [lx, lz] of side > 0 ? [[-3.3, D + 1.6], [-4.4, D + 0.4]] : [[3.3, D + 1.5], [3.9, D + 0.4]]) {
      put(g, cyl(0.36, 0.33, 0.95, 16), paint('#9a6a40', { rough: 0.9 }), [lx, 0.48, lz]);
      for (const y of [0.2, 0.76]) put(g, ring(0.365, 0.022, 24), paint('#5b616e', { metal: 0.7, rough: 0.4 }), [lx, y, lz]);
      put(g, cyl(0.47, 0.47, 0.06, 20), paint('#e0b27a', { rough: 0.6 }), [lx, 0.98, lz]);
      shelf(g, [lx - 0.14, lx + 0.16], [1.01], lz, 1);
      solids.push({ x: world(lx, lz)[0], z: world(lx, lz)[1], r: 0.5, h: 1.1 });
    }
    seller(g, 0, 0.5, D - 0.75, color, hat);
    return { world };
  };
  const mug = (g, x, y, z, color, k = 1) => {
    put(g, cyl(0.1 * k, 0.085 * k, 0.2 * k, 14), paint(color, { rough: 0.3 }), [x, y + 0.1 * k, z]);
    put(g, new THREE.TorusGeometry(0.06 * k, 0.018 * k, 7, 14), paint(color, { rough: 0.3 }), [x + 0.11 * k, y + 0.1 * k, z]);
    put(g, cyl(0.088 * k, 0.088 * k, 0.02 * k, 14), paint('#6a3a1c', { rough: 0.3 }), [x, y + 0.2 * k, z]);
  };
  const cocoa = chalet(-8, -28, 0.15, {
    name: 'Chocolat chaud', color: '#b5384f', hat: 'pompon', icon: 'tasse', menu: [['Au lait', '#a0623a'], ['Noir intense', '#3a1d10'], ['Blanc vanille', '#f4e2b8'], ['Noisette', '#b9773f']],
    shelf: (g, xs, ys, z) => ys.forEach((y, j) => xs.forEach((x, i) => mug(g, x, y, z, ['#e2475f', '#fff7ef', '#2f6fb8', '#ffc531'][(i + j) % 4]))),
    counter(g, y, z) {
      // La fontaine de chocolat, une rangée de tasses fumantes et les bocaux de guimauves.
      const choc = paint('#5a2c16', { rough: 0.15 }), steel = paint('#d8dde6', { metal: 0.85, rough: 0.2 });
      put(g, cyl(0.3, 0.34, 0.1, 24), steel, [0, y + 0.05, z]);
      for (const [k, rad] of [[0, 0.27], [1, 0.19], [2, 0.11]]) (put(g, cyl(rad * 0.35, rad, 0.17, 20), choc, [0, y + 0.17 + k * 0.17, z]), put(g, cyl(rad + 0.02, rad * 0.8, 0.035, 20), steel, [0, y + 0.09 + k * 0.17, z]));
      put(g, ball(0.06, 10, 8), choc, [0, y + 0.6, z]);
      for (const [i, x] of [-1.7, -1.38, -1.06].entries()) (mug(g, x, y, z + 0.1, ['#e2475f', '#fff7ef', '#2f6fb8'][i], 1.15), put(g, ball(0.085, 10, 8), paint('#fffaf0', { rough: 0.9 }), [x, y + 0.25, z + 0.1], null, [1, 0.7, 1]));
      for (const x of [0.95, 1.35, 1.72]) {
        put(g, cyl(0.13, 0.13, 0.3, 16), paint('#dff3fb', { rough: 0.05 }), [x, y + 0.15, z]);
        for (let k = 0; k < 7; k++) put(g, box(0.07, 0.06, 0.07, 0.02), paint(k % 2 ? '#ffc9dc' : '#fffdf8'), [x + Math.sin(k * 2.4) * 0.1, y + 0.33 + (k % 3) * 0.045, z + Math.cos(k * 2.4) * 0.08], [k, k, 0]);
      }
    },
    emblem(g) {
      // Une grande tasse, sa crème et ses guimauves.
      mug(g, 0, 0, 0, '#e2475f', 4.2);
      put(g, ball(0.34, 16, 12), paint('#fffaf0', { rough: 0.9 }), [0, 0.88, 0], null, [1, 0.7, 1]);
      put(g, ball(0.2, 14, 10), paint('#fffaf0', { rough: 0.9 }), [0.02, 1.1, 0]);
      for (const [x, z, r] of [[-0.2, 0.2, 0.3], [0.22, 0.16, 1.1]]) put(g, box(0.15, 0.13, 0.15, 0.04), paint('#ffd6e4'), [x, 1, z], [r, r, 0]);
    },
  });
  const crepe = chalet(8, -29, -0.15, {
    name: 'Crêpes des neiges', color: '#2a62a8', side: -1, hat: 'perou', icon: 'crepe', menu: [['Sucre et citron', '#ffe95a'], ['Chocolat', '#4a2412'], ['Caramel', '#c8660f'], ['Fromage', '#fff1b8']],
    shelf: (g, xs, ys, z) => ys.forEach((y, j) => xs.forEach((x, i) => {
      if ((i + j) % 2) {
        put(g, cyl(0.1, 0.1, 0.2, 14), paint(['#d8891c', '#c22e4a', '#6a3a1c'][i % 3], { rough: 0.2 }), [x, y + 0.1, z]);
        put(g, cyl(0.105, 0.105, 0.05, 14), paint('#fff7ef'), [x, y + 0.22, z]);
      } else for (let k = 0; k < 4; k++) put(g, cyl(0.15, 0.15, 0.022, 18), paint(k % 2 ? '#e8b45a' : '#d79a42'), [x, y + 0.02 + k * 0.026, z]);
    })),
    counter(g, y, z) {
      // Deux plaques où dorent les crêpes, leur râteau, une pile prête et des cornets garnis.
      const iron = paint('#26262e', { metal: 0.5, rough: 0.4 }), gold = paint('#e8b45a', { rough: 0.8 }), brown = paint('#d0913c', { rough: 0.8 });
      for (const x of [-1.35, -0.5]) {
        put(g, cyl(0.36, 0.38, 0.13, 28), iron, [x, y + 0.065, z]);
        put(g, cyl(0.31, 0.31, 0.022, 28), x < -1 ? gold : paint('#f3d28c', { rough: 0.6 }), [x, y + 0.142, z]);
      }
      for (const [dx, dz, k] of [[-0.1, 0.05, 0.07], [0.12, -0.08, 0.05], [0.04, 0.14, 0.045]]) put(g, cyl(k, k, 0.005, 10), brown, [-1.35 + dx, y + 0.156, z + dz]);
      put(g, cyl(0.014, 0.014, 0.42, 6), paint('#a9764b'), [-0.42, y + 0.34, z + 0.04], [0.25, 0, -0.2]);
      put(g, cyl(0.014, 0.014, 0.3, 6), paint('#a9764b'), [-0.46, y + 0.17, z], [0, 0, Math.PI / 2]);
      for (let k = 0; k < 11; k++) put(g, cyl(0.24 - (k % 2) * 0.012, 0.24, 0.026, 22), k % 2 ? gold : brown, [0.35 + Math.sin(k * 5) * 0.01, y + 0.02 + k * 0.026, z]);
      put(g, box(0.1, 0.045, 0.1, 0.02), paint('#ffe98a', { rough: 0.3 }), [0.35, y + 0.315, z], [0, 0.5, 0]);
      for (const [i, x] of [0.95, 1.3, 1.65].entries()) {
        put(g, cone(0.13, 0.36, 14), paint(['#e2475f', '#2a62a8', '#ffc531'][i], { rough: 0.7 }), [x, y + 0.18, z], [Math.PI, 0, 0]);
        put(g, cone(0.15, 0.2, 14), gold, [x, y + 0.4, z], [0.25, 0, 0.2]);
        put(g, ball(0.055, 10, 8), paint(['#4a2412', '#fff7ef', '#c22e4a'][i], { rough: 0.3 }), [x, y + 0.46, z + 0.05]);
      }
    },
    emblem(g) {
      // Une poêle où saute une crêpe.
      put(g, cyl(0.52, 0.44, 0.13, 26), paint('#2b2b33', { metal: 0.5, rough: 0.4 }), [0, 0.12, 0], [0.5, 0, 0]);
      put(g, cyl(0.045, 0.055, 0.85, 10), paint('#8a5a34'), [0.8, 0.3, -0.05], [0, 0, -1.15]);
      put(g, cyl(0.45, 0.45, 0.05, 26), paint('#e8b45a', { rough: 0.8 }), [0, 0.72, 0.1], [1.05, 0, 0.35]);
      put(g, box(0.15, 0.06, 0.15, 0.03), paint('#ffe27a', { rough: 0.3 }), [0.02, 0.79, 0.14], [1.05, 0.5, 0.35]);
    },
  });
  const before = (c, z) => c.world(0, z);
  spot(...before(cocoa, 4), 'Boire un chocolat chaud', 'Déguster', (g) => compose(g.park, g, 'chocolat'));
  spot(...before(crepe, 4), 'Goûter une crêpe des neiges', 'Déguster', (g) => compose(g.park, g, 'crepes'));

  // ---------- Le marché d'hiver ----------
  const stall = (x, z, ry, name, color, hat, goods) => {
    const g = group(still, O.x + x, 0, O.z + z, ry), dark = paint('#5a3a26', { rough: 0.9 }), wood = paint('#a9764b', { rough: 0.9 });
    put(g, box(3.2, 0.95, 0.9, 0.05), wood, [0, 0.48, 0.25]);
    for (let i = 0; i < 9; i++) put(g, box(0.03, 0.86, 0.03, 0.006), dark, [-1.5 + i * 0.375, 0.48, 0.71]);
    put(g, box(3.4, 0.1, 1.1, 0.03), paint('#e0b27a', { rough: 0.5 }), [0, 1, 0.25]);
    for (let i = 0; i < 8; i++) put(g, cone(0.2, 0.24, 3), paint(i % 2 ? '#fff7ef' : color), [-1.4 + i * 0.4, 0.86, 0.79], [Math.PI, 0, 0], [1, 1, 0.12]);
    for (const sx of [-1.6, 1.6]) for (const sz of [-1.3, 0.75]) put(g, cyl(0.06, 0.07, 2.7, 8), dark, [sx, 1.35, sz]);
    put(g, box(3.3, 2.3, 0.08, 0.02), wood, [0, 1.3, -1.32]);
    for (const s of [-1, 1]) {
      put(g, box(3.8, 0.1, 1.5, 0.03), paint(color, { rough: 0.7 }), [0, 2.93, -0.27 + s * 0.66], [s * 0.42, 0, 0]);
      put(g, box(3.7, 0.18, 1.36, 0.08), snow(), [0, 3.06, -0.27 + s * 0.64], [s * 0.42, 0, 0]);
    }
    lamps(g, swag([-1.75, 2.58, 1.08], [1.75, 2.58, 1.08], 13, 0.2));
    const sign = board(name, color, 2.7, 0.5);
    sign.position.set(0, 2.62, 1.12);
    g.add(sign);
    goods(g);
    const c = Math.cos(ry), s = Math.sin(ry);
    for (const lx of [-1.15, 0, 1.15]) for (const lz of [0.2, -0.9]) solids.push({ x: O.x + x + c * lx + s * lz, z: O.z + z - s * lx + c * lz, r: 0.62, tall: 3 });
    seller(g, 0, 0, -0.62, color, hat);
    return { world: (lx, lz) => [O.x + x + c * lx + s * lz, O.z + z - s * lx + c * lz] };
  };
  const show = (g, kind, o, x, y, z, k = 1) => {
    const up = group(g, x, y, z), food = group(up, 0, 0, 0);
    up.scale.setScalar(k);
    makeTreat(kind, o, up, food);
    return food;
  };
  const nuts = stall(-7.4, 22, Math.PI / 2, 'Marrons chauds', '#b0502f', 'chapka', (g) => {
    // Le gril rond, ses braises, et les cornets déjà prêts.
    put(g, cyl(0.46, 0.34, 0.3, 22), paint('#2b2b33', { metal: 0.6, rough: 0.4 }), [-0.95, 1.18, 0.25]);
    put(g, cyl(0.41, 0.41, 0.04, 22), glow('#ff6a2a', 0.9, 2.2), [-0.95, 1.31, 0.25]);
    for (let i = 0; i < 30; i++) { const q = Math.sqrt(i / 30) * 0.37, a = i * 2.4; put(g, ball(0.05, 9, 7), paint(i % 4 ? '#5f3318' : '#7d4722', { rough: 0.35 }), [-0.95 + Math.cos(a) * q, 1.37, 0.25 + Math.sin(a) * q], [0, a, 0], [1.1, 0.8, 1]); }
    ['cornet', 'bol', 'panier', 'cornet', 'bol'].forEach((forme, i) => show(g, 'marrons', { forme, size: 8 }, -0.15 + i * 0.38, 1.1, 0.36, 1.25));
  });
  smoke(nuts.world(-0.95, 0.25)[0], 1.5, nuts.world(-0.95, 0.25)[1], 0.4);
  const wool = stall(7.6, 20, -Math.PI / 2, 'Bonnets et gants', '#2f6fb8', 'raye', (g) => {
    // Les trois bonnets de la vente, dans toutes leurs couleurs.
    Array.from({ length: 9 }, (_, i) => BONNETS[1 + (i % (BONNETS.length - 1))]).forEach(([, kind], i) => {
      const row = i < 5 ? 0 : 1, x = -1.3 + (i % 5) * 0.65, head = group(g, x, row ? 1.62 : 1.05, row ? -1.05 : 0.3);
      if (!row) put(head, cyl(0.03, 0.09, 0.16, 10), paint('#8a5a3b'), [0, 0.06, 0]);
      else put(head, box(0.56, 0.04, 0.36, 0.01), paint('#5a3a26'), [0, 0, 0]);
      put(head, ball(0.15, 14, 12), paint('#efd9bd', { rough: 0.8 }), [0, 0.27, 0], null, [0.95, 1.1, 1]);
      makeBonnet(kind, ['#e2475f', '#2f6fd0', '#ffc531', '#ff7ab8'][(i + (i / 4 | 0)) % 4], group(head, 0, 0.08, 0));
    });
  });
  const globes = stall(7.6, 8.5, -Math.PI / 2, 'Boules à neige', '#7c5cd6', 'lutin', (g) => {
    const scenes = ['bonhomme', 'chalet', 'roue', 'chateau', 'bonhomme', 'chalet', 'roue'], feet = ['#8a5a34', '#ffc531', '#e2475f', '#26407a', '#f4f0ea'];
    scenes.forEach((scene, i) => show(g, 'boule', { scene, socle: feet[i % 5], size: 1 }, -1.35 + i * 0.45, 1.08, 0.35, i % 2 ? 1.5 : 2));
    put(g, box(3, 0.05, 0.36, 0.01), paint('#5a3a26'), [0, 1.7, -1.1]);
    scenes.slice(0, 6).forEach((scene, i) => show(g, 'boule', { scene: scenes[(i + 3) % 7], socle: feet[(i + 2) % 5], flocons: i % 2 ? 'or' : 'blanc', size: 1 }, -1.25 + i * 0.5, 1.75, -1.1, 1.5));
  });
  spot(...nuts.world(0, 2), 'Acheter des marrons chauds', 'Déguster', (g) => compose(g.park, g, 'marrons'), 1.3);
  spot(...wool.world(0, 2), 'Choisir un bonnet et des gants', 'Essayer', (g) => fitting(g.park, g), 1.3);
  spot(...globes.world(0, 2), 'Choisir une boule à neige', 'Choisir', (g) => compose(g.park, g, 'boule'), 1.3);

  // ---------- Les allées de bois ----------
  // Une grande allée de l'entrée au sapin, une place ronde autour de lui, et de là une allée par lieu.
  const planks = ['#b9875a', '#a9764b', '#c49668'].map((c) => paint(c, { rough: 0.9 })), edge = paint('#ffffff', { rough: 0.95 }), beamWood = paint('#7a5233', { rough: 0.9 });
  const hash = (n) => { const v = Math.sin(n * 91.7) * 4371.3; return v - Math.floor(v); };
  const lines = [], TREE = { x: 0, z: -4, inner: 3.1, outer: 6 };
  let seed = 0;
  const strip = (x0, z0, x1, z1, w, { heap = true } = {}) => {
    const len = Math.hypot(x1 - x0, z1 - z0), turn = Math.atan2(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
    lines.push({ x0, z0, x1, z1, w });
    const n = Math.round(len / 0.44);
    for (let i = 0; i < n; i++) {
      const d = ((i + 0.5) * len) / n;
      put(still, box(w, 0.06, len / n - 0.035, 0.012), planks[Math.floor(hash(seed++) * 3)], [O.x + x0 + ux * d, 0.03 + hash(seed) * 0.006, O.z + z0 + uz * d], [0, turn, 0]);
    }
    for (const s of [-1, 1]) put(still, box(0.12, 0.09, len, 0.02), beamWood, [O.x + (x0 + x1) / 2 + uz * s * (w / 2), 0.035, O.z + (z0 + z1) / 2 - ux * s * (w / 2)], [0, turn, 0]);
    if (heap) heaps.push({ x0, z0, ux, uz, len, w, turn });
  };
  const heaps = [];
  strip(0, 32.4, 0, 1.6, 4.4);
  // La place du sapin : des planches en rayons.
  for (let i = 0; i < 76; i++) {
    const a = (i / 76) * Math.PI * 2;
    const plank = new THREE.Shape(), half = Math.PI / 76 - 0.004, pt = (r, t) => [Math.sin(t) * r, Math.cos(t) * r];
    plank.moveTo(...pt(TREE.inner, -half)); plank.lineTo(...pt(TREE.outer, -half)); plank.lineTo(...pt(TREE.outer, half)); plank.lineTo(...pt(TREE.inner, half));
    put(still, new THREE.ExtrudeGeometry(plank, { depth: 0.06, bevelEnabled: false }).rotateX(Math.PI / 2), planks[Math.floor(hash(i + 300) * 3)], [O.x + TREE.x, 0.066, O.z + TREE.z], [0, a, 0]);
    if (i % 4 === 0) put(still, ball(0.3, 10, 7), edge, [O.x + Math.sin(a) * (TREE.inner - 0.25), 0, O.z + TREE.z + Math.cos(a) * (TREE.inner - 0.25)], [0, a, 0], [1.6, 0.7, 1]);
  }
  const from = (x, z) => { const a = Math.atan2(x - TREE.x, z - TREE.z); return [Math.sin(a) * (TREE.outer - 0.1), TREE.z + Math.cos(a) * (TREE.outer - 0.1)]; };
  const doors = [[before(cocoa, 3.1), 2.6], [before(crepe, 3.1), 2.6], [[O.x + 12.4, O.z + 4.5], 2.4]] /* la luge */;
  for (const [[x, z], w] of doors) strip(...from(x - O.x, z - O.z), x - O.x, z - O.z, w);
  strip(-2.2, 15.2, -46, 15.8, 2.6); // la location de patins, la patinoire, puis le lac gelé
  strip(2.2, 14.2, 12.4, 14.2, 2.6); // la bataille de boules de neige
  strip(-21, 13.9, -21, 9.6, 3.4, { heap: false });
  for (const c of [nuts, wool, globes]) { const [x, z] = c.world(0, 0.95); strip(Math.sign(x - O.x) * 2.2, z - O.z, x - O.x, z - O.z, 3, { heap: false }); }
  // De la neige poussée sur les bords, jamais là où deux allées se croisent.
  const onPath = (x, z, r) => Math.abs(Math.hypot(x - TREE.x, z - TREE.z) - (TREE.inner + TREE.outer) / 2) < (TREE.outer - TREE.inner) / 2 + r || lines.some((l) => {
    const dx = l.x1 - l.x0, dz = l.z1 - l.z0, L = Math.hypot(dx, dz), t = ((x - l.x0) * dx + (z - l.z0) * dz) / L, off = Math.abs((x - l.x0) * dz - (z - l.z0) * dx) / L;
    return t > -r && t < L + r && off < l.w / 2 + r;
  });
  for (const h of heaps) {
    for (let d = 0.6; d < h.len - 0.4; d += 1.15) {
      for (const s of [-1, 1]) {
        const k = 0.24 + hash(seed++) * 0.16, off = h.w / 2 + 0.3, x = h.x0 + h.ux * d + h.uz * s * off, z = h.z0 + h.uz * d - h.ux * s * off;
        if (!onPath(x, z, 0.12)) put(still, ball(1, 9, 6).scale(k, k * 0.55, k * 2.4), edge, [O.x + x, 0, O.z + z], [0, h.turn, 0]);
      }
    }
  }
  const near = new THREE.Vector3();
  // Pour vérifier que rien ne gêne le passage.
  root.userData.onPath = (x, z, r = 0) => onPath(x - O.x, z - O.z, r);
  return {
    update(dt, time, walkers) {
      for (const { v, at, turn } of sellers) {
        let best = null, d = 6.5;
        for (const w of walkers) { const q = near.subVectors(w.pos, at).length(); if (q < d) (d = q), (best = w); }
        const want = best ? turn + THREE.MathUtils.clamp(Math.atan2(Math.sin(Math.atan2(best.pos.x - at.x, best.pos.z - at.z) - turn), Math.cos(Math.atan2(best.pos.x - at.x, best.pos.z - at.z) - turn)), -0.8, 0.8) : turn;
        v.group.rotation.y += (want - v.group.rotation.y) * Math.min(1, dt * 5);
        if (best && d > 3.4) poses.wave(v, time);
        else if (best) poses.clap(v, time * 0.4);
        else poses.stand(v);
      }
    },
  };
}
