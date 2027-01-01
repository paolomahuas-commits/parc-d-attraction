// Le hockey sur glace : on prend le palet en passant dessus. A tire (le stick vise le coin), X passe,
// Y lève le palet ; plus on garde le bouton enfoncé, plus c'est fort. RT fait courir. Les deux équipes
// ont le même niveau, et les gardiens savent sortir, relancer et dégager.
import { THREE, applyStyle, canvasTexture } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, cyl, ball, put, group, board } from '../park/kit.js';
import { O, clamp, COLOURS, NIVEAUX, activity, cue, mount } from './commun.js';

// Une vraie cage : deux poteaux et une barre rouges, un cadre arrondi au sol, une tablette au-dessus
// et un filet à mailles tendu entre les deux.
let mesh = null;
function cageOf(parent, x, z, s, half, bar) {
  mesh ??= new THREE.MeshLambertMaterial({ transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, map: canvasTexture(64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#fbfdff';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h);
    g.stroke();
  }, [1, 1]) });
  const g = group(parent, x, 0, z, s > 0 ? 0 : Math.PI), red = paint('#d8203a', { rough: 0.25, metal: 0.2 }), steel = paint('#eef2f8', { rough: 0.3, metal: 0.4 });
  const deep = 0.75 + bar * 0.28, shelf = deep * 0.48, R = 0.085;
  // Le tour de la cage vu de dessus, d'un poteau à l'autre : les côtés, puis le fond aux coins ronds.
  const N = 26, outline = (k, depth, wide) => {
    const a = -Math.PI / 2 + (k / N) * Math.PI, c = Math.sin(a), d = Math.cos(a), pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
    return [pow(c, 0.42) * wide, pow(d, 0.55) * depth];
  };
  const tube = (depth, y, r, pair) => {
    const pts = Array.from({ length: N + 1 }, (_, k) => { const [px, pz] = outline(k, depth, half); return new THREE.Vector3(px, y, pz); });
    put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, r, 8), pair);
  };
  for (const e of [-1, 1]) {
    put(g, cyl(R, R, bar + R, 14), red, [e * half, (bar + R) / 2, 0]);
    put(g, ball(R, 12, 10), red, [e * half, bar + R * 0.6, 0]);
  }
  put(g, cyl(R, R, half * 2, 14).rotateZ(Math.PI / 2), red, [0, bar + R * 0.6, 0]);
  tube(deep, 0.07, 0.06, red);
  tube(shelf, bar, 0.035, steel);
  for (const e of [-0.55, 0.55]) put(g, cyl(0.03, 0.03, Math.hypot(bar, deep - shelf), 8), steel, [e * half, bar / 2, (deep + shelf) / 2 - 0.03], [Math.atan2(shelf - deep, bar), 0, 0]);
  // Le bourrelet blanc qui protège le fond.
  put(g, box(half * 1.5, 0.26, 0.1, 0.05), paint('#ffffff'), [0, 0.2, deep - 0.06]);
  // Le filet : des mailles tendues entre les deux cadres, un peu creusées, et le dessus.
  const pos = [], uv = [], idx = [], ROWS = 8;
  let along = 0, last = null;
  for (let k = 0; k <= N; k++) {
    const [ax, az] = outline(k, deep, half);
    if (last) along += Math.hypot(ax - last[0], az - last[1]);
    last = [ax, az];
    for (let r = 0; r <= ROWS; r++) {
      const t = r / ROWS, sag = Math.sin(t * Math.PI) * 0.1, [px, pz] = outline(k, deep + (shelf - deep) * t - sag, half * (1 - sag * 0.12));
      pos.push(px, 0.07 + (bar - 0.07) * t, pz);
      uv.push(along / 0.2, (t * bar) / 0.2);
      if (k && r) { const b = k * (ROWS + 1) + r, a = b - ROWS - 1; idx.push(a - 1, b - 1, a, a, b - 1, b); }
    }
  }
  const base = pos.length / 3;
  for (let k = 0; k <= N; k++) {
    const [px, pz] = outline(k, shelf, half);
    for (const t of [0, 1]) { pos.push(px, bar - Math.sin(t * Math.PI) * 0.05, pz * t); uv.push(px / 0.2, (pz * t) / 0.2); }
    if (k) { const b = base + k * 2, a = b - 2; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const web = new THREE.BufferGeometry();
  web.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  web.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  web.setIndex(idx);
  web.computeVertexNormals();
  const net = new THREE.Mesh(web, mesh);
  g.add(net);
  return { web: net, hit: 0 };
}

// Le milieu de la patinoire, ses demi-côtés et la taille des cages : tout cela se règle.
const H = { x: -52, z: -17, w: 9, d: 13, goal: 2.2, bar: 1.5 };
const line = () => H.d - 2; // la ligne des cages
// Les équipes, joueurs compris. « face » : à deux, chacun mène la sienne ; seul, on joue la première.
const TEAMS = [
  ['1 contre 1', { ours: 1, theirs: 1, face: true }], ['2 contre 2', { ours: 2, theirs: 2 }], ['3 contre 3', { ours: 3, theirs: 3 }], ['4 contre 4', { ours: 4, theirs: 4 }], ['5 contre 5', { ours: 5, theirs: 5 }],
  ['Face à face, 2 contre 2', { ours: 2, theirs: 2, face: true }], ['Face à face, 3 contre 3', { ours: 3, theirs: 3, face: true }],
  ['Seul contre 2', { ours: 1, theirs: 2 }], ['3 contre 5', { ours: 3, theirs: 5 }], ['Gardien seul en face', { ours: 1, theirs: 0 }],
];
// Le niveau, le même pour les deux équipes : allure, temps pour chiper le palet, écart au tir (en
// mètres), temps de réflexion, portée de tir et souci de passer.
const LEVEL = [
  { speed: 4.2, grab: 0.9, err: 1.5, think: 1.3, range: 5, pass: 0.25 }, { speed: 5.1, grab: 0.6, err: 1, think: 0.95, range: 6.5, pass: 0.4 }, { speed: 5.9, grab: 0.42, err: 0.65, think: 0.7, range: 8, pass: 0.55 },
  { speed: 6.7, grab: 0.3, err: 0.4, think: 0.5, range: 9, pass: 0.7 }, { speed: 7.5, grab: 0.2, err: 0.2, think: 0.35, range: 10, pass: 0.8 },
].map((v, i) => [NIVEAUX[i], v]);
// Ce que font vos coéquipiers : « line » les avance ou les recule, « give » les pousse à vous servir.
const PLANS = [['Équilibrée', { line: 0, give: 0.5 }], ['Défensive', { line: 4, give: 0.4 }], ['Offensive', { line: -3, give: 0.4 }], ['Tout pour vous', { line: 0, give: 1 }], ['Chacun tente sa chance', { line: -1, give: 0.05 }]];
const WINS = [['Au temps', 0], ['Premier à 1 but', 1], ['Premier à 3 buts', 3], ['Premier à 5 buts', 5], ['Premier à 10 buts', 10]];
const SIZES = [['Mini', { w: 6.5, d: 9.5 }], ['Petite', { w: 7.6, d: 11 }], ['Normale', { w: 9, d: 13 }], ['Grande', { w: 10.5, d: 15 }], ['Immense', { w: 12, d: 17 }]];
const CAGES = [['Mini-cages', { goal: 1.3, bar: 0.9 }], ['Petites cages', { goal: 1.75, bar: 1.2 }], ['Cages normales', { goal: 2.2, bar: 1.5 }], ['Grandes cages', { goal: 2.9, bar: 1.9 }], ['Cages géantes', { goal: 3.6, bar: 2.5 }]];
const KEEPERS = [['Poussin', 1.6], ['Junior', 2.4], ['Amateur', 3.3], ['Professionnel', 4.4], ['Mur infranchissable', 6]];
const TIMES = [['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120], ['3 minutes', 180]];
const PUCKS = [['Palet normal', { speed: 19, drag: 0.5, r: 0.28, color: '#20242e' }], ['Palet léger', { speed: 23, drag: 0.8, r: 0.24, color: '#e2475f' }], ['Palet lourd', { speed: 15, drag: 0.9, r: 0.32, color: '#4a4f5e' }], ['Palet glissant', { speed: 20, drag: 0.12, r: 0.28, color: '#2f6fb8' }], ['Gros palet', { speed: 17, drag: 0.5, r: 0.48, color: '#20242e' }]];

export function hockey(ctx) {
  const white = paint('#fff7ef'), red = paint('#e2475f'), ice = paint('#bfe6f8', { rough: 0.08, metal: 0.25 });
  const X = O.x + H.x, Z = O.z + H.z;
  // La glace, ses lignes, la balustrade et les deux cages : reconstruites quand on les règle.
  const arena = new THREE.Group(), nets = [];
  // Le filet se gonfle sous le palet, puis retombe.
  ctx.updaters.push((dt, time) => nets.forEach((n) => {
    if (n.hit <= 0) return;
    n.hit = Math.max(0, n.hit - dt * 1.1);
    n.web.scale.z = 1 + n.hit * n.hit * (0.22 + Math.sin(time * 26) * 0.16);
  }));
  ctx.moving.add(arena);
  const walls = Array.from({ length: 5 }, () => ({ x: X, z: Z, hw: 0.2, hd: 0.2, r: 0.2, h: 1 }));
  ctx.solids.push(...walls);
  const build = () => {
    arena.clear();
    nets.length = 0;
    const { w, d, goal, bar } = H, far = line();
    put(arena, box(w * 2, 0.06, d * 2, 0.02), ice, [X, 0, Z]);
    put(arena, box(w * 2, 0.02, 0.2), red, [X, 0.045, Z]);
    put(arena, new THREE.RingGeometry(1.7, 1.86, 40).rotateX(-Math.PI / 2), paint('#3f7fd8'), [X, 0.047, Z]);
    for (const s of [-1, 1]) {
      put(arena, box(w * 2, 0.02, 0.14), paint('#3f7fd8'), [X, 0.045, Z + s * d * 0.35]);
      put(arena, box(goal * 2, 0.02, 0.12), red, [X, 0.045, Z + s * far]);
      put(arena, box(0.3, 0.9, d * 2 + 0.3, 0.05), white, [X + s * (w + 0.15), 0.45, Z]);
      put(arena, box(w * 2, 0.9, 0.3, 0.05), white, [X, 0.45, Z + s * (d + 0.15)]);
      put(arena, box(0.34, 0.14, d * 2 + 0.3), paint('#3f7fd8'), [X + s * (w + 0.15), 0.95, Z]);
      put(arena, box(w * 2, 0.14, 0.34), paint('#3f7fd8'), [X, 0.95, Z + s * (d + 0.15)]);
      for (let k = 0; k < 6; k++) put(arena, box(0.33, 0.45, d * 0.22), paint(['#e2475f', '#ffc531', '#2fbf6a'][k % 3]), [X + s * (w + 0.15), 0.45, Z - d * 0.75 + k * d * 0.3]);
      nets.push(cageOf(arena, X, Z + s * far, s, goal, bar));
    }
    applyStyle(arena);
    // La balustrade est solide, avec une entrée au milieu du côté droit.
    const half = (d - 1.6) / 2;
    Object.assign(walls[0], { x: X - (w + 0.15), z: Z, hw: 0.25, hd: d + 0.3 });
    Object.assign(walls[1], { x: X + (w + 0.15), z: Z - 1.6 - half, hw: 0.25, hd: half });
    Object.assign(walls[2], { x: X + (w + 0.15), z: Z + 1.6 + half, hw: 0.25, hd: half });
    Object.assign(walls[3], { x: X, z: Z - (d + 0.15), hw: w + 0.3, hd: 0.25 });
    Object.assign(walls[4], { x: X, z: Z + (d + 0.15), hw: w + 0.3, hd: 0.25 });
    for (const s of walls) s.r = Math.max(s.hw, s.hd);
    ctx.dirty?.();
  };
  build();
  const sign = board('Hockey', '#c0405a', 3.6, 0.8);
  sign.position.set(X, 3.2, Z - H.d - 0.4);
  ctx.still.add(sign);
  for (const s of [-1.9, 1.9]) put(ctx.still, cyl(0.1, 0.1, 3.4, 8), paint('#8a5a3b'), [X + s, 1.7, Z - H.d - 0.45]);

  const stick = (color) => {
    const g = new THREE.Group();
    put(g, cyl(0.03, 0.03, 1.15, 6), paint('#8a5a3b'), [0.34, 0.6, 0.42], [0.78, 0, 0]);
    put(g, box(0.42, 0.1, 0.07, 0.02), paint(color), [0.22, 0.08, 0.84]);
    for (const s of [-1, 1]) {
      put(g, box(0.16, 0.12, 0.34, 0.04), paint(color), [s * 0.14, 0.1, 0.02]);
      put(g, box(0.02, 0.05, 0.4), paint('#cfd6e2', { metal: 0.9, rough: 0.2 }), [s * 0.14, 0.02, 0.02]);
    }
    return g;
  };
  const npc = (root, shirt, extra = {}) => {
    const g = stick(shirt);
    root.add(g);
    const rider = new Passenger();
    rider.sitOn(g, { shirt, pants: '#23304e', cap: true, capColor: shirt, ...extra }, 'patin');
    rider.group.position.y = 0.16;
    return { g, rider };
  };

  const set = {};
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // L'engagement : chacun dans son camp, le palet près de ceux qui viennent d'encaisser.
  const restart = (run, side = 0) => {
    const s = run.s;
    Object.assign(s.puck, { x: 0, z: side * 1.2, y: 0, vx: 0, vz: 0, vy: 0, owner: null, free: 0, to: null });
    for (const goal of [-1, 1]) {
      const team = s.all.filter((k) => k.goal === goal);
      team.forEach((k, i) => Object.assign(k, {
        x: team.length === 1 ? 0 : clamp((i - (team.length - 1) / 2) * 3.2, -H.w + 1, H.w - 1), z: -goal * (i % 2 ? 5.5 : 3), vx: 0, vz: 0, heading: goal < 0 ? Math.PI : 0,
        hold: 0, cool: 0, grab: 0, charge: null,
      }));
    }
    for (const g of s.keepers) Object.assign(g, { x: 0, out: 0, hold: 0, cool: 0 });
    s.ready = 1;
  };
  // Déplace un patineur vers un point, avec un peu d'élan.
  const glide = (who, tx, tz, speed, dt, time) => {
    const dx = tx - who.x, dz = tz - who.z, d = Math.hypot(dx, dz) || 1, v = speed * Math.min(1, d / 1.2);
    who.vx += ((dx / d) * v - who.vx) * Math.min(1, 3 * dt);
    who.vz += ((dz / d) * v - who.vz) * Math.min(1, 3 * dt);
    who.x = clamp(who.x + who.vx * dt, -H.w + 0.6, H.w - 0.6);
    who.z = clamp(who.z + who.vz * dt, -H.d + 0.8, H.d - 0.8);
    if (Math.hypot(who.vx, who.vz) > 0.4) who.heading = Math.atan2(who.vx, who.vz);
    who.g.position.set(X + who.x, 0.03, Z + who.z);
    who.g.rotation.y = who.heading;
    who.rider.speed = Math.hypot(who.vx, who.vz);
    who.rider.update(time);
  };
  // La flèche au sol qui grandit tant qu'on garde le bouton enfoncé.
  const arrow = () => {
    const shape = new THREE.Shape();
    [[-0.12, 0], [-0.12, 1], [-0.34, 1], [0, 1.5], [0.34, 1], [0.12, 1], [0.12, 0]].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2fdc6a', side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false }));
    m.visible = false;
    return m;
  };

  const match = {
    id: 'match', name: 'Le match', kind: 'monde', verb: 'Tirer', team: true, freeze: true, sprint: true,
    buttons: [{ key: 'a', label: 'Tirer' }, { key: 'x', label: 'Passer' }, { key: 'y', label: 'Tir levé' }],
    rule: 'Gardez A, X ou Y enfoncé pour frapper plus fort, puis relâchez.',
    result: (run) => (run.s?.duel ? `${run.s.score[0]} à ${run.s.score[1]}` : `Buts : ${run.s?.score[0] ?? 0} à ${run.s?.score[1] ?? 0}`),
    start(run) {
      const players = run.match?.players ?? [run.p];
      const root = new THREE.Group();
      ctx.moving.add(root);
      const rules = set.opt('equipes'), color = set.opt('maillot'), puck = set.opt('palet'), other = color === '#e2475f' ? '#3f7fd8' : '#e2475f';
      const duel = Boolean(rules.face) && players.length > 1;
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(puck.r, puck.r, 0.16, 20), new THREE.MeshBasicMaterial({ color: puck.color }));
      const shade = new THREE.Mesh(new THREE.CircleGeometry(puck.r * 1.1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#23304e', transparent: true, opacity: 0.3, depthWrite: false }));
      root.add(mesh, shade);
      const s = run.s = { root, type: puck, duel, left: set.opt('duree'), goals: set.opt('victoire'), nimble: set.opt('gardien'), level: set.opt('niveau'), plan: set.opt('tactique'), score: [0, 0], puck: { mesh, shade }, said: null };
      const cam = 13 * Math.max(0.85, H.d / 13);
      s.skaters = players.map((player, i) => {
        const ride = mount(ctx, run, stick(duel && i ? other : color), { player, pose: 'patin', seat: [0, 0.16, 0], cam: [cam, 0.72], fixed: 0 });
        // Un anneau sous vos pieds, pour ne pas vous perdre parmi les maillots ; il rougit quand le souffle manque.
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' })), dart = arrow();
        root.add(ring, dart);
        return { ride, ring, dart, tint: new THREE.Color(i ? '#7fe0ff' : '#ffd23f'), human: true, player, goal: duel && i ? 1 : -1, breath: 1 };
      });
      const crew = (n, goal, shirt) => Array.from({ length: Math.max(0, n) }, (_, i) => ({ ...npc(root, shirt), goal, lane: [-0.75, 0.75, -0.25, 0.3, 0][i % 5], think: 0, weave: run.random() * 6 }));
      s.npcs = [...crew(rules.ours - (duel ? 1 : players.length), -1, color), ...crew(rules.theirs - (duel ? 1 : 0), 1, other)];
      s.all = [...s.skaters, ...s.npcs];
      // Le gardien de la cage du nord joue contre nous (il tire vers le sud).
      s.keepers = [-1, 1].map((end) => ({ end, goal: -end, keeper: true, ...npc(root, '#ffc531', { build: 'ronde' }) }));
      applyStyle(root);
      restart(run);
    },
    action: (run, cam, p) => press(run, 'a', p),
    button: (run, key, p) => press(run, key, p),
    update(run, dt) {
      const s = run.s, puck = s.puck, far = line(), still = s.ready > 0;
      s.ready -= dt;
      s.left -= dt;
      for (const k of s.skaters) drive(run, k, dt, still);
      for (const goal of [-1, 1]) play(run, goal, dt, still);
      for (const g of s.keepers) guard(run, g, dt, still);
      steal(run, dt, still);
      slide(run, dt, far);
      puck.mesh.position.set(X + puck.x, 0.12 + puck.y, Z + puck.z);
      puck.shade.position.set(X + puck.x, 0.055, Z + puck.z);
      puck.shade.visible = puck.y > 0.05;
      if (s.said && (s.said[1] -= dt) <= 0) s.said = null;
      cue(run, s.said?.[0] ?? (s.ready > 0 ? 'Engagement…' : ''));
      run.stage.querySelector('.consigne').hidden = !s.said && s.ready <= 0;
      run.score = s.score[0];
      run.status(s.duel ? `Joueur 1 : ${s.score[0]} · Joueur 2 : ${s.score[1]}` : `Buts : ${s.score[0]} · Encaissés : ${s.score[1]}`, `${Math.max(0, Math.ceil(s.left))} s`);
      const [a, b] = s.score;
      if (s.left <= 0 || (s.goals && Math.max(a, b) >= s.goals)) {
        if (s.duel) run.end(true, a === b ? 'Égalité !' : `Le joueur ${a > b ? 1 : 2} gagne !`);
        else run.end(a > b, a > b ? 'Match gagné !' : a === b ? 'Match nul' : 'L’autre équipe l’emporte');
      }
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      s.skaters.forEach((k, i) => k.ride.release([H.x + H.w + 2, H.z + (i ? 2 : 0)]));
      s.root.removeFromParent();
    },
  };

  // ---------- Les joueurs ----------
  function press(run, key, p) {
    const s = run.s, k = s.skaters.find((o) => o.player === p) ?? s.skaters[0], owner = s.puck.owner;
    if (key === 'x' && owner && owner !== k && owner.goal === k.goal && !owner.human) {
      // « Passe ! » : le coéquipier, ou le gardien, vous la donne.
      give(s, owner, k, 0.4);
      s.said = ['Passe demandée !', 0.6];
      return;
    }
    // On arme : le coup part quand on relâche le bouton.
    k.charge ??= { key, t: 0 };
  }
  // Un joueur : le stick le dirige, RT le fait courir tant qu'il a du souffle.
  function drive(run, k, dt, still) {
    const s = run.s, steer = k.ride.steer(), fast = steer.run && k.breath > 0 && Math.hypot(steer.x, steer.y) > 0.3 && !k.puffed;
    k.cool -= dt;
    k.breath = clamp(k.breath + (fast ? -dt / 3.5 : dt / 4), 0, 1);
    k.puffed = k.breath <= 0.02 || (k.puffed && k.breath < 0.35);
    const speed = (still ? 0 : fast ? 10.5 : 7) * (k.charge && s.puck.owner === k ? 0.75 : 1), keep = Math.exp(-3 * dt);
    k.vx = steer.x * speed + (k.vx - steer.x * speed) * keep;
    k.vz = -steer.y * speed + (k.vz + steer.y * speed) * keep;
    k.x = clamp(k.x + k.vx * dt, -H.w + 0.6, H.w - 0.6);
    k.z = clamp(k.z + k.vz * dt, -H.d + 0.6, H.d - 0.6);
    if (Math.hypot(k.vx, k.vz) > 0.5) k.heading = Math.atan2(k.vx, k.vz);
    k.ride.rider.speed = Math.hypot(k.vx, k.vz);
    k.ride.place(X + k.x, 0.03, Z + k.z, k.heading, run.time);
    k.ring.position.set(X + k.x, 0.06, Z + k.z);
    k.ring.material.color.set('#ff3b3b').lerp(k.tint, k.breath);
    const c = k.charge, mine = s.puck.owner === k;
    k.dart.visible = Boolean(c && mine);
    if (!c) return;
    c.t += dt;
    const power = clamp((c.t - 0.1) / 0.8, 0, 1), to = c.key === 'x' ? friend(s, k, steer) : corner(k, steer);
    if (mine) {
      k.dart.position.set(X + s.puck.x, 0.07, Z + s.puck.z);
      k.dart.rotation.y = Math.atan2(to.x - s.puck.x, to.z - s.puck.z);
      k.dart.scale.set(1 + power * 0.7, 1, 0.8 + power * 1.8);
      k.dart.material.color.setHSL(0.36 - power * 0.36, 0.9, 0.5);
    }
    if (k.player.holds(c.key) && c.t < 1.6) return;
    k.charge = null;
    if (!mine) return;
    if (c.key === 'x') give(s, k, to.who, power, to);
    else shoot(run, k, to, power, c.key === 'y');
  }
  // Le coin de la cage que vise le stick.
  const corner = (k, steer) => ({ x: clamp(steer.x, -1, 1) * (H.goal - 0.35), z: k.goal * (line() + 1) });
  // Le partenaire dans la direction du stick ; sinon le mieux placé. Seul, on se la pousse devant soi.
  function friend(s, k, steer) {
    let best = null, score = -Infinity;
    const push = Math.hypot(steer.x, steer.y) > 0.3;
    for (const o of s.all) {
      if (o === k || o.goal !== k.goal) continue;
      const d = dist(o, k) || 1, along = push ? (steer.x * (o.x - k.x) - steer.y * (o.z - k.z)) / d : 0;
      const value = along * 8 + (o.z - k.z) * k.goal * 0.25 + room(s, o) * 0.6;
      if (value > score) (score = value), (best = o);
    }
    if (best) return { who: best, x: best.x + best.vx * 0.35, z: best.z + best.vz * 0.35 };
    return { who: null, x: k.x + Math.sin(k.heading) * 5, z: k.z + Math.cos(k.heading) * 5 };
  }
  // La place autour d'un patineur : la distance au plus proche adversaire.
  const room = (s, k) => s.all.reduce((m, o) => (o.goal === k.goal ? m : Math.min(m, dist(o, k))), 6);

  // ---------- Le palet ----------
  function push(s, tx, tz, speed, up = 0) {
    const puck = s.puck, dx = tx - puck.x, dz = tz - puck.z, d = Math.hypot(dx, dz) || 1;
    if (puck.owner) puck.owner.cool = 0.4;
    Object.assign(puck, { owner: null, vx: (dx / d) * speed, vz: (dz / d) * speed, vy: up, y: up ? 0.05 : 0, free: 0.15, to: null });
    sound.tone(330, 0.08, { type: 'square', gain: 0.07, to: 180 });
  }
  function give(s, from, to, power, spot = null) {
    const x = spot?.x ?? to.x + to.vx * 0.35, z = spot?.z ?? to.z + to.vz * 0.35;
    push(s, x, z, s.type.speed * (0.62 + power * 0.55));
    s.puck.to = to;
  }
  function shoot(run, k, to, power, high = false) {
    const s = run.s, wobble = (run.random() - 0.5) * 2 * (k.human ? 0.25 : s.level.err);
    push(s, to.x + wobble, to.z, s.type.speed * (high ? 0.62 + power * 0.3 : 0.85 + power * 0.6), high ? 3.6 + power * 2 : 0);
  }
  // Chiper le palet : il faut rester un instant au contact de celui qui le porte.
  function steal(run, dt, still) {
    const s = run.s, puck = s.puck, k = puck.owner;
    for (const o of s.all) {
      const close = !still && k && !k.keeper && o.goal !== k.goal && o.cool <= 0 && k.hold > 0.35 && Math.hypot(o.x - puck.x, o.z - puck.z) < 0.95;
      o.grab = close ? o.grab + dt : 0;
      if (!close || o.grab < (o.human ? 0.16 : s.level.grab) || puck.owner !== k) continue;
      k.cool = 0.9;
      k.charge = null;
      Object.assign(o, { hold: 0, grab: 0 });
      puck.owner = o;
      s.said = [o.human ? 'Palet repris !' : k.human ? 'On vous l’a chipé !' : 'Interception !', 0.7];
      sound.boing();
    }
  }
  function slide(run, dt, far) {
    const s = run.s, puck = s.puck;
    puck.free -= dt;
    if (puck.owner) {
      const k = puck.owner;
      k.hold += dt;
      puck.y = 0;
      puck.x = k.x + Math.sin(k.heading) * 0.85;
      puck.z = k.z + Math.cos(k.heading) * 0.85;
      return;
    }
    const drag = Math.exp(-s.type.drag * (puck.y > 0.05 ? 0.3 : 1) * dt), before = puck.z;
    puck.vx *= drag;
    puck.vz *= drag;
    puck.x += puck.vx * dt;
    puck.z += puck.vz * dt;
    puck.vy -= 9.8 * dt;
    puck.y += puck.vy * dt;
    if (puck.y <= 0) (puck.y = 0), (puck.vy = puck.vy < -2 ? -puck.vy * 0.3 : 0);
    for (const [axis, speed, edge] of [['x', 'vx', H.w - s.type.r], ['z', 'vz', H.d - s.type.r]]) {
      if (Math.abs(puck[axis]) <= edge) continue;
      puck[axis] = Math.sign(puck[axis]) * edge;
      puck[speed] *= -0.75;
      sound.tone(190, 0.05, { type: 'square', gain: 0.04 });
    }
    for (const g of s.keepers) {
      const at = g.z;
      if ((before - at) * (puck.z - at) > 0 || Math.abs(puck.x - g.x) > 0.62 + s.type.r || puck.vz * g.end <= 0 || puck.y > 1.35 || g.cool > 0) continue;
      // L'arrêt : le palet reste devant lui, et il pourra le relancer.
      Object.assign(puck, { z: at - g.end * 0.6, vz: puck.vz * -0.2, vx: (puck.x - g.x) * 3, vy: 0, free: 0.2, to: null });
      s.said = ['Arrêt du gardien !', 0.9];
      sound.tone(260, 0.12, { type: 'square', gain: 0.07, to: 140 });
    }
    for (const end of [-1, 1]) {
      const at = end * far;
      if ((before - at) * (puck.z - at) > 0 || Math.abs(puck.x) >= H.goal || puck.vz * end <= 0 || s.ready > 0) continue;
      if (puck.y > H.bar) {
        s.said = ['Au-dessus !', 0.8];
        continue;
      }
      const who = end < 0 ? 0 : 1; // la cage du nord compte pour le joueur 1
      s.score[who]++;
      nets[end < 0 ? 0 : 1].hit = 1;
      s.said = [s.duel ? `But du joueur ${who + 1} !` : who ? 'But encaissé…' : 'BUT !', 1.6];
      if (!who || s.duel) {
        sound.cheer?.();
        ctx.confetti.burst(new THREE.Vector3(X + puck.x, 2.2, Z + at), 70, 5, 0.6);
      }
      return restart(run, who ? 1 : -1);
    }
    // Ramasser un palet libre : le destinataire d'une passe la prend même si elle arrive vite.
    if (puck.free > 0 || puck.y > 0.5) return;
    const v = Math.hypot(puck.vx, puck.vz);
    const taker = s.all.filter((k) => k.cool <= 0 && dist(k, puck) < 0.9 + s.type.r && v < (k === puck.to || k.human ? 24 : 11)).sort((a, b) => dist(a, puck) - dist(b, puck))[0];
    if (taker) Object.assign(puck, { owner: taker, to: null }), Object.assign(taker, { hold: 0, think: s.level.think * (0.6 + run.random() * 0.8) });
  }

  // ---------- Les équipes : les mêmes idées des deux côtés ----------
  function play(run, goal, dt, still) {
    const s = run.s, puck = s.puck, owner = puck.owner, far = line(), team = s.npcs.filter((k) => k.goal === goal);
    if (!team.length) return;
    const ours = owner?.goal === goal, humans = s.skaters.filter((k) => k.goal === goal), plan = goal < 0 ? s.plan : PLANS[0][1];
    // Un seul va au palet, sauf si un joueur de l'équipe est déjà dessus.
    const busy = humans.some((k) => dist(k, puck) < 2.2), chaser = !ours && !busy ? [...team].sort((a, b) => dist(a, puck) - dist(b, puck))[0] : null;
    team.forEach((k, i) => {
      k.cool -= dt;
      let tx, tz, speed = s.level.speed;
      if (owner === k) {
        k.think -= dt;
        // Le porteur va au but en contournant celui qui le gêne.
        const rival = s.all.filter((o) => o.goal !== goal).sort((a, b) => dist(a, k) - dist(b, k))[0], near = rival ? dist(rival, k) : 9;
        tx = k.x * 0.5 + Math.sin(run.time * 1.3 + k.weave) * 2.5 + (near < 2.6 ? Math.sign(k.x - rival.x || 1) * 3 : 0);
        tz = goal * (far - 2.5);
        speed *= 0.92;
        const left = Math.abs(goal * far - k.z);
        if (!still && k.think <= 0) {
          k.think = s.level.think * (0.5 + run.random() * 0.6);
          const mates = s.all.filter((o) => o !== k && o.goal === goal && room(s, o) > 1.8), human = mates.find((o) => o.human);
          const to = human && run.random() < plan.give ? human : mates.sort((a, b) => (b.z - a.z) * goal)[0];
          const ahead = to && (to.z - k.z) * goal > (near < 2 ? -4 : 1);
          if (left < s.level.range && (near < 2 || k.hold > 0.8)) shoot(run, k, { x: (run.random() < 0.5 ? -1 : 1) * (H.goal - 0.4), z: goal * (far + 1) }, 0.2 + run.random() * 0.5, H.bar > 1.8 && run.random() < 0.3);
          else if (ahead && (near < 2.2 || to === human || k.hold > 1.6) && run.random() < Math.max(s.level.pass, to === human ? plan.give : 0)) give(s, k, to, 0.4);
          else if (k.hold > 4) shoot(run, k, { x: 0, z: goal * (far + 1) }, 0.6);
        }
      } else if (k === chaser || puck.to === k) {
        const lead = owner ? 0.15 : 0.3;
        tx = puck.x + (owner ? owner.vx : puck.vx) * lead;
        tz = puck.z + (owner ? owner.vz : puck.vz) * lead;
        speed *= 1.06;
      } else if (ours) {
        // Se démarquer devant, chacun dans son couloir.
        tx = k.lane * H.w * 0.85 + Math.sin(run.time * 0.8 + k.weave) * 1.2;
        tz = clamp(puck.z + goal * (4 - plan.line * 0.5 - (i % 2) * 2.5), -far + 2.5, far - 2.5);
        speed *= 0.95;
      } else {
        // Défendre : entre le palet et sa cage.
        const home = -goal * far, t = 0.35 + (i % 3) * 0.18 + plan.line * 0.03;
        tx = puck.x * (1 - t) + k.lane * 2.5;
        tz = puck.z + (home - puck.z) * t;
        speed *= 0.9;
      }
      // On ne se marche pas dessus entre partenaires.
      for (const o of s.all) if (o !== k && o.goal === goal && dist(o, k) < 1.5) (tx += (k.x - o.x) * 1.5), (tz += (k.z - o.z) * 1.5);
      glide(k, tx, tz, still ? 0 : speed, dt, run.time);
    });
  }

  // Le gardien : il suit le palet, sort le prendre quand il traîne devant lui, puis passe ou dégage.
  function guard(run, g, dt, still) {
    const s = run.s, puck = s.puck, home = g.end * (line() - 0.45), mine = puck.owner === g;
    g.cool -= dt;
    const slow = !puck.owner && Math.hypot(puck.vx, puck.vz) < 7 && puck.y < 0.4, gap = Math.hypot(puck.x, puck.z - home);
    const rival = s.all.reduce((m, o) => (o.goal === g.goal ? m : Math.min(m, dist(o, puck))), 9);
    const go = !still && slow && g.cool <= 0 && gap < 4 && Math.abs(puck.z) < line() && Math.hypot(g.x - puck.x, g.z - puck.z) < rival + 0.6;
    const pace = s.nimble * (go ? 1.25 : 1);
    const wx = go ? puck.x : mine ? g.x * 0.9 : clamp(puck.x, -H.goal + 0.55, H.goal - 0.55), wz = go ? puck.z + g.end * 0.4 : home;
    g.z ??= home;
    const px = g.x, pz = g.z;
    g.x += clamp(wx - g.x, -pace * dt, pace * dt);
    g.z += clamp(wz - g.z, -pace * dt, pace * dt);
    Object.assign(g, { vx: (g.x - px) / Math.max(dt, 1e-4), vz: (g.z - pz) / Math.max(dt, 1e-4), heading: g.end < 0 ? 0 : Math.PI });
    if (go && Math.hypot(g.x - puck.x, g.z - puck.z) < 1) Object.assign(puck, { owner: g, to: null }), Object.assign(g, { hold: 0, wait: 0.5 + run.random() * 0.6 });
    if (puck.owner === g && g.hold > g.wait) {
      // Le partenaire le plus libre ; sans personne, un long tir vers l'autre cage.
      const free = s.all.filter((o) => o.goal === g.goal).sort((a, b) => room(s, b) + (b.human ? 1 : 0) - room(s, a) - (a.human ? 1 : 0))[0];
      if (free && room(s, free) > 1.6 && run.random() < 0.85) (give(s, g, free, 0.45), (s.said = ['Le gardien relance !', 0.7]));
      else (shoot(run, g, { x: (run.random() - 0.5) * H.goal * 2, z: g.goal * (line() + 1) }, 0.9, run.random() < 0.4), (s.said = ['Le gardien dégage !', 0.7]));
      g.cool = 0.8;
    }
    g.g.position.set(X + g.x, 0.03, Z + g.z);
    g.g.rotation.y = g.heading;
    g.rider.pose = go || mine ? 'patin' : Math.abs(puck.z - g.end * line()) < 6 ? 'ski' : 'idle';
    g.rider.speed = Math.hypot(g.vx, g.vz);
    g.rider.update(run.time);
  }
  Object.assign(set, activity(ctx, {
    id: 'hockey', name: 'Le hockey sur glace',
    inside: (x, z) => Math.abs(x - H.x) < Math.max(9, H.w) + 3.5 && Math.abs(z - H.z) < H.d + 1.5,
    spot: [H.x + 10.8, H.z, 'Jouer au hockey', 'Jouer'],
    settings: [
      ['equipes', 'Équipes', TEAMS, 2], ['niveau', 'Niveau des deux équipes', LEVEL, 1], ['tactique', 'Vos coéquipiers', PLANS], ['gardien', 'Gardiens', KEEPERS, 2], ['taille', 'Patinoire', SIZES, 2],
      ['cages', 'Hauteur des cages', CAGES, 2], ['duree', 'Durée', TIMES, 2], ['victoire', 'Victoire', WINS], ['palet', 'Palet', PUCKS], ['maillot', 'Maillot', COLOURS, 1],
    ],
    onSet: (key, value) => {
      if (key !== 'taille' && key !== 'cages') return;
      Object.assign(H, value);
      build();
    },
    defis: [match],
  }));
}
