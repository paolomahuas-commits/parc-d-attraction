// Ce sur quoi l'on glisse au Parc des neiges : les luges de toutes les formes, les skis et la planche.
import { THREE } from '../core.js';
import { paint, glow, box, cyl, ball, cone, put } from '../park/kit.js';

export const SLEDS = [['Luge en bois', { kind: 'bois', speed: 1, slide: 1 }], ['Bolide rouge', { kind: 'bolide', speed: 1.18, slide: 1.25 }], ['Bouée des neiges', { kind: 'bouee', speed: 0.95, slide: 1.55, spin: 1.2 }], ['Soucoupe', { kind: 'soucoupe', speed: 1.05, slide: 1.8, spin: 2.6 }], ['Traîneau de Noël', { kind: 'noel', speed: 0.92, slide: 0.7 }], ['Bobsleigh', { kind: 'bob', speed: 1.28, slide: 1.1 }], ['Fusée', { kind: 'fusee', speed: 1.36, slide: 1.5 }], ['Canard géant', { kind: 'canard', speed: 0.97, slide: 1.4, spin: 0.8 }]];

// Les engins : chacun sa forme.
export const sled = (kind, color) => {
  const wood = paint('#8a5a3b'), white = paint('#ffffff'), steel = paint('#8a909e', { metal: 0.8, rough: 0.3 });
  const g = new THREE.Group(), c = paint(color, { rough: 0.35 });
  if (kind === 'bouee') {
    put(g, new THREE.TorusGeometry(0.52, 0.22, 12, 24).rotateX(Math.PI / 2), c, [0, 0.24, 0]);
    put(g, cyl(0.45, 0.45, 0.08, 20), paint('#23304e'), [0, 0.2, 0]);
    for (let i = 0; i < 4; i++) put(g, box(0.18, 0.04, 0.12), white, [Math.cos((i * Math.PI) / 2) * 0.52, 0.45, Math.sin((i * Math.PI) / 2) * 0.52]);
  } else if (kind === 'soucoupe') {
    put(g, cyl(0.72, 0.42, 0.18, 26), c, [0, 0.15, 0]);
    put(g, new THREE.TorusGeometry(0.7, 0.05, 8, 26).rotateX(Math.PI / 2), white, [0, 0.25, 0]);
    for (const s of [-1, 1]) put(g, new THREE.TorusGeometry(0.11, 0.03, 6, 12), steel, [s * 0.58, 0.32, 0.1], [0, Math.PI / 2, 0]);
  } else if (kind === 'noel') {
    put(g, box(0.85, 0.34, 1.5, 0.16), c, [0, 0.38, 0]);
    put(g, box(0.85, 0.5, 0.18, 0.09), c, [0, 0.68, -0.72]);
    for (const s of [-1, 1]) {
      put(g, box(0.07, 0.07, 1.9, 0.02), paint('#ffd23f', { metal: 0.6, rough: 0.3 }), [s * 0.42, 0.06, 0.1]);
      put(g, new THREE.TorusGeometry(0.22, 0.035, 6, 16, Math.PI * 1.3), paint('#ffd23f', { metal: 0.6, rough: 0.3 }), [s * 0.42, 0.28, 1.02], [0, Math.PI / 2, 0]);
      put(g, box(0.05, 0.2, 0.05), paint('#ffd23f'), [s * 0.42, 0.16, -0.35]);
    }
    put(g, ball(0.2), paint('#2f7a4a'), [0, 0.7, -0.95]);
  } else if (kind === 'bob') {
    put(g, box(0.86, 0.5, 2.1, 0.22), c, [0, 0.36, 0]);
    put(g, ball(0.43, 18, 12).scale(1, 0.58, 1.5), c, [0, 0.36, 1.05]);
    put(g, box(0.6, 0.1, 1.3, 0.04), paint('#23304e'), [0, 0.6, -0.15]);
    put(g, box(0.9, 0.09, 2.2, 0.03), white, [0, 0.36, 0]);
    for (const s of [-1, 1]) (put(g, box(0.06, 0.08, 2, 0.02), steel, [s * 0.36, 0.05, 0]), put(g, box(0.05, 0.3, 0.5, 0.02), c, [s * 0.3, 0.72, -0.95]));
  } else if (kind === 'fusee') {
    put(g, cyl(0.34, 0.34, 1.5, 18).rotateX(Math.PI / 2), c, [0, 0.38, -0.05]);
    put(g, cone(0.34, 0.75, 18).rotateX(Math.PI / 2), white, [0, 0.38, 1.07]);
    put(g, cone(0.22, 0.6, 12).rotateX(-Math.PI / 2), paint('#ffb52e', { glow: [1.2, 2.6] }), [0, 0.38, -1.05]);
    for (const a of [0.5, 2.64, -Math.PI / 2]) put(g, box(0.5, 0.06, 0.42, 0.02), white, [Math.cos(a) * 0.45, 0.38 + Math.sin(a) * (a < 0 ? -0.5 : 0.3), -0.65], [0, 0, a]);
    for (const s of [-1, 1]) put(g, box(0.06, 0.07, 1.7, 0.02), steel, [s * 0.3, 0.05, 0]);
  } else if (kind === 'canard') {
    put(g, ball(0.62, 20, 14).scale(1, 0.62, 1.3), c, [0, 0.36, 0]);
    put(g, ball(0.34, 18, 12), c, [0, 0.98, 0.78]);
    put(g, cone(0.17, 0.34, 10).rotateX(Math.PI / 2).scale(1.3, 0.5, 1), paint('#ff8a2e'), [0, 0.94, 1.2]);
    for (const s of [-1, 1]) (put(g, ball(0.055, 8, 6), paint('#20242e'), [s * 0.17, 1.08, 1.05]), put(g, ball(0.3, 12, 8).scale(0.4, 0.6, 1.2), c, [s * 0.6, 0.48, -0.1]));
    put(g, cone(0.2, 0.4, 8).rotateX(-0.9), c, [0, 0.66, -0.85]);
  } else if (kind === 'bolide') {
    put(g, box(0.76, 0.16, 1.55, 0.07), c, [0, 0.2, 0.02]);
    put(g, cone(0.36, 0.55, 4).rotateX(Math.PI / 2).scale(1, 0.4, 1), c, [0, 0.22, 1]);
    put(g, box(0.56, 0.22, 0.3, 0.08), paint('#23304e'), [0, 0.36, -0.62]);
    for (const s of [-1, 1]) put(g, cyl(0.04, 0.04, 1.8, 8).rotateX(Math.PI / 2), steel, [s * 0.4, 0.06, 0.05]);
  } else {
    for (let i = -2; i <= 2; i++) put(g, box(0.12, 0.05, 1.45, 0.02), i % 2 ? wood : paint('#a8713f'), [i * 0.15, 0.24, 0]);
    for (const s of [-1, 1]) {
      put(g, box(0.07, 0.07, 1.75, 0.02), c, [s * 0.34, 0.06, 0.08]);
      put(g, new THREE.TorusGeometry(0.14, 0.03, 6, 14, Math.PI), c, [s * 0.34, 0.2, 0.95], [0, Math.PI / 2, 0]);
      for (const z of [-0.45, 0.45]) put(g, box(0.05, 0.18, 0.05), wood, [s * 0.34, 0.14, z]);
    }
  }
  return g;
};

