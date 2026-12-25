// Éléments de décor communs aux rivières : ponts, façades, roseaux, nénuphars, oiseaux, cascades, lampions.
import { THREE, mergeGeometries, mat, mesh, rng, rocky, canvasTexture, settings } from '../core.js';
import { fallTexture, puffTexture, paint, leafPair, leafy, palm, plantPalms, plantTrees } from '../rides/props.js';

export const solid = () => mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.9 });

// Copie d'un groupe déjà construit. « clone » recopie userData en texte : on y remet les vraies matières.
export function duplicate(object) {
  const copy = object.clone();
  const from = [], to = [];
  object.traverse((o) => from.push(o));
  copy.traverse((o) => to.push(o));
  from.forEach((o, i) => { to[i].userData = { ...o.userData }; });
  return copy;
}

// Une géométrie peinte, prête à être fusionnée avec d'autres.
export const tint = (geo, color) => paint(geo, color);
export const merge = (parts) => mergeGeometries(parts.map((g) => {
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}));

// Tracé en boucle : un cercle déformé par quelques ondulations.
export function loop(R, waves = [], ex = 1, ez = 1, points = 20) {
  return Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2;
    let r = R;
    for (const [k, amp, phase] of waves) r += R * amp * Math.sin(a * k + phase);
    return [Math.cos(a) * r * ex, Math.sin(a) * r * ez];
  });
}

// ---------- Végétation ----------
export function forest(w, spots, { seeds = [1, 2, 3], tones = ['#4f9a3c', '#63ad45', '#3f8433'], scale = 1 } = {}) {
  if (!spots.length) return;
  seeds.forEach((seed, k) => {
    const tree = leafy(seed);
    plantTrees(w, tree, spots.filter((_, i) => i % seeds.length === k).map((p, i) => ({ ...p, s: p.s * scale, c: tones[(i + k) % tones.length] })));
  });
}

export function palms(w, spots) {
  if (spots.length) plantPalms(w, palm(), spots.map((p) => ({ ...p, c: null })), { cast: true });
}

export { leafPair };

export function reeds(w, count, { color = '#6f9a3a', tip = '#8a5a34', from = 0, to = 1 } = {}) {
  const parts = [];
  const r = rng(17);
  for (let i = 0; i < 11; i++) {
    const h = 0.9 + r() * 0.9, x = (r() - 0.5) * 0.9, z = (r() - 0.5) * 0.9, lean = (r() - 0.5) * 0.4;
    parts.push(tint(new THREE.ConeGeometry(0.035, h, 5).translate(0, h / 2, 0).rotateZ(lean).translate(x, 0, z), color));
    if (i % 3 === 0) parts.push(tint(new THREE.CapsuleGeometry(0.055, 0.22, 3, 6).translate(0, h * 0.95, 0).rotateZ(lean).translate(x, 0, z), tip));
  }
  const spots = w.banks(count, { from, to, near: 0.1, far: 1.6, ground: false, scale: [0.7, 1.3] });
  w.scatter(merge(parts), solid(), spots, { cast: false });
}

export function lilies(w, count, { from = 0, to = 1, pad = '#3f8a44', flower = '#ff8fc4' } = {}) {
  const half = w.width / 2;
  const leaf = tint(new THREE.CircleGeometry(0.52, 16, 0.3, Math.PI * 2 - 0.6).rotateX(-Math.PI / 2), pad);
  const petals = [];
  for (let i = 0; i < 7; i++) petals.push(tint(new THREE.ConeGeometry(0.07, 0.26, 5).translate(0, 0.13, 0).rotateZ(0.8).rotateY((i / 7) * Math.PI * 2), flower));
  petals.push(tint(new THREE.SphereGeometry(0.07, 8, 6).translate(0, 0.09, 0), '#ffd84d'));
  const pads = [], blooms = [];
  for (let i = 0; i < count; i++) {
    const p = w.side(w.rand(from, to), (w.random() < 0.5 ? -1 : 1) * (half - 0.25 - w.random() * 1.7), 0.14);
    p.s = w.rand(0.6, 1.25);
    p.ry = w.rand(0, 6.3);
    pads.push(p);
    if (i % 4 === 0) blooms.push(p);
  }
  w.scatter(leaf, solid(), pads, { cast: false });
  w.scatter(merge(petals), solid(), blooms, { cast: false });
}

