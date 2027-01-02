// 21. La plongée au tuba : un récif vivant, des poissons à reconnaître, une épave et son trésor.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, board } from '../park/kit.js';
import { boulder } from '../rides/props.js';
import { B, SEA, JETEE, attraction, survol, partie, repose, mount, cue, clamp, lerp, wipe } from './lieu.js';
import { abysse } from './mer.js';

const R = { x: -190, z: 250 }; // le récif, au large et loin des regards
const DEEP = -13, TOP = SEA - 0.35;
export const POISSONS = [['Le poisson-clown', 'clown', '#ff7a1f', '#ffffff'], ['Le chirurgien bleu', 'chirurgien', '#2f6fe8', '#ffd23f'], ['Le poisson-ange', 'ange', '#ffd23f', '#33294a'], ['Le poisson-globe', 'globe', '#e8c46a', '#fff7ef'], ['Le poisson-perroquet', 'perroquet', '#1fbf9f', '#ff6fae'], ['L’hippocampe', 'hippocampe', '#ff9a4a', '#ffe08a'], ['La raie', 'raie', '#6a7a9a', '#dfe9f5'], ['La tortue', 'tortue', '#3f9a4a', '#c9a84a'], ['La méduse', 'meduse', '#ff9ad8', '#ffe0f4'], ['Le poisson-lune', 'lune', '#b9c6d8', '#8fa0b8']];
const MASQUES = [['Masque corail', '#ff5d6c'], ['Masque soleil', '#ffc531'], ['Masque océan', '#2f7fe0'], ['Masque menthe', '#2fcf9a'], ['Masque violet', '#8b4fe0'], ['Masque noir', '#2b2440']];
const EAUX = [['Lagon clair', '#22b4c8'], ['Bleu profond', '#1766b8'], ['Vert émeraude', '#169a72'], ['Rose du soir', '#b8588f'], ['Nuit étoilée', '#22307a']];
const FOULE = [['Quelques poissons', 14], ['Un petit banc', 24], ['Un beau banc', 36], ['Une foule', 54], ['Tout l’océan', 80]];
const AIR = [['Très long', 60], ['Long', 42], ['Normal', 30], ['Court', 21], ['Très court', 14]];
const COURANTS = [['Aucun', 0], ['Léger', 0.5], ['Moyen', 1], ['Fort', 1.7], ['Très fort', 2.5]];
const EPAVES = [['Galion', 'galion'], ['Petit cargo', 'cargo'], ['Sous-marin', 'sousmarin'], ['Avion', 'avion'], ['Soucoupe', 'soucoupe']];

