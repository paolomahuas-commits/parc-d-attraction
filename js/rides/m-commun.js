// Briques communes aux sept merveilles : pierres, murs percés, voûtes, lumière peinte, foule.
import { THREE, mergeGeometries, mat, mesh, rng, noise3, canvasTexture, settings } from '../core.js';
import { sample, frame } from '../track.js';

const UP = new THREE.Vector3(0, 1, 0);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const css = (c) => `#${c.getHexString()}`;

// ---------- Les pierres peintes ----------
// Appareil de pierres : assises, joints et grain. La texture se répète sans raccord.
export function stone({ base = '#d8c8a8', joint = '#8a7a60', rows = 8, cols = 4, seed = 1, vary = 0.18, gap = 3, round = 4, moss = null } = {}) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, W, H) => {
    g.fillStyle = joint;
    g.fillRect(0, 0, W, H);
    const h = H / rows, c = new THREE.Color();
    for (let y = 0; y < rows; y++) {
      let x = r() * (W / cols);
      const end = x + W;
      while (x < end - 4) {
        let w = (W / cols) * (0.7 + r() * 0.6);
        if (end - x - w < (W / cols) * 0.5) w = end - x;
        c.set(base).multiplyScalar(1 - vary / 2 + r() * vary);
        g.fillStyle = css(c);
        for (const dx of [0, -W]) {
          g.beginPath();
          g.roundRect(x + dx + gap / 2, y * h + gap / 2, w - gap, h - gap, round);
          g.fill();
        }
        x += w;
      }
    }
    for (let i = 0; i < 7000; i++) {
      const v = r() < 0.55 ? 40 : 255;
      g.fillStyle = `rgba(${v},${v},${v},0.09)`;
      g.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3);
    }
    if (moss) {
      for (let i = 0; i < 240; i++) {
        g.fillStyle = moss;
        g.globalAlpha = 0.1 + r() * 0.3;
        g.beginPath();
        g.ellipse(r() * W, Math.floor(r() * rows) * h + r() * 8, 4 + r() * 18, 2 + r() * 6, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
    }
  }, [1, 1]);
}

// Marbre veiné, roche en strates, ou sol de terre battue.
export function veined(base, vein, seed = 2, count = 34) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, W, H) => {
    g.fillStyle = base;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = vein;
    g.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      let x = r() * W, y = r() * H, a = r() * 6.3;
      g.globalAlpha = 0.08 + r() * 0.22;
      g.lineWidth = 0.6 + r() * r() * 5;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 9; k++) {
        a += (r() - 0.5) * 1.3;
        x += Math.cos(a) * 24;
        y += Math.sin(a) * 24;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }, [1, 1]);
}

export function banded(colors, seed = 3, wave = 26) {
  const r = rng(seed);
  return canvasTexture(512, 512, (g, W, H) => {
    g.fillStyle = colors[0];
    g.fillRect(0, 0, W, H);
    let y = -40;
    while (y < H + 40) {
      const t = 6 + r() * 30, phase = r() * 6.3, k = 1 + Math.floor(r() * 3);
      g.fillStyle = colors[Math.floor(r() * colors.length)];
      g.globalAlpha = 0.55 + r() * 0.45;
      g.beginPath();
      const at = (x) => y + Math.sin((x / W) * Math.PI * 2 * k + phase) * wave * 0.5 + Math.sin((x / W) * Math.PI * 6 + phase * 2) * wave * 0.18;
      g.moveTo(0, at(0));
      for (let x = 8; x <= W; x += 8) g.lineTo(x, at(x));
      for (let x = W; x >= 0; x -= 8) g.lineTo(x, at(x) + t);
      g.closePath();
      g.fill();
      y += t * (0.6 + r() * 0.6);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(60,20,10,0.14)' : 'rgba(255,235,210,0.12)';
      g.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 2.5);
    }
  }, [1, 1]);
}

// Matière d'extérieur : la couleur vient de la texture, identique dans les deux styles.
export const skin = (map, o = {}) => mat(o.color ?? '#ffffff', { map, realColor: o.color ?? '#ffffff', rough: 0.85, ...o });
export const plain = (color, o = {}) => mat(color, { realColor: color, ...o });
// Matière d'intérieur : la lumière est peinte dans les sommets, le soleil n'y entre pas.
export function lit(map, color = '#ffffff') {
  const m = new THREE.MeshBasicMaterial({ color, vertexColors: true, map, side: THREE.DoubleSide });
  return { toon: m, real: m };
}

