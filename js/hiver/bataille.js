// La bataille de boules de neige : on court entre les murets, A lance, X se baisse, Y prépare une
// grosse boule. Les enfants d'en face se cachent, se relèvent et visent.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, ball, cyl, put, group, board } from '../park/kit.js';
import { O, clamp, activity, cue, stage } from './commun.js';

const FX = 30, FZ = 27, HALF = 13, DEEP = 13; // le terrain, autour de son milieu
const TOP = 1.15; // la hauteur d'un muret
// Les murets : [x, z, demi-largeur, demi-épaisseur], du point de vue du milieu.
const LAYOUTS = [
  ['Une ligne de chaque côté', [[-7, -4, 1.6, 0.35], [0, -4, 1.6, 0.35], [7, -4, 1.6, 0.35], [-7, 4, 1.6, 0.35], [0, 4, 1.6, 0.35], [7, 4, 1.6, 0.35]]],
  ['En quinconce', [[-6, -5, 1.5, 0.35], [2, -3, 1.5, 0.35], [8, -6, 1.5, 0.35], [-8, 3, 1.5, 0.35], [-1, 5, 1.5, 0.35], [6, 3, 1.5, 0.35]]],
  ['Deux forts', [[0, -6, 3.4, 0.4], [-3.4, -7.4, 0.4, 1.6], [3.4, -7.4, 0.4, 1.6], [0, 6, 3.4, 0.4], [-3.4, 7.4, 0.4, 1.6], [3.4, 7.4, 0.4, 1.6]]],
  ['Le labyrinthe', [[-8, -3, 1.8, 0.35], [-3, -6, 0.35, 1.8], [3, -2, 1.8, 0.35], [8, -5, 0.35, 1.8], [-6, 2, 0.35, 1.8], [1, 2, 1.8, 0.35], [8, 4, 1.8, 0.35], [-2, 6, 1.8, 0.35]]],
  ['Terrain presque nu', [[-5, -5, 1.2, 0.35], [5, 5, 1.2, 0.35]]],
];
const FOES = [['1 adversaire', 1], ['2 adversaires', 2], ['3 adversaires', 3], ['4 adversaires', 4], ['5 adversaires', 5]];
const BALLS = [['Classiques', { speed: 15, r: 0.17, color: '#ffffff' }], ['Rapides', { speed: 21, r: 0.15, color: '#dff4ff' }], ['Grosses', { speed: 13, r: 0.27, color: '#ffffff' }], ['Molles et lentes', { speed: 10, r: 0.22, color: '#eef3ff' }], ['Colorées', { speed: 15, r: 0.18, color: null }]];
const TIMES = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120]];
const SKILLS = [['Maladroits', { err: 2.6, wait: 3 }], ['Débutants', { err: 1.8, wait: 2.4 }], ['Normaux', { err: 1.15, wait: 1.9 }], ['Adroits', { err: 0.7, wait: 1.5 }], ['Champions', { err: 0.35, wait: 1.1 }]];
const KIDS = ['#e2475f', '#3f7fd8', '#2fbf6a', '#ffc531', '#7c5cd6'];
const at = new THREE.Vector3(), aim = new THREE.Vector3();

