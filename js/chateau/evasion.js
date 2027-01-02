// L'évasion du donjon : des salles en enfilade, vues d'en haut, tirées au hasard à chaque partie.
// Chaque énigme résolue lève la herse de la salle suivante.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, put, group, bake, board } from '../park/kit.js';
import { cue as line } from '../hiver/commun.js';
import { C, KEEP, SALLES, addRooms, attraction, survol, chrono, wipe, repose, oeil, pierre, pave, bloc } from './lieu.js';
import { ENIGMES as ANCIENNES } from './enigmes.js';
import { ENIGMES2 } from './enigmes2.js';
import { HISTOIRES, LOOK2, decors } from './histoires.js';

const ENIGMES = { ...ANCIENNES, ...ENIGMES2 };

const AT = [0, KEEP.z + KEEP.d / 2 + 3.2], W = 15, D = 12.4, PITCH = 17, DOOR = 1.5;
const DUREES = [['Sans limite', 0], ['5 minutes', 5], ['8 minutes', 8], ['12 minutes', 12], ['20 minutes', 20]];
const NOMBRE = [['3 salles', 3], ['4 salles', 4], ['5 salles', 5], ['7 salles', 7], ['10 salles', 10], ['Les 20 salles', 20]];
const NIVEAU = [['Très facile', 0], ['Facile', 1], ['Moyenne', 2], ['Difficile', 3], ['Diabolique', 4]];
const AMBIANCES = [['Une par salle', null], ['La crypte aux chandelles', 'crypte'], ['Le laboratoire d’alchimie', 'labo'], ['La bibliothèque ensorcelée', 'livres'], ['La glacière de cristal', 'glace'], ['La salle au trésor', 'tresor']];
const INDICES = [['Aucun', 0], ['1 indice', 1], ['3 indices', 3], ['5 indices', 5], ['Illimités', 99]];
// La consigne passe en bas : les énigmes se lisent en haut de la salle.
const cue = (run, text) => { line(run, text); const p = run.stage.querySelector('.consigne'); if (p && !p.style.bottom) Object.assign(p.style, { top: 'auto', bottom: '92px' }); };
const DUO = [['On coopère', 'coop'], ['On fait la course', 'course']];
const LOOK = {
  crypte: { floor: ['#5f5878', '#3a3450'], wall: ['#8d84a8', '#5b5374'], trim: '#c9b6ff' }, labo: { floor: ['#5f7a66', '#37493c'], wall: ['#8fae97', '#5a7461'], trim: '#8dffa8' }, livres: { floor: ['#a5714a', '#6a4427'], wall: ['#c9a27a', '#8a6646'], trim: '#ffcf8a' },
  glace: { floor: ['#a9d8f0', '#6aa8cc'], wall: ['#d3eefb', '#8fc4e0'], trim: '#8fe4ff' }, tresor: { floor: ['#b98f45', '#7a5a24'], wall: ['#dcc08a', '#a5854c'], trim: '#ffd86a' },
  ...LOOK2,
};