export function boulders(w, spots, color, real = color, seed = 3) {
  const geo = rocky(new THREE.IcosahedronGeometry(1, 2), 0.55, 1.6, seed);
  w.scatter(geo, mat(color, { realColor: real, rough: 0.95 }), spots, { cast: true });
}

// ---------- Objets qui flottent ----------
export function floating(w, geo, pair, count, { from = 0, to = 1, off = [2.2, 4.4], y = 0.16, bob = 0.05, spin = 0, colors = null, scale = [0.8, 1.2] } = {}) {
  const im = new THREE.InstancedMesh(geo, pair[settings.style], count);
  im.userData.pair = pair;
  im.frustumCulled = false;
  const items = Array.from({ length: count }, (_, i) => {
    const p = w.side(w.rand(from, to), (w.random() < 0.5 ? -1 : 1) * w.rand(...off));
    if (colors) im.setColorAt(i, new THREE.Color(colors[i % colors.length]));
    return { x: p.x, z: p.z, ph: w.rand(0, 6.3), s: w.rand(...scale) };
  });
  const dummy = new THREE.Object3D();
  const place = (time) => {
    items.forEach((it, i) => {
      dummy.position.set(it.x + Math.sin(time * 0.3 + it.ph) * 0.25, y + Math.sin(time * 1.4 + it.ph) * bob, it.z + Math.cos(time * 0.25 + it.ph) * 0.25);
      dummy.rotation.set(0, it.ph + time * spin, Math.sin(time + it.ph) * 0.04);
      dummy.scale.setScalar(it.s);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
  };
  place(0);
  w.add(im);
  w.animate((dt, time) => place(time));
  return im;
}

// ---------- Animaux ----------
export function birds(w, { count = 9, color = '#ffffff', y = 16, u = 0, radius = 18, size = 1 } = {}) {
  const centre = w.side(u, 0, y);
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.28, 0, 0, -0.2, 1.15, 0, -0.06], 3));
  wing.computeVertexNormals();
  const pair = mat(color, { side: THREE.DoubleSide, rough: 0.8, realColor: color });
  const flock = Array.from({ length: count }, (_, i) => {
    const bird = new THREE.Group();
    bird.scale.setScalar(size);
    mesh(new THREE.SphereGeometry(0.16, 8, 6).scale(1, 0.8, 2.1), pair, { parent: bird, cast: false });
    const wings = [1, -1].map((s) => {
      const m = mesh(wing, pair, { parent: bird, cast: false });
      m.scale.x = s;
      return m;
    });
    w.add(bird);
    return { bird, wings, ph: i * 0.8 + w.rand(0, 0.5), r: radius + w.rand(-4, 4), h: w.rand(-2.5, 2.5), v: w.rand(0.2, 0.28) };
  });
  w.animate((dt, time) => flock.forEach((f) => {
    const a = time * f.v + f.ph * 0.35;
    f.bird.position.set(centre.x + Math.cos(a) * f.r, centre.y + f.h + Math.sin(time * 0.6 + f.ph) * 0.8, centre.z + Math.sin(a) * f.r);
    f.bird.rotation.y = -a;
    const flap = Math.sin(time * 7 + f.ph * 3) * 0.6;
    f.wings[0].rotation.z = flap;
    f.wings[1].rotation.z = -flap;
  }));
}

