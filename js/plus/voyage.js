// Les grands voyages gagnent du jeu : objets à attraper (79), embranchements (80), course de deux
// trains (81), effets propres à chaque monde (83), turbos (84) et apesanteur (85).
import { THREE, mat, mesh, applyStyle, settings } from '../core.js';
import { sample, frame, FLAG } from '../track.js';
import { Train, CARS } from '../rides/train.js';
import { sound } from '../audio.js';

const UP = new THREE.Vector3(0, 1, 0);
const tmp = frame(), tmp2 = frame(), side = new THREE.Vector3();

// Ce qui frappe l'écran, monde par monde : forme, couleurs, et moment où cela se produit.
const SPLASH = {
  ocean: { kind: 'drop', colors: ['190,235,255'], when: (w, y) => y < 2 },
  neige: { kind: 'flake', colors: ['255,255,255', '200,230,255'] },
  canyon: { kind: 'sand', colors: ['232,190,130', '200,140,90'] },
  dinos: { kind: 'leaf', colors: ['110,190,80', '180,200,90'] },
  foret: { kind: 'glow', colors: ['232,255,112', '255,176,240'] },
  espace: { kind: 'warp', colors: ['180,220,255', '210,170,255'] },
  nuages: { kind: 'mist', colors: ['255,255,255'] },
  ville: { kind: 'drop', colors: ['255,120,200', '90,230,255'] },
  muraille: { kind: 'leaf', colors: ['232,120,60', '240,180,60'] },
  petra: { kind: 'sand', colors: ['232,160,120', '200,120,90'] },
  christ: { kind: 'mist', colors: ['255,255,255'] },
  machu: { kind: 'mist', colors: ['255,255,255'] },
  chichen: { kind: 'leaf', colors: ['110,190,80', '180,200,90'] },
  taj: { kind: 'glow', colors: ['255,190,210', '255,230,200'] },
  volcan: { kind: 'ember', colors: ['255,150,50', '255,90,30'] },
  bonbons: { kind: 'sprinkle', colors: ['255,79,139', '138,232,255', '255,210,63', '143,224,122'] },
  corps: { kind: 'bubble', colors: ['255,150,170', '255,255,255'] },
};

