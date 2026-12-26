// Odyssée des Étoiles : station, Terre, Lune, astéroïdes, Mars, anneaux, comète et trou de ver.
import { THREE, RoundedBoxGeometry, mat, mesh, mergeGeometries, rocky, noise3, canvasTexture, mergeVertices } from '../core.js';
import { motionTime } from '../creatures.js';
import { astronaut } from '../humanoid.js';
import { boulder } from './props.js';
import { espace } from './tracks.js';

const UP = new THREE.Vector3(0, 1, 0);

const fbm = (x, y, z, octaves = 5) => {
  let v = 0, a = 0.5;
  for (let i = 0; i < octaves; i++) {
    v += a * noise3(x, y, z);
    x = x * 2.03 + 7.1;
    y = y * 2.03 + 3.7;
    z = z * 2.03 + 1.3;
    a *= 0.5;
  }
  return v;
};

// Carte d'une planète dessinée point par point à partir de sa sphère (sans couture).
function planetMap(w, h, color) {
  return canvasTexture(w, h, (g) => {
    const img = g.createImageData(w, h);
    const c = new THREE.Color();
    for (let j = 0; j < h; j++) {
      const lat = (0.5 - (j + 0.5) / h) * Math.PI;
      for (let i = 0; i < w; i++) {
        const lon = (i / w) * Math.PI * 2;
        const x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
        color(c, x, y, z);
        const k = (j * w + i) * 4;
        const s = c.convertLinearToSRGB();
        img.data[k] = Math.min(255, s.r * 255);
        img.data[k + 1] = Math.min(255, s.g * 255);
        img.data[k + 2] = Math.min(255, s.b * 255);
        img.data[k + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
  });
}

// Halo d'atmosphère visible au bord d'une planète.
function halo(radius, color, power = 2.4, strength = 1.3) {
  const material = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, power: { value: power }, strength: { value: strength } },
    vertexShader: `
      varying vec3 vNormal, vView;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
      }`,
    fragmentShader: `
      uniform vec3 color;
      uniform float power, strength;
      varying vec3 vNormal, vView;
      void main() {
        float d = max(0.0, dot(normalize(vNormal), -normalize(vView)));
        gl_FragColor = vec4(color, pow(min(1.0, d * 2.4), power) * strength);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 40), material);
}

// Astre rocheux à cratères : relief réel et couleurs par sommet.
function craters(w, radius, detail, count, depth, colors) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const list = Array.from({ length: count }, () => ({
    c: new THREE.Vector3(w.rand(-1, 1), w.rand(-0.2, 1), w.rand(-1, 1)).normalize(),
    r: 0.02 + Math.pow(w.random(), 3) * 0.2,
  }));
  const p = g.attributes.position;
  const v = new THREE.Vector3(), color = new THREE.Color();
  const out = new Float32Array(p.count * 3);
  const palette = colors.map((c) => new THREE.Color(c));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    let h = (fbm(v.x * 5, v.y * 5, v.z * 5, 4) - 0.5) * depth * 1.6, shade = 1;
    for (const k of list) {
      const d = v.distanceTo(k.c) / k.r;
      if (d > 1.6) continue;
      if (d < 1) {
        h -= (1 - d * d) * k.r * depth * 3.2;
        shade *= 0.8 + d * d * 0.22;
      }
      const rim = Math.exp(-Math.pow((d - 1.05) / 0.2, 2));
      h += rim * k.r * depth * 1.4;
      shade *= 1 + rim * 0.16;
    }
    const m = fbm(v.x * 2.1 + 9, v.y * 2.1, v.z * 2.1, 4);
    color.copy(palette[0]).lerp(palette[1], THREE.MathUtils.smoothstep(m, 0.42, 0.62)).lerp(palette[2], THREE.MathUtils.smoothstep(noise3(v.x * 11, v.y * 11, v.z * 11), 0.55, 0.85) * 0.6);
    color.multiplyScalar(shade * (0.88 + noise3(v.x * 40, v.y * 40, v.z * 40) * 0.24));
    color.toArray(out, i * 3);
    v.multiplyScalar(radius * (1 + h));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  g.computeVertexNormals();
  return { geo: g, list };
}

export default {
  id: 'espace',
  name: 'L’Odyssée des Étoiles',
  about: 'La Terre, la Lune, les astéroïdes, Mars, les anneaux et un trou de ver.',
  track: espace,
  theme: {
    seed: 37, rail: '#e6ecff', spine: '#7c5cff', realRail: '#c9d2e2', realSpine: '#4a3fa0', accent: '#5b47d6',
    arch: 'anneaux', train: 'fusee', trail: 'etoiles', beads: ['#c46cff', '#4ad9ff', '#ffffff'],
    cars: ['#7c5cff', '#f4f6ff', '#4ad9ff', '#f4f6ff', '#7c5cff'], real: { paint: '#dfe3ee', accent: '#4a3fa0' },
  },
  look: {
    top: '#020310', hor: '#070a22', bot: '#01020a', sun: '#fff2da', dir: [-0.55, 0.45, 0.7], sunI: 3.4, sunSize: 0.0006,
    hs: '#8090d8', hg: '#4a3a70', hi: 1.0, fog: '#05071a', near: 500, far: 2200, env: 0.55, exposure: 1.0, bloom: 0.55, glow: 1,
    stars: 1.4, nebula: 0.62, nebulaA: '#3b1c6e', nebulaB: '#0f4a6b',
  },
  zones: [
    { mark: 'base', name: 'La station orbitale' }, { mark: 'launch', name: 'Propulsion' }, { mark: 'earth', name: 'La Terre vue du ciel' },
    { mark: 'moon', name: 'Au ras de la Lune' }, { mark: 'asteroids', name: 'La ceinture d’astéroïdes' }, { mark: 'mars', name: 'La colonie de Mars' },
    { mark: 'saturn', name: 'Les anneaux géants' }, { mark: 'comet', name: 'La comète' }, { mark: 'wormhole', name: 'Le trou de ver' },
    { mark: 'return', name: 'Retour à la station' },
  ],
  ambience: { space: true, birds: false },

  build(w) {
    const rr = (a, b) => w.rand(a, b);
    const end = w.track.length;
    const M = (n, plus = 0) => w.mark(n, plus);
    const metal = mat('#e8ecf6', { realColor: '#c4cad6', rough: 0.35, metal: 0.65 });
    const dark = mat('#4a5578', { realColor: '#3a4050', rough: 0.45, metal: 0.7 });
    const accent = mat('#7c5cff', { realColor: '#5846b0', rough: 0.4, metal: 0.5 });
    const cyan = mat('#6ff0ff', { glow: [2, 2] });
    const amber = mat('#ffc76a', { glow: [1.7, 1.7] });
    const panel = canvasTexture(256, 128, (g, W, H) => {
      g.fillStyle = '#1b2a6b';
      g.fillRect(0, 0, W, H);
      for (let x = 0; x < W; x += 32) for (let y = 0; y < H; y += 32) {
        g.fillStyle = (x + y) % 64 ? '#2a44a8' : '#233a92';
        g.fillRect(x + 2, y + 2, 28, 28);
      }
    });
    const solar = mat('#ffffff', { map: panel, realColor: '#ffffff', rough: 0.25, metal: 0.7, side: THREE.DoubleSide });

    // ---------- Stations orbitales au départ et à l'arrivée ----------
    const spinners = [];
    const station = (s, yawOffset) => {
      const p = w.at(s).p.clone();
      const g = new THREE.Group();
      g.position.set(p.x, p.y - 4.4, p.z);
      g.rotation.y = w.heading(s) + yawOffset;
      w.add(g);
      g.userData.sight = 'Station orbitale';
      mesh(new RoundedBoxGeometry(13, 1.6, 30, 3, 0.5), metal, { parent: g, pos: [0, 0, 0] });
      for (const x of [-6.6, 6.6]) for (let z = -12; z <= 12; z += 4) mesh(new THREE.SphereGeometry(0.16, 8, 6), cyan, { parent: g, pos: [x, 0.7, z], cast: false });
      for (const side of [-1, 1]) {
        mesh(new THREE.CylinderGeometry(2.6, 2.6, 13, 24).rotateX(Math.PI / 2), metal, { parent: g, pos: [side * 12, -1, -3] });
        mesh(new THREE.CylinderGeometry(2.75, 2.75, 1.2, 24).rotateX(Math.PI / 2), accent, { parent: g, pos: [side * 12, -1, 2] });
        mesh(new THREE.BoxGeometry(5, 0.8, 1.4), dark, { parent: g, pos: [side * 7.5, -0.6, -3] });
        for (let k = 0; k < 5; k++) mesh(new THREE.CircleGeometry(0.42, 16), amber, { parent: g, pos: [side * 14.62, -0.8, -8 + k * 2.4], rot: [0, (side * Math.PI) / 2, 0], cast: false });
        mesh(new THREE.BoxGeometry(0.4, 0.4, 16), dark, { parent: g, pos: [side * 20, -1, -3] });
        for (const z of [-9, -3, 3]) mesh(new THREE.BoxGeometry(12, 0.12, 4.6), solar, { parent: g, pos: [side * 21, -1, z], rot: [0.25, 0, 0] });
      }
      const ring = new THREE.Group();
      mesh(new THREE.TorusGeometry(17, 1.5, 14, 72), metal, { parent: ring });
      mesh(new THREE.TorusGeometry(17, 1.56, 8, 72, 0.5), accent, { parent: ring });
      for (let k = 0; k < 4; k++) mesh(new THREE.CylinderGeometry(0.35, 0.35, 34, 10), dark, { parent: ring, rot: [0, 0, (k * Math.PI) / 4] });
      for (let k = 0; k < 36; k++) mesh(new THREE.SphereGeometry(0.3, 8, 6), k % 3 ? amber : cyan, { parent: ring, pos: [Math.cos((k / 36) * 6.283) * 18.4, Math.sin((k / 36) * 6.283) * 18.4, 0], cast: false });
      ring.position.set(0, -20, -26);
      ring.rotation.x = Math.PI / 2 - 0.5;
      g.add(ring);
      spinners.push({ o: ring, v: 0.12 });
      for (let k = 0; k < 3; k++) {
        const a = astronaut(w.pick(['#ff7a45', '#4ad9ff', '#ffd23f']));
        a.group.position.set([-5, 5, -4.6][k], 0.82, [-4, 3, 9][k]);
        a.group.rotation.y = [1.2, -1.4, 2.2][k];
        g.add(a.group);
        spinners.push({ wave: a, ph: k * 2 });
      }
    };
    station(9, 0);
    station(end - 9, Math.PI);
    w.hoops([0, 1, 2, 3, 4, 5].map((i) => M('base', 36 + i * 13)), ['#4ad9ff', '#7c5cff', '#ff4fd8'], { radius: 3.8, confetti: false, glow: [2.2, 2.2] });

    // ---------- La Terre ----------
    const earthMap = planetMap(1024, 512, (c, x, y, z) => {
      const land = fbm(x * 1.7 + 2.1, y * 1.7, z * 1.7);
      const detail = fbm(x * 7, y * 7, z * 7, 4);
      const h = land + (detail - 0.5) * 0.28;
      const ice = Math.abs(y) + (detail - 0.5) * 0.3;
      if (h < 0.52) c.set('#06245c').lerp(new THREE.Color('#1668a8'), THREE.MathUtils.smoothstep(h, 0.4, 0.52));
      else {
        c.set('#2f6b2c').lerp(new THREE.Color('#8a8a44'), THREE.MathUtils.smoothstep(h, 0.55, 0.64));
        c.lerp(new THREE.Color('#c2a060'), THREE.MathUtils.smoothstep(fbm(x * 3, y * 3 + 5, z * 3, 3), 0.52, 0.66) * (1 - Math.abs(y)));
        c.lerp(new THREE.Color('#6a5848'), THREE.MathUtils.smoothstep(h, 0.63, 0.72));
      }
      if (ice > 0.82) c.lerp(new THREE.Color('#f2f7ff'), THREE.MathUtils.smoothstep(ice, 0.82, 0.9));
    });
    const cloudMap = planetMap(768, 384, (c, x, y, z) => {
      const swirl = fbm(x * 2.2, y * 4.4, z * 2.2, 3) * 2.4;
      const n = fbm(x * 3.1 + swirl, y * 5.6, z * 3.1 + swirl);
      c.setScalar(THREE.MathUtils.smoothstep(n, 0.46, 0.72));
    });
    const planet = (radius, center, material) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), material);
      m.position.copy(center);
      w.add(m);
      return m;
    };
    // Centre d'un astre posé sous la voie : il la frôle sans jamais la toucher.
    const beneath = (x, z, radius, gap) => {
      let y = Infinity;
      for (const p of w.track.P) {
        const h = Math.hypot(p.x - x, p.z - z);
        if (h < radius + gap) y = Math.min(y, p.y - Math.sqrt((radius + gap) ** 2 - h * h));
      }
      return new THREE.Vector3(x, y, z);
    };
    const aside = (s, side, up) => w.beside(s, side, up);

    // La Terre reste à bonne distance de toute la voie, atmosphère comprise.
    const earthAt = w.away(M('earth', 150), 260, -130, 250);
    const earth = planet(170, earthAt, new THREE.MeshStandardMaterial({ map: earthMap, roughness: 0.75, metalness: 0, emissive: '#0b1c3a', emissiveIntensity: 0.5 }));
    earth.userData.sight = 'La Terre';
    const clouds = planet(172.2, earthAt, new THREE.MeshStandardMaterial({ color: '#ffffff', alphaMap: cloudMap, transparent: true, depthWrite: false, roughness: 1 }));
    const glow = halo(182, '#4aa8ff', 2.2, 1.2);
    glow.position.copy(earthAt);
    w.add(glow);
    earth.rotation.set(0.35, 1.2, 0.2);
    clouds.rotation.copy(earth.rotation);
    // Satellites autour de la Terre.
    const satellites = [];
    for (const [s, side, up] of [[M('earth', 40), -16, 4], [M('earth', 160), 22, -5], [M('earth', 250), -24, 10], [M('moon', -20), 18, 7]]) {
      const g = new THREE.Group();
      mesh(new THREE.BoxGeometry(2, 2, 2.6), mat('#ffcf5a', { realColor: '#c9a23c', rough: 0.3, metal: 0.9 }), { parent: g });
      for (const x of [-1, 1]) mesh(new THREE.BoxGeometry(5, 0.1, 2), solar, { parent: g, pos: [x * 3.9, 0, 0] });
      mesh(new THREE.ConeGeometry(1.1, 0.8, 18, 1, true), metal, { parent: g, pos: [0, 0, 1.9], rot: [Math.PI / 2, 0, 0] });
      mesh(new THREE.SphereGeometry(0.2, 8, 6), cyan, { parent: g, pos: [0, 1.2, 0], cast: false });
      g.position.copy(aside(s, side, up));
      g.rotation.set(rr(-0.5, 0.5), rr(0, 6), rr(-0.3, 0.3));
      w.add(g);
      satellites.push({ g, v: rr(0.1, 0.3) });
      g.userData.sight = 'Satellite';
    }

    // ---------- La Lune, frôlée de près ----------
    const moonMid = w.beside(M('moon', 210), 0, 0);
    const moonCenter = beneath(moonMid.x, moonMid.z, 150, 9);
    const moon = craters(w, 150, 64, 110, 0.035, ['#a6a6ac', '#6d6d76', '#c9c7c4']);
    const moonMesh = mesh(moon.geo, mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 }), { parent: w.scene, pos: moonCenter.toArray(), cast: false });
    // Objets posés au sol d'un astre.
    const onSphere = (center, radius, s, side, object) => {
      const target = w.beside(s, side, 0);
      const n = target.sub(center).normalize();
      // Le relief réel est retrouvé en lançant un rayon vers le centre.
      const ray = new THREE.Raycaster(center.clone().addScaledVector(n, radius * 1.3), n.clone().negate());
      const hit = ray.intersectObject(object === undefined ? moonMesh : object)[0];
      return { p: hit ? hit.point : center.clone().addScaledVector(n, radius), n };
    };
    const stand = (g, spot, yaw = 0, sink = 0.2) => {
      g.position.copy(spot.p).addScaledVector(spot.n, -sink);
      g.quaternion.setFromUnitVectors(UP, spot.n);
      g.rotateY(yaw);
      w.add(g);
      return g;
    };
    w.scene.updateMatrixWorld(true);
    const lander = new THREE.Group();
    mesh(new THREE.CylinderGeometry(2, 2.4, 2, 8), mat('#d8a63a', { realColor: '#b98a28', rough: 0.3, metal: 0.85 }), { parent: lander, pos: [0, 2.4, 0] });
    mesh(new THREE.CylinderGeometry(1.4, 1.7, 2.2, 10), metal, { parent: lander, pos: [0, 4.4, 0] });
    mesh(new THREE.CircleGeometry(0.45, 14), cyan, { parent: lander, pos: [0, 4.6, 1.66], cast: false });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.7;
      mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 6), metal, { parent: lander, pos: [Math.cos(a) * 2.6, 1.3, Math.sin(a) * 2.6], rot: [Math.sin(a) * -0.55, 0, Math.cos(a) * 0.55] });
      mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.15, 12), dark, { parent: lander, pos: [Math.cos(a) * 3.5, 0.05, Math.sin(a) * 3.5] });
    }
    stand(lander, onSphere(moonCenter, 150, M('moon', 90), 13), 0.6);
    lander.userData.sight = 'Module lunaire';
    const flag = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.4, 8), metal, { parent: flag, pos: [0, 2.2, 0] });
    const cloth = canvasTexture(256, 160, (g, W, H) => {
      g.fillStyle = '#ff4f8b';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#fff8f0';
      g.font = '700 46px system-ui';
      g.textAlign = 'center';
      g.fillText('PARC', W / 2, 70);
      g.fillText('TOURBILLON', W / 2, 118, W - 20);
    });
    mesh(new THREE.PlaneGeometry(3.2, 2), mat('#ffffff', { map: cloth, realColor: '#ffffff', side: THREE.DoubleSide, rough: 0.8 }), { parent: flag, pos: [1.65, 3.4, 0] });
    stand(flag, onSphere(moonCenter, 150, M('moon', 100), 8), -0.6);
    flag.userData.sight = 'Drapeau du parc';
    const rover = () => {
      const g = new THREE.Group();
      g.userData.sight = 'Astromobile';
      mesh(new RoundedBoxGeometry(2.4, 0.7, 3.4, 2, 0.2), metal, { parent: g, pos: [0, 1.1, 0] });
      for (const x of [-1.45, 1.45]) for (const z of [-1.3, 0, 1.3]) mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.45, 14).rotateZ(Math.PI / 2), dark, { parent: g, pos: [x, 0.55, z] });
      mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.6, 6), dark, { parent: g, pos: [0.7, 2.2, 1] });
      mesh(new THREE.BoxGeometry(0.7, 0.4, 0.4), metal, { parent: g, pos: [0.7, 3.1, 1] });
      mesh(new THREE.CircleGeometry(0.13, 10), cyan, { parent: g, pos: [0.7, 3.1, 1.22], cast: false });
      return g;
    };
    stand(rover(), onSphere(moonCenter, 150, M('moon', 190), -12), 2.2);
    for (const [s, side] of [[M('moon', 95), 10], [M('moon', 106), 15], [M('moon', 186), -8], [M('moon', 300), 9], [M('moon', 312), 12]]) {
      const a = astronaut(w.pick(['#ff7a45', '#4ad9ff', '#ffd23f']));
      a.group.scale.setScalar(1.5);
      a.group.userData.sight = 'Astronaute';
      stand(a.group, onSphere(moonCenter, 150, s, side), rr(-1, 1) + 3.1, 0.05);
      spinners.push({ wave: a, ph: rr(0, 6) });
    }
    const rockGeo = boulder(11, 2);
    const moonRocks = [];
    for (let i = 0; i < 260; i++) {
      const spot = onSphere(moonCenter, 150, rr(M('moon', -30), M('moon', 430)), (w.random() < 0.5 ? -1 : 1) * rr(6, 46));
      if (!w.clear(spot.p.x, spot.p.y, spot.p.z, 5)) continue;
      moonRocks.push({ x: spot.p.x, y: spot.p.y, z: spot.p.z, ry: rr(0, 6), rx: rr(0, 6), s: 0.15 + Math.pow(w.random(), 3) * 1.6 });
    }
    w.scatter(rockGeo, mat('#9a9aa2', { realColor: '#77777e', rough: 1 }), moonRocks, { cast: false });

    // ---------- Ceinture d'astéroïdes ----------
    const asteroidGeos = [boulder(21, 3), boulder(34, 3), boulder(55, 2)];
    const asteroidPair = mat('#8d7b6a', { realColor: '#6e5f52', rough: 1 });
    const belts = [];
    for (let k = 0; k < 14; k++) {
      const center = w.at(M('asteroids', -20) + k * 31).p.clone();
      const group = new THREE.Group();
      group.position.copy(center);
      const geo = asteroidGeos[k % 3];
      const items = [];
      for (let i = 0; i < 90 && items.length < 44; i++) {
        const off = new THREE.Vector3(rr(-48, 48), rr(-26, 26), rr(-48, 48));
        const size = 0.3 + Math.pow(w.random(), 4) * 5.5;
        // La rotation du groupe ne doit jamais amener un rocher sur la voie.
        if (Math.hypot(off.x, off.y, off.z) < size + 8 || !w.clear(center.x + off.x, center.y + off.y, center.z + off.z, size + 7)) continue;
        items.push({ off, size });
      }
      const im = new THREE.InstancedMesh(geo, asteroidPair.real, items.length);
      im.userData.pair = asteroidPair;
      group.add(im);
      w.add(group);
      belts.push({ im, items, ph: rr(0, 6) });
    }
    const dummy = new THREE.Object3D();
    w.animate((dt, time, world) => {
      const here = world.at(world.s, world.tmp2).p;
      for (const b of belts) {
        if (b.im.parent.position.distanceToSquared(here) > 220 * 220) continue;
        b.items.forEach((it, i) => {
          dummy.position.copy(it.off);
          dummy.position.y += Math.sin(time * 0.3 + i) * 0.5;
          dummy.rotation.set(time * 0.11 * ((i % 5) - 2) + i, time * 0.09 * ((i % 7) - 3), i);
          dummy.scale.set(it.size, it.size * 0.8, it.size * 1.15);
          dummy.updateMatrix();
          b.im.setMatrixAt(i, dummy.matrix);
        });
        b.im.instanceMatrix.needsUpdate = true;
        b.im.computeBoundingSphere();
      }
    });

    // ---------- Mars et sa colonie ----------
    const marsMid = w.beside(M('mars', 120), 0, 0);
    const marsCenter = beneath(marsMid.x, marsMid.z, 120, 8);
    const mars = craters(w, 120, 56, 60, 0.03, ['#c4552a', '#8d3319', '#e09258']);
    const marsMesh = mesh(mars.geo, mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 1 }), { parent: w.scene, pos: marsCenter.toArray(), cast: false });
    const air = halo(127, '#ff8a5c', 2.6, 0.7);
    air.position.copy(marsCenter);
    w.add(air);
    w.scene.updateMatrixWorld(true);
    const dome = (r) => {
      const g = new THREE.Group();
      g.userData.sight = 'Base martienne';
      mesh(new THREE.SphereGeometry(r, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat('#cfeaff', { realColor: '#bcd8ee', rough: 0.1, metal: 0.6 }), { parent: g });
      mesh(new THREE.TorusGeometry(r, 0.22, 8, 36).rotateX(Math.PI / 2), dark, { parent: g, pos: [0, 0.1, 0] });
      for (let k = 0; k < 7; k++) mesh(new THREE.SphereGeometry(0.3, 8, 6), amber, { parent: g, pos: [Math.cos(k * 0.9) * r * 0.99, 0.55, Math.sin(k * 0.9) * r * 0.99], cast: false });
      return g;
    };
    for (const [s, side, r] of [[50, 14, 5], [66, 24, 3.4], [44, 26, 3], [150, -15, 4.4], [168, -26, 6], [240, 16, 3.6]]) stand(dome(r), onSphere(marsCenter, 120, M('mars', s), side, marsMesh), rr(0, 6), 0.4);
    stand(rover(), onSphere(marsCenter, 120, M('mars', 104), 9, marsMesh), 0.8);
    stand(rover(), onSphere(marsCenter, 120, M('mars', 205), -10, marsMesh), 4);
    for (const [s, side] of [[58, 9], [160, -9], [166, -12]]) {
      const a = astronaut('#ffd23f');
      a.group.scale.setScalar(1.5);
      a.group.userData.sight = 'Astronaute';
      stand(a.group, onSphere(marsCenter, 120, M('mars', s), side, marsMesh), rr(2.2, 4), 0.05);
      spinners.push({ wave: a, ph: rr(0, 6) });
    }
    const marsRocks = [];
    for (let i = 0; i < 220; i++) {
      const spot = onSphere(marsCenter, 120, rr(M('mars', -20), M('mars', 270)), (w.random() < 0.5 ? -1 : 1) * rr(6, 40), marsMesh);
      if (!w.clear(spot.p.x, spot.p.y, spot.p.z, 5)) continue;
      marsRocks.push({ x: spot.p.x, y: spot.p.y, z: spot.p.z, ry: rr(0, 6), rx: rr(0, 6), s: 0.15 + Math.pow(w.random(), 3) * 1.7 });
    }
    w.scatter(rockGeo.clone(), mat('#a8401f', { realColor: '#84331a', rough: 1 }), marsRocks, { cast: false });

    // ---------- La géante aux anneaux ----------
    const saturnAt = w.away(M('saturn', 290), -340, -40, 290);
    const bands = planetMap(512, 512, (c, x, y, z) => {
      const t = y * 7 + fbm(x * 2, y * 9, z * 2, 3) * 1.6;
      const palette = ['#e8c98e', '#c99a63', '#f2dfb4', '#a87b52', '#e3b878', '#d8c6a0'];
      const i = Math.floor(t + 20), k = THREE.MathUtils.smoothstep(t + 20 - i, 0.2, 0.8);
      c.set(palette[i % palette.length]).lerp(new THREE.Color(palette[(i + 1) % palette.length]), k);
    });
    const saturn = planet(165, saturnAt, new THREE.MeshStandardMaterial({ map: bands, roughness: 0.85, emissive: '#2a1c10', emissiveIntensity: 0.5 }));
    saturn.userData.sight = 'La géante aux anneaux';
    const saturnGlow = halo(175, '#ffd9a0', 2.6, 0.7);
    saturnGlow.position.copy(saturnAt);
    w.add(saturnGlow);
    const ringMap = canvasTexture(1024, 8, (g, W) => {
      for (let x = 0; x < W; x++) {
        const n = noise3(x * 0.045, 2, 1) * 0.6 + noise3(x * 0.19, 5, 3) * 0.4;
        const gap = Math.abs(x / W - 0.62) < 0.025 ? 0.1 : 1;
        g.fillStyle = `rgba(${200 + n * 55},${170 + n * 70},${130 + n * 90},${Math.min(1, n * 1.5) * gap * Math.min(1, x / 40, (W - x) / 60)})`;
        g.fillRect(x, 0, 1, 8);
      }
    });
    const ringGeo = new THREE.RingGeometry(200, 345, 160, 1);
    const uv = ringGeo.attributes.uv, pos = ringGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (Math.hypot(pos.getX(i), pos.getY(i)) - 200) / 145, 0.5);
    const ringMesh = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringMap, side: THREE.DoubleSide, transparent: true, depthWrite: false, color: '#b9a888' }));
    ringMesh.position.copy(saturnAt);
    ringMesh.rotation.set(-Math.PI / 2 + 0.16, 0.1, 0);
    w.add(ringMesh);
    // Blocs de glace de l'anneau, le long de la voie.
    const ice = [];
    for (let i = 0; i < 2600 && ice.length < 1300; i++) {
      const s = rr(M('saturn', -30), M('comet', 0));
      const p = w.beside(s, (w.random() < 0.5 ? -1 : 1) * rr(5, 60), rr(-3.5, 1.5));
      const size = 0.12 + Math.pow(w.random(), 5) * 2.6;
      if (!w.clear(p.x, p.y, p.z, size + 3.4)) continue;
      ice.push({ x: p.x, y: p.y - 1.5, z: p.z, rx: rr(0, 6), ry: rr(0, 6), s: size, c: w.pick(['#dff1ff', '#a9d4ff', '#fff3e0', '#c9b8ff']) });
    }
    w.scatter(boulder(70, 1), mat('#ffffff', { realColor: '#ffffff', rough: 0.15, metal: 0.45, glow: [0.16, 0.16], emissive: '#5a86b0' }), ice, { cast: false });

    // Soucoupes volantes en formation.
    const ufos = [];
    const saucer = () => {
      const g = new THREE.Group();
      mesh(new THREE.SphereGeometry(3, 28, 12), metal, { parent: g, scale: [1, 0.24, 1] });
      mesh(new THREE.SphereGeometry(1.25, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#8dffd8', { glow: [0.9, 0.9] }), { parent: g, pos: [0, 0.45, 0], cast: false });
      for (let k = 0; k < 10; k++) mesh(new THREE.SphereGeometry(0.2, 8, 6), k % 2 ? amber : cyan, { parent: g, pos: [Math.cos(k * 0.628) * 2.75, -0.1, Math.sin(k * 0.628) * 2.75], cast: false });
      return g;
    };
    for (const [s, count] of [[M('saturn', 250), 5], [M('return', 220), 6]]) {
      const center = aside(s, 34, 12);
      for (let i = 0; i < count; i++) {
        const u = saucer();
        w.add(u);
        ufos.push({ u, center, i, count });
        u.userData.sight = 'Soucoupe volante';
      }
    }

    // ---------- La comète ----------
    const comet = new THREE.Group();
    const head = new THREE.Mesh(boulder(90, 3), new THREE.MeshBasicMaterial({ color: '#dff6ff' }));
    head.scale.setScalar(4);
    comet.add(head);
    w.add(comet);
    comet.userData.sight = 'Comète';
    const tailItems = [];
    for (let i = 0; i < 150; i++) {
      const t = Math.pow(i / 150, 1.2);
      tailItems.push({ x: -t * 130 + rr(-1, 1) * t * 9, y: rr(-1, 1) * t * 9 + t * 14, z: rr(-1, 1) * t * 9, w: 16 - t * 10 + rr(-2, 2), h: 16 - t * 10, c: i < 40 ? '#dffaff' : i < 90 ? '#5ac8ff' : '#7c5cff' });
    }
    const tail = w.billboards(tailItems, { color: '#9fdcff', shade: '#4a86ff', opacity: 0.32, additive: true, fog: false });
    comet.add(tail);
    // La comète passe au large : on relève sa trajectoire jusqu'à ce qu'elle reste loin de la voie.
    const cometFrom = w.away(M('comet', -30), 200, 60, 90), cometTo = w.away(M('comet', 190), 90, 34, 75);
    const tooClose = () => [0.2, 0.4, 0.5, 0.6, 0.8].some((k) => !w.clear(...cometFrom.clone().lerp(cometTo, k).toArray(), 60));
    for (let i = 0; i < 12 && tooClose(); i++) (cometFrom.y += 12), (cometTo.y += 12);
    w.animate((dt, time) => {
      const k = (time * 0.055) % 1;
      comet.position.lerpVectors(cometFrom, cometTo, k).y += Math.sin(k * Math.PI) * 10;
      comet.lookAt(comet.position.clone().add(cometTo).sub(cometFrom));
      comet.rotateY(-Math.PI / 2);
    });

    // ---------- Le trou de ver ----------
    const w0 = M('wormhole', 24), w1 = M('return', -30);
    const worm = new THREE.ShaderMaterial({
      uniforms: { time: motionTime },
      side: THREE.DoubleSide, transparent: true, depthWrite: false,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float time;
        varying vec2 vUv;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        void main() {
          float a = vUv.x / 6.0, l = vUv.y;
          float twist = a * 6.2832 + l * 0.32;
          float n = noise(vec2(sin(twist) * 2.4 + 5.0, l * 0.45 - time * 1.4)) * 0.6 + noise(vec2(cos(twist * 2.0) * 3.0, l * 1.3 - time * 3.2)) * 0.4;
          float arms = pow(0.5 + 0.5 * sin(twist * 5.0 - time * 2.5), 5.0);
          float lines = pow(0.5 + 0.5 * sin(twist * 23.0 + n * 6.0), 18.0) * step(0.45, noise(vec2(floor(twist * 23.0 / 6.2832), l * 0.7 - time * 4.0)));
          float rings = pow(max(0.0, sin((l - time * 2.2) * 3.1416)), 30.0);
          vec3 hue = 0.5 + 0.5 * cos(6.2832 * (l * 0.035 - time * 0.07 + vec3(0.0, 0.33, 0.66)));
          vec3 col = hue * (n * 0.55 + arms * 0.75) + vec3(0.6, 0.85, 1.0) * lines * 1.6 + hue * rings * 1.2;
          float ends = smoothstep(0.0, 5.0, l - ${(w0 / 6).toFixed(2)}) * smoothstep(0.0, 5.0, ${(w1 / 6).toFixed(2)} - l);
          gl_FragColor = vec4(col + vec3(0.02, 0.01, 0.08), clamp(0.6 + n * 0.3 + arms * 0.3 + lines + rings, 0.0, 0.97) * ends);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    w.tunnel(w0, w1, { toon: worm, real: worm }, { radius: 6.5, bumps: 0.05, sides: 40, lift: 1.4, floor: -20 });
    const mouth = (s) => {
      const f = w.at(s);
      const ring = mesh(new THREE.TorusGeometry(7.4, 0.6, 12, 72), mat('#b79cff', { glow: [2.4, 2.4] }), { parent: w.scene, cast: false });
      ring.position.copy(f.p).addScaledVector(f.u, 1.4);
      ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.t);
      const halo2 = mesh(new THREE.TorusGeometry(9.6, 0.18, 8, 72), cyan, { parent: w.scene, cast: false });
      halo2.position.copy(ring.position);
      halo2.quaternion.copy(ring.quaternion);
      spinners.push({ o: halo2, v: 1.4 });
    };
    mouth(w0);
    mouth(w1);

    // ---------- Décor lointain : nébuleuses et petits mondes ----------
    const mist = [];
    for (let i = 0; i < 60; i++) {
      const p = w.along(1, { near: 150, far: 420, gap: 120, onGround: false, up: [-60, 120] })[0];
      if (p) mist.push({ x: p.x, y: p.y, z: p.z, w: rr(120, 260), h: rr(80, 180), c: w.pick(['#7a3cd0', '#2f7fd0', '#d0468f', '#20a890']) });
    }
    w.billboards(mist, { opacity: 0.11, additive: true, fog: false, shade: '#3a2a8a' });
    for (const [s, side, up, r, color] of [[M('launch', 0), -420, 90, 36, '#d86a8a'], [M('comet', 200), 380, 140, 48, '#6ac0c8'], [M('return', 60), -300, 60, 24, '#c8a0e8']]) {
      const c = w.away(s, side, up, r + 130);
      planet(r, c, new THREE.MeshStandardMaterial({ color, roughness: 0.9, emissive: color, emissiveIntensity: 0.12 }));
      const h = halo(r * 1.08, color, 2.4, 0.9);
      h.position.copy(c);
      w.add(h);
    }
    w.particles({ count: 500, box: 60, color: '#bcd4ff', size: 0.13, sway: 0.1, opacity: 0.8, additive: true });

    // Lumière d'appoint, à l'opposé du soleil, pour détacher les volumes.
    const fill = new THREE.DirectionalLight('#6a80ff', 1.1);
    fill.position.set(0.6, -0.15, -0.8);
    w.add(fill);
    w.neon('#5ad8ff', { offsets: [[-0.78, -0.08]] });
    w.neon('#b47cff', { offsets: [[0.78, -0.08]] });

    // Balises lumineuses le long de la voie, là où l'espace est vide.
    const beacons = [];
    for (let s = 60; s < end - 40; s += 23) {
      if (s > w0 - 20 && s < w1 + 20) continue;
      for (const side of [-4.4, 4.4]) {
        const p = w.beside(s, side, -0.4);
        beacons.push({ x: p.x, y: p.y, z: p.z, c: Math.floor(s / 23) % 2 ? '#6ff0ff' : '#c08bff' });
      }
    }
    w.scatter(new THREE.OctahedronGeometry(0.22), mat('#ffffff', { realColor: '#ffffff', glow: [0.9, 0.9], emissive: '#8fa8ff' }), beacons, { cast: false });

    w.animate((dt, time) => {
      earth.rotation.y += dt * 0.012;
      clouds.rotation.y += dt * 0.019;
      saturn.rotation.y += dt * 0.008;
      for (const s of satellites) s.g.rotation.y += dt * s.v;
      for (const s of spinners) {
        if (s.o) s.o.rotateZ(dt * s.v);
        else s.wave.hand(1, 0.4 + Math.sin(time * 3 + s.ph) * 0.12, 1.66, 0.12);
      }
      for (const { u, center, i, count } of ufos) {
        const a = time * 0.35 + (i / count) * Math.PI * 2;
        u.position.set(center.x + Math.cos(a) * 17, center.y + Math.sin(time * 1.4 + i) * 2.4, center.z + Math.sin(a) * 17);
        u.rotation.set(Math.sin(a) * 0.18, time * 1.6, Math.cos(a) * 0.18);
      }
    });
  },
};
