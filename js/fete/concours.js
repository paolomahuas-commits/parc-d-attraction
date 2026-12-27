// Au nord de la plage, deux concours de sable.
// La grande vague : on a une minute pour monter des murs devant un château, puis trois grosses vagues
// arrivent. L'eau passe là où le mur est trop bas ou trop faible.
// Le concours de châteaux : on pose les étages un à un, trois jurés notent, trois rivaux se mesurent.
import { THREE, applyStyle, rng } from '../core.js';
import { bake } from '../park/kit.js';
import { everyone } from '../park/crowd.js';
import { MODELS, SANDS, useSand, wet, pale, deep, flag, tower } from './sable-modeles.js';
import { actor, poses, spot, banner, paint, box, cyl, ball, cone, ring, put, group } from './outils.js';
import { sound } from '../audio.js';

const FORT = { x: 175.8, z: 105 };
const CONCOURS = { x: 167, z: 89.5 };

// Force d'un niveau de mur et temps qu'il faut pour le monter.
const MATERIALS = [
  { name: 'Sable sec', force: 0.8, time: 0.4 },
  { name: 'Sable mouillé', force: 1.5, time: 0.7 },
  { name: 'Sacs de sable', force: 2, time: 1 },
  { name: 'Galets', force: 2.4, time: 1.3 },
  { name: 'Gros rochers', force: 3, time: 1.8 },
];
// Chaque forme : la liste des emplacements. « deflect » : la part de la vague qui n'est pas détournée.
const SHAPES = [
  { name: 'Ligne droite', cols: 9, gap: 1, rows: [181.2], deflect: () => 1 },
  { name: 'Arc de cercle', cols: 9, gap: 1, rows: [182.2], bend: (k) => -((k / 4) ** 2) * 2.2, deflect: () => 0.86 },
  { name: 'Pointe en V', cols: 9, gap: 1, rows: [183.2], bend: (k) => -Math.abs(k) * 0.65, deflect: (k) => (k === 0 ? 1.3 : 0.74) },
  { name: 'Double rang', cols: 8, gap: 1.1, rows: [182.4, 180.6], deflect: () => 1 },
  { name: 'Triple rang', cols: 7, gap: 1.25, rows: [182.9, 181.3, 179.7], deflect: () => 1 },
];
const SEAS = [['Petite houle', 1.6], ['Vague', 2.5], ['Grosse vague', 3.5], ['Très grosse vague', 4.8], ['Raz-de-marée', 6.5]];
const TIMES = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120]];
const SHORE = 185.8, FAR = 193;

// ---------- Les murs ----------
function block(parent, material, wide, level) {
  const g = group(parent, 0, level * 0.3, 0);
  const shrink = 1 - level * 0.07;
  if (material === 0 || material === 1) {
    put(g, box(0.62 * shrink, 0.29, wide, material ? 0.04 : 0.12), paint(material ? '#b98f55' : '#f0d9a2', { rough: 1 }), [0, 0.15, 0]);
  } else if (material === 2) {
    for (const s of [-1, 1]) {
      put(g, box(0.6 * shrink, 0.27, wide * 0.47, 0.11), paint('#c2a878', { rough: 1 }), [0, 0.15, s * wide * 0.25]);
      put(g, box(0.62 * shrink, 0.05, 0.06, 0.02), paint('#7d5f3a', { rough: 1 }), [0, 0.2, s * wide * 0.25]);
    }
  } else if (material === 3) {
    for (let i = 0; i < 5; i++) put(g, ball(0.17, 8, 6), paint(['#a7a3b0', '#8d8998', '#bdb6ad'][(i + level) % 3], { rough: 0.8 }), [((i % 2) - 0.5) * 0.24 * shrink, 0.14 + (i % 2) * 0.04, ((i - 2) / 5) * wide], undefined, [1, 0.72, 1.1]);
  } else {
    for (let i = 0; i < 3; i++) put(g, ball(0.25, 6, 4), paint(['#6f6b78', '#5c5866', '#827d8a'][(i + level) % 3], { rough: 0.95 }), [((i % 2) - 0.5) * 0.18, 0.17, (i - 1) * wide * 0.33], [i, i * 2, 0], [1.1 * shrink, 0.75, 1]);
  }
  return g;
}

export function sandContests(ctx) {
  tide(ctx);
  castles(ctx);
}

