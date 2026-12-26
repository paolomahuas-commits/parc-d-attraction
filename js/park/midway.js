// L'allée foraine : le portique, les dix stands jouables, les marchands, la fontaine et les guirlandes.
import { THREE, mat, settings } from '../core.js';
import { MIDWAY } from '../layout.js';
import { paint, glow, cloth, sheet, box, cyl, ball, cone, ring, put, group, beam, bake, board, lamps, swag, bakeByArea } from './kit.js';
import { Visitor } from './crowd.js';
import { mural } from '../fx/paintings.js';
import { mosaic } from './decor.js';
import { paveMidway } from './dallage.js';

// L'ordre des jeux suit celui de GAMES dans stands/index.js.
const ROWS = [-40, -50.5, -61, -71.5, -82];
const LEFT = ['chamboule', 'basket', 'canards', 'marteau', 'taupes'];
const RIGHT = ['bowling', 'anneaux', 'carabine', 'flechettes', 'pince'];
const FRONT = 8; // distance du comptoir à l'axe de l'allée
const PRIZES = ['#ff7ab8', '#ffb52e', '#5cc4ff', '#8fd14f', '#b06ae8', '#e2475f', '#fff4e4'];

const gold = () => paint('#ffc531', { rough: 0.3, metal: 0.6 });
const wood = () => paint('#c98a50', { rough: 0.75 });
const dark = () => paint('#3a2f52', { rough: 0.6 });
const white = () => paint('#fff7ef', { rough: 0.45 });
const red = () => paint('#e2475f', { rough: 0.4 });
const blue = () => paint('#3f7fd8', { rough: 0.4 });
const green = () => paint('#2fbf6a', { rough: 0.5 });
const chrome = () => paint('#d5dae4', { rough: 0.2, metal: 0.85 });

// Une petite peluche toute ronde, à gagner.
function toy(parent, x, y, z, color, s = 0.22) {
  const c = paint(color, { rough: 0.95 });
  put(parent, ball(s, 10, 8), c, [x, y, z], null, [1, 1.05, 0.95]);
  put(parent, ball(s * 0.75, 10, 8), c, [x, y + s * 1.35, z]);
  for (const e of [-1, 1]) {
    put(parent, ball(s * 0.3, 8, 6), c, [x + e * s * 0.55, y + s * 1.95, z]);
    put(parent, ball(s * 0.11, 6, 5), dark(), [x + e * s * 0.27, y + s * 1.42, z + s * 0.68]);
  }
}