// Des bêtes qui bondissent hors de l'eau, à tour de rôle.
export function leapers(w, make, { spots, off = 3.2, height = 2.4, period = 6, long = 1.5, travel = 7 } = {}) {
  const list = spots.map((u, i) => {
    const body = make(i);
    body.rotation.order = 'YXZ';
    w.add(body);
    return { body, u, side: i % 2 ? -1 : 1, shift: i * 1.7 };
  });
  w.animate((dt, time) => list.forEach((l) => {
    const t = ((time + l.shift) % period) / long;
    l.body.visible = t < 1;
    if (t >= 1) return;
    w.side(l.u + ((t - 0.5) * travel) / w.length, l.side * off, Math.sin(Math.PI * t) * height - 0.45, l.body.position);
    l.body.rotation.set((t - 0.5) * 2.1, w.heading(l.u), 0);
  }));
}

// ---------- Cascade ----------
export function waterfall(w, u, off, { height = 11, width = 5, rock = '#7a7268', real = rock } = {}) {
  const group = new THREE.Group();
  const stone = mat(rock, { realColor: real, rough: 1 });
  const blocks = [[0, height * 0.42, -2.9, width * 0.9, height * 0.62, 2.8], [-width, height * 0.28, -1.8, width * 0.55, height * 0.45, 2.6], [width, height * 0.3, -2, width * 0.6, height * 0.48, 2.6], [-width * 1.45, 0.8, 0, 2, 2.2, 2], [width * 1.4, 0.9, 0.3, 2.4, 2, 2.2]];
  blocks.forEach(([x, y, z, sx, sy, sz], i) => mesh(rocky(new THREE.IcosahedronGeometry(1, 3), 0.5, 1.9, i + 2), stone, { parent: group, pos: [x, y, z], scale: [sx, sy, sz] }));
  const tex = fallTexture();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, height, 1, 1), new THREE.MeshBasicMaterial({ map: tex, color: '#dff4ff', transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  sheet.position.set(0, height / 2, 1.15);
  group.add(sheet);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.92, height), new THREE.MeshBasicMaterial({ color: '#63b7e6', transparent: true, opacity: 0.75 }));
  back.position.set(0, height / 2, 1.0);
  group.add(back);
  const foam = new THREE.Group();
  const soft = puffTexture(21, true);
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ffffff', transparent: true, opacity: 0.55, depthWrite: false }));
    foam.add(s);
    return { s, k: i / 9, x: (i / 8 - 0.5) * width };
  });
  group.add(foam);
  w.place(group, u, off, 0);
  w.animate((dt, time) => {
    tex.offset.y = (time * 0.85) % 1;
    puffs.forEach((p) => {
      const t = (time * 0.7 + p.k * 3) % 1;
      p.s.position.set(p.x + Math.sin(p.k * 20) * 0.3, 0.3 + t * 1.3, 1.6 + t * 0.9);
      p.s.scale.setScalar(1 + t * 2.2);
      p.s.material.opacity = 0.6 * (1 - t);
    });
  });
  return group;
}

// ---------- Pont en arche ----------
export function bridge(w, u, { stone = '#d8c6b0', real = stone, rail = '#fff4e4', rise = 7, depth = 3.2 } = {}) {
  const S = w.width / 2 + 3.4;
  const shape = new THREE.Shape();
  shape.moveTo(-S, -0.6);
  shape.lineTo(-S, 2.6);
  shape.quadraticCurveTo(0, 2 * (rise + 1.1) - 2.6, S, 2.6);
  shape.lineTo(S, -0.6);
  shape.lineTo(S - 1.5, -0.6);
  shape.quadraticCurveTo(0, 2 * rise + 0.6, -(S - 1.5), -0.6);
  shape.closePath();
  const group = new THREE.Group();
  mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 28 }).translate(0, 0, -depth / 2), mat(stone, { realColor: real, rough: 0.92 }), { parent: group });
  const white = mat(rail, { rough: 0.7 });
  for (const z of [-depth / 2 + 0.15, depth / 2 - 0.15]) {
    const top = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, x = -S + 2 * S * t;
      const y = 2.6 * ((1 - t) ** 2 + t * t) + 2 * t * (1 - t) * (2 * (rise + 1.1) - 2.6);
      top.push(new THREE.Vector3(x, y + 0.95, z));
      mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.95, 8), white, { parent: group, pos: [x, y + 0.47, z] });
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(top), 48, 0.11, 8), white, { parent: group });
  }
  w.side(u, 0, 0, group.position);
  group.rotation.y = w.heading(u);
  w.add(group);
  return group;
}