// Un cinquième ouvrage à défendre, en plus des quatre grands châteaux.
const VILLAGE = {
  name: 'Village de sable',
  make(g) {
    put(g, box(3, 0.1, 3, 0.03), pale(), [0, 0.05, 0]);
    for (const [x, z, k] of [[-0.95, -0.7, 1], [0.9, -0.85, 0.85], [-0.9, 0.75, 0.9], [0.95, 0.65, 1.1], [0, 1.05, 0.75]]) {
      put(g, box(0.62 * k, 0.45 * k, 0.55 * k, 0.02), wet(), [x, 0.1 + 0.22 * k, z]);
      put(g, cone(0.52 * k, 0.36 * k, 4), deep(), [x, 0.1 + 0.63 * k, z], [0, Math.PI / 4, 0]);
      put(g, box(0.13 * k, 0.22 * k, 0.04), deep(), [x, 0.1 + 0.11 * k, z + 0.28 * k]);
    }
    tower(g, 0, -0.1, 0.36, 1.35, '#e2475f');
    flag(g, 0, 1.85, -0.1);
  },
};
const HOLDS = [...MODELS, VILLAGE];

// ---------- La grande vague ----------
function tide(ctx) {
  const { x: fx, z: fz } = FORT;
  const chosen = { material: 1, shape: 3, sea: 2, time: 2, model: 0 };
  banner(ctx, fx - 4.6, fz + 7.6, 'La grande vague', '#2b7fd6', Math.PI / 2, 4.6);
  ctx.solids.push({ x: fx, z: fz, r: 1.45 });

  // Le château à défendre : sa façade regarde la mer.
  const keep = group(ctx.moving, fx, 0.03, fz);
  let castle = null;
  const raise = () => {
    if (castle) keep.remove(castle);
    castle = group(keep, 0, 0, 0, Math.PI / 2);
    useSand(0);
    HOLDS[chosen.model].make(castle, rng(31 + chosen.model));
    castle.scale.setScalar(0.85);
    bake(castle);
    applyStyle(castle);
  };
  raise();
  const melt = (health) => {
    castle.scale.y = 0.85 * (0.18 + (0.82 * health) / 100);
    castle.rotation.z = (1 - health / 100) * 0.09;
  };

  // La mer qui monte : une lame, son écume et sa nappe, par colonne.
  const seaSkin = new THREE.MeshStandardMaterial({ color: '#2f9fd0', roughness: 0.12, transparent: true, opacity: 0.78 });
  const sheetSkin = new THREE.MeshStandardMaterial({ color: '#58c8e6', roughness: 0.15, transparent: true, opacity: 0.66, depthWrite: false });
  const foamSkin = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#cfeeff', emissiveIntensity: 0.35 });
  const roll = new THREE.CylinderGeometry(1, 1, 1, 14).rotateX(Math.PI / 2);
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const bubble = new THREE.SphereGeometry(1, 8, 6);
  const surf = group(ctx.moving);
  surf.visible = false;
  let streams = [];

  let game = null;
  const say = (text, seconds = 1.2) => {
    game.message = text;
    game.until = seconds;
  };

  const layout = () => {
    const form = SHAPES[chosen.shape], half = (form.cols - 1) / 2;
    return Array.from({ length: form.cols }, (_, i) => {
      const k = i - half, z = fz + k * form.gap;
      return { k, z, slots: form.rows.map((x) => ({ x: x + (form.bend?.(k) ?? 0), z, level: 0 })) };
    });
  };

  // La caméra revient dès qu'on ferme la carte ; l'ouvrage, lui, reste tant qu'on est à côté.
  const release = () => {
    for (const { w, indoor } of game?.saved ?? []) if (w.indoor?.by === 'vague') w.indoor = indoor ?? null;
  };
  const clear = () => {
    if (!game) return;
    release();
    ctx.moving.remove(game.root);
    surf.visible = false;
    melt(100);
    game = null;
  };
  ctx.updaters.push(() => {
    if (!game?.run.gone) return;
    release();
    if (game.saved.every(({ w }) => Math.hypot(w.pos.x - fx, w.pos.z - fz) > 16)) clear();
  });

  const prepare = (run) => {
    const form = SHAPES[chosen.shape];
    const columns = layout();
    const root = group(ctx.moving);
    for (const column of columns) {
      for (const slot of column.slots) {
        const g = group(root, slot.x, 0.04, slot.z);
        slot.blocks = [0, 1, 2].map((level) => block(g, chosen.material, form.gap * 0.96, level));
        slot.blocks.forEach((b) => (b.visible = false));
        slot.mark = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.38, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.95, depthWrite: false }));
        slot.mark.position.set(slot.x, 0.13, slot.z);
        slot.grow = 1;
        root.add(slot.mark);
      }
    }
    applyStyle(root);
    // La nappe de chaque colonne.
    surf.clear();
    const height = 0.22 + SEAS[chosen.sea][1] * 0.14;
    streams = columns.map((column) => {
      const water = new THREE.Mesh(flat, sheetSkin), lame = new THREE.Mesh(roll, seaSkin);
      const foam = [0, 1, 2].map(() => new THREE.Mesh(bubble, foamSkin));
      surf.add(water, lame, ...foam);
      return { water, lame, foam, z: column.z, x: FAR, height, wide: form.gap * 1.02 };
    });
    surf.visible = false;
    return { run, columns, root, phase: 'build', left: TIMES[chosen.time][1], health: 100, cool: new Map(), message: '', until: 0, wave: 0, t: 0, saved: [] };
  };

  // Ce que feront les trois vagues, calculé d'avance à partir des murs.
  const forecast = () => {
    const form = SHAPES[chosen.shape], force = MATERIALS[chosen.material].force, power = SEAS[chosen.sea][1];
    const levels = game.columns.map((c) => c.slots.map((s) => s.level));
    let health = 100;
    return [0.9, 1.15, 1.4].map((swell) => {
      let through = 0;
      const columns = game.columns.map((column, i) => {
        let energy = power * swell * form.deflect(column.k) * (0.93 + Math.random() * 0.14);
        let stop = null;
        const hits = column.slots.map((slot, j) => {
          const level = levels[i][j], wall = level * force;
          if (energy <= 0 || !level) return { level, hit: false };
          const taken = Math.min(wall, energy);
          // Un mur qui a encaissé plus des deux tiers de sa force perd un étage.
          if (taken > wall * 0.66) levels[i][j] = level - 1;
          energy -= taken;
          if (energy <= 0.05) (energy = 0), (stop = slot.x + 0.42);
          return { level: levels[i][j], hit: true };
        });
        through += energy;
        // Arrêtée par un mur ; sinon elle atteint le château, ou file à côté.
        const to = stop ?? (Math.abs(column.z - fz) < 1.9 ? fx + 1.6 : fx - 1.5);
        return { to, hits, leak: energy > 0 };
      });
      health = Math.max(0, health - (through / columns.length) * 19.8);
      return { columns, health: Math.round(health) };
    });
  };

  const show = (slot) => {
    slot.blocks.forEach((b, i) => (b.visible = i < slot.level));
    slot.mark.visible = game.phase === 'build' && slot.level < 3;
  };

  // L'emplacement le plus proche d'un bâtisseur, s'il y en a un à portée.
  const reach = (w) => {
    let best = null, at = 1.5;
    for (const column of game.columns) {
      for (const slot of column.slots) {
        const d = Math.hypot(slot.x - w.pos.x, slot.z - w.pos.z);
        if (slot.level < 3 && d < at) (best = slot), (at = d);
      }
    }
    return best && { slot: best, d: at };
  };

  const launch = () => {
    game.phase = 'waves';
    game.plan = forecast();
    game.wave = 0;
    game.t = -1.8;
    game.columns.forEach((c) => c.slots.forEach((s) => (s.mark.visible = false)));
    // Chacun recule à l'abri.
    game.run.walkers.forEach((w, i) => w.pos.set(fx - 2.6, 0, fz + (i ? 2.4 : -2.4)));
    surf.visible = true;
    sound.tone(150, 1.4, { type: 'sawtooth', gain: 0.1, to: 70 });
    say('La mer arrive !', 1.8);
  };

  const bath = (run) => {
    if (!game || game.phase !== 'build') return;
    const full = game.columns.every((c) => c.slots.every((s) => s.level >= 3));
    if (full) return launch();
    const ready = run.walkers.filter((w) => !(game.cool.get(w) > 0));
    if (!ready.length) return;
    const found = ready.map((w) => ({ w, near: reach(w) })).filter((f) => f.near).sort((a, b) => a.near.d - b.near.d)[0];
    if (!found) return say('Approchez-vous d’un rond jaune', 1);
    const { slot } = found.near;
    slot.level++;
    slot.grow = 0;
    game.cool.set(found.w, MATERIALS[chosen.material].time);
    found.w.hero.hail();
    show(slot);
    sound.tone(200 + slot.level * 70, 0.1, { type: 'triangle', gain: 0.1 });
    ctx.effects.confetti.burst(new THREE.Vector3(slot.x, 0.4 + slot.level * 0.3, slot.z), 6, 1.2, 0.2);
  };

  const defi = {
    id: 'vague', name: 'La grande vague', kind: 'monde', verb: 'Bâtir', team: true,
    rule: 'Placez-vous sur un rond jaune et appuyez sur A : le mur monte d’un étage, jusqu’à trois. Puis la mer arrive.',
    result: (run) => `Château préservé à ${run.health ?? 0} %`,
    start(run) {
      clear();
      game = prepare(run);
      run.walkers.forEach((w, i) => {
        game.saved.push({ w, indoor: w.indoor });
        w.stance = null;
        w.wear?.('walk');
        w.pos.set(fx + 3, 0, fz + (run.walkers.length > 1 ? (i ? 1.5 : -1.5) : 0));
        w.vel.set(0, 0, 0);
        w.facing = Math.PI / 2;
        w.camYaw = Math.PI;
        w.indoor = { pitch: 0.82, dist: 12, by: 'vague' };
      });
      game.columns.forEach((c) => c.slots.forEach(show));
      melt(100);
      run.stage.innerHTML = '<p class="consigne"></p>';
    },
    action: bath,
    stop(run) {
      if (!run.over) clear();
    },
    update(run, dt) {
      if (!game) return;
      for (const w of run.walkers) {
        w.pos.x = THREE.MathUtils.clamp(w.pos.x, fx - 3.6, SHORE - 0.8);
        w.pos.z = THREE.MathUtils.clamp(w.pos.z, fz - 6, fz + 6);
      }
      let cue;
      if (game.phase === 'build') {
        game.left -= dt;
        for (const w of run.walkers) game.cool.set(w, Math.max(0, (game.cool.get(w) ?? 0) - dt));
        const near = run.walkers.map(reach).filter(Boolean).map((f) => f.slot);
        for (const column of game.columns) {
          for (const slot of column.slots) {
            if (slot.grow < 1) slot.grow = Math.min(1, slot.grow + dt / MATERIALS[chosen.material].time);
            if (slot.level) slot.blocks[slot.level - 1].scale.y = 0.15 + 0.85 * slot.grow;
            const on = near.includes(slot);
            slot.mark.material.color.set(on ? '#2fdc6a' : '#ffd23f');
            slot.mark.position.y = 0.13 + slot.level * 0.3;
            slot.mark.scale.setScalar(on ? 1.35 : 1);
          }
        }
        const full = game.columns.every((c) => c.slots.every((s) => s.level >= 3));
        cue = full ? 'Tout est monté ! A pour appeler la vague' : near.length ? 'A : un étage de plus' : 'Allez sur un rond jaune';
        run.status(`Encore ${Math.max(0, Math.ceil(game.left))} s`, `${MATERIALS[chosen.material].name} · ${SEAS[chosen.sea][0]}`);
        if (game.left <= 0) launch();
      } else {
        // Trois vagues : elle avance, frappe, puis se retire.
        const plan = game.plan[game.wave];
        game.t += dt;
        const t = game.t;
        streams.forEach((s, i) => {
          const to = plan.columns[i].to;
          const x = t < 0 ? FAR : t < 1.5 ? FAR - (FAR - to) * (t / 1.5) ** 1.4 : t < 1.9 ? to : to + (SHORE + 2.5 - to) * Math.min(1, (t - 1.9) / 1);
          const before = s.x;
          s.x = x;
          const hits = plan.columns[i].hits;
          game.columns[i].slots.forEach((slot, j) => {
            if (before > slot.x + 0.4 && x <= slot.x + 0.4 && hits[j].hit) {
              slot.level = hits[j].level;
              show(slot);
              ctx.effects.water.splash(slot.x + 0.4, 0.15, slot.z, 0.5 + SEAS[chosen.sea][1] * 0.16);
            }
          });
          const crest = s.height * (t < 1.5 ? 1 : Math.max(0.15, 1 - (t - 1.5) * 1.6));
          s.lame.scale.set(crest * 0.9, crest, s.wide);
          s.lame.position.set(s.x + crest * 0.7, crest * 0.25, s.z);
          s.water.scale.set(Math.max(0.01, SHORE + 0.6 - s.x), 1, s.wide);
          s.water.position.set((s.x + SHORE + 0.6) / 2, 0.14, s.z);
          s.foam.forEach((f, k) => {
            f.scale.setScalar(0.08 + crest * 0.16);
            f.position.set(s.x + Math.sin(t * 9 + k + i) * 0.1, 0.14 + crest * 0.75 + Math.sin(t * 12 + k * 2) * 0.05, s.z + (k - 1) * s.wide * 0.32);
          });
        });
        if (t >= 1.5 && t - dt < 1.5) {
          game.health = plan.health;
          melt(game.health);
          sound.tone(110, 0.6, { type: 'sawtooth', gain: 0.09, to: 60 });
          const leak = plan.columns.some((c) => c.leak);
          say(leak ? 'L’eau passe !' : 'Le mur tient !', 1.3);
          if (leak && game.health < 100) ctx.effects.water.splash(fx + 1.7, 0.2, fz, 1.6);
        }
        cue = `Vague ${game.wave + 1} sur 3`;
        run.status(`Château : ${game.health} %`, `Vague ${game.wave + 1} / 3`);
        if (t > 3) {
          if (game.wave < 2) {
            game.wave++;
            game.t = 0;
            streams.forEach((s) => (s.x = FAR));
          } else {
            const h = game.health;
            run.health = h;
            run.score = Math.round(h / 10);
            surf.visible = false;
            game.phase = 'done';
            run.end(h >= 50, h >= 100 ? 'Pas une goutte ! Château intact' : h >= 75 ? 'Château bien protégé' : h >= 50 ? 'Il tient debout' : 'La mer a gagné');
            return;
          }
        }
      }
      game.until -= dt;
      const p = run.stage.querySelector('.consigne');
      const text = game.until > 0 ? game.message : cue;
      if (p && p.textContent !== text) p.textContent = text;
    },
  };
  const pick = (key, text) => (i, p) => {
    chosen[key] = i;
    if (key === 'model') raise();
    ctx.open('toast', p.guest, text(i));
  };
  const settings = () => [
    { id: 'matiere', title: 'Matériau', names: MATERIALS.map((m) => m.name), at: chosen.material, set: pick('material', (i) => `${MATERIALS[i].name} : ${i < 2 ? 'vite monté, moins solide' : i > 2 ? 'long à poser, très solide' : 'le juste milieu'}.`) },
    { id: 'forme', title: 'Forme du mur', names: SHAPES.map((s) => s.name), at: chosen.shape, set: pick('shape', (i) => `${SHAPES[i].name}.`) },
    { id: 'mer', title: 'Vague', names: SEAS.map((s) => s[0]), at: chosen.sea, set: pick('sea', (i) => `${SEAS[i][0]}.`) },
    { id: 'temps', title: 'Temps', names: TIMES.map((s) => s[0]), at: chosen.time, set: pick('time', (i) => `${TIMES[i][0]} pour bâtir.`) },
    { id: 'chateau', title: 'Château', names: HOLDS.map((m) => m.name), at: chosen.model, set: pick('model', (i) => `${HOLDS[i].name}.`) },
  ];
  ctx.zones.unshift((p) => (!p.guest.riding && p.walk.pos.x > fx - 5 && p.walk.pos.x < SHORE + 0.3 && Math.abs(p.walk.pos.z - fz) < 7 ? { place: { id: 'vague', name: 'La grande vague', settings: settings(), defis: [defi] } } : null));
  spot(ctx, fx - 3.2, fz, 'Protéger le château', 'Jouer', (guest) => ctx.playPlace?.(guest), 1.5);
}