export class VoyagePlus {
  constructor({ say, recall, store }) {
    Object.assign(this, { say, recall, store });
    this.racing = false;
    this.score = [0, 0];
    this.air = 0;
    this.heavy = 0;
    this.g = 1;
    this.trips = 0;
    this.drops = [];
    this.world = null;
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'voyage-fx';
    this.canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.canvas);
    this.pen = this.canvas.getContext('2d');
  }

  // ---------- Préparation d'un monde ----------
  attach(world) {
    this.world = world;
    world.plus ??= this.build(world);
    this.reset(world);
  }

  reset(world) {
    const data = world.plus;
    if (!data) return;
    this.trips++;
    this.score = [0, 0];
    this.lead = 0;
    this.gain = [0, 0];
    this.done = false;
    this.drops.length = 0;
    for (const it of data.items) (it.taken = false), (it.mesh.visible = true);
    for (const g of data.gates) g.used = [false, false, false];
    data.branches.forEach((b, i) => {
      // Sans choix de votre part, deux trajets de suite ne passent pas au même endroit.
      b.way = 0;
      b.auto = (this.trips + i) % 2;
      b.decided = false;
    });
    this.setRace(this.racing);
  }

  build(world) {
    const t = world.track;
    const data = { branches: [], items: [], gates: [], rival: null, rails: null };

    // Deux aiguillages, là où la voie est dégagée.
    const L = 104;
    const offset = (from, s, p, u, tg) => {
      const k = Math.sin((Math.PI * (s - from)) / L) ** 2;
      side.crossVectors(tg, u).normalize(); // vers la droite
      return p.addScaledVector(side, 6.5 * k).addScaledVector(u, 3 * k);
    };
    for (let from = t.length * 0.12; from < t.length - L - 80 && data.branches.length < 2; from += 9) {
      if (data.branches.length && from < data.branches[0].to + 160) continue;
      let ok = true;
      for (let s = from - 4; ok && s <= from + L + 4; s += 4) {
        sample(t, s, tmp);
        const flag = t.F[tmp.i];
        if (flag === FLAG.STATION || flag === FLAG.LIFT || tmp.u.y < 0.78 || world.inside(s)) ok = false;
        else if (s > from && s < from + L) {
          const p = offset(from, s, tmp.p, tmp.u, tmp.t);
          if (world.ground && p.y < world.ground(p.x, p.z) + 2) ok = false;
          if (world.blocked?.(p, s)) ok = false;
          for (let i = 0; ok && i < t.N; i += 4) {
            if (Math.abs(i * t.ds - s) > 45 && t.P[i].distanceToSquared(p) < 30) ok = false;
          }
        }
      }
      if (ok) data.branches.push({ from, to: from + L, way: 0, auto: 0, decided: false });
    }
    const base = world.at.bind(world);
    world.at = (s, out) => {
      const f = base(s, out);
      for (const b of data.branches) if (b.way && s > b.from && s < b.to) offset(b.from, s, f.p, f.u, f.t);
      return f;
    };
    const railPair = mat(world.def.theme.rail, { rough: 0.3, metal: 0.55, realColor: world.def.theme.realRail, glow: [0.25, 0.9] });
    const curveOf = (from, to, shift) => {
      const points = [];
      for (let s = from; s <= to; s += 3) {
        sample(t, s, tmp);
        points.push(shift(s, tmp));
      }
      return new THREE.CatmullRomCurve3(points);
    };
    for (const b of data.branches) {
      for (const ox of [-0.6, 0.6]) {
        const curve = curveOf(b.from, b.to, (s, f) => {
          const p = offset(b.from, s, f.p.clone(), f.u, f.t);
          return p.addScaledVector(side.crossVectors(f.u, f.t).normalize(), ox);
        });
        world.mesh(new THREE.TubeGeometry(curve, 90, 0.11, 6), railPair);
      }
      // Le panneau d'aiguillage.
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 192;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(30,22,64,0.92)';
      g.beginPath();
      g.roundRect(4, 4, 504, 184, 40);
      g.fill();
      g.fillStyle = '#fff';
      g.font = '700 46px Figtree, system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText('Aiguillage', 256, 66);
      g.fillStyle = '#ffd23f';
      g.font = '800 58px Figtree, system-ui, sans-serif';
      g.fillText('◀ tout droit   détour ▶', 256, 146, 470);
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map, toneMapped: false, fog: false }));
      sample(t, b.from + 4, tmp);
      sign.position.copy(tmp.p).addScaledVector(tmp.u, 4.6);
      sign.scale.set(5.6, 2.1, 1);
      world.scene.add(sign);
    }

    // Les étoiles à attraper de la main, à gauche, à droite ou au-dessus.
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.2 : 0.46;
      i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const geo = new THREE.ExtrudeGeometry(star, { depth: 0.14, bevelEnabled: false }).translate(0, 0, -0.07);
    const gold = mat('#ffd23f', { glow: [1.5, 2.8], realColor: '#ffd23f' });
    let n = 0;
    for (let s = 70; s < t.length - 40; s += 74, n++) {
      sample(t, s, tmp);
      if (t.F[tmp.i] === FLAG.STATION || data.branches.some((b) => s > b.from - 8 && s < b.to + 8)) continue;
      const where = n % 3;
      side.crossVectors(tmp.u, tmp.t).normalize();
      const p = tmp.p.clone().addScaledVector(side, where === 0 ? 1.8 : where === 1 ? -1.8 : 0).addScaledVector(tmp.u, where === 2 ? 3.4 : 2.1);
      const m = world.mesh(geo, gold, { cast: false });
      m.position.copy(p);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tmp.t);
      data.items.push({ s, mesh: m, taken: false, base: p.y });
    }

    // Les portiques de turbo.
    const arch = mat('#3ee8ff', { glow: [1.4, 2.8], realColor: '#3ee8ff' });
    for (let s = 120; s < t.length - 90; s += 150) {
      let at = s;
      for (; at < s + 90; at += 6) {
        sample(t, at, tmp);
        const flag = t.F[tmp.i];
        if (flag !== FLAG.STATION && flag !== FLAG.LIFT && tmp.u.y > 0.7 && !(world.blocked && (world.inside(at) || world.blocked(tmp.p, at))) && !data.branches.some((b) => at > b.from - 14 && at < b.to + 14)) break;
      }
      if (at >= s + 90) continue;
      const g = new THREE.Group();
      for (const [r, th] of [[2.5, 0.09], [2.85, 0.045]]) mesh(new THREE.TorusGeometry(r, th, 8, 6), arch, { parent: g, cast: false });
      for (const k of [-1, 0, 1]) mesh(new THREE.ConeGeometry(0.22, 0.5, 4).rotateX(Math.PI / 2), arch, { parent: g, pos: [k * 0.6, 2.55, 0], cast: false });
      sample(t, at, tmp);
      g.position.copy(tmp.p).addScaledVector(tmp.u, 1);
      g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tmp.t);
      world.scene.add(g);
      data.gates.push({ s: at, group: g, used: [false, false, false] });
    }
    applyStyle(world.scene);

    // La vue à bord du second joueur passe dans le train adverse pendant la course.
    const pose = world.cameraPose.bind(world);
    world.cameraPose = (view, out, time, dt, look, seat = 0) => {
      if (!this.racing || seat !== 1 || !data.rival) return pose(view, out, time, dt, look, seat);
      const s = world.s, at = world.at;
      world.s = this.rivalS;
      world.at = (a, o) => this.alongside(a, o);
      pose(view, out, time, dt, look, 0);
      world.s = s;
      world.at = at;
      return out;
    };
    return data;
  }

  // La voie du train adverse, parallèle à la nôtre.
  alongside(s, out = frame()) {
    sample(this.world.track, s, out);
    out.p.addScaledVector(side.crossVectors(out.u, out.t).normalize(), 2.6);
    return out;
  }

  // ---------- La course ----------
  setRace(on) {
    this.racing = on;
    const w = this.world, data = w?.plus;
    if (!data) return;
    if (on && !data.rival) {
      const theme = w.def.theme;
      const colors = ['#2a2a38', '#f4f4ff', '#2a2a38', '#f4f4ff', '#2a2a38'];
      data.rival = new Train({ ...theme, seed: theme.seed + 7, cars: colors, train: undefined, real: { paint: '#22222c', accent: '#e8e8f0' } });
      data.rails = new THREE.Group();
      const pair = mat('#cfd4e4', { rough: 0.25, metal: 0.8 });
      const t = w.track;
      for (const ox of [-0.6, 0.6]) {
        for (let from = 0; from < t.length; from += 160) {
          const points = [];
          for (let s = from; s <= Math.min(t.length, from + 160); s += 2) {
            sample(t, s, tmp);
            points.push(tmp.p.clone().addScaledVector(side.crossVectors(tmp.u, tmp.t).normalize(), 2.6 + ox));
          }
          if (points.length > 2) mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), points.length * 2, 0.07, 5), pair, { parent: data.rails });
        }
      }
      w.scene.add(data.rails, data.rival.group);
      applyStyle(data.rails);
      applyStyle(data.rival.group);
    }
    if (data.rival) data.rival.group.visible = data.rails.visible = on;
    this.lead = 0;
    this.gain = [0, 0];
  }

  get rivalS() {
    return Math.max(6, this.world.s - this.lead + Math.sin(this.world.elapsed * 0.5) * 1.6);
  }

  // ---------- Le bouton A : attraper ou lancer le turbo ----------
  // « hint » dit ce qui est à portée en ce moment.
  near() {
    const w = this.world, data = w?.plus;
    if (!data || w.wait > 0) return null;
    const item = data.items.find((it) => !it.taken && Math.abs(it.s - w.s - 1) < Math.max(4.5, w.v * 0.28));
    if (item) return { item, hint: 'A : attraper l’étoile' };
    const gate = data.gates.find((g) => Math.abs(g.s - w.s) < Math.max(7, w.v * 0.45));
    if (gate) return { gate, hint: 'A : turbo !' };
    return null;
  }

  press(player = 0) {
    const w = this.world, what = this.near();
    if (!what) return false;
    if (what.item) {
      what.item.taken = true;
      what.item.mesh.visible = false;
      this.score[player]++;
      sound.marimba(6 + (this.score[player] % 8), 0.2);
      w.confetti.burst(what.item.mesh.position, 30, 4, 0.5, '#ffd23f', 1);
      return true;
    }
    const { gate } = what;
    if (gate.used[player]) return false;
    gate.used[player] = true;
    // Au plus près du portique, le turbo est le meilleur.
    const sharp = 1 - Math.min(1, Math.abs(gate.s - w.s) / Math.max(7, w.v * 0.45));
    this.gain[player] += 5 + sharp * 9;
    w.v = Math.min(36, w.v + 3 + sharp * 5);
    this.boost = 1.4;
    sound.tone(240, 0.8, { type: 'sawtooth', gain: 0.07, to: 1100 });
    if (sharp > 0.75) this.say('Turbo parfait !');
    return true;
  }

  // ---------- Chaque image ----------
  update(dt, time, { steer = 0, players = 1, onboard = false, reduced = false } = {}) {
    const w = this.world, data = w?.plus;
    if (!data) return;
    this.boost = Math.max(0, (this.boost ?? 0) - dt);
    if (w.s < 20 && this.done) this.reset(w);

    // L'aiguillage : on décide un peu avant d'y arriver.
    for (const b of data.branches) {
      const before = b.from - w.s;
      if (before < 45 && before > 0 && !b.decided) {
        if (!b.asked) (b.asked = true), this.say('Aiguillage : manche à gauche pour rester, à droite pour le détour.');
        b.hand = steer > 0.4 ? 1 : steer < -0.4 ? 0 : b.hand;
      }
      if (before <= 0 && !b.decided) {
        b.decided = true;
        b.way = b.hand ?? b.auto;
        b.hand = undefined;
        sound.clack();
      }
      if (before > 60) (b.asked = false), (b.decided = false), (b.hand = undefined);
    }
    for (const it of data.items) {
      if (it.taken || Math.abs(it.s - w.s) > 140) continue;
      it.mesh.position.y = it.base + Math.sin(time * 3 + it.s) * 0.14;
      it.mesh.rotateY(dt * 2.6);
    }
    for (const g of data.gates) g.group.scale.setScalar(1 + Math.sin(time * 6 + g.s) * 0.04);

    // La course : le train adverse tente lui aussi ses turbos.
    if (this.racing && data.rival) {
      for (const g of data.gates) {
        if (players < 2 && !g.used[2] && w.s > g.s) {
          g.used[2] = true;
          if (Math.random() < 0.62) this.gain[1] += 5 + Math.random() * 8;
        }
      }
      const move = Math.min(dt * 5, Math.abs(this.gain[0] - this.gain[1] - this.lead));
      this.lead += Math.sign(this.gain[0] - this.gain[1] - this.lead) * move;
      data.rival.povFrame2 = false;
      const own = data.rival.povFrame;
      data.rival.place((s) => this.alongside(s, tmp2), this.rivalS, w.v, dt, time);
      data.rival.povFrame = own;
      if (w.arrived && !this.done) {
        const margin = Math.abs(this.lead).toFixed(1).replace('.', ',');
        this.say(Math.abs(this.lead) < 0.5 ? 'Arrivée ex æquo !' : this.lead > 0 ? `Votre train gagne la course de ${margin} m !` : `${players > 1 ? 'Le joueur 2' : 'Le train adverse'} gagne de ${margin} m. On remet ça ?`);
        sound.star();
      }
    }
    if (w.arrived && !this.done) {
      this.done = true;
      const got = this.score[0] + this.score[1];
      const best = Number(this.recall(`etoiles-${w.def.id}`) ?? 0);
      if (got > best) this.store(`etoiles-${w.def.id}`, String(got));
      if (!this.racing && got) this.say(`${got} étoiles sur ${data.items.length}${got > best ? ' : nouveau record !' : ''}`);
    }

    // L'apesanteur : ce que le corps ressent, le long de l'axe du siège.
    sample(w.track, w.s, tmp);
    sample(w.track, w.s + 2.5, tmp2);
    const bend = tmp2.t.sub(tmp.t).divideScalar(2.5);
    const g = w.wait > 0 ? 1 : THREE.MathUtils.clamp((w.v * w.v * bend.dot(tmp.u)) / 9.81 + tmp.u.y, -1.5, 5.5);
    this.g += (g - this.g) * Math.min(1, dt * 7);
    const air = w.v > 9 && this.g < 0.35 ? Math.min(1, (0.35 - this.g) * 1.6) : 0;
    const heavy = this.g > 2.2 ? Math.min(1, (this.g - 2.2) / 2) : 0;
    if (air > 0.2 && this.air <= 0.2) sound.tone(330, 0.9, { type: 'sine', gain: 0.06, to: 760 });
    this.air += (air - this.air) * Math.min(1, dt * 6);
    this.heavy += (heavy - this.heavy) * Math.min(1, dt * 6);
    // Tout le monde lève les bras quand le siège s'efface.
    if (this.air > 0.3) for (const car of w.train.cars) car.joy = Math.max(car.joy, this.air);

    this.overlay(dt, time, onboard && !reduced);
  }

  // La caméra décolle dans les creux et s'écrase dans les virages serrés.
  feel(camera, up) {
    camera.position.addScaledVector(up, this.air * 0.3 - this.heavy * 0.2);
    return this.air * 8 + (this.boost > 0 ? this.boost * 6 : 0) - this.heavy * 4;
  }

  // ---------- Gouttes, flocons, sable… ----------
  overlay(dt, time, show) {
    const c = this.canvas, g = this.pen, w = this.world;
    const W = window.innerWidth, H = window.innerHeight;
    if (c.width !== W || c.height !== H) (c.width = W), (c.height = H);
    g.clearRect(0, 0, W, H);
    if (!show) {
      this.drops.length = 0;
      return;
    }
    const style = SPLASH[w.def.id];
    sample(w.track, w.s, tmp);
    if (style && w.v > 6 && (!style.when || style.when(w, tmp.p.y))) {
      let due = dt * w.v * 0.55;
      while (this.drops.length < 70 && Math.random() < due) {
        due--;
        const a = Math.random() * Math.PI * 2;
        // Les flocons et les gouttes naissent au bord, pour laisser voir le voyage.
        const r = 0.34 + Math.random() * 0.34;
        this.drops.push({ x: W / 2 + Math.cos(a) * W * r, y: H / 2 + Math.sin(a) * H * r, a, age: 0, life: 0.7 + Math.random() * 1.4, size: 3 + Math.random() * 7, color: style.colors[Math.floor(Math.random() * style.colors.length)], spin: Math.random() * 6 });
      }
    }
    const pull = w.v / 24;
    this.drops = this.drops.filter((d) => (d.age += dt) < d.life);
    for (const d of this.drops) {
      const k = 1 - d.age / d.life;
      const kind = style?.kind;
      d.x += Math.cos(d.a) * pull * (kind === 'drop' ? 14 : 110) * dt;
      d.y += (Math.sin(d.a) * pull * (kind === 'drop' ? 14 : 110) + (kind === 'drop' ? 70 : kind === 'ember' ? -60 : kind === 'bubble' ? -45 : 30)) * dt;
      g.fillStyle = g.strokeStyle = `rgba(${d.color},${0.75 * k})`;
      g.beginPath();
      if (kind === 'drop') {
        g.ellipse(d.x, d.y, d.size * 0.7, d.size, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = `rgba(255,255,255,${0.8 * k})`;
        g.beginPath();
        g.arc(d.x - d.size * 0.2, d.y - d.size * 0.35, d.size * 0.2, 0, Math.PI * 2);
        g.fill();
      } else if (kind === 'sand' || kind === 'warp') {
        g.lineWidth = kind === 'warp' ? 2 : 3;
        const len = d.size * (kind === 'warp' ? 9 : 4) * pull;
        g.moveTo(d.x, d.y);
        g.lineTo(d.x + Math.cos(d.a) * len, d.y + Math.sin(d.a) * len);
        g.stroke();
      } else if (kind === 'leaf') {
        g.ellipse(d.x, d.y, d.size * 1.6, d.size * 0.7, d.spin + d.age * 5, 0, Math.PI * 2);
        g.fill();
      } else if (kind === 'sprinkle') {
        g.lineWidth = 4;
        g.lineCap = 'round';
        const a = d.spin + d.age * 3;
        g.moveTo(d.x - Math.cos(a) * d.size, d.y - Math.sin(a) * d.size);
        g.lineTo(d.x + Math.cos(a) * d.size, d.y + Math.sin(a) * d.size);
        g.stroke();
      } else if (kind === 'bubble') {
        g.lineWidth = 1.6;
        g.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        g.stroke();
      } else {
        if (kind === 'mist') g.fillStyle = `rgba(${d.color},${0.16 * k})`;
        g.arc(d.x, d.y, kind === 'mist' ? d.size * 9 : d.size * 0.55, 0, Math.PI * 2);
        g.fill();
      }
    }
    // Dans les virages serrés, les bords de l'image s'assombrissent.
    if (this.heavy > 0.05) {
      const shade = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
      shade.addColorStop(0, 'rgba(20,0,30,0)');
      shade.addColorStop(1, `rgba(20,0,30,${0.6 * this.heavy})`);
      g.fillStyle = shade;
      g.fillRect(0, 0, W, H);
    }
  }

  clear() {
    this.drops.length = 0;
    this.air = this.heavy = 0;
    this.pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  // Ce que le bandeau du voyage affiche en plus.
  get readout() {
    const data = this.world?.plus;
    if (!data) return '';
    const parts = [`★ ${this.score[0] + this.score[1]} / ${data.items.length}`, `${this.g.toFixed(1).replace('.', ',')} g`];
    if (this.air > 0.2) parts.push('apesanteur !');
    if (this.racing) parts.push(this.lead >= 0 ? `en tête de ${this.lead.toFixed(0)} m` : `derrière de ${(-this.lead).toFixed(0)} m`);
    return parts.join('  ·  ');
  }
}