// ---------- Les formes ----------
// Coordonnées de texture en mètres, projetées selon la face : la pierre garde sa taille partout.
export function metric(geo, unit = 4) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u / unit;
    uv[i * 2 + 1] = v / unit;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
export const block = (w, h, d, unit = 4) => metric(new THREE.BoxGeometry(w, h, d), unit);

// Contour d'une ouverture, de son pied gauche à son pied droit.
export function archPoints(x, y, w, h, kind = 'round') {
  const l = x - w / 2, r = x + w / 2, pts = [[l, y]];
  if (kind === 'round') {
    const c = y + h - w / 2;
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI - (i / 16) * Math.PI;
      pts.push([x + Math.cos(a) * (w / 2), c + Math.sin(a) * (w / 2)]);
    }
  } else if (kind === 'point') {
    const s = y + h * 0.6;
    const q = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
    for (let i = 0; i <= 10; i++) pts.push([q(l, l, x, i / 10), q(s, y + h * 0.93, y + h, i / 10)]);
    for (let i = 1; i <= 10; i++) pts.push([q(x, r, r, i / 10), q(y + h, y + h * 0.93, s, i / 10)]);
  } else if (kind === 'trap') pts.push([x - w * 0.37, y + h], [x + w * 0.37, y + h]);
  else if (kind === 'corbel') pts.push([l, y + h * 0.56], [x - w * 0.13, y + h], [x + w * 0.13, y + h], [r, y + h * 0.56]);
  else pts.push([l, y + h], [r, y + h]);
  pts.push([r, y]);
  return pts;
}

// Mur percé : x de -w/2 à w/2, y de 0 à h, épaisseur t. Une ouverture au sol (y = 0) est une porte.
export function wall(width, height, t, holes = [], unit = 4) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  for (const d of holes.filter((o) => !o.y).sort((a, b) => a.x - b.x)) for (const [px, py] of archPoints(d.x, 0, d.w, d.h, d.kind)) shape.lineTo(px, py);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  for (const o of holes.filter((k) => k.y)) {
    const path = new THREE.Path();
    archPoints(o.x, o.y, o.w, o.h, o.kind).forEach(([px, py], i) => (i ? path.lineTo(px, py) : path.moveTo(px, py)));
    path.closePath();
    shape.holes.push(path);
  }
  return metric(new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -t / 2), unit);
}

// Encadrement en relief d'une porte.
export function archFrame(w, h, kind, band = 0.6, depth = 0.5, unit = 3) {
  const shape = new THREE.Shape();
  archPoints(0, 0, w + band * 2, h + band, kind).forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  for (const [x, y] of archPoints(0, 0, w, h, kind).reverse()) shape.lineTo(x, y);
  shape.closePath();
  return metric(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2), unit);
}

export const lathe = (profile, seg = 40) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);

// Colonne : base, fût légèrement renflé et chapiteau.
export function column(h, r, kind = 'corinth', seg = 12) {
  const parts = [
    new THREE.BoxGeometry(r * 2.7, r * 0.5, r * 2.7).translate(0, r * 0.25, 0),
    lathe([[r * 1.2, r * 0.5], [r * 1.2, r * 0.8], [r, r * 1.1], [r * 1.02, h * 0.35], [r * 0.86, h - r * 2]], seg),
  ];
  if (kind === 'doric') parts.push(lathe([[r * 0.86, h - r * 2], [r * 1.25, h - r * 0.55]], seg), new THREE.BoxGeometry(r * 2.7, r * 0.55, r * 2.7).translate(0, h - r * 0.27, 0));
  else {
    parts.push(lathe([[r * 0.86, h - r * 2], [r, h - r * 1.6], [r * 0.95, h - r * 1.45], [r * 1.35, h - r * 0.7], [r * 1.15, h - r * 0.62], [r * 1.5, h - r * 0.35]], seg));
    parts.push(new THREE.BoxGeometry(r * 3, r * 0.35, r * 3).translate(0, h - r * 0.17, 0));
  }
  return metric(mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g))), 3);
}