// ---------- Le concours de châteaux ----------
const FORMS = ['Tour ronde', 'Donjon carré', 'Pyramide', 'Gâteau de princesse', 'Serpent de mer'];
const FLOORS = [5, 6, 8, 10, 12];
const PACES = [['Très lent', 2.2], ['Lent', 1.8], ['Normal', 1.45], ['Rapide', 1.1], ['Très rapide', 0.8]];
const JURY = [['Gentils', 0.55], ['Justes', 0.9], ['Exigeants', 1.3], ['Très exigeants', 1.8], ['Impitoyables', 2.5]];
const RIVALS = [['Débutants', 0.45], ['Amateurs', 0.6], ['Habitués', 0.72], ['Experts', 0.84], ['Champions', 0.93]];
const RANKS = ['Premier prix !', 'Deuxième place', 'Troisième place', 'Quatrième place'];

function castles(ctx) {
  const { x: cx, z: cz } = CONCOURS;
  const chosen = { form: 0, floors: 1, pace: 2, jury: 1, rivals: 2, sand: 0 };
  banner(ctx, cx, cz + 8.6, 'Concours de châteaux', '#e2475f', 0, 4.8);

  // La table des trois jurés.
  put(ctx.still, box(0.9, 0.08, 4.4), paint('#9a6a3c', { rough: 0.9 }), [cx + 5.4, 0.92, cz + 1.5]);
  put(ctx.still, box(0.8, 0.9, 4.2), paint('#e2475f', { rough: 0.8 }), [cx + 5.4, 0.45, cz + 1.5]);
  ctx.solids.push(...[-1.4, 0, 1.4].map((dz) => ({ x: cx + 5.4, z: cz + 1.5 + dz, r: 0.75 })));
  const still = (v) => {
    const i = everyone.indexOf(v);
    if (i >= 0) everyone.splice(i, 1);
    return v;
  };
  const judges = [-1.4, 0, 1.4].map((dz) => still(actor(ctx.moving, cx + 6.2, cz + 1.5 + dz, -Math.PI / 2, 1)));

  // Un ouvrage, étage après étage. « err » : de combien l'étage est de travers (-0,5 à 0,5).
  const piece = (parent, form, sand, k, n, err) => {
    const tones = SANDS[sand].tones;
    const skin = paint(tones[k % 2], { rough: 1 }), trim = paint(tones[2], { rough: 1 });
    const h = 1.7 / n, r = 0.72 * (1 - (0.66 * k) / n), y = k * h + 0.04;
    const g = group(parent, err * 0.55, y, 0);
    g.rotation.z = -err * 0.34;
    const last = k === n - 1;
    if (form === 0) {
      put(g, cyl(r * 0.93, r, h, 18), skin, [0, h / 2, 0]);
      for (let i = 0; i < 8; i++) put(g, box(r * 0.3, h * 0.34, r * 0.18, 0.012), trim, [Math.cos(i * 0.785) * r * 0.86, h, Math.sin(i * 0.785) * r * 0.86], [0, -i * 0.785 + Math.PI / 2, 0]);
      if (last) put(g, cone(r * 1.1, 0.45, 18), paint('#e2475f', { rough: 0.8 }), [0, h + 0.24, 0]);
    } else if (form === 1) {
      put(g, box(r * 1.8, h, r * 1.8, 0.02), skin, [0, h / 2, 0]);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, box(r * 0.4, h * 0.45, r * 0.4, 0.012), trim, [sx * r * 0.7, h, sz * r * 0.7]);
      if (last) put(g, cone(r * 1.25, 0.45, 4), paint('#3f7fd8', { rough: 0.8 }), [0, h + 0.26, 0], [0, Math.PI / 4, 0]);
    } else if (form === 2) {
      put(g, box(r * 2.2, h * 0.94, r * 2.2, 0.01), skin, [0, h / 2, 0]);
      if (last) put(g, cone(r * 1.5, 0.34, 4), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [0, h + 0.17, 0], [0, Math.PI / 4, 0]);
    } else if (form === 3) {
      put(g, cyl(r, r, h * 0.9, 22), skin, [0, h / 2, 0]);
      put(g, ring(r, 0.035, 28), paint(k % 2 ? '#ff7ab8' : '#fff7ef'), [0, h * 0.95, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 6; i++) put(g, ball(0.05, 8, 6), paint('#ffd23f'), [Math.cos(i * 1.047) * r, h * 0.5, Math.sin(i * 1.047) * r]);
      if (last) put(g, ball(0.17, 12, 8), paint('#e2475f', { rough: 0.4 }), [0, h + 0.14, 0]);
    } else {
      const s = Math.sin(k * 1.1) * 0.22;
      put(g, ball(r * 0.82, 14, 10), skin, [s, h / 2, 0], undefined, [1, Math.max(0.5, (h / (r * 0.82)) * 0.75), 1]);
      put(g, cone(r * 0.2, r * 0.42, 6), trim, [s - r * 0.82, h / 2, 0], [0, 0, Math.PI / 2]);
      if (last) {
        put(g, ball(0.24, 14, 10), skin, [s, h + 0.18, 0]);
        for (const e of [-1, 1]) {
          put(g, ball(0.08, 10, 8), paint('#fff7ef'), [s + e * 0.11, h + 0.3, -0.16]);
          put(g, ball(0.04, 8, 6), paint('#33294a'), [s + e * 0.11, h + 0.3, -0.23]);
        }
      }
    }
    applyStyle(g);
    return g;
  };

  // Les trois rivaux et leurs châteaux.
  const rivals = [[-3, 4.4], [0.6, 5.2], [3.4, 4.2]].map(([dx, dz], i) => {
    const at = group(ctx.moving, cx + dx, 0.02, cz + dz);
    const v = still(actor(ctx.moving, cx + dx - 0.1, cz + dz + 1.05, Math.PI, 0.92));
    v.group.position.y = -0.36;
    v.legs.forEach((leg) => (leg.rotation.x = -1.4));
    return { at, v, sand: [1, 4, 3][i], quality: 0, errs: [] };
  });
  const show = (floors) => rivals.forEach((r, i) => {
    r.at.clear();
    for (let k = 0; k < floors; k++) piece(r.at, chosen.form, r.sand, k, FLOORS[chosen.floors], Math.sin((i + 2) * (k + 1) * 1.7) * 0.16);
  });
  const idle = () => show(Math.ceil(FLOORS[chosen.floors] * 0.6));
  idle();

  let game = null;
  const release = () => {
    for (const { w, indoor } of game?.saved ?? []) if (w.indoor?.by === 'concours') w.indoor = indoor ?? null;
  };
  const clear = () => {
    if (!game) return;
    release();
    ctx.moving.remove(game.mine);
    game = null;
    judges.forEach((j) => poses.stand(j));
    idle();
  };
  const note = (q) => (q >= 0.98 ? 10 : THREE.MathUtils.clamp(Math.round(10 * q ** JURY[chosen.jury][1] + (Math.random() - 0.5) * 1.1), 1, 10));
  const place = () => {
    if (!game || game.k >= game.n || game.wait > 0) return;
    const err = game.cursor - 0.5;
    // Tout près du milieu, l'étage est parfaitement droit.
    const off = Math.abs(err) < 0.07 ? 0 : err;
    piece(game.mine, chosen.form, chosen.sand, game.k, game.n, off);
    game.q.push(1 - Math.min(1, Math.abs(off) / 0.5));
    const good = Math.abs(off) < 0.07 ? 'Parfait !' : Math.abs(off) < 0.18 ? 'Presque droit' : 'De travers !';
    game.message = good;
    game.until = 0.9;
    sound.tone(Math.abs(off) < 0.07 ? 880 : Math.abs(off) < 0.18 ? 520 : 200, 0.14, { type: 'triangle', gain: 0.11 });
    for (const r of rivals) {
      const q = THREE.MathUtils.clamp(RIVALS[chosen.rivals][1] + (Math.random() - 0.5) * 0.36, 0, 1);
      r.errs.push(q);
      piece(r.at, chosen.form, r.sand, game.k, game.n, (1 - q) * 0.5 * (Math.random() < 0.5 ? -1 : 1));
    }
    game.k++;
    game.wait = 0.35;
    if (game.k === game.n) game.over = 1.4;
  };

  const defi = {
    id: 'concours', name: 'Le concours de châteaux', kind: 'monde', verb: 'Poser', team: true,
    rule: 'Un curseur va et vient. Appuyez sur A quand il passe au milieu, dans le vert : l’étage sera droit.',
    result: (run) => run.detail ?? '',
    start(run) {
      clear();
      const mine = group(ctx.moving, cx, 0.02, cz);
      put(mine, box(1.9, 0.08, 1.9, 0.02), paint(SANDS[chosen.sand].tones[2], { rough: 1 }), [0, 0.02, 0]);
      applyStyle(mine);
      game = { run, mine, k: 0, n: FLOORS[chosen.floors], q: [], cursor: 0, t: 0, wait: 0.5, over: 0, message: 'Visez le milieu', until: 1.6, saved: [], cheer: 0 };
      rivals.forEach((r) => {
        r.at.clear();
        r.errs = [];
      });
      run.walkers.forEach((w, i) => {
        game.saved.push({ w, indoor: w.indoor });
        w.stance = null;
        w.wear?.('walk');
        const side = i ? 1.7 : -1.7;
        w.pos.set(cx + side, 0, cz - 0.7);
        w.vel.set(0, 0, 0);
        w.facing = -side * 0.6;
        w.camYaw = Math.PI;
        w.indoor = { pitch: 0.46, dist: 7.5, by: 'concours' };
        game.saved[i].at = w.pos.clone();
      });
      run.stage.innerHTML = '<p class="consigne" style="top:22%"></p><div style="position:absolute;left:50%;top:32%;transform:translateX(-50%);width:min(380px,72vw);height:24px;border-radius:12px;background:#1f2147;overflow:hidden;box-shadow:0 0 0 3px #fff">'
        + '<i style="position:absolute;top:0;bottom:0;left:43%;width:14%;background:#2fdc6a"></i><i class="curseur" style="position:absolute;top:2px;bottom:2px;width:8px;margin-left:-4px;border-radius:4px;background:#ffd23f"></i></div>';
    },
    action: place,
    stop(run) {
      if (!run.over) clear();
    },
    update(run, dt) {
      if (!game || game.phase === 'done') return;
      for (const { w, at } of game.saved) w.pos.set(at.x, 0, at.z);
      game.t += dt;
      game.wait -= dt;
      const lap = (game.t / PACES[chosen.pace][1]) % 2;
      game.cursor = 1 - Math.abs(lap - 1);
      const marker = run.stage.querySelector('.curseur');
      if (marker) marker.style.left = `${(game.cursor * 100).toFixed(1)}%`;
      game.until -= dt;
      const p = run.stage.querySelector('.consigne');
      const text = game.until > 0 ? game.message : game.k < game.n ? 'A quand le curseur est dans le vert' : 'Les jurés regardent…';
      if (p && p.textContent !== text) p.textContent = text;
      run.status(`Étage ${game.k} / ${game.n}`, `Jurés ${JURY[chosen.jury][0].toLowerCase()}`);
      if (game.over > 0 && (game.over -= dt) <= 0) {
        const mean = (list) => list.reduce((s, q) => s + q, 0) / list.length;
        const marks = judges.map(() => note(mean(game.q)));
        const total = marks.reduce((s, m) => s + m, 0);
        const others = rivals.map((r) => judges.reduce((s) => s + note(mean(r.errs)), 0));
        const rank = 1 + others.filter((o) => o > total).length;
        run.score = total;
        run.detail = `Jurés : ${marks.join(', ')} · total ${total} sur 30 · rivaux : ${others.sort((a, b) => b - a).join(', ')}`;
        game.phase = 'done';
        game.cheer = rank;
        run.end(rank === 1, RANKS[rank - 1]);
      }
    },
  };

  // Les jurés applaudissent, les rivaux tassent leur sable.
  ctx.updaters.push((dt, time) => {
    if (game?.run.gone) {
      release();
      if (game.saved.every(({ w }) => Math.hypot(w.pos.x - cx, w.pos.z - cz) > 14)) clear();
    }
    const near = [...ctx.walkers()].some(({ walk }) => Math.hypot(walk.pos.x - cx, walk.pos.z - cz) < 45);
    if (!near) return;
    rivals.forEach((r, i) => r.v.arms.forEach((arm, k) => arm.rotation.set(-1.1 + Math.sin(time * 4 + i * 2 + k * 2.4) * 0.35, 0, (k ? -1 : 1) * 0.12)));
    if (game?.phase === 'done') judges.forEach((j) => (game.cheer === 1 ? poses.cheer(j, time) : poses.clap(j, time)));
  });

  const pick = (key, text) => (i, p) => {
    chosen[key] = i;
    if (!game && (key === 'form' || key === 'floors')) idle();
    ctx.open('toast', p.guest, text(i));
  };
  const settings = () => [
    { id: 'forme', title: 'Forme', names: FORMS, at: chosen.form, set: pick('form', (i) => `${FORMS[i]}.`) },
    { id: 'etages', title: 'Étages', names: FLOORS.map((n) => `${n} étages`), at: chosen.floors, set: pick('floors', (i) => `${FLOORS[i]} étages à poser.`) },
    { id: 'curseur', title: 'Curseur', names: PACES.map((s) => s[0]), at: chosen.pace, set: pick('pace', (i) => `Curseur : ${PACES[i][0].toLowerCase()}.`) },
    { id: 'jury', title: 'Jurés', names: JURY.map((s) => s[0]), at: chosen.jury, set: pick('jury', (i) => `Jurés : ${JURY[i][0].toLowerCase()}.`) },
    { id: 'rivaux', title: 'Rivaux', names: RIVALS.map((s) => s[0]), at: chosen.rivals, set: pick('rivals', (i) => `Rivaux : ${RIVALS[i][0].toLowerCase()}.`) },
    { id: 'sable', title: 'Sable', names: SANDS.map((s) => s.name), at: chosen.sand, set: pick('sand', (i) => `Sable ${SANDS[i].name}.`) },
  ];
  ctx.zones.unshift((p) => (!p.guest.riding && Math.hypot(p.walk.pos.x - cx, p.walk.pos.z - cz) < 5.5 ? { place: { id: 'concours', name: 'Le concours de châteaux', settings: settings(), defis: [defi] } } : null));
  spot(ctx, cx, cz - 2.3, 'Participer au concours', 'Jouer', (guest) => ctx.playPlace?.(guest), 1.5);
}