export function poisson(kind, a, b, parent = new THREE.Group()) {
  const g = group(parent), A = paint(a, { rough: 0.35 }), Z = paint(b, { rough: 0.35 }), noir = paint('#201830', { rough: 0.2 }), blanc = paint('#ffffff', { rough: 0.3 }), tail = group(g, 0, 0, -0.4);
  const yeux = (x, y, z, r = 0.05) => { for (const s of [-1, 1]) { put(g, ball(r, 10, 8), blanc, [s * x, y, z]); put(g, ball(r * 0.55, 8, 6), noir, [s * (x + r * 0.5), y, z + r * 0.45]); } };
  const queue = (pair, w = 1) => { for (const s of [-1, 1]) put(tail, cone(0.14 * w, 0.34 * w, 5), pair, [0, s * 0.1 * w, -0.1], [-Math.PI / 2 + s * 0.5, 0, 0], [0.25, 1, 1]); };
  if (kind === 'clown' || kind === 'chirurgien' || kind === 'perroquet' || kind === 'ange') {
    const tall = { clown: 0.78, chirurgien: 1.05, perroquet: 0.85, ange: 1.45 }[kind];
    put(g, ball(0.32, 20, 14), A, [0, 0, 0], null, [0.5, tall, 1.25]); queue(kind === 'perroquet' || kind === 'chirurgien' ? Z : A, 1.1);
    if (kind === 'clown') for (const z of [0.2, -0.06, -0.3]) put(g, ball(0.325, 18, 12), blanc, [0, 0, z], null, [0.52 - Math.abs(z) * 0.35, 0.8 - Math.abs(z) * 0.6, 0.14]);
    if (kind === 'ange') { for (const z of [0.16, -0.12]) put(g, ball(0.325, 18, 12), Z, [0, 0, z], null, [0.5, 1.4, 0.1]); for (const s of [-1, 1]) put(g, cone(0.1, 0.66, 5), A, [0, s * 0.42, -0.2], [s > 0 ? -0.9 : Math.PI + 0.9, 0, 0], [0.3, 1, 1]); }
    if (kind === 'perroquet') for (let i = 0; i < 5; i++) put(g, ball(0.06, 9, 7), Z, [0.13, 0.12 - i * 0.05, 0.1 - i * 0.1], null, [0.5, 1, 1.4]);
    put(g, cone(0.12, 0.34, 5), kind === 'chirurgien' ? Z : A, [0, 0.3 * tall, -0.05], [-0.7, 0, 0], [0.25, 1, 1]); for (const s of [-1, 1]) put(g, cone(0.09, 0.26, 5), Z, [s * 0.2, -0.05, 0.06], [-1.2, 0, s * 1.1], [1, 1, 0.3]); yeux(0.12, 0.08, 0.27);
  } else if (kind === 'globe') { put(g, ball(0.34, 20, 15), A); put(g, ball(0.33, 18, 12), Z, [0, -0.05, 0.03], null, [0.96, 0.92, 0.96]); for (let i = 0; i < 34; i++) { const y = 1 - (i / 33) * 2, r = Math.sqrt(1 - y * y), t = i * 2.4; put(g, cone(0.025, 0.14, 5), A, [Math.cos(t) * r * 0.38, y * 0.38, Math.sin(t) * r * 0.38], [Math.PI / 2 * (1 - y) * Math.sin(t), 0, -Math.PI / 2 * (1 - y) * Math.cos(t)]); } queue(A, 0.7); yeux(0.15, 0.13, 0.27, 0.07); }
  else if (kind === 'hippocampe') { put(g, ball(0.17, 14, 10), A, [0, 0.05, 0], null, [0.8, 1.5, 0.9]); put(g, ball(0.13, 14, 10), A, [0, 0.38, 0.06]); put(g, cyl(0.035, 0.05, 0.24, 8), A, [0, 0.35, 0.24], [Math.PI / 2, 0, 0]); for (let i = 0; i < 9; i++) put(g, ball(0.09 - i * 0.007, 9, 7), A, [0, -0.2 - Math.sin(i * 0.34) * 0.26, -0.02 + (1 - Math.cos(i * 0.5)) * 0.12]); for (let i = 0; i < 5; i++) put(g, cone(0.03, 0.1, 5), Z, [0, 0.55 - i * 0.14, -0.1 - Math.sin(i * 0.8) * 0.05], [-1, 0, 0]); yeux(0.08, 0.42, 0.14, 0.04); }
  else if (kind === 'raie') { put(g, ball(0.4, 20, 10), A, [0, 0, 0], null, [1, 0.24, 1]); g.userData.wings = [-1, 1].map((s) => { const w = group(g, s * 0.2, 0, 0); put(w, cone(0.5, 0.95, 4), A, [s * 0.42, 0, -0.04], [0, 0, -s * Math.PI / 2], [0.9, 1, 0.1]); return w; }); put(g, cyl(0.03, 0.01, 1, 6), A, [0, 0, -0.8], [Math.PI / 2, 0, 0]); put(g, ball(0.36, 16, 8), Z, [0, -0.03, 0.02], null, [1, 0.2, 1]); yeux(0.17, 0.1, 0.3, 0.05); }
  else if (kind === 'tortue') { put(g, new THREE.SphereGeometry(0.42, 20, 10, 0, 6.3, 0, 1.57), A, [0, 0, 0], null, [1, 0.62, 1.15]); put(g, cyl(0.42, 0.38, 0.08, 20), Z, [0, -0.02, 0], null, [1, 1, 1.15]); for (let i = 0; i < 7; i++) put(g, ball(0.1, 8, 6), Z, [i ? Math.sin(i * 1.047) * 0.24 : 0, i ? 0.19 : 0.25, i ? Math.cos(i * 1.047) * 0.27 : 0], null, [1, 0.3, 1]); put(g, ball(0.15, 14, 10), Z, [0, 0.04, 0.58], null, [0.85, 0.85, 1.1]); yeux(0.09, 0.09, 0.66, 0.045); g.userData.wings = [-1, 1].map((s) => { const w = group(g, s * 0.32, -0.02, 0.28); put(w, ball(0.26, 12, 8), Z, [s * 0.24, 0, 0], [0, -s * 0.5, 0], [1.25, 0.18, 0.55]); return w; }); for (const s of [-1, 1]) put(g, ball(0.14, 10, 7), Z, [s * 0.3, -0.02, -0.42], null, [0.8, 0.25, 1.2]); }
  else if (kind === 'meduse') { const dome = paint(a, { rough: 0.15, glow: [0.35, 1.6] }); put(g, new THREE.SphereGeometry(0.36, 22, 12, 0, 6.3, 0, 1.7), dome, [0, 0.1, 0], null, [1, 0.85, 1]); put(g, ring(0.34, 0.05, 24), Z, [0, 0.07, 0]); for (let i = 0; i < 9; i++) for (let k = 0; k < 5; k++) put(g, ball(0.035 - k * 0.004, 7, 5), k % 2 ? dome : Z, [Math.sin(i * 0.698) * 0.24, -0.06 - k * 0.15, Math.cos(i * 0.698) * 0.24 + Math.sin(k * 1.2 + i) * 0.05], null, [1, 1.9, 1]); yeux(0.13, 0.18, 0.28, 0.05); }
  else { put(g, ball(0.5, 22, 16), A, [0, 0, 0], null, [0.3, 1.05, 1]); for (const s of [-1, 1]) put(g, cone(0.16, 0.75, 5), Z, [0, s * 0.72, -0.28], [s > 0 ? -0.25 : Math.PI + 0.25, 0, 0], [0.3, 1, 1]); put(g, ball(0.46, 18, 12), Z, [0, 0, -0.16], null, [0.24, 0.9, 0.9]); yeux(0.13, 0.12, 0.32, 0.06); tail.visible = false; }
  g.userData.tail = tail;
  return g;
}