// Les skis (avec leurs bâtons) et la planche.
export const gear = (kind, color) => {
  const g = new THREE.Group();
  g.rotation.order = 'YXZ';
  const paintIt = paint(color, { rough: 0.3 });
  if (kind === 'ski') {
    for (const s of [-1, 1]) {
      put(g, box(0.13, 0.05, 1.75, 0.02), paintIt, [s * 0.17, 0.04, 0.05]);
      put(g, box(0.13, 0.05, 0.28, 0.02), paintIt, [s * 0.17, 0.11, 0.99], [-0.55, 0, 0]);
      put(g, cyl(0.018, 0.018, 1.05, 5), paint('#4a4f5e', { metal: 0.8, rough: 0.3 }), [s * 0.4, 0.55, 0.2], [0.55, 0, 0]);
    }
  } else {
    // La planche est en long : le surfeur se tient de côté dessus.
    put(g, box(0.42, 0.06, 1.55, 0.03), paintIt, [0, 0.05, 0]);
    for (const s of [-1, 1]) put(g, cyl(0.21, 0.21, 0.06, 16), paintIt, [0, 0.05, s * 0.77]);
    put(g, box(0.1, 0.02, 1.5), paint('#fff7ef'), [0, 0.09, 0]);
  }
  return g;
};
