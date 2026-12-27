// L'igloo : on le bâtit bloc par bloc. Le bloc se balance au-dessus de sa place : A le pose quand il
// est aligné. Une fois le toit fermé, on entre.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, cone, ball, put, group } from '../park/kit.js';
import { O, clamp, COLOURS, activity, cue, stage } from './commun.js';

const AT = { x: -19, z: 30 };
const SIZES = [['Tout petit', 3], ['Petit', 4], ['Moyen', 5], ['Grand', 6], ['Géant', 7]];
const BLOCKS = [['Neige blanche', '#f7fbff'], ['Glace bleue', '#a9dcf5'], ['Glace rose', '#ffc7dc'], ['Glace verte', '#bdf0d2'], ['Glace dorée', '#ffe59a']];
const DOORS = [['Arche', 0], ['Tunnel court', 1.2], ['Long tunnel', 2.6], ['Porte en bois', 0.9], ['Rideau rouge', 0.5]];
const INSIDE = [['Lanterne', 'lantern'], ['Feu de camp', 'fire'], ['Coussins', 'cushions'], ['Table et chocolat', 'table'], ['Peluches', 'toys']];
const BLOCK = 0.72, HIGH = 0.52;

export function igloo(ctx) {
  const X = O.x + AT.x, Z = O.z + AT.z, wood = paint('#8a5a3b');
  const home = group(ctx.moving, X, 0, Z);
  // Le plan : des anneaux de blocs de plus en plus serrés ; l'entrée regarde vers le sud.
  const plan = (rows) => {
    const radius = rows * 0.5 + 0.55, out = [];
    for (let r = 0; r < rows; r++) {
      const lift = (r / rows) * (Math.PI / 2) * 0.96, ring = radius * Math.cos(lift), y = radius * 0.86 * Math.sin(lift) + HIGH / 2;
      const n = Math.max(3, Math.round((Math.PI * 2 * ring) / BLOCK));
      for (let i = 0; i < n; i++) {
        const a = ((i + (r % 2) * 0.5) / n) * Math.PI * 2;
        const gap = Math.atan2(Math.sin(a), Math.cos(a));
        if (y < 1.6 && Math.abs(gap) < 0.62 / Math.max(0.6, ring) + 0.04) continue; // la porte
        out.push({ a, ring, y, lift, w: (Math.PI * 2 * ring) / n });
      }
    }
    return { radius, out, top: radius * 0.86 + HIGH * 0.35 };
  };
  const block = (parent, slot, color, off = 0) => {
    const b = put(parent, box(slot.w * 0.97, HIGH, 0.34, 0.07), paint(color, { rough: 0.55 }), [0, 0, 0]);
    b.position.set(Math.sin(slot.a + off) * slot.ring, slot.y, Math.cos(slot.a + off) * slot.ring);
    b.rotation.order = 'YXZ';
    b.rotation.set(-slot.lift, slot.a + off, off * 0.6);
    return b;
  };
  const door = (parent, radius, length, name, color, flag) => {
    const g = group(parent, 0, 0, radius);
    for (const s of [-1, 1]) put(g, box(0.34, 1.5, Math.max(0.4, length), 0.08), paint(color), [s * 0.82, 0.75, Math.max(0.4, length) / 2 - 0.2]);
    put(g, cyl(0.99, 0.99, Math.max(0.4, length), 24, ).rotateX(Math.PI / 2), paint(color, { rough: 0.55 }), [0, 1.42, Math.max(0.4, length) / 2 - 0.2]).scale.y = 0.45;
    if (name === 'Porte en bois') {
      put(g, box(1.3, 1.4, 0.1, 0.05), wood, [0.6, 0.7, length + 0.25], [0, -1.1, 0]);
      put(g, ball(0.06), paint('#ffc531', { metal: 0.8, rough: 0.3 }), [0.45, 0.75, length + 0.7]);
    }
    if (name === 'Rideau rouge') for (let i = -2; i <= 2; i++) if (i) put(g, box(0.24, 1.35, 0.06, 0.02), paint('#c0405a'), [i * 0.27, 0.72, length]);
    // Le drapeau sur le toit.
    put(parent, cyl(0.04, 0.04, 1.2, 6), wood, [0, radius * 0.86 + 0.7, 0]);
    put(parent, box(0.62, 0.4, 0.04, 0.01), paint(flag), [0.33, radius * 0.86 + 1.05, 0]);
  };
  const furnish = (parent, kind) => {
    const g = group(parent, 0, 0, -0.5);
    if (kind === 'lantern') {
      put(g, cyl(0.2, 0.24, 0.1, 12), wood, [0, 0.05, 0]);
      put(g, box(0.3, 0.4, 0.3, 0.06), glow('#ffd07a', 1.2, 2.6), [0, 0.32, 0]);
      put(g, cone(0.26, 0.18, 4), wood, [0, 0.62, 0]);
    } else if (kind === 'fire') {
      for (let i = 0; i < 4; i++) put(g, cyl(0.09, 0.09, 0.8, 8).rotateZ(Math.PI / 2), wood, [0, 0.1, 0], [0, i * 0.79, 0]);
      for (let i = 0; i < 3; i++) put(g, cone(0.2 - i * 0.05, 0.6 - i * 0.12, 8), glow(['#ff7a2e', '#ffb52e', '#ffe27a'][i], 1.4, 2.8), [(i - 1) * 0.12, 0.4, 0]);
    } else if (kind === 'cushions') {
      for (const [x, z, c] of [[-0.6, 0, '#e2475f'], [0.6, 0.1, '#3f7fd8'], [0, -0.6, '#ffc531'], [0, 0.45, '#7c5cd6']]) put(g, box(0.6, 0.2, 0.6, 0.1), paint(c), [x, 0.1, z]);
    } else if (kind === 'table') {
      put(g, cyl(0.6, 0.6, 0.08, 20), wood, [0, 0.55, 0]);
      put(g, cyl(0.08, 0.14, 0.55, 8), wood, [0, 0.28, 0]);
      for (const x of [-0.26, 0.26]) {
        put(g, cyl(0.11, 0.09, 0.18, 12), paint('#e2475f'), [x, 0.68, 0]);
        put(g, cyl(0.09, 0.09, 0.02, 12), paint('#6a3d22'), [x, 0.775, 0]);
      }
    } else {
      [['#c98a52', -0.55], ['#fff7ef', 0], ['#7c5cd6', 0.55]].forEach(([c, x]) => {
        put(g, ball(0.24), paint(c), [x, 0.24, 0]);
        put(g, ball(0.17), paint(c), [x, 0.6, 0]);
        for (const s of [-1, 1]) put(g, ball(0.07), paint(c), [x + s * 0.13, 0.75, 0]);
      });
    }
  };
  const set = {};
  // L'igloo déjà bâti : il reste là, avec les choix du moment.
  let shape = plan(SIZES[2][1]), roof = [], built = null;
  const rebuild = (count = Infinity, offsets = []) => {
    home.clear();
    roof = [];
    shape = plan(set.opt ? set.opt('taille') : SIZES[2][1]);
    const color = set.opt ? set.opt('blocs') : BLOCKS[0][1];
    shape.out.slice(0, count).forEach((slot, i) => {
      const b = block(home, slot, color, offsets[i] ?? 0);
      if (slot.y > 1.1) roof.push(b);
    });
    if (count >= shape.out.length) {
      door(home, shape.radius - 0.15, set.opt('porte'), DOORS[set.chosen.porte][0], color, set.opt('drapeau'));
      furnish(home, set.opt('interieur'));
    }
    applyStyle(home);
  };
  // On ne traverse pas les murs : seule la porte laisse passer.
  ctx.updaters.push((dt, time, walkers) => {
    if (!built) return;
    for (const w of walkers) {
      const dx = w.pos.x - X, dz = w.pos.z - Z, d = Math.hypot(dx, dz), R = shape.radius;
      if (!d || Math.abs(d - R) > 0.55 || (dz > 0 && Math.abs(dx) < 0.66)) continue;
      const to = d < R ? R - 0.55 : R + 0.55;
      w.pos.x = X + (dx / d) * to;
      w.pos.z = Z + (dz / d) * to;
    }
    // Dedans, le haut du toit s'efface pour qu'on voie.
    const within = walkers.some((w) => Math.hypot(w.pos.x - X, w.pos.z - Z) < shape.radius - 0.2);
    for (const b of roof) b.visible = !within;
  });

  const work = {
    id: 'batir', name: 'Bâtir l’igloo', kind: 'monde', verb: 'Poser le bloc', team: true, freeze: true,
    rule: 'Appuyez sur A quand le bloc est bien au-dessus de sa place.',
    result: (run) => `Solidité : ${run.score} %`,
    start(run) {
      built = null;
      const restore = stage(ctx, run, { x: AT.x, z: AT.z + 7, facing: Math.PI, dist: 9, pitch: 0.55 });
      run.walkers.forEach((w, i) => w.pos.set(X - 4.5 + i * 9, 0, Z + 5));
      run.walkers.forEach((w) => (w.camYaw = 0));
      run.s = { restore, at: 0, offsets: [], quality: 0, swing: 0, wait: 0.4, phase: 'pose', said: null, auto: 0 };
      rebuild(0);
    },
    action(run) {
      const s = run.s;
      if (s.phase !== 'pose' || s.wait > 0 || !s.moving) return;
      const err = Math.abs(s.off);
      if (err > 0.5) {
        s.said = ['Trop à côté : le bloc glisse, recommencez', 1];
        s.wait = 0.45;
        sound.boing();
        return;
      }
      const perfect = err < 0.16;
      // La même main pose les blocs voisins : la construction avance par paquets.
      const n = Math.min(shape.out.length - s.at, Math.max(1, Math.round(shape.out.length / 22)));
      for (let i = 0; i < n; i++) s.offsets.push((perfect ? 0 : s.off * 0.25) * (i ? 0.4 : 1));
      s.quality += n * (perfect ? 1 : 1 - err);
      s.at += n;
      s.wait = 0.22;
      s.said = [perfect ? 'Parfait !' : 'Posé, un peu de travers', 0.7];
      sound.note(perfect ? 7 + (s.at % 8) : 4, 0.12);
      rebuild(s.at, s.offsets);
      s.moving = null;
    },
    update(run, dt) {
      const s = run.s;
      s.wait -= dt;
      if (s.said && (s.said[1] -= dt) <= 0) s.said = null;
      for (const w of run.walkers) w.vel.set(0, 0, 0);
      const total = shape.out.length;
      run.status(`Blocs : ${s.at} / ${total}`, s.at ? `${Math.round((s.quality / s.at) * 100)} %` : '');
      run.score = s.at ? Math.round((s.quality / s.at) * 100) : 0;
      if (s.phase === 'pose') {
        const slot = shape.out[s.at];
        if (!slot) {
          s.phase = 'fini';
          s.wait = 3.4;
          built = true;
          rebuild(Infinity, s.offsets);
          sound.star();
          sound.cheer?.();
          ctx.confetti.burst(new THREE.Vector3(X, shape.top + 1.5, Z), 90, 5, 0.6);
          return;
        }
        if (!s.moving || s.moving.parent !== home) {
          s.moving = block(home, slot, '#ffd23f');
          applyStyle(s.moving);
        }
        s.swing += dt * (2.2 + (s.at / total) * 1.6);
        s.off = Math.sin(s.swing) * 0.85;
        s.moving.position.set(Math.sin(slot.a + s.off) * slot.ring, slot.y + 0.55, Math.cos(slot.a + s.off) * slot.ring);
        s.moving.rotation.y = slot.a + s.off;
        cue(run, s.said?.[0] ?? 'A quand le bloc doré est aligné');
        return;
      }
      cue(run, 'Terminé ! Vous pouvez entrer par la porte.');
      if (s.wait <= 0) run.end(true, 'Votre igloo est debout !');
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      s.restore();
      if (built) rebuild(Infinity, s.offsets);
      else rebuild(0);
    },
  };
  Object.assign(set, activity(ctx, {
    id: 'igloo', name: 'L’igloo',
    inside: (x, z) => Math.hypot(x - AT.x, z - AT.z) < 9,
    spot: [AT.x, AT.z + 7, 'Bâtir un igloo', 'Bâtir'],
    settings: [['taille', 'Taille', SIZES, 1], ['blocs', 'Blocs', BLOCKS], ['porte', 'Entrée', DOORS, 1], ['interieur', 'À l’intérieur', INSIDE], ['drapeau', 'Drapeau', COLOURS, 0]],
    onSet: () => built && rebuild(),
    defis: [work],
  }));
  // Des blocs de glace attendent à côté.
  for (let i = 0; i < 9; i++) put(ctx.still, box(0.7, 0.5, 0.45, 0.07), paint('#dff1ff', { rough: 0.5 }), [X + 5.6 + (i % 3) * 0.75, 0.26 + Math.floor(i / 3) * 0.51, Z - 2]);
  ctx.solids.push({ x: X + 6.3, z: Z - 2, r: 1.2, h: 1.6 });
}
