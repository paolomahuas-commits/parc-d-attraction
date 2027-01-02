// Le château des Tourbillon : sa place dans le monde, son sol, et ce que partagent ses activités.
import { THREE, canvasTexture, mat, rng } from '../core.js';
import { paint, cyl, cone, box, ball, put, group, glow } from '../park/kit.js';


export const C = { x: 3200, z: 500 };
// La cour est un carré entouré de murs ; « GATE » : la porte du sud ; « KEEP » : le donjon.
export const WALL = { x: 34, north: -36, south: 30, h: 7.5 };
export const KEEP = { x: 0, z: -20, w: 18, d: 14, h: 28 };
export const WATER = -0.55;
export const SALLES = { x: 0, z: -420 }; // les salles de l'évasion, hors de vue
export const SOUS = { x: -420, z: 0 }; // le souterrain du train fantôme
export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const chrono = (s) => `${s.toFixed(1).replace('.', ',')} s`;
export const CHATEAU_JEUX = [
  ['L’évasion du donjon', 'Tenter l’évasion'], ['Le train fantôme', 'Monter dans le train fantôme'], ['Le toboggan du donjon', 'Dévaler le toboggan'],
  ['La catapulte', 'S’installer dans la catapulte'], ['Le dragon', 'Monter sur le dragon'],
  ['L’atelier des blasons', 'Composer votre blason'], ['Les joutes à cheval', 'Entrer en lice'],
  ['La défense des remparts', 'Monter aux remparts'], ['La couveuse du dragon', 'S’occuper de l’œuf'],
  ['La boutique de costumes', 'Essayer un costume'], ['Le banquet du roi', 'S’asseoir au banquet'], ['Le bal masqué', 'Ouvrir le bal'], ['Le passage secret', 'Lire le parchemin'],
];
export const COULEURS = [['Rouge', '#d8364a'], ['Bleu', '#3f7fd8'], ['Or', '#f0b429'], ['Vert', '#2fa85f'], ['Violet', '#7c4fd0'], ['Rose', '#ff6aa8'], ['Turquoise', '#16b3a6'], ['Noir', '#3a3550']];

// Distance au bord des douves : 0 dans leur creux, plus de 1 sur la terre ferme.
export const moat = (x, z) => {
  const dx = Math.max(-WALL.x - x, 0, x - WALL.x), dz = Math.max(WALL.north - z, 0, z - WALL.south), d = Math.hypot(dx, dz);
  return Math.abs(d - 9) / 5;
};
// Où l'on marche dehors : la cour, le pont et l'esplanade du portail.
const YARD = [[-WALL.x + 1.9, WALL.north + 1.9, WALL.x - 1.9, WALL.south - 1.9], [-2.3, WALL.south - 4, 2.3, WALL.south + 18], [-17, WALL.south + 16, 17, WALL.south + 40]];
// Les pièces où l'on marche, hors de la cour : rectangles du monde, par lieu (évasion, grande salle, cachette).
let rooms = [];
const byPlace = new Map();
export const addRooms = (list, place = 'evasion') => { byPlace.set(place, list); rooms = [...byPlace.values()].flat(); };
export function keepInside(p) {
  let best = null, far = Infinity;
  const all = p.z < C.z - 250 ? rooms : YARD;
  for (const r of all) {
    const ox = all === YARD ? C.x : 0, oz = all === YARD ? C.z : 0;
    const x = clamp(p.x, r[0] + ox, r[2] + ox), z = clamp(p.z, r[1] + oz, r[3] + oz), d = Math.hypot(x - p.x, z - p.z);
    if (d < far) (far = d, best = [x, z]);
  }
  if (best) [p.x, p.z] = best;
}

