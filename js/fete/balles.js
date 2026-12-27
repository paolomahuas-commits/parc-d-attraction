// La mer de balles : taille et fond au choix, un plongeoir ou une passerelle à toboggan, des
// visiteurs avec qui la partager, deux gestes et trois défis.
import { THREE, mat, applyStyle, instanced, setInstance } from '../core.js';
import { FETE, PLAINE } from '../layout.js';
import { occupy, fence, inPlaine } from '../park/plaine.js';
import { paintedBalls, stageFor } from './balles-jeux.js';
import { bakeByArea } from '../park/kit.js';
import { Visitor } from '../park/crowd.js';
import { paint, cyl, ball, ring, put, group, banner, COLORS } from './outils.js';
import { addSurface, removeSurface } from './sols.js';
import { swapSolids } from './dedales.js';
import { sound } from '../audio.js';

const onFoot = (p) => p.walk.hero.id === 'walk' && !p.guest.riding && (!p.walk.stance || ['balls', 'zip'].includes(p.walk.stance.kind));

const SIZES = [5, 10, 20, 50, 100, 200]; // en mètres de large
// « h » : le fond, en mètres. Au-delà de la taille humaine, on flotte avec la tête à la surface.
const DEPTHS = [
  { name: 'aux chevilles', said: 'jusqu’aux chevilles', h: 0.45, drag: 0.8 }, { name: 'à la taille', said: 'jusqu’à la taille', h: 0.95, drag: 2.2 },
  { name: 'aux épaules', said: 'jusqu’aux épaules', h: 1.4, drag: 3.6 },
  ...[5, 20, 50, 100, 200].map((h) => ({ name: `${h} m`, said: `sur ${h} mètres de fond`, h, drag: 3 })),
];
const FLOORS = ['aucun', 'plongeoir', 'passerelle et toboggan', 'tour à sauter', 'toboggan en spirale', 'pont de singe', 'filet à grimper', 'tyrolienne', 'canon à balles', 'cabane perchée'];
const CROWDS = [0, 3, 8, 15, 24];
const R_BALL = 0.25, MOST = 6200;
const BOARD = 3;
const NEAR = 15; // dans les très grandes mers, les vraies balles entourent le promeneur ; le reste est peint

