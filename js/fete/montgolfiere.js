// 101. L'arrivée en montgolfière : un ballon à fuseaux, une nacelle d'osier où l'on se tient debout,
// un tour du parc d'une quinzaine de secondes, puis l'atterrissage devant le portique.
import { THREE, applyStyle, canvasTexture } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, box, cyl, ball, put, group, beam, gold, wood } from './outils.js';
import { t } from './langue.js';

const smooth = (k) => k * k * (3 - 2 * k);
const clamp = THREE.MathUtils.clamp;
const LAND = new THREE.Vector3(-11, 0, 84);
const TOUR = 15, DOWN = 20, END = 23; // les secondes : fin du tour, toucher terre, fin de la scène

// Le chemin du ballon : au-dessus des roues, de la fête, du lagon, des sensations, puis l'entrée.
const PATH = new THREE.CatmullRomCurve3([[-45, 52, 150], [-62, 62, 70], [-45, 66, -10], [5, 60, -52], [55, 54, -30], [72, 48, 30], [45, 38, 92], [6, 24, 112], [-11, 10, 100], [LAND.x, 0, LAND.z]]
  .map((p) => new THREE.Vector3(...p)), false, 'centripetal');
const APPROACH = 0.86; // la part du chemin parcourue pendant le tour

// Ce que l'on survole, dit au bon moment.
const CAPTIONS = [
  [0.8, 'Bienvenue au Parc Tourbillon', 'Un petit tour avant d’atterrir'],
  [3.8, 'Les grandes roues', 'Jusqu’à cent mètres de haut'],
  [6.6, 'La fête foraine', 'Les stands et les jeux'],
  [9.2, 'Le lagon et la plage', 'On s’y baigne'],
  [12.0, 'Grand huit et skatepark', 'Le coin des sensations'],
  [15.4, 'Préparez l’atterrissage', 'Le portique vous attend'],
  [20.3, 'Vous y êtes', 'Bonne visite !'],
];

// La toile : seize fuseaux, une bande marine à étoiles avec le nom du parc, et des festons dorés.
const skinTexture = (colors, name) => canvasTexture(1024, 512, (c, w, h) => {
  for (let i = 0; i < 16; i++) {
    c.fillStyle = colors[i % colors.length];
    c.fillRect((i * w) / 16, 0, w / 16 + 1, h);
    // Une couture claire au bord de chaque fuseau.
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.fillRect((i * w) / 16, 0, 4, h);
  }
  c.fillStyle = '#ffc531';
  c.fillRect(0, 0, w, h * 0.09);
  c.fillStyle = '#272c66';
  c.fillRect(0, h * 0.94, w, h * 0.06);
  c.fillRect(0, h * 0.4, w, h * 0.17);
  c.fillStyle = '#ffc531';
  c.fillRect(0, h * 0.388, w, 8);
  c.fillRect(0, h * 0.57, w, 8);
  for (let i = 0; i < 32; i++) {
    c.beginPath();
    c.arc(((i + 0.5) * w) / 32, h * 0.586, w / 64, 0, Math.PI);
    c.fill();
    c.beginPath();
    c.arc(((i + 0.5) * w) / 32, h * 0.09, w / 64, 0, Math.PI);
    c.fill();
  }
  const star = (x, y, r) => {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r;
      c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    c.fill();
  };
  if (!name) return void [0.1, 0.3, 0.5, 0.7, 0.9].forEach((k) => star(w * k, h * 0.485, 24));
  c.font = '900 40px system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const k of [0.25, 0.75]) {
    c.fillStyle = '#ffffff';
    c.fillText(name, w * k, h * 0.488, w * 0.36);
    c.fillStyle = '#ffc531';
    star(w * (k - 0.215), h * 0.485, 22);
    star(w * (k + 0.215), h * 0.485, 22);
  }
});

