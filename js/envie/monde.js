// Ce que l'envie de jouer ajoute au parc : les cent étoiles (159), le Grand Phare et les guirlandes (200),
// les zones qui s'ouvrent avec le rang (155), la parcelle que l'on agrandit (180), la chambre des
// trophées (161) et la carte qui se complète (185, 186).
import { mow } from '../objets.js';
import { THREE, mat, mesh, instanced, setInstance, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, ball, cone, ring, put, group, beam, board } from '../park/kit.js';
import { plush } from '../stands/kit.js';
import { prize } from '../stands/lots.js';
import { QUARTIERS, quartierAt, FETE } from '../layout.js';
import { HIDDEN, ON_TRACKS } from './etoiles-data.js';
import { ROOM, RANKS, TROPHIES, FIRSTS, BADGES } from './catalogue.js';
import { freeSpot, addSpot, solid, block, node, gauge } from './outils.js';

// Les guirlandes, chapitre par chapitre : le quartier et le rayon de son tour.
const GARLANDS = [[0, 0, 19], [0, -66, 24], [-66, -10, 20], [41, -16, 11], [-124, 8, 22], [-14, 104, 20]];
const WARM = ['#ffd27a', '#ff9ac0', '#9fd8ff', '#b9ff9a', '#ffb05a', '#e7c0ff'];
const ZONES = [
  { rank: 1, name: 'Le jardin des lucioles', at: [-30, 40], r: 4.5, verb: 'Suivre les lucioles' },
  { rank: 2, name: 'L’atelier des bulles', at: [42, 36], r: 3.5, verb: 'Souffler des bulles' },
  { rank: 3, name: 'Le coin des géants', at: [-44, -96], r: 5, verb: 'Poser avec la peluche géante' },
  { rank: 0, name: 'La colline aux constellations', at: [-62, 86], r: 5, verb: 'Monter dans les étoiles' },
  { rank: 5, name: 'Le trône des légendes', at: [22, 96], r: 3.5, verb: 'S’asseoir sur le trône' },
];
// Un terrain assez dégagé pour que les six aménagements restent ensemble.
export const PLOT = [-56, 18];
const PLACES = { fontaine: [0, 0], jardin: [-6, 2], manège: [7, 1], statue: [-4, -5], kiosque: [3, -6], arche: [0, 7] };
const CELL = 10;

export class Monde {
  constructor(envie) {
    this.envie = envie;
    const { park, walk, scene } = envie.game;
    this.park = park;
    this.walk = walk;
    this.root = new THREE.Group();
    scene.add(this.root);
    this.clock = 0;
    this.slow = 0;
    this.moving = [];
    this.parcels = new Set();
    this.seen = new Set(envie.data.seen ?? []);
    this.buildStars();
    this.buildLighthouse();
    this.buildGarlands();
    this.buildZones();
    this.buildRoom();
    for (let r = 0; r <= envie.rank; r++) this.unlock(r, false);
    this.light(envie.data.chapter - 1, false);
    for (const item of envie.data.owned) if (item.startsWith('parc:')) this.addParcel(item.slice(5));
    this.drawRoom();
    applyStyle(this.root);
  }

  // ---------- 159. Les cent étoiles ----------
  buildStars() {
    const { walk } = this;
    const model = walk.starList[0].m;
    this.hidden = [...HIDDEN, ...ON_TRACKS].map(([x, y, z]) => {
      const m = mesh(model.geometry, model.userData.pair, { parent: walk.group, pos: [x, y, z], cast: false });
      m.scale.setScalar(0.85);
      const s = { m, y, got: false };
      walk.starList.push(s);
      return s;
    });
  }