// ---------- Les matières ----------
const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const tint = (r, hex, k) => { const c = new THREE.Color(hex); c.offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.06, (r() - 0.5) * k); return `#${c.getHexString()}`; };
// De vrais blocs taillés, avec leurs joints : une tuile de quatre mètres qui se répète.
export const pierre = (base = '#cbbfae', joint = '#9a8f80') => once(`pierre${base}`, () => {
  const map = canvasTexture(512, 512, (g, w, h) => {
    const r = rng(77);
    g.fillStyle = joint;
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) {
      let x = (y % 2) * -42;
      while (x < w) {
        const long = 74 + Math.floor(r() * 3) * 22;
        g.fillStyle = tint(r, base, 0.09);
        g.beginPath();
        g.roundRect(x + 2, y * 64 + 2, long - 4, 60, 7);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.16)';
        g.fillRect(x + 7, y * 64 + 4, long - 14, 5);
        g.fillStyle = 'rgba(60,40,50,.14)';
        g.fillRect(x + 7, y * 64 + 54, long - 14, 6);
        for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,250,235' : '70,55,60'},.1)`; g.fillRect(x + 8 + r() * (long - 20), y * 64 + 8 + r() * 46, 2 + r() * 7, 2 + r() * 4); }
        x += long;
      }
    }
  }, [1, 1]);
  return mat('#ffffff', { map, realColor: '#ffffff', rough: 0.95 });
});
export const tuile = (base) => once(`tuile${base}`, () => mat('#ffffff', { realColor: '#ffffff', rough: 0.7, map: canvasTexture(256, 256, (g, w, h) => {
  const r = rng(31);
  g.fillStyle = tint(r, base, 0);
  g.fillRect(0, 0, w, h);
  for (let y = 8; y >= 0; y--) for (let x = -1; x < 9; x++) {
    g.fillStyle = tint(r, base, 0.14);
    g.beginPath();
    g.roundRect(x * 32 + (y % 2) * 16 + 1, y * 32 - 14, 30, 44, [0, 0, 15, 15]);
    g.fill();
    g.strokeStyle = 'rgba(20,10,40,.35)';
    g.lineWidth = 2;
    g.stroke();
  }
}, [1, 1]) }));
export const pave = (base, joint) => once(`pave${base}`, () => mat('#ffffff', { realColor: '#ffffff', rough: 1, map: canvasTexture(512, 512, (g, w, h) => {
  const r = rng(19);
  g.fillStyle = joint;
  g.fillRect(0, 0, w, h);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = tint(r, base, 0.1);
    g.beginPath();
    g.roundRect(x * 64 + 3 + r() * 3, y * 64 + 3 + r() * 3, 55 + r() * 4, 55 + r() * 4, 14);
    g.fill();
  }
}, [1, 1]) }));

// Une pièce habillée à l'échelle : « size » mètres par motif.
export function habille(geo, size = 4) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    uv.setXY(i, (ny > 0.7 || nx < 0.7 ? p.getX(i) : p.getZ(i)) / size, (ny > 0.7 ? p.getZ(i) : p.getY(i)) / size);
  }
  return g;
}
export const bloc = (w, h, d, size) => habille(new THREE.BoxGeometry(w, h, d), size);
export function fut(a, b, h, n = 24, size = 4) {
  const g = new THREE.CylinderGeometry(a, b, h, n), uv = g.attributes.uv, around = Math.max(1, Math.round((2 * Math.PI * Math.max(a, b)) / size));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around, (uv.getY(i) * h) / size);
  return g;
}
export function toit(r, h, n = 24) {
  const g = new THREE.ConeGeometry(r, h, n, 1, true), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.round(r * 2.4), uv.getY(i) * Math.round(h / 1.6));
  return g;
}

