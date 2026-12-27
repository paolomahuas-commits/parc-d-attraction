// Les pistes qui donnent envie de recommencer : chronomètres et meilleurs temps (164), fantôme du
// meilleur tour (165), courses contre des personnages (166), anneaux (167) et note de style (168).
import { THREE, mat, mesh, applyStyle } from '../core.js';
import { paint, put, group } from '../park/kit.js';
import { actor, poses } from '../fete/outils.js';
import { ACTIVITIES, SKATE } from '../layout.js';
import { sound } from '../audio.js';
import { node, gauge } from './outils.js';
import { t } from '../fete/langue.js';

const RACERS = [['Zoé', 0.86, '#e2475f'], ['Marcel', 0.74, '#3f7fd8'], ['Paco', 0.66, '#2fbf6a']];
export const clock = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')},${Math.floor((s % 1) * 10)}`;

export class Pistes {
  constructor(envie) {
    this.envie = envie;
    this.tracks = envie.game.courses.tracks;
    this.ghosts = {};
    // Les parties enregistrées avant le rangement à part.
    for (const [id, path] of Object.entries(envie.data.ghosts ?? {})) envie.write(`envie-fantome-${id}`, path);
    if (envie.data.ghosts) { delete envie.data.ghosts; envie.save(); }
    this.laps = new Map(); // un état par promeneur
    this.air = new Map();
    this.rings = [];
    this.race = null;
    this.styleWait = 0;
    this.panel = node('div');
    this.panel.id = 'envie-chrono';
    this.panel.hidden = true;
    document.body.append(this.panel);
    this.buildRings();
    this.buildGhost();
  }

  get data() { return this.envie.data; }

  // ---------- 167. Les anneaux ----------
  buildRings() {
    const { walk } = this.envie.game;
    this.root = group(walk.group);
    const gold = mat('#ffc531', { glow: [0.9, 2.2] }), sky = mat('#6fe0ff', { glow: [0.9, 2.2] });
    const loop = new THREE.TorusGeometry(1.15, 0.11, 8, 36);
    const add = (x, y, z, yaw, high = false) => {
      const m = put(this.root, loop, high ? sky : gold, [x, y, z], [0, yaw, 0]);
      m.castShadow = false;
      this.rings.push({ m, x, y, z, wait: 0 });
    };
    for (const track of this.tracks) {
      const n = track.samples.length;
      for (let k = 0; k < 8; k++) {
        const q = track.samples[Math.floor((0.07 + k * 0.119) * n) % n];
        // Une sur trois demande de sauter.
        const high = k % 3 === 2;
        add(q.x, track.height(q.s) + (high ? 2.9 : 1.2), q.z, Math.atan2(q.tx, q.tz), high);
      }
    }
    const t = ACTIVITIES.trampoline;
    add(t.x, 5.2, t.z, 0, true);
    add(t.x, 7.8, t.z, Math.PI / 2, true);
    add(SKATE.x, 3.1, SKATE.z, Math.PI / 2, true);
    applyStyle(this.root);
  }

