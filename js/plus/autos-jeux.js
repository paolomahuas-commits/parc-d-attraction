// Trois jeux des autos tamponneuses, lancés depuis « Défi » : le ballon en équipes, le concours de
// chocs et le loup. « core » vient de autos.js : rassembler les autos, savoir qui joue, finir.
import { THREE, applyStyle } from '../core.js';
import { ATTRACTIONS } from '../layout.js';
import { sound } from '../audio.js';
import { paint, glow, ball, cyl, cone, ring, put, group, beam } from '../park/kit.js';

const COLORS = ['#e2475f', '#3f7fd8', '#ffb52e', '#2fbf6a', '#8b4fc4', '#ff7ab8'];
const clamp = THREE.MathUtils.clamp;
const BALL = 1.05;

export function carGames(ctx, ride, core) {
  const { x, z, w, d } = ATTRACTIONS.autos, { gather, mineOf, beat, stop } = core;
  const HW = w / 2 - 1.2, HD = d / 2 - 1.2, stage = ride.stage;
  const tone = [glow('#3f9bff', 0.9, 2.2), glow('#ff4a4a', 0.9, 2.2)];

  // ---------- Le terrain : deux buts larges, un ballon que l'on voit de partout ----------
  const field = group(stage);
  const puck = group(field, x, BALL, z), skin = group(puck);
  put(skin, ball(BALL, 24, 18), paint('#ffffff', { rough: 0.35 }), [0, 0, 0]);
  for (let i = 0; i < 6; i++) put(skin, ring(BALL + 0.01, 0.06, 32), paint(COLORS[i], { rough: 0.3 }), [0, 0, 0], [i * 0.52, i, 0]);
  const beacon = group(field);
  put(beacon, cone(0.5, 1, 4), glow('#ffe14a', 1.4, 3), [0, 4.3, 0], [Math.PI, 0, 0]);
  put(beacon, ring(1.5, 0.1, 40), glow('#ffe14a', 1.1, 2.4), [0, 0.14, 0]);
  for (const [i, s] of [-1, 1].entries()) {
    const g = group(field, x + s * (HW + 0.35), 0, z);
    for (const dz of [-3.6, 3.6]) put(g, cyl(0.2, 0.2, 2.8, 10), tone[i], [0, 1.4, dz]);
    beam(g, [0, 2.8, -3.6], [0, 2.8, 3.6], 0.16, tone[i], 8);
    for (let k = -3; k <= 3; k++) beam(g, [0, 0.8, k], [0, 2.8, k], 0.025, paint('#ffffff'), 4);
  }
  applyStyle(field);
  field.visible = false;
  const flags = new Map();
  const flag = (c, team) => {
    const f = put(group(c.g), ring(0.98, 0.1, 28), tone[team], [0, 0.5, 0], null, [1, 1, 1.2]);
    const top = put(f.parent, ball(0.26), tone[team], [0, 2.2, -0.9]);
    applyStyle(f.parent);
    flags.set(c, f.parent);
    return top;
  };
  // Une flèche au-dessus de son auto montre où est le ballon.
  const pointer = () => {
    const g = group(stage);
    put(g, cone(0.3, 0.9, 4), glow('#ffe14a', 1.4, 3), [0, 0, 0.9], [Math.PI / 2, 0, 0]);
    applyStyle(g);
    return g;
  };

  const football = {
    id: 'ballon', name: 'Le ballon en équipes', kind: 'monde', verb: 'Frapper',
    rule: 'Quatre contre quatre. Poussez le gros ballon dans le but de l’autre couleur ; une flèche jaune vous montre où il est. Première équipe à trois buts.',
    result: (run) => `Buts de votre équipe : ${run.score}`,
    start(run) {
      const state = gather(run, 8), me = mineOf(run);
      if (!state.lead) {
        const keep = ride.levels?.(0), vel = new THREE.Vector2(), score = [0, 0];
        let pause = 1.5, left = 150, still = 0;
        state.lead = true;
        state.pointers = new Map();
        // Les joueurs d'abord : bleu pour le premier, rouge pour le second ; les autres complètent.
        state.team = new Map(state.list.map((c, i) => [c, i % 2]));
        const kick = () => {
          puck.position.set(x, BALL, z);
          vel.set(0, 0);
          still = 0;
          for (const t of [0, 1]) {
            state.list.filter((c) => state.team.get(c) === t).forEach((c, i) => {
              const s = t ? 1 : -1;
              c.g.position.set(x + s * [5, 7.5, 7.5, HW - 1.4][i], 0.12, z + [0, -5, 5, 0][i]);
              c.v.set(0, 0);
              c.h = 0;
              c.yaw = (-s * Math.PI) / 2;
              c.role = ['attaque', 'aile', 'aile', 'but'][i];
              c.wing = i === 1 ? -1 : 1;
            });
          }
        };
        for (const c of state.list) flag(c, state.team.get(c));
        kick();
        field.visible = true;
        state.close = () => {
          field.visible = false;
          for (const f of flags.values()) f.removeFromParent();
          flags.clear();
          for (const g of state.pointers.values()) g.removeFromParent();
          if (keep != null) ride.levels(keep);
        };
        state.kick = (car) => {
          const dx = puck.position.x - car.g.position.x, dz = puck.position.z - car.g.position.z, far = Math.hypot(dx, dz);
          if (far > 3.4) return false;
          vel.set((dx / far) * 12, (dz / far) * 12);
          return true;
        };
        state.tick = (dt) => {
          left -= dt;
          for (const [car, r] of state.players) {
            const t = state.team.get(car);
            r.score = score[t];
            r.status(`${t ? 'Rouges' : 'Bleus'} (vous) ${score[t]} – ${score[1 - t]} ${t ? 'Bleus' : 'Rouges'}`, `${Math.max(0, Math.ceil(left))} s`);
          }
          const bx = puck.position.x - x, bz = puck.position.z - z;
          // Chacun son rôle : le plus proche va au ballon, les ailiers tiennent leur côté, le gardien garde.
          for (const t of [0, 1]) {
            const s = t ? -1 : 1, mates = state.list.filter((c) => state.team.get(c) === t && !state.players.has(c));
            const first = mates.filter((c) => c.role !== 'but').sort((a, b) => Math.hypot(a.g.position.x - x - bx, a.g.position.z - z - bz) - Math.hypot(b.g.position.x - x - bx, b.g.position.z - z - bz))[0];
            for (const c of mates) {
              const cx = c.g.position.x - x, cz = c.g.position.z - z;
              c.wait = 1;
              if (c.role === 'but') c.goal.set(-s * (HW - 1.6), clamp(bz, -3, 3));
              else if (c === first) {
                // On passe derrière le ballon, puis on le pousse vers le but adverse.
                const gx = s * (HW + 1) - bx, gz = -bz, len = Math.hypot(gx, gz) || 1, back = (cx - bx) * gx + (cz - bz) * gz > -0.8 * len;
                if (back) c.goal.set(clamp(bx - (gx / len) * 2.6 - (gz / len) * (cz > bz ? -1.4 : 1.4), -HW, HW), clamp(bz - (gz / len) * 2.6 + (gx / len) * (cz > bz ? 1.4 : -1.4), -HD, HD));
                else c.goal.set(bx, bz);
              } else c.goal.set(clamp(bx - s * 5, -HW, HW), clamp(bz * 0.4 + c.wing * 4.5, -HD, HD));
            }
          }
          for (const [car, g] of state.pointers) {
            g.visible = pause <= 0;
            g.position.set(car.g.position.x, car.g.position.y + 2.9, car.g.position.z);
            g.rotation.y = Math.atan2(puck.position.x - car.g.position.x, puck.position.z - car.g.position.z);
          }
          beacon.position.set(puck.position.x, 0, puck.position.z);
          beacon.children[0].position.y = 3.6 + Math.sin(left * 5) * 0.25;
          if (left <= 0 || Math.max(...score) >= 3) {
            for (const [car, r] of [...state.players]) {
              const t = state.team.get(car), won = score[t] > score[1 - t];
              r.end(won, won ? `Victoire, ${score[t]} à ${score[1 - t]} !` : score[t] === score[1 - t] ? `Égalité, ${score[t]} partout.` : `Battus, ${score[t]} à ${score[1 - t]}.`);
            }
            return;
          }
          if (pause > 0) {
            if ((pause -= dt) <= 0 && Math.abs(bx) > HW - 1) kick();
            return;
          }
          puck.position.x += vel.x * dt;
          puck.position.z += vel.y * dt;
          vel.multiplyScalar(Math.exp(-0.6 * dt));
          skin.rotation.x += (vel.y * dt) / BALL;
          skin.rotation.z -= (vel.x * dt) / BALL;
          for (const c of state.list) {
            const dx = puck.position.x - c.g.position.x, dz = puck.position.z - c.g.position.z, dist = Math.hypot(dx, dz) || 0.01, reach = BALL + c.size * 0.95;
            if (dist >= reach) continue;
            const nx = dx / dist, nz = dz / dist, push = Math.max(3, (c.v.x * nx + c.v.y * nz) * 1.6);
            puck.position.x = c.g.position.x + nx * reach;
            puck.position.z = c.g.position.z + nz * reach;
            vel.set(nx * push + c.v.x * 0.35, nz * push + c.v.y * 0.35);
          }
          const offX = puck.position.x - x, offZ = puck.position.z - z;
          if (Math.abs(offX) > HW - 0.4) {
            if (Math.abs(offZ) < 3.4) {
              const team = offX > 0 ? 0 : 1;
              score[team]++;
              pause = 2;
              puck.position.x = x + Math.sign(offX) * (HW - 0.2);
              sound.star();
              ctx.effects.confetti.burst(ride.toWorld(puck.position.x, 2.4, puck.position.z).clone(), 130, 6, 0.8, team ? '#ff5a5a' : '#5fa8ff', 3);
              return;
            }
            puck.position.x = x + Math.sign(offX) * (HW - 0.4);
            vel.x = -Math.sign(offX) * Math.max(3, Math.abs(vel.x) * 0.8);
          }
          if (Math.abs(offZ) > HD - 0.4) {
            puck.position.z = z + Math.sign(offZ) * (HD - 0.4);
            vel.y = -Math.sign(offZ) * Math.max(3, Math.abs(vel.y) * 0.8);
          }
          // Coincé dans un coin ou dans une mêlée : il repart au centre.
          still = Math.hypot(vel.x, vel.y) < 1.2 || (Math.abs(offX) > HW - 2 && Math.abs(offZ) > HD - 2) ? still + dt : 0;
          if (still > 2.5) (still = 0), vel.set(-offX * 1.1, -offZ * 1.1), sound.boing();
        };
      }
      state.pointers.set(me, pointer());
      core.set(state);
      ctx.events.say(ride, state.team.get(me) ? 'Vous êtes dans l’équipe rouge : visez le but bleu, à gauche.' : 'Vous êtes dans l’équipe bleue : visez le but rouge, à droite.');
    },
    action(run) {
      if (core.get()?.kick?.(mineOf(run))) sound.boing();
      else sound.horn('poire');
    },
    update: beat, stop,
  };

  // Chacun vise une auto : cela suffit à faire une belle mêlée (voir autos.js).
  const shocks = {
    id: 'chocs', name: 'Le concours de chocs', kind: 'monde', verb: 'Klaxonner',
    rule: 'Une minute pour tamponner plus que tous les autres. C’est la plus rapide des deux autos qui marque le point.',
    result: (run) => `Chocs donnés : ${run.score}`,
    start(run) {
      const state = gather(run, 10);
      if (state.tick) return;
      const points = new Map(state.list.map((c) => [c, 0])), cool = new Map();
      let left = 60;
      state.hit = (a, b, force) => {
        if (force < 1.2 || cool.get(a) > left) return;
        cool.set(a, left - 0.7);
        points.set(a, (points.get(a) ?? 0) + 1);
        const mine = state.players.get(a);
        if (mine) mine.score = points.get(a);
      };
      state.tick = (dt) => {
        left -= dt;
        for (const [k, t] of cool) if (left <= t) cool.delete(k);
        const order = [...points].sort((a, b) => b[1] - a[1]);
        for (const [car, r] of [...state.players]) {
          const rank = 1 + order.filter(([c, n]) => c !== car && n > points.get(car)).length;
          r.status(`Chocs : ${points.get(car)} · ${rank === 1 ? '1er' : `${rank}e`} sur ${state.list.length}`, `${Math.max(0, Math.ceil(left))} s`);
          if (left <= 0) r.end(rank === 1, rank === 1 ? `Vous gagnez le concours avec ${points.get(car)} chocs !` : `${rank}e, avec ${points.get(car)} chocs.`);
        }
      };
      core.set(state);
    },
    action: () => sound.horn('poire'),
    update: beat, stop,
  };

  const wolf = {
    id: 'loup', name: 'Le loup', kind: 'monde', verb: 'Klaxonner',
    rule: 'L’auto à la boule rouge est le loup : elle passe le rôle à qui elle touche. Soyez le loup le moins longtemps possible, pendant une minute.',
    result: (run) => `Temps passé en loup : ${Math.round(run.held ?? 0)} s`,
    start(run) {
      const state = gather(run, 7);
      run.held = 0;
      if (state.tick) return;
      const mark = group(stage);
      put(mark, ball(0.45), glow('#ff2a2a', 1.4, 3), [0, 0, 0]);
      for (const s of [-0.28, 0.28]) put(mark, cone(0.17, 0.45, 8), glow('#ff2a2a', 1.4, 3), [s, 0.45, 0]);
      applyStyle(mark);
      state.mark = mark;
      let it = state.list.find((c) => !state.players.has(c)) ?? state.list[0], left = 60, calm = 0;
      state.holder = () => it;
      state.hit = (a, b) => {
        if (calm > 0 || (a !== it && b !== it)) return;
        it = a === it ? b : a;
        calm = 1.4;
        state.players.get(it)?.flash();
        sound.tone(320, 0.25, { type: 'square', gain: 0.08, to: 180 });
      };
      state.tick = (dt) => {
        left -= dt;
        calm -= dt;
        mark.position.set(it.g.position.x, it.g.position.y + 3 + Math.sin(left * 5) * 0.15, it.g.position.z);
        for (const [car, r] of [...state.players]) {
          if (it === car) r.held += dt;
          r.score = Math.round(Math.max(0, 60 - r.held));
          r.status(it === car ? 'Vous êtes le loup : touchez quelqu’un !' : `Évitez le loup · ${Math.round(r.held)} s en loup`, `${Math.max(0, Math.ceil(left))} s`);
          if (left <= 0) r.end(r.held < 12, r.held < 12 ? `${Math.round(r.held)} secondes seulement en loup !` : `${Math.round(r.held)} secondes en loup : trop long.`);
        }
      };
      core.set(state);
    },
    action: () => sound.horn('poire'),
    update: beat, stop,
  };
  return [football, shocks, wolf];
}
