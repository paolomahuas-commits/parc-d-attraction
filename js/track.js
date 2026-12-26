// Tracé des montagnes russes. Un « constructeur tortue » enchaîne des éléments
// (lignes droites, virages, loopings, tire-bouchons), puis le tracé est
// rééchantillonné à pas constant avec, pour chaque point, sa direction et son « haut ».
import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const smooth = (t) => t * t * (3 - 2 * t);
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const heading = (yaw) => new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));

// GLIDE : tronçon à vitesse choisie, pour admirer le décor (ou être propulsé).
export const FLAG = { FREE: 0, STATION: 1, LIFT: 2, BRAKE: 3, GLIDE: 4 };

export class Builder {
  constructor(x, y, z, yawDeg) {
    this.pos = new THREE.Vector3(x, y, z);
    this.p0 = this.pos.clone();
    this.yaw = this.yaw0 = THREE.MathUtils.degToRad(yawDeg);
    this.v = 0;
    this.pts = [{ p: this.pos.clone(), u: UP.clone(), f: FLAG.STATION, v: 0 }];
    this.marks = {};
  }
  push(p, u, f) { this.pts.push({ p: p.clone(), u: u.clone().normalize(), f, v: this.v }); }
  mark(name) { this.marks[name] = this.pts.length - 1; return this; }