  // ---------- 165. Le fantôme ----------
  ghostOf(id) {
    if (!(id in this.ghosts)) this.ghosts[id] = this.envie.read(`envie-fantome-${id}`);
    return this.ghosts[id];
  }
  buildGhost() {
    const glass = new THREE.MeshBasicMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.42, depthWrite: false });
    const g = new THREE.Group();
    const part = (geo, x, y, z) => {
      const m = new THREE.Mesh(geo, glass);
      m.position.set(x, y, z);
      g.add(m);
    };
    part(new THREE.CapsuleGeometry(0.26, 0.55, 6, 14), 0, 1.05, 0);
    part(new THREE.SphereGeometry(0.24, 16, 12), 0, 1.76, 0);
    for (const s of [-1, 1]) {
      part(new THREE.CapsuleGeometry(0.09, 0.5, 4, 8), s * 0.14, 0.38, 0);
      part(new THREE.CapsuleGeometry(0.075, 0.45, 4, 8), s * 0.37, 1.1, 0);
    }
    g.visible = false;
    this.ghost = g;
    this.envie.game.scene.add(g);
  }

  // ---------- Suivre un promeneur sur une piste ----------
  locate(state, pos) {
    const near = (track, from, to) => {
      const n = track.samples.length;
      let best = -1, d = 100;
      for (let k = from; k <= to; k++) {
        const i = ((k % n) + n) % n, q = track.samples[i];
        const gap = (q.x - pos.x) ** 2 + (q.z - pos.z) ** 2;
        if (gap < d) (d = gap), (best = i);
      }
      return best;
    };
    if (state.track) {
      const i = near(state.track, state.i - 30, state.i + 30);
      if (i >= 0) return (state.i = i), true;
      state.track = null;
    }
    for (const track of this.tracks) {
      const i = near(track, 0, track.samples.length - 1);
      if (i < 0) continue;
      Object.assign(state, { track, i, u: i / track.samples.length, running: false, stage: 0, t: 0, path: [], tick: 0 });
      return true;
    }
    return false;
  }

  step(p, dt) {
    const w = p.walk;
    let state = this.laps.get(w);
    if (!state) this.laps.set(w, (state = { track: null }));
    if (!w.course || !this.locate(state, w.pos)) return null;
    const u = state.i / state.track.samples.length;
    const before = state.u ?? u;
    state.u = u;
    if (state.running) {
      state.t += dt;
      if ((state.tick -= dt) <= 0 && state.path.length < 900) {
        state.tick = 0.12;
        const r = (v) => Math.round(v * 100) / 100;
        state.path.push(r(w.pos.x), r(w.pos.y), r(w.pos.z), r(w.facing));
      }
    }
    if (state.running && state.stage < 3 && u >= (state.stage + 1) * 0.25 && before < (state.stage + 1) * 0.25) state.stage++;
    // La ligne de départ, franchie dans le sens des chevrons.
    if (before > 0.9 && u < 0.1) {
      if (state.running && state.stage === 3) this.finished(p, state);
      Object.assign(state, { running: true, stage: 0, t: 0, path: [], tick: 0 });
    }
    return state;
  }

  finished(p, state) {
    const id = state.track.def.id, name = state.track.def.name, time = Math.round(state.t * 10) / 10;
    const best = (this.data.laps ??= {})[id];
    this.envie.add('tours');
    if (!best || time < best) {
      this.data.laps[id] = time;
      this.envie.write(`envie-fantome-${id}`, (this.ghosts[id] = state.path));
      this.envie.touch();
      this.envie.record(`Nouveau record sur ${name} : ${clock(time)} !`);
    } else this.envie.announce(`${name} : ${clock(time)}. Votre record reste ${clock(best)}.`);
    if (this.race && !this.race.over && this.race.walks.includes(p.walk)) this.arrive(p.walk);
  }

  // ---------- 166. Les courses ----------
  // « racers » : les joueurs au départ ; le joueur 1 seul, sauf pour un défi à deux.
  start(index, racers = [this.envie.game.players[0]]) {
    const { travelTo, setMode, app, toast } = this.envie.game;
    const track = this.tracks[index];
    this.envie.close();
    if (app.mode !== 'walk') setMode('walk');
    if (racers.some((p) => p.guest.riding || p.walk.mate)) return toast('Descendez d’abord du manège.');
    this.stop();
    if (!racers[0].walk.course) travelTo(true);
    const n = track.samples.length, q = track.samples[n - 4];
    const facing = Math.atan2(q.tx, q.tz), y = track.height(q.s);
    // À deux, on part côte à côte.
    const at = racers.map((p, k) => {
      const w = p.walk, side = racers.length > 1 ? (k ? 1.1 : -1.1) : 0;
      w.pos.set(q.x - q.tz * side, y, q.z + q.tx * side);
      w.vel.set(0, 0, 0);
      w.speed = w.vy = 0;
      w.facing = facing;
      w.camYaw = facing + Math.PI;
      this.laps.set(w, { track, i: n - 4, u: (n - 4) / n, running: false, stage: 0, t: 0, path: [], tick: 0 });
      return { walk: w, x: w.pos.x, y, z: w.pos.z };
    });
    this.envie.game.snap();
    const skill = this.data.raceSkill ?? 1;
    this.race = {
      walks: at.map((a) => a.walk), at, places: new Map(), track, wait: 3.6, t: 0, count: 4,
      rivals: RACERS.map(([name, pace, color], i) => {
        const body = actor(this.envie.game.scene, q.x, q.z, facing, 1.05);
        const board = mesh(new THREE.BoxGeometry(0.5, 0.08, 1), paint(color), { parent: body.group, pos: [0, 0.06, 0] });
        board.castShadow = false;
        return { name, pace: pace * skill * (0.94 + Math.random() * 0.12), body, d: -1.5 - i * 0.6, lane: (i - 1) * 1.5, done: null };
      }),
    };
    toast('Course : un tour complet. Attendez le signal.');
  }

  stop() {
    if (!this.race) return;
    for (const r of this.race.rivals) r.body.group.removeFromParent();
    this.race = null;
  }

  arrive(walk) {
    const race = this.race;
    if (race.places.has(walk)) return;
    const rank = 1 + race.places.size + race.rivals.filter((r) => r.done !== null && r.done < race.t).length;
    const skill = this.data.raceSkill ?? 1;
    // 188. La vitesse des rivaux suit votre niveau.
    this.data.raceSkill = Math.max(0.7, Math.min(1.3, skill + (rank === 1 ? 0.07 : -0.06)));
    this.envie.touch();
    if (rank === 1) {
      sound.cheer();
      this.envie.add('courses');
      this.envie.record(`Victoire sur ${race.track.def.name} !`);
    } else this.envie.announce(`Arrivée : ${rank}e sur ${race.rivals.length + race.walks.length}. Ils seront un peu moins rapides la prochaine fois.`, true);
    race.places.set(walk, { rank, t: race.t });
    if (race.places.size < race.walks.length) return;
    race.over = true;
    this.envie.game.wait(2500, () => { if (this.race === race) this.stop(); });
  }

  stepRace(dt, time) {
    const race = this.race;
    if (!race) return null;
    const w = race.walks[0], { track } = race;
    if (!race.walks.some((o) => o.course)) return void this.stop();
    if (race.wait > 0) {
      race.wait -= dt;
      const count = Math.ceil(race.wait - 0.6);
      if (count !== race.count) {
        race.count = count;
        const go = count <= 0;
        sound.tone(go ? 1046 : 523, go ? 0.5 : 0.18, { type: 'triangle', gain: 0.2 });
        this.envie.game.toast(go ? 'Partez !' : String(count));
      }
      // Personne ne part avant le signal.
      if (race.wait > 0.6) {
        for (const a of race.at) {
          a.walk.pos.set(a.x, a.y, a.z);
          a.walk.vel.set(0, 0, 0);
          a.walk.speed = 0;
        }
      }
    } else if (!race.over) race.t += dt;
    const top = w.hero.travel.id === 'walk' ? w.hero.travel.sprint : w.hero.travel.top * 1.15;
    const n = track.samples.length;
    for (const r of race.rivals) {
      if (race.wait <= 0.6 && r.done === null) {
        r.d += top * r.pace * (1 + Math.sin(time * 0.7 + r.lane * 3) * 0.08) * dt;
        if (r.d >= track.length) (r.done = race.t);
      }
      const d = r.done === null ? r.d : track.length + Math.min(6, (race.t - r.done) * 4);
      const i = ((Math.floor(d / track.step) % n) + n) % n, q = track.samples[i];
      r.body.group.position.set(q.x - q.tz * r.lane, track.height(d), q.z + q.tx * r.lane);
      r.body.group.rotation.y = Math.atan2(q.tx, q.tz);
      (race.wait > 0.6 || r.done !== null ? poses.cheer : poses.march)(r.body, time);
    }
    const state = this.laps.get(w);
    const mine = state?.track === track ? (state.running ? (state.stage === 3 && state.u < 0.5 ? 1 : state.u) : 0) * track.length : 0;
    return race.places.get(w)?.rank ?? 1 + race.rivals.filter((r) => r.d > mine).length;
  }

  // ---------- Chaque image ----------
  update(dt, time) {
    const { app, players } = this.envie.game;
    this.styleWait -= dt;
    if (app.mode !== 'walk') {
      this.panel.hidden = true;
      this.ghost.visible = false;
      if (app.mode !== 'walk' && app.mode !== 'menu') this.stop();
      return;
    }
    const rank = this.stepRace(dt, time);
    let shown = null;
    for (const p of players) {
      const state = this.step(p, dt);
      if (p.n === 1) shown = state;
      this.style(p, dt);
    }
    this.collect(dt);
    // Le meilleur tour défile en transparence, à votre allure de record.
    const path = shown?.running && !this.data.ghostOff ? this.ghostOf(shown.track.def.id) : null;
    const at = shown ? shown.t / 0.12 : 0, i = Math.floor(at) * 4;
    this.ghost.visible = Boolean(path && i + 7 < path.length);
    if (this.ghost.visible) {
      const k = at % 1, mix = (j) => path[i + j] + (path[i + 4 + j] - path[i + j]) * k;
      this.ghost.position.set(mix(0), mix(1), mix(2));
      this.ghost.rotation.y = path[i + 3];
    }
    const show = Boolean(shown?.track) || Boolean(this.race);
    this.panel.hidden = !show;
    if (!show) return;
    const track = this.race?.track ?? shown.track;
    const best = this.data.laps?.[track.def.id];
    const parts = [track.def.name, shown?.running ? clock(shown.t) : 'Franchissez la ligne'];
    if (best) parts.push(`record ${clock(best)}`);
    if (rank) parts.push(rank === 1 ? '1er sur 4' : `${rank}e sur 4`);
    this.panel.textContent = parts.map(t).join(' · ');
  }

  collect(dt) {
    const { players, confetti } = this.envie.game;
    for (const r of this.rings) {
      if (r.wait > 0) {
        if ((r.wait -= dt) <= 0) r.m.visible = true;
        continue;
      }
      for (const p of players) {
        const q = p.walk.pos;
        if (Math.hypot(q.x - r.x, q.z - r.z) > 1.3 || Math.abs(q.y + 1 - r.y) > 1.15) continue;
        r.wait = 25;
        r.m.visible = false;
        confetti.burst(new THREE.Vector3(r.x, r.y, r.z), 26, 5, 0.6, '#ffd23f');
        sound.note(14 + (this.chain = ((this.chain ?? 0) + 1) % 6), 0.14);
        this.envie.add('anneaux');
        break;
      }
    }
  }

  // ---------- 168. La note de style ----------
  style(p, dt) {
    const w = p.walk;
    let air = this.air.get(w);
    if (!air) this.air.set(w, (air = { t: 0, figure: false, height: 0 }));
    if (!w.onGround && !w.hero.travel.fly && !w.tether && !w.stance && !p.guest.riding) {
      air.t += dt;
      air.height = Math.max(air.height, w.pos.y);
      air.figure ||= Boolean(w.hero.act?.air || w.hero.act?.hop);
      return;
    }
    const { t, figure, height } = air;
    Object.assign(air, { t: 0, figure: false, height: 0 });
    if (t < 0.55 || w.pos.y > 1.5 && !w.course) return;
    this.envie.add('sauts');
    if (this.styleWait > 0) return;
    this.styleWait = 2.5;
    const note = w.hero.fall ? 2 : Math.min(10, Math.round(4 + Math.min(3, t * 2.6) + Math.min(1, height / 4) + (figure ? 3 : 0)));
    this.envie.announce(`Note de style : ${note} sur 10${figure && note > 7 ? ', superbe figure !' : ''}`);
    if (note > (this.data.bestStyle ?? 0)) {
      this.data.bestStyle = note;
      this.envie.touch();
    }
    if (note >= 9) this.envie.give(3);
  }

  // ---------- L'écran ----------
  home() {
    const box = node('div', 'envie-liste');
    for (const t of this.tracks) {
      const best = this.data.laps?.[t.def.id];
      box.append(node('p', 'note', `${t.def.name} : ${best ? `meilleur tour ${clock(best)}` : 'pas encore de tour'}`));
    }
    box.append(node('p', 'note', `Meilleure note de style : ${this.data.bestStyle ?? 0} sur 10. Courses gagnées : ${this.envie.count('courses')}.`));
    this.envie.show('Courses et chronos', 'Le fantôme de votre meilleur tour court avec vous.', [
      ...this.tracks.map((t, i) => ({ label: `Courir : ${t.def.name}`, sub: 'Contre Zoé, Marcel et Paco', run: () => this.start(i) })),
      { label: this.data.ghostOff ? 'Montrer le fantôme' : 'Cacher le fantôme', sub: 'Votre meilleur tour', run: () => { this.data.ghostOff = !this.data.ghostOff; this.envie.touch(); this.home(); } },
      this.envie.back(() => this.envie.quetes.home()),
    ], box);
  }

  pad() { return false; }
}
