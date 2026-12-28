// Le hockey sur glace : on prend le palet en passant dessus, A tire vers le but (le stick vise le
// coin), X passe, Y fonce. Un gardien défend chaque cage.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, cyl, put, group, board } from '../park/kit.js';
import { O, clamp, COLOURS, activity, cue, mount } from './commun.js';

// Le milieu de la patinoire, ses demi-côtés et la taille des cages : tout cela se règle.
const H = { x: -52, z: -17, w: 9, d: 13, goal: 2.2, bar: 1.5 };
const line = () => H.d - 2; // la ligne des cages
const FOES = [['Gardien seul', { foes: 0 }], ['1 adversaire', { foes: 1 }], ['2 adversaires', { foes: 2 }], ['3 adversaires', { foes: 3 }], ['4 adversaires', { foes: 4 }], ['5 adversaires', { foes: 5 }], ['L’un contre l’autre', { foes: 1, duel: true }]];
const MATES = [['Sans coéquipier', 0], ['1 coéquipier', 1], ['2 coéquipiers', 2], ['3 coéquipiers', 3], ['4 coéquipiers', 4]];
// Le niveau des patineurs adverses : allure, temps de répit après une reprise, part de vrais tirs.
const LEVEL = [['Débutants', { speed: 3, stun: 2.2, aim: 0 }], ['Amateurs', { speed: 4.2, stun: 1.4, aim: 0.2 }], ['Bons', { speed: 5.2, stun: 1.1, aim: 0.45 }], ['Très forts', { speed: 6.2, stun: 0.9, aim: 0.65 }], ['Champions', { speed: 7.2, stun: 0.65, aim: 0.85 }]];
const SIZES = [['Mini', { w: 6.5, d: 9.5 }], ['Petite', { w: 7.6, d: 11 }], ['Normale', { w: 9, d: 13 }], ['Grande', { w: 10.5, d: 15 }], ['Immense', { w: 12, d: 17 }]];
const CAGES = [['Mini-cages', { goal: 1.3, bar: 0.9 }], ['Petites cages', { goal: 1.75, bar: 1.2 }], ['Cages normales', { goal: 2.2, bar: 1.5 }], ['Grandes cages', { goal: 2.9, bar: 1.9 }], ['Cages géantes', { goal: 3.6, bar: 2.5 }]];
const KEEPERS = [['Poussin', 1.6], ['Junior', 2.4], ['Amateur', 3.3], ['Professionnel', 4.4], ['Mur infranchissable', 6]];
const TIMES = [['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120], ['3 minutes', 180]];
const PUCKS = [['Palet normal', { speed: 19, drag: 0.5, r: 0.28, color: '#20242e' }], ['Palet léger', { speed: 23, drag: 0.8, r: 0.24, color: '#e2475f' }], ['Palet lourd', { speed: 15, drag: 0.9, r: 0.32, color: '#4a4f5e' }], ['Palet glissant', { speed: 20, drag: 0.12, r: 0.28, color: '#2f6fb8' }], ['Gros palet', { speed: 17, drag: 0.5, r: 0.48, color: '#20242e' }]];

export function hockey(ctx) {
  const white = paint('#fff7ef'), red = paint('#e2475f'), ice = paint('#bfe6f8', { rough: 0.08, metal: 0.25 });
  const X = O.x + H.x, Z = O.z + H.z;
  // La glace, ses lignes, la balustrade et les deux cages : reconstruites quand on les règle.
  const arena = new THREE.Group();
  ctx.moving.add(arena);
  const walls = Array.from({ length: 5 }, () => ({ x: X, z: Z, hw: 0.2, hd: 0.2, r: 0.2, h: 1 }));
  ctx.solids.push(...walls);
  const build = () => {
    arena.clear();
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
      for (const e of [-1, 1]) put(arena, cyl(0.08, 0.08, bar, 8), red, [X + e * goal, bar / 2, Z + s * far]);
      put(arena, cyl(0.08, 0.08, goal * 2, 8).rotateZ(Math.PI / 2), red, [X, bar, Z + s * far]);
      for (let k = -goal; k <= goal + 0.01; k += goal / 4) put(arena, box(0.03, bar - 0.05, 0.03), white, [X + k, bar / 2, Z + s * (far + 1)]);
      for (let y = 0.3; y < bar; y += 0.4) put(arena, box(goal * 2, 0.03, 0.03), white, [X, y, Z + s * (far + 1)]);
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
  const restart = (run, side = 0) => {
    const s = run.s;
    Object.assign(s.puck, { x: 0, z: side * 3, vx: 0, vz: 0, owner: null, free: 0 });
    s.skaters.forEach((k, i) => Object.assign(k, { x: (s.skaters.length > 1 ? (i ? 3 : -3) : 0), z: (s.duel && i ? -1 : 1) * 5, vx: 0, vz: 0, heading: s.duel && i ? 0 : Math.PI }));
    s.mates.forEach((m, i) => Object.assign(m, { x: m.lane * H.w * 0.7, z: 3 + (i % 2) * 3, vx: 0, vz: 0, heading: Math.PI, hold: 0 }));
    s.foes.forEach((f, i) => Object.assign(f, { x: clamp((i - (s.foes.length - 1) / 2) * 3.4, -H.w + 1, H.w - 1), z: -4 - (i % 2) * 2.5, vx: 0, vz: 0, stun: 0.6 }));
    s.ready = 1;
  };
  // Déplace un patineur vers un point, avec un peu d'élan.
  const glide = (who, tx, tz, speed, dt, y = 0.03, time = 0) => {
    const dx = tx - who.x, dz = tz - who.z, d = Math.hypot(dx, dz) || 1, v = speed * Math.min(1, d / 1.2);
    who.vx += ((dx / d) * v - who.vx) * Math.min(1, 2.4 * dt);
    who.vz += ((dz / d) * v - who.vz) * Math.min(1, 2.4 * dt);
    who.x = clamp(who.x + who.vx * dt, -H.w + 0.6, H.w - 0.6);
    who.z = clamp(who.z + who.vz * dt, -H.d + 0.8, H.d - 0.8);
    if (Math.hypot(who.vx, who.vz) > 0.4) who.heading = Math.atan2(who.vx, who.vz);
    who.g.position.set(X + who.x, y, Z + who.z);
    who.g.rotation.y = who.heading;
    who.rider.speed = Math.hypot(who.vx, who.vz);
    who.rider.update(time);
  };
  const match = {
    id: 'match', name: 'Le match', kind: 'monde', verb: 'Tirer', team: true, freeze: true,
    buttons: [{ key: 'a', label: 'Tirer' }, { key: 'x', label: 'Passer' }, { key: 'y', label: 'Foncer' }],
    rule: 'Prenez le palet : A tire, X passe ou demande la passe.',
    result: (run) => (run.s?.duel ? `${run.s.score[0]} à ${run.s.score[1]}` : `Buts : ${run.s?.score[0] ?? 0} à ${run.s?.score[1] ?? 0} · Objectif : ${run.s?.target}`),
    start(run) {
      const players = run.match?.players ?? [run.p];
      const root = new THREE.Group();
      ctx.moving.add(root);
      const rules = set.opt('adversaires'), color = set.opt('maillot'), duration = set.opt('duree'), puck = set.opt('palet');
      const duel = Boolean(rules.duel) && players.length > 1;
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(puck.r, puck.r, 0.16, 20), new THREE.MeshBasicMaterial({ color: puck.color }));
      root.add(mesh);
      run.s = { root, type: puck, duel, left: duration, target: Math.max(2, Math.round(duration / 25)), keeper: set.opt('gardien'), level: set.opt('niveau'), score: [0, 0], puck: { mesh }, said: null };
      const cam = 13 * Math.max(0.85, H.d / 13);
      run.s.skaters = players.map((player, i) => {
        const ride = mount(ctx, run, stick(duel && i ? '#ffc531' : color), { player, pose: 'patin', seat: [0, 0.16, 0], cam: [cam, 0.72], fixed: 0 });
        // Un anneau doré sous vos pieds, pour ne pas vous perdre parmi les maillots.
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: i ? '#7fe0ff' : '#ffd23f' }));
        root.add(ring);
        return { ride, ring, goal: duel && i ? 1 : -1, sprint: 0, cool: 0 };
      });
      run.s.mates = duel ? [] : Array.from({ length: set.opt('equipiers') }, (_, i) => ({ ...npc(root, color), lane: [-0.75, 0.75, -0.3, 0.3][i], goal: -1, cool: 0, x: 0, z: 0, vx: 0, vz: 0, hold: 0 }));
      run.s.foes = duel ? [] : Array.from({ length: rules.foes }, () => npc(root, color === '#e2475f' ? '#3f7fd8' : '#e2475f'));
      // L'un contre l'autre, joué seul : un défenseur plus entreprenant.
      run.s.hunt = run.s.level.speed * (rules.duel ? 1.35 : 1);
      run.s.keepers = [-1, 1].map((end) => ({ end, x: 0, ...npc(root, '#ffc531', { build: 'ronde' }) }));
      applyStyle(root);
      restart(run);
    },
    action: (run, cam, p) => shoot(run, p),
    button(run, key, p) {
      const s = run.s, k = skaterOf(s, p), owner = s.puck.owner;
      if (key === 'y' && k.sprint <= -0.8) {
        k.sprint = 0.7;
        sound.hiss?.(0.3, { freq: 2200, gain: 0.12 });
      }
      if (key !== 'x') return;
      if (owner === k) pass(s, k);
      else if (s.mates.includes(owner)) {
        // « Passe ! » : le coéquipier vous la donne.
        push(s, k.x - owner.x, k.z - owner.z, s.type.speed * 0.7);
        s.said = ['Passe demandée !', 0.6];
      }
    },
    update(run, dt) {
      const s = run.s, puck = s.puck, far = line();
      s.ready -= dt;
      s.left -= dt;
      const still = s.ready > 0;
      for (const k of s.skaters) {
        const steer = k.ride.steer();
        k.sprint -= dt;
        k.cool -= dt;
        const speed = (k.sprint > 0 ? 11 : 6.8) * (still ? 0 : 1), keep = Math.exp(-3 * dt);
        k.vx = steer.x * speed + (k.vx - steer.x * speed) * keep;
        k.vz = -steer.y * speed + (k.vz + steer.y * speed) * keep;
        k.x = clamp(k.x + k.vx * dt, -H.w + 0.6, H.w - 0.6);
        k.z = clamp(k.z + k.vz * dt, -H.d + 0.6, H.d - 0.6);
        if (Math.hypot(k.vx, k.vz) > 0.5) k.heading = Math.atan2(k.vx, k.vz);
        k.ride.rider.speed = Math.hypot(k.vx, k.vz);
        k.ride.place(X + k.x, 0.03, Z + k.z, k.heading, run.time);
        k.ring.position.set(X + k.x, 0.06, Z + k.z);
      }
      // Les coéquipiers : l'un va chercher le palet libre, les autres se démarquent devant.
      const near = (who) => Math.hypot(who.x - puck.x, who.z - puck.z);
      const busy = s.skaters.some((k) => near(k) < 3);
      const chaser = !puck.owner && !busy ? [...s.mates].sort((a, b) => near(a) - near(b))[0] : null;
      for (const m of s.mates) {
        m.cool -= dt;
        let tx = m.lane * H.w * 0.85, tz = clamp(puck.z - 4.5, -far + 3, far - 2);
        if (puck.owner === m) {
          m.hold += dt;
          tx = m.x * 0.7;
          tz = -far + 3.5;
          if (!still && (m.z < -far + H.d * 0.5 || m.hold > 2.4)) {
            const corner = (run.random() - 0.5) * 2 * (H.goal - 0.3);
            push(s, corner - puck.x, -far - 1 - puck.z, s.type.speed * 0.85);
            s.said = ['Votre coéquipier tire !', 0.7];
          }
        } else if (m === chaser) (tx = puck.x), (tz = puck.z);
        glide(m, tx, tz, still ? 0 : 5.6, dt, 0.03, run.time);
      }
      // Les adversaires : les deux plus proches vont au palet, les autres gardent leur camp.
      const hunters = [...s.foes].sort((a, b) => near(a) - near(b)).slice(0, 2);
      for (const [i, f] of s.foes.entries()) {
        f.stun -= dt;
        const chase = hunters.includes(f);
        const tx = chase ? puck.x : clamp(puck.x * 0.6 + (i % 2 ? 2.5 : -2.5), -H.w + 1, H.w - 1), tz = chase ? puck.z : clamp(puck.z - 5, -far + 2, far - 4);
        glide(f, tx, tz, f.stun > 0 || still ? 0 : s.hunt * (chase ? 1 : 0.7), dt, 0.03, run.time);
        if (near(f) < 0.85 && f.stun <= 0 && !still) {
          // Il chipe le palet : selon son niveau, un vrai tir ou un simple dégagement.
          if (puck.owner) puck.owner.cool = 0.9;
          puck.x = f.x;
          puck.z = f.z + 0.7;
          const aimed = run.random() < s.level.aim;
          push(s, aimed ? (run.random() - 0.5) * 2 * (H.goal - 0.2) - puck.x : (run.random() - 0.5) * 6, aimed ? far + 1 - puck.z : 6 + run.random() * 4, s.type.speed * (aimed ? 0.8 : 0.5));
          f.stun = s.level.stun;
          sound.boing();
        }
      }
      // Les gardiens suivent le palet devant leur cage.
      for (const g of s.keepers) {
        const want = clamp(puck.x, -H.goal + 0.55, H.goal - 0.55);
        g.x += clamp(want - g.x, -s.keeper * dt, s.keeper * dt);
        g.g.position.set(X + g.x, 0.03, Z + g.end * (far - 0.45));
        g.g.rotation.y = g.end < 0 ? 0 : Math.PI;
        g.rider.pose = Math.abs(puck.z - g.end * far) < 6 ? 'ski' : 'idle';
        g.rider.update(run.time);
      }
      // Le palet : porté par un joueur, ou libre sur la glace.
      puck.free -= dt;
      if (puck.owner) {
        const k = puck.owner;
        puck.x = k.x + Math.sin(k.heading) * 0.85;
        puck.z = k.z + Math.cos(k.heading) * 0.85;
        // L'adversaire peut le reprendre.
        const thief = s.duel && s.skaters.find((o) => o !== k && o.cool <= 0 && Math.hypot(o.x - puck.x, o.z - puck.z) < 0.7);
        if (thief) {
          k.cool = 0.9;
          puck.owner = thief;
          sound.boing();
        }
      } else {
        const drag = Math.exp(-s.type.drag * dt);
        puck.vx *= drag;
        puck.vz *= drag;
        const before = puck.z;
        puck.x += puck.vx * dt;
        puck.z += puck.vz * dt;
        if (Math.abs(puck.x) > H.w - s.type.r) {
          puck.x = Math.sign(puck.x) * (H.w - s.type.r);
          puck.vx *= -0.8;
          sound.tone(190, 0.05, { type: 'square', gain: 0.04 });
        }
        if (Math.abs(puck.z) > H.d - s.type.r) {
          puck.z = Math.sign(puck.z) * (H.d - s.type.r);
          puck.vz *= -0.8;
          sound.tone(190, 0.05, { type: 'square', gain: 0.04 });
        }
        for (const g of s.keepers) {
          const at = g.end * (far - 0.45);
          if ((before - at) * (puck.z - at) <= 0 && Math.abs(puck.x - g.x) < 0.62 + s.type.r && puck.vz * g.end > 0) {
            puck.z = at - g.end * 0.6;
            puck.vz *= -0.35;
            puck.vx = (puck.x - g.x) * 6;
            puck.free = 0.2;
            s.said = ['Arrêt du gardien !', 0.9];
            sound.tone(260, 0.12, { type: 'square', gain: 0.07, to: 140 });
          }
        }
        for (const end of [-1, 1]) {
          const at = end * far;
          if ((before - at) * (puck.z - at) <= 0 && Math.abs(puck.x) < H.goal && puck.vz * end > 0 && s.ready <= 0) {
            const who = end < 0 ? 0 : 1; // la cage du nord compte pour le joueur 1
            s.score[who]++;
            s.said = [s.duel ? `But du joueur ${who + 1} !` : who ? 'But encaissé…' : 'BUT !', 1.6];
            if (!who || s.duel) {
              sound.cheer?.();
              ctx.confetti.burst(new THREE.Vector3(X + puck.x, 2.2, Z + at), 70, 5, 0.6);
            }
            restart(run, who ? -1 : 1);
          }
        }
        if (puck.free <= 0 && Math.hypot(puck.vx, puck.vz) < 12) {
          const reach = (k) => k.cool <= 0 && near(k) < 0.9 + s.type.r;
          const taker = s.skaters.find(reach) ?? s.mates.find(reach);
          if (taker) (puck.owner = taker), (taker.hold = 0);
        }
      }
      puck.mesh.position.set(X + puck.x, 0.12, Z + puck.z);
      if (s.said && (s.said[1] -= dt) <= 0) s.said = null;
      cue(run, s.said?.[0] ?? (s.ready > 0 ? 'Engagement…' : ''));
      run.stage.querySelector('.consigne').hidden = !s.said && s.ready <= 0;
      run.score = s.score[0];
      run.status(s.duel ? `Joueur 1 : ${s.score[0]} · Joueur 2 : ${s.score[1]}` : `Buts : ${s.score[0]} · Encaissés : ${s.score[1]}`, `${Math.max(0, Math.ceil(s.left))} s`);
      if (s.left <= 0) {
        const [a, b] = s.score;
        if (s.duel) run.end(true, a === b ? 'Égalité !' : `Le joueur ${a > b ? 1 : 2} gagne !`);
        else run.end(a >= s.target && a > b, a >= s.target && a > b ? 'Match gagné !' : 'Fin du match');
      }
    },
    stop(run) {
      const s = run.s;
      if (!s) return;
      s.skaters.forEach((k, i) => k.ride.release([H.x + H.w + 2, H.z + (i ? 2 : 0)]));
      s.root.removeFromParent();
    },
  };
  const skaterOf = (s, p) => s.skaters.find((k) => k.ride.player === p) ?? s.skaters[0];
  function push(s, dx, dz, speed) {
    const d = Math.hypot(dx, dz) || 1, puck = s.puck;
    if (puck.owner) puck.owner.cool = 0.35;
    Object.assign(puck, { owner: null, vx: (dx / d) * speed, vz: (dz / d) * speed, free: 0.15 });
    sound.tone(330, 0.08, { type: 'square', gain: 0.07, to: 180 });
  }
  // La passe : au partenaire le mieux placé ; seul, on se la pousse devant soi.
  function pass(s, k) {
    const friends = [...s.mates, ...(s.duel ? [] : s.skaters.filter((o) => o !== k))].sort((a, b) => a.z - b.z);
    const to = friends[0] ?? { x: -k.x * 0.6, z: k.z + k.goal * 5, vx: 0, vz: 0 };
    const tx = to.x + (to.vx ?? 0) * 0.3, tz = to.z + (to.vz ?? 0) * 0.3;
    push(s, tx - s.puck.x, tz - s.puck.z, s.type.speed * 0.72);
  }
  function shoot(run, p) {
    const s = run.s, k = skaterOf(s, p);
    if (s.puck.owner !== k) return;
    const corner = clamp(k.ride.steer().x, -1, 1) * (H.goal - 0.35) + (run.random() - 0.5) * 0.5;
    push(s, corner - s.puck.x, k.goal * line() - s.puck.z + k.goal, s.type.speed);
  }
  Object.assign(set, activity(ctx, {
    id: 'hockey', name: 'Le hockey sur glace',
    inside: (x, z) => Math.abs(x - H.x) < Math.max(9, H.w) + 3.5 && Math.abs(z - H.z) < H.d + 1.5,
    spot: [H.x + 10.8, H.z, 'Jouer au hockey', 'Jouer'],
    settings: [['adversaires', 'Adversaires', FOES, 2], ['equipiers', 'Coéquipiers', MATES, 1], ['niveau', 'Niveau adverse', LEVEL, 1], ['taille', 'Patinoire', SIZES, 2], ['cages', 'Hauteur des cages', CAGES, 2], ['gardien', 'Gardiens', KEEPERS, 2], ['duree', 'Durée', TIMES, 1], ['palet', 'Palet', PUCKS], ['maillot', 'Maillot', COLOURS, 1]],
    onSet: (key, value) => {
      if (key !== 'taille' && key !== 'cages') return;
      Object.assign(H, value);
      build();
    },
    defis: [match],
  }));
}