  planar(len, turn, yAt, bank, f) {
    const steps = Math.max(8, Math.ceil(len / 0.4));
    const ds = len / steps;
    const y0 = this.pos.y;
    const yaw0 = this.yaw;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      this.pos.addScaledVector(heading(yaw0 + (turn * (i - 0.5)) / steps), ds);
      this.pos.y = y0 + yAt(t);
      const left = new THREE.Vector3().crossVectors(UP, heading(yaw0 + turn * t));
      const b = bank * Math.sign(turn) * smooth(Math.min(1, t / 0.3)) * smooth(Math.min(1, (1 - t) / 0.3));
      this.push(this.pos, UP.clone().multiplyScalar(Math.cos(b)).addScaledVector(left, Math.sin(b)), f);
    }
    this.yaw = yaw0 + turn;
    return this;
  }
  straight(len, rise = 0, f = FLAG.FREE) { return this.planar(len, 0, (t) => rise * smooth(t), 0, f); }
  hill(len, h) { return this.planar(len, 0, (t) => h * Math.sin(Math.PI * t) ** 2, 0, FLAG.FREE); }
  turn(deg, radius, rise = 0, bankDeg = 35, f = FLAG.FREE) {
    const a = THREE.MathUtils.degToRad(deg);
    return this.planar(Math.abs(a) * radius, a, (t) => rise * smooth(t), THREE.MathUtils.degToRad(bankDeg), f);
  }

  glide(len, rise = 0, v = 11) { this.v = v; return this.straight(len, rise, FLAG.GLIDE); }
  bend(deg, radius, rise = 0, v = 11, bank = 22) { this.v = v; return this.turn(deg, radius, rise, bank, FLAG.GLIDE); }
  // Série de virages alternés qui ne change pas le cap. v = 0 : laissé à la gravité.
  slalom(deg, radius, count, v = 0, rise = 0) {
    const go = (d, r) => (v ? this.bend(d, radius, r, v, 30) : this.turn(d, radius, r, 42));
    go(deg / 2, rise / (count + 1));
    for (let i = 1; i < count; i++) go(i % 2 ? -deg : deg, rise / (count + 1));
    return go((count % 2 ? 1 : -1) * (deg / 2), (2 * rise) / (count + 1));
  }
  camel(len, h, count) { for (let i = 0; i < count; i++) this.hill(len / count, h * (1 - i * 0.18)); return this; }
  // Fin d'un voyage : freinage puis gare d'arrivée.
  arrive() { return this.straight(26, 0, FLAG.BRAKE).straight(18, 0, FLAG.STATION).open(); }

  loop(radius, shift) {
    const base = this.pos.clone();
    const f = heading(this.yaw);
    const left = new THREE.Vector3().crossVectors(UP, f);
    const steps = Math.ceil((2 * Math.PI * radius) / 0.4);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const th = 2 * Math.PI * t;
      this.pos.copy(base)
        .addScaledVector(f, radius * Math.sin(th))
        .addScaledVector(UP, radius * (1 - Math.cos(th)))
        .addScaledVector(left, shift * smooth(t));
      this.push(this.pos, f.clone().multiplyScalar(-Math.sin(th)).addScaledVector(UP, Math.cos(th)), FLAG.FREE);
    }
    return this;
  }

  corkscrew(len, r, turns = 1) {
    const base = this.pos.clone();
    const f = heading(this.yaw);
    const left = new THREE.Vector3().crossVectors(UP, f);
    const steps = Math.ceil((len + 2 * Math.PI * r * turns) / 0.4);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const ph = 2 * Math.PI * turns * smoother(t);
      this.pos.copy(base)
        .addScaledVector(f, len * t)
        .addScaledVector(left, r * Math.sin(ph))
        .addScaledVector(UP, r * (1 - Math.cos(ph)));
      this.push(this.pos, left.clone().multiplyScalar(-Math.sin(ph)).addScaledVector(UP, Math.cos(ph)), FLAG.FREE);
    }
    return this;
  }

  // Courbe libre passant par des points [x, y, z, { m, v }] : pour contourner un monument et le
  // traverser. « m » pose un repère, « v » change l'allure à partir de ce point (-1 : chaîne,
  // 0 : gravité). La voie se penche d'elle-même vers l'intérieur des virages.
  spline(points, { v = 11, bank = 0.6 } = {}) {
    const start = this.pos.clone();
    const list = [start.clone().addScaledVector(heading(this.yaw), -6), start, ...points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))];
    const a = list[list.length - 2], b = list[list.length - 1];
    list.push(b.clone().multiplyScalar(2).sub(a));
    const curve = new THREE.CatmullRomCurve3(list, false, 'centripetal');
    const n = list.length - 1;
    const samples = [];
    const prev = start.clone();
    let speed = v;
    for (let j = 1; j < n - 1; j++) {
      const opts = j >= 2 ? points[j - 2][3] ?? {} : {};
      if (opts.m) this.marks[opts.m] = this.pts.length - 1 + samples.length;
      if (opts.v !== undefined) speed = opts.v;
      const steps = Math.max(4, Math.ceil(list[j].distanceTo(list[j + 1]) / 0.4));
      for (let i = 1; i <= steps; i++) {
        const p = curve.getPoint((j + i / steps) / n);
        samples.push({ p, speed, d: p.distanceTo(prev) });
        prev.copy(p);
      }
    }
    const last = points[points.length - 1][3];
    if (last?.m) this.marks[last.m] = this.pts.length - 1 + samples.length;
    // Courbure mesurée sur quelques mètres : l'inclinaison reste douce.
    const dirs = samples.map((s, i) => s.p.clone().sub(samples[Math.max(0, i - 1)]?.p ?? start).setY(0).normalize());
    dirs[0] = dirs[1].clone();
    let lean = new THREE.Vector3();
    const leans = samples.map((s, i) => {
      const i0 = Math.max(0, i - 8), i1 = Math.min(samples.length - 1, i + 8);
      let len = 0;
      for (let k = i0 + 1; k <= i1; k++) len += samples[k].d;
      const turn = dirs[i1].clone().sub(dirs[i0]).divideScalar(Math.max(0.5, len));
      const pace = s.speed > 0 ? s.speed : 14;
      const angle = Math.min(0.6, Math.atan((pace * pace * turn.length()) / 9.81) * bank);
      return turn.lengthSq() > 1e-9 ? turn.normalize().multiplyScalar(angle) : new THREE.Vector3();
    });
    samples.forEach((s, i) => {
      lean.set(0, 0, 0);
      const i0 = Math.max(0, i - 10), i1 = Math.min(samples.length - 1, i + 10);
      for (let k = i0; k <= i1; k++) lean.add(leans[k]);
      lean.divideScalar(i1 - i0 + 1);
      const angle = lean.length();
      const up = UP.clone().multiplyScalar(Math.cos(angle));
      if (angle > 1e-5) up.addScaledVector(lean, Math.sin(angle) / angle);
      this.v = Math.max(0, s.speed);
      this.push(s.p, up, s.speed < 0 ? FLAG.LIFT : s.speed === 0 ? FLAG.FREE : FLAG.GLIDE);
    });
    this.pos.copy(samples[samples.length - 1].p);
    const end = this.pos.clone().sub(samples[samples.length - 6].p);
    this.yaw = Math.atan2(end.x, end.z);
    return this;
  }

  open(step = 0.5) {
    const pts = this.pts;
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum[i] = cum[i - 1] + pts[i].p.distanceTo(pts[i - 1].p);
    const length = cum[cum.length - 1];
    const N = Math.round(length / step) + 1;
    const ds = length / (N - 1);
    const clamp = (i) => Math.max(0, Math.min(N - 1, i));
    const P = [];
    let U = [];
    const F = new Uint8Array(N);
    const V = new Float32Array(N);
    let j = 0;
    for (let k = 0; k < N; k++) {
      const s = k * ds;
      while (j < pts.length - 2 && cum[j + 1] < s) j++;
      const a = pts[j];
      const b = pts[j + 1];
      const segLen = cum[j + 1] - cum[j];
      const t = segLen > 1e-6 ? Math.min(1, (s - cum[j]) / segLen) : 0;
      P.push(a.p.clone().lerp(b.p, t));
      U.push(a.u.clone().lerp(b.u, t).normalize());
      F[k] = b.f;
      V[k] = b.v;
    }
    for (let pass = 0; pass < 6; pass++) {
      U = U.map((u, k) => U[clamp(k - 1)].clone().addScaledVector(u, 2).add(U[clamp(k + 1)]).normalize());
    }
    const T = P.map((_, k) => P[clamp(k + 1)].clone().sub(P[clamp(k - 1)]).normalize());
    U.forEach((u, k) => u.addScaledVector(T[k], -u.dot(T[k])).normalize());
    const marks = {};
    for (const [name, idx] of Object.entries(this.marks)) marks[name] = cum[idx];
    return { N, ds, length, P, T, U, F, V, marks };
  }
}

