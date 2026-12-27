// Le hockey sur glace : on prend le palet en passant dessus, A tire vers le but (le stick vise le
// coin), X passe, Y fonce. Un gardien défend chaque cage.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, cyl, put, group, board } from '../park/kit.js';
import { O, clamp, COLOURS, activity, cue, mount } from './commun.js';

const H = { x: -52, z: -17, w: 9, d: 13 }; // le milieu et les demi-côtés
const GOAL = 2.2, LINE = H.d - 2; // la demi-largeur des cages et leur ligne
const MATCHES = [['Contre le gardien seul', { foes: 0 }], ['Un défenseur', { foes: 1 }], ['Deux défenseurs', { foes: 2 }], ['Trois défenseurs', { foes: 3 }], ['L’un contre l’autre', { foes: 1, duel: true }]];
const KEEPERS = [['Poussin', 1.6], ['Junior', 2.4], ['Amateur', 3.3], ['Professionnel', 4.4], ['Mur infranchissable', 6]];
const TIMES = [['45 secondes', 45], ['1 minute', 60], ['1 min 30', 90], ['2 minutes', 120], ['3 minutes', 180]];
const PUCKS = [['Palet normal', { speed: 19, drag: 0.5, r: 0.28, color: '#20242e' }], ['Palet léger', { speed: 23, drag: 0.8, r: 0.24, color: '#e2475f' }], ['Palet lourd', { speed: 15, drag: 0.9, r: 0.32, color: '#4a4f5e' }], ['Palet glissant', { speed: 20, drag: 0.12, r: 0.28, color: '#2f6fb8' }], ['Gros palet', { speed: 17, drag: 0.5, r: 0.48, color: '#20242e' }]];