export function bataille(ctx) {
  const snow = paint('#e9f2fc', { rough: 0.95 }), cap = paint('#ffffff', { rough: 0.95 });
  // Les murets, reconstruits quand on change de disposition.
  const walls = group(ctx.moving);
  let layout = [];
  const build = (list) => {
    walls.clear();
    layout = list.map(([x, z, hw, hd]) => ({ x: O.x + FX + x, z: O.z + FZ + z, hw, hd }));
    for (const w of layout) {
      put(walls, box(w.hw * 2, TOP - 0.15, w.hd * 2, 0.14), snow, [w.x, (TOP - 0.15) / 2, w.z]);
      for (let i = -w.hw + 0.3; i <= w.hw - 0.2; i += 0.55) put(walls, ball(0.28, 10, 8), cap, [w.x + (w.hw >= w.hd ? i : 0), TOP - 0.2, w.z]);
      if (w.hd > w.hw) for (let i = -w.hd + 0.3; i <= w.hd - 0.2; i += 0.55) put(walls, ball(0.28, 10, 8), cap, [w.x, TOP - 0.2, w.z + i]);
    }
    applyStyle(walls);
  };
  build(LAYOUTS[0][1]);
  // Les quatre coins et l'enseigne.
  for (const [x, z, c] of [[-HALF, -DEEP, '#3f7fd8'], [HALF, -DEEP, '#3f7fd8'], [-HALF, DEEP, '#e2475f'], [HALF, DEEP, '#e2475f']]) {
    put(ctx.still, cyl(0.09, 0.09, 2.6, 8), paint('#8a5a3b'), [O.x + FX + x, 1.3, O.z + FZ + z]);
    put(ctx.still, box(1, 0.6, 0.05), paint(c), [O.x + FX + x + (x < 0 ? 0.5 : -0.5), 2.3, O.z + FZ + z]);
  }
  const sign = board('Boules de neige', '#2f6fb8', 4.6, 0.8);
  sign.position.set(O.x + FX, 3.2, O.z + FZ - DEEP - 1.5);
  ctx.still.add(sign);
  for (const s of [-2.4, 2.4]) put(ctx.still, cyl(0.1, 0.1, 3.4, 8), paint('#8a5a3b'), [O.x + FX + s, 1.7, O.z + FZ - DEEP - 1.55]);

  const blocked = (p, r) => layout.find((w) => p.y < TOP && Math.abs(p.x - w.x) < w.hw + r && Math.abs(p.z - w.z) < w.hd + r);
  const pushOut = (pos, r = 0.4) => {
    for (const w of layout) {
      const dx = pos.x - w.x, dz = pos.z - w.z, ox = w.hw + r - Math.abs(dx), oz = w.hd + r - Math.abs(dz);
      if (ox <= 0 || oz <= 0 || pos.y > TOP) continue;
      if (ox < oz) pos.x += Math.sign(dx || 1) * ox;
      else pos.z += Math.sign(dz || 1) * oz;
    }
  };
  ctx.updaters.push((dt, time, walkers) => { for (const w of walkers) pushOut(w.pos); });

  const set = {};
  // Une boule, lancée en cloche d'un point vers un autre.
  const toss = (s, from, to, speed, r, color, mine) => {
    // Un reflet bleuté, pour que la boule se détache sur la neige.
    const tint = color === '#ffffff' ? '#d8eeff' : color;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshLambertMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.45 }));
    mesh.position.copy(from);
    s.balls.push({ mesh, mine, r, big: r > 0.3, v: to.clone().sub(from).divideScalar(Math.max(0.25, from.distanceTo(to) / speed)) });
    s.balls.at(-1).v.y += 3.5 * Math.max(0.25, from.distanceTo(to) / speed);
    s.root.add(mesh);
    sound.tone(mine ? 520 : 380, 0.08, { type: 'triangle', gain: 0.05, to: mine ? 800 : 260 });
  };
  const splat = (s, p, color = '#ffffff') => {
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshBasicMaterial({ color }));
      m.position.copy(p);
      s.root.add(m);
      s.bits.push({ mesh: m, v: new THREE.Vector3((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4), t: 0.5 });
    }
  };
  const duck = (s, i, on) => {
    const me = s.me[i];
    if (on) {
      me.down = 0.9;
      me.walker.hero.group.visible = false;
      me.walker.away = true;
      me.double.group.position.copy(me.walker.pos);
      me.double.group.rotation.y = me.walker.facing;
      me.double.group.visible = true;
    } else {
      me.walker.away = false;
      me.walker.hero.group.visible = true;
      me.double.group.visible = false;
    }
  };

  const fight = {
    id: 'bataille', name: 'La bataille de boules', kind: 'monde', verb: 'Lancer', team: true,
    buttons: [{ key: 'a', label: 'Lancer' }, { key: 'x', label: 'Se baisser' }, { key: 'y', label: 'Grosse boule' }],
    rule: 'Touchez-les, et abritez-vous derrière les murets !',
    result: (run) => `Touches : ${run.score} · Reçues : ${run.s?.taken ?? 0}`,
    start(run) {
      const root = new THREE.Group();
      ctx.moving.add(root);
      const restore = stage(ctx, run, { x: FX, z: FZ - 8, facing: 0, dist: 9.5, pitch: 0.62 });
      const n = set.opt('adversaires');
      run.s = { root, restore, balls: [], bits: [], taken: 0, left: set.opt('duree'), type: set.opt('boules'), skill: set.opt('adresse') };
      run.s.me = run.walkers.map((walker) => {
        const double = new Passenger();
        double.sitOn(root, walker.hero.rider.look, 'tuck');
        double.group.visible = false;
        return { walker, double, down: 0, cool: 0, heavy: 0, hit: 0 };
      });
      run.s.foes = Array.from({ length: n }, (_, i) => {
        const g = group(root, O.x + FX + (i - (n - 1) / 2) * 4.2, 0, O.z + FZ + 7);
        const rider = new Passenger();
        rider.sitOn(g, { age: 'enfant', shirt: KIDS[i], cap: true, capColor: KIDS[(i + 2) % 5], pants: '#31456b', hairStyle: i % 2 ? 'long' : 'court' }, 'tuck');
        g.rotation.y = Math.PI;
        return { g, rider, state: 'bas', t: 0.8 + run.random() * 1.6, goal: g.position.clone(), out: 0 };
      });
      applyStyle(root);
    },
    action: (run, cam, p) => throwBall(run, p, false),
    button(run, key, p) {
      const s = run.s, i = Math.max(0, s.me.findIndex((m) => m.walker === p.walk));
      if (key === 'x' && s.me[i].down <= 0) duck(s, i, true);
      if (key === 'y') throwBall(run, p, true);
    },
    update(run, dt) {
      const s = run.s;
      s.left -= dt;
      s.me.forEach((me, i) => {
        me.cool -= dt;
        me.heavy -= dt;
        me.hit -= dt;
        const w = me.walker;
        // On reste dans son camp.
        w.pos.x = clamp(w.pos.x, O.x + FX - HALF, O.x + FX + HALF);
        w.pos.z = clamp(w.pos.z, O.z + FZ - DEEP, O.z + FZ - 1);
        if (me.down > 0) {
          w.vel.set(0, 0, 0);
          w.pos.copy(me.double.group.position);
          me.double.update(run.time);
          if ((me.down -= dt) <= 0) duck(s, i, false);
        }
      });
      for (const foe of s.foes) {
        const p = foe.g.position;
        foe.t -= dt;
        at.copy(foe.goal).sub(p);
        at.y = 0;
        if (at.length() > 0.15) p.addScaledVector(at.normalize(), Math.min(2.6 * dt, at.length()));
        pushOut(p);
        if (foe.state === 'bas' && foe.t <= 0) {
          foe.state = 'debout';
          foe.t = 0.55 + run.random() * 0.4;
          foe.rider.pose = 'idle';
        } else if (foe.state === 'debout' && foe.t <= 0) {
          const target = run.pick(s.me);
          foe.rider.move('lance');
          at.set(p.x, 1.35, p.z - 0.4);
          aim.copy(target.walker.pos).setY(target.walker.pos.y + 1.15);
          aim.x += (run.random() - 0.5) * 2 * s.skill.err;
          aim.z += (run.random() - 0.5) * s.skill.err;
          toss(s, at, aim, s.type.speed * 0.85, s.type.r, s.type.color ?? KIDS[0], false);
          foe.state = 'repli';
          foe.t = 0.5;
        } else if (foe.state === 'repli' && foe.t <= 0) {
          foe.state = 'bas';
          foe.rider.pose = 'tuck';
          foe.t = s.skill.wait * (0.6 + run.random() * 0.8);
          foe.goal.set(clamp(p.x + (run.random() - 0.5) * 8, O.x + FX - HALF + 1, O.x + FX + HALF - 1), 0, O.z + FZ + 2 + run.random() * (DEEP - 4));
        } else if (foe.state === 'touche' && foe.t <= 0) {
          foe.state = 'bas';
          foe.t = 0.8;
        }
        foe.g.rotation.x = foe.state === 'touche' ? -0.5 : 0;
        foe.rider.update(run.time);
      }
      for (const b of [...s.balls]) {
        const m = b.mesh.position;
        b.v.y -= 7 * dt;
        m.addScaledVector(b.v, dt);
        let gone = m.y < 0.05 || Boolean(blocked(m, b.r * 0.6));
        if (!gone && b.mine) {
          const foe = s.foes.find((f) => f.state !== 'touche' && Math.hypot(m.x - f.g.position.x, m.z - f.g.position.z) < 0.55 + b.r && m.y < (f.state === 'bas' ? 0.85 : 1.5));
          if (foe) {
            gone = true;
            foe.state = 'touche';
            foe.t = 1;
            foe.rider.pose = 'idle';
            run.score += b.big ? 2 : 1;
            sound.pop();
            sound.note(9 + (run.score % 7), 0.1);
          }
        } else if (!gone) {
          const me = s.me.find((o) => o.hit <= 0 && Math.hypot(m.x - o.walker.pos.x, m.z - o.walker.pos.z) < 0.45 + b.r && m.y - o.walker.pos.y < (o.down > 0 ? 0.8 : 1.75));
          if (me) {
            gone = true;
            me.hit = 0.8;
            s.taken++;
            run.flash();
            sound.boing();
          }
        }
        if (!gone) continue;
        splat(s, m, b.mesh.material.color);
        b.mesh.removeFromParent();
        s.balls.splice(s.balls.indexOf(b), 1);
      }
      for (const bit of [...s.bits]) {
        bit.v.y -= 10 * dt;
        bit.mesh.position.addScaledVector(bit.v, dt);
        if ((bit.t -= dt) > 0) continue;
        bit.mesh.removeFromParent();
        s.bits.splice(s.bits.indexOf(bit), 1);
      }
      run.status(`Touches : ${run.score} · Reçues : ${s.taken}`, `${Math.max(0, Math.ceil(s.left))} s`);
      cue(run, s.left > set.opt('duree') - 3 ? 'Ils se cachent… visez quand ils se relèvent !' : '');
      run.stage.querySelector('.consigne').hidden = s.left <= set.opt('duree') - 3;
      if (s.left <= 0) {
        const win = run.score > s.taken;
        run.end(win, win ? 'Bataille gagnée !' : run.score === s.taken ? 'Match nul' : 'Les enfants l’emportent');
      }
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      s.me.forEach((me, i) => duck(s, i, false));
      s.root.removeFromParent();
      s.restore();
    },
  };
  // On vise tout seul l'enfant le plus proche devant soi.
  function throwBall(run, p, big) {
    const s = run.s, me = s.me.find((m) => m.walker === p.walk) ?? s.me[0], w = me.walker;
    if (me.down > 0 || me.cool > 0 || (big && me.heavy > 0)) return;
    me.cool = 0.45;
    if (big) me.heavy = 3;
    const from = new THREE.Vector3(w.pos.x, w.pos.y + 1.45, w.pos.z + 0.3);
    let best = null, score = Infinity;
    for (const f of s.foes) {
      if (f.state === 'touche') continue;
      const dx = f.g.position.x - w.pos.x, dz = f.g.position.z - w.pos.z;
      // Ceux qui sont debout passent avant ceux qui sont accroupis.
      const value = Math.hypot(dx, dz) + Math.abs(Math.atan2(dx, dz)) * 6 + (f.state === 'bas' ? 8 : 0);
      if (dz > 0 && value < score) (best = f), (score = value);
    }
    const to = best ? new THREE.Vector3(best.g.position.x, best.state === 'bas' ? 0.7 : 1.05, best.g.position.z) : new THREE.Vector3(w.pos.x + Math.sin(w.facing) * 10, 1, w.pos.z + Math.abs(Math.cos(w.facing)) * 10);
    w.facing = Math.atan2(to.x - w.pos.x, to.z - w.pos.z);
    toss(s, from, to, s.type.speed * (big ? 0.72 : 1), s.type.r * (big ? 2 : 1), s.type.color ?? KIDS[Math.floor(Math.random() * 5)], true);
  }
  Object.assign(set, activity(ctx, {
    id: 'bataille', name: 'La bataille de boules de neige',
    inside: (x, z) => Math.abs(x - FX) < HALF + 2 && Math.abs(z - FZ) < DEEP + 2,
    spot: [FX, FZ - DEEP + 1.5, 'Lancer une bataille de boules de neige', 'Jouer'],
    settings: [['adversaires', 'Adversaires', FOES, 2], ['murets', 'Murets', LAYOUTS], ['boules', 'Boules', BALLS], ['duree', 'Durée', TIMES, 1], ['adresse', 'Adresse', SKILLS, 1]],
    onSet: (key, value) => key === 'murets' && build(value),
    defis: [fight],
  }));
}
