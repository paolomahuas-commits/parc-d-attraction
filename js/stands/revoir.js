// Le ralenti des stands : on filme chaque essai (la place de chaque objet du jeu) puis on le
// rejoue, les réussites seules ou tout, à la vitesse choisie, sans toucher aux règles ni au score.
const STEP = 1 / 20;
const BEFORE = 0.7; // ce qu'on garde d'avant le geste
const AFTER = 2.6; // ce qu'on garde de ce qui a mené à une réussite
const MOST = 1400; // images au plus
const HOLD = 0.8; // on reste un instant sur la dernière image
export const SPEEDS = [0.25, 0.5, 1, 1.5, 2];

// Une image : la liste des objets du jeu, leur parent, leur place et ce qu'ils montrent.
function picture(group) {
  const objects = [], parents = [], lines = [];
  group.traverse((o) => {
    if (o === group) return;
    objects.push(o);
    parents.push(o.parent);
    if (o.isLine && !o.isLineSegments) lines.push([o, Float32Array.from(o.geometry.attributes.position.array)]);
  });
  const data = new Float32Array(objects.length * 11);
  objects.forEach((o, i) => {
    o.position.toArray(data, i * 11);
    o.quaternion.toArray(data, i * 11 + 3);
    o.scale.toArray(data, i * 11 + 7);
    data[i * 11 + 10] = o.visible ? 1 : 0;
  });
  return { objects, parents, data, lines, at: group.userData.slide ? group.position.clone() : null };
}

function show(group, frame) {
  if (frame.at) group.position.copy(frame.at);
  const wanted = new Set(frame.objects), missing = [];
  // Ce qui n'existait pas encore à ce moment-là disparaît de l'image.
  group.traverse((o) => { if (o !== group && !wanted.has(o)) missing.push(o); });
  for (const o of missing) o.visible = false;
  frame.objects.forEach((o, i) => {
    if (o.parent !== frame.parents[i]) frame.parents[i].add(o);
    o.position.fromArray(frame.data, i * 11);
    o.quaternion.fromArray(frame.data, i * 11 + 3);
    o.scale.fromArray(frame.data, i * 11 + 7);
    o.visible = frame.data[i * 11 + 10] === 1;
  });
  for (const [line, points] of frame.lines) {
    const attribute = line.geometry.attributes.position;
    if (attribute.array.length !== points.length) continue;
    attribute.array.set(points);
    attribute.needsUpdate = true;
  }
}

export class Tape {
  constructor() {
    this.speed = 1; // indice dans SPEEDS : au ralenti d'abord
    this.onlyGood = true;
    this.group = null; // non nul pendant le ralenti
    this.clear();
  }

  clear() {
    this.stop();
    this.frames = [];
    this.early = []; // l'instant qui précède le prochain essai
    this.wait = this.time = this.until = this.goodUntil = 0;
  }

  get playing() { return Boolean(this.group); }
  // Où en est le ralenti, de 0 à 1.
  get progress() { return this.group ? Math.min(1, this.at / (this.list.length - 1)) : 0; }
  get hasGood() { return this.frames.some((f) => f.good); }

  // Un essai commence : on garde les secondes qui suivent, et l'instant d'avant.
  act(seconds) {
    if (this.time >= this.until) {
      this.frames.push(...this.early);
      this.early = [];
    }
    this.until = Math.max(this.until, this.time + seconds);
  }

  // Une réussite : on retient ce qui l'a amenée, et encore un instant.
  good() {
    this.act(1);
    this.goodUntil = this.time + 1;
    for (let i = this.frames.length - 1; i >= 0 && this.frames[i].time > this.time - AFTER; i--) this.frames[i].good = true;
  }

  record(group, dt) {
    this.time += dt;
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = Math.max(0, this.wait + STEP);
    const frame = picture(group);
    frame.time = this.time;
    frame.good = this.time < this.goodUntil;
    if (this.time < this.until) this.frames.push(frame);
    else {
      this.early.push(frame);
      if (this.early.length > BEFORE / STEP) this.early.shift();
    }
    // Très longue partie : on oublie d'abord les essais manqués les plus anciens.
    while (this.frames.length > MOST) this.frames.splice(Math.max(0, this.frames.findIndex((f) => !f.good)), 1);
  }

  play(group) {
    if (this.group) return false;
    this.list = this.onlyGood && this.hasGood ? this.frames.filter((f) => f.good) : this.frames;
    if (this.list.length < 10) return false;
    this.group = group;
    this.now = picture(group); // pour tout remettre en place ensuite
    this.at = 0;
    show(group, this.list[0]);
    return true;
  }

  // Avance le ralenti ; renvoie faux quand il est terminé.
  step(dt) {
    if (!this.group) return false;
    this.at += (dt * SPEEDS[this.speed]) / STEP;
    const last = this.list.length - 1;
    if (this.at > last + (HOLD * SPEEDS[this.speed]) / STEP) {
      this.stop();
      return false;
    }
    show(this.group, this.list[Math.min(last, Math.floor(this.at))]);
    return true;
  }

  faster(step) { this.speed = Math.max(0, Math.min(SPEEDS.length - 1, this.speed + step)); }

  // Les réussites seules, ou tous les essais : on reprend au début.
  filter() {
    this.onlyGood = !this.onlyGood;
    const group = this.group;
    if (!group) return;
    this.stop();
    this.play(group);
  }

  stop() {
    const group = this.group;
    if (!group) return;
    this.group = null;
    const keep = new Set(this.now.objects), extra = [];
    group.traverse((o) => { if (o !== group && !keep.has(o)) extra.push(o); });
    for (const o of extra) o.removeFromParent();
    show(group, this.now);
    this.now = null;
  }
}