export function ballPool(ctx) {
  const c = FETE.balles;
  const pool = instanced(new THREE.SphereGeometry(R_BALL, 8, 6), mat('#ffffff', { realColor: '#ffffff', rough: 0.45 }), MOST, { parent: ctx.moving, cast: false });
  const color = new THREE.Color();
  for (let i = 0; i < MOST; i++) pool.setColorAt(i, color.set(COLORS[i % 6]));
  pool.frustumCulled = false;
  const all = group(ctx.root), stage = group(ctx.root), friends = group(ctx.moving);
  let size = 1, depth = 1, floor = 0, crowd = 1, items = [], solids = [], surfaces = [], awake = 0;
  const hidden = new Map(); // les promeneurs enfouis, et les balles qui les recouvrent
  const radius = () => SIZES[size] / 2;
  // Plus de 20 mètres de large ou un fond géant : la mer part dans la plaine des géants.
  const far = () => SIZES[size] > 20 || DEPTHS[depth].h > 2;
  const local = () => Math.min(DEPTHS[depth].h, 1.4); // ce que l'on a de balles autour de soi
  const at = { x: c.x, z: c.z }; // le centre du moment
  const focus = { x: c.x, z: c.z };
  let base = 0; // la hauteur où l'on marche quand le fond est très profond
  let jeux = null, exit = null, away = 0;

  // Huit visiteurs au plus, créés une fois pour toutes.
  const mates = Array.from({ length: 24 }, () => {
    const v = new Visitor(friends);
    v.legs.forEach((leg) => leg.rotation.set(0, 0, 0));
    return { v, x: 0, z: 0, goal: null, toss: 0, wait: 1 + Math.random() * 3 };
  });
  const gather = () => {
    mates.forEach((m, i) => {
      const a = i * 2.4, r = Math.sqrt((i + 0.6) / Math.max(8, CROWDS[crowd])) * (Math.min(radius(), NEAR) - 0.7);
      m.x = at.x + Math.cos(a) * r;
      m.z = at.z + Math.sin(a) * r;
      m.goal = null;
      m.v.group.visible = i < CROWDS[crowd];
    });
  };

  // Des balles posées au hasard, comme on les jette : serrées en surface, plus rares au fond. Dans
  // une très grande mer, seulement autour du promeneur.
  const scatter = () => {
    const R = radius(), h = local(), wide = Math.min(R, NEAR), big = R > NEAR;
    const layers = big ? [[h - 0.24, 5], [h - 0.55, 4]] : h < 0.6 ? [[h - 0.2, 6], [R_BALL, 5]] : [[h - 0.24, 7], [h - 0.55, 5], [R_BALL, 5]];
    const area = Math.PI * wide * wide;
    items = [];
    for (const [n, [y, density]] of layers.entries()) {
      // La couche du fond ne bouge jamais : on ne voit donc pas le sol sous les pas.
      const still = n === layers.length - 1;
      for (let i = 0, made = 0; i < area * density * 1.4 && made < area * density && items.length < MOST; i++) {
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * (wide - R_BALL * 0.9);
        const hx = focus.x + Math.cos(a) * d, hz = focus.z + Math.sin(a) * d;
        if (big && Math.hypot(hx - at.x, hz - at.z) > R - R_BALL * 0.9) continue;
        const rest = base + Math.max(R_BALL, y + (Math.random() - 0.5) * 0.14);
        items.push({ hx, hz, x: hx, z: hz, y: rest, rest, vx: 0, vy: 0, vz: 0, still });
        made++;
      }
    }
    pool.count = items.length;
    awake = 0.1;
  };

  const build = (walk) => {
    const R = radius(), h = local(), giant = far(), tall = h + 0.35;
    base = DEPTHS[depth].h - h;
    at.x = focus.x = giant ? PLAINE.x : c.x;
    at.z = focus.z = giant ? PLAINE.z + 160 : c.z; // à l'écart du centre, où grandissent les manèges
    occupy('balles', giant, ctx.moving);
    // Très profonde : on reste sur le ponton. Sinon, toute la plaine est à soi.
    Object.assign(fence, giant && base ? { x: at.x, z: at.z, r: R + 8.5 } : { x: PLAINE.x, z: PLAINE.z, r: PLAINE.r });
    all.clear();
    const still = group(all), next = [];
    if (!giant) {
      put(still, cyl(R + 0.5, R + 0.5, 0.06, 48), paint('#7d5fc4', { rough: 0.9 }), [at.x, 0.04, at.z]);
      // Le rebord : des boudins matelassés, ouverts côté nord.
      const rim = R + 0.42, count = Math.round((Math.PI * 2 * rim) / 0.86), gap = 1.15 / rim;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        if (Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) < gap) continue;
        const x = at.x + Math.cos(a) * rim, z = at.z + Math.sin(a) * rim, tint = paint(COLORS[i % 6], { rough: 0.5 });
        put(still, cyl(0.45, 0.45, tall, 12), tint, [x, tall / 2, z]);
        put(still, ball(0.45, 12, 6), tint, [x, tall, z], null, [1, 0.35, 1]);
        next.push({ x, z, r: 0.45, h: tall });
      }
      bakeByArea(still, 60);
    } else paintedBalls(still, { x: at.x, z: at.z, R, base, h, big: R > NEAR });
    applyStyle(still);
    scatter();
    ctx.points.balles = { x: c.x, z: c.z - R - 1.4 };
    if (walk) swapSolids(walk, solids, next);
    else ctx.solids.push(...next);
    solids = next;
    buildStage();
    gather();
  };

  // L'équipement : on y monte à pied.
  const buildStage = () => {
    stage.clear();
    stage.position.set(0, base, 0);
    for (const s of surfaces) removeSurface(s);
    surfaces = [];
    const surface = (x0, z0, x1, z1, h) => surfaces.push(addSurface(x0, z0, x1, z1, typeof h === 'function' ? (x, z) => base + h(x, z) : base + h));
    // Au fond des mers profondes, le plancher est à la hauteur du ponton.
    if (base) surface(at.x - radius() - 9, at.z - radius() - 9, at.x + radius() + 9, at.z + radius() + 9, (x, z) => (Math.hypot(x - at.x, z - at.z) <= radius() + 9 ? 0 : -base));
    jeux = stageFor(FLOORS[floor], { stage, surface, x: at.x, z: at.z, R: radius(), h: local(), base });
    applyStyle(stage);
  };

  const write = () => {
    for (let i = 0; i < items.length; i++) {
      const b = items[i];
      setInstance(pool, i, b.x, b.y, b.z, 1);
    }
    pool.instanceMatrix.needsUpdate = true;
    if (pool.instanceColor) pool.instanceColor.needsUpdate = true;
  };
  build(null);
  write();
  banner(ctx, c.x, c.z - SIZES[2] / 2 - 2.4, 'La Mer de Balles', '#3f7fd8', 0, 5);

  // Dans la plaine des géants, un rond doré ramène à la fête.
  const wayBack = (on) => {
    if (!on) {
      if (!exit) return;
      exit.mark.removeFromParent();
      ctx.park.spots.splice(ctx.park.spots.indexOf(exit), 1);
      exit = null;
      return;
    }
    wayBack(false);
    const R = radius(), x = at.x + 3, z = at.z - (base ? R + 4 : Math.min(R + 3, 14));
    exit = { kind: 'use', verb: 'Rentrer', label: 'Rentrer à la fête foraine', x, z, r: 1.6, use: (guest) => (shrink(), remake([...ctx.walkers()].find((w) => w.guest === guest), 'De retour à la fête.')) };
    ctx.park.spots.push(exit);
    exit.mark = put(ctx.park.group, ring(1.3, 0.09, 40), mat('#ffc531', { glow: [0.9, 2] }), [x, base + 0.1, z]);
  };
  // La mer reprend une taille qui tient dans la fête.
  const shrink = () => {
    size = Math.min(size, 1);
    depth = Math.min(depth, 2);
    settings[0].at = size;
    settings[1].at = depth;
  };
  const moveTo = (walk, x, y, z) => {
    walk.pos.set(x, y, z);
    walk.vel.set(0, 0, 0);
    walk.vy = 0;
    walk.stance = null;
  };

  // ---------- Les gestes ----------
  const near = (p, reach, many) => items.filter((b) => !b.still && (b.x - p.x) ** 2 + (b.z - p.z) ** 2 < reach * reach).sort((a, b) => b.y - a.y).slice(0, many);
  const throwFrom = (p, facing, many) => {
    for (const b of near(p, 1.6, many)) {
      const a = facing + (Math.random() - 0.5) * 0.7, v = 4 + Math.random() * 4;
      b.x = p.x + Math.sin(a) * 0.5;
      b.z = p.z + Math.cos(a) * 0.5;
      b.y = Math.max(b.y, base + local() + 0.6);
      b.vx = Math.sin(a) * v;
      b.vz = Math.cos(a) * v;
      b.vy = 3.5 + Math.random() * 3;
    }
    awake = 3;
  };
  // Trois couronnes de balles autour du cou, de la plus serrée à la plus large.
  const nestFor = (walk) => {
    const d2 = (b) => (b.x - walk.pos.x) ** 2 + (b.z - walk.pos.z) ** 2, top = base + local();
    const free = items.filter((b) => !b.still && !b.nest && d2(b) < 6).sort((a, b) => d2(a) - d2(b));
    const spots = [[0.27, 9, 0], [0.55, 14, -0.1], [0.86, 20, -0.2], [0.42, 9, -0.34], [0.7, 14, -0.42]]
      .flatMap(([r, n, off]) => Array.from({ length: n }, (_, i) => ({ dx: Math.cos((i / n) * 6.283 + r * 9) * r, dz: Math.sin((i / n) * 6.283 + r * 9) * r, y: Math.max(base + R_BALL, top + off - 0.08) })));
    const balls = spots.slice(0, free.length).map((spot, i) => ((free[i].nest = true), { b: free[i], ...spot }));
    return { balls, items };
  };
  const release = (walk) => {
    for (const { b } of hidden.get(walk)?.balls ?? []) (b.nest = false), (b.vy = 1 + Math.random() * 2);
    hidden.delete(walk);
    awake = Math.max(awake, 4);
  };
  // S'enfouir : on s'accroupit sous les balles, seule la tête dépasse ; on ressort en bougeant.
  const hide = (p) => {
    const walk = p.walk;
    if (walk.stance?.kind === 'balls') return void (walk.stance.out = true);
    // On plonge là où il y a des balles, pas contre le rebord.
    const R = radius(), d = Math.hypot(walk.pos.x - at.x, walk.pos.z - at.z), k = d > R - 0.9 ? (R - 0.9) / d : 1;
    const x = at.x + (walk.pos.x - at.x) * k, z = at.z + (walk.pos.z - at.z) * k;
    const splash = () => {
      for (const b of near(walk.pos, 2.2, 40)) {
        if (b.nest) continue;
        b.y = Math.max(b.y, base + local());
        b.vy = 2 + Math.random() * 3;
      }
      awake = 4;
      sound.hiss(0.9, { freq: 900, q: 0.7, gain: 0.3, to: 250 });
    };
    walk.stance = {
      kind: 'balls', deep: local(),
      drive(dt, input, w) {
        this.t = (this.t ?? 0) + dt;
        w.pos.set(x, base, z);
        w.vel.set(0, 0, 0);
        if (this.t > 0.5 && (input.jump || this.out || Math.hypot(input.mx, input.my) > 0.6)) (w.stance = null, splash());
      },
    };
    walk.pos.set(x, base, z);
    splash();
    hidden.set(walk, nestFor(walk));
    ctx.open('toast', p.guest, 'Vous voilà enfoui : bougez pour ressortir.');
  };
  const gestes = {
    up: {
      label: 'Lancer des balles',
      run: (p) => {
        throwFrom(p.walk.pos, p.walk.facing, 24);
        sound.hiss(0.4, { freq: 1500, q: 0.8, gain: 0.25, to: 500 });
      },
    },
    down: { label: 'S’enfouir', run: hide },
  };

  // ---------- Les réglages ----------
  const say = (p, text) => ctx.open('toast', p.guest, text);
  const remake = (p, text) => {
    // Qui est dans la mer la suit, là où elle va.
    const inside = [...ctx.walkers()].filter(({ walk }) => walk === p.walk || Math.hypot(walk.pos.x - at.x, walk.pos.z - at.z) < radius() + 10);
    const was = at.x !== c.x, deepBefore = base; // là où la mer se trouvait encore
    build(p.walk);
    write();
    wayBack(far());
    if (far() || was) {
      inside.forEach(({ walk }, i) => (far() ? moveTo(walk, at.x + i * 1.4, base, at.z - Math.min(radius() * 0.4, 3)) : moveTo(walk, c.x + i * 1.4, 0, c.z - radius() - 1.6)));
      ctx.open('snap', p.guest);
    } else if (deepBefore !== base) inside.forEach(({ walk }) => (walk.pos.y = base));
    say(p, far() && !was ? `${text} Vous voilà dans la plaine des géants : le rond doré vous ramène.` : text);
  };
  const SAID = ['Plus d’étage.', 'Montez par l’escalier du fond et sautez !', 'Traversez la passerelle et glissez dans les balles.', 'Six mètres : montez et sautez de tout là-haut.',
    'Montez par l’est et descendez en tournant.', 'Traversez le pont de singe jusqu’au milieu.', 'Grimpez au filet, puis sautez.', 'Montez par l’est : au bout, on s’envole sur le câble.',
    'Mettez-vous dans le rond doré derrière le canon : feu !', 'Montez à la cabane et plongez dans les balles.'];
  const settings = [
    { id: 'taille', title: 'Taille', names: SIZES.map((s) => `${s} m`), at: size, set: (i, p) => ((size = i), remake(p, `La mer de balles fait ${SIZES[i]} mètres de large.`)) },
    { id: 'fond', title: 'Profondeur', names: DEPTHS.map((d) => d.name), at: depth, set: (i, p) => ((depth = i), remake(p, `Des balles ${DEPTHS[i].said} !`)) },
    { id: 'etage', title: 'Étage', names: FLOORS, at: floor, set: (i, p) => ((floor = i), remake(p, SAID[i])) },
    { id: 'monde', title: 'Compagnie', names: ['seul', '3 visiteurs', '8 visiteurs', '15 visiteurs', '24 visiteurs'], at: crowd, set: (i, p) => ((crowd = i), gather(), say(p, i ? 'Des visiteurs vous rejoignent.' : 'La mer est à vous seul.')) },
  ];

  // ---------- Les défis ----------
  const R2 = () => Math.max(1, Math.min(radius(), NEAR) - 0.7);
  const spot = () => {
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * R2();
    return { x: at.x + Math.cos(a) * d, z: at.z + Math.sin(a) * d };
  };
  const defis = [
    {
      id: 'tresor', name: 'La chasse au trésor', kind: 'monde', verb: 'Chercher', time: 60,
      rule: 'Cinq balles d’or sont cachées dans la mer. Trouvez-les toutes en une minute.',
      result: (run) => `Balles d’or : ${run.score} / 5`,
      start(run) {
        run.left = 60;
        for (let i = 0; i < 5; i++) {
          const cache = spot();
          const gem = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#ffb52e', emissiveIntensity: 1.4, metalness: 0.6, roughness: 0.2 }));
          gem.position.set(cache.x, base + local() - 0.12, cache.z);
          run.add(gem, { seed: i });
        }
      },
      update(run, dt) {
        const p = run.p.walk.pos;
        for (const thing of [...run.things]) {
          thing.mesh.position.y = base + local() - 0.1 + Math.sin(run.time * 2 + thing.seed) * 0.08;
          if ((thing.mesh.position.x - p.x) ** 2 + (thing.mesh.position.z - p.z) ** 2 > 0.8) continue;
          run.drop(thing);
          run.score++;
          sound.star();
          ctx.effects.confetti.burst(thing.mesh.position, 40, 3, 0.25, '#ffd23f', 1.5);
        }
        run.left -= dt;
        run.status(`Trésors : ${run.score}/5`, `${Math.max(0, Math.ceil(run.left))} s`);
        if (run.score >= 5) run.end(true, 'Tout le trésor est à vous !');
        else if (run.left <= 0) run.end(false, 'Temps écoulé');
      },
    },
    {
      id: 'bataille', name: 'La bataille de balles', kind: 'monde', verb: 'Lancer',
      rule: 'Les visiteurs vous bombardent. Esquivez : touché trois fois, vous êtes éliminé.',
      result: (run) => `Balles esquivées : ${run.score}`,
      start(run) {
        run.lives = 3;
        run.left = 40;
        run.next = 1.5;
        run.shared.crowd ??= crowd;
        if (CROWDS[crowd] < 3) (crowd = 1), gather();
      },
      action(run) {
        throwFrom(run.p.walk.pos, run.p.walk.facing, 8);
      },
      update(run, dt) {
        const p = run.p.walk.pos;
        run.left -= dt;
        if ((run.next -= dt) <= 0) {
          run.next = Math.max(0.55, 1.5 - (40 - run.left) * 0.025);
          const m = mates[Math.floor(Math.random() * CROWDS[crowd])];
          m.toss = 0.5;
          const shot = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 10), new THREE.MeshStandardMaterial({ color: '#ff2f55', emissive: '#ff2f55', emissiveIntensity: 0.6 }));
          const from = new THREE.Vector3(m.x, base + 1.7, m.z), flight = 1.1;
          shot.position.copy(from);
          // La balle vise l'endroit où vous êtes au moment du lancer.
          run.add(shot, { t: 0, flight, from, to: new THREE.Vector3(p.x, p.y + 0.9, p.z) });
        }
        for (const thing of [...run.things]) {
          thing.t += dt;
          const u = thing.t / thing.flight;
          thing.mesh.position.lerpVectors(thing.from, thing.to, Math.min(1.15, u));
          thing.mesh.position.y += Math.sin(Math.min(1, u) * Math.PI) * 1.6;
          if (u > 0.75 && Math.hypot(thing.mesh.position.x - p.x, thing.mesh.position.z - p.z) < 0.55 && !thing.done) {
            thing.done = true;
            run.lives--;
            run.flash();
            sound.boing();
            run.drop(thing);
          } else if (u >= 1.15) {
            run.score++;
            run.drop(thing);
          }
        }
        run.status('Esquivez les balles rouges', `${Math.max(0, Math.ceil(run.left))} s`);
        if (run.lives <= 0) run.end(false, 'Éliminé : touché trois fois');
        else if (run.left <= 0) run.end(true, 'Vous avez tenu jusqu’au bout !');
      },
      stop(run) {
        if (run.alone && crowd !== run.shared.crowd) (crowd = run.shared.crowd), gather();
      },
    },
    {
      id: 'plongeons', name: 'Les plongeons notés', kind: 'monde', verb: 'Figure',
      rule: 'Trois plongeons depuis le plongeoir. Appuyez pendant la chute pour faire des figures.',
      result: (run) => `Note totale : ${run.score} / 30`,
      start(run) {
        run.shared.floor ??= floor;
        if (floor !== 1) (floor = 1), buildStage();
        run.jumps = 0;
        run.high = false;
        run.figures = 0;
        run.notes = [];
      },
      action(run) {
        const walk = run.p.walk;
        if (!run.high || walk.pos.y > base + BOARD - 0.15 || run.figures >= 3) return;
        run.figures++;
        walk.perform(run.figures % 2);
        sound.note(10 + run.figures * 3, 0.14);
      },
      update(run) {
        const walk = run.p.walk, p = walk.pos;
        if (p.y > base + BOARD - 0.2 && Math.abs(p.x - at.x) < 0.8) run.high = true;
        const inside = Math.hypot(p.x - at.x, p.z - at.z) < radius();
        if (run.high && p.y <= base + 0.15) {
          run.high = false;
          if (inside) {
            const centred = Math.max(0, 1 - Math.hypot(p.x - at.x, p.z - at.z) / radius());
            const note = Math.min(10, Math.round(5 + run.figures * 1.5 + centred * 2));
            run.notes.push(note);
            run.score += note;
            run.jumps++;
            throwFrom(p, walk.facing + Math.PI, 10);
            sound.star();
          }
          run.figures = 0;
        }
        run.status(run.notes.length ? `Notes : ${run.notes.join(' · ')}` : 'Montez au plongeoir et sautez', `Plongeon ${Math.min(3, run.jumps + 1)}/3`);
        if (run.jumps >= 3) run.end(run.score >= 18, run.score >= 18 ? 'Les juges applaudissent !' : 'Plus de figures la prochaine fois');
      },
      stop(run) {
        if (run.alone && floor !== run.shared.floor) (floor = run.shared.floor), buildStage();
      },
    },
  ];

  const place = { id: 'balles', name: 'La mer de balles', settings, defis, gestes };
  ctx.zones.push((p) => {
    const q = p.walk.pos, R = radius(), box_ = jeux?.area;
    // La zone englobe la mer, son ponton et l'équipement.
    const inside = Math.hypot(q.x - at.x, q.z - at.z) <= R + (base ? 9 : 2.2) || (box_ && q.x > box_.x0 && q.x < box_.x1 && q.z > box_.z0 && q.z < box_.z1);
    if (!onFoot(p) || !inside) return null;
    return { place };
  });

  const air = new WeakMap();
  ctx.updaters.push((dt, time) => {
    // Plus personne dans la plaine (parti par le plan, par exemple) : la mer revient à la fête.
    if (far()) {
      const someone = [...ctx.walkers()].find(Boolean);
      away = [...ctx.walkers()].some(({ walk, guest }) => guest.riding || inPlaine(walk.pos)) ? 0 : away + dt;
      if (away > 3 && someone) {
        shrink();
        build(someone.walk);
        write();
        wayBack(false);
      }
    }
    const R = radius(), deep = DEPTHS[depth], h = local(), pushers = [];
    for (const { walk, guest } of ctx.walkers()) {
      const p = walk.pos, y = p.y - base;
      jeux?.update(dt, walk, guest, ctx);
      // La très grande mer suit le promeneur.
      if (R > NEAR && Math.hypot(p.x - at.x, p.z - at.z) < R && Math.hypot(p.x - focus.x, p.z - focus.z) > 6) {
        focus.x = p.x;
        focus.z = p.z;
        scatter();
        write();
      }
      if (walk.stance?.kind === 'balls') {
        walk.stance.deep = h;
        continue; // enfoui : on ne repousse pas les balles
      }
      if (walk.stance?.kind === 'zip' || Math.hypot(p.x - at.x, p.z - at.z) > R || y > h + 0.4) {
        if (y > h + 0.4) air.set(walk, Math.max(air.get(walk) || 0, y));
        continue;
      }
      walk.vel.multiplyScalar(Math.exp(-deep.drag * dt)); // on s'enfonce : on avance moins vite
      const pace = Math.hypot(walk.vel.x, walk.vel.z);
      // Retomber de haut fait jaillir les balles.
      const fell = air.get(walk) && y <= 0.15 ? air.get(walk) : 0;
      if (fell) {
        air.set(walk, 0);
        sound.hiss(0.6, { freq: 1800, q: 0.7, gain: 0.35, to: 500 });
      }
      pushers.push({ x: p.x, z: p.z, pace, fell, vx: walk.vel.x, vz: walk.vel.z });
      if (pace > 0.6 && Math.random() < dt * 7) ctx.open('rustle', guest);
    }

    // Les visiteurs barbotent, se déplacent et se lancent des balles.
    for (let i = 0; i < CROWDS[crowd]; i++) {
      const m = mates[i];
      let pace = 0;
      if (!m.goal && (m.wait -= dt) <= 0) (m.goal = spot()), (m.wait = 2 + Math.random() * 4);
      if (m.goal) {
        const dx = m.goal.x - m.x, dz = m.goal.z - m.z, d = Math.hypot(dx, dz);
        if (d < 0.3) m.goal = null;
        else {
          pace = 0.7;
          m.x += (dx / d) * pace * dt;
          m.z += (dz / d) * pace * dt;
          m.v.group.rotation.y = Math.atan2(dx, dz);
        }
      } else if (Math.random() < dt * 0.25) {
        m.toss = 0.5;
        if (pushers.length) throwFrom(m, m.v.group.rotation.y, 4);
      }
      m.toss = Math.max(0, m.toss - dt);
      m.v.group.position.set(m.x, base + Math.abs(Math.sin(time * 3 + i)) * 0.07, m.z);
      const up = m.toss > 0 ? 2.6 : 0.5 + Math.sin(time * 2 + i * 1.7) * 0.3;
      m.v.arms[0].rotation.set(-0.4, 0, -up);
      m.v.arms[1].rotation.set(-0.4, 0, up);
      if (pace) pushers.push({ x: m.x, z: m.z, pace, fell: 0, vx: 0, vz: 0 });
    }

    for (const [walk, nest] of hidden) {
      if (walk.stance?.kind !== 'balls') release(walk);
      else if (nest.items !== items) hidden.set(walk, nestFor(walk)); // la mer vient d'être refaite
      else {
        const k = Math.min(1, dt * 5);
        for (const { b, dx, dz, y } of nest.balls) {
          b.x += (walk.pos.x + dx - b.x) * k;
          b.z += (walk.pos.z + dz - b.z) * k;
          b.y += (y - b.y) * k;
          b.vx = b.vy = b.vz = 0;
        }
      }
    }
    if (pushers.length || hidden.size) awake = Math.max(awake, 2.5);
    if (awake <= 0) return;
    awake -= dt;
    const home = Math.min(1, dt * 0.9), drag = Math.exp(-2.4 * dt), limit = R - R_BALL * 0.8;
    for (const b of items) {
      if (b.still || b.nest) continue;
      for (const w of pushers) {
        const dx = b.x - w.x, dz = b.z - w.z, d2 = dx * dx + dz * dz;
        if (d2 > (w.fell ? 5 : 0.9)) continue;
        const d = Math.sqrt(d2) || 0.05;
        if (w.fell) {
          const k = (1 - d2 / 5) * (1 + w.fell);
          b.vy = Math.max(b.vy, k * (1.2 + Math.random() * 1.6));
          b.vx += (dx / d) * k;
          b.vz += (dz / d) * k;
        } else if (w.pace > 0.4) {
          // En marchant, on soulève les balles : elles sautent autour des jambes.
          const k = (1 - d2 / 0.9) * (0.7 + w.pace * 0.45);
          b.vx += (dx / d) * k * 0.55 + w.vx * 0.05;
          b.vz += (dz / d) * k * 0.55 + w.vz * 0.05;
          if (b.y <= b.rest + 0.05) b.vy = Math.max(b.vy, k * (1.5 + Math.random() * 2.2));
        }
        if (d < 0.4) {
          b.x = w.x + (dx / d) * 0.4;
          b.z = w.z + (dz / d) * 0.4;
        }
      }
      const rest = b.rest;
      if (b.vy || b.y !== rest) {
        b.vy -= 9 * dt;
        b.y += b.vy * dt;
        if (b.y <= rest) (b.y = rest), (b.vy = b.vy < -1.6 ? -b.vy * 0.35 : 0);
      }
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.vx *= drag;
      b.vz *= drag;
      // Chaque balle finit par revenir à sa place : la mer ne se vide jamais.
      if (b.y <= rest + 0.02) (b.x += (b.hx - b.x) * home), (b.z += (b.hz - b.z) * home);
      const ox = b.x - at.x, oz = b.z - at.z, o = Math.hypot(ox, oz);
      if (o > limit) (b.x = at.x + (ox / o) * limit), (b.z = at.z + (oz / o) * limit), (b.vx *= -0.4), (b.vz *= -0.4);
    }
    write();
  });
}
