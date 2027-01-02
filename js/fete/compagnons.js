// Les petits compagnons des grands parcours : ils ouvrent le chemin, attendent et encouragent.
import { THREE } from '../core.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group } from '../park/kit.js';

const eyes = (head, r, z, y = 0.03, gap = 0.07) => { for (const s of [-1, 1]) { put(head, ball(r), paint('#ffffff', { rough: 0.3 }), [s * gap, y, z - 0.01]); put(head, ball(r * 0.62), paint('#20242e', { rough: 0.15 }), [s * gap, y, z + r * 0.55]); } };
// Une queue faite de boules de plus en plus hautes ; « tail.rotation » la fait battre.
const plume = (g, at, points, mats) => { const tail = group(g, ...at); points.forEach(([y, z, r], i) => put(tail, ball(r, 12, 9), mats[i % mats.length], [0, y, z])); return tail; };

const MODELS = {
  ecureuil(g) {
    const fur = paint('#b5602a', { rough: 0.95 }), pale = paint('#f6dfc0', { rough: 0.95 }), body = group(g, 0, 0.2, 0);
    put(body, ball(0.15, 14, 11), fur, [0, 0.04, 0], null, [0.95, 1.25, 1]);
    put(body, ball(0.11, 12, 9), pale, [0, 0.02, 0.07], null, [0.9, 1.3, 0.8]);
    const head = group(body, 0, 0.27, 0.07);
    put(head, ball(0.12, 14, 11), fur, [0, 0, 0]);
    put(head, ball(0.06), pale, [0, -0.03, 0.09]);
    put(head, ball(0.018), paint('#20242e'), [0, -0.01, 0.145]);
    for (const s of [-1, 1]) put(head, cone(0.035, 0.12, 7), fur, [s * 0.075, 0.13, 0]);
    eyes(head, 0.028, 0.095);
    const tail = plume(body, [0, -0.06, -0.13], [[0.05, -0.05, 0.08], [0.16, -0.12, 0.1], [0.29, -0.14, 0.115], [0.41, -0.1, 0.1], [0.48, -0.02, 0.075]], [fur, paint('#c9733a', { rough: 0.95 })]);
    return { body, head, tail };
  },
  singe(g) {
    const fur = paint('#7a4f30', { rough: 0.95 }), skin = paint('#e8bf94', { rough: 0.7 }), body = group(g, 0, 0.24, 0);
    put(body, ball(0.16, 14, 11), fur, [0, 0, 0], null, [0.95, 1.2, 0.9]);
    put(body, ball(0.11, 12, 9), skin, [0, -0.01, 0.07], null, [1, 1.2, 0.7]);
    const head = group(body, 0, 0.28, 0.03);
    put(head, ball(0.15, 15, 12), fur, [0, 0, 0]);
    put(head, ball(0.1, 12, 9), skin, [0, -0.03, 0.08], null, [1.1, 0.95, 0.75]);
    for (const s of [-1, 1]) { put(head, ball(0.055), skin, [s * 0.155, 0.01, 0], null, [0.5, 1, 1]); put(head, ball(0.05), skin, [s * 0.05, 0.05, 0.11]); }
    eyes(head, 0.026, 0.14, 0.04, 0.05);
    const tail = plume(body, [0, -0.08, -0.13], [[0, -0.05, 0.032], [0.03, -0.11, 0.032], [0.09, -0.16, 0.032], [0.16, -0.18, 0.032], [0.23, -0.15, 0.034], [0.26, -0.09, 0.036]], [fur]);
    return { body, head, tail, arms: [fur, 0.045] };
  },
  perroquet(g) {
    const red = paint('#e2372f', { rough: 0.7 }), blue = paint('#2f7fe0', { rough: 0.7 }), gold = paint('#ffc531', { rough: 0.7 }), body = group(g, 0, 0.26, 0);
    put(body, ball(0.14, 14, 11), red, [0, 0, 0], [0.35, 0, 0], [0.9, 1.35, 0.95]);
    const head = group(body, 0, 0.24, 0.07);
    put(head, ball(0.11, 14, 11), red, [0, 0, 0]);
    for (const s of [-1, 1]) put(head, ball(0.055), paint('#fff3e6'), [s * 0.065, 0, 0.055]);
    put(head, cone(0.05, 0.12, 9), paint('#2b2b38', { rough: 0.3 }), [0, -0.025, 0.13], [2.2, 0, 0]);
    eyes(head, 0.02, 0.1, 0.015, 0.07);
    const wings = [-1, 1].map((s) => { const w = group(body, s * 0.11, 0.07, 0); put(w, box(0.3, 0.03, 0.17, 0.01), red, [s * 0.13, 0, 0]); put(w, box(0.22, 0.032, 0.1, 0.01), gold, [s * 0.18, -0.002, -0.07]); put(w, box(0.18, 0.034, 0.08, 0.01), blue, [s * 0.24, -0.004, -0.13]); return [w, s]; });
    const tail = group(body, 0, -0.14, -0.08);
    for (let i = -1; i <= 1; i++) put(tail, box(0.045, 0.02, 0.34, 0.008), i ? blue : red, [i * 0.05, -0.05, -0.15], [-0.5, i * 0.12, 0]);
    return { body, head, tail, wings, fly: 0.75 };
  },
  panda(g) {
    const fur = paint('#c4522a', { rough: 0.95 }), dark = paint('#4a2a20', { rough: 0.95 }), pale = paint('#fff3e2', { rough: 0.95 }), body = group(g, 0, 0.23, 0);
    put(body, ball(0.17, 14, 11), fur, [0, 0, 0], null, [1, 1.05, 1.15]);
    put(body, ball(0.13, 12, 9), dark, [0, -0.05, 0.06], null, [1, 0.9, 0.9]);
    const head = group(body, 0, 0.23, 0.11);
    put(head, ball(0.15, 15, 12), fur, [0, 0, 0], null, [1.15, 0.95, 0.95]);
    for (const s of [-1, 1]) { put(head, ball(0.055), pale, [s * 0.09, -0.02, 0.09]); put(head, ball(0.06), pale, [s * 0.13, 0.12, -0.01], null, [1, 1, 0.5]); put(head, ball(0.035), dark, [s * 0.13, 0.12, 0.025]); }
    put(head, ball(0.06), pale, [0, -0.045, 0.115]);
    put(head, ball(0.022), dark, [0, -0.02, 0.17]);
    eyes(head, 0.025, 0.125, 0.03, 0.065);
    const tail = plume(body, [0, -0.02, -0.17], [[0, -0.05, 0.08], [0.05, -0.14, 0.09], [0.12, -0.22, 0.095], [0.21, -0.28, 0.09], [0.3, -0.31, 0.07]], [fur, pale]);
    return { body, head, tail };
  },
  hibou(g) {
    const brown = paint('#8a6a48', { rough: 0.95 }), pale = paint('#f0e0c4', { rough: 0.95 }), body = group(g, 0, 0.26, 0);
    put(body, ball(0.17, 15, 12), brown, [0, 0, 0], null, [1, 1.25, 0.95]);
    put(body, ball(0.13, 12, 9), pale, [0, -0.02, 0.07], null, [1, 1.3, 0.75]);
    const head = group(body, 0, 0.22, 0.03);
    put(head, ball(0.15, 15, 12), brown, [0, 0, 0], null, [1.1, 0.95, 1]);
    for (const s of [-1, 1]) { put(head, cyl(0.075, 0.075, 0.03, 18).rotateX(Math.PI / 2), pale, [s * 0.07, 0.01, 0.125]); put(head, cone(0.04, 0.12, 6), brown, [s * 0.11, 0.15, 0], [0, 0, -s * 0.35]); }
    eyes(head, 0.045, 0.14, 0.015, 0.07);
    put(head, cone(0.028, 0.07, 7), paint('#ffb52e'), [0, -0.035, 0.16], [2.5, 0, 0]);
    const wings = [-1, 1].map((s) => { const w = group(body, s * 0.14, 0.08, 0); put(w, box(0.34, 0.035, 0.2, 0.012), brown, [s * 0.15, 0, 0]); put(w, box(0.24, 0.037, 0.08, 0.01), pale, [s * 0.18, -0.002, -0.1]); return [w, s]; });
    return { body, head, wings, tail: group(body), fly: 0.8 };
  },
  robot(g) {
    const shell = paint('#e9eef7', { rough: 0.25, metal: 0.3 }), blue = paint('#3f7fd8', { rough: 0.3, metal: 0.3 }), body = group(g, 0, 0.27, 0);
    put(body, box(0.26, 0.24, 0.22, 0.05), shell, [0, 0, 0]);
    put(body, cyl(0.05, 0.05, 0.02, 14).rotateX(Math.PI / 2), glow('#ffd23f', 1.1, 2.6), [0, 0, 0.115]);
    const head = group(body, 0, 0.24, 0);
    put(head, box(0.3, 0.2, 0.22, 0.07), blue, [0, 0, 0]);
    put(head, box(0.24, 0.12, 0.02, 0.008), paint('#14203a', { rough: 0.15 }), [0, 0, 0.11]);
    for (const s of [-1, 1]) put(head, ball(0.025), glow('#7dffea', 1.4, 3), [s * 0.055, 0.005, 0.12]);
    put(head, cyl(0.01, 0.01, 0.12, 6), shell, [0, 0.16, 0]);
    put(head, ball(0.03), glow('#ff5a7a', 1.3, 3), [0, 0.23, 0]);
    const tail = group(body, 0, -0.17, 0);
    put(tail, ring(0.1, 0.03, 20), blue, [0, 0, 0]);
    put(tail, cone(0.07, 0.13, 12), glow('#8fe8ff', 1.2, 2.6), [0, -0.08, 0], [Math.PI, 0, 0]);
    return { body, head, tail, fly: 0.45 };
  },
};