// Ajoute un monument à la scène.
export function put(w, geo, pair, o = {}) {
  const m = mesh(geo, pair, { parent: w.scene, ...o });
  m.userData.solid = true;
  return m;
}
// Plusieurs pièces d'une même matière en un seul objet.
export const weld = (list) => mergeGeometries(list.map((g) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const key of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(key)) n.deleteAttribute(key);
  return n;
}));
export const at = (geo, x, y, z, ry = 0) => geo.rotateY(ry).translate(x, y, z);

// ---------- La lumière peinte ----------
// Découpe les grands triangles : la lumière a besoin de sommets pour se poser.
export function subdivide(geo, max = 1.3) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, uv = g.attributes.uv;
  const out = [], tex = [];
  const stack = [];
  const get = (i) => [p.getX(i), p.getY(i), p.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0];
  for (let i = 0; i < p.count; i += 3) stack.push([get(i), get(i + 1), get(i + 2)]);
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  while (stack.length) {
    const t = stack.pop();
    const e = [len(t[0], t[1]), len(t[1], t[2]), len(t[2], t[0])];
    const k = e.indexOf(Math.max(...e));
    if (e[k] <= max) {
      for (const v of t) out.push(v[0], v[1], v[2]), tex.push(v[3], v[4]);
      continue;
    }
    const a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3];
    const m = a.map((v, i) => (v + b[i]) / 2);
    stack.push([a, m, c], [m, b, c]);
  }
  const res = new THREE.BufferGeometry();
  res.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  res.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
  res.computeVertexNormals();
  return res;
}

