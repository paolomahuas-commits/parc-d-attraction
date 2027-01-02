// Le toboggan du donjon : une longue gouttière qui s'enroule autour de la tour, du sommet à la cour.
import { THREE, applyStyle, mat, rng } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, put, group, bake, board } from '../park/kit.js';
import { mount } from '../hiver/commun.js';
import { KEEP, C, COULEURS, attraction, survol, voie, etire, clamp, lerp, chrono, wipe, repose, pierre, bloc } from './lieu.js';

const HALF = 1.15, AT = [14.5, -5.5];
const PARCOURS = [
  ['Classique : deux tours', { turns: 2, r: 13.8 }], ['Court : un tour', { turns: 1.15, r: 13.8 }], ['Long : trois tours', { turns: 3, r: 13.8 }],
  ['Montagnes russes', { turns: 2.3, r: 13.8, hills: 1.5 }], ['Le grand serpent', { turns: 2, r: 14, snake: 3.4 }], ['Tirage au sort', { random: true }],
];
const STYLES = [['Arc-en-ciel', 'arc'], ['Bois ciré', 'bois'], ['Glace bleue', 'glace'], ['Ruban de couleur', 'uni'], ['Tube transparent', 'tube'], ['Lave en fusion', 'lave']];
const ENGINS = [['Tapis volant', 'tapis'], ['Bouclier', 'bouclier'], ['Chaudron', 'chaudron'], ['Lit à baldaquin', 'lit'], ['Tonneau', 'tonneau'], ['Livre géant', 'livre']];
const VITESSES = [['Tranquille', 0.68], ['Douce', 0.84], ['Normale', 1], ['Rapide', 1.25], ['Vertigineuse', 1.55]];
const COURONNES = [['5 couronnes', 5], ['10 couronnes', 10], ['15 couronnes', 15], ['25 couronnes', 25], ['40 couronnes', 40]];
const OBSTACLES = [['Aucun', 0], ['Quelques tonneaux', 4], ['Une dizaine', 10], ['Beaucoup', 16], ['Partout', 24]];

