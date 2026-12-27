// La mer de balles : ses équipements à étages, et les balles « peintes » des très grandes mers.
import { THREE } from '../core.js';
import { bake } from '../park/kit.js';
import { paint, box, cyl, cone, ball, ring, put, group, beam, glow, gold, wood, COLORS } from './outils.js';
import { sound } from '../audio.js';

// ---------- De loin, une image de balles répétée vaut des millions de boules ----------
let tile = null;
function balls(rx, ry) {
  if (!tile) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const g = cv.getContext('2d');
    g.fillStyle = '#5b478f';
    g.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      for (let i = 0; i < 8; i++) {
        const x = i * 32 + (row % 2 ? 16 : 0) + 8, y = row * 32 + 16, color = COLORS[(i * 5 + row * 3 + ((i * row) % 4)) % 6];
        // Les balles du bord sont répétées de l'autre côté : le carreau se raccorde sans couture.
        for (const dx of [-256, 0, 256]) {
          for (const dy of [-256, 0, 256]) {
            const fill = g.createRadialGradient(x + dx - 6, y + dy - 6, 2, x + dx, y + dy, 19);
            fill.addColorStop(0, '#ffffff');
            fill.addColorStop(0.3, color);
            fill.addColorStop(1, color);
            g.fillStyle = fill;
            g.beginPath();
            g.arc(x + dx, y + dy, 18.5, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
    }
    tile = new THREE.CanvasTexture(cv);
    tile.colorSpace = THREE.SRGBColorSpace;
    tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  }
  const map = tile.clone();
  map.repeat.set(rx, ry);
  map.anisotropy = 4;
  map.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.55, side: THREE.DoubleSide });
}

// La mer géante : la nappe de balles, et soit un rebord, soit (très profonde) une cuve et son ponton.
export function paintedBalls(parent, { x, z, R, base, h }) {
  const flat = (geo, material, y) => {
    const mesh = new THREE.Mesh(geo.rotateX(-Math.PI / 2), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
  };
  // Un carreau couvre quatre mètres.
  flat(new THREE.CircleGeometry(R - 0.1, 120), balls(R / 2, R / 2), base + Math.max(0.08, h - 0.45));
  const still = group(parent);
  if (!base) {
    for (let i = 0; i < 36; i++) {
      const arc = put(still, new THREE.TorusGeometry(R + 0.5, 0.55, 8, Math.max(6, Math.round(R / 3)), Math.PI / 18), paint(COLORS[i % 6], { rough: 0.5 }), [x, 0.35, z]);
      arc.rotation.set(-Math.PI / 2, 0, (i * Math.PI) / 18);
    }
    bake(still);
    return;
  }
  const height = base + h - 0.3;
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(R, R, height, 120, 1, true), balls((Math.PI * R) / 2, height / 4));
  tank.position.set(x, height / 2, z);
  parent.add(tank);
  flat(new THREE.RingGeometry(R, R + 9, 96, 1), new THREE.MeshStandardMaterial({ color: '#b9854f', roughness: 0.9, side: THREE.DoubleSide }), base);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, px = x + Math.cos(a) * (R + 8), pz = z + Math.sin(a) * (R + 8);
    put(still, cyl(0.7, 0.9, base, 10), paint(i % 2 ? '#fff7ef' : '#3f7fd8'), [px, base / 2 - 0.1, pz]);
  }
  const rail = R + 8.9, posts = Math.min(160, Math.round((Math.PI * 2 * rail) / 2.4));
  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * Math.PI * 2;
    put(still, cyl(0.07, 0.07, 1.05, 6), paint('#e2475f'), [x + Math.cos(a) * rail, base + 0.52, z + Math.sin(a) * rail]);
  }
  put(still, new THREE.TorusGeometry(rail, 0.09, 6, 160), gold(), [x, base + 1.08, z], [-Math.PI / 2, 0, 0]);
  bake(still);
}

