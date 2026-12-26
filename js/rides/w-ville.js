// Ville de nuit : départ sur les toits, gratte-ciel, pont suspendu, néons, grande roue et feux d'artifice.
import { THREE, mat, mesh, canvasTexture, RoundedBoxGeometry } from '../core.js';
import { Fireworks } from '../effects.js';
import { ville } from './tracks.js';

const GROUND = 2;
const BLOCK = 44;            // pas du quadrillage des rues
const RIVER = [226, 302];    // la rivière, en travers de la ville

export default {
  id: 'ville',
  name: 'La Ville de nuit',
  about: 'Départ sur les toits, gratte-ciel, pont suspendu, néons et grand feu d’artifice.',
  track: ville,
  theme: {
    seed: 71, rail: '#ff3ea5', spine: '#3a3f7a', realRail: '#d8277f', realSpine: '#272c4a', accent: '#6a3ad8',
    arch: 'neon', train: 'bolide', trail: 'neon', beads: ['#ff3ea5', '#3ee8ff', '#ffe04d'],
    cars: ['#6a3ad8', '#ff3ea5', '#1fc4d8', '#ff3ea5', '#6a3ad8'], real: { paint: '#6a3ad8', accent: '#3ee8ff' },
  },
  look: {
    top: '#060a1e', hor: '#3a2268', bot: '#1a1034', sun: '#cdd8ff', dir: [-0.45, 0.5, -0.6], sunI: 1.9,
    hs: '#96a4ee', hg: '#8a4a78', hi: 1.7, fog: '#22164a', near: 90, far: 600, env: 0.75, exposure: 1.05, bloom: 0.75,
    stars: 0.8, clouds: 0.12, glow: 1, sunSize: 0.0007,
  },
  zones: [
    { mark: 'roofs', name: 'Sur les toits' }, { mark: 'towers', name: 'Entre les gratte-ciel' }, { mark: 'bridge', name: 'Le pont suspendu' },
    { mark: 'neons', name: 'Le quartier des néons' }, { mark: 'show', name: 'Le grand feu d’artifice' },
  ],
  ambience: { wind: 0.025, birds: false },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const end = w.track.length;
    const M = (n, plus = 0) => w.mark(n, plus);
    w.ground = () => GROUND;

    const xs = w.track.P.map((p) => p.x), zs = w.track.P.map((p) => p.z);
    const x0 = Math.floor((Math.min(...xs) - 190) / BLOCK), x1 = Math.ceil((Math.max(...xs) + 190) / BLOCK);
    const z0 = Math.floor((Math.min(...zs) - 190) / BLOCK), z1 = Math.ceil((Math.max(...zs) + 190) / BLOCK);

    // ---------- Les rues ----------
    const street = (glow) => canvasTexture(512, 512, (g, W) => {
      const m = W / BLOCK;
      g.fillStyle = glow ? '#000' : '#15141f';
      g.fillRect(0, 0, W, W);
      if (!glow) {
        g.fillStyle = '#3a3648';
        g.fillRect(5 * m, 5 * m, W - 10 * m, W - 10 * m);
        g.fillStyle = '#201e2c';
        g.fillRect(7 * m, 7 * m, W - 14 * m, W - 14 * m);
      }
      g.fillStyle = glow ? '#7a5a10' : '#c8a23a';
      for (let k = 6 * m; k < W - 6 * m; k += 4 * m) {
        for (const [x, y, a, b] of [[k, 0, 2 * m, 2], [k, W - 2, 2 * m, 2], [0, k, 2, 2 * m], [W - 2, k, 2, 2 * m]]) g.fillRect(x, y, a, b);
      }
      g.fillStyle = glow ? '#555a6a' : '#b8bccc';
      for (let k = -3; k <= 3; k += 1.2) {
        for (const [x, y, a, b] of [[k * m, 5.2 * m, 0.6 * m, 2.4 * m], [5.2 * m, k * m, 2.4 * m, 0.6 * m]]) {
          g.fillRect(x, y, a, b);
          g.fillRect(W + x, y, a, b);
          g.fillRect(x, W + y, a, b);
        }
      }
      for (const [x, y] of [[5.6, 5.6], [BLOCK - 5.6, 5.6], [5.6, BLOCK - 5.6], [BLOCK - 5.6, BLOCK - 5.6], [BLOCK / 2, 5.6], [BLOCK / 2, BLOCK - 5.6], [5.6, BLOCK / 2], [BLOCK - 5.6, BLOCK / 2]]) {
        const grad = g.createRadialGradient(x * m, y * m, 0, x * m, y * m, 7 * m);
        grad.addColorStop(0, glow ? 'rgba(255,176,80,0.75)' : 'rgba(255,190,110,0.4)');
        grad.addColorStop(1, 'rgba(255,160,70,0)');
        g.fillStyle = grad;
        g.fillRect((x - 7) * m, (y - 7) * m, 14 * m, 14 * m);
      }
    }, [1, 1]);
    const roadMat = new THREE.MeshStandardMaterial({ map: street(false), emissiveMap: street(true), emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.55, metalness: 0.15 });
    const slab = (ax, bx, az, bz) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([ax, GROUND, az, bx, GROUND, az, ax, GROUND, bz, bx, GROUND, bz], 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([ax, az, bx, az, ax, bz, bx, bz].map((v) => v / BLOCK), 2));
      g.setIndex([0, 2, 1, 1, 2, 3]);
      const road = new THREE.Mesh(g, roadMat);
      road.receiveShadow = true;
      w.add(road);
    };
    const edge = [x0 * BLOCK - 300, x1 * BLOCK + 300];
    slab(edge[0], edge[1], z0 * BLOCK - 300, RIVER[0]);
    slab(edge[0], edge[1], RIVER[1], z1 * BLOCK + 300);

    // ---------- Les immeubles ----------
    const facade = (wall, frame, lights, lit, seed) => {
      let r = seed;
      const random = () => (r = (r * 16807) % 2147483647) / 2147483647;
      const cells = [];
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) cells.push({ x, y, on: random() < lit, c: lights[Math.floor(random() * lights.length)], k: 0.45 + random() * 0.55 });
      const draw = (glow) => canvasTexture(256, 256, (g) => {
        g.fillStyle = glow ? '#000' : wall;
        g.fillRect(0, 0, 256, 256);
        for (const c of cells) {
          g.fillStyle = glow ? '#000' : frame;
          g.fillRect(c.x * 32 + 5, c.y * 32 + 6, 22, 21);
          if (!c.on) continue;
          g.globalAlpha = glow ? c.k : 1;
          g.fillStyle = c.c;
          g.fillRect(c.x * 32 + 7, c.y * 32 + 8, 18, 17);
          g.globalAlpha = 1;
          g.fillStyle = glow ? '#000' : frame;
          g.fillRect(c.x * 32 + 15, c.y * 32 + 8, 2, 17);
        }
      }, [1, 1]);
      return new THREE.MeshStandardMaterial({ map: draw(false), emissiveMap: draw(true), emissive: '#ffffff', emissiveIntensity: 1.25, roughness: 0.45, metalness: 0.35 });
    };
    const styles = [
      facade('#1c2a52', '#0c1430', ['#ffe2a8', '#fff2d0', '#a8d8ff'], 0.42, 11),
      facade('#4a2a38', '#1c1018', ['#ffc878', '#ffdca0', '#ff9a6a'], 0.5, 23),
      facade('#363250', '#14121f', ['#e8f0ff', '#bcd4ff', '#ffe8b8'], 0.34, 37),
      facade('#143a44', '#081a20', ['#8affee', '#d8fff8', '#ffe2a8'], 0.4, 53),
    ];
    const SIZES = [[11, 13, 11], [14, 21, 12], [10, 30, 14], [15, 40, 15], [12, 56, 12], [17, 74, 17]];
    const boxes = SIZES.map(([bw, h, d]) => {
      const g = new THREE.BoxGeometry(bw, h, d).translate(0, h / 2, 0);
      g.clearGroups();
      const uv = g.attributes.uv;
      for (let face = 0; face < 6; face++) {
        for (let v = face * 4; v < face * 4 + 4; v++) {
          if (face === 2 || face === 3) uv.setXY(v, 0.004, 0.004);
          else uv.setXY(v, uv.getX(v) * ((face < 2 ? d : bw) / 17.6), uv.getY(v) * (h / 24));
        }
      }
      return g;
    });

    // Les deux gares sont posées sur le toit d'un grand immeuble.
    const reserved = [];
    for (const [a, b] of [[1, 15], [end - 17, end - 3]]) {
      const p = w.at(a).p.clone(), q = w.at(b).p.clone();
      const x = (p.x + q.x) / 2, z = (p.z + q.z) / 2, top = (p.y + q.y) / 2 - 3.05;
      const yaw = Math.atan2(q.x - p.x, q.z - p.z);
      const g = new THREE.BoxGeometry(13, top - GROUND, 24).translate(0, (top - GROUND) / 2, 0);
      g.clearGroups();
      const uv = g.attributes.uv;
      for (let face = 0; face < 6; face++) for (let v = face * 4; v < face * 4 + 4; v++) {
        if (face === 2 || face === 3) uv.setXY(v, 0.004, 0.004);
        else uv.setXY(v, uv.getX(v) * ((face < 2 ? 24 : 13) / 17.6), uv.getY(v) * ((top - GROUND) / 24));
      }
      const tower = new THREE.Mesh(g, styles[1]);
      tower.position.set(x, GROUND, z);
      tower.rotation.y = yaw;
      w.add(tower);
      reserved.push([x, z, 17]);
    }

    const lots = styles.map(() => SIZES.map(() => []));
    const roofs = [], beacons = [], near = [];
    const free = (x, z, r) => !reserved.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar + r);
    const build = (x, z, max) => {
      const fits = SIZES.map((s, i) => i).filter((i) => SIZES[i][0] <= max && SIZES[i][2] <= max);
      if (!fits.length) return;
      const turned = w.random() < 0.5;
      const half = Math.hypot(SIZES[fits[0]][0], SIZES[fits[0]][2]) / 2;
      // Sous la voie, l'immeuble reste plus bas qu'elle.
      const low = w.nearestFlat(x, z, half + 6);
      const room = low === null ? 90 : low - GROUND - 3.5;
      const around = w.nearestFlat(x, z, 70);
      const ok = fits.filter((i) => SIZES[i][1] <= room && Math.hypot(SIZES[i][0], SIZES[i][2]) / 2 <= half + 3 && (around !== null || i < 4 || w.random() < 0.3));
      if (!ok.length) return;
      const i = low === null && around !== null ? ok[Math.floor(Math.pow(w.random(), 0.55) * ok.length)] : ok[Math.floor(Math.pow(w.random(), low === null ? 1.4 : 0.6) * ok.length)];
      const [bw, h, d] = SIZES[i];
      if (!free(x, z, Math.max(bw, d) / 2)) return;
      const style = Math.floor(w.random() * styles.length);
      lots[style][i].push({ x, y: GROUND, z, ry: turned ? Math.PI / 2 : 0 });
      const top = GROUND + h;
      const lot = { x, z, top, w: turned ? d : bw, d: turned ? bw : d, h };
      if (around !== null) near.push(lot);
      for (let k = 0; k < 3; k++) roofs.push({ x: x + rr(-bw, bw) * 0.3, y: top + 0.6, z: z + rr(-d, d) * 0.3, sx: rr(1, 3), sy: rr(0.8, 1.8), sz: rr(1, 3) });
      if (h >= 40 && (low === null || top + 9 < low)) beacons.push(lot);
    };
    for (let i = x0; i < x1; i++) {
      for (let j = z0; j < z1; j++) {
        const cz = (j + 0.5) * BLOCK;
        if (cz > RIVER[0] - 12 && cz < RIVER[1] + 12) continue;
        const cx = (i + 0.5) * BLOCK;
        if (w.random() < 0.28) build(cx, cz, 30);
        else for (const dx of [-8.4, 8.4]) for (const dz of [-8.4, 8.4]) build(cx + dx, cz + dz, 15);
      }
    }
    styles.forEach((material, s) => boxes.forEach((geo, i) => w.scatter(geo, material, lots[s][i], { cast: false, receive: false, sector: 420 })));
    w.scatter(new THREE.BoxGeometry(1, 1, 1), mat('#3a3858', { rough: 0.6, metal: 0.5 }), roofs, { cast: false, sector: 420 });
    // Liserés lumineux au sommet des immeubles proches.
    const trims = ['#ff3ea5', '#3ee8ff', '#ffd23f', '#9a6bff'];
    const crown = new THREE.BoxGeometry(1, 0.22, 1);
    trims.forEach((color, k) => {
      const lines = near.filter((_, i) => i % 7 === k).flatMap((l) => [
        { x: l.x, y: l.top, z: l.z - l.d / 2, sx: l.w, sz: 0.25 }, { x: l.x, y: l.top, z: l.z + l.d / 2, sx: l.w, sz: 0.25 },
        { x: l.x - l.w / 2, y: l.top, z: l.z, sx: 0.25, sz: l.d }, { x: l.x + l.w / 2, y: l.top, z: l.z, sx: 0.25, sz: l.d },
      ]);
      w.scatter(crown, mat(color, { glow: [1.6, 2.2] }), lines, { cast: false, receive: false, sector: 420 });
    });
    // Balises rouges des antennes.
    for (const l of beacons) mesh(new THREE.CylinderGeometry(0.1, 0.18, 8, 6), mat('#4a4c6a', { metal: 0.6 }), { parent: w.scene, pos: [l.x, l.top + 4, l.z], cast: false });
    const reds = w.billboards(beacons.map((l) => ({ x: l.x, y: l.top + 8.2, z: l.z, w: 3, h: 3 })), { color: '#ff5a5a', shade: '#ff2020', opacity: 0.9, additive: true, fog: false });
    w.animate((dt, time) => (reds.material.uniforms.opacity.value = Math.sin(time * 2.6) > 0 ? 0.95 : 0.2));

    // ---------- Enseignes au néon ----------
    const neonSign = (text, color, vertical) => {
      const tex = canvasTexture(vertical ? 128 : 512, vertical ? 512 : 128, (g, W, H) => {
        g.fillStyle = 'rgba(14,8,34,0.85)';
        g.fillRect(0, 0, W, H);
        g.strokeStyle = color;
        g.lineWidth = 6;
        g.shadowColor = color;
        g.shadowBlur = 18;
        g.strokeRect(10, 10, W - 20, H - 20);
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.font = `800 ${vertical ? 66 : 72}px "Baloo 2", "Trebuchet MS", sans-serif`;
        for (let pass = 0; pass < 2; pass++) {
          g.shadowBlur = pass ? 6 : 26;
          if (!vertical) g.fillText(text, W / 2, H / 2 + 4, W - 60);
          else [...text].forEach((c, i) => g.fillText(c, W / 2, 52 + (i * (H - 100)) / Math.max(1, text.length - 1)));
        }
      });
      return new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, toneMapped: false, color: '#d8d8d8' });
    };
    const words = ['HÔTEL', 'CINÉMA', 'CAFÉ', 'TOURBILLON', 'JAZZ CLUB', 'MANÈGE', 'GLACES', 'THÉÂTRE', 'KARAOKÉ', 'RAMEN', 'LUNA', 'DISCO'];
    const signs = words.map((t, i) => neonSign(t, trims[i % trims.length], false));
    const tall = words.filter((t) => t.length <= 7).map((t, i) => neonSign(t, trims[(i + 2) % trims.length], true));
    let count = 0;
    const panelGeo = new THREE.PlaneGeometry(1, 1);
    for (const l of near) {
      if (count > 120) break;
      if (w.random() > 0.45) continue;
      const low = w.nearestFlat(l.x, l.z, 60);
      if (low === null) continue;
      // La face tournée vers la voie.
      let best = null, bd = Infinity;
      for (let s = 0; s < end; s += 24) {
        const p = w.at(s, w.tmp2).p;
        const d = (p.x - l.x) ** 2 + (p.z - l.z) ** 2;
        if (d < bd) (bd = d), (best = p.clone());
      }
      const alongX = Math.abs(best.x - l.x) > Math.abs(best.z - l.z);
      const dir = Math.sign((alongX ? best.x - l.x : best.z - l.z) || 1);
      const vertical = w.random() < 0.35 && l.h > 18;
      const sw = vertical ? 2.4 : Math.min(10, (alongX ? l.d : l.w) - 1), sh = vertical ? 9.6 : sw / 4;
      const y = Math.max(GROUND + sh / 2 + 3, Math.min(l.top - sh / 2 - 1, best.y - 3 + rr(-6, 3)));
      const sign = new THREE.Mesh(panelGeo, vertical ? w.pick(tall) : signs[count % signs.length]);
      sign.scale.set(sw, sh, 1);
      sign.position.set(alongX ? l.x + dir * (l.w / 2 + 0.2) : l.x, y, alongX ? l.z : l.z + dir * (l.d / 2 + 0.2));
      sign.rotation.y = alongX ? (dir * Math.PI) / 2 : dir > 0 ? 0 : Math.PI;
      w.add(sign);
      count++;
    }

    // Grands écrans animés.
    const screen = document.createElement('canvas');
    screen.width = 256;
    screen.height = 144;
    const pen = screen.getContext('2d');
    const film = new THREE.CanvasTexture(screen);
    film.colorSpace = THREE.SRGBColorSpace;
    const screenMat = new THREE.MeshBasicMaterial({ map: film, toneMapped: false, side: THREE.DoubleSide });
    let frameT = 0;
    const paintScreen = (t) => {
      const g = pen.createLinearGradient(0, 0, 256, 144);
      for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, `hsl(${(t * 40 + i * 62) % 360},85%,48%)`);
      pen.fillStyle = g;
      pen.fillRect(0, 0, 256, 144);
      pen.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 9; i++) {
        pen.beginPath();
        pen.arc(((i * 61 + t * 30) % 300) - 20, 72 + Math.sin(t * 1.7 + i) * 52, 6 + (i % 3) * 7, 0, Math.PI * 2);
        pen.fill();
      }
      pen.fillStyle = '#fff';
      pen.font = '800 30px "Baloo 2", "Trebuchet MS", sans-serif';
      pen.textAlign = 'center';
      pen.fillText('PARC', 128, 62);
      pen.fillText('TOURBILLON', 128, 98);
      film.needsUpdate = true;
    };
    paintScreen(0);
    w.animate((dt, time) => {
      frameT -= dt;
      if (frameT > 0) return;
      frameT = 0.12;
      paintScreen(time);
    });
    for (const [mark, plus, side] of [['towers', 40, 24], ['neons', 20, -26], ['neons', 230, 24], ['show', 40, -30]]) {
      const p = w.away(M(mark, plus), side, 0, 20);
      const face = w.at(M(mark, plus) - 50).p;
      const board = new THREE.Group();
      board.position.set(p.x, p.y + 2, p.z);
      board.rotation.y = Math.atan2(face.x - p.x, face.z - p.z);
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(17, 9.6), screenMat);
      panel.position.z = 0.35;
      board.add(panel);
      mesh(new RoundedBoxGeometry(18, 10.6, 0.5, 2, 0.2), mat('#1c1a30', { metal: 0.6 }), { parent: board, pos: [0, 0, 0] });
      for (const x of [-5, 5]) mesh(new THREE.CylinderGeometry(0.3, 0.3, p.y - GROUND, 8), mat('#2a2848', { metal: 0.6 }), { parent: board, pos: [x, -5 - (p.y - GROUND) / 2 + 3, -0.3] });
      w.add(board);
      board.userData.sight = 'Écran géant';
    }

    // ---------- La rivière et le pont suspendu ----------
    const water = new THREE.Mesh(new THREE.PlaneGeometry(edge[1] - edge[0], RIVER[1] - RIVER[0]).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#141c4a', roughness: 0.16, metalness: 0.85 }));
    water.position.set((edge[0] + edge[1]) / 2, 0.4, (RIVER[0] + RIVER[1]) / 2);
    w.add(water);
    const stone = mat('#5a5470', { realColor: '#4a4658', rough: 0.9 });
    for (const z of RIVER) mesh(new THREE.BoxGeometry(edge[1] - edge[0], 2.4, 1.4), stone, { parent: w.scene, pos: [(edge[0] + edge[1]) / 2, 1, z], cast: false });
    const quay = [];
    for (let x = x0 * BLOCK; x <= x1 * BLOCK; x += 9) for (const z of RIVER) quay.push({ x, y: 4.6, z, w: 2.4, h: 2.4 });
    w.billboards(quay, { color: '#ffe0a0', shade: '#ffa040', opacity: 0.85, additive: true });
    // Reflets qui ondulent sur l'eau.
    const glints = [];
    for (let i = 0; i < 260; i++) {
      const bank = w.random() < 0.5;
      const length = rr(5, 20);
      glints.push({ x: rr(x0 * BLOCK, x1 * BLOCK), z: bank ? RIVER[0] + 1 + length / 2 : RIVER[1] - 1 - length / 2, length, width: rr(0.25, 0.9), ph: rr(0, 6.3), c: w.pick(['#ffb050', '#ff3ea5', '#3ee8ff', '#ffe2a8', '#9a6bff']) });
    }
    const shine = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }), glints.length);
    shine.frustumCulled = false;
    w.add(shine);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    glints.forEach((k, i) => shine.setColorAt(i, tint.set(k.c)));
    w.animate((dt, time) => {
      glints.forEach((k, i) => {
        dummy.position.set(k.x + Math.sin(time * 1.3 + k.ph) * 0.5, 0.45, k.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(k.width * (1 + Math.sin(time * 3 + k.ph) * 0.45), 1, k.length);
        dummy.updateMatrix();
        shine.setMatrixAt(i, dummy.matrix);
      });
      shine.instanceMatrix.needsUpdate = true;
    });

    const crossing = w.at(M('bridge', 80)).p.clone();
    const bx = crossing.x, deck = crossing.y - 4;
    const steel = mat('#d83a6a', { realColor: '#a82a50', rough: 0.4, metal: 0.6 });
    const cableMat = mat('#3ee8ff', { glow: [1.8, 2.4] });
    const span = [RIVER[0] - 14, RIVER[1] + 14], pylons = [RIVER[0] + 12, RIVER[1] - 12];
    mesh(new THREE.BoxGeometry(15, 1.1, span[1] - span[0]), mat('#3a3658', { metal: 0.4 }), { parent: w.scene, pos: [bx, deck, (span[0] + span[1]) / 2] });
    for (const z of pylons) {
      for (const x of [-8.2, 8.2]) mesh(new RoundedBoxGeometry(1.7, deck + 30, 2.2, 2, 0.3), steel, { parent: w.scene, pos: [bx + x, (deck + 30) / 2, z] });
      for (const y of [deck - 1.6, deck + 22, deck + 28]) mesh(new THREE.BoxGeometry(17.4, 1.2, 1.4), steel, { parent: w.scene, pos: [bx, y, z] });
    }
    for (const x of [-8.2, 8.2]) {
      const top = deck + 30;
      const mid = (pylons[0] + pylons[1]) / 2;
      const hang = (z) => {
        if (z < pylons[0]) return THREE.MathUtils.lerp(deck, top, Math.pow((z - span[0]) / (pylons[0] - span[0]), 1.6));
        if (z > pylons[1]) return THREE.MathUtils.lerp(deck, top, Math.pow((span[1] - z) / (span[1] - pylons[1]), 1.6));
        return deck + 6 + (top - deck - 6) * Math.pow((z - mid) / (mid - pylons[0]), 2);
      };
      const line = [];
      for (let z = span[0]; z <= span[1] + 0.01; z += 2) line.push(new THREE.Vector3(bx + x, hang(z), z));
      w.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), line.length * 2, 0.24, 6), cableMat, { cast: false });
      for (let z = span[0] + 4; z < span[1]; z += 4) {
        const h = hang(z) - deck;
        if (h > 0.6) mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 5), steel, { parent: w.scene, pos: [bx + x, deck + h / 2, z], cast: false });
      }
    }
    // Péniches éclairées.
    const barges = [];
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      mesh(new RoundedBoxGeometry(14, 1.6, 4.6, 3, 0.7), mat(w.pick(['#e8e4f4', '#6a3ad8', '#1f8a9a']), { rough: 0.6 }), { parent: g, pos: [0, 0.8, 0] });
      mesh(new RoundedBoxGeometry(8, 1.8, 3.6, 2, 0.4), mat('#2a2848', { metal: 0.5 }), { parent: g, pos: [-0.6, 2.4, 0] });
      for (const z of [-1.82, 1.82]) mesh(new THREE.BoxGeometry(7.2, 0.7, 0.05), mat('#ffd890', { glow: [1.6, 2.4] }), { parent: g, pos: [-0.6, 2.5, z], cast: false });
      w.add(g);
      barges.push({ g, z: i % 2 ? RIVER[0] + 17 : RIVER[1] - 17, v: (i % 2 ? 1 : -1) * rr(2.5, 4.5), at: rr(0, 1) });
      g.userData.sight = 'Péniche';
    }
    w.animate((dt, time) => {
      const a = crossing.x - 260, L = 520;
      for (const b of barges) {
        const x = a + ((((b.at * L + time * b.v) % L) + L) % L);
        b.g.position.set(x, 0.35 + Math.sin(time * 1.6 + b.at * 9) * 0.08, b.z);
        b.g.rotation.y = b.v > 0 ? 0 : Math.PI;
      }
    });

    // ---------- Circulation ----------
    const cars = [];
    for (let i = 0; i < 260; i++) {
      const vertical = w.random() < 0.5;
      const dir = w.random() < 0.5 ? -1 : 1;
      let line, from, to;
      if (vertical) {
        line = Math.floor(rr(x0 + 2, x1 - 2)) * BLOCK + dir * -2.4;
        [from, to] = w.random() < 0.5 ? [z0 * BLOCK, RIVER[0] - 6] : [RIVER[1] + 6, z1 * BLOCK];
      } else {
        let j = Math.floor(rr(z0 + 2, z1 - 2));
        while (j * BLOCK > RIVER[0] - 6 && j * BLOCK < RIVER[1] + 6) j = Math.floor(rr(z0 + 2, z1 - 2));
        line = j * BLOCK + dir * 2.4;
        [from, to] = [x0 * BLOCK, x1 * BLOCK];
      }
      cars.push({ vertical, dir, line, from, to, at: rr(0, 1), v: rr(7, 15) });
    }
    const hull = new THREE.InstancedMesh(new RoundedBoxGeometry(1.9, 1.2, 4.2, 2, 0.45), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3, metalness: 0.6 }), cars.length);
    hull.frustumCulled = false;
    cars.forEach((c, i) => hull.setColorAt(i, tint.set(w.pick(['#d8d4e8', '#c0263a', '#2a4ab8', '#1a1a24', '#e8b23a', '#2a8a6a']))));
    w.add(hull);
    const lamps = (color, shade) => w.billboards(cars.map(() => ({ x: 0, y: -20, z: 0, w: 2.6, h: 1.5 })), { color, shade, opacity: 0.85, additive: true });
    const front = lamps('#fff6d8', '#ffd890'), back = lamps('#ff4a4a', '#ff1a1a');
    w.animate((dt, time) => {
      cars.forEach((c, i) => {
        const L = c.to - c.from;
        const along = c.from + ((((c.at * L + time * c.v * c.dir) % L) + L) % L);
        const x = c.vertical ? c.line : along, z = c.vertical ? along : c.line;
        const fx = c.vertical ? 0 : c.dir, fz = c.vertical ? c.dir : 0;
        dummy.position.set(x, GROUND + 0.75, z);
        dummy.rotation.set(0, c.vertical ? 0 : Math.PI / 2, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        hull.setMatrixAt(i, dummy.matrix);
        front.geometry.attributes.offset.setXYZ(i, x + fx * 2.4, GROUND + 0.8, z + fz * 2.4);
        back.geometry.attributes.offset.setXYZ(i, x - fx * 2.4, GROUND + 0.8, z - fz * 2.4);
      });
      hull.instanceMatrix.needsUpdate = true;
      front.geometry.attributes.offset.needsUpdate = back.geometry.attributes.offset.needsUpdate = true;
    });

    // ---------- La grande roue ----------
    const hubAt = w.away(M('show', 150), -40, 0, 34);
    const R = 24, hubY = GROUND + R + 6;
    const aim = w.at(M('show', 90)).p;
    const park = new THREE.Group();
    park.position.set(hubAt.x, hubY, hubAt.z);
    park.rotation.y = Math.atan2(aim.x - hubAt.x, aim.z - hubAt.z);
    w.add(park);
    park.userData.sight = 'Grande roue';
    const white = mat('#e8e4ff', { realColor: '#b8b4d8', rough: 0.4, metal: 0.6 });
    for (const z of [-2.2, 2.2]) for (const x of [-1, 1]) mesh(new THREE.CylinderGeometry(0.4, 0.55, Math.hypot(13, R + 6), 10), white, { parent: park, pos: [x * 6.5, -(R + 6) / 2, z * 1.3], rot: [0, 0, x * Math.atan2(13, R + 6)] });
    const rotor = new THREE.Group();
    park.add(rotor);
    for (const z of [-1.4, 1.4]) {
      mesh(new THREE.TorusGeometry(R, 0.28, 8, 96), white, { parent: rotor, pos: [0, 0, z] });
      mesh(new THREE.TorusGeometry(R * 0.55, 0.16, 8, 64), white, { parent: rotor, pos: [0, 0, z] });
      for (let i = 0; i < 16; i++) mesh(new THREE.BoxGeometry(0.16, R, 0.16).translate(0, R / 2, 0), white, { parent: rotor, pos: [0, 0, z], rot: [0, 0, (i / 16) * Math.PI * 2], cast: false });
    }
    const bulbMats = trims.map((c) => mat(c, { glow: [2.2, 3] }));
    const bulb = new THREE.SphereGeometry(0.42, 8, 6);
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      for (const k of [1, 0.55]) mesh(bulb, bulbMats[(i + (k < 1 ? 2 : 0)) % 4], { parent: rotor, pos: [Math.cos(a) * R * k, Math.sin(a) * R * k, 1.7], cast: false });
    }
    const cabins = [];
    for (let i = 0; i < 16; i++) {
      const g = new THREE.Group();
      mesh(new RoundedBoxGeometry(2.6, 2.6, 2.2, 3, 0.8), mat(trims[i % 4], { rough: 0.35, metal: 0.4 }), { parent: g, pos: [0, -1.9, 0] });
      mesh(new THREE.BoxGeometry(2.66, 0.9, 1.6), mat('#ffe2a8', { glow: [1.2, 1.8] }), { parent: g, pos: [0, -1.6, 0], cast: false });
      park.add(g);
      cabins.push(g);
    }
    w.animate((dt, time) => {
      rotor.rotation.z = time * 0.09;
      cabins.forEach((g, i) => {
        const a = (i / 16) * Math.PI * 2 + time * 0.09;
        g.position.set(Math.cos(a) * R, Math.sin(a) * R, 0);
      });
    });

    // Projecteurs qui balaient le ciel.
    const beam = new THREE.ConeGeometry(7, 130, 20, 1, true).translate(0, -65, 0).rotateX(Math.PI);
    const beams = [];
    for (let i = 0; i < 7; i++) {
      const p = w.away(rr(M('towers'), end), (i % 2 ? 1 : -1) * rr(60, 130), 0, 45);
      const cone = new THREE.Mesh(beam, new THREE.MeshBasicMaterial({ color: trims[i % 4], transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
      cone.position.set(p.x, GROUND, p.z);
      w.add(cone);
      beams.push({ cone, ph: rr(0, 6.3) });
    }
    w.animate((dt, time) => {
      for (const b of beams) b.cone.rotation.set(Math.sin(time * 0.33 + b.ph) * 0.45, 0, Math.cos(time * 0.41 + b.ph * 1.7) * 0.45);
    });

    // ---------- Feux d'artifice ----------
    const colors = ['#ff3ea5', '#3ee8ff', '#ffd23f', '#9a6bff', '#7dff8a', '#ff7a3a'];
    const works = new Fireworks(w.scene, () => w.audible && w.onFirework?.());
    works.sparks.points.material.size = 2.2;
    works.launch = (center) => {
      const a = rr(0, Math.PI * 2), d = rr(8, 55);
      works.rockets.push({ p: new THREE.Vector3(center.x + Math.cos(a) * d, center.y - 26, center.z + Math.sin(a) * d), target: center.y + rr(8, 36), color: w.pick(colors), shape: Math.floor(rr(0, 4)) });
    };
    const bouquets = [200, 330, 480].map((plus) => {
      const s = Math.min(end - 4, M('show', plus));
      const p = w.at(s).p.clone().add(new THREE.Vector3(Math.sin(w.heading(s)) * 70, 0, Math.cos(w.heading(s)) * 70));
      return p;
    });
    let volley = 0, pause = 0;
    w.animate((dt, time, world) => {
      pause -= dt;
      const near = world.s > M('show', -30) || (world.dusk > 0.5 && world.s > M('neons'));
      if (near && pause <= 0) {
        works.timeLeft = 0;
        works.show(bouquets[volley++ % bouquets.length]);
        pause = 6.5;
      }
      works.update(dt);
    });

    // ---------- La voie ----------
    w.supports({ color: '#4a4f8a', real: '#3a3f66', base: GROUND, every: 11 });
    w.neon('#ff3ea5', { from: 20, to: end - 20, offsets: [[-0.78, -0.1]] });
    w.neon('#3ee8ff', { from: 20, to: end - 20, offsets: [[0.78, -0.1]] });
    w.neon('#9a6bff', { from: M('neons', -10), to: end - 20, offsets: [[0, -0.86]] });
    w.hoops([14, 30, 46].map((o) => M('neons', o)), ['#ff3ea5', '#3ee8ff', '#ffd23f'], { radius: 3.8, confetti: false, glow: [2, 2.8] });
    w.hoops([60, 84, 108].map((o) => M('show', o)), ['#9a6bff', '#3ee8ff', '#ff3ea5'], { radius: 3.8, glow: [2, 2.8] });
  },
};