// ---------- Ce qu'on voit dans chaque stand ----------
// Repère local : comptoir en z = 0, fond en z = -4,2, sol à y = 0. Certains éléments bougent.
const SHOW = {
  chamboule(g) {
    put(g, box(2.6, 0.12, 1), wood(), [0, 0.95, -3]);
    for (const x of [-1.1, 1.1]) put(g, box(0.14, 0.95, 0.8), wood(), [x, 0.47, -3]);
    const colors = [red(), blue(), gold(), green()];
    [4, 3, 2, 1].forEach((n, row) => {
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 0.44, y = 1.25 + row * 0.47;
        put(g, cyl(0.2, 0.2, 0.46), colors[(row + i) % 4], [x, y, -3]);
        put(g, cyl(0.203, 0.203, 0.1), white(), [x, y, -3]);
      }
    });
    for (let i = 0; i < 3; i++) put(g, ball(0.14), red(), [-1.7 + i * 0.32, 1.22, -0.05]);
  },
  bowling(g) {
    put(g, box(2.2, 0.08, 4), paint('#e2b074', { rough: 0.25 }), [0, 1.0, -2.1]);
    for (const x of [-1.25, 1.25]) put(g, box(0.24, 0.2, 4), dark(), [x, 1.0, -2.1]);
    put(g, box(2.7, 0.95, 4), paint('#3b2a6f', { rough: 0.6 }), [0, 0.48, -2.1]);
    const profile = [[0.001, 0], [0.09, 0.02], [0.13, 0.2], [0.11, 0.34], [0.055, 0.46], [0.075, 0.58], [0.001, 0.66]].map(([x, y]) => new THREE.Vector2(x, y));
    const pin = new THREE.LatheGeometry(profile, 12);
    [[0], [-0.2, 0.2], [-0.4, 0, 0.4], [-0.6, -0.2, 0.2, 0.6]].forEach((row, r) => row.forEach((x) => {
      put(g, pin.clone(), white(), [x, 1.04, -2.6 - r * 0.4]);
      put(g, cyl(0.062, 0.062, 0.05), red(), [x, 1.47, -2.6 - r * 0.4]);
    }));
    put(g, ball(0.27, 20, 14), paint('#7c5cd6', { rough: 0.12, metal: 0.3 }), [0.55, 1.32, -0.7]);
  },
  basket(g) {
    for (const x of [-1.5, 1.5]) {
      put(g, box(1.5, 1.05, 0.08), white(), [x, 2.45, -3.9]);
      put(g, box(0.62, 0.45, 0.02), red(), [x, 2.3, -3.85]);
      put(g, box(0.52, 0.35, 0.03), white(), [x, 2.3, -3.84]);
      put(g, ring(0.34, 0.035, 24), paint('#ff7a2e', { rough: 0.35 }), [x, 2.05, -3.5]);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2, b = a + 0.5;
        beam(g, [x + Math.cos(a) * 0.33, 2.05, -3.5 + Math.sin(a) * 0.33], [x + Math.cos(b) * 0.2, 1.6, -3.5 + Math.sin(b) * 0.2], 0.012, white(), 4);
      }
    }
    put(g, box(5, 0.7, 1), paint('#ff7a2e', { rough: 0.6 }), [0, 0.35, -0.9]);
    for (const x of [-2, -1.35, 0.5, 1.2, 1.9]) put(g, ball(0.27), paint('#e86a22', { rough: 0.7 }), [x, 0.95, -0.9]);
  },
  anneaux(g) {
    for (let tier = 0; tier < 3; tier++) {
      const z = -1.7 - tier * 0.85, y = 0.62 + tier * 0.34;
      put(g, box(5, y, 0.75), paint('#2f7a52', { rough: 0.7 }), [0, y / 2, z]);
      for (let i = 0; i < 11 - tier; i++) {
        const x = (i - (10 - tier) / 2) * 0.44, c = tier === 2 && i === 4 ? gold() : [green(), blue(), red()][(i + tier) % 3];
        put(g, cyl(0.11, 0.12, 0.36, 10), c, [x, y + 0.18, z]);
        put(g, cyl(0.04, 0.09, 0.14, 10), c, [x, y + 0.43, z]);
        put(g, cyl(0.042, 0.042, 0.12, 8), c, [x, y + 0.55, z]);
      }
    }
    for (const [x, c] of [[-2, red()], [-1.6, gold()], [1.8, blue()]]) put(g, ring(0.17, 0.025, 24), c, [x, 1.06, -0.02]);
  },
  canards(g, anim) {
    put(g, cyl(2.15, 2.15, 0.75, 40), blue(), [0, 0.38, -2.2], null, [1.15, 1, 0.72]);
    put(g, cyl(2.0, 2.0, 0.06, 40), paint('#7fdcff', { rough: 0.05, metal: 0.35 }), [0, 0.77, -2.2], null, [1.15, 1, 0.72]);
    const ducks = [];
    for (let i = 0; i < 9; i++) {
      const duck = group(anim);
      const yellow = i === 4 ? gold() : paint('#ffd23f', { rough: 0.35 });
      put(duck, ball(0.2, 12, 10), yellow, [0, 0, 0], null, [1, 0.8, 1.25]);
      put(duck, ball(0.13, 12, 10), yellow, [0, 0.22, 0.15]);
      put(duck, cone(0.06, 0.13, 8), paint('#ff8a2a'), [0, 0.2, 0.31], [Math.PI / 2, 0, 0]);
      for (const e of [-1, 1]) put(duck, ball(0.025, 6, 5), dark(), [e * 0.06, 0.27, 0.25]);
      put(duck, ring(0.07, 0.016, 12).rotateX(Math.PI / 2), chrome(), [0, 0.38, 0.1]);
      bake(duck);
      ducks.push(duck);
    }
    return (dt, t) => ducks.forEach((duck, i) => {
      const a = t * 0.35 + (i / ducks.length) * Math.PI * 2;
      duck.position.set(Math.cos(a) * 1.7, 0.92 + Math.sin(t * 3 + i) * 0.03, -2.2 + Math.sin(a) * 1.02);
      duck.rotation.y = -a;
    });
  },
  carabine(g, anim) {
    for (const y of [1.25, 2.05, 2.75]) put(g, box(5.2, 0.1, 0.34), wood(), [0, y, -3.85]);
    for (let i = 0; i < 9; i++) toy(g, -2.2 + i * 0.55, 1.45, -3.8, PRIZES[i % PRIZES.length], 0.12);
    for (let i = 0; i < 8; i++) {
      put(g, cyl(0.16, 0.16, 0.05, 20), white(), [-1.95 + i * 0.56, 2.3, -3.8], [Math.PI / 2, 0, 0]);
      put(g, cyl(0.09, 0.09, 0.06, 16), red(), [-1.95 + i * 0.56, 2.3, -3.8], [Math.PI / 2, 0, 0]);
    }
    const stars = [-1.4, 0, 1.4].map((x) => {
      const s = group(anim, x, 3.05, -3.75);
      for (let i = 0; i < 5; i++) put(s, cone(0.09, 0.24, 6), gold(), [Math.sin((i / 5) * Math.PI * 2) * 0.15, Math.cos((i / 5) * Math.PI * 2) * 0.15, 0], [0, 0, -(i / 5) * Math.PI * 2]);
      put(s, ball(0.1), gold(), [0, 0, 0]);
      return bake(s);
    });
    for (const x of [-1.8, 0, 1.8]) {
      put(g, box(0.1, 0.12, 0.85), wood(), [x, 1.2, -0.1], [0, 0.25, 0]);
      put(g, cyl(0.03, 0.03, 0.55, 8), dark(), [x - 0.14, 1.24, -0.62], [Math.PI / 2, 0, 0.25]);
    }
    return (dt, t) => stars.forEach((s, i) => (s.rotation.z = t * (1 + i * 0.3)));
  },
  marteau(g, anim) {
    put(g, box(0.9, 0.3, 0.9), red(), [0, 0.15, -1.6]);
    put(g, cyl(0.32, 0.38, 0.16), dark(), [0, 0.38, -1.6]);
    put(g, box(0.5, 4.2, 0.18), white(), [0, 2.4, -2.3]);
    ['#2fbf6a', '#8fd14f', '#ffd23f', '#ff8a2a', '#e2475f'].forEach((c, i) => put(g, box(0.34, 0.66, 0.06), paint(c, { rough: 0.4 }), [0, 0.95 + i * 0.72, -2.18]));
    put(g, ball(0.32, 20, 14), gold(), [0, 4.8, -2.3], null, [1, 0.85, 1]);
    const puck = group(anim, 0, 0.8, -2.08);
    put(puck, box(0.42, 0.14, 0.12), dark(), [0, 0, 0]);
    bake(puck);
    beam(g, [1.3, 0.1, -1.4], [1.3, 1.5, -1.7], 0.05, wood());
    put(g, cyl(0.24, 0.24, 0.55), dark(), [1.3, 1.55, -1.71], [0, 0, Math.PI / 2]);
    for (let i = 0; i < 6; i++) toy(g, -2.3 + (i % 2) * 0.5, 0.5 + Math.floor(i / 2) * 0.8, -3.6, PRIZES[i], 0.2);
    // Le curseur monte et retombe, comme après un coup.
    return (dt, t) => {
      const k = (t % 4) / 1.6;
      puck.position.y = 0.8 + (k < 1 ? Math.sin(k * Math.PI) * 3.8 : 0);
    };
  },
  flechettes(g) {
    put(g, box(5, 2.5, 0.14), paint('#5a3d8a', { rough: 0.8 }), [0, 2.0, -3.8]);
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 9; i++) {
        const c = (i + j * 3) % 11 === 0 ? gold() : paint(PRIZES[(i + j * 2) % 6], { rough: 0.15 });
        put(g, ball(0.19, 12, 10), c, [-2 + i * 0.5, 1.2 + j * 0.52, -3.6], null, [1, 1.2, 0.8]);
      }
    }
    put(g, box(1.6, 0.12, 0.5), wood(), [-1.4, 1.14, -0.05]);
    for (let i = 0; i < 5; i++) {
      put(g, cone(0.035, 0.2, 6), chrome(), [-2 + i * 0.3, 1.24, -0.12], [-Math.PI / 2, 0, 0]);
      put(g, box(0.1, 0.02, 0.13), red(), [-2 + i * 0.3, 1.24, 0.04]);
    }
  },
  taupes(g, anim) {
    put(g, box(4.6, 0.9, 2.2), green(), [0, 0.45, -2]);
    const moles = [];
    for (let j = 0; j < 2; j++) {
      for (let i = 0; i < 4; i++) {
        const x = -1.65 + i * 1.1, z = -1.45 - j * 1.05;
        put(g, ring(0.34, 0.06, 20), dark(), [x, 0.92, z]);
        const mole = group(anim, x, 0.9, z);
        const fur = paint('#8a5a3a', { rough: 0.95 });
        put(mole, cyl(0.26, 0.28, 0.4, 14), fur, [0, 0, 0]);
        put(mole, ball(0.26, 14, 10), fur, [0, 0.2, 0]);
        put(mole, ball(0.08, 10, 8), paint('#ff8ab8'), [0, 0.2, 0.26]);
        for (const e of [-1, 1]) put(mole, ball(0.04, 8, 6), dark(), [e * 0.1, 0.31, 0.22]);
        if (i === 2 && j === 1) put(mole, cyl(0.16, 0.13, 0.14, 6), gold(), [0, 0.5, 0]);
        moles.push(bake(mole));
      }
    }
    beam(g, [2.5, 0.9, -0.1], [2.1, 1.5, -0.4], 0.04, wood());
    put(g, cyl(0.16, 0.16, 0.42), red(), [2.08, 1.55, -0.42], [0, 0, 1]);
    return (dt, t) => moles.forEach((m, i) => (m.position.y = 0.55 + Math.max(0, Math.sin(t * 2.2 + i * 2.4)) * 0.5));
  },
  pince(g, anim) {
    put(g, box(3.2, 1.0, 2.2), red(), [0, 0.5, -2]);
    for (const x of [-1.55, 1.55]) for (const z of [-3.05, -0.95]) put(g, box(0.1, 2.2, 0.1), gold(), [x, 2.1, z]);
    put(g, box(3.3, 0.45, 2.3), red(), [0, 3.3, -2]);
    for (let i = 0; i < 26; i++) {
      const x = -1.25 + ((i * 7) % 26) * 0.1, z = -2.7 + ((i * 11) % 26) * 0.056;
      toy(g, x, 1.14 + (i % 3) * 0.1, z, PRIZES[i % PRIZES.length], 0.17);
    }
    const claw = group(anim, 0, 2.6, -2);
    beam(claw, [0, 0, 0], [0, 0.6, 0], 0.025, chrome(), 6);
    put(claw, ball(0.12), chrome(), [0, 0, 0]);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      beam(claw, [0, 0, 0], [Math.cos(a) * 0.25, -0.18, Math.sin(a) * 0.25], 0.025, chrome(), 6);
      beam(claw, [Math.cos(a) * 0.25, -0.18, Math.sin(a) * 0.25], [Math.cos(a) * 0.13, -0.38, Math.sin(a) * 0.13], 0.022, chrome(), 6);
    }
    bake(claw);
    return (dt, t) => claw.position.set(Math.sin(t * 0.6) * 0.9, 2.55 - Math.max(0, Math.sin(t * 0.9)) ** 6 * 0.7, -2 + Math.cos(t * 0.43) * 0.6);
  },
};