// Des créneaux le long d'un mur droit, ou autour d'une tour.
export function creneaux(parent, a, b, y, pair, { w = 1, h = 1.1, d = 0.7, gap = 1.9 } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(len / gap)), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; put(parent, bloc(w, h, d), pair, [a[0] + (b[0] - a[0]) * k, y + h / 2, a[1] + (b[1] - a[1]) * k], [0, ry, 0]); }
}
export const flags = [];
// Une tour ronde complète : socle, fût, couronne en encorbellement, créneaux, toit, fenêtres et fanion.
export function tour(parent, live, x, z, r, h, { stone = pierre(), roof = '#3d5aa8', flag = '#e2475f', windows = 3, face = 0, cap = true } = {}) {
  const g = group(parent, x, 0, z), dark = paint('#2b2440', { rough: 0.9 }), warm = glow('#ffcf6a', 0.5, 2.6);
  put(g, fut(r * 1.02, r * 1.2, 2.6), stone, [0, 0.4, 0]);
  put(g, fut(r, r * 1.03, h), stone, [0, h / 2, 0]);
  for (const k of [0.34, 0.68]) put(g, new THREE.TorusGeometry(r * 1.015, 0.13, 6, 36).rotateX(Math.PI / 2), paint('#e7dcc9', { rough: 0.9 }), [0, h * k, 0]);
  put(g, fut(r * 1.24, r, 1.3), stone, [0, h + 0.2, 0]);
  put(g, fut(r * 1.24, r * 1.24, 1), stone, [0, h + 1.3, 0]);
  const n = Math.round(r * 4.2);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; put(g, bloc(0.85, 1, 0.5), stone, [Math.sin(a) * r * 1.16, h + 2.25, Math.cos(a) * r * 1.16], [0, a, 0]); }
  for (let i = 0; i < windows; i++) {
    const a = face + [0, 0.9, -0.9, Math.PI][i % 4], y = h * (0.3 + 0.24 * (i % 3)) + 1.2, px = Math.sin(a) * r, pz = Math.cos(a) * r, w = group(g, px, y, pz, a);
    put(w, box(0.95, 1.9, 0.3, 0.05), paint('#e7dcc9', { rough: 0.9 }), [0, 0, 0]);
    put(w, box(0.6, 1.3, 0.34, 0.03), warm, [0, -0.1, 0.02]);
    put(w, cyl(0.3, 0.3, 0.34, 14), warm, [0, 0.55, 0.02], [Math.PI / 2, 0, 0]);
    put(w, box(0.06, 1.7, 0.4, 0.01), dark, [0, 0, 0.02]);
    put(w, box(0.62, 0.06, 0.4, 0.01), dark, [0, 0, 0.02]);
  }
  if (!cap) return g;
  put(g, toit(r * 1.3, r * 2.5), tuile(roof), [0, h + 1.8 + r * 1.25, 0]);
  put(g, ball(0.28), paint('#ffc531', { rough: 0.3, metal: 0.6 }), [0, h + 1.9 + r * 2.5, 0]);
  put(g, cyl(0.05, 0.05, 2.4, 6), dark, [0, h + 3 + r * 2.5, 0]);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.9, 10, 2).translate(0.95, 0, 0), null);
  f.geometry.attributes.position.array.forEach((v, i, a) => { if (i % 3 === 1) a[i] = v * (1 - a[i - 1] / 2.3); });
  f.userData.pair = paint(flag, { side: THREE.DoubleSide, rough: 0.9 });
  f.material = f.userData.pair.real;
  f.position.set(x, h + 3.7 + r * 2.5, z);
  live.add(f);
  flags.push({ f, base: f.geometry.attributes.position.array.slice(), p: x * 1.3 + z });
  return g;
}
export const waveFlags = (time) => {
  for (const { f, base, p } of flags) {
    const a = f.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(time * 6 + p - base[i * 3] * 3) * base[i * 3] * 0.14);
    a.needsUpdate = true;
  }
};

// ---------- Une attraction : ses réglages, ses défis, son rond doré ----------
export function attraction(ctx, { id, name, at: [x, z, r], label, verb, settings, defis, onSet, apercu, gestes, swap, lire }) {
  const chosen = Object.fromEntries(settings.map(([key, , , start = 0]) => [key, start])), lists = Object.fromEntries(settings.map(([key, , list]) => [key, list]));
  const opt = (key) => lists[key][chosen[key]][1], pre = `${ctx.prefix ?? 'chateau'}-`, host = pre + id, O = ctx.center ?? C;
  for (const d of defis) d.gain ??= (win) => (win ? 200 : 50);
  const place = (p) => ({
    id: host, name, defis, apercu, gestes: gestes?.(p), swap,
    settings: settings.filter(([key]) => key !== 'duo' || ctx.duo()).map(([key, title, list]) => ({
      id: key, title, names: list.map((v) => v[0]), at: lire?.(key, p) ?? chosen[key],
      set: (i, p) => {
        chosen[key] = i;
        const note = onSet?.(key, opt(key), chosen, p);
        ctx.toast(p.guest, typeof note === 'string' ? note : `${list[i][0]}.`);
      },
    })),
  });
  ctx.zone((p) => {
    if (p.guest.riding || p.walk.course !== ctx.area) return null;
    const run = ctx.park.croix?.defis.runs.get(p);
    if (run && String(run.host.id).startsWith(pre)) {
      const spot = run.over ? (run.endedAt ??= p.walk.pos.clone()) : null;
      if (!run.over || p.walk.pos.distanceTo(spot) < 5) return run.host.id === host ? { place: place(p) } : null;
    }
    return Math.hypot(p.walk.pos.x - O.x - x, p.walk.pos.z - O.z - z) < r ? { place: place(p) } : null;
  });
  ctx.spot(x, z, label, verb, (guest) => ctx.play(guest), 1.6);
  ctx.names.push([x, z, r + 2, name]);
  return { opt, chosen, lists };
}
// La vue de l'écran de préparation : un lent survol autour d'un point, « near » montre un détail.
export function survol(ctx, { around, refresh, close: shut }) {
  let who = null, a = 0, key = null;
  const view = { pos: new THREE.Vector3(), target: new THREE.Vector3(), fov: 55, cut: true };
  ctx.updaters.push((dt) => {
    if (!who) return;
    a += dt * 0.22;
    const { x, y, z, far, high, from = 0, span } = around(key);
    const t = from + (span ? Math.sin(a * 1.4) * span : a);
    view.target.set(x, y, z);
    view.pos.set(x + Math.sin(t) * far, y + high, z + Math.cos(t) * far);
  });
  return {
    open(p) { who = ctx.visiteur = p; key = null; a = 0; refresh?.(); view.cut = true; document.body.classList.toggle('en-vitrine', !ctx.duo?.()); p.walk.vitrine = view; },
    changed(k) { if (!who) return; if (k !== key) view.cut = true; key = k; refresh?.(k); },
    close(p) { if (who !== p) return; who = null; document.body.classList.remove('en-vitrine'); p.walk.vitrine = null; p.guest.cut = true; shut?.(); },
  };
}

