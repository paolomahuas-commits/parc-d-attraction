// Le ralenti des stands : on garde les dernières secondes de la manche (la place de chaque objet
// du jeu) et on les rejoue à mi-vitesse, sans toucher aux règles ni au score.
const STEP = 1 / 30;
const KEEP = 6; // secondes gardées
const SPEED = 0.5;
const HOLD = 0.8; // on reste un instant sur la dernière image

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
  return { objects, parents, data, lines };
}

function show(group, frame) {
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
    this.frames = [];
    this.wait = 0;
    this.group = null; // non nul pendant le ralenti
  }

  clear() {
    this.stop();
    this.frames.length = 0;
    this.wait = 0;
  }

  get playing() { return Boolean(this.group); }
  // Où en est le ralenti, de 0 à 1.
  get progress() { return this.group ? Math.min(1, this.t / ((this.frames.length - 1) * STEP)) : 0; }

  record(group, dt) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = Math.max(0, this.wait + STEP);
    this.frames.push(picture(group));
    if (this.frames.length > KEEP / STEP) this.frames.shift();
  }

  play(group) {
    if (this.group || this.frames.length < 10) return false;
    this.group = group;
    this.now = picture(group); // pour tout remettre en place ensuite
    this.t = 0;
    show(group, this.frames[0]);
    return true;
  }

  // Avance le ralenti ; renvoie faux quand il est terminé.
  step(dt) {
    if (!this.group) return false;
    this.t += dt * SPEED;
    const last = this.frames.length - 1;
    if (this.t > last * STEP + HOLD * SPEED) {
      this.stop();
      return false;
    }
    show(this.group, this.frames[Math.min(last, Math.floor(this.t / STEP))]);
    return true;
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