// L'intérieur garni (35) : étagères de lots, caisse enregistreuse, réserve et tabouret.
function interior(g, a, b) {
  for (const s of [-1, 1]) {
    for (const y of [0.95, 1.75, 2.55]) {
      put(g, box(0.5, 0.07, 2.1), wood(), [s * 2.9, y, -3.15]);
      for (let i = 0; i < 4; i++) {
        const z = -3.95 + i * 0.52, k = Math.abs(i * 3 + Math.round(y * 2) + (s > 0 ? 1 : 0));
        const color = PRIZES[k % PRIZES.length];
        if (k % 4 === 0) {
          put(g, box(0.28, 0.3, 0.3, 0.03), paint(color, { rough: 0.5 }), [s * 2.9, y + 0.19, z]);
          put(g, box(0.29, 0.05, 0.08), gold(), [s * 2.9, y + 0.19, z]);
        } else if (k % 4 === 1) toy(g, s * 2.9, y + 0.14, z, color, 0.11);
        else if (k % 4 === 2) {
          put(g, cyl(0.07, 0.08, 0.3, 10), paint(color, { rough: 0.08, metal: 0.3 }), [s * 2.9, y + 0.19, z]);
          put(g, cyl(0.025, 0.04, 0.12, 8), paint(color, { rough: 0.08, metal: 0.3 }), [s * 2.9, y + 0.4, z]);
        } else put(g, ball(0.15, 12, 9), paint(color, { rough: 0.25 }), [s * 2.9, y + 0.18, z]);
      }
    }
    for (const z of [-4.15, -2.15]) put(g, box(0.07, 2.7, 0.07), wood(), [s * 3.1, 1.35, z]);
  }
  // La caisse.
  put(g, box(0.52, 0.22, 0.34, 0.04), paint('#3a2f52', { rough: 0.35, metal: 0.4 }), [-2.5, 1.33, 0.1]);
  put(g, box(0.4, 0.2, 0.1, 0.02), paint('#c9a24a', { rough: 0.25, metal: 0.8 }), [-2.5, 1.53, 0.02], [-0.3, 0, 0]);
  put(g, box(0.3, 0.09, 0.02), glow('#aef7c8', 0.5, 1.4), [-2.5, 1.55, 0.085], [-0.3, 0, 0]);
  for (let i = 0; i < 9; i++) put(g, box(0.07, 0.03, 0.06, 0.01), white(), [-2.64 + (i % 3) * 0.1, 1.45, 0.13 + Math.floor(i / 3) * 0.07]);
  // Une pile de cartons et le tabouret du forain.
  for (let i = 0; i < 3; i++) put(g, box(0.55 - i * 0.08, 0.34, 0.5 - i * 0.06, 0.03), paint(['#b07a4a', '#c98a50', '#a46d40'][i], { rough: 0.95 }), [2.35, 0.31 + i * 0.34, -3.9]);
  put(g, cyl(0.2, 0.2, 0.08, 14), paint(a, { rough: 0.6 }), [1.7, 0.66, -3.6]);
  for (let i = 0; i < 3; i++) put(g, cyl(0.025, 0.035, 0.5, 6), wood(), [1.7 + Math.cos(i * 2.09) * 0.13, 0.4, -3.6 + Math.sin(i * 2.09) * 0.13]);
}