// La forme d'un vrai ballon : col étroit, ventre large, calotte ronde, et le bombé des fuseaux.
function envelopeGeometry() {
  const profile = new THREE.SplineCurve([[0.95, 0], [1.55, 0.75], [2.8, 2.1], [3.95, 3.85], [4.45, 5.75], [4.25, 7.55], [3.35, 9.1], [2.0, 10.15], [0.85, 10.65], [0.02, 10.8]].map((p) => new THREE.Vector2(...p))).getPoints(48);
  const geo = new THREE.LatheGeometry(profile, 96);
  const at = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) {
    v.fromBufferAttribute(at, i);
    const bulge = 1 + 0.055 * Math.sqrt(Math.abs(Math.sin(Math.atan2(v.x, v.z) * 8)));
    at.setXYZ(i, v.x * bulge, v.y, v.z * bulge);
  }
  geo.computeVertexNormals();
  return geo;
}

const skin = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.55, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.16, side: THREE.DoubleSide });

// L'osier tressé de la nacelle.
const wicker = () => canvasTexture(128, 128, (c, w, h) => {
  c.fillStyle = '#8a5a2c';
  c.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const flat = (x + y) % 2;
    c.fillStyle = flat ? '#c99355' : '#b07c3f';
    if (flat) c.fillRect(x * 16, y * 16 + 3, 16, 10);
    else c.fillRect(x * 16 + 3, y * 16, 10, 16);
    c.fillStyle = 'rgba(255,232,190,0.45)';
    if (flat) c.fillRect(x * 16, y * 16 + 4, 16, 2);
    else c.fillRect(x * 16 + 4, y * 16, 2, 16);
  }
}, [3, 1.5]);

function banner(text) {
  return canvasTexture(1024, 160, (c, w, h) => {
    c.fillStyle = '#fff4e4';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#e2475f';
    c.fillRect(0, 0, w, 18);
    c.fillRect(0, h - 18, w, 18);
    c.fillStyle = '#272c66';
    c.font = '900 66px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(text, w / 2, h / 2 + 4, w - 60);
  });
}