export function toboggan(ctx) {
  const root = group(ctx.live, KEEP.x, 0, KEEP.z), set = {};
  let line = null, built = '', seed = 3, live = 0, track = null;
  // L'entrée : une petite tour de départ, un escalier et son enseigne.
  {
    const g = group(ctx.still, AT[0] + 3, 0, AT[1] - 2.6, -0.5);
    put(g, bloc(3.4, 3, 2.4), pierre(), [0, 1.5, 0]);
    put(g, box(1.6, 2.3, 0.1), paint('#2b2440'), [0, 1.15, 1.22]);
    put(g, new THREE.ConeGeometry(2.5, 2.4, 4), paint('#a8354a', { rough: 0.8 }), [0, 4.2, 0], [0, Math.PI / 4, 0]);
    ctx.solid(AT[0] + 3, AT[1] - 2.6, { r: 1.9, tall: 5 });
    const sign = board('Toboggan du donjon', '#c0405a', 4.2, 0.85);
    sign.position.set(AT[0] + 3, 6, AT[1] - 2.6);
    sign.rotation.y = -0.5;
    ctx.live.add(sign);
  }
  const path = (def, r) => {
    const o = def.random ? { turns: 1.4 + r() * 1.8, r: 13.8, hills: r() * 1.6, snake: r() * 3.6, back: r() < 0.5 } : def, way = o.back ? -1 : 1, points = [], n = Math.round(o.turns * 26), end = 1.95, phase = r() * 6;
    for (let i = 0; i <= n; i++) {
      const k = i / n, a = way * (end + o.turns * Math.PI * 2 * (k - 1)), high = Math.min(1, k * 8);
      // Le rayon s'ouvre quand on est plus haut que les remparts.
      const y0 = lerp(KEEP.h - 2.5, 0.5, k ** 0.94), wide = clamp((y0 - 10) / 5, 0, 1);
      const rr = o.r + (o.snake ?? 0) * wide * (0.5 + 0.5 * Math.sin(k * 24 + phase)) * high + 2.3 * clamp((y0 - 14) / 4, 0, 1);
      const y = y0 + (o.hills ?? 0) * Math.sin(k * o.turns * 12) * Math.min(1, k * 6) * clamp((1 - k) * 5, 0, 1) * 0.7;
      points.push([Math.sin(a) * rr, Math.max(0.5, y), Math.cos(a) * rr]);
    }
    const [a, b] = points.slice(-2), d = Math.hypot(b[0] - a[0], b[2] - a[2]);
    for (let i = 1; i <= 3; i++) points.push([b[0] + ((b[0] - a[0]) / d) * i * 2, 0.5, b[2] + ((b[2] - a[2]) / d) * i * 2]);
    return points;
  };
  const COAT = {
    arc: (k) => new THREE.Color().setHSL((k * 3) % 1, 0.85, 0.6), bois: (k) => new THREE.Color(Math.floor(k * 90) % 2 ? '#b0763f' : '#98602f'), glace: (k) => new THREE.Color('#a9e4ff').lerp(new THREE.Color('#4aa8e8'), 0.5 + 0.5 * Math.sin(k * 60)),
    uni: () => new THREE.Color(set.opt('couleur')), tube: () => new THREE.Color('#ffe08a'), lave: (k) => new THREE.Color('#ff5a1f').lerp(new THREE.Color('#ffc531'), 0.5 + 0.5 * Math.sin(k * 90)),
  };
  function ready(fresh = false) {
    if (live) return;
    const def = set.opt('parcours'), style = set.opt('style');
    if (fresh && def.random) seed++;
    const key = [set.chosen.parcours, style, style === 'uni' ? set.opt('couleur') : '', def.random ? seed : ''].join();
    if (key === built) return;
    built = key;
    wipe(track);
    track = group(root);
    line = voie(path(def, rng(40 + seed)));
    const U = Array.from({ length: 13 }, (_, i) => { const a = -Math.PI * 0.5 + (i / 12) * Math.PI; return [Math.sin(a) * (HALF + 0.12), 0.95 - Math.cos(a) * 0.95]; });
    const out = [[HALF + 0.3, 0.98], ...U.toReversed().map(([x, y]) => [x * 1.08, y - 0.14]), [-HALF - 0.3, 0.98]];
    const coat = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: style === 'glace' ? 0.08 : 0.3, side: THREE.DoubleSide, ...(style === 'lave' ? { glow: [0.25, 0.9], emissive: '#ff5a1f' } : {}) });
    const body = put(track, etire(line, U, { color: COAT[style] }), coat);
    body.receiveShadow = true;
    put(track, etire(line, out, { color: () => '#8d5f3c' }), mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.9, side: THREE.DoubleSide }));
    if (style === 'tube') {
      const arch = Array.from({ length: 11 }, (_, i) => { const a = -Math.PI / 2 + (i / 10) * Math.PI; return [Math.sin(a) * (HALF + 0.14), 0.95 + Math.cos(a) * 1.35]; });
      const glass = new THREE.Mesh(etire(line, arch), new THREE.MeshBasicMaterial({ color: '#bfeaff', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
      track.add(glass);
    }
    // Les rebords dorés, les étais plantés dans le mur et des lampions.
    const fixed = group(track), q = {};
    for (let m = 3; m < line.length - 5; m += 5.5) {
      line.at(m, q);
      const far = Math.hypot(q.x, q.z), ux = q.x / far, uz = q.z / far, ry = Math.atan2(ux, uz);
      if (q.y > 1.4) put(fixed, box(0.22, 0.24, 5), paint('#7a4d2c'), [q.x - ux * 1.6, q.y - 0.25, q.z - uz * 1.6], [0, ry, 0]);
      put(fixed, ball(0.15, 10, 8), glow('#ffcf6a', 0.9, 3), [q.x + ux * (HALF + 0.35), q.y + 1.15, q.z + uz * (HALF + 0.35)]);
    }
    for (const s of [-1, 1]) put(fixed, etire(line, [[s * (HALF + 0.3) - 0.07, 0.95], [s * (HALF + 0.3), 1.06], [s * (HALF + 0.3) + 0.07, 0.95]]), paint('#ffc531', { rough: 0.3, metal: 0.6, side: THREE.DoubleSide }));
    // La plateforme de départ.
    line.at(0, q);
    put(fixed, box(3.4, 0.25, 3.4), paint('#8a5a34'), [q.x - Math.sin(q.heading) * 1.5, q.y + 0.05, q.z - Math.cos(q.heading) * 1.5], [0, q.heading, 0]);
    put(fixed, cyl(0.06, 0.06, 3.4, 8), paint('#2b2440'), [q.x - Math.sin(q.heading) * 2.6, q.y + 1.7, q.z - Math.cos(q.heading) * 2.6]);
    bake(fixed);
    applyStyle(track);
  }
  const engin = (kind, color) => {
    const g = new THREE.Group(), c = paint(color, { rough: 0.5 }), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 }), wood = paint('#8a5a34');
    if (kind === 'tapis') {
      const t = new THREE.PlaneGeometry(1.3, 2.1, 8, 14).rotateX(-Math.PI / 2), a = t.attributes.position;
      for (let i = 0; i < a.count; i++) a.setY(i, 0.12 + Math.sin(a.getZ(i) * 4) * 0.05);
      t.computeVertexNormals();
      put(g, t, paint(color, { side: THREE.DoubleSide, rough: 0.9 }));
      put(g, box(0.8, 0.02, 1.5, 0.01), gold, [0, 0.15, 0]); put(g, box(0.6, 0.03, 1.2, 0.01), c, [0, 0.155, 0]);
      for (const s of [-1, 1]) for (let i = 0; i < 9; i++) put(g, box(0.05, 0.03, 0.22, 0.01), gold, [-0.56 + i * 0.14, 0.12, s * 1.12]);
    } else if (kind === 'bouclier') {
      put(g, ball(0.95, 26, 10).scale(1, 0.2, 1), paint('#b9c0cc', { rough: 0.25, metal: 0.8 }), [0, 0.18, 0]); put(g, cyl(0.68, 0.68, 0.06, 26), c, [0, 0.34, 0]); put(g, new THREE.TorusGeometry(0.93, 0.07, 8, 30).rotateX(Math.PI / 2), gold, [0, 0.24, 0]);
    } else if (kind === 'chaudron') {
      put(g, new THREE.SphereGeometry(0.85, 22, 14, 0, 6.3, Math.PI * 0.4, Math.PI * 0.6), paint('#3a3550', { rough: 0.4, metal: 0.4, side: THREE.DoubleSide }), [0, 0.8, 0]); put(g, new THREE.TorusGeometry(0.82, 0.09, 8, 26).rotateX(Math.PI / 2), c, [0, 1.05, 0]);
      for (const s of [-1, 1]) put(g, new THREE.TorusGeometry(0.16, 0.04, 6, 14), gold, [s * 0.92, 0.85, 0], [0, Math.PI / 2, 0]);
    } else if (kind === 'lit') {
      put(g, box(1.4, 0.35, 2.3, 0.08), paint('#ffffff'), [0, 0.35, 0]); put(g, box(1.46, 0.2, 1.5, 0.06), c, [0, 0.5, 0.4]); put(g, box(1.1, 0.24, 0.45, 0.1), paint('#fff7ef'), [0, 0.6, -0.85]);
      for (const s of [-1, 1]) for (const t of [-1, 1]) put(g, cyl(0.05, 0.06, 2, 8), wood, [s * 0.66, 1.1, t * 1.1]);
      put(g, box(1.6, 0.12, 2.5, 0.04), c, [0, 2.1, 0]);
    } else if (kind === 'tonneau') {
      put(g, new THREE.CylinderGeometry(0.72, 0.72, 2, 20, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2), paint('#a06c3e', { side: THREE.DoubleSide }), [0, 0.78, 0], [0, 0, Math.PI / 2 * 0]);
      for (const z of [-0.8, 0, 0.8]) put(g, new THREE.TorusGeometry(0.74, 0.04, 6, 20, Math.PI), c, [0, 0.78, z], [0, 0, Math.PI]);
      for (const z of [-1, 1]) put(g, new THREE.CircleGeometry(0.72, 20, Math.PI, Math.PI), paint('#8a5a34', { side: THREE.DoubleSide }), [0, 0.78, z]);
    } else {
      for (const s of [-1, 1]) { put(g, box(1, 0.1, 1.9, 0.03), c, [s * 0.46, 0.18, 0], [0, 0, s * 0.18]); put(g, box(0.9, 0.16, 1.75, 0.05), paint('#fff7ef'), [s * 0.44, 0.3, 0], [0, 0, s * 0.18]); for (let i = 0; i < 6; i++) put(g, box(0.6, 0.01, 0.04, 0.005), paint('#8b7f9a'), [s * 0.46, 0.39 + 0.01, -0.6 + i * 0.22], [0, 0, s * 0.18]); }
      put(g, box(0.08, 0.02, 2.1, 0.01), paint('#e2475f'), [0.1, 0.36, 0.1]);
    }
    return g;
  };
  const crown = (parent, x, y, z) => { const g = group(parent, x, y, z), gold = glow('#ffcf3a', 0.5, 1.5); put(g, cyl(0.26, 0.24, 0.18, 14, 1, true), paint('#ffc531', { rough: 0.25, metal: 0.6, side: THREE.DoubleSide })); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; put(g, cone(0.08, 0.24, 6), gold, [Math.sin(a) * 0.24, 0.2, Math.cos(a) * 0.24]); put(g, ball(0.045, 8, 6), paint(i % 2 ? '#e2475f' : '#3f7fd8'), [Math.sin(a) * 0.27, 0.02, Math.cos(a) * 0.27]); } return g; };
  // « s » : l'écart dans la gouttière, de -1 à 1 ; on monte sur ses flancs.
  const where = (m, s, out = {}) => { line.at(m, out); const off = s * HALF * 0.86, cos = Math.cos(out.heading), sin = Math.sin(out.heading); out.x += -cos * off; out.z += sin * off; out.y += 0.08 + (1 - Math.sqrt(1 - Math.min(0.97, Math.abs(s) * 0.86) ** 2)) * 0.95; out.tilt = s * 0.9; return out; };

  const defi = (mode, name, rule) => ({
    id: `tobo-${mode}`, name, kind: 'monde', verb: 'Accélérer', freeze: true, low: mode === 'chrono',
    buttons: [{ key: 'a', label: 'Accélérer' }, { key: 'x', label: 'Freiner' }, { key: 'y', label: 'Lever les bras' }], rule,
    result: (run) => (mode === 'chrono' ? `Temps : ${chrono(run.score)}` : mode === 'couronnes' ? `Couronnes : ${run.score} sur ${run.s?.total ?? 0}` : mode === 'quilles' ? `Tonneaux évités : ${run.score}` : `Couronnes : ${run.score} · Temps : ${chrono(run.s?.t ?? 0)}`),
    start(run) {
      ready(!run.match || run.p.n === run.match.players[0].n);
      live++;
      run.p.guest.cut = true;
      ctx.rideau();
      const thing = new THREE.Group(), kind = set.opt('engin');
      thing.add(engin(kind, set.opt('couleur')));
      const ride = mount(ctx, run, thing, { pose: kind === 'tapis' || kind === 'bouclier' || kind === 'livre' ? 'slide' : 'car', seat: [0, { chaudron: 0.35, lit: 0.55, tonneau: 0.15, livre: 0.35, bouclier: 0.32, tapis: 0.14 }[kind], -0.25], cam: [6.6, 0.5] });
      const things = group(root), crowns = [], logs = [], n = mode === 'quilles' ? 4 : set.opt('couronnes'), heaps = mode === 'chrono' ? Math.min(6, set.opt('obstacles')) : mode === 'quilles' ? Math.max(8, set.opt('obstacles')) : set.opt('obstacles');
      for (let i = 0; i < n; i++) { const m = 10 + ((i + run.random() * 0.5) / n) * (line.length - 18), s = run.rand(-0.85, 0.85), q = where(m, s); crowns.push({ m, s, g: crown(things, q.x, q.y + 0.55, q.z) }); }
      for (let i = 0; i < heaps; i++) {
        const m = 16 + ((i + run.random() * 0.4) / heaps) * (line.length - 26), s = run.rand(-0.75, 0.75), q = where(m, s), g = group(things, q.x, q.y, q.z, q.heading);
        put(g, cyl(0.34, 0.34, 0.75, 14), paint('#a06c3e'), [0, 0.38, 0]); for (const y of [0.15, 0.6]) put(g, cyl(0.36, 0.36, 0.07, 14), paint('#2b2440'), [0, y, 0]);
        logs.push({ m, s, g, v: null });
      }
      applyStyle(things);
      run.s = { ride, things, crowns, logs, total: n, m: 0, s: run.match ? (run.p.n === 1 ? -0.4 : 0.4) : 0, vs: 0, v: 2, t: 0, push: 0, brake: 0, arms: 0, wait: 1.6, spin: 0, dodged: 0, q: {} };
      if (mode === 'quilles') run.lives = 3;
      tick(run, 0);
    },
    action(run) { run.s.push = 0.8; sound.hiss(0.3, { freq: 900, gain: 0.12 }); },
    button(run, key) { if (key === 'x') run.s.brake = 0.7; if (key === 'y') { run.s.arms = 1.6; run.s.ride.rider.move?.('debout'); sound.note(9, 0.14); } },
    update(run, dt) { tick(run, dt); },
    stop(run) {
      live--;
      if (!run.s) return;
      run.s.ride.release();
      wipe(run.s.things);
      repose(run.p, AT[0] - 1.5, AT[1] + 2.5, 0);
      run.p.guest.cut = true;
    },
  });
  const at = new THREE.Vector3(), up = new THREE.Vector3();
  function tick(run, dt) {
    const s = run.s, pace = set.opt('vitesse'), mode = run.def.id.slice(5);
    s.t += dt;
    if ((s.wait -= dt) > 0) s.t = 0;
    if (s.wait <= 0) {
      for (const k of ['push', 'brake', 'arms', 'spin']) s[k] = Math.max(0, s[k] - dt);
      line.at(s.m, s.q);
      const goal = (10.5 - s.q.slope * 11 + (s.push > 0 ? 4.5 : 0) - (s.brake > 0 ? 5 : 0) - (s.spin > 0 ? 5 : 0)) * pace;
      s.v += (Math.max(3, goal) - s.v) * Math.min(1, dt * 1.6);
      s.m += s.v * dt;
      // Le virage pousse vers l'extérieur, le stick ramène où l'on veut.
      const pull = s.ride.steer().x * 5.2 - s.q.bend * s.v * 2.1 - s.s * 3.4;
      s.vs += (pull - s.vs * 2.6) * dt;
      s.s = clamp(s.s + s.vs * dt, -1, 1);
      if (Math.abs(s.s) >= 1) s.vs = 0;
    }
    const q = where(s.m, s.s, s.q), x = C.x + KEEP.x + q.x, z = C.z + KEEP.z + q.z;
    s.ride.place(x, q.y, z, q.heading, run.time);
    s.ride.thing.rotation.set(-q.slope * 0.9, q.heading + s.spin * 7, -q.tilt, 'YXZ');
    // L'objectif glisse vers l'extérieur : la tour ne le cache jamais.
    const walk = run.p.walk, out = Math.atan2(q.x, q.z), gap = Math.atan2(Math.sin(out - walk.camYaw), Math.cos(out - walk.camYaw));
    walk.camYaw += gap * 0.3;
    s.ride.view(lerp(6, 8, clamp(s.v / 18, 0, 1)), 0.46);
    for (const c of s.crowns) {
      if (c.gone) continue;
      c.g.rotation.y += dt * 2.4;
      if (Math.abs(c.m - s.m) < 0.9 && Math.abs(c.s - s.s) < 0.42) { c.gone = true; c.g.visible = false; run.score++; if (mode === 'chrono') s.t = Math.max(0, s.t - 0.5); sound.note(6 + (run.score % 8), 0.18); ctx.sparks.emit(at.set(x, q.y + 0.9, z), up.set(0, 2, 0), '#ffe08a', 0.6, 1.4); }
    }
    for (const l of s.logs) {
      if (l.v) { l.v.y -= 14 * dt; l.g.position.addScaledVector(l.v, dt); l.g.rotation.x += dt * 9; if (l.g.position.y < -3) l.g.visible = false; continue; }
      if (!l.past && s.m > l.m + 1) { l.past = true; s.dodged++; if (mode === 'quilles') run.score = s.dodged - (3 - run.lives); }
      if (!l.past && Math.abs(l.m - s.m) < 0.8 && Math.abs(l.s - s.s) < 0.4) {
        l.v = new THREE.Vector3(Math.sin(q.heading) * s.v * 0.7, 6, Math.cos(q.heading) * s.v * 0.7);
        l.past = true; s.dodged++;
        s.spin = 0.9; s.v *= 0.5; run.flash(); sound.boing();
        if (mode === 'quilles' && --run.lives <= 0) return run.end(false, 'Trois tonneaux !');
      }
    }
    if (mode === 'chrono') run.status(chrono(s.t), `${Math.round((1 - s.m / line.length) * line.length)} m`);
    else run.status(mode === 'quilles' ? `Évités : ${run.score}` : `Couronnes : ${run.score} sur ${s.total}`, `${Math.max(0, Math.round(line.length - s.m))} m`);
    if (s.m >= line.length - 0.5) {
      ctx.confetti.burst(at.set(x, 2, z), 50, 4, 0.5, '#ffd23f');
      if (mode === 'chrono') run.score = Math.max(0.1, Math.round(s.t * 10) / 10);
      run.end(mode !== 'couronnes' || run.score >= Math.ceil(s.total * 0.6), mode === 'couronnes' ? (run.score >= s.total * 0.6 ? 'Un vrai trésor !' : 'Il en fallait six sur dix') : 'Quelle descente !');
    }
  }
  Object.assign(set, attraction(ctx, {
    id: 'toboggan', name: 'Le toboggan du donjon', at: [AT[0], AT[1], 4.2], label: 'Dévaler le toboggan', verb: 'Glisser',
    settings: [['parcours', 'Parcours', PARCOURS], ['style', 'Gouttière', STYLES], ['engin', 'Votre engin', ENGINS], ['couleur', 'Couleur', COULEURS], ['vitesse', 'Vitesse', VITESSES, 2], ['couronnes', 'Couronnes', COURONNES, 2], ['obstacles', 'Tonneaux', OBSTACLES, 1]],
    defis: [defi('balade', 'La grande glissade', 'Penchez-vous avec le stick et profitez de la descente'), defi('couronnes', 'Le trésor qui roule', 'Attrapez six couronnes sur dix'), defi('chrono', 'Le chronomètre du donjon', 'Le plus vite possible : une couronne retire une demi-seconde'), defi('quilles', 'Gare aux tonneaux', 'Trois tonneaux touchés, et c’est fini')],
    onSet: () => void ready(),
    gestes: () => ({ up: ctx.cour.up, down: ctx.cour.down }),
    apercu: survol(ctx, {
      refresh() { ready(); wipe(set.show); const q = where(line.length * 0.86, 0, {}); set.show = engin(set.opt('engin'), set.opt('couleur')); set.show.position.set(q.x, q.y, q.z); set.show.rotation.set(-q.slope, q.heading, 0, 'YXZ'); root.add(set.show); applyStyle(set.show); set.q = q; },
      around: (key) => (['engin', 'couleur', 'style'].includes(key) ? { x: C.x + set.q.x, y: set.q.y + 0.6, z: C.z + KEEP.z + set.q.z, far: 7, high: 3, from: Math.atan2(set.q.x, set.q.z), span: 0.7 } : { x: C.x, y: 13, z: C.z + KEEP.z, far: 37, high: 9, from: 0.5, span: 0.9 }),
      close() { wipe(set.show); set.show = null; },
    }),
  }));
  ready();
  ctx.toboggan = { get line() { return line; } };
}
