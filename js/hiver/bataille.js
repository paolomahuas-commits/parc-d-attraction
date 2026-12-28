// La bataille de boules de neige : on court entre les murets, A lance, X se baisse, Y prépare une
// grosse boule. Deux équipes, un terrain de la taille que l'on veut, et des tours à étages.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, ball, cyl, put, group, board } from '../park/kit.js';
import { O, clamp, activity, cue, stage } from './commun.js';

const FX = 30, FZ = 27; // le milieu du terrain
let HALF = 13, DEEP = 13; // ses demi-côtés : ils se règlent
const TOP = 1.15; // la hauteur d'un muret
// Les murets : [x, z, demi-largeur, demi-épaisseur], du point de vue du milieu.
const LAYOUTS = [
  ['Une ligne de chaque côté', [[-7, -4, 1.6, 0.35], [0, -4, 1.6, 0.35], [7, -4, 1.6, 0.35], [-7, 4, 1.6, 0.35], [0, 4, 1.6, 0.35], [7, 4, 1.6, 0.35]]],
  ['En quinconce', [[-6, -5, 1.5, 0.35], [2, -3, 1.5, 0.35], [8, -6, 1.5, 0.35], [-8, 3, 1.5, 0.35], [-1, 5, 1.5, 0.35], [6, 3, 1.5, 0.35]]],
  ['Deux forts', [[0, -6, 3.4, 0.4], [-3.4, -7.4, 0.4, 1.6], [3.4, -7.4, 0.4, 1.6], [0, 6, 3.4, 0.4], [-3.4, 7.4, 0.4, 1.6], [3.4, 7.4, 0.4, 1.6]]],
  ['Le labyrinthe', [[-8, -3, 1.8, 0.35], [-3, -6, 0.35, 1.8], [3, -2, 1.8, 0.35], [8, -5, 0.35, 1.8], [-6, 2, 0.35, 1.8], [1, 2, 1.8, 0.35], [8, 4, 1.8, 0.35], [-2, 6, 1.8, 0.35]]],
  ['Terrain presque nu', [[-5, -5, 1.2, 0.35], [5, 5, 1.2, 0.35]]],
];
const FOES = [['1 adversaire', 1], ['3 adversaires', 3], ['5 adversaires', 5], ['7 adversaires', 7], ['9 adversaires', 9]];
const MATES = [['Sans coéquipier', 0], ['1 coéquipier', 1], ['2 coéquipiers', 2], ['4 coéquipiers', 4], ['6 coéquipiers', 6]];
const FIELDS = [['Petit', [9.5, 10]], ['Moyen', [13, 13]], ['Grand', [15, 16]], ['Très grand', [17, 19]], ['Immense', [19, 21]]];
// Les étages : [x, z, demi-largeur, demi-profondeur, hauteur], x et z en part du terrain, de notre côté.
const FLOORS = [
  ['Terrain plat', []],
  ['Deux buttes basses', [[-0.5, -0.45, 2.2, 1.7, 0.9], [0.5, -0.45, 2.2, 1.7, 0.9]]],
  ['Une tour par équipe', [[0, -0.5, 2.6, 1.8, 2]]],
  ['Deux tours par équipe', [[-0.55, -0.5, 2.1, 1.7, 2], [0.55, -0.5, 2.1, 1.7, 2]]],
  ['Château à deux étages', [[0, -0.52, 4.6, 2.1, 1.6, 'etage']]],
];
const BALLS = [['Classiques', { speed: 15, r: 0.17, color: '#ffffff' }], ['Rapides', { speed: 21, r: 0.15, color: '#dff4ff' }], ['Grosses', { speed: 13, r: 0.27, color: '#ffffff' }], ['Molles et lentes', { speed: 10, r: 0.22, color: '#eef3ff' }], ['Colorées', { speed: 15, r: 0.18, color: null }]];
const TIMES = [['30 secondes', 30], ['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120]];
const SKILLS = [['Maladroits', { err: 2.6, wait: 3 }], ['Débutants', { err: 1.8, wait: 2.4 }], ['Normaux', { err: 1.15, wait: 1.9 }], ['Adroits', { err: 0.7, wait: 1.5 }], ['Champions', { err: 0.35, wait: 1.1 }]];
const KIDS = ['#e2475f', '#3f7fd8', '#2fbf6a', '#ffc531', '#7c5cd6'];
const THEM = ['#e2475f', '#ff7a2e', '#c0405a'], US = ['#3f7fd8', '#12b5a5', '#7c5cd6'];
const at = new THREE.Vector3(), aim = new THREE.Vector3();

export function bataille(ctx) {
  const snow = paint('#e9f2fc', { rough: 0.95 }), cap = paint('#ffffff', { rough: 0.95 });
  // Le terrain : reconstruit quand on change sa taille, ses murets ou ses étages.
  const walls = group(ctx.moving);
  const want = { layout: LAYOUTS[0][1], floors: FLOORS[0][1] };
  let layout = [], decks = [];
  // La hauteur d'un étage ou d'une rampe en (x, z).
  const deckAt = (x, z) => {
    let h = 0;
    for (const d of decks) {
      const dx = x - d.x, dz = z - d.z;
      if (Math.abs(dx) >= d.hw || Math.abs(dz) >= d.hd) continue;
      const t = d.axis === 'x' ? (dx / d.hw + 1) / 2 : d.axis === 'z' ? (dz / d.hd + 1) / 2 : 1;
      h = Math.max(h, d.axis ? d.from + (d.to - d.from) * t : d.to);
    }
    return h;
  };
  ctx.deck(deckAt);
  const slab = (d) => {
    decks.push(d);
    if (!d.axis) {
      put(walls, box(d.hw * 2, d.to - d.from, d.hd * 2, 0.1), snow, [d.x, (d.to + d.from) / 2, d.z]);
      put(walls, box(d.hw * 2 + 0.1, 0.12, d.hd * 2 + 0.1, 0.05), paint('#cfe4fb'), [d.x, d.to - 0.05, d.z]);
      return;
    }
    const along = d.axis === 'z' ? d.hd * 2 : d.hw * 2, rise = d.to - d.from, length = Math.hypot(along, rise), tilt = Math.atan2(rise, along);
    const ramp = d.axis === 'z' ? box(d.hw * 2, 0.18, length, 0.05) : box(length, 0.18, d.hd * 2, 0.05);
    put(walls, ramp, paint('#cfe4fb'), [d.x, d.from + rise / 2 - 0.08, d.z], d.axis === 'z' ? [-tilt, 0, 0] : [0, 0, tilt]);
  };
  const build = () => {
    walls.clear();
    decks = [];
    layout = want.layout.map(([x, z, hw, hd]) => ({ x: O.x + FX + (x * HALF) / 13, z: O.z + FZ + (z * DEEP) / 13, hw, hd, base: 0, high: TOP }));
    for (const [rx, rz, hw, hd, h, more] of want.floors) {
      for (const side of [1, -1]) { // notre côté, puis le leur
        const x = O.x + FX + rx * HALF, z = O.z + FZ + rz * DEEP * side, run = Math.min(h * 2.1, DEEP + rz * DEEP - hd - 0.3);
        slab({ x, z, hw, hd, from: 0, to: h });
        // La rampe d'accès, vers le fond de son camp.
        slab({ x: x + (more ? hw - 1.2 : 0), z: z - side * (hd + run / 2), hw: 1.1, hd: run / 2, from: side > 0 ? 0 : h, to: side > 0 ? h : 0, axis: 'z' });
        // Le parapet, face à l'adversaire.
        layout.push({ x, z: z + side * (hd - 0.2), hw: hw - 0.1, hd: 0.2, base: h, high: 0.75 });
        if (more) {
          // Le second étage, au bout du premier, et son escalier.
          const top = h + 1.5, cx = x - hw + 1.4;
          slab({ x: cx, z, hw: 1.3, hd: hd - 0.3, from: h, to: top });
          slab({ x: cx + 1.3 + 1.5, z: z - side * 0.6, hw: 1.5, hd: 0.8, from: top, to: h, axis: 'x' });
          layout.push({ x: cx, z: z + side * (hd - 0.5), hw: 1.3, hd: 0.2, base: top, high: 0.7 });
          put(walls, cyl(0.06, 0.06, 1.6, 8), paint('#8a5a3b'), [cx, top + 0.8, z]);
          put(walls, box(0.9, 0.55, 0.05), paint(side > 0 ? '#3f7fd8' : '#e2475f'), [cx + 0.45, top + 1.35, z]);
        }
      }
    }
    for (const w of layout) {
      const high = w.high - 0.15;
      put(walls, box(w.hw * 2, high, w.hd * 2, 0.14), snow, [w.x, w.base + high / 2, w.z]);
      for (let i = -w.hw + 0.3; i <= w.hw - 0.2; i += 0.55) put(walls, ball(0.24, 10, 8), cap, [w.x + (w.hw >= w.hd ? i : 0), w.base + high - 0.05, w.z]);
      if (w.hd > w.hw) for (let i = -w.hd + 0.3; i <= w.hd - 0.2; i += 0.55) put(walls, ball(0.24, 10, 8), cap, [w.x, w.base + high - 0.05, w.z + i]);
    }
    // Les quatre coins et l'enseigne.
    for (const [x, z, c] of [[-HALF, -DEEP, '#3f7fd8'], [HALF, -DEEP, '#3f7fd8'], [-HALF, DEEP, '#e2475f'], [HALF, DEEP, '#e2475f']]) {
      put(walls, cyl(0.09, 0.09, 2.6, 8), paint('#8a5a3b'), [O.x + FX + x, 1.3, O.z + FZ + z]);
      put(walls, box(1, 0.6, 0.05), paint(c), [O.x + FX + x + (x < 0 ? 0.5 : -0.5), 2.3, O.z + FZ + z]);
    }
    for (const s of [-2.4, 2.4]) put(walls, cyl(0.1, 0.1, 3.4, 8), paint('#8a5a3b'), [O.x + FX + s, 1.7, O.z + FZ - DEEP - 1.55]);
    const sign = board('Boules de neige', '#2f6fb8', 4.6, 0.8);
    sign.position.set(O.x + FX, 3.2, O.z + FZ - DEEP - 1.5);
    walls.add(sign);
    applyStyle(walls);
  };
  build();

  const blocked = (p, r) => layout.some((w) => p.y > w.base && p.y < w.base + w.high && Math.abs(p.x - w.x) < w.hw + r && Math.abs(p.z - w.z) < w.hd + r) || p.y < deckAt(p.x, p.z) - 0.05;
  const shove = (pos, w, r) => {
    const dx = pos.x - w.x, dz = pos.z - w.z, ox = w.hw + r - Math.abs(dx), oz = w.hd + r - Math.abs(dz);
    if (ox <= 0 || oz <= 0) return;
    if (ox < oz) pos.x += Math.sign(dx || 1) * ox;
    else pos.z += Math.sign(dz || 1) * oz;
  };
  const pushOut = (pos, r = 0.4) => {
    for (const w of layout) if (pos.y > w.base - 0.5 && pos.y < w.base + w.high) shove(pos, w, r);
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

  // Une équipe : les premiers montent sur les tours, les autres courent au sol.
  const team = (run, root, n, side) => {
    const posts = decks.filter((d) => !d.axis && (d.z - O.z - FZ) * side < 0);
    return Array.from({ length: n }, (_, i) => {
      const post = i < posts.length && i % 2 === 0 ? posts[i] : i && i <= posts.length ? posts[i - 1] : null;
      const x = post ? post.x : O.x + FX + clamp((i - (n - 1) / 2) * ((2 * HALF - 4) / Math.max(1, n)), -HALF + 1, HALF - 1);
      const z = post ? post.z : O.z + FZ - side * (DEEP * 0.3 + (i % 3));
      const g = group(root, x, post ? post.to : 0, z);
      const rider = new Passenger(), colors = side > 0 ? US : THEM;
      rider.sitOn(g, { age: 'enfant', shirt: colors[i % 3], cap: true, capColor: colors[(i + 1) % 3], pants: '#31456b', hairStyle: i % 2 ? 'long' : 'court' }, 'tuck');
      g.rotation.y = side > 0 ? 0 : Math.PI;
      return { g, rider, side, post, state: 'bas', t: 0.8 + run.random() * 1.6, goal: g.position.clone() };
    });
  };
  const live = (run, kid, dt) => {
    const s = run.s, p = kid.g.position;
    kid.t -= dt;
    at.copy(kid.goal).sub(p);
    at.y = 0;
    if (at.length() > 0.15) p.addScaledVector(at.normalize(), Math.min(2.6 * dt, at.length()));
    if (!kid.post) for (const d of decks) if (!d.axis) shove(p, d, 0.35);
    p.y = deckAt(p.x, p.z);
    pushOut(p);
    if (kid.state === 'bas' && kid.t <= 0) {
      kid.state = 'debout';
      kid.t = 0.55 + run.random() * 0.4;
      kid.rider.pose = 'idle';
    } else if (kid.state === 'debout' && kid.t <= 0) {
      // Qui viser : les joueurs et leurs coéquipiers pour les uns, l'autre camp pour les autres.
      const targets = kid.side < 0 ? [...s.me.map((m) => m.walker.pos), ...s.mates.map((m) => m.g.position)] : s.foes.map((f) => f.g.position);
      const goal = targets.length ? run.pick(targets) : null;
      if (goal) {
        kid.rider.move('lance');
        at.set(p.x, p.y + 1.35, p.z - kid.side * -0.4);
        aim.copy(goal).setY(goal.y + 1.05);
        // Vos coéquipiers visent un peu moins bien que vous : à vous de faire la différence.
        const err = kid.side < 0 ? s.skill.err : 1.4;
        aim.x += (run.random() - 0.5) * 2 * err;
        aim.z += (run.random() - 0.5) * err;
        toss(s, at, aim, s.type.speed * 0.85, s.type.r, s.type.color ?? (kid.side < 0 ? THEM[0] : US[0]), kid.side > 0);
      }
      kid.state = 'repli';
      kid.t = 0.5;
    } else if (kid.state === 'repli' && kid.t <= 0) {
      kid.state = 'bas';
      kid.rider.pose = 'tuck';
      kid.t = (kid.side < 0 ? s.skill.wait : 2.2) * (0.6 + run.random() * 0.8);
      const d = kid.post;
      if (d) kid.goal.set(d.x + (run.random() - 0.5) * (d.hw * 2 - 1.2), 0, d.z + (run.random() - 0.5) * (d.hd * 2 - 1.2));
      else kid.goal.set(clamp(p.x + (run.random() - 0.5) * 8, O.x + FX - HALF + 1, O.x + FX + HALF - 1), 0, O.z + FZ - kid.side * (2 + run.random() * (DEEP - 4)));
    } else if (kid.state === 'touche' && kid.t <= 0) {
      kid.state = 'bas';
      kid.t = 0.8;
    }
    kid.g.rotation.x = kid.state === 'touche' ? -0.5 : 0;
    kid.rider.update(run.time);
  };

  const fight = {
    id: 'bataille', name: 'La bataille de boules', kind: 'monde', verb: 'Lancer', team: true,
    buttons: [{ key: 'a', label: 'Lancer' }, { key: 'x', label: 'Se baisser' }, { key: 'y', label: 'Grosse boule' }],
    rule: 'Touchez-les, et abritez-vous derrière les murets !',
    result: (run) => `Touches : ${run.score} · Reçues : ${run.s?.taken ?? 0}`,
    start(run) {
      const root = new THREE.Group();
      ctx.moving.add(root);
      const restore = stage(ctx, run, { x: FX, z: FZ - DEEP * 0.65, facing: 0, dist: 9.5 + (HALF - 13) * 0.35, pitch: 0.66 });
      run.s = { root, restore, balls: [], bits: [], taken: 0, left: set.opt('duree'), type: set.opt('boules'), skill: set.opt('adresse') };
      run.s.me = run.walkers.map((walker) => {
        const double = new Passenger();
        double.sitOn(root, walker.hero.rider.look, 'tuck');
        double.group.visible = false;
        return { walker, double, down: 0, cool: 0, heavy: 0, hit: 0 };
      });
      run.s.foes = team(run, root, set.opt('adversaires'), -1);
      run.s.mates = team(run, root, set.opt('equipiers'), 1);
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
      for (const kid of [...s.foes, ...s.mates]) live(run, kid, dt);
      for (const b of [...s.balls]) {
        const m = b.mesh.position;
        b.v.y -= 7 * dt;
        m.addScaledVector(b.v, dt);
        let gone = m.y < 0.05 || blocked(m, b.r * 0.6);
        const touch = (k) => {
          const p = k.g.position;
          return k.state !== 'touche' && Math.hypot(m.x - p.x, m.z - p.z) < 0.55 + b.r && m.y > p.y && m.y - p.y < (k.state === 'bas' ? 0.85 : 1.5);
        };
        const kid = gone ? null : (b.mine ? s.foes : s.mates).find(touch);
        if (kid) {
          gone = true;
          kid.state = 'touche';
          kid.t = 1;
          kid.rider.pose = 'idle';
          sound.pop();
          if (b.mine) {
            run.score += b.big ? 2 : 1;
            sound.note(9 + (run.score % 7), 0.1);
          } else s.taken++;
        } else if (!gone && !b.mine) {
          const me = s.me.find((o) => o.hit <= 0 && Math.hypot(m.x - o.walker.pos.x, m.z - o.walker.pos.z) < 0.45 + b.r && m.y - o.walker.pos.y > 0 && m.y - o.walker.pos.y < (o.down > 0 ? 0.8 : 1.75));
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
        run.end(win, win ? 'Bataille gagnée !' : run.score === s.taken ? 'Match nul' : 'L’autre équipe l’emporte');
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
    const from = new THREE.Vector3(w.pos.x, w.pos.y + 1.45, w.pos.z + 0.5);
    let best = null, score = Infinity;
    for (const f of s.foes) {
      if (f.state === 'touche') continue;
      const dx = f.g.position.x - w.pos.x, dz = f.g.position.z - w.pos.z;
      // Ceux qui sont debout passent avant ceux qui sont accroupis.
      const value = Math.hypot(dx, dz) + Math.abs(Math.atan2(dx, dz)) * 6 + (f.state === 'bas' ? 8 : 0);
      if (dz > 0 && value < score) (best = f), (score = value);
    }
    const to = best ? new THREE.Vector3(best.g.position.x, best.g.position.y + (best.state === 'bas' ? 0.7 : 1.05), best.g.position.z) : new THREE.Vector3(w.pos.x + Math.sin(w.facing) * 10, 1, w.pos.z + Math.abs(Math.cos(w.facing)) * 10);
    w.facing = Math.atan2(to.x - w.pos.x, to.z - w.pos.z);
    toss(s, from, to, s.type.speed * (big ? 0.72 : 1), s.type.r * (big ? 2 : 1), s.type.color ?? KIDS[Math.floor(Math.random() * 5)], true);
  }
  Object.assign(set, activity(ctx, {
    id: 'bataille', name: 'La bataille de boules de neige',
    inside: (x, z) => Math.abs(x - FX) < HALF + 2 && Math.abs(z - FZ) < DEEP + 2,
    spot: [FX, FZ - 11.5, 'Lancer une bataille de boules de neige', 'Jouer'],
    settings: [['adversaires', 'Adversaires', FOES, 1], ['equipiers', 'Coéquipiers', MATES, 2], ['terrain', 'Terrain', FIELDS, 1], ['etages', 'Étages', FLOORS], ['murets', 'Murets', LAYOUTS], ['boules', 'Boules', BALLS], ['duree', 'Durée', TIMES, 1], ['adresse', 'Adresse', SKILLS, 1]],
    onSet: (key, value) => {
      if (key === 'terrain') [HALF, DEEP] = value;
      else if (key === 'murets') want.layout = value;
      else if (key === 'etages') want.floors = value;
      else return;
      build();
    },
    defis: [fight],
  }));
}