export function hockey(ctx) {
  const white = paint('#fff7ef'), red = paint('#e2475f'), ice = paint('#bfe6f8', { rough: 0.08, metal: 0.25 });
  const X = O.x + H.x, Z = O.z + H.z;
  // La glace, ses lignes, la balustrade et les deux cages.
  put(ctx.still, box(H.w * 2, 0.06, H.d * 2, 0.02), ice, [X, 0, Z]);
  put(ctx.still, box(H.w * 2, 0.02, 0.2), red, [X, 0.045, Z]);
  for (const s of [-1, 1]) {
    put(ctx.still, box(H.w * 2, 0.02, 0.14), paint('#3f7fd8'), [X, 0.045, Z + s * H.d * 0.35]);
    put(ctx.still, box(GOAL * 2, 0.02, 0.12), red, [X, 0.045, Z + s * LINE]);
    put(ctx.still, box(0.3, 0.9, H.d * 2 + 0.3, 0.05), white, [X + s * (H.w + 0.15), 0.45, Z]);
    put(ctx.still, box(H.w * 2, 0.9, 0.3, 0.05), white, [X, 0.45, Z + s * (H.d + 0.15)]);
    put(ctx.still, box(0.34, 0.14, H.d * 2 + 0.3), paint('#3f7fd8'), [X + s * (H.w + 0.15), 0.95, Z]);
    put(ctx.still, box(H.w * 2, 0.14, 0.34), paint('#3f7fd8'), [X, 0.95, Z + s * (H.d + 0.15)]);
    for (const e of [-1, 1]) put(ctx.still, cyl(0.08, 0.08, 1.5, 8), red, [X + e * GOAL, 0.75, Z + s * LINE]);
    put(ctx.still, cyl(0.08, 0.08, GOAL * 2, 8).rotateZ(Math.PI / 2), red, [X, 1.5, Z + s * LINE]);
    for (let k = -GOAL; k <= GOAL; k += 0.55) put(ctx.still, box(0.03, 1.45, 0.03), white, [X + k, 0.74, Z + s * (LINE + 1)]);
    for (let y = 0.3; y < 1.5; y += 0.4) put(ctx.still, box(GOAL * 2, 0.03, 0.03), white, [X, y, Z + s * (LINE + 1)]);
  }
  // La balustrade est solide, avec une entrée au milieu du côté droit.
  for (let z = -H.d; z <= H.d; z += 1) for (const s of [-1, 1]) if (!(s > 0 && Math.abs(z) < 1.6)) ctx.solids.push({ x: X + s * (H.w + 0.15), z: Z + z, r: 0.45, h: 1 });
  for (let x = -H.w; x <= H.w; x += 1) for (const s of [-1, 1]) ctx.solids.push({ x: X + x, z: Z + s * (H.d + 0.15), r: 0.45, h: 1 });
  const sign = board('Hockey', '#c0405a', 3.6, 0.8);
  sign.position.set(X, 2.8, Z - H.d - 0.4);
  ctx.still.add(sign);
  for (const s of [-1.9, 1.9]) put(ctx.still, cyl(0.1, 0.1, 3, 8), paint('#8a5a3b'), [X + s, 1.5, Z - H.d - 0.45]);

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
    s.foes.forEach((f, i) => Object.assign(f, { x: (i - (s.foes.length - 1) / 2) * 4, z: -4 - (i % 2) * 2.5, vx: 0, vz: 0, stun: 0.6 }));
    s.ready = 1;
  };
  const match = {
    id: 'match', name: 'Le match', kind: 'monde', verb: 'Tirer', team: true, freeze: true,
    buttons: [{ key: 'a', label: 'Tirer' }, { key: 'x', label: 'Passer' }, { key: 'y', label: 'Foncer' }],
    rule: 'Prenez le palet : A tire, le stick vise le coin.',
    result: (run) => (run.s?.duel ? `${run.s.score[0]} à ${run.s.score[1]}` : `Buts : ${run.score} · Objectif : ${run.s?.target}`),
    start(run) {
      const players = run.match?.players ?? [run.p];
      const root = new THREE.Group();
      ctx.moving.add(root);
      const rules = set.opt('match'), color = set.opt('maillot'), duration = set.opt('duree'), puck = set.opt('palet');
      const duel = Boolean(rules.duel) && players.length > 1;
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(puck.r, puck.r, 0.16, 20), new THREE.MeshBasicMaterial({ color: puck.color }));
      root.add(mesh);
      run.s = { root, type: puck, duel, left: duration, target: Math.max(2, Math.round(duration / 25)), keeper: set.opt('gardien'), score: [0, 0], puck: { mesh }, said: null };
      run.s.skaters = players.map((player, i) => {
        const ride = mount(ctx, run, stick(duel && i ? '#ffc531' : color), { player, pose: 'patin', seat: [0, 0.16, 0], cam: [13, 0.72], fixed: 0 });
        return { ride, goal: duel && i ? 1 : -1, sprint: 0, cool: 0 };
      });
      run.s.foes = duel ? [] : Array.from({ length: rules.foes }, () => npc(root, color === '#e2475f' ? '#3f7fd8' : '#e2475f'));
      // En attaquant adverse (l'un contre l'autre, seul), un défenseur plus entreprenant.
      run.s.hunt = rules.duel ? 6.4 : 4.2;
      run.s.keepers = [-1, 1].map((end) => ({ end, x: 0, ...npc(root, '#ffc531', { build: 'ronde' }) }));
      applyStyle(root);
      restart(run);
    },
    action: (run, cam, p) => shoot(run, p),
    button(run, key, p) {
      const s = run.s, k = skaterOf(s, p);
      if (key === 'y' && k.sprint <= -0.8) {
        k.sprint = 0.7;
        sound.hiss?.(0.3, { freq: 2200, gain: 0.12 });
      }
      if (key === 'x' && s.puck.owner === k) {
        const mate = s.skaters.find((o) => o !== k);
        const to = mate && !s.duel ? mate : { x: -k.x * 0.6, z: k.z + k.goal * 5 };
        push(s, to.x - k.x, to.z - k.z, s.type.speed * 0.72);
      }
    },
    update(run, dt) {
      const s = run.s, puck = s.puck;
      s.ready -= dt;
      s.left -= dt;
      for (const k of s.skaters) {
        const steer = k.ride.steer();
        k.sprint -= dt;
        k.cool -= dt;
        const speed = (k.sprint > 0 ? 11 : 6.8) * (s.ready > 0 ? 0 : 1), keep = Math.exp(-3 * dt);
        k.vx = steer.x * speed + (k.vx - steer.x * speed) * keep;
        k.vz = -steer.y * speed + (k.vz + steer.y * speed) * keep;
        k.x = clamp(k.x + k.vx * dt, -H.w + 0.6, H.w - 0.6);
        k.z = clamp(k.z + k.vz * dt, -H.d + 0.6, H.d - 0.6);
        if (Math.hypot(k.vx, k.vz) > 0.5) k.heading = Math.atan2(k.vx, k.vz);
        k.ride.rider.speed = Math.hypot(k.vx, k.vz);
        k.ride.place(X + k.x, 0.03, Z + k.z, k.heading, run.time);
      }
      // Les défenseurs vont au palet.
      for (const f of s.foes) {
        f.stun -= dt;
        const dx = puck.x - f.x, dz = puck.z - f.z, d = Math.hypot(dx, dz) || 1;
        const speed = f.stun > 0 || s.ready > 0 ? 0 : s.hunt;
        f.vx += ((dx / d) * speed - f.vx) * Math.min(1, 2.2 * dt);
        f.vz += ((dz / d) * speed - f.vz) * Math.min(1, 2.2 * dt);
        f.x = clamp(f.x + f.vx * dt, -H.w + 0.6, H.w - 0.6);
        f.z = clamp(f.z + f.vz * dt, -LINE + 1.5, LINE - 1.5);
        f.g.position.set(X + f.x, 0.03, Z + f.z);
        if (Math.hypot(f.vx, f.vz) > 0.3) f.g.rotation.y = Math.atan2(f.vx, f.vz);
        f.rider.speed = Math.hypot(f.vx, f.vz);
        f.rider.update(run.time);
        if (d < 0.85 && f.stun <= 0) {
          // Il chipe le palet et le dégage vers l'autre bout.
          if (puck.owner) puck.owner.cool = 0.9;
          puck.x = f.x;
          puck.z = f.z + 0.7;
          push(s, (run.random() - 0.5) * 6, 6 + run.random() * 4, s.type.speed * 0.5);
          f.stun = 1.4;
          sound.boing();
        }
      }
      // Les gardiens suivent le palet devant leur cage.
      for (const g of s.keepers) {
        const want = clamp(puck.x, -GOAL + 0.55, GOAL - 0.55);
        g.x += clamp(want - g.x, -s.keeper * dt, s.keeper * dt);
        g.g.position.set(X + g.x, 0.03, Z + g.end * (LINE - 0.45));
        g.g.rotation.y = g.end < 0 ? 0 : Math.PI;
        g.rider.pose = Math.abs(puck.z - g.end * LINE) < 6 ? 'ski' : 'idle';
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
          const line = g.end * (LINE - 0.45);
          if ((before - line) * (puck.z - line) <= 0 && Math.abs(puck.x - g.x) < 0.62 + s.type.r && puck.vz * g.end > 0) {
            puck.z = line - g.end * 0.6;
            puck.vz *= -0.35;
            puck.vx = (puck.x - g.x) * 6;
            puck.free = 0.2;
            s.said = ['Arrêt du gardien !', 0.9];
            sound.tone(260, 0.12, { type: 'square', gain: 0.07, to: 140 });
          }
        }
        for (const end of [-1, 1]) {
          const line = end * LINE;
          if ((before - line) * (puck.z - line) <= 0 && Math.abs(puck.x) < GOAL && puck.vz * end > 0 && s.ready <= 0) {
            const who = end < 0 ? 0 : 1; // la cage du nord compte pour le joueur 1
            s.score[who]++;
            s.said = [s.duel ? `But du joueur ${who + 1} !` : who ? 'But encaissé…' : 'BUT !', 1.6];
            if (!who || s.duel) {
              sound.cheer?.();
              ctx.confetti.burst(new THREE.Vector3(X + puck.x, 2.2, Z + line), 70, 5, 0.6);
            }
            restart(run, who ? -1 : 1);
          }
        }
        if (puck.free <= 0 && Math.hypot(puck.vx, puck.vz) < 12) {
          const taker = s.skaters.find((k) => k.cool <= 0 && Math.hypot(k.x - puck.x, k.z - puck.z) < 0.9 + s.type.r);
          if (taker) puck.owner = taker;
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
  function shoot(run, p) {
    const s = run.s, k = skaterOf(s, p);
    if (s.puck.owner !== k) return;
    const corner = clamp(k.ride.steer().x, -1, 1) * (GOAL - 0.35) + (run.random() - 0.5) * 0.5;
    push(s, corner - s.puck.x, k.goal * LINE - s.puck.z + k.goal, s.type.speed);
  }
  Object.assign(set, activity(ctx, {
    id: 'hockey', name: 'Le hockey sur glace',
    inside: (x, z) => Math.abs(x - H.x) < H.w + 3.5 && Math.abs(z - H.z) < H.d + 1.5,
    spot: [H.x + H.w + 1.8, H.z, 'Jouer au hockey', 'Jouer'],
    settings: [['match', 'Match', MATCHES, 1], ['gardien', 'Gardiens', KEEPERS, 2], ['duree', 'Durée', TIMES, 1], ['palet', 'Palet', PUCKS], ['maillot', 'Maillot', COLOURS, 1]],
    defis: [match],
  }));
}