// La baraque : plancher, toiles rayées, poteaux, auvent festonné, comptoir et peluches pendues.
function stall(g, game, bulbs, at) {
  const [a, b] = game.colors;
  put(g, box(6.8, 0.14, 5), wood(), [0, 0.07, -2]);
  put(g, sheet(6.4, 3.6), cloth(a, b, 14), [0, 1.9, -4.4]);
  // La fresque du stand, peinte sur la toile du fond.
  const painting = mural(game.id, game.colors);
  painting.position.set(0, 2.05, -4.3);
  painting.receiveShadow = true;
  g.add(painting);
  interior(g, a, b);
  for (const s of [-1, 1]) {
    put(g, sheet(2.6, 3.6), cloth(a, b, 6), [s * 3.2, 1.9, -3.1], [0, -s * Math.PI / 2, 0]);
    for (const z of [0.1, -4.4]) {
      put(g, cyl(0.09, 0.1, 3.7, 10), gold(), [s * 3.2, 1.85, z]);
      put(g, ball(0.16), glow('#fff1a8', 0.5, 1.8), [s * 3.2, 3.82, z]);
    }
    put(g, box(1.5, 1.05, 0.45), cloth(a, b, 4), [s * 2.45, 0.6, 0.1]);
    put(g, box(1.62, 0.1, 0.6), wood(), [s * 2.45, 1.17, 0.1]);
    for (let i = 0; i < 2; i++) toy(g, s * 2.75, 2.1 - i * 0.7, -0.35 - i * 0.6, PRIZES[(i * 3 + (s > 0 ? 1 : 4)) % PRIZES.length], 0.2);
  }
  put(g, sheet(6.9, 1.6), cloth(a, b, 14), [0, 4.05, -0.45], [-1.15, 0, 0]);
  put(g, sheet(6.9, 3.4), cloth(a, b, 14), [0, 4.36, -2.85], [-Math.PI / 2, 0, 0]);
  for (let i = 0; i < 15; i++) {
    const c = paint(i % 2 ? b : a, { rough: 0.9, side: THREE.DoubleSide });
    put(g, new THREE.CircleGeometry(0.23, 12, Math.PI, Math.PI), c, [-3.22 + i * 0.46, 3.72, 0.3]);
    put(g, box(0.46, 0.16, 0.06, 0.02), c, [-3.22 + i * 0.46, 3.79, 0.3]);
  }
  for (const p of swag([-3.2, 3.6, 0.38], [3.2, 3.6, 0.38], 22, 0.08)) bulbs.push(at(p));
  const title = board(game.name, a);
  title.position.set(0, 4.35, 0.36);
  g.add(title);
}