export function evasion(ctx) {
  const root = group(ctx.root, C.x + SALLES.x, 0, C.z + SALLES.z), set = {}, games = new Map(), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 }), dark = paint('#2b2440');
  root.visible = false;
  {
    const night = new THREE.Mesh(new THREE.PlaneGeometry(900, 700).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0e0a1c', fog: false }));
    night.position.set(60, -1.1, -90);
    root.add(night);
  }
  {
    const sign = board('L’évasion du donjon', '#3f5aa8', 5.4, 0.95);
    sign.position.set(0, 7.3, KEEP.z + KEEP.d / 2 + 1.05);
    ctx.live.add(sign);
  }
  const looksOf = (run) => { const h = HISTOIRES[set.chosen.histoire] ?? HISTOIRES[0]; return h[1] === 'surprise' ? run.pick(HISTOIRES.slice(1)) : h; };
  const dehors = decors(root);
  const rects = () => { const all = []; for (const g of games.values()) all.push(...g.rects); addRooms(all); };

  // ---------- Bâtir une salle ----------
  function salle(game, k, look, id) {
    const { run } = game, ox = game.lane * 70, oz = -k * PITCH, g = group(game.g, ox, 0, oz), fixed = group(g), L = LOOK[look], wall = pierre(...L.wall), cap = paint(L.trim, { rough: 0.7 });
    const wx = C.x + SALLES.x + ox, wz = C.z + SALLES.z + oz;
    const floor = put(fixed, new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), pave(...L.floor)), uv = floor.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 1.7);
    put(fixed, box(W + 2, 1, D + 6, 0.1), dark, [0, -0.56, -1]);
    for (const s of [-1, 1]) {
      put(fixed, bloc(0.8, 3.6, D + 1), wall, [s * (W / 2 + 0.4), 1.8, 0]); put(fixed, box(1, 0.2, D + 1.2, 0.05), cap, [s * (W / 2 + 0.4), 3.66, 0]);
      const half = (W / 2 - DOOR) + 0.8, x = s * (DOOR + half / 2);
      put(fixed, bloc(half, 3.6, 0.8), wall, [x, 1.8, -D / 2 - 0.4]); put(fixed, box(half, 0.2, 1, 0.05), cap, [x, 3.66, -D / 2 - 0.4]);
      put(fixed, bloc(half, 0.7, 0.6), wall, [x, 0.35, D / 2 + 0.3]); put(fixed, box(half, 0.14, 0.8, 0.04), cap, [x, 0.74, D / 2 + 0.3]);
      // Le couloir vers la salle suivante.
      put(fixed, bloc(0.5, 1.2, PITCH - D - 0.4), wall, [s * (DOOR + 0.25), 0.6, -D / 2 - (PITCH - D) / 2]);
      put(fixed, cyl(0.3, 0.36, 4.2, 12), cap, [s * (DOOR + 0.1), 2.1, -D / 2 + 0.1]); put(fixed, ball(0.36), gold, [s * (DOOR + 0.1), 4.4, -D / 2 + 0.1]);
      put(fixed, cyl(0.06, 0.08, 0.8, 7), dark, [s * (W / 2 - 0.35), 2.2, -D / 2 + 0.5]); put(fixed, cone(0.18, 0.6, 8), glow('#ffae3a', 1.5, 3), [s * (W / 2 - 0.35), 2.9, -D / 2 + 0.5]);
      for (const z of [-2.6, 2.7]) {
        const p = group(fixed, s * (W / 2 - 1.05), 0, z);
        if (look === 'glace') for (let i = 0; i < 5; i++) put(p, cone(0.3 + run.random() * 0.2, 1.4 + run.random() * 1.6, 6), i % 2 ? glow('#9fe8ff', 0.5, 1.3) : paint('#dff6ff', { rough: 0.1 }), [s * 0.3 + (run.random() - 0.5) * 0.8, 0.8, -1.3 + i * 0.65], [(run.random() - 0.5) * 0.4, 0, (run.random() - 0.5) * 0.4]);
        else { (LOOK2[look]?.props ?? ctx.props[look])(p, s, run.random); if (look === 'tresor') { p.scale.setScalar(0.74); p.position.x += s * 0.3; } }
      }
    }
    const passage = put(fixed, new THREE.PlaneGeometry(DOOR * 2, PITCH - D).rotateX(-Math.PI / 2), pave(...L.floor), [0, 0.005, -D / 2 - (PITCH - D) / 2]);
    passage.receiveShadow = true;
    // La herse, et l'œil de la porte : rouge fermé, vert ouvert.
    const gate = group(g, 0, 0, -D / 2 - 0.35);
    for (let i = -3; i <= 3; i++) { put(gate, box(0.12, 3.2, 0.12, 0.02), paint('#6a6580', { metal: 0.6, rough: 0.35 }), [i * 0.44, 1.6, 0]); put(gate, cone(0.1, 0.3, 4), paint('#6a6580'), [i * 0.44, -0.05, 0], [Math.PI, 0, 0]); }
    for (const y of [0.6, 1.6, 2.6]) put(gate, box(DOOR * 2, 0.12, 0.16, 0.02), paint('#6a6580', { metal: 0.6, rough: 0.35 }), [0, y, 0]);
    const eye = put(g, ball(0.34, 18, 12), glow('#ff4a4a', 1.3, 2.8), [0, 4, -D / 2 + 0.1]);
    put(fixed, box(DOOR * 2 + 0.9, 0.5, 0.9, 0.1), cap, [0, 3.75, -D / 2 - 0.3]);
    bake(fixed);
    const room = {
      g, k, gate, eye, won: false, n: set.opt('niveau'), random: run.random, rand: run.rand, pick: run.pick, shuffle: run.shuffle, solids: [], wx, wz,
      rect: [wx - 5.1, wz - D / 2 + 0.75, wx + 5.1, wz + D / 2 - 0.7], hall: [wx - DOOR + 0.55, wz - PITCH + D / 2 - 1.2, wx + DOOR - 0.55, wz - D / 2 + 1.2],
      solid(x, z, r) { const o = { x: wx + x, z: wz + z, r }; room.solids.push(o); ctx.solids.push(o); },
      say: (text) => say(game, text),
      oops(text) { run.flash(); sound.tone(150, 0.3, { type: 'triangle', gain: 0.14, to: 80 }); say(game, text); game.slips++; if (run.lives !== null && --run.lives <= 0) game.lost = 'Trois erreurs : la porte reste fermée…'; },
      win() { if (room.won) return; room.won = true; game.solved++; game.opened = 0; sound.star(); eye.userData.pair = glow('#5dff9a', 1.5, 3); applyStyle(eye); ctx.confetti.burst(new THREE.Vector3(wx, 2.4, wz - 3), 50, 5, 0.5, '#ffd23f'); say(game, k + 1 < game.total ? 'La herse se lève !' : 'La dernière porte s’ouvre !'); if (k + 1 < game.total) { game.rects.push(room.hall, game.rooms[k + 1].rect); rects(); } },
    };
    room.puzzle = ENIGMES[id](room);
    applyStyle(g);
    return room;
  }
  const say = (game, text, long = 4) => { game.talk = { text, left: long }; };

  const DEFS = { evasion: ['La grande évasion', 'Résolvez l’énigme de chaque salle pour sortir'], eclair: ['L’évasion éclair', 'Toutes les salles, le plus vite possible'], coeurs: ['Trois erreurs, pas une de plus', 'Réfléchissez avant d’agir'] };
  const defi = (mode) => ({
    id: `evasion-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: 'Toucher', rule: DEFS[mode][1], low: mode === 'eclair',
    get team() { return set.opt('duo') === 'coop'; },
    buttons: [{ key: 'a', label: 'Toucher' }, { key: 'x', label: 'Indice' }, { key: 'y', label: 'Changer la vue' }],
    result: (run) => (mode === 'eclair' ? `Temps : ${chrono(run.score)}` : `Salles ouvertes : ${run.s?.solved ?? 0} sur ${run.s?.total ?? 0} · Temps : ${Math.floor((run.s?.t ?? 0) / 60)} min ${Math.floor((run.s?.t ?? 0) % 60)} s`),
    start(run) {
      const g = group(root), lane = run.match && !run.def.team ? run.p.n - 1 : 0, total = set.opt('salles'), one = set.opt('ambiance');
      const game = (run.s = { run, g, lane, total, rooms: [], rects: [], solved: 0, slips: 0, at: 0, t: 0, hints: set.opt('indices'), talk: null, close: false, saved: [], opened: 1 });
      root.visible = true;
      const tale = looksOf(run);
      game.tale = tale;
      const looks = run.shuffle(tale[2]), ids = run.shuffle(Object.keys(ENIGMES));
      if (mode === 'coeurs') run.lives = 3;
      for (let k = 0; k < total; k++) game.rooms.push(salle(game, k, (tale[1] === 'donjon' ? one : null) ?? looks[k % looks.length], ids[k % ids.length]));
      game.rects = [game.rooms[0].rect];
      games.set(run, game);
      rects();
      ctx.area.grid?.dirty();
      // Le repère doré se pose sur ce que l'on peut toucher.
      game.marks = run.walkers.map(() => { const m = group(g); put(m, new THREE.TorusGeometry(0.95, 0.06, 6, 34).rotateX(Math.PI / 2), glow('#ffcf3a', 1, 2), [0, 0.07, 0]); put(m, cone(0.2, 0.42, 4), glow('#ffcf3a', 1, 2), [0, 3.1, 0], [Math.PI, 0, 0]); applyStyle(m); return m; });
      run.walkers.forEach((w, i) => {
        const p = run.def.team && run.match ? run.match.players[i] : run.p;
        game.saved.push({ w, p, indoor: w.indoor, eye: oeil(p, 50, 5) });
        w.stance = null; w.wear?.('walk');
        w.pos.set(game.rooms[0].wx + (run.walkers.length > 1 ? (i ? 1.2 : -1.2) : 0), 0, game.rooms[0].wz + 4.8);
        w.vel.set(0, 0, 0); w.facing = Math.PI; w.camYaw = 0; w.camPitch = 0.36;
      });
      run.p.guest.cut = true;
      dehors.show(tale[1]);
      say(game, tale[3], 5);
      ctx.rideau();
      sound.tone(98, 1.2, { type: 'triangle', gain: 0.16, to: 73 });
      tick(run, 0, mode);
    },
    action(run, cam, p) {
      const game = run.s, room = game.rooms[game.at], w = (p ?? run.p).walk, t = room.won ? null : closest(room, w);
      if (!t) return void sound.click(0);
      t.use();
    },
    button(run, key) {
      const game = run.s;
      if (key === 'y') return void (game.close = !game.close, run.walkers.forEach((w, i) => (game.saved[i].eye.view.cut = true)));
      const room = game.rooms[game.at];
      if (key !== 'x' || room.won) return;
      if (game.hints <= 0) return say(game, 'Vous n’avez plus d’indice.');
      game.hints--;
      sound.note(8, 0.15);
      say(game, room.puzzle.hint(), 7);
    },
    update(run, dt) { tick(run, dt, mode); },
    stop(run) {
      const game = run.s;
      if (!game) return;
      games.delete(run);
      rects();
      for (const room of game.rooms) for (const o of room.solids) ctx.solids.splice(ctx.solids.indexOf(o), 1);
      ctx.area.grid?.dirty();
      wipe(game.g);
      for (const { w, indoor, eye } of game.saved) { w.indoor = indoor ?? null; eye.rendre(); }
      for (const p of run.def.team && run.match ? run.match.players : [run.p]) { repose(p, AT[0], AT[1] + 2, 0); p.guest.cut = true; }
      root.visible = games.size > 0;
      if (!games.size) dehors.show(null);
    },
  });
  const local = { x: 0, z: 0 };
  const near = (room, w) => { local.x = w.pos.x - room.wx; local.z = w.pos.z - room.wz; return local; };
  function closest(room, w) { const q = near(room, w); let best = null, far = Infinity; for (const t of room.puzzle.things) { const d = Math.hypot(t.x - q.x, t.z - q.z); if (d < (t.r ?? 2) && d < far) (far = d, best = t); } return best; }
  function tick(run, dt, mode) {
    const game = run.s, limit = mode === 'evasion' ? set.opt('duree') * 60 : 0;
    game.t += dt;
    dehors.update(dt, run.time, game.rooms[game.at].wx - C.x - SALLES.x, game.rooms[game.at].wz - C.z - SALLES.z);
    let room = game.rooms[game.at];
    // On passe dans la salle suivante dès que l'un de nous y entre.
    const next = game.rooms[game.at + 1];
    if (room.won && next && run.walkers.some((w) => w.pos.z < next.wz + D / 2 - 0.4)) { game.at++; room = next; say(game, room.puzzle.name, 2.2); sound.note(4, 0.16); }
    for (const r of game.rooms) {
      r.g.visible = Math.abs(r.k - game.at) < 2;
      if (r.won) r.gate.position.y += (3.3 - r.gate.position.y) * Math.min(1, dt * 2.6);
      if (r.g.visible) r.puzzle.update(dt, run.time, r === room && !r.won ? run.walkers.map((w) => ({ x: w.pos.x - r.wx, z: w.pos.z - r.wz })) : []);
    }
    run.walkers.forEach((w, i) => {
      // Toute la salle d'un coup d'œil ; sur un écran étroit, la vue suit un peu le personnage.
      w.indoor = { dist: 13.5, pitch: 0.98, by: 'hiver' };
      const { eye: { view }, p } = game.saved[i], wide = p.camera?.aspect ?? innerWidth / innerHeight, far = THREE.MathUtils.clamp(1.5 / wide, 1, 1.45), x = wide < 1.25 ? (w.pos.x - room.wx) * 0.6 : 0;
      w.vitrine = game.close ? null : view;
      // À deux sur la même image, les boutons prennent le bas de l'écran : la salle remonte d'autant.
      const two = run.walkers.length > 1, low = two ? 1.6 : 0, back = far * (two ? 1.22 : 1);
      view.target.set(room.wx + x, 0, room.wz - 1.1 + low);
      view.pos.set(room.wx + x, 14.2 * back, room.wz - 1.1 + low + 8.6 * back);
      w.camYaw = 0;
      const t = room.won ? null : closest(room, w), m = game.marks[i];
      m.visible = Boolean(t);
      if (t) { m.position.set(t.x + room.g.position.x, 0, t.z + room.g.position.z); m.children[1].position.y = 3.1 + Math.sin(run.time * 5) * 0.14; }
    });
    if (game.talk && (game.talk.left -= dt) <= 0) game.talk = null;
    cue(run, game.talk?.text ?? (room.won ? (next ? 'Passez la porte du fond.' : '') : room.puzzle.text));
    const left = limit - game.t, clock = (v) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
    run.status(`Salle ${game.at + 1} sur ${game.total}`, `${limit ? clock(Math.max(0, left)) : clock(game.t)}${game.hints && game.hints < 90 ? ` · Indices : ${game.hints}` : ''}`);
    if (game.lost) return run.end(false, game.lost);
    if (limit && left <= 0) { run.score = game.solved; return run.end(false, 'Le temps est écoulé !'); }
    if (game.solved >= game.total && (game.out = (game.out ?? 0) + dt) > 2.2) {
      run.score = mode === 'eclair' ? Math.max(0.1, Math.round(game.t * 10) / 10) : game.total * 10 + (limit ? Math.round(left / 15) : 0) - game.slips;
      run.end(true, game.tale[4]);
    }
  }
  ctx.dark.push((guest) => { for (const [run] of games) if (run.p.guest === guest || (run.def.team && run.match?.players.some((p) => p.guest === guest))) return 0.3; return 0; });
  ctx.evasion = { games, ENIGMES };
  let show = null;
  Object.assign(set, attraction(ctx, {
    id: 'evasion', name: 'L’évasion du donjon', at: [AT[0], AT[1] + 1, 4.4], label: 'Tenter l’évasion', verb: 'Entrer',
    settings: [['histoire', 'Lieu de l’évasion', HISTOIRES], ['duree', 'Temps', DUREES, 3], ['salles', 'Nombre de salles', NOMBRE, 1], ['niveau', 'Difficulté', NIVEAU, 1], ['ambiance', 'Salles du donjon', AMBIANCES], ['indices', 'Indices', INDICES, 2], ['duo', 'À deux', DUO]],
    defis: ['evasion', 'eclair', 'coeurs'].map(defi),
    gestes: () => ({ up: ctx.cour.up, down: ctx.cour.down }),
    apercu: survol(ctx, {
      // Une vraie salle, dans l'ambiance choisie, avec une énigme prise au hasard.
      refresh() {
        show?.();
        const g = group(root), random = Math.random, run = { random, rand: (a, b) => a + random() * (b - a), pick: (l) => l[Math.floor(random() * l.length)], shuffle: (l) => l.map((v) => [random(), v]).sort((a, b) => a[0] - b[0]).map((e) => e[1]), lives: null, flash() {} };
        g.position.x = 300;
        const game = { run, g, lane: 0, total: 1, rooms: [], rects: [], solved: 0, slips: 0 }, room = (game.tale = looksOf(run), salle(game, 0, (game.tale[1] === 'donjon' ? set.opt('ambiance') : null) ?? run.pick(game.tale[2]), run.pick(Object.keys(ENIGMES))));
        room.puzzle.update(0.01, 0, []);
        dehors.show(game.tale[1]);
        dehors.update(0.01, 0, 300, 0);
        root.visible = true;
        show = () => { for (const o of room.solids) ctx.solids.splice(ctx.solids.indexOf(o), 1); ctx.area.grid?.dirty(); wipe(g); show = null; if (!games.size) dehors.show(null); root.visible = games.size > 0; };
      },
      around: () => ({ x: C.x + SALLES.x + 300, y: 0.6, z: C.z + SALLES.z - 0.6, far: 10.5, high: 10.5, from: 0, span: 0.35 }),
      close() { show?.(); },
    }),
  }));
}