  // ---------- 200. Le Grand Phare ----------
  buildLighthouse() {
    const { park, walk } = this;
    const [x, z] = freeSpot(park, 17, 17, 3.2);
    const g = group(this.root, x, 0, z);
    put(g, cyl(2.3, 2.6, 1, 24), paint('#9c94ae', { rough: 0.95 }), [0, 0.5, 0]);
    for (let i = 0; i < 7; i++) {
      put(g, cyl(1.6 - (i + 1) * 0.1, 1.6 - i * 0.1, 2.1, 24), paint(i % 2 ? '#fff4e4' : '#e2475f', { rough: 0.7 }), [0, 2.05 + i * 2.1, 0]);
    }
    put(g, cyl(1.5, 1.2, 0.35, 24), paint('#33294a'), [0, 15.9, 0]);
    put(g, ring(1.45, 0.07, 32), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [0, 16.9, 0]);
    this.dark = mat('#5a5670', { rough: 0.3 });
    this.bright = mat('#fff3b0', { glow: [1.6, 3] });
    this.lantern = put(g, cyl(0.85, 0.85, 1.7, 20), this.dark, [0, 17, 0]);
    put(g, cone(1.35, 1.2, 24), paint('#e2475f'), [0, 18.45, 0]);
    put(g, ball(0.22), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [0, 19.2, 0]);
    // Six feux sur la galerie : un par chapitre.
    this.tally = Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return put(g, ball(0.2, 10, 8), this.dark, [Math.cos(a) * 1.45, 16.3, Math.sin(a) * 1.45]);
    });
    const cloth = new THREE.MeshBasicMaterial({ color: '#fff1a8', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    this.beams = group(g, 0, 17, 0);
    for (const side of [0, Math.PI]) {
      const cast = new THREE.Mesh(new THREE.ConeGeometry(4.5, 34, 20, 1, true).translate(0, -17, 0).rotateZ(Math.PI / 2), cloth);
      cast.rotation.y = side;
      this.beams.add(cast);
    }
    this.beams.visible = false;
    solid(walk, x, z, 2.7);
    const sz = z + 4.2;
    addSpot(park, x, sz, 'Consulter le Grand Phare', 'Consulter', () => this.envie.story_());
    this.lighthouse = { x, z };
  }

  // ---------- Les guirlandes, quartier par quartier ----------
  buildGarlands() {
    const { park, walk } = this;
    const bulb = new THREE.SphereGeometry(0.14, 8, 6);
    const pole = paint('#4b3f7a', { rough: 0.6 });
    this.garlands = GARLANDS.map(([cx, cz, r], n) => {
      const posts = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.2;
        const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        // Un mât seulement là où il ne gêne personne.
        const [px, pz] = freeSpot(park, x, z, 0.5, 6);
        if (!park.room(px, pz, 0.5)) continue;
        // L'axe de la grande entrée reste dégagé.
        if (Math.hypot(px - FETE.entree.x, pz - FETE.entree.z) < 12) continue;
        put(this.root, cyl(0.08, 0.11, 6.4, 8), pole, [px, 3.2, pz]);
        put(this.root, ball(0.16, 8, 6), pole, [px, 6.5, pz]);
        solid(walk, px, pz, 0.22);
        posts.push([px, pz]);
      }
      const points = [];
      for (let i = 0; i < posts.length; i++) {
        const [ax, az] = posts[i], [bx, bz] = posts[(i + 1) % posts.length];
        const len = Math.hypot(bx - ax, bz - az);
        if (len > r * 1.7 || posts.length < 2) continue;
        const count = Math.max(4, Math.round(len / 0.9));
        for (let k = 0; k < count; k++) {
          const t = (k + 0.5) / count;
          points.push([ax + (bx - ax) * t, 6.3 - Math.sin(t * Math.PI) * 1.1, az + (bz - az) * t]);
        }
      }
      // Éteinte, une ampoule reste du verre clair : sombre, elle passerait pour une bille noire.
      const lit = mat(WARM[n], { glow: [1.1, 2.6] }), dim = mat('#c9c4da', { realColor: '#b9b6c8', rough: 0.12, metal: 0.1 });
      const im = instanced(bulb, dim, Math.max(1, points.length), { parent: this.root, cast: false });
      points.forEach((p, i) => setInstance(im, i, ...p));
      im.count = points.length;
      im.instanceMatrix.needsUpdate = true;
      return { im, lit, dim, at: [cx, cz] };
    });
  }

  light(upTo, fresh) {
    const { fireworks } = this.envie.game;
    this.garlands.forEach((g, i) => {
      const on = i < upTo;
      g.im.userData.pair = on ? g.lit : g.dim;
    });
    this.tally.forEach((t, i) => (t.userData.pair = i < upTo ? this.bright : this.dark));
    this.lit = upTo >= 7;
    this.lantern.userData.pair = this.lit ? this.bright : this.dark;
    applyStyle(this.root);
    if (!fresh || !upTo) return;
    const [x, z] = upTo >= 7 ? [this.lighthouse.x, this.lighthouse.z] : GARLANDS[upTo - 1];
    const shots = upTo >= 7 ? 16 : 4;
    for (let i = 0; i < shots; i++) {
      this.envie.game.wait(i * 280, () => {
        const from = new THREE.Vector3(x + (Math.random() - 0.5) * 14, 0, z + (Math.random() - 0.5) * 14);
        fireworks.shell(from, new THREE.Vector3(from.x, 18 + Math.random() * 10, from.z), WARM[i % WARM.length], 'sphere');
      });
    }
  }

  // ---------- 155. Les zones qui s'ouvrent ----------
  buildZones() {
    const { park, walk } = this;
    this.zones = ZONES.map((def) => {
      const [x, z] = freeSpot(park, def.at[0], def.at[1], def.r, 60);
      const g = group(this.root, x, 0, z);
      const covered = group(g);
      put(covered, ball(1.6, 20, 14), paint('#8d86a8', { rough: 1 }), [0, 0.4, 0], undefined, [1.3, 0.75, 1.3]);
      put(covered, cyl(0.07, 0.07, 1.6, 8), paint('#9a6a3c'), [0, 1.9, 0]);
      const plate = board(`Rang ${RANKS[def.rank].name}`, '#7c62d0', 3.4, 0.7);
      plate.position.set(0, 3, 0);
      covered.add(plate);
      const content = group(g);
      content.visible = false;
      const name = board(def.name, '#e2475f', 4.2, 0.8);
      name.position.set(0, 3.6, -def.r + 0.6);
      content.add(name);
      for (const s of [-1.9, 1.9]) put(content, cyl(0.07, 0.07, 3.3, 8), paint('#4b3f7a'), [s, 1.65, -def.r + 0.55]);
      const zone = { ...def, x, z, covered, content, open: false };
      // Le mât de l'enseigne et la bâche arrêtent le promeneur.
      zone.wall = { x, z, r: 2.1 };
      walk.solids.push(zone.wall);
      for (const s of [-1.9, 1.9]) solid(walk, x + s, z - def.r + 0.55, 0.22);
      zone.spot = addSpot(park, x, z + def.r - 1.1, def.verb, def.verb, (guest) => this.enjoy(zone, guest));
      zone.spot.r = 0;
      zone.spot.mark.visible = false;
      if (def.rank === 0) {
        // Rien ne cache le ciel : ni arbre, ni herbe haute sur la terrasse.
        this.envie.game.world?.fell(x, z + 1, 9);
        mow(this.envie.game.scene, x, z, 5, 5);
      }
      if (def.rank === 0 && park.fete.etoiles) Object.assign(park.fete.etoiles.home, { x, z: z + def.r - 1.1 });
      return zone;
    });
  }

  unlock(rank, fresh) {
    for (const zone of this.zones) {
      if (zone.rank !== rank || zone.open) continue;
      zone.open = true;
      zone.covered.visible = false;
      zone.content.visible = true;
      zone.wall.ghost = true;
      // La grille des obstacles se reclasse à la prochaine lecture.
      if (this.walk.grid) this.walk.grid.seen = -1;
      zone.spot.r = zone.spot.size;
      zone.spot.mark.visible = true;
      this.furnish(zone);
      applyStyle(zone.content);
      if (fresh) this.envie.announce(`Une nouvelle zone s’ouvre dans le parc : ${zone.name} !`, true);
    }
  }

  furnish(zone) {
    const g = zone.content, { walk } = this, { x, z } = zone;
    const flower = (px, pz, color) => {
      put(g, cyl(0.02, 0.02, 0.3, 5), paint('#3f8a4a'), [px, 0.15, pz]);
      put(g, ball(0.09, 8, 6), paint(color), [px, 0.34, pz]);
    };
    if (zone.rank === 1) {
      for (let i = 0; i < 40; i++) {
        const a = i * 2.4, r = 1.2 + (i % 7) * 0.42;
        flower(Math.cos(a) * r, Math.sin(a) * r, ['#ff7ab8', '#ffd23f', '#9b7bff', '#4aa8ff'][i % 4]);
      }
      const fireflies = instanced(new THREE.SphereGeometry(0.06, 6, 5), mat('#eaff9a', { glow: [1.4, 3] }), 40, { parent: g, cast: false });
      this.moving.push((time) => {
        for (let i = 0; i < 40; i++) setInstance(fireflies, i, Math.sin(time * 0.6 + i * 2.1) * (1 + (i % 5) * 0.6), 0.6 + Math.abs(Math.sin(time * 0.9 + i)) * 1.6, Math.cos(time * 0.5 + i * 1.7) * (1 + (i % 4) * 0.7));
        fireflies.instanceMatrix.needsUpdate = true;
      });
    } else if (zone.rank === 2) {
      put(g, box(1.4, 1, 1, 0.2), paint('#3f7fd8'), [0, 0.5, -0.6]);
      put(g, cyl(0.12, 0.3, 1, 14), paint('#ffd23f', { rough: 0.3, metal: 0.5 }), [0, 1.4, -0.6]);
      put(g, ring(0.36, 0.05, 24), paint('#e2475f'), [0, 2, -0.6], [Math.PI / 2, 0, 0]);
      block(walk, x, z - 0.6, 0.8, 0.6);
      const film = new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.3 });
      const bubbles = Array.from({ length: 36 }, (_, i) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.14 + (i % 4) * 0.05, 12, 10), film);
        b.visible = false;
        g.add(b);
        return { b, t: 99, vx: 0, vz: 0 };
      });
      zone.blow = () => bubbles.forEach((q, i) => Object.assign(q, { t: -i * 0.08, vx: (Math.random() - 0.5) * 1.4, vz: (Math.random() - 0.2) * 1.4 }));
      this.moving.push((time, dt) => {
        for (const q of bubbles) {
          if (q.t > 6) continue;
          q.t += dt;
          q.b.visible = q.t > 0 && q.t < 6;
          q.b.position.set(q.vx * q.t + Math.sin(time * 2 + q.vx * 9) * 0.2, 2 + q.t * 0.7, -0.6 + q.vz * q.t);
        }
      });
    } else if (zone.rank === 3) {
      for (const [px, pz, h] of [[-3, -1, 2.4], [3, -2, 3.2], [2.8, 2, 1.6]]) {
        put(g, cyl(h * 0.14, h * 0.2, h, 14), paint('#f4efe6'), [px, h / 2, pz]);
        put(g, ball(h * 0.5, 20, 12), paint('#e2475f'), [px, h, pz], undefined, [1, 0.6, 1]);
        for (let i = 0; i < 6; i++) put(g, ball(h * 0.07, 8, 6), paint('#fff7ef'), [px + Math.cos(i) * h * 0.34, h + h * 0.22, pz + Math.sin(i) * h * 0.34]);
        solid(walk, x + px, z + pz, h * 0.22);
      }
      const giant = plush('ours', '#c98d66', 3.4);
      giant.position.set(0, 0, -1.2);
      g.add(giant);
      solid(walk, x, z - 1.2, 1.3);
    } else if (zone.rank === 0) {
      // L'observatoire : sa coupole fendue, la grande lunette qui en sort, et les transats pour lever les yeux.
      const night = paint('#2b2f66', { rough: 0.7 }), brass = paint('#ffc531', { rough: 0.25, metal: 0.7 }), pale = paint('#f4efe6', { rough: 0.9 }), wood = paint('#9a6a3c', { rough: 0.9 }), deep = paint('#171a3c', { rough: 0.9 });
      put(g, cyl(4.3, 4.7, 0.16, 40), paint('#3b3f78', { rough: 0.95 }), [0, 0.06, 0]);
      put(g, ring(4.3, 0.07, 48), brass, [0, 0.15, 0]);
      // Au sol, une rose des vents semée d'étoiles.
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; put(g, cone(i % 2 ? 0.2 : 0.3, i % 2 ? 1 : 1.7, 4), i % 2 ? pale : brass, [Math.sin(a) * (i % 2 ? 1.1 : 1.5), 0.15, 0.9 + Math.cos(a) * (i % 2 ? 1.1 : 1.5)], [Math.PI / 2, a, 0, 'YXZ'], [1, 1, 0.12]); }
      for (let i = 0; i < 40; i++) { const a = i * 2.4, d = 0.7 + Math.sqrt(i / 40) * 3.3; put(g, ball(0.035 + (i % 3) * 0.015, 6, 4), glow('#fff1a8', 0.9, 2.4), [Math.cos(a) * d, 0.15, Math.sin(a) * d]); }
      const hut = group(g, 0, 0, -2.2);
      put(hut, cyl(1.55, 1.65, 1.9, 28), pale, [0, 1, 0]);
      for (const y of [0.2, 1.92]) put(hut, ring(1.62, 0.08, 32), brass, [0, y, 0]);
      put(hut, box(0.8, 1.4, 0.12, 0.05), wood, [0, 0.85, 1.58]);
      for (const s of [-1, 1]) { put(hut, cyl(0.27, 0.27, 0.1, 20), glow('#ffdf9a', 0.8, 2.4), [s * 1.02, 1.15, 1.22], [Math.PI / 2, 0, -s * 0.7]); }
      put(hut, new THREE.SphereGeometry(1.7, 30, 14, 0, Math.PI * 2, 0, Math.PI / 2), night, [0, 1.95, 0]);
      for (let i = 0; i < 9; i++) { const b = 0.12 + i * 0.155; put(hut, box(0.62, 0.05, 0.3, 0.01), deep, [0, 1.95 + Math.sin(b) * 1.7, Math.cos(b) * 1.7], [-b + Math.PI / 2, 0, 0]); }
      for (let i = 0; i < 46; i++) { const a = i * 2.39, b = 0.15 + (i % 9) * 0.14, x = Math.cos(a) * Math.cos(b), z = Math.sin(a) * Math.cos(b); if (z > 0.1 && Math.abs(x) < 0.3) continue; put(hut, ball(0.03 + (i % 3) * 0.014, 6, 5), glow('#fff1a8', 0.9, 2.6), [x * 1.71, 1.95 + Math.sin(b) * 1.71, z * 1.71]); }
      put(hut, cyl(0.3, 0.24, 2.2, 20), brass, [0, 3.35, 1.1], [0.72, 0, 0]);
      put(hut, cyl(0.35, 0.35, 0.16, 20), deep, [0, 4.14, 1.79], [0.72, 0, 0]);
      for (const [s, c] of [[-1, '#e2475f'], [1, '#3f7fd8']]) {
        const chair = group(g, s * 2.7, 0.14, 0.4, s * -0.5);
        put(chair, box(0.62, 0.08, 1.1, 0.03), paint(c), [0, 0.36, 0.25]);
        put(chair, box(0.62, 0.08, 1, 0.03), paint(c), [0, 0.6, -0.62], [0.55, 0, 0]);
        for (const x of [-0.3, 0.3]) for (const z of [-0.5, 0.65]) put(chair, cyl(0.03, 0.03, 0.4, 7), wood, [x, 0.18, z]);
      }
      solid(walk, x, z - 2.2, 1.75);
      for (const s of [-1, 1]) solid(walk, x + s * 2.7, z + 0.3, 0.6);
    } else {
      const gold = paint('#ffc531', { rough: 0.3, metal: 0.6 });
      put(g, box(3.2, 0.3, 2.4, 0.1), paint('#c0405a'), [0, 0.15, -0.6]);
      put(g, box(1.4, 0.35, 1.2, 0.1), gold, [0, 0.75, -0.8]);
      put(g, box(1.4, 2, 0.3, 0.14), gold, [0, 1.8, -1.35]);
      for (const s of [-0.8, 0.8]) put(g, box(0.3, 0.9, 1.2, 0.1), gold, [s, 0.75, -0.8]);
      for (let i = 0; i < 3; i++) put(g, cone(0.16, 0.4, 10), gold, [(i - 1) * 0.45, 3.05, -1.35]);
      block(walk, x, z - 0.9, 0.95, 0.7);
    }
  }

  enjoy(zone, guest) {
    const { confetti, wait, fireworks } = this.envie.game;
    const at = new THREE.Vector3(zone.x, 2.2, zone.z);
    const daily = (key, n, text) => {
      if (this.envie.game.fete().once(key)) {
        this.envie.give(n);
        this.envie.announce(`${text} + ${n} jetons`, true);
      } else this.envie.announce(text);
    };
    if (zone.rank === 1) {
      confetti.burst(at, 120, 4, 0.5, '#eaff9a');
      sound.star();
      daily('lucioles', 10, 'Les lucioles vous font une ronde.');
    } else if (zone.rank === 2) {
      zone.blow?.();
      sound.hiss(0.6, { freq: 900, q: 1, gain: 0.12, to: 2400 });
      daily('bulles', 10, 'Des bulles plein le ciel !');
    } else if (zone.rank === 3) {
      this.envie.game.fete().photo.want = true;
      sound.click();
    } else if (zone.rank === 0) {
      this.park.fete.playPlace(guest);
    } else {
      sound.cheer();
      confetti.burst(at, 200, 7, 0.8);
      for (let i = 0; i < 6; i++) wait(i * 300, () => fireworks.shell(new THREE.Vector3(zone.x + i - 3, 0, zone.z - 10), new THREE.Vector3(zone.x + (i - 3) * 2, 20, zone.z - 10), '#ffd23f', 'star'));
      daily('trône', 25, 'Longue vie à la Légende de la fête !');
    }
  }

  // ---------- 180. La parcelle que l'on agrandit ----------
  addParcel(key) {
    if (this.parcels.has(key) || !PLACES[key]) return;
    this.parcels.add(key);
    const { park, walk } = this;
    const [dx, dz] = PLACES[key];
    const size = { fontaine: 2.4, jardin: 2.6, manège: 3, statue: 1.4, kiosque: 2.6, arche: 2 }[key];
    const [x, z] = freeSpot(park, PLOT[0] + dx, PLOT[1] + dz, size, 60);
    const g = group(this.root, x, 0, z);
    mow(this.envie.game.scene, x, z, size, size);
    const stone = paint('#9c94ae', { rough: 0.95 }), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 });
    if (key === 'fontaine') {
      put(g, cyl(1.7, 1.9, 0.55, 28), stone, [0, 0.27, 0]);
      put(g, cyl(1.5, 1.5, 0.1, 28), paint('#5ac8ee', { rough: 0.2 }), [0, 0.52, 0]);
      put(g, cyl(0.2, 0.3, 1.3, 14), stone, [0, 1.1, 0]);
      const drops = instanced(new THREE.SphereGeometry(0.07, 6, 5), mat('#bfeaff', { glow: [0.4, 1.6] }), 60, { parent: g, cast: false });
      this.moving.push((time) => {
        for (let i = 0; i < 60; i++) {
          const a = (i % 10) * 0.628, t = (time * 0.7 + i / 60) % 1;
          setInstance(drops, i, Math.cos(a) * t * 1.3, 1.8 + t * 2 - t * t * 3.2, Math.sin(a) * t * 1.3);
        }
        drops.instanceMatrix.needsUpdate = true;
      });
      solid(walk, x, z, 1.95);
    } else if (key === 'jardin') {
      for (let i = 0; i < 70; i++) {
        const a = i * 2.39, r = Math.sqrt(i / 70) * 2.3;
        put(g, cyl(0.015, 0.015, 0.24, 5), paint('#3f8a4a'), [Math.cos(a) * r, 0.12, Math.sin(a) * r]);
        put(g, ball(0.085, 8, 6), paint(['#e2475f', '#ffd23f', '#fff7ef', '#9b7bff', '#ff7ab8'][i % 5]), [Math.cos(a) * r, 0.28, Math.sin(a) * r]);
      }
    } else if (key === 'manège') {
      put(g, cyl(2.3, 2.4, 0.3, 28), paint('#c0405a'), [0, 0.15, 0]);
      put(g, cyl(0.16, 0.16, 3, 10), gold, [0, 1.5, 0]);
      put(g, cone(2.6, 1.2, 28), paint('#ffb52e'), [0, 3.5, 0]);
      const turn = group(g);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const horse = group(turn, Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6, -a);
        put(horse, cyl(0.04, 0.04, 2.6, 8), gold, [0, 1.6, 0]);
        put(horse, box(0.3, 0.4, 0.8, 0.14), paint(['#fff7ef', '#8a5630', '#33294a', '#c98d66'][i]), [0, 1.1, 0]);
        put(horse, box(0.22, 0.5, 0.26, 0.1), paint(['#fff7ef', '#8a5630', '#33294a', '#c98d66'][i]), [0, 1.45, 0.42], [-0.4, 0, 0]);
        for (const [lx, lz] of [[-0.1, -0.28], [0.1, -0.28], [-0.1, 0.28], [0.1, 0.28]]) put(horse, cyl(0.035, 0.03, 0.5, 6), paint('#33294a'), [lx, 0.75, lz]);
      }
      this.moving.push((time) => (turn.rotation.y = time * 0.6));
      solid(walk, x, z, 2.45);
    } else if (key === 'statue') {
      put(g, box(1.3, 1, 1.3, 0.1), stone, [0, 0.5, 0]);
      put(g, cyl(0.26, 0.34, 1.1, 14), gold, [0, 1.55, 0]);
      put(g, ball(0.28), gold, [0, 2.36, 0]);
      put(g, cyl(0.07, 0.07, 0.9, 8), gold, [0.34, 2.1, 0], [0, 0, -0.7]);
      put(g, ball(0.16), glow('#fff1a8', 0.6, 1.8), [0.66, 2.5, 0]);
      put(g, cyl(0.34, 0.34, 0.08, 18), paint('#33294a'), [0, 2.62, 0]);
      solid(walk, x, z, 0.95);
    } else if (key === 'kiosque') {
      put(g, cyl(2.1, 2.2, 0.16, 8), paint('#d9c3a0'), [0, 0.08, 0]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        put(g, cyl(0.07, 0.07, 2.8, 8), paint('#fff7ef'), [Math.cos(a) * 1.9, 1.5, Math.sin(a) * 1.9]);
        solid(walk, x + Math.cos(a) * 1.9, z + Math.sin(a) * 1.9, 0.2);
      }
      put(g, cone(2.6, 1.1, 8), paint('#2f9a7a'), [0, 3.45, 0]);
      put(g, ball(0.2), gold, [0, 4.1, 0]);
      for (const s of [-0.5, 0.5]) put(g, cyl(0.3, 0.3, 0.5, 14), paint('#e2475f'), [s, 0.45, -0.5]);
      solid(walk, x, z - 0.5, 0.9);
    } else {
      for (const s of [-1.6, 1.6]) {
        put(g, cyl(0.1, 0.12, 3, 10), paint('#c0405a'), [s, 1.5, 0]);
        solid(walk, x + s, z, 0.24);
      }
      put(g, new THREE.TorusGeometry(1.6, 0.08, 8, 28, Math.PI), paint('#c0405a'), [0, 3, 0]);
      for (let i = 1; i < 8; i++) {
        const a = (i / 8) * Math.PI;
        put(g, ball(0.18, 10, 8), glow(['#ffd27a', '#ff9ac0'][i % 2], 0.7, 2), [Math.cos(a) * 1.6, 2.75 + Math.sin(a) * 1.6, 0], undefined, [1, 1.3, 1]);
      }
    }
    applyStyle(g);
  }

  // ---------- 161. La chambre des trophées ----------
  buildRoom() {
    const { park, walk } = this;
    const [x, z] = freeSpot(park, -15, 48, 4.2, 60);
    const ry = Math.atan2(-x, -z), g = group(this.root, x, 0, z, ry);
    // Les obstacles sont posés en ronds : la chambre tourne vers la place.
    const local = (lx, lz) => [x + Math.cos(ry) * lx + Math.sin(ry) * lz, z - Math.sin(ry) * lx + Math.cos(ry) * lz];
    for (let lx = -2.6; lx <= 2.61; lx += 0.45) solid(walk, ...local(lx, -1.6), 0.3);
    for (let lz = -1.6; lz <= 1.01; lz += 0.45) for (const lx of [-2.6, 2.6]) solid(walk, ...local(lx, lz), 0.3);
    this.roomAt = { x, z, ry, g, inside: group(g), mats: {} };
    mow(this.envie.game.scene, x, z, 3, 3);
    const plate = board('Chambre des trophées', '#e2475f', 4.6, 0.85);
    plate.position.set(0, 3.55, 1.05);
    g.add(plate);
    const front = local(0, 2.6);
    addSpot(park, front[0], front[1], 'Visiter la chambre des trophées', 'Décorer', () => this.room());
  }

  drawRoom() {
    const { inside } = this.roomAt;
    inside.traverse((o) => o.geometry?.dispose());
    inside.clear();
    const data = this.envie.data;
    const wall = paint(data.equip.mur ?? ROOM.mur.options[0][0], { rough: 0.9 });
    const carpet = paint(data.equip.sol ?? ROOM.sol.options[0][0], { rough: 1 });
    const bulb = glow(data.equip.lumière ?? ROOM.lumière.options[0][0], 0.8, 2.2);
    const wood = paint('#9a6a3c', { rough: 0.9 }), gold = paint('#ffc531', { rough: 0.3, metal: 0.6 });
    put(inside, box(5.4, 0.12, 3.4, 0.04), carpet, [0, 0.06, -0.2]);
    put(inside, box(5.4, 3, 0.18, 0.05), wall, [0, 1.56, -1.75]);
    for (const s of [-1, 1]) put(inside, box(0.18, 3, 3, 0.05), wall, [s * 2.7, 1.56, -0.3]);
    put(inside, box(5.8, 0.14, 3.6, 0.05), paint('#c0405a'), [0, 3.14, -0.2]);
    for (let i = 0; i < 15; i++) put(inside, ball(0.07, 8, 6), bulb, [-2.55 + i * 0.364, 2.95 - Math.abs(Math.sin(i * 0.9)) * 0.1, 1.25]);
    for (const y of [1.25, 2.1]) put(inside, box(5.1, 0.07, 0.42, 0.02), wood, [0, y, -1.45]);
    // Les coupes des trophées.
    Object.keys(data.trophies).slice(0, 18).forEach((id, i) => {
      const x = -2.35 + (i % 9) * 0.58, y = i < 9 ? 2.14 : 1.29;
      put(inside, cyl(0.04, 0.08, 0.1, 10), gold, [x, y + 0.05, -1.45]);
      put(inside, cyl(0.11, 0.05, 0.18, 12), gold, [x, y + 0.19, -1.45]);
      for (const s of [-1, 1]) put(inside, new THREE.TorusGeometry(0.05, 0.012, 6, 14), gold, [x + s * 0.12, y + 0.2, -1.45]);
    });
    // Un ruban par première fois (182).
    Object.keys(data.firsts).slice(0, 24).forEach((id, i) => {
      const x = -2.3 + (i % 12) * 0.42, y = i < 12 ? 2.72 : 2.45;
      put(inside, cyl(0.1, 0.1, 0.03, 14), paint(['#e2475f', '#3f7fd8', '#2fbf6a', '#ffb52e'][i % 4]), [x, y, -1.64], [Math.PI / 2, 0, 0]);
      put(inside, box(0.07, 0.16, 0.02, 0.008), paint('#fff7ef'), [x, y - 0.14, -1.64]);
    });
    // Les badges, en médaillons sur le mur de gauche.
    BADGES.forEach(([key], i) => {
      const level = data.badges[key] ?? 0;
      if (!level) return;
      const metal = paint(['#c98d66', '#cfd6e0', '#ffc531'][level - 1], { rough: 0.25, metal: 0.8 });
      put(inside, cyl(0.16, 0.16, 0.04, 18), metal, [-2.58, 1.2 + (i % 2) * 0.55, -0.9 + Math.floor(i / 2) * 0.5], [0, 0, Math.PI / 2]);
    });
    // Les peluches : les rares d'abord, puis les dernières gagnées, les géantes au sol (162).
    const { stands } = this.envie.game;
    const giants = stands.prizes.filter((p) => p.giant).slice(-3);
    giants.forEach((p, i) => {
      const toy = prize(p.kind, p.color, 1.25);
      toy.position.set(-1.7 + i * 1.7, 0.1, -0.7);
      inside.add(toy);
    });
    const rest = [...(data.rare ?? []).slice(-6), ...stands.prizes.filter((p) => !p.giant).slice(-4)];
    rest.slice(0, 10).forEach((p, i) => {
      const toy = prize(p.kind, p.color, 0.4);
      toy.position.set(2.45, i < 5 ? 0.1 : 1.0, -0.9 + (i % 5) * 0.42);
      toy.rotation.y = -Math.PI / 2;
      inside.add(toy);
    });
    applyStyle(inside);
    this.roomDirty = false;
  }

  refreshRoom() { this.roomDirty = true; }

  room() {
    const data = this.envie.data;
    const box_ = node('div', 'envie-liste');
    box_.append(node('p', 'note', `${Object.keys(data.trophies).length} trophées sur ${TROPHIES.length}, ${Object.keys(data.firsts).length} rubans sur ${Object.keys(FIRSTS).length}, ${this.envie.game.stands.prizes.length} peluches.`));
    const items = Object.entries(ROOM).map(([slot, def]) => {
      const current = data.equip[slot] ?? def.options[0][0];
      const at = def.options.findIndex(([v]) => v === current);
      const next = def.options[(at + 1) % def.options.length];
      return { label: `${def.name} : ${def.options[Math.max(0, at)][1]}`, sub: `Appuyer pour ${next[1]}`, run: () => { this.envie.equip(slot, next[0]); this.drawRoom(); this.room(); } };
    });
    items.push(this.envie.back(() => this.envie.trophies()));
    this.envie.show('Chambre des trophées', 'Vos lots décorent la pièce ; choisissez ses couleurs.', items, box_);
  }

  // ---------- 185 et 186. La carte qui se complète ----------
  visit() {
    let added = false;
    for (const p of this.envie.game.players) {
      const { x, z } = p.walk.pos;
      if (p.walk.course) continue;
      const i = Math.floor((x + 210) / CELL), j = Math.floor((z + 210) / CELL);
      for (let a = i - 1; a <= i + 1; a++) {
        for (let b = j - 1; b <= j + 1; b++) {
          const key = a * 100 + b;
          if (!this.seen.has(key)) (this.seen.add(key), (added = true));
        }
      }
    }
    if (!added) return;
    this.envie.data.seen = [...this.seen];
    this.envie.touch();
    const here = quartierAt(this.walk.pos.x, this.walk.pos.z);
    if (here && this.share(here) >= 1 && !(this.envie.data.explored ??= {})[here.id]) {
      this.envie.data.explored[here.id] = true;
      this.envie.give(20);
      this.envie.announce(`${here.name} : quartier entièrement découvert ! + 20 jetons`, true);
    }
  }

  share(q) {
    let total = 0, got = 0;
    for (let a = 0; a < 42; a++) {
      for (let b = 0; b < 42; b++) {
        const x = a * CELL - 205, z = b * CELL - 205;
        const inside = q.r ? Math.hypot(x - q.x, z - q.z) <= q.r : Math.abs(x - q.x) <= q.w / 2 && Math.abs(z - q.z) <= q.d / 2;
        if (!inside) continue;
        total++;
        if (this.seen.has(a * 100 + b)) got++;
      }
    }
    // Une part de chaque quartier est occupée par les décors : les deux tiers suffisent.
    return total ? Math.min(1, got / (total * 0.66)) : 0;
  }

  map() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 420;
    canvas.className = 'envie-carte';
    const c = canvas.getContext('2d');
    const at = (x, z) => [x + 210, z + 210];
    c.fillStyle = '#241d38';
    c.fillRect(0, 0, 420, 420);
    for (const key of this.seen) {
      const a = Math.floor(key / 100), b = key % 100;
      const x = a * CELL - 210, z = b * CELL - 210;
      const q = quartierAt(x + 5, z + 5);
      c.fillStyle = q ? q.color : '#8fbf6a';
      c.globalAlpha = 0.72;
      c.fillRect(...at(x, z), CELL + 0.5, CELL + 0.5);
    }
    c.globalAlpha = 1;
    c.font = '600 9px sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#fff';
    for (const q of QUARTIERS) if (this.share(q) > 0.25) c.fillText(q.name, ...at(q.x, q.z));
    this.walk.starList.forEach((s) => {
      if (!s.got || s.m.position.z > 1000) return;
      c.fillStyle = '#ffd23f';
      c.fillRect(...at(s.m.position.x - 1.5, s.m.position.z - 1.5), 3, 3);
    });
    if (!this.walk.course) {
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(...at(this.walk.pos.x, this.walk.pos.z), 4.5, 0, Math.PI * 2);
      c.fill();
    }
    const list = node('div', 'envie-liste');
    list.append(canvas, node('p', 'note', `Étoiles trouvées : ${this.walk.stars} sur ${this.walk.starList.length}.`));
    for (const q of QUARTIERS) list.append(gauge(q.name, Math.round(this.share(q) * 100), 100));
    this.envie.show('Carte des découvertes', 'Elle se dessine à mesure que vous explorez, et se souvient de vos visites.', [this.envie.back()], list);
  }

  // ---------- Chaque image ----------
  update(dt, time) {
    const { app, walk, players } = this.envie.game;
    if (app.mode !== 'walk') return;
    for (const run of this.moving) run(time, dt);
    const lit = this.lit;
    this.beams.visible = lit && (app.dusk > 0.35);
    if (lit) this.beams.rotation.y = time * 0.5;
    if ((this.slow -= dt) > 0) return;
    this.slow = 0.6;
    if (this.roomDirty) this.drawRoom();
    this.visit();
    // Les étoiles lointaines ne sont pas dessinées.
    for (const s of this.hidden) {
      if (s.got) continue;
      const p = s.m.position;
      s.m.visible = players.some((q) => Math.hypot(p.x - q.walk.pos.x, p.z - q.walk.pos.z) < 90);
    }
  }
}