// Peint la lumière des lampes dans les sommets. La géométrie doit être en coordonnées du monde.
export function paint(geo, lights, ambient = '#5a4a40') {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const base = new THREE.Color(ambient);
  const list = lights.map((l) => ({ p: V(...l.p), c: new THREE.Color(l.c ?? '#ffd9a0').multiplyScalar(l.k ?? 1), r: l.r ?? 5 }));
  const v = V(0, 0, 0), m = V(0, 0, 0), d = V(0, 0, 0), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    m.fromBufferAttribute(n, i);
    c.copy(base);
    for (const l of list) {
      d.copy(l.p).sub(v);
      const dist = d.length();
      if (dist > l.r * 5) continue;
      const fall = 1 / (1 + (dist / l.r) ** 2);
      const face = 0.45 + 0.55 * Math.abs(d.dot(m) / (dist || 1));
      c.r += l.c.r * fall * face;
      c.g += l.c.g * fall * face;
      c.b += l.c.b * fall * face;
    }
    // Les recoins restent un peu plus sombres.
    const grain = 0.92 + noise3(v.x * 0.45, v.y * 0.45, v.z * 0.45) * 0.16;
    col[i * 3] = Math.min(1.6, c.r * grain);
    col[i * 3 + 1] = Math.min(1.6, c.g * grain);
    col[i * 3 + 2] = Math.min(1.6, c.b * grain);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// Un pan intérieur : découpé, éclairé, ajouté.
export function inner(w, geo, pair, lights, ambient, max = 1.3) {
  return put(w, paint(subdivide(geo, max), lights, ambient), pair, { cast: false, receive: false });
}

// ---------- Les galeries qui suivent la voie ----------
// Coupe de la galerie, dans le repère (côté, hauteur au-dessus de la voie).
function section(profile, half, high, low) {
  const pts = [[-half, -low]];
  if (profile === 'round') {
    const c = high - half;
    pts.push([-half, c]);
    for (let i = 1; i < 14; i++) {
      const a = Math.PI - (i / 14) * Math.PI;
      pts.push([Math.cos(a) * half, c + Math.sin(a) * half]);
    }
    pts.push([half, c]);
  } else if (profile === 'point') pts.push([-half, high * 0.55], [-half * 0.82, high * 0.78], [-half * 0.45, high * 0.93], [0, high], [half * 0.45, high * 0.93], [half * 0.82, high * 0.78], [half, high * 0.55]);
  else if (profile === 'corbel') pts.push([-half, high * 0.5], [-half * 0.28, high], [half * 0.28, high], [half, high * 0.5]);
  else if (profile === 'rock') {
    for (let i = 1; i < 16; i++) {
      const a = Math.PI - (i / 16) * Math.PI;
      pts.push([Math.cos(a) * half, high * 0.3 + Math.sin(a) * high * 0.7]);
    }
  } else pts.push([-half, high], [half, high]);
  pts.push([half, -low], [-half, -low]);
  return pts;
}

// Position et côté de la voie à la distance s, les murs restant d'aplomb.
export function station(w, s) {
  const f = sample(w.track, s, frame());
  const t = V(f.t.x, 0, f.t.z).normalize();
  return { p: f.p, t, side: V(t.z, 0, -t.x) };
}
export function beside(w, s, x = 0, y = 0) {
  const f = station(w, s);
  return f.p.clone().addScaledVector(f.side, x).addScaledVector(UP, y);
}

export function vault(w, from, to, { profile = 'round', half = 3.8, high = 5, low = 1.3, pair, unit = 3.2, step = 0.8, rough = 0, lights = [], ambient, floor = null, enclosed = true } = {}) {
  if (enclosed) (w.galleries ||= []).push([from, to]);
  const val = (v, s) => (typeof v === 'function' ? v(s) : v);
  const steps = Math.ceil((to - from) / step);
  const walls = { pos: [], uv: [], idx: [] };
  let count = 0;
  for (let k = 0; k <= steps; k++) {
    const s = from + ((to - from) * k) / steps;
    const f = station(w, s);
    const pts = section(profile, val(half, s), val(high, s), val(low, s));
    // Avec un sol à part, on laisse de côté le segment qui referme la coupe.
    if (floor) pts.pop();
    count = pts.length;
    let run = 0;
    pts.forEach(([x, y], j) => {
      if (j) run += Math.hypot(x - pts[j - 1][0], y - pts[j - 1][1]);
      const n = rough && j > 0 && j < count - 1 && y > -val(low, s) ? (noise3(j * 1.7, s * 0.35, 3) - 0.5) * rough * 2 : 0;
      const q = f.p.clone().addScaledVector(f.side, x * (1 + n * 0.5)).addScaledVector(UP, y + n);
      walls.pos.push(q.x, q.y, q.z);
      walls.uv.push(run / unit, s / unit);
    });
  }
  const make = (list, per, pairs) => {
    for (let k = 0; k < steps; k++) {
      for (let j = 0; j < per - 1; j++) {
        const a = k * per + j, b = a + per;
        list.idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(list.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(list.uv, 2));
    g.setIndex(list.idx);
    g.computeVertexNormals();
    return put(w, paint(g.toNonIndexed(), lights, ambient), pairs, { cast: false, receive: false });
  };
  make(walls, count, pair);
  if (floor) {
    const flat = { pos: [], uv: [], idx: [] };
    for (let k = 0; k <= steps; k++) {
      const s = from + ((to - from) * k) / steps;
      const f = station(w, s), hw = val(half, s), y = -val(low, s);
      for (let j = 0; j <= 6; j++) {
        const q = f.p.clone().addScaledVector(f.side, hw - (j / 6) * hw * 2).addScaledVector(UP, y);
        flat.pos.push(q.x, q.y, q.z);
        flat.uv.push((j / 6) * hw * 2 / unit, s / unit);
      }
    }
    make(flat, 7, floor);
  }
}

// Les bords d'une galerie : un arc de pierre à chaque entrée.
export function mouth(w, s, { w: width = 7.6, h = 5.6, kind = 'round', band = 0.9, pair, low = 1.3 }) {
  const f = station(w, s);
  const geo = archFrame(width, h + low, kind, band, 0.9);
  const m = put(w, geo, pair);
  m.position.copy(f.p).addScaledVector(UP, -low);
  m.rotation.y = Math.atan2(f.t.x, f.t.z);
  return m;
}

// Lampes réparties dans une galerie : des flammes visibles, et la lumière qui va avec.
export function lamps(w, from, to, { every = 9, x = 3.1, y = 2.6, color = '#ffb45a', k = 1.5, r = 4, flame = 0.2 } = {}) {
  const spots = [], lights = [];
  let n = 0;
  for (let s = from + every / 2; s < to; s += every, n++) {
    const p = beside(w, s, n % 2 ? x : -x, y);
    spots.push({ x: p.x, y: p.y, z: p.z, s: 1 });
    lights.push({ p: [p.x, p.y, p.z], c: color, k, r });
  }
  if (flame) {
    w.scatter(new THREE.OctahedronGeometry(flame).scale(0.7, 1.4, 0.7), plain(color, { glow: [2.6, 3] }), spots, { cast: false });
    w.billboards(spots.map((p) => ({ x: p.x, y: p.y, z: p.z, w: 1.9, h: 2.2 })), { color, shade: color, opacity: 0.45, additive: true, fog: false });
  }
  return lights;
}

// Suites de distances où le train se trouve dans un volume : « within(point) » dit s'il y est.
export function ranges(w, within, from = 0, to = w.track.length) {
  const out = [], f = frame();
  let start = null;
  for (let s = from; s <= to; s += 1) {
    const hit = within(sample(w.track, s, f).p);
    if (hit && start === null) start = s;
    if (!hit && start !== null) out.push([start, s - 1]), (start = null);
  }
  if (start !== null) out.push([start, to]);
  return out;
}

// ---------- La vie autour des monuments ----------
// De petits visiteurs : un corps et une tête, chacun à sa couleur.
export function people(w, spots, colors = ['#e8303c', '#ffb52e', '#2a8ad8', '#f4f0e8', '#3aa860', '#c05ad0'], scale = 1) {
  if (!spots.length) return;
  const skins = ['#e8b088', '#c08860', '#8a5a3c', '#f4c8a0'];
  const hairs = ['#2a1a12', '#5a3418', '#1a1418', '#c8903c', '#8a8a90'];
  const trousers = ['#2c3a5a', '#3a3a44', '#6a4a34', '#24424a', '#5a2a34'];
  const tube = (top, bottom, len, x, y, z = 0, lean = 0, turn = 0) => new THREE.CylinderGeometry(top, bottom, len, 7).translate(0, -len / 2, 0).rotateZ(lean).rotateX(turn).translate(x, y, z);
  const ball = (radius, x, y, z = 0) => new THREE.SphereGeometry(radius, 9, 7).translate(x, y, z);
  // Des jambes, un buste, des bras, des mains, un visage et des cheveux : non plus des quilles.
  const legs = weld([tube(0.095, 0.07, 0.86, -0.11, 0.86), tube(0.095, 0.07, 0.86, 0.11, 0.86), new THREE.BoxGeometry(0.15, 0.08, 0.26).translate(-0.11, 0.04, 0.05), new THREE.BoxGeometry(0.15, 0.08, 0.26).translate(0.11, 0.04, 0.05)]);
  const trunk = new THREE.CylinderGeometry(0.22, 0.17, 0.62, 9).scale(1, 1, 0.66).translate(0, 1.13, 0);
  // Trois allures : les bras le long du corps, un salut de la main, les mains devant.
  const poses = [
    { arms: [[-0.25, -0.16, 0], [0.25, 0.16, 0]], hands: [[-0.34, 0.83, 0], [0.34, 0.83, 0]] },
    { arms: [[-0.25, -0.16, 0], [0.25, 2.55, 0]], hands: [[-0.34, 0.83, 0], [0.57, 1.86, 0]] },
    { arms: [[-0.25, -0.12, -0.75], [0.25, 0.12, -0.75]], hands: [[-0.3, 0.99, 0.37], [0.3, 0.99, 0.37]] },
  ];
  const r = rng(spots.length + 7);
  const items = spots.map((p) => ({ x: p.x, y: p.y, z: p.z, ry: r() * 6.3, s: scale * (0.82 + r() * 0.28), pose: Math.floor(r() * poses.length) }));
  const tint = (list, from) => list.map((p) => ({ ...p, c: from[Math.floor(r() * from.length)] }));
  const cloth = plain('#ffffff', { rough: 0.85 }), flesh = plain('#ffffff', { rough: 0.8 });
  w.scatter(legs, cloth, tint(items, trousers), { cast: false });
  w.scatter(new THREE.SphereGeometry(0.175, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56).rotateX(-0.35).translate(0, 1.655, -0.01), cloth, tint(items, hairs), { cast: false });
  poses.forEach((pose, i) => {
    const some = items.filter((p) => p.pose === i);
    if (!some.length) return;
    w.scatter(weld([trunk, ...pose.arms.map(([x, lean, turn]) => tube(0.065, 0.05, 0.56, x, 1.38, 0, lean, turn))]), cloth, tint(some, colors), { cast: false });
    w.scatter(weld([ball(0.155, 0, 1.64), tube(0.055, 0.06, 0.12, 0, 1.52), ...pose.hands.map(([x, y, z]) => ball(0.058, x, y, z))]), flesh, tint(some, skins), { cast: false });
  });
}

// Un repère que l'appareil photo reconnaît.
export function sight(w, name, x, y, z) {
  const o = new THREE.Object3D();
  o.position.set(x, y, z);
  o.userData.sight = name;
  w.scene.add(o);
  return o;
}

// Étendue d'eau calme ; « clear » laisse voir un reflet placé dessous.
export function water(w, geo, color = '#2f6f8a', opacity = 0.78) {
  const pair = plain(color, { rough: 0.08, metal: 0.35 });
  for (const m of [pair.toon, pair.real]) Object.assign(m, { transparent: true, opacity, depthWrite: false });
  const m = mesh(geo, pair, { parent: w.scene, cast: false });
  m.userData.water = true; // rien ne pousse dedans
  return m;
}

// Une copie renversée sous le plan d'eau : le reflet d'un monument.
export function mirror(w, meshes, level) {
  for (const m of meshes) {
    const c = new THREE.Mesh(m.geometry, m.material);
    c.userData = { pair: m.userData.pair };
    c.position.set(m.position.x, 2 * level - m.position.y, m.position.z);
    c.rotation.copy(m.rotation);
    c.scale.set(m.scale.x, -m.scale.y, m.scale.z);
    c.rotation.x = -c.rotation.x;
    c.rotation.z = -c.rotation.z;
    w.scene.add(c);
  }
}

// Points de passage sur un cercle ou une ellipse, d'un angle à l'autre (0° : vers +z).
export function ring(cx, cz, rx, rz, from, to, y0, y1 = y0, n = Math.max(2, Math.ceil(Math.abs(to - from) / 30))) {
  const out = [];
  for (let i = 1; i <= n; i++) {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    out.push([cx + Math.sin(a) * rx, y0 + ((y1 - y0) * i) / n, cz + Math.cos(a) * rz]);
  }
  return out;
}

export { THREE, mat, mesh, mergeGeometries, rng, noise3, canvasTexture, settings, UP };

// Un hameau : des maisons à toit plat ou à deux pentes, avec leurs fenêtres.
export function village(w, spots, walls = ['#f2e8d8', '#e8c89a', '#d8a878', '#f4f0e8', '#c8b0a0'], roof = '#a8553c', pitched = false) {
  if (!spots.length) return;
  const r = rng(spots.length + 31);
  const items = spots.map((p) => ({ x: p.x, y: p.y, z: p.z, ry: p.ry ?? r() * 6.3, sx: 3.5 + r() * 4, sy: 2.6 + r() * 3.4, sz: 3.5 + r() * 4 }));
  w.scatter(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), plain('#ffffff', { rough: 0.95 }), items.map((p) => ({ ...p, c: walls[Math.floor(r() * walls.length)] })), { cast: false });
  const top = pitched ? new THREE.ConeGeometry(0.8, 0.5, 4).rotateY(Math.PI / 4).translate(0, 0.25, 0) : new THREE.BoxGeometry(1.08, 0.08, 1.08).translate(0, 0.04, 0);
  w.scatter(top, plain(roof, { rough: 0.9 }), items.map((p) => ({ ...p, y: p.y + p.sy, sy: pitched ? p.sy * 0.9 : p.sy })), { cast: false });
  // Des fenêtres sur les quatre murs, leurs encadrements, une porte et, sous les toits à pentes, une cheminée.
  const box = (wx, wy, wz, x, y, z) => new THREE.BoxGeometry(wx, wy, wz).translate(x, y, z);
  const panes = [-0.22, 0.22].flatMap((k) => [box(0.15, 0.2, 1.02, k, 0.62, 0), box(1.02, 0.2, 0.15, 0, 0.62, k)]);
  const frames = [-0.22, 0.22].flatMap((k) => [box(0.19, 0.04, 1.04, k, 0.5, 0), box(1.04, 0.04, 0.19, 0, 0.5, k)]);
  w.scatter(weld([...panes, box(0.18, 0.36, 1.02, 0, 0.18, 0)]), plain('#4a3428', { rough: 0.8 }), items, { cast: false, receive: false });
  w.scatter(weld(frames), plain('#f8f0e0', { rough: 0.8 }), items, { cast: false, receive: false });
  if (pitched) w.scatter(box(0.12, 0.42, 0.12, 0.24, 1.3, 0.1), plain('#8a4a3a', { rough: 0.95 }), items, { cast: false, receive: false });
}