// Une charrette de friandises.
function cart(parent, x, z, ry, kind, title, color) {
  const g = group(parent, x, 0, z, ry);
  put(g, box(2.2, 1.0, 1.1), paint(color, { rough: 0.45 }), [0, 0.85, 0]);
  put(g, box(2.4, 0.1, 1.3), white(), [0, 1.4, 0]);
  for (const s of [-1, 1]) {
    put(g, new THREE.TorusGeometry(0.34, 0.07, 8, 24), dark(), [s * 0.8, 0.4, 0.6]);
    beam(g, [s * 1.05, 1.4, -0.45], [s * 1.05, 3.0, -0.45], 0.04, gold());
  }
  put(g, cone(1.75, 0.75, 16), cloth(color, '#fff7ef', 16), [0, 3.3, -0.1]);
  if (kind === 'barbe') {
    put(g, cyl(0.42, 0.34, 0.3, 20), chrome(), [-0.5, 1.6, 0]);
    for (let i = 0; i < 4; i++) {
      const px = 0.15 + i * 0.28;
      beam(g, [px, 1.45, 0.1], [px, 1.9, 0.1], 0.015, white(), 5);
      put(g, ball(0.19, 10, 8), paint(i % 2 ? '#ffb0d8' : '#b8e4ff', { rough: 1 }), [px, 2.02, 0.1], null, [1, 1.15, 1]);
    }
  } else if (kind === 'pommes') {
    for (let i = 0; i < 8; i++) {
      const px = -0.8 + (i % 4) * 0.45, pz = i < 4 ? 0.25 : -0.2;
      put(g, ball(0.15, 12, 10), paint('#d81f3c', { rough: 0.05, metal: 0.25 }), [px, 1.6, pz]);
      beam(g, [px, 1.72, pz], [px, 2.0, pz], 0.015, wood(), 5);
    }
  } else if (kind === 'crepes') {
    for (const px of [-0.5, 0.5]) {
      put(g, cyl(0.4, 0.4, 0.1, 24), dark(), [px, 1.5, 0]);
      put(g, cyl(0.34, 0.34, 0.025, 24), paint('#e8b45a', { rough: 0.8 }), [px, 1.565, 0]);
    }
    put(g, cyl(0.1, 0.09, 0.24, 10), paint('#5a2c14', { rough: 0.3 }), [0, 1.57, 0.4]);
  } else {
    // Le marchand de ballons : une grappe au-dessus de l'étal.
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, r = 0.12 + Math.sqrt(i) * 0.19;
      const px = 1.55 + Math.cos(a) * r, py = 3.0 + (i % 5) * 0.2, pz = 0.2 + Math.sin(a) * r;
      put(g, ball(0.24, 12, 10), paint(PRIZES[i % 6], { rough: 0.15 }), [px, py, pz], null, [1, 1.2, 1]);
      beam(g, [1.1, 1.45, 0.2], [px, py - 0.28, pz], 0.006, white(), 3);
    }
  }
  const plate = board(title, color, 2.3, 0.53);
  plate.position.set(0, 2.62, 0.55);
  g.add(plate);
  return g;
}