// Une voie lisse à longueur connue : position, cap et pente à « m » mètres du départ.
export function voie(points, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');
  curve.arcLengthDivisions = Math.max(200, points.length * 12);
  const length = curve.getLength(), N = Math.max(40, Math.ceil(length / 1.2)), P = curve.getSpacedPoints(N);
  const at = (m, out = {}) => {
    const u = clamp(m / length, 0, 1) * N, i = Math.min(N - 1, Math.floor(u)), k = u - i, a = P[i], b = P[i + 1], q = P[Math.min(N, i + 2)];
    const h0 = Math.atan2(b.x - a.x, b.z - a.z), h1 = Math.atan2(q.x - b.x, q.z - b.z), h = i + 2 > N ? h0 : h0 + wrap(h1 - h0) * k;
    out.x = lerp(a.x, b.x, k); out.y = lerp(a.y, b.y, k); out.z = lerp(a.z, b.z, k);
    out.heading = h;
    out.slope = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z));
    out.bend = wrap(h1 - h0);
    return out;
  };
  return { length, at, P, N };
}
// Un profil étiré le long d'une voie. « section » : points [x, y] ; « color(k) » : une couleur par anneau.
export function etire(line, section, { color, step = 1, uv = 4 } = {}) {
  const n = Math.ceil(line.length / step), S = section.length, pos = [], uvs = [], tone = [], index = [], q = {}, c = new THREE.Color();
  let around = 0;
  const round = section.map((p, i) => (around += i ? Math.hypot(p[0] - section[i - 1][0], p[1] - section[i - 1][1]) : 0));
  for (let i = 0; i <= n; i++) {
    line.at((i / n) * line.length, q);
    const cos = Math.cos(q.heading), sin = Math.sin(q.heading);
    section.forEach(([x, y], j) => { pos.push(q.x - cos * x, q.y + y, q.z + sin * x); uvs.push(round[j] / uv, ((i / n) * line.length) / uv); if (color) c.set(color(i / n)).toArray(tone, tone.length); });
    if (i < n) for (let j = 0; j < S - 1; j++) { const a = i * S + j, b = a + S; index.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export const wipe = (g) => { g?.removeFromParent(); g?.traverse((o) => o.geometry?.dispose()); };
// La flèche au bord de l'écran vers le prochain but.
export function fleche(run) {
  const i = document.createElement('i');
  i.className = 'vers';
  i.hidden = true;
  run.stage.append(i);
  return (show, angle) => { i.hidden = !show; if (show) i.style.transform = `translate(-50%, -50%) rotate(${(-angle - Math.PI / 2).toFixed(3)}rad) translateX(${Math.min(170, innerHeight * 0.24)}px)`; };
}
// Une vue de jeu imposée, sans panneau : « voir(pos, but) » à chaque image, « rendre() » à la fin.
export function oeil(p, fov = 60, stiff = 8) {
  const view = { own: true, pos: new THREE.Vector3(), target: new THREE.Vector3(), fov, stiff, cut: true };
  p.walk.vitrine = view;
  return { view, rendre() { if (p.walk.vitrine === view) p.walk.vitrine = null; p.guest.cut = true; } };
}
// Repose le personnage dans la cour, face au rond doré de l'attraction.
export function repose(p, x, z, facing = 0) {
  const w = p.walk;
  w.pos.set(C.x + x + (p.n > 1 ? 1.2 : 0), 0, C.z + z);
  w.vel.set(0, 0, 0);
  w.facing = facing;
  w.camYaw = facing + Math.PI;
}