export function buildBalloon() {
  const root = new THREE.Group(); // tout ce qui part avec la scène
  const g = group(root);
  const envelope = new THREE.Mesh(envelopeGeometry(), skin(skinTexture(['#e2475f', '#fff4e4', '#3f7fd8', '#fff4e4'], 'PARC TOURBILLON')));
  envelope.position.y = 4.7;
  g.add(envelope);
  const navy = paint('#272c66', { rough: 0.6 }), leather = paint('#6b3f22', { rough: 0.6 }), metal = paint('#c9ced8', { metal: 0.85, rough: 0.25 }), rope = paint('#5a3f28', { rough: 1 });
  put(g, new THREE.CylinderGeometry(0.97, 0.72, 0.62, 32, 1, true), navy, [0, 4.4, 0]);
  put(g, new THREE.TorusGeometry(0.73, 0.045, 8, 32).rotateX(Math.PI / 2), gold(), [0, 4.1, 0]);
  put(g, new THREE.TorusGeometry(0.98, 0.06, 8, 32).rotateX(Math.PI / 2), gold(), [0, 4.72, 0]);

  // Les suspentes, du ventre du ballon au bord de la nacelle.
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a);
    beam(g, [x * 2.35, 6.45, z * 2.35], [clamp(x * 1.6, -1.12, 1.12), 1.18, clamp(z * 1.4, -0.97, 0.97)], 0.018, rope, 5);
  }

  // La nacelle d'osier : plancher, quatre parois, bord matelassé, sacs de lest et fanions.
  const basket = group(g);
  put(basket, box(2.3, 0.14, 2.0, 0.04), wood(), [0, 0.07, 0]);
  const weave = new THREE.MeshStandardMaterial({ map: wicker(), roughness: 0.85 });
  for (const [x, z, w, d] of [[0, 0.95, 2.3, 0.12], [0, -0.95, 2.3, 0.12], [1.09, 0, 0.12, 1.78], [-1.09, 0, 0.12, 1.78]]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, d), weave);
    wall.position.set(x, 0.58, z);
    basket.add(wall);
    put(basket, box(w + 0.1, 0.16, d + 0.1, 0.07), leather, [x, 1.1, z]);
    put(basket, box(w + 0.02, 0.07, d + 0.02, 0.02), gold(), [x, 0.2, z]);
  }
  for (const x of [-1.09, 1.09]) for (const z of [-0.95, 0.95]) {
    put(basket, cyl(0.1, 0.12, 1.12, 10), leather, [x, 0.6, z]);
    put(basket, ball(0.11, 12, 10), gold(), [x, 1.24, z]);
    beam(basket, [x, 1.15, z], [x * 0.55, 3.0, z * 0.55], 0.04, metal, 8);
  }
  const flags = ['#e2475f', '#ffc531', '#3f7fd8', '#2fbf6a', '#fff4e4'];
  let n = 0;
  const flag = (x, z) => put(basket, new THREE.ConeGeometry(0.085, 0.2, 3).rotateX(Math.PI), paint(flags[n++ % flags.length]), [x, 0.93, z]);
  for (let x = -0.9; x <= 0.91; x += 0.225) for (const z of [-1.04, 1.04]) flag(x, z);
  for (let z = -0.66; z <= 0.67; z += 0.22) for (const x of [-1.18, 1.18]) flag(x, z);
  const sacks = group(g);
  for (const [x, z] of [[-1.3, -0.5], [-1.3, 0.55], [1.3, -0.5], [1.3, 0.55], [-0.5, 1.16], [0.55, 1.16]]) {
    put(sacks, ball(0.17, 12, 10), paint('#d9c79a', { rough: 1 }), [x, 0.42, z], null, [1, 1.25, 1]);
    beam(sacks, [x, 0.6, z], [x * 0.93, 1.1, z * 0.93], 0.014, rope, 4);
  }

  // Le brûleur et sa flamme.
  for (const [a, b] of [[[-0.6, 3.0, -0.52], [0.6, 3.0, -0.52]], [[-0.6, 3.0, 0.52], [0.6, 3.0, 0.52]], [[-0.6, 3.0, -0.52], [-0.6, 3.0, 0.52]], [[0.6, 3.0, -0.52], [0.6, 3.0, 0.52]]]) beam(basket, a, b, 0.045, metal, 8);
  for (const s of [-0.2, 0.2]) {
    put(basket, cyl(0.13, 0.16, 0.34, 12), metal, [s, 3.12, 0]);
    beam(basket, [s, 3.0, -0.52], [s, 3.0, 0.52], 0.03, metal, 6);
  }
  const fire = (color, r, high) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, high, 14, 1, true).translate(0, high / 2, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    return m;
  };
  const flame = new THREE.Group();
  flame.add(fire('#ff8a1e', 0.34, 1.35), fire('#ffe79a', 0.18, 0.8));
  flame.position.y = 3.3;
  g.add(flame);

  // La banderole qui traîne sous la nacelle.
  const flagpole = group(g, 0, -0.55, 1.05);
  // Deux faces sur la même toile, pour que le texte se lise à l'endroit des deux côtés.
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.72, 24, 1), new THREE.MeshBasicMaterial({ toneMapped: false }));
  const back = new THREE.Mesh(cloth.geometry, new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false }));
  flagpole.add(cloth, back);
  for (const s of [-1, 1]) beam(flagpole, [s * 2.3, 0.36, 0], [s * 1.05, 0.62, -0.1], 0.012, rope, 4);
  const rest = cloth.geometry.attributes.position.array.slice();

  // Des ballons plus petits, au loin, pour peupler le ciel.
  const small = envelope.geometry;
  const others = [[[-95, 48, 20], ['#2fbf6a', '#ffc531']], [[35, 76, -100], ['#7c5cd6', '#fff4e4']], [[115, 62, 80], ['#ff8a2e', '#fff4e4']], [[-25, 82, 20], ['#ff5d97', '#ffe58a']], [[20, 34, 170], ['#12b5a5', '#fff4e4']]].map(([at, colors], i) => {
    const m = group(root, ...at);
    const e = new THREE.Mesh(small, skin(skinTexture(colors)));
    e.scale.setScalar(0.62);
    m.add(e);
    put(m, box(0.9, 0.55, 0.9, 0.05), leather, [0, -1.4, 0]);
    for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) beam(m, [x, -1.15, z], [x * 1.6, 0.9, z * 1.6], 0.02, rope, 4);
    return { m, y: at[1], k: i * 1.7 };
  });

  applyStyle(root);
  const riders = [new Passenger(), new Passenger()];
  return { root, g, basket, flame, cloth, back, flagpole, rest, others, riders };
}