// « kind » : le modèle. tick(temps, allure 0 à 1, joie) l'anime ; il regarde vers +z.
export function critter(kind, size = 1.25) {
  const group0 = new THREE.Group(), g = group(group0), m = MODELS[kind](g), feet = [];
  g.scale.setScalar(size);
  if (!m.fly) {
    const tint = { ecureuil: '#8a4520', singe: '#e8bf94', panda: '#4a2a20' }[kind];
    for (const s of [-1, 1]) for (const z of [-0.05, 0.1]) feet.push(put(g, ball(0.055), paint(tint, { rough: 0.9 }), [s * 0.08, 0.05, z], null, [0.9, 0.8, 1.25]));
  }
  const arms = (m.arms ? [-1, 1] : []).map((s) => { const a = group(m.body, s * 0.14, 0.1, 0.02); put(a, cyl(m.arms[1], m.arms[1] * 0.8, 0.26, 9), m.arms[0], [s * 0.04, -0.12, 0], [0, 0, s * 0.3]); put(a, ball(0.05), paint('#e8bf94', { rough: 0.7 }), [s * 0.08, -0.25, 0]); return [a, s]; });
  return {
    group: group0, fly: m.fly ?? 0,
    tick(time, move = 0, joy = false) {
      const beat = time * (joy ? 13 : 9), hop = Math.abs(Math.sin(beat)) * (joy ? 0.2 : move * 0.09);
      g.position.y = (m.fly ? m.fly + Math.sin(time * 2.4) * 0.07 : 0) + hop;
      m.body.rotation.x = move * 0.28;
      m.head.rotation.set(-move * 0.2 + Math.sin(time * 1.7) * 0.07, Math.sin(time * 0.9) * 0.28 * (1 - move), 0);
      m.tail.rotation.x = Math.sin(time * (3 + move * 6)) * 0.14;
      for (const [w, s] of m.wings ?? []) w.rotation.z = s * (Math.sin(time * 15) * 0.75 + 0.1);
      for (const [a, s] of arms) { a.rotation.x = joy ? Math.PI : Math.sin(beat + s) * move * 1.1; a.rotation.z = joy ? Math.sin(beat) * 0.3 : 0; }
      feet.forEach((f, i) => { f.position.y = 0.05 + Math.max(0, Math.sin(beat + (i % 3 ? 0 : Math.PI))) * move * 0.07; });
    },
  };
}