// ---------- Façades ----------
export function facade(base, { frame = '#fff4e4', shutter = '#2f7f6a', glass = '#32415e', lit = '#ffd98a', floors = 3, cols = 3, arched = true, seed = 1 } = {}) {
  const r = rng(seed * 13);
  return canvasTexture(256, 384, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '90,50,30'},0.06)`;
      g.fillRect(r() * w, r() * h, 2 + r() * 14, 2 + r() * 8);
    }
    const cw = w / cols, ch = h / floors;
    for (let f = 0; f < floors; f++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw + cw * 0.26, y = f * ch + ch * 0.2, ww = cw * 0.48, hh = ch * (f === floors - 1 ? 0.78 : 0.58);
        g.fillStyle = frame;
        g.beginPath();
        g.roundRect(x - 6, y - 6, ww + 12, hh + 12, arched ? [ww / 2 + 6, ww / 2 + 6, 3, 3] : 4);
        g.fill();
        g.fillStyle = r() < 0.34 ? lit : glass;
        g.beginPath();
        g.roundRect(x, y, ww, hh, arched ? [ww / 2, ww / 2, 0, 0] : 2);
        g.fill();
        g.fillStyle = frame;
        g.fillRect(x + ww / 2 - 2, y, 4, hh);
        g.fillRect(x, y + hh * 0.5 - 2, ww, 4);
        if (f < floors - 1) {
          g.fillStyle = shutter;
          g.fillRect(x - 6 - ww * 0.3, y + 6, ww * 0.3, hh - 6);
          g.fillRect(x + ww + 6, y + 6, ww * 0.3, hh - 6);
          if (r() < 0.45) {
            g.fillStyle = '#5a7a34';
            g.fillRect(x - 6, y + hh + 6, ww + 12, 8);
            for (let k = 0; k < 9; k++) {
              g.fillStyle = r() < 0.5 ? '#e2475f' : '#ffb03a';
              g.beginPath();
              g.arc(x + r() * ww, y + hh + 4 + r() * 5, 5, 0, 7);
              g.fill();
            }
          }
        }
      }
    }
    g.fillStyle = 'rgba(40,70,60,0.35)';
    g.fillRect(0, h - 14, w, 14);
  });
}

// ---------- Guirlandes de lampions au-dessus de l'eau ----------
export function garland(w, u, { height = 6.4, colors = ['#ff5a4a', '#ffb03a', '#ffd257'], count = 9, sag = 0.8, size = 0.22 } = {}) {
  const span = w.width / 2 + 2.2;
  const group = new THREE.Group();
  const pole = mat('#5a3a22');
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.09, 0.12, height + 0.5, 8), pole, { parent: group, pos: [s * span, (height + 0.5) / 2, 0] });
  const points = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    points.push(new THREE.Vector3((t - 0.5) * 2 * span, height - Math.sin(Math.PI * t) * sag, 0));
  }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 30, 0.02, 5), pole, { parent: group, cast: false });
  for (let i = 1; i < count; i++) {
    const t = i / count;
    mesh(new THREE.SphereGeometry(size, 14, 10).scale(1, 1.2, 1), mat(colors[i % colors.length], { glow: [0.55, 2.1] }), { parent: group, pos: [(t - 0.5) * 2 * span, height - Math.sin(Math.PI * t) * sag - size * 1.35, 0], cast: false });
  }
  w.side(u, 0, 0, group.position);
  group.rotation.y = w.heading(u);
  w.add(group);
  return group;
}