// Une arrivée : la caméra, le ballon et les passagers, seconde par seconde.
export function arrival(fete, b) {
  const { game } = fete;
  const { players, scene } = game;
  const text = banner(t('Bienvenue au Parc Tourbillon'));
  const mirrored = text.clone();
  mirrored.wrapS = THREE.RepeatWrapping;
  mirrored.repeat.x = -1;
  mirrored.offset.x = 1;
  mirrored.needsUpdate = true;
  for (const [face, map] of [[b.cloth, text], [b.back, mirrored]]) {
    face.material.map?.dispose();
    face.material.map = map;
    face.material.needsUpdate = true;
  }
  scene.add(b.root);
  b.riders.forEach((rider, i) => {
    const who = players[i];
    if (!who) return void (rider.group.visible = false);
    rider.sitOn(b.g, who.walk.hero.rider.look, 'stand');
    rider.group.position.set((i - (players.length - 1) / 2) * 0.85, 0.14, 0.05);
    rider.group.rotation.y = Math.PI;
    applyStyle(rider.group);
  });

  const at = new THREE.Vector3(), tangent = new THREE.Vector3();
  let yaw = 0;
  // Où en est le ballon sur son chemin, à la seconde « s ».
  const progress = (s) => {
    if (s <= TOUR) return APPROACH * (s / TOUR);
    const k = clamp((s - TOUR) / (DOWN - TOUR), 0, 1);
    return APPROACH + (1 - APPROACH) * (1 - (1 - k) * (1 - k));
  };
  const fly = (s) => {
    const u = clamp(progress(s), 0, 1);
    PATH.getPointAt(u, at);
    PATH.getTangentAt(Math.min(u, 0.93), tangent);
    yaw = Math.atan2(tangent.x, tangent.z);
    // Il se balance, rebondit en touchant terre, puis repart sans nous.
    const lift = s > END - 2.2 ? (s - (END - 2.2)) ** 2 * 2.4 : 0;
    const bounce = s > DOWN && s < DOWN + 0.8 ? Math.abs(Math.sin((s - DOWN) * 8)) * 0.35 * (1 - (s - DOWN) / 0.8) : 0;
    const air = s < DOWN ? Math.sin(s * 1.7) * 0.25 * clamp((DOWN - s) / 3, 0, 1) : 0;
    b.g.position.set(at.x, at.y + lift + bounce + air, at.z);
    // La nacelle vire doucement, et finit face au parc.
    const turn = s > TOUR ? smooth(clamp((s - TOUR) / (DOWN - TOUR), 0, 1)) : 0;
    const heading = yaw + Math.PI, goal = 0;
    const delta = Math.atan2(Math.sin(goal - heading), Math.cos(goal - heading));
    b.g.rotation.set(0, heading + delta * turn, Math.sin(s * 1.3) * 0.02);
  };

  // Les trois points de vue : le visage, le grand tour, puis depuis le sol.
  const view = (s, mode, pos, target) => {
    const p = b.g.position;
    if (mode === 0) {
      // On part tout près de la nacelle, puis on recule pour découvrir le ballon entier.
      const k = smooth(clamp((s - 0.4) / 2.8, 0, 1)), far = 7.5 + 12.5 * k, a = yaw + 0.62 - s * 0.05;
      pos.set(p.x + Math.sin(a) * far, p.y + 2.8 + 2.4 * k, p.z + Math.cos(a) * far);
      target.set(p.x, p.y + 1.4 + 4.8 * k, p.z);
      return 60;
    }
    if (mode === 1) {
      const a = yaw + Math.PI + Math.sin((s - 3.5) * 0.42) * 0.95;
      pos.set(p.x + Math.sin(a) * 25, p.y + 11, p.z + Math.cos(a) * 25);
      target.set(p.x + tangent.x * 9, p.y + 1.2, p.z + tangent.z * 9);
      return 62;
    }
    const k = smooth(clamp((s - TOUR) / (END - TOUR - 1), 0, 1));
    pos.set(LAND.x + 13 - k * 10, 4.8 - k * 1.5, LAND.z + 18 - k * 9);
    const high = s > END - 2.2 ? Math.min(3, (s - (END - 2.2)) * 1.5) : 0;
    target.set(p.x, Math.min(p.y, 30) * 0.9 + 4.2 - k * 1.2 - high, p.z);
    return 58;
  };
  const a = new THREE.Vector3(), c = new THREE.Vector3();
  const pose = (out, dt, state) => {
    const s = state.t;
    // Le passage d'un point de vue au suivant se fait en glissant.
    const mode = s < 3.5 ? 0 : s < TOUR ? 1 : 2;
    const from = [0, 3.5, TOUR][mode];
    let fov = view(s, mode, out.pos, out.target);
    if (mode && s - from < 1.8) {
      const k = smooth((s - from) / 1.8), before = view(s, mode - 1, a, c);
      out.pos.lerpVectors(a, out.pos, k);
      out.target.lerpVectors(c, out.target, k);
      fov = before + (fov - before) * k;
    }
    out.fov = fov;
    out.stiff = 30;
  };

  const heroes = (visible) => players.forEach((p) => (p.walk.hero.group.visible = visible));
  const step = (dt, time, state, caption) => {
    const s = state.t;
    fly(s);
    const out = s > DOWN + 0.3; // on est descendu de la nacelle
    state.landed = out;
    heroes(out);
    b.riders.forEach((r, i) => {
      r.group.visible = Boolean(players[i]) && !out;
      if (!r.group.visible) return;
      // Un grand signe de la main de temps en temps.
      if ((s % 5.5) < 0.1 || (s > DOWN - 2 && s < DOWN - 1.9)) r.wave();
      r.update(time);
    });
    // Le brûleur souffle par à-coups.
    const burn = s > DOWN + 0.3 ? s > END - 2.4 : s < TOUR ? (s % 3.2) < 1.3 : false;
    if (burn && !state.burning) sound.hiss?.(1.1, { freq: 620, gain: 0.16 });
    state.burning = burn;
    b.flame.scale.set(1, burn ? 1 + Math.sin(time * 37) * 0.18 : 0.22 + Math.sin(time * 19) * 0.04, 1);
    // La banderole ondule, et disparaît près du sol.
    b.flagpole.visible = b.g.position.y > 4;
    const xyz = b.cloth.geometry.attributes.position;
    for (let i = 0; i < xyz.count; i++) xyz.setZ(i, Math.sin(time * 6 + b.rest[i * 3] * 2.2) * 0.09);
    xyz.needsUpdate = true;
    for (const o of b.others) {
      o.m.position.y = o.y + Math.sin(time * 0.7 + o.k) * 2;
      o.m.rotation.y = time * 0.1 + o.k;
    }
    const next = CAPTIONS[state.said ?? 0];
    if (next && s > next[0]) {
      state.said = (state.said ?? 0) + 1;
      caption(next[1], next[2]);
    }
    if (s > DOWN && !state.down) {
      state.down = true;
      sound.cheer?.();
      game.confetti.burst(new THREE.Vector3(LAND.x, 3.5, LAND.z - 1), 130, 7, 0.75);
    }
  };

  const stop = () => {
    heroes(true);
    b.root.removeFromParent();
  };
  fly(0);
  return { pose, step, stop, long: END };
}