export function buildMidway(parent, games) {
  const root = group(parent);
  const still = group(root), moving = group(root);
  const updaters = [], solids = [], spots = [], visitors = [], bulbs = [];
  const { z0, z1 } = MIDWAY;

  // Le sol pavé de l'allée, avec trois rosaces au milieu.
  put(still, box(16.4, 0.09, z0 - z1 - 1), paint('#9a8466', { rough: 0.9 }), [0, 0.0, (z0 + z1) / 2]);
  paveMidway(root, z0, z1);
  for (const z of [-43.5, -69, -83]) mosaic(root, 0, z, 1.9, ['#8a3f52', '#f4e2bd', '#e8a53a', '#2f7f8f'], 12);

  // Le portique d'entrée.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) put(still, cyl(0.55, 0.55, 0.9, 16), i % 2 ? white() : red(), [s * 9, 0.45 + i * 0.9, z0 - 1]);
    put(still, cone(0.85, 1.3, 16), gold(), [s * 9, 7.0, z0 - 1]);
    put(still, ball(0.22), glow('#fff1a8', 0.8, 2.4), [s * 9, 7.8, z0 - 1]);
    solids.push({ x: s * 9, z: z0 - 1, r: 0.8, tall: 8 });
  }
  put(still, box(18, 0.34, 0.4), paint('#7c5cd6', { rough: 0.4 }), [0, 6.1, z0 - 1]);
  const title = board('Fête foraine', '#e2475f', 9, 2.05);
  title.position.set(0, 7.2, z0 - 0.75);
  root.add(title);
  for (const p of swag([-9, 5.9, z0 - 0.7], [9, 5.9, z0 - 0.7], 40, 0.5)) bulbs.push(p);

  // Les dix stands, cinq de chaque côté, face à l'allée.
  [LEFT, RIGHT].forEach((ids, side) => {
    const s = side ? 1 : -1;
    ids.forEach((id, row) => {
      const index = games.findIndex((g) => g.id === id);
      const game = games[index];
      const z = ROWS[row];
      const g = group(still, s * FRONT, 0, z, -s * Math.PI / 2);
      const live = group(moving, s * FRONT, 0, z, -s * Math.PI / 2);
      g.updateMatrixWorld();
      stall(g, game, bulbs, (p) => new THREE.Vector3(...p).applyMatrix4(g.matrixWorld).toArray());
      const run = SHOW[id](g, live);
      if (run) updaters.push(run);
      // Le forain, près du comptoir.
      const vendor = new Visitor(root, { scale: 1.12 }).stand(s * (FRONT + 1.0), z + (s > 0 ? -2.35 : 2.35), -s * Math.PI / 2, 'vendor');
      visitors.push(vendor);
      solids.push({ x: s * (FRONT + 2.2), z, hw: 2.7, hd: 3.35, tall: 5.2 });
      spots.push({ kind: 'stand', game: index, x: s * (FRONT - 1.35), z, r: 1.25, label: `Jouer : ${game.name}` });
    });
  });

  // La fontaine au croisement des allées.
  const fx = 0, fz = -55.75;
  const stone = paint('#e6dcf4', { rough: 0.8 });
  put(still, cyl(2.8, 3.0, 0.65, 40), stone, [fx, 0.32, fz]);
  put(still, ring(2.8, 0.17, 48), gold(), [fx, 0.66, fz]);
  put(still, cyl(2.55, 2.55, 0.06, 40), paint('#7fdcff', { rough: 0.05, metal: 0.4 }), [fx, 0.67, fz]);
  put(still, cyl(0.3, 0.45, 1.7, 16), stone, [fx, 1.3, fz]);
  put(still, cyl(1.15, 0.5, 0.3, 28), stone, [fx, 2.2, fz]);
  put(still, cyl(0.16, 0.2, 0.9, 12), stone, [fx, 2.7, fz]);
  put(still, ball(0.26), gold(), [fx, 3.25, fz]);
  solids.push({ x: fx, z: fz, r: 3.05 });
  // Les jets d'eau : des gouttes qui retombent en corolle.
  const drops = 260;
  const water3 = paint('#cdf4ff', { glow: [0.35, 0.9], rough: 0.05 });
  const jet = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.06, 0), water3[settings.style], drops);
  jet.userData.pair = water3;
  jet.frustumCulled = false;
  root.add(jet);
  const dummy = new THREE.Object3D();
  updaters.push((dt, t) => {
    for (let i = 0; i < drops; i++) {
      const top = i < 90, a = (i % 18) / 18 * Math.PI * 2, k = (t * (top ? 0.9 : 0.75) + (i * 0.618) % 1) % 1;
      const r = top ? k * 1.1 : 1.1 + k * 1.2;
      dummy.position.set(fx + Math.cos(a) * r, top ? 3.3 + Math.sin(k * Math.PI) * 0.9 - k * 1.0 : 2.3 + Math.sin(k * Math.PI) * 0.35 - k * 1.55, fz + Math.sin(a) * r);
      dummy.scale.set(1, 1.5, 1);
      dummy.updateMatrix();
      jet.setMatrixAt(i, dummy.matrix);
    }
    jet.instanceMatrix.needsUpdate = true;
  });
  // Des bancs autour, avec du monde.
  const benches = [];
  for (const [dx, dz] of [[-4.6, -2.6], [4.6, -2.6], [-4.6, 2.6], [4.6, 2.6]]) {
    const ry = Math.atan2(-dx, -dz);
    const b = group(still, fx + dx, 0, fz + dz, ry);
    put(b, box(2.2, 0.12, 0.6), wood(), [0, 0.39, 0]);
    put(b, box(2.2, 0.5, 0.1), wood(), [0, 0.84, -0.3]);
    for (const x of [-0.9, 0.9]) put(b, box(0.12, 0.34, 0.55), dark(), [x, 0.17, 0]);
    benches.push({ x: fx + dx, z: fz + dz, ry });
    // Toute la longueur du banc arrête la marche ; un saut permet de le franchir.
    for (const o of [-0.75, 0, 0.75]) solids.push({ x: fx + dx + Math.cos(ry) * o, z: fz + dz - Math.sin(ry) * o, r: 0.45, h: 0.7 });
  }

  // Les marchands.
  [
    [-13, -35, Math.PI * 0.35, 'barbe', 'Barbe à papa', '#ff7ab8'],
    [13, -35, -Math.PI * 0.35, 'pommes', 'Pommes d’amour', '#e2475f'],
    [-6.2, -91, Math.PI * 0.2, 'crepes', 'Crêpes', '#3f7fd8'],
    [6.2, -91, -Math.PI * 0.2, 'ballons', 'Ballons', '#7c5cd6'],
  ].forEach(([x, z, ry, kind, name, color]) => {
    cart(still, x, z, ry, kind, name, color);
    visitors.push(new Visitor(root, { scale: 1.12 }).stand(x - Math.sin(ry) * 1.1, z - Math.cos(ry) * 1.1, ry, 'vendor'));
    solids.push({ x, z, r: 1.5, tall: 3.8 });
    spots.push({ kind: 'snack', snack: kind, x: x + Math.sin(ry) * 2.2, z: z + Math.cos(ry) * 2.2, r: 1.2, label: { barbe: 'Prendre une barbe à papa', pommes: 'Prendre une pomme d’amour', crepes: 'Goûter une crêpe', ballons: 'Prendre un ballon' }[kind] });
  });

  // Guirlandes et fanions au-dessus de l'allée, sur des mâts.
  const flags = [];
  const posts = [-35.5, -45.2, -66.2, -76.7, -87.5];
  for (const z of posts) {
    for (const s of [-1, 1]) {
      put(still, cyl(0.09, 0.13, 5.8, 8), paint('#4b3f7a', { rough: 0.5, metal: 0.4 }), [s * 7.9, 2.9, z]);
      put(still, ball(0.2), glow('#ffe9a8', 0.4, 2), [s * 7.9, 5.95, z]);
      solids.push({ x: s * 7.9, z, r: 0.3 });
    }
    for (const p of swag([-7.9, 5.7, z], [7.9, 5.7, z], 26, 0.75)) bulbs.push(p);
  }
  for (let i = 0; i < posts.length - 1; i++) {
    for (const s of [-1, 1]) for (const p of swag([s * 7.9, 5.6, posts[i]], [s * 7.9, 5.6, posts[i + 1]], 9, 0.55)) flags.push(p);
  }
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.34, 0, 0, 0.34, 0, -0.66, 0], 3));
  tri.computeVertexNormals();
  const flagPair = mat('#ffffff', { realColor: '#ddd6ce', side: THREE.DoubleSide });
  const bunting = new THREE.InstancedMesh(tri, flagPair[settings.style], flags.length);
  bunting.userData.pair = flagPair;
  const color = new THREE.Color();
  flags.forEach((p, i) => {
    dummy.position.set(...p);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bunting.setMatrixAt(i, dummy.matrix);
    bunting.setColorAt(i, color.set(PRIZES[i % 6]));
  });
  root.add(bunting);
  lamps(root, bulbs);

  // Les visiteurs : promeneurs dans l'allée et spectateurs devant les stands.
  const lanes = [
    [[-3.6, -34], [-3.8, -51], [-4.8, -56], [-3.8, -61], [-3.6, -88]],
    [[3.6, -34], [3.8, -51], [4.8, -56], [3.8, -61], [3.6, -88]],
    [[-2, -88], [-2.2, -63], [-0.5, -60.4], [3.9, -57.6], [3.4, -51], [2, -34]], // contourne la fontaine
    [[-21, -56], [-5, -55.7]],
    [[5, -55.7], [21, -52]],
    [[-9, -10], [0, -32], [0, -50]],
  ];
  for (let i = 0; i < 11; i++) visitors.push(new Visitor(root).walk(lanes[i % lanes.length]));
  for (const [x, z, ry] of [[-6.4, -43.8, -2.2], [-6.6, -42.6, -1.9], [6.4, -54.2, 0.9], [6.5, -68, 1.9], [-6.5, -68.2, -1.4], [-6.3, -76, -1.1], [6.4, -86, 1.4], [3.2, -38.5, -2.6]]) {
    visitors.push(new Visitor(root).stand(x, z, ry, (x + z) % 3 < -1 ? 'cheer' : 'watch'));
  }

  bakeByArea(still);
  return {
    solids,
    spots,
    benches,
    update(dt, time, who, crowd) {
      for (const run of updaters) run(dt, time);
      for (const v of visitors) v.update(dt, time, who, crowd);
    },
  };
}