export function tuba(ctx) {
  const set = {}, site = group(ctx.live, R.x, 0, R.z); site.visible = false;
  const gold = paint('#ffc531', { rough: 0.25, metal: 0.7 }), wood = paint('#6f4a2c', { rough: 1 });
  // Le récif : du sable, des rochers, des coraux, des algues et l'épave.
  const fond = (x, z) => DEEP + Math.sin(x * 0.13) * 0.9 + Math.cos(z * 0.17) * 0.7 + Math.max(0, Math.hypot(x, z) - 25) * 0.5;
  const sandy = new THREE.PlaneGeometry(90, 90, 50, 50).rotateX(-Math.PI / 2), p = sandy.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, fond(p.getX(i), p.getZ(i))); sandy.computeVertexNormals(); put(site, sandy, paint('#e8cf94', { rough: 1 })).receiveShadow = true;
  const coraux = ['#ff6f7d', '#ff9a4a', '#ffd25a', '#b86fe8', '#4fd8c8', '#ff8ad0'], algues = [], r = ctx.rand, libre = (x, z) => Math.hypot(x, z - 15) > 9.5;
  for (let i = 0; i < 62; i++) {
    const a = i * 2.4, d = 4 + Math.sqrt(i) * 3.3, x = Math.cos(a) * d, z = Math.sin(a) * d, y = fond(x, z), c = paint(coraux[i % 6], { rough: 0.7, glow: [0.08, 0.6] }); if (!libre(x, z)) continue;
    const g = group(site, x, y, z, a); g.scale.setScalar(0.8 + r() * 0.9);
    if (i % 4 === 0) put(g, boulder(i, 2), paint('#8a93a8', { rough: 1 }), [0, 0.5, 0], null, [1.8, 1.3, 1.6]);
    if (i % 4 === 1) for (let k = 0; k < 8; k++) { const t = k * 0.785, h = 0.9 + (k % 3) * 0.45; put(g, cyl(0.06, 0.12, h, 7), c, [Math.sin(t) * 0.32, h * 0.42, Math.cos(t) * 0.32], [Math.cos(t) * 0.4, 0, -Math.sin(t) * 0.4]); put(g, ball(0.11, 9, 7), c, [Math.sin(t) * (0.32 + h * 0.36), h * 0.86, Math.cos(t) * (0.32 + h * 0.36)]); }
    if (i % 4 === 2) { put(g, new THREE.SphereGeometry(0.75, 18, 10, 0, 6.3, 0, 1.6), c, [0, 0, 0]); for (let k = 0; k < 4; k++) put(g, new THREE.TorusGeometry(0.62 - k * 0.13, 0.05, 6, 22).rotateX(1.57), paint('#ffffff', { rough: 0.8 }), [0, 0.35 + k * 0.11, 0]); }
    if (i % 4 === 3) { const w = group(g); for (let k = 0; k < 6; k++) put(w, ball(0.16, 8, 6), paint(k % 2 ? '#3fa85a' : '#6fc85a', { rough: 0.8 }), [Math.sin(k) * 0.14, 0.3 + k * 0.42, 0], null, [0.55, 1.6, 0.3]); algues.push(w); }
  }
  const epave = group(site, 0, fond(0, 15), 15, 0.5), dalle = group(site);
  const batir = () => {
    for (const o of [...epave.children]) wipe(o); const g = group(epave), k = set.opt?.('epave') ?? 'galion', gris = paint('#7a8596', { rough: 0.8, metal: 0.3 }), rouille = paint('#a8643a', { rough: 1 });
    if (k === 'galion') { put(g, new THREE.SphereGeometry(1, 26, 14, 0, 6.3, 1.57, 1.57), wood, [0, 2.1, 0], [0, 0, 0.16], [2.5, 2.2, 6.6]); for (let i = 0; i < 9; i++) put(g, new THREE.TorusGeometry(2.3 - Math.abs(i - 4) * 0.2, 0.12, 7, 20, Math.PI), paint('#8a5f38', { rough: 1 }), [0, 2.1, -4.8 + i * 1.2], [0, 0, Math.PI + 0.16]); put(g, box(4.2, 2, 2.6), wood, [0.2, 3, -5], [0, 0, 0.16]); for (const z of [-1, 3]) { put(g, cyl(0.16, 0.22, 6.4, 10), wood, [0.6, 4.8, z], [0.1, 0, 0.3]); put(g, box(3.6, 0.14, 0.14), wood, [-0.2, 6.6, z], [0, 0, 0.3]); } for (let i = 0; i < 4; i++) put(g, cyl(0.2, 0.24, 1, 10), rouille, [2.3, 2, -3 + i * 1.7], [0, 0, -1.4]); }
    if (k === 'cargo') { put(g, box(4, 2.6, 10, 0.5), rouille, [0, 1.2, 0], [0, 0, 0.2]); put(g, box(3, 2.4, 2.6), gris, [0, 3.6, -3], [0, 0, 0.2]); put(g, cyl(0.6, 0.7, 2.2, 14), paint('#e2475f'), [-0.6, 5.6, -3], [0, 0, 0.2]); for (let i = 0; i < 6; i++) put(g, box(1.3, 1.1, 1.3), paint(coraux[i]), [(i % 2) * 1.6 - 0.9, 3.1, 0.2 + Math.floor(i / 2) * 1.6], [0, i * 0.2, 0.2]); }
    if (k === 'sousmarin') { put(g, ball(1, 26, 18), paint('#ffc531', { rough: 0.5 }), [0, 1.9, 0], [0, 0, 0.15], [1.9, 1.9, 6]); put(g, box(1.3, 1.6, 2.2, 0.3), paint('#e2475f'), [-0.3, 4.2, 0], [0, 0, 0.15]); put(g, cyl(0.12, 0.12, 1.8, 9), gris, [-0.6, 5.6, 0.3]); for (let i = 0; i < 5; i++) { put(g, ring(0.42, 0.1, 20), gris, [1.75, 2.3, -3 + i * 1.5], [0, 0, 1.57]); put(g, ball(0.38, 12, 8), glow('#bff4ff', 0.6, 2), [1.62, 2.3, -3 + i * 1.5]); } }
    if (k === 'avion') { put(g, cyl(1.25, 0.7, 9, 20), paint('#e9eef5', { rough: 0.5 }), [0, 1.7, 0], [Math.PI / 2, 0, 0.1]); put(g, ball(1.25, 18, 12), paint('#e2475f'), [0, 1.7, 4.5]); put(g, box(12, 0.24, 2.2, 0.08), paint('#3f7fd8'), [0, 1.5, 1.3], [0, 0, 0.16]); put(g, box(0.2, 2.2, 1.4, 0.06), paint('#3f7fd8'), [0, 3.1, -4]); put(g, box(4.4, 0.18, 1.2, 0.06), paint('#3f7fd8'), [0, 2, -4.1]); for (let i = 0; i < 3; i++) put(g, box(0.2, 1.7, 0.1), gris, [Math.sin(i * 2.1) * 0.8, 1.7 + Math.cos(i * 2.1) * 0.8, 5.7], [0, 0, -i * 2.1]); }
    if (k === 'soucoupe') { put(g, ball(1, 32, 16), paint('#c6cfdd', { rough: 0.2, metal: 0.7 }), [0, 1.9, 0], [0.12, 0, 0.18], [4.6, 1, 4.6]); put(g, new THREE.SphereGeometry(1.9, 24, 12, 0, 6.3, 0, 1.57), glow('#8affd8', 0.5, 2), [-0.3, 2.5, 0], [0.12, 0, 0.18]); for (let i = 0; i < 12; i++) put(g, ball(0.24, 10, 7), glow(coraux[i % 6], 0.9, 2.5), [Math.sin(i * 0.5236) * 4, 1.9 - Math.sin(i * 0.5236) * 0.72, Math.cos(i * 0.5236) * 4]); }
    applyStyle(g);
  };
  // Les habitants : chacun suit sa boucle, et se retourne parfois.
  const vie = [];
  const peupler = () => { const n = set.opt?.('foule') ?? 36; while (vie.length > n) wipe(vie.pop().g); while (vie.length < n) { const i = vie.length, k = POISSONS[i % 10], g = poisson(k[1], k[2], k[3], site), s = k[1] === 'lune' || k[1] === 'raie' || k[1] === 'tortue' ? 1.7 : 1.15; g.scale.setScalar(s); applyStyle(g); vie.push({ g, k: i % 10, a: i * 2.4, r: 5 + ((i * 7) % 17), h: -2.6 - ((i * 5) % 9), v: (0.1 + ((i * 3) % 5) * 0.022) * (i % 2 ? 1 : -1), cx: ((i * 11) % 13) - 6, cz: ((i * 5) % 13) - 6 }); } };
  const voile = abysse(ctx.live); voile.visible = false;
  let runs = 0, show = false;
  const bubbles = new THREE.Vector3(), up = new THREE.Vector3(0, 2.2, 0);
  const teinter = () => voile.children.forEach((m) => m.material.uniforms.tone.value.set(set.opt('eau')));
  ctx.updaters.push((dt, time) => {
    const on = runs > 0 || show; site.visible = on; if (!on) { voile.visible = false; return; }
    for (const f of vie) { f.a += f.v * dt; const x = f.cx + Math.sin(f.a) * f.r, z = f.cz + Math.cos(f.a) * f.r, y = Math.max(fond(x, z) + 1, f.h + Math.sin(time * 0.6 + f.r) * 0.5); f.g.position.set(x, y, z); f.g.rotation.set(0, f.a + (f.v > 0 ? Math.PI / 2 : -Math.PI / 2), Math.sin(time * 2 + f.r) * 0.08); const t = f.g.userData; t.tail.rotation.y = Math.sin(time * 8 + f.r) * 0.5; t.wings?.forEach((w, i) => (w.rotation.z = Math.sin(time * 2.4 + f.r) * 0.4 * (i ? 1 : -1))); }
    algues.forEach((w, i) => w.rotation.set(Math.sin(time * 0.9 + i) * 0.14, 0, Math.cos(time * 0.7 + i) * 0.14));
    if (Math.random() < dt * 5) { const a = Math.random() * 6.3, d = Math.random() * 15; ctx.sparks.emit(bubbles.set(B.x + R.x + Math.sin(a) * d, DEEP + 1, B.z + R.z + Math.cos(a) * d), up, '#bff4ff', 4, 0.7); }
  });

  const DEFS = { noms: ['Le carnet des poissons', 'Retrouvez le poisson de la carte, approchez-vous et photographiez-le'], tresor: ['Le trésor de l’épave', 'Trouvez les trois clés autour du récif, puis ouvrez le coffre de l’épave'], perles: ['Les perles du courant', 'Suivez le chemin de perles sans manquer d’air'] };
  const defi = (mode) => ({
    id: `tuba-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: mode === 'noms' ? 'Photo' : 'Plonger', freeze: true, rule: DEFS[mode][1],
    buttons: [{ key: 'a', label: mode === 'noms' ? 'Photo' : 'Plonger' }, { key: 'x', label: 'Remonter' }, { key: 'y', label: 'Accélérer' }],
    arrows: { left: 'Tourner à gauche', right: 'Tourner à droite', up: 'Monter', down: 'Descendre' },
    result: (run) => (mode === 'noms' ? `Poissons photographiés : ${run.score}` : mode === 'tresor' ? `Trésors rapportés : ${run.score}` : `Perles : ${run.score}`),
    start(run) {
      ctx.rideau?.(); runs++;
      const s = partie(ctx, run, { fov: 62, stiff: 5 }), g = new THREE.Group(), tone = paint(set.opt('masque'), { rough: 0.3 });
      s.ride = mount(ctx, run, g, { pose: 'vol', seat: [0, 0, 0] });
      const n = s.ride.rider.body.neck, m = group(n); put(m, box(0.25, 0.11, 0.07, 0.03), tone, [0, 0.235, 0.14]); put(m, box(0.21, 0.08, 0.03, 0.02), paint('#9fe8ff', { rough: 0.05 }), [0, 0.235, 0.165]); put(m, cyl(0.018, 0.018, 0.34, 8), tone, [0.15, 0.3, 0.02]); put(m, ball(0.03, 8, 6), paint('#ffd23f'), [0.15, 0.48, 0.02]);
      s.palmes = s.ride.rider.body.legs.map((leg) => { const f = group(leg.lower); put(f, box(0.2, 0.04, 0.5, 0.02), tone, [0, -0.45, 0.24]); return f; }); applyStyle(m); s.palmes.forEach((f) => applyStyle(f));
      Object.assign(s, { p: new THREE.Vector3(0, TOP, -14), yaw: 0, pitch: 0, v: 0, air: set.opt('air'), full: set.opt('air'), things: [], boost: 0, keys: 0, m }); s.look(R.x, 2, R.z - 24, R.x, -3, R.z); run.lives = 3;
      if (mode === 'noms') carte(run);
      if (mode === 'tresor') { for (let i = 0; i < 3; i++) { const a = run.rand(0, 6.28), d = run.rand(9, 20), x = Math.cos(a) * d, z = Math.sin(a) * d - 3, k = group(s.g, R.x + x, fond(x, z) + 1.3, R.z + z); put(k, new THREE.TorusGeometry(0.3, 0.09, 9, 24), gold, [0, 0.5, 0]); put(k, cyl(0.07, 0.07, 0.9, 9), gold, [0, -0.2, 0]); for (const y of [-0.5, -0.3]) put(k, box(0.26, 0.1, 0.08), gold, [0.16, y, 0]); put(k, cyl(0.5, 0.5, 9, 14, 1, true), glow('#ffe08a', 0.35, 1), [0, 4, 0], null, [0.12, 1, 0.12]); s.things.push({ g: k, x, y: fond(x, z) + 1.3, z }); } s.coffre = group(s.g, R.x + 4.2, fond(4, 11) + 0.1, R.z + 9.4, -2.4); put(s.coffre, box(1.7, 0.9, 1.1, 0.06), wood, [0, 0.45, 0]); s.lid = group(s.coffre, 0, 0.9, -0.55); put(s.lid, cyl(0.55, 0.55, 1.7, 18, 1, false), wood, [0, 0, 0.55], [0, 0, 1.57], [0.75, 1, 1]); for (const x of [-0.6, 0.6]) { put(s.coffre, box(0.14, 0.94, 1.14), gold, [x, 0.45, 0]); put(s.lid, cyl(0.58, 0.58, 0.14, 18), gold, [x, 0, 0.55], [0, 0, 1.57], [0.75, 1, 1]); } for (let i = 0; i < 26; i++) put(s.coffre, ball(0.11, 8, 6), i % 4 ? gold : paint(coraux[i % 6], { rough: 0.1 }), [Math.sin(i * 2.4) * 0.6, 0.86 + (i % 3) * 0.04, Math.cos(i * 2.4) * 0.38]); }
      if (mode === 'perles') { let x = 0, z = -8, a = 0; const n = 30; for (let i = 0; i < n; i++) { a += run.rand(-0.45, 0.45) + (Math.hypot(x, z) > 15 ? 0.5 : 0); x += Math.sin(a) * 2.5; z += Math.cos(a) * 2.5; const y = clamp(-5 + Math.sin(i * 0.5) * 3.6, fond(x, z) + 1.2, -1.4), k = group(s.g, R.x + x, y, R.z + z); put(k, ball(0.27, 14, 10), glow(i % 5 === 4 ? '#ffd23f' : '#ffe6f6', 0.5, 1.6)); s.things.push({ g: k, x, y, z, i }); } s.left = 75; }
      s.dress();
    },
    dir(run, way) { const s = run.s; if (way === 'left') s.yaw += 0.35; if (way === 'right') s.yaw -= 0.35; if (way === 'up') s.lift = 0.5; if (way === 'down') s.lift = -0.5; },
    action(run) { const s = run.s; if (mode !== 'noms') { s.lift = -0.9; return; } photo(run); },
    button(run, key) { if (key === 'x') run.s.lift = 0.9; if (key === 'y') { run.s.boost = 0.9; sound.splash?.(); } },
    update(run, dt) { nager(run, dt, mode); },
    stop(run) { const s = run.s; if (!s) return; runs--; voile.visible = show; s.palmes.forEach(wipe); wipe(s.m); wipe(s.photo); ctx.rideau?.(); s.fin(JETEE.x, 30, Math.PI); },
  });
  function carte(run) {
    const s = run.s, l = POISSONS.map((_, i) => i).filter((i) => i !== s.goal && vie.some((f) => f.k === i)); s.goal = run.pick(l);
    s.tag?.remove(); s.tag = document.createElement('div'); s.tag.className = 'carnet-poisson'; const k = POISSONS[s.goal]; s.tag.innerHTML = `<b></b><i style="--a:${k[2]};--b:${k[3]}"></i>`; s.tag.querySelector('b').textContent = k[0]; run.stage.append(s.tag); cue(run, 'Cherchez ce poisson dans le récif.');
  }
  function photo(run) {
    const s = run.s; if (s.cool > 0) return; s.cool = 0.7; sound.click(1); run.flash?.();
    const near = vie.map((f) => ({ f, d: f.g.position.distanceTo(s.p) })).filter((o) => o.d < 5.2).sort((a, b) => a.d - b.d), hit = near.find((o) => o.f.k === s.goal);
    if (hit) { run.score++; s.air = Math.min(s.full, s.air + 8); sound.star(); ctx.sparks.emit(new THREE.Vector3(B.x + R.x, 0, B.z + R.z).add(hit.f.g.position), new THREE.Vector3(), '#ffffff', 0.5, 4); if (run.score >= 8) return void run.end(true, 'Votre carnet est complet !'); carte(run); cue(run, 'Belle photo ! Au suivant.'); }
    else if (near.length) { run.lives--; sound.boing(); cue(run, `Celui-ci, c’est : ${POISSONS[near[0].f.k][0].toLowerCase()}.`); if (run.lives <= 0) run.end(run.score >= 4, run.score >= 4 ? 'Un beau reportage !' : 'Plus de pellicule…'); } else cue(run, 'Trop loin : approchez-vous.');
  }
  function nager(run, dt, mode) {
    const s = run.s, st = s.ride.steer(), c = set.opt('courant'); s.t += dt; s.cool = (s.cool ?? 0) - dt; s.boost = Math.max(0, s.boost - dt);
    s.yaw -= st.x * dt * 1.9; const down = run.p.holds('a') && mode !== 'noms' ? -1 : 0, rise = run.p.holds('x') ? 1 : 0; s.lift = (s.lift ?? 0) * Math.exp(-dt * 2.2);
    const want = clamp(st.y * 0.85 + s.lift + down + rise, -1, 1); s.pitch = lerp(s.pitch, want, Math.min(1, dt * 4)); s.v = lerp(s.v, 3.5 + (s.boost > 0 ? 4.5 : 0), Math.min(1, dt * 3));
    const hx = Math.sin(s.yaw), hz = Math.cos(s.yaw), flat = Math.cos(s.pitch * 1.1); s.p.x += (hx * s.v * flat + Math.sin(s.t * 0.4) * c) * dt; s.p.z += (hz * s.v * flat + Math.cos(s.t * 0.3) * c) * dt; s.p.y += Math.sin(s.pitch * 1.1) * s.v * dt;
    const far = Math.hypot(s.p.x, s.p.z); if (far > 27) { s.p.x *= 27 / far; s.p.z *= 27 / far; } { const wx = s.p.x, wz = s.p.z - 15, d = Math.hypot(wx, wz); if (d < 4.6 && s.p.y < DEEP + 6.5) { const k = 4.6 / Math.max(0.1, d); s.p.x = wx * k; s.p.z = 15 + wz * k; } } s.p.y = clamp(s.p.y, fond(s.p.x, s.p.z) + 0.9, TOP);
    const dry = s.p.y > TOP - 0.12; s.air = dry ? Math.min(s.full, s.air + dt * s.full * 0.7) : s.air - dt;
    if (s.air <= 0) { s.air = s.full * 0.6; s.p.y = TOP; run.lives--; run.flash(); sound.boing(); cue(run, 'Plus d’air ! Vous remontez en vitesse.'); if (run.lives <= 0) return void run.end(false, 'Il faut respirer, parfois !'); }
    else if (s.air < s.full * 0.3 && !dry) cue(run, 'Remontez respirer !'); else if (dry && s.t > 3 && mode !== 'noms') cue(run, mode === 'tresor' ? (s.keys < 3 ? 'Les clés brillent au fond du récif.' : 'Le coffre est à côté de l’épave !') : 'Plongez et suivez les perles.');
    s.ride.place(B.x + R.x + s.p.x, s.p.y - 0.75, B.z + R.z + s.p.z, s.yaw, run.time); const th = s.ride.thing; th.rotation.set(1.05 - s.pitch * 0.95, s.yaw, 0, 'YXZ');
    s.palmes.forEach((f, i) => (f.rotation.x = Math.sin(run.time * (s.boost > 0 ? 16 : 8) + i * Math.PI) * 0.5));
    if (!dry && Math.random() < dt * 9) ctx.sparks.emit(bubbles.set(B.x + R.x + s.p.x + hx * 0.7, s.p.y + 0.3, B.z + R.z + s.p.z + hz * 0.7), up, '#dff9ff', 1.6, 0.55);
    const cy = Math.min(TOP - 0.25, s.p.y + 1.5 - s.pitch * 2.2), wet = true; s.look(R.x + s.p.x - hx * 6.2, Math.max(fond(s.p.x - hx * 6.2, s.p.z - hz * 6.2) + 0.5, cy), R.z + s.p.z - hz * 6.2, R.x + s.p.x + hx * 4, s.p.y + s.pitch * 3, R.z + s.p.z + hz * 4);
    voile.visible = wet; const cam = run.p.camera?.position ?? s.view.pos; voile.position.set(R.x + s.p.x - hx * 6, cy, R.z + s.p.z - hz * 6); void cam;
    for (const k of [...s.things]) { k.g.rotation.y += dt * 2; if (Math.hypot(k.x - s.p.x, k.y - s.p.y, k.z - s.p.z) > 1.7) continue; s.things.splice(s.things.indexOf(k), 1); wipe(k.g); if (mode === 'tresor') { s.keys++; sound.star(); cue(run, s.keys < 3 ? `Clé ${s.keys} sur 3 !` : 'Le coffre est à côté de l’épave !'); } else { run.score += k.i % 5 === 4 ? 3 : 1; sound.note(3 + (k.i % 12), 0.12); s.air = Math.min(s.full, s.air + 1.5); if (!s.things.length) return void run.end(true, 'Le collier est entier !'); } }
    if (mode === 'tresor' && s.keys >= 3 && Math.hypot(s.p.x - 4.2, s.p.z - 9.4) < 3 && s.p.y < DEEP + 4) { s.open = Math.min(1, (s.open ?? 0) + dt * 1.2); s.lid.rotation.x = -s.open * 1.7; if (s.open >= 1) { run.score = 1; ctx.confetti.burst(new THREE.Vector3(B.x + R.x + 4, DEEP + 2, B.z + R.z + 9), 80, 6, 0.5, '#ffd23f'); return void run.end(true, `Le trésor est à vous, en ${Math.round(run.time)} s !`); } }
    if (mode === 'perles') { s.left -= dt; if (s.left <= 0) return void run.end(run.score >= 20, run.score >= 20 ? 'Une belle pêche aux perles !' : 'Le courant a gagné.'); }
    const air = `Air : ${Math.ceil((s.air / s.full) * 100)} %`; run.status(mode === 'noms' ? `Photos : ${run.score} sur 8` : mode === 'tresor' ? `Clés : ${s.keys} sur 3` : `Perles : ${run.score}`, mode === 'perles' ? `${air} · ${Math.ceil(s.left)} s` : air);
  }
  const vue = survol(ctx, { around: (key) => (key === 'epave' ? { x: B.x + R.x, y: -9, z: B.z + R.z + 15, far: 13, high: 4, from: 2.6, span: 0.5 } : { x: B.x + R.x, y: -7, z: B.z + R.z, far: 15, high: 3.5, from: 3.1 }), close: () => { show = false; voile.visible = false; } });
  Object.assign(set, attraction(ctx, {
    id: 'tuba', name: 'La plongée au tuba', at: [JETEE.x, 30, 2], label: 'Mettre le tuba', verb: 'Plonger',
    settings: [['masque', 'Masque et palmes', MASQUES], ['eau', 'Eau', EAUX], ['foule', 'Poissons', FOULE, 2], ['epave', 'Épave', EPAVES], ['courant', 'Courant', COURANTS, 1], ['air', 'Réserve d’air', AIR, 2]],
    defis: ['noms', 'tresor', 'perles'].map(defi), onSet: (k) => { if (k === 'epave') batir(); if (k === 'foule') peupler(); if (k === 'eau') teinter(); if (k === 'masque') vitrine(); },
    gestes: () => ({ up: { label: 'Éclabousser', run: (q) => { sound.splash?.(); for (let i = 0; i < 40; i++) ctx.spray.emit(new THREE.Vector3(q.walk.pos.x, 0.4, q.walk.pos.z), new THREE.Vector3((Math.random() - 0.5) * 7, 4 + Math.random() * 3, (Math.random() - 0.5) * 7), '#dff6ff', 1, 1); } }, down: { label: 'Un récif au hasard', run: () => { const any = (k) => { set.chosen[k] = Math.floor(Math.random() * set.lists[k].length); return set.lists[k][set.chosen[k]][0]; }; const n = [any('eau'), any('epave'), any('foule')]; batir(); peupler(); teinter(); ctx.say(`${n.join(', ')}.`); } } }),
    apercu: { ...vue, open(q) { show = true; teinter(); voile.visible = true; vitrine(); vue.open(q); }, changed: vue.changed, close: vue.close },
  }));
  // Le voile suit la caméra de l'aperçu, et un mannequin montre le masque choisi.
  const mask = group(site, 0, -6.4, 4);
  function vitrine() { wipe(mask.children[0]); const g = group(mask), c = paint(set.opt('masque'), { rough: 0.3 }); put(g, box(1.7, 0.85, 0.4, 0.2), c, [0, 0, 0]); put(g, box(1.45, 0.62, 0.3, 0.14), paint('#9fe8ff', { rough: 0.05 }), [0, 0, 0.12]); put(g, cyl(0.1, 0.1, 2, 10), c, [1, 0.7, 0]); put(g, ball(0.18, 10, 8), paint('#ffd23f'), [1, 1.8, 0]); for (const s of [-1, 1]) { put(g, box(0.8, 0.12, 1.9, 0.06), c, [s * 0.6, -1.3, 0.3], [0.3, s * 0.2, 0]); } applyStyle(g); }
  ctx.updaters.push((dt, time) => { mask.visible = show && runs === 0; mask.rotation.y = time * 0.7; if (show && ctx.visiteur?.walk.vitrine) { const v = ctx.visiteur.walk.vitrine.pos; voile.position.set(v.x - B.x, v.y, v.z - B.z); } });
  batir(); peupler(); dalle.visible = false;
  ctx.tuba = { R, vie };
  const sign = board('Tuba', '#1fb5c9', 1.8, 0.5); sign.position.set(JETEE.x + 1.95, 1.9, 30); sign.rotation.y = -Math.PI / 2; ctx.live.add(sign);
}