// ---------- Les équipements. y = 0 : le sol où l'on marche ; (x, z) : le centre de la mer ----------
export function stageFor(kind, { stage, surface, x, z, R, h, base }) {
  if (kind === 'aucun') return null;
  // Dans une grande mer, l'équipement se dresse près du centre, là où l'on arrive.
  const E = R > 10 ? 9 : R;
  let trigger = null, push = null;
  const red = () => paint('#e2475f'), blue = () => paint('#3f7fd8', { rough: 0.3 });

  // Un escalier droit avec ses rampes : on le monte à pied.
  const stairs = (x0, z0, x1, z1, top, width = 1.4) => {
    const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), n = Math.round(top / 0.24);
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n;
      put(stage, box(along ? 0.36 : width, 0.1, along ? width : 0.36, 0.02), wood(), [x0 + (x1 - x0) * u, top * u - 0.02, z0 + (z1 - z0) * u]);
    }
    for (const side of [-width / 2 - 0.05, width / 2 + 0.05]) {
      const dx = along ? 0 : side, dz = along ? side : 0;
      beam(stage, [x0 + dx, 0.9, z0 + dz], [x1 + dx, top + 0.9, z1 + dz], 0.05, gold(), 6);
      for (let k = 0; k <= 4; k++) {
        const u = k / 4, px = x0 + dx + (x1 - x0) * u, pz = z0 + dz + (z1 - z0) * u;
        beam(stage, [px, top * u, pz], [px, top * u + 0.95, pz], 0.035, red(), 6);
      }
    }
    const rise = (px, pz) => top * THREE.MathUtils.clamp(along ? (px - x0) / (x1 - x0) : (pz - z0) / (z1 - z0), 0, 1);
    const wide = width / 2;
    if (along) surface(x0, z0 - wide, x1, z0 + wide, rise);
    else surface(x0 - wide, z0, x0 + wide, z1, rise);
  };
  const deck = (x0, z0, x1, z1, top, material = blue(), posts = true) => {
    put(stage, box(Math.abs(x1 - x0), 0.14, Math.abs(z1 - z0), 0.04), material, [(x0 + x1) / 2, top - 0.07, (z0 + z1) / 2]);
    if (posts) for (const px of [x0, x1]) for (const pz of [z0, z1]) beam(stage, [px, 0, pz], [px, top, pz], 0.09, gold(), 8);
    surface(x0, z0, x1, z1, top);
  };
  const flag = (px, pz, top, color) => {
    beam(stage, [px, top, pz], [px, top + 2, pz], 0.05, gold(), 6);
    put(stage, box(0.9, 0.5, 0.05, 0.02), paint(color), [px + 0.48, top + 1.7, pz]);
  };
  // Se laisser emporter le long d'un chemin (toboggan, câble, canon).
  const carry = (walk, path, seconds, pose = {}) => {
    walk.stance = {
      kind: 'zip', ...pose, t: 0,
      drive(dt, input, w) {
        this.t = Math.min(1, this.t + dt / seconds);
        // Les hauteurs du chemin partent du sol de la mer.
        const [px, py, pz, ry] = path(this.t);
        w.pos.set(px, py + base, pz);
        w.facing = ry;
        if (this.t >= 1) w.stance = null;
      },
    };
  };
  // Le promeneur (à pied, libre) est-il dans ce rectangle, à cette hauteur ?
  const at = (walk, x0, x1, z0, z1, low, high) => {
    const p = walk.pos, y = p.y - base;
    return p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && y > low && y < high;
  };

  if (kind === 'plongeoir') {
    const foot = z + E + 4.4, head = z + E - 0.2, tip = z + E - 2.2;
    stairs(x, foot, x, head, 3, 1.3);
    deck(x - 0.7, tip, x + 0.7, head, 3, blue(), false);
    put(stage, box(1.2, 0.04, 0.3), paint('#ffd23f'), [x, 3.02, tip + 0.2]);
    for (const s of [-0.62, 0.62]) beam(stage, [x + s, 0, head + 0.2], [x + s, 2.9, head + 0.2], 0.09, gold(), 8);
  } else if (kind === 'passerelle et toboggan') {
    const from = x + E + 4, head = x + E + 0.2, mid = x, end = x - Math.min(3.6, E - 0.3);
    stairs(from, z, head, z, 2.4);
    deck(mid, z - 0.75, head, z + 0.75, 2.4, wood(), false);
    for (const s of [-0.74, 0.74]) {
      beam(stage, [mid, 3.25, z + s], [head, 3.25, z + s], 0.05, gold(), 6);
      for (let px = mid; px <= head + 0.01; px += Math.max(1, (head - mid) / 5)) beam(stage, [px, 2.4, z + s], [px, 3.25, z + s], 0.035, red(), 6);
      beam(stage, [mid, 0, z + s], [mid, 2.4, z + s], 0.09, gold(), 8);
    }
    // Le toboggan, tout lisse, qui finit sous les balles.
    const drop = 2.4 - (h - 0.2), len = Math.hypot(mid - end, drop);
    const chute = put(stage, box(len, 0.1, 1.3, 0.04), paint('#ff5d97', { rough: 0.15, metal: 0.2 }), [(mid + end) / 2, 2.4 - drop / 2 - 0.05, z]);
    chute.rotation.z = Math.atan2(drop, mid - end);
    for (const s of [-0.66, 0.66]) beam(stage, [mid, 2.65, z + s], [end, h + 0.05, z + s], 0.09, paint('#ffd23f', { rough: 0.25 }), 8);
    surface(end, z - 0.65, mid, z + 0.65, (px) => 2.4 - ((mid - px) / (mid - end)) * drop);
    // La pente emporte.
    push = (dt, walk) => {
      if (!at(walk, end, mid, z - 0.7, z + 0.7, h - 0.1, 3)) return;
      walk.vel.x -= 11 * dt;
      walk.facing = -Math.PI / 2;
    };
  } else if (kind === 'tour à sauter') {
    const foot = z + E + 4.4, head = z + E - 0.6, tip = z + E - 2.8;
    stairs(x, foot, x, head, 6, 1.4);
    deck(x - 1.1, tip, x + 1.1, head, 6, paint('#8b4fc4'));
    for (const s of [-1.1, 1.1]) beam(stage, [x + s, 6.95, tip], [x + s, 6.95, head], 0.05, gold(), 6);
    for (let y = 1; y < 6; y += 1.6) for (const s of [-1.1, 1.1]) beam(stage, [x + s, y, tip], [x + s, y + 1.4, head], 0.04, gold(), 6);
    flag(x + 1.1, head, 6, '#ffd23f');
  } else if (kind === 'toboggan en spirale') {
    const edge = x + E - 1, cx = edge - 1.4, turns = 1.75, low = h + 0.1, radius = 1.4;
    stairs(x + E + 4.6, z, x + E + 0.4, z, 5);
    deck(edge, z - 1, x + E + 0.4, z + 1, 5, paint('#2fbf6a'));
    put(stage, cyl(0.22, 0.22, 5.6, 10), gold(), [cx, 2.8, z]);
    put(stage, ball(0.4, 14, 10), paint('#ffd23f', { rough: 0.3 }), [cx, 5.9, z]);
    const spot = (u) => {
      const a = u * turns * Math.PI * 2;
      return [cx + Math.cos(a) * radius, 5 + (low - 5) * u, z + Math.sin(a) * radius, Math.atan2(-Math.sin(a), Math.cos(a))];
    };
    for (let k = 0; k < 56; k++) {
      const [px, py, pz, ry] = spot((k + 0.5) / 56);
      const plank = put(stage, box(0.9, 0.09, 0.36, 0.03), paint(COLORS[Math.floor(k / 4) % 6], { rough: 0.2, metal: 0.2 }), [px, py - 0.08, pz]);
      plank.rotation.y = ry;
    }
    trigger = (walk) => {
      if (!at(walk, edge - 0.2, edge + 0.9, z - 1, z + 1, 4.7, 5.4)) return;
      carry(walk, spot, 3.2, { sit: true });
      sound.hiss(2.6, { freq: 900, q: 0.8, gain: 0.18, to: 2200 });
    };
  } else if (kind === 'pont de singe') {
    const east = x + E - 0.8, west = x - E + 1.6, sag = Math.min(0.6, E * 0.12);
    stairs(x + E + 4, z, x + E + 0.2, z, 2.4);
    deck(east, z - 0.9, x + E + 0.2, z + 0.9, 2.4, wood());
    deck(west - 1.2, z - 0.9, west, z + 0.9, 2.4, wood());
    const dip = (px) => {
      const u = (px - west) / (east - west);
      return 2.4 - sag * 4 * u * (1 - u);
    };
    for (let px = west + 0.2; px < east; px += 0.42) put(stage, box(0.3, 0.08, 0.7, 0.02), wood(), [px, dip(px) - 0.05, z]);
    surface(west, z - 0.38, east, z + 0.38, dip);
    for (const s of [-0.42, 0.42]) {
      for (let k = 0; k < 8; k++) {
        const a = west + ((east - west) * k) / 8, b = west + ((east - west) * (k + 1)) / 8;
        beam(stage, [a, dip(a) + 0.95, z + s], [b, dip(b) + 0.95, z + s], 0.035, paint('#c9a36a', { rough: 1 }), 6);
        beam(stage, [a, dip(a), z + s], [a, dip(a) + 0.95, z + s], 0.022, paint('#c9a36a', { rough: 1 }), 5);
      }
    }
    flag(west - 1.2, z, 2.4, '#e2475f');
  } else if (kind === 'filet à grimper') {
    const foot = z + E + 3.4, head = z + E + 0.2, rope = paint('#f1d9a0', { rough: 1 });
    const height = (pz) => 4 * THREE.MathUtils.clamp((foot - pz) / (foot - head), 0, 1);
    for (let i = 0; i <= 8; i++) {
      const px = x - 1.6 + i * 0.4;
      beam(stage, [px, 0, foot], [px, 4, head], 0.04, rope, 5);
    }
    for (let k = 1; k < 10; k++) beam(stage, [x - 1.6, k * 0.4, foot - ((foot - head) * k) / 10], [x + 1.6, k * 0.4, foot - ((foot - head) * k) / 10], 0.04, rope, 5);
    for (const s of [-1.7, 1.7]) beam(stage, [x + s, 0, foot], [x + s, 4, head], 0.1, red(), 8);
    surface(x - 1.6, head, x + 1.6, foot, (px, pz) => height(pz));
    deck(x - 1.6, z + E - 1.8, x + 1.6, head, 4, paint('#ffb52e'));
    flag(x + 1.6, head, 4, '#3f7fd8');
  } else if (kind === 'tyrolienne') {
    const edge = x + E - 1, far = x - E + 1.4, top = 5, low = h + 0.6, hang = 1.95;
    stairs(x + E + 4.6, z, x + E + 0.4, z, top);
    deck(edge, z - 1, x + E + 0.4, z + 1, top, paint('#3fb8c4'));
    for (const [px, y] of [[x + E + 0.2, top], [far - 0.8, low]]) {
      for (const s of [-1, 1]) beam(stage, [px, 0, z + s], [px, y + hang + 0.4, z], 0.12, red(), 8);
    }
    beam(stage, [x + E + 0.2, top + hang, z], [far - 0.8, low + hang, z], 0.045, paint('#d5dae4', { rough: 0.2, metal: 0.8 }), 6);
    trigger = (walk) => {
      if (!at(walk, edge - 0.2, edge + 0.9, z - 1, z + 1, top - 0.3, top + 0.4)) return;
      const seconds = Math.max(1.8, (edge - far) / 5.5);
      carry(walk, (u) => [edge - 0.3 + (far - edge + 0.3) * u, top + (low - top) * u * (2 - u), z, -Math.PI / 2], seconds);
      sound.hiss(seconds, { freq: 2600, q: 2, gain: 0.14, to: 900 });
    };
  } else if (kind === 'canon à balles') {
    const gz = z + E + 1.6, pad = z + E + 3.4, violet = paint('#8b4fc4', { rough: 0.35, metal: 0.3 });
    const barrel = put(stage, cyl(0.85, 1, 3.2, 20), violet, [x, 1.6, gz]);
    barrel.rotation.x = -0.75;
    put(stage, new THREE.TorusGeometry(0.88, 0.14, 8, 24), gold(), [x, 2.77, gz - 1.09], [-0.75 + Math.PI / 2, 0, 0]);
    for (const s of [-1.1, 1.1]) {
      put(stage, cyl(0.9, 0.9, 0.35, 20), wood(), [x + s, 0.9, gz + 0.2], [0, 0, Math.PI / 2]);
      put(stage, ball(0.22, 10, 8), gold(), [x + s * 1.2, 0.9, gz + 0.2]);
    }
    put(stage, ring(0.95, 0.09, 40), glow('#ffc531', 0.9, 2), [x, 0.08, pad]);
    trigger = (walk, ctx) => {
      if (!at(walk, x - 0.8, x + 0.8, pad - 0.8, pad + 0.8, -0.3, 0.3)) return;
      const to = z - Math.min(E * 0.35, 4), apex = 5 + E * 0.35;
      let fired = false;
      carry(walk, (u) => {
        // Un court instant dans le fût, puis la volée en cloche.
        if (u < 0.3) return [x, 0.7, gz + 0.4, Math.PI];
        const v = (u - 0.3) / 0.7;
        if (!fired) {
          fired = true;
          sound.hiss(0.5, { freq: 500, q: 0.6, gain: 0.6, to: 80 });
          ctx.effects.confetti.burst(new THREE.Vector3(x, base + 3.1, gz - 1.4), 120, 8, 0.7);
        }
        const from = gz - 1.2;
        return [x, 2.6 * (1 - v) + (h + 0.6) * v + Math.sin(v * Math.PI) * apex, from + (to - from) * v, Math.PI];
      }, 2.4);
    };
  } else if (kind === 'cabane perchée') {
    const front = z + E - 1.6, back = z + E + 1.2, top = 3, walls = paint('#c98d52', { rough: 0.95 });
    stairs(x, z + E + 4.6, x, back, top);
    deck(x - 1.4, front, x + 1.4, back, top, wood());
    for (const s of [-1.35, 1.35]) {
      put(stage, box(0.1, 1.8, back - front, 0.03), walls, [x + s, top + 0.9, (front + back) / 2]);
      put(stage, box(0.12, 0.6, 0.8, 0.03), paint('#8fd8ff', { rough: 0.15 }), [x + s, top + 1.15, (front + back) / 2]);
    }
    for (const s of [-1.05, 1.05]) put(stage, box(0.6, 1.8, 0.1, 0.03), walls, [x + s, top + 0.9, back]);
    const roof = put(stage, cone(2.5, 1.5, 4), red(), [x, top + 2.55, (front + back) / 2]);
    roof.rotation.y = Math.PI / 4;
    flag(x, (front + back) / 2, top + 3.1, '#2fbf6a');
  }

  return {
    area: { x0: x - E - 3, x1: x + E + 5.5, z0: z - 3, z1: z + E + 5.5 },
    update(dt, walk, guest, ctx) {
      push?.(dt, walk);
      if (trigger && !walk.stance && walk.hero.id === 'walk' && !guest.riding) trigger(walk, ctx);
    },
  };
}