export function sample(track, s, out) {
  const { N, ds, length, P, T, U } = track;
  const x = Math.max(0, Math.min(length, s)) / ds;
  const i = Math.min(N - 2, Math.floor(x));
  const k = i + 1;
  const f = Math.min(1, x - i);
  out.p.copy(P[i]).lerp(P[k], f);
  out.t.copy(T[i]).lerp(T[k], f).normalize();
  out.u.copy(U[i]).lerp(U[k], f).normalize();
  out.i = i;
  return out;
}

export const frame = () => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), u: new THREE.Vector3(), i: 0 });


// Avancement du train sur un pas de temps : moteur, chaîne, freins ou gravité.
export function drive(track, s, v, dt, tmp) {
  const f = sample(track, s, tmp);
  const flag = track.F[f.i];
  const approach = (target, rate) => v + Math.sign(target - v) * Math.min(Math.abs(target - v), rate * dt);
  if (flag === FLAG.LIFT) return approach(7, 9);
  if (flag === FLAG.STATION) return approach(5, 6);
  if (flag === FLAG.BRAKE) return approach(7, 14);
  if (flag === FLAG.GLIDE) {
    const wanted = track.V[f.i];
    return approach(wanted, wanted > 20 ? 15 : 7);
  }
  return Math.min(33, Math.max(8, v + (-9.81 * f.t.y - 0.0009 * v * v - 0.1) * dt));
}
