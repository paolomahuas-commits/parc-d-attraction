// Les spécialités du marché gourmand (134) : ce que le promeneur tient en main avant de le déguster.
import { paint, box, cyl, ball, ring, put } from '../park/kit.js';

export const FOODS = { gaufre: '#d8933a', churros: '#c9772e', glace: '#ff7ab8', popcorn: '#fff2c0', fraises: '#7a3f2a', bretzel: '#8a5a2a', limonade: '#ffe14d', chocolat: '#7a4a2a' };

export function makeFood(kind, up, food) {
  const color = paint(FOODS[kind], { rough: 0.8 });
  food.position.y = 0.13;
  if (kind === 'chocolat') {
    // Une tasse fumante, son anse et trois petites guimauves.
    put(food, cyl(0.085, 0.07, 0.16, 14), paint('#e2475f', { rough: 0.3 }), [0, 0, 0]);
    put(food, cyl(0.072, 0.072, 0.02, 14), color, [0, 0.078, 0]);
    put(food, ring(0.045, 0.012, 14).rotateX(Math.PI / 2), paint('#e2475f', { rough: 0.3 }), [0.1, 0, 0]);
    for (const [x, z] of [[-0.02, 0.01], [0.025, -0.015], [0.005, 0.035]]) put(food, box(0.028, 0.022, 0.028, 0.006), paint('#ffffff'), [x, 0.095, z]);
  } else if (kind === 'gaufre') {
    put(food, box(0.2, 0.24, 0.05), color, [0, 0, 0]);
    for (let i = -1; i <= 1; i++) { put(food, box(0.2, 0.012, 0.064), paint('#b9722a'), [0, i * 0.065, 0]); put(food, box(0.012, 0.24, 0.064), paint('#b9722a'), [i * 0.055, 0, 0]); }
  } else if (kind === 'churros') {
    for (let i = -1; i <= 1; i++) put(food, cyl(0.022, 0.022, 0.3, 6), color, [i * 0.035, 0.04, 0], [0, 0, i * 0.22]);
    put(up, cyl(0.07, 0.03, 0.14, 10), paint('#e2475f'), [0, 0.03, 0]);
  } else if (kind === 'glace') {
    put(up, cyl(0.075, 0.005, 0.19, 10), paint('#d8a25a', { rough: 0.9 }), [0, 0.06, 0]);
    put(food, ball(0.095, 12, 10), color, [0, 0.07, 0]);
    put(food, ball(0.075, 12, 10), paint('#fff0c0'), [0, 0.17, 0]);
    put(food, ball(0.03), paint('#d81f3c'), [0, 0.25, 0]);
  } else if (kind === 'popcorn') {
    put(up, cyl(0.1, 0.07, 0.18, 8), paint('#e2475f'), [0, 0.06, 0]);
    for (let i = 0; i < 12; i++) put(food, ball(0.04, 7, 5), color, [Math.cos(i * 2.4) * 0.06, 0.04 + (i % 3) * 0.03, Math.sin(i * 2.4) * 0.06]);
  } else if (kind === 'fraises') {
    put(up, cyl(0.008, 0.008, 0.3, 5), paint('#e8d0a0'), [0, 0.1, 0]);
    for (let i = 0; i < 3; i++) put(food, ball(0.055, 10, 8), i % 2 ? paint('#d81f3c') : color, [0, i * 0.085, 0]);
  } else if (kind === 'bretzel') {
    put(food, ring(0.085, 0.026, 20), color, [0, 0.05, 0], [Math.PI / 2, 0, 0]);
    put(food, ring(0.045, 0.02, 16), color, [-0.038, 0.03, 0.01], [Math.PI / 2, 0, 0]);
    put(food, ring(0.045, 0.02, 16), color, [0.038, 0.03, 0.01], [Math.PI / 2, 0, 0]);
  } else {
    put(food, cyl(0.07, 0.055, 0.2, 12), paint('#ffe14d', { rough: 0.15 }), [0, 0.03, 0]);
    put(food, cyl(0.009, 0.009, 0.24, 6), paint('#e2475f'), [0.025, 0.14, 0], [0, 0, -0.25]);
    put(food, ball(0.045, 8, 6), paint('#ffd23a'), [-0.055, 0.14, 0], null, [1, 1, 0.3]);
  }
}
