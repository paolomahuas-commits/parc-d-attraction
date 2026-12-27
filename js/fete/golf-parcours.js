// Les parcours du mini-golf, les difficultés, les balles, les clubs, et la façon dont la balle roule.
// Rien ici ne dessine : on peut donc essayer chaque trou sans ouvrir le jeu.

export const R = 0.11, HALF_U = 5, HALF_V = 3.4, MOST = 8;
export const border = [[-HALF_U, -HALF_V, HALF_U, -HALF_V], [HALF_U, -HALF_V, HALF_U, HALF_V], [HALF_U, HALF_V, -HALF_U, HALF_V], [-HALF_U, HALF_V, -HALF_U, -HALF_V]];

// La difficulté change le godet, la taille et l'allure des pièges ; « difficile » en ajoute.
export const LEVELS = [
  { name: 'facile', cup: 0.3, fast: 4.8, near: 0.75, suck: 3.2, pace: 0.65, size: 0.72, penalty: 0 },
  { name: 'moyenne', cup: 0.2, fast: 3.6, near: 0.45, suck: 2.6, pace: 1, size: 1, penalty: 1 },
  { name: 'difficile', cup: 0.15, fast: 3, near: 0.32, suck: 2.2, pace: 1.35, size: 1.12, penalty: 1 },
  { name: 'très facile', cup: 0.42, fast: 6.5, near: 1.1, suck: 3.8, pace: 0.45, size: 0.6, penalty: 0 },
  { name: 'experte', cup: 0.125, fast: 2.7, near: 0.25, suck: 2, pace: 1.6, size: 1.18, penalty: 2 },
];
// L'ordre dans lequel on les propose.
export const EASIEST = [3, 0, 1, 2, 4];
export const KINDS = [
  { name: 'normale', drag: 1, wall: 0.72, bump: 1.05 },
  { name: 'lourde', drag: 1.4, wall: 0.5, bump: 0.62 },
  { name: 'rebondissante', drag: 0.92, wall: 0.95, bump: 1.32 },
  { name: 'légère', drag: 0.7, wall: 0.82, bump: 1.15 },
  { name: 'collante', drag: 1.9, wall: 0.2, bump: 0.35 },
];
// « beat » : la vitesse de la jauge ; « turn » : la vitesse à laquelle on tourne pour viser.
export const CLUBS = [
  { name: 'précis', base: 1.1, reach: 6.4, beat: 2.3, turn: 0.75 },
  { name: 'normal', base: 1.4, reach: 7.8, beat: 3.4, turn: 1.5 },
  { name: 'puissant', base: 1.8, reach: 10.4, beat: 4.6, turn: 1.5 },
  { name: 'de velours', base: 0.8, reach: 4.6, beat: 1.7, turn: 0.5 },
  { name: 'géant', base: 2.1, reach: 13, beat: 5.6, turn: 1.5 },
];

// Chaque trou, dans son propre repère : « u » le long de la piste, « v » en travers. « path » : les
// passages vers le godet, pour viser. « hard » : ce que la difficulté ajoute.
const MILL = [[-0.6, -3.4, -0.6, -0.42], [-0.6, -0.42, 0.6, -0.42], [0.6, -0.42, 0.6, -3.4], [-0.6, 3.4, -0.6, 0.42], [-0.6, 0.42, 0.6, 0.42], [0.6, 0.42, 0.6, 3.4]];
const FUNNEL = [[-1.6, -3.4, -0.7, -0.36], [-0.7, -0.36, 0.7, -0.36], [0.7, -0.36, 1.6, -3.4], [-1.6, 3.4, -0.7, 0.36], [-0.7, 0.36, 0.7, 0.36], [0.7, 0.36, 1.6, 3.4]];

export const COURSES = [
  { name: 'classique', holes: [
    { name: 'Les champignons', par: 2, tee: [-4.2, 0], cup: [3.8, 0], bumps: [[-0.8, 0.55, 0.45], [1.2, -0.75, 0.45], [1.5, 1.7, 0.4]], hard: { bumps: [[2.6, 0.75, 0.36]] } },
    { name: 'Le demi-tour', par: 3, tee: [-4.2, -1.8], cup: [-3.6, 1.8], path: [[3.7, -1.7], [3.7, 1.7]], walls: [[-5, -0.14, 2.4, -0.14], [2.4, -0.14, 2.4, 0.14], [2.4, 0.14, -5, 0.14], [3.4, -3.4, 5, -1.8], [5, 1.8, 3.4, 3.4]], hard: { bumps: [[0.2, 1.3, 0.32], [-1.6, 2.5, 0.32]] } },
    { name: 'Le moulin', par: 3, tee: [-4.2, 0], cup: [3.8, 0.8], path: [[-0.9, 0], [0.9, 0]], walls: MILL, mill: true, hard: { sand: [[2.4, -0.9, 0.7]], bumps: [[2.4, 1.7, 0.36]] } },
    { name: 'Le volcan', par: 3, tee: [-4.2, 0], cup: [2.6, 0], bumps: [[-0.6, -2, 0.35], [-0.6, 2, 0.35]], hill: { u: 2.6, v: 0, r: 2.3, h: 0.42, flat: 0.42 }, hard: { movers: [{ u: -0.9, v: 0, av: 1.5, speed: 1.5, r: 0.28 }] } },
    { name: 'Les tuyaux', par: 3, tee: [-4.2, 0], cup: [3.8, 0.5], path: [[-0.34, -1.7]], walls: [[0, -3.4, 0, 3.4]], pipes: [
      { in: [-0.34, -1.7], out: [0.5, -1.7], to: [0.9, 0.42], color: '#3f7fd8' },
      { in: [-0.34, 1.7], out: [-4.4, 2.5], to: [0.8, -0.3], color: '#e2475f' },
    ], hard: { bumps: [[2.2, 0.9, 0.34], [2.6, -1.9, 0.34]] } },
    { name: 'Le grand looping', par: 3, tee: [-4.2, 0], cup: [3.8, 0], path: [[-0.9, 0], [1.1, 0]], walls: FUNNEL, loop: true, hard: { bumps: [[2.4, 0.6, 0.32], [2.9, -0.7, 0.32]] } },
  ] },
  { name: 'pirates', holes: [
    { name: 'La passerelle', par: 2, tee: [-4.2, 0], cup: [3.6, 0], water: [[-0.4, -1.9, 1.35], [-0.4, 1.9, 1.35]], bumps: [[1.9, 0.9, 0.36]], hard: { bumps: [[2.4, -0.75, 0.34]], movers: [{ u: 1.1, v: 0, av: 1.3, speed: 1.5, r: 0.26 }] } },
    { name: 'Les tonneaux', par: 3, tee: [-4.2, -1.8], cup: [3.8, 0], path: [[-1.8, 2], [1.2, -2]], walls: [[-1.8, -3.4, -1.8, 0.7], [1.2, 3.4, 1.2, -0.7]], bumps: [[-3, 1.2, 0.34], [2.7, -1.4, 0.34]], hard: { water: [[-0.2, 2.1, 0.6]], bumps: [[3, 1.1, 0.34]] } },
    { name: 'Le canon', par: 3, tee: [-4.2, 0], cup: [3.6, 0.8], path: [[-0.4, 0]], walls: [[0, -3.4, 0, 3.4]], water: [[2, -2.5, 0.65]], pipes: [
      { in: [-0.4, 0], out: [0.6, -1.7], to: [1, 0.83], color: '#3a3f4a', cannon: true },
      { in: [-0.4, 2.3], out: [0.6, 2.4], to: [1, -0.5], color: '#8a5a2a', cannon: true },
    ], hard: { movers: [{ u: 2.2, v: 0, av: 1.4, speed: 1.7, r: 0.3 }] } },
    { name: 'L’île au trésor', par: 3, tee: [-4.2, 0], cup: [2.8, 0], path: [[0, 1.3]], walls: [[-0.35, -0.4, 0.35, -0.4], [0.35, -0.4, 0.35, 0.4], [0.35, 0.4, -0.35, 0.4], [-0.35, 0.4, -0.35, -0.4]], chest: [0, 0], water: [[2.8, 1.55, 0.8], [2.8, -1.55, 0.8], [4.5, 0, 0.55]], hard: { water: [[0.6, -1.9, 0.75]], bumps: [[1.3, -0.75, 0.26]] } },
    { name: 'Le pont du navire', par: 3, tee: [-4.2, 0], cup: [3.7, 0], walls: [[-5, -2.4, 3.2, -2.4], [3.2, -2.4, 4.8, 0], [4.8, 0, 3.2, 2.4], [3.2, 2.4, -5, 2.4]], mast: [[-3.2, -2.9], [1, 2.9]], movers: [{ u: -1.6, v: 0, av: 1.8, speed: 1.3, r: 0.3 }, { u: 0.6, v: 0, av: 1.8, speed: 1.7, phase: 2, r: 0.3 }, { u: 2.2, v: 0, av: 1.5, speed: 2.1, phase: 4, r: 0.26 }], hard: { water: [[1.4, 1.6, 0.45]], bumps: [[1.5, -1.5, 0.3]] } },
    { name: 'Le grand tourbillon', par: 4, tee: [-4.2, 0], cup: [3.8, 1.8], path: [[-0.2, 1.9], [1.9, 1.5]], walls: [[1.9, -3.4, 1.9, 0.2]], swirl: [[-0.2, 0, 2.1, 1.3]], water: [[-0.2, 0, 0.4]], hard: { water: [[3.3, -0.5, 0.6]], bumps: [[2.9, 2.5, 0.26]] } },
  ] },
  { name: 'espace', holes: [
    { name: 'Les astéroïdes', par: 2, tee: [-4.2, 0], cup: [3.8, 0], bumps: [[-2, 0.75, 0.35], [-0.9, -0.85, 0.4], [0.4, 0.7, 0.35], [1.5, -0.7, 0.35], [2.5, 1.1, 0.4]], hard: { bumps: [[0.2, -1.8, 0.35]], movers: [{ u: 2.8, v: 0, av: 1.3, speed: 1.4, r: 0.24 }] } },
    { name: 'La rampe de lancement', par: 2, tee: [-4.2, -1.8], cup: [4.1, 0.9], path: [[4, -1.9]], walls: [[-3, -0.9, 2.2, -0.9], [-5, -2.9, 2.2, -2.9], [3.6, -3.4, 5, -2]], boost: [[-1.2, -1.9, 0.6, 1, 0]], hard: { bumps: [[3.1, 0.1, 0.35]], noir: [[1.8, 1.4, 0.3, 1.2]] } },
    { name: 'Le trou noir', par: 3, tee: [-4.2, 0], cup: [3.8, 0], path: [[0, 2]], noir: [[0, 0, 0.4, 1.7]], bumps: [[1.9, 1.7, 0.35]], hard: { noir: [[2.2, -1.5, 0.28, 1.1]] } },
    { name: 'Les portails', par: 3, tee: [-4.2, 0], cup: [3.8, 0.6], path: [[-1.65, 1.8], [1.15, 1.7]], walls: [[-1.2, -3.4, -1.2, 3.4], [1.6, -3.4, 1.6, 3.4]], pipes: [
      { in: [-1.65, 1.8], out: [-0.7, -1.8], to: [0.53, 1], color: '#4affd2', portal: true },
      { in: [1.15, 1.7], out: [2.1, -1.7], to: [0.74, 1], color: '#ff6ad5', portal: true },
      { in: [-1.65, -1.8], out: [-4.4, 2.4], to: [0.6, -1], color: '#ff9a3a', portal: true },
    ], hard: { bumps: [[2.9, 1.9, 0.34], [0.2, 0.2, 0.3]] } },
    { name: 'Les anneaux de Saturne', par: 3, tee: [-4.2, 0], cup: [2.4, 0], hill: { u: 2.4, v: 0, r: 2.2, h: 0.42, flat: 0.42 }, movers: [{ u: 2.4, v: 0, au: 1.5, av: 1.5, speed: 1, r: 0.2 }, { u: 2.4, v: 0, au: 1.5, av: 1.5, speed: 1, phase: 3.14, r: 0.2 }], hard: { movers: [{ u: -0.8, v: 0, av: 1.6, speed: 1.6, r: 0.28 }] } },
    { name: 'Le grand vortex', par: 4, tee: [-4.2, 0], cup: [3.8, -1.1], path: [[-0.9, 0], [1.1, 0]], walls: FUNNEL, loop: true, boost: [[-2.6, 0, 0.45, 1, 0]], noir: [[2.7, 1.3, 0.28, 1.1]], hard: { bumps: [[2.7, -0.3, 0.28]] } },
  ] },
  { name: 'bonbons', holes: [
    { name: 'Les sucettes', par: 2, tee: [-4.2, 0], cup: [3.8, 0.5], bumps: [[-1, -0.95, 0.45], [-1, 0.95, 0.45], [1.4, -0.6, 0.34], [1.4, 1.7, 0.42]], hard: { bumps: [[2.7, 1.2, 0.3]], movers: [{ u: 0.2, v: 0, av: 1.2, speed: 1.5, r: 0.24 }] } },
    { name: 'La mare de caramel', par: 3, tee: [-4.2, -1.8], cup: [3.8, 0], path: [[0, 2.4]], sand: [[0, -0.3, 1.65]], bumps: [[2.2, 1.9, 0.36]], hard: { water: [[2.4, -1.7, 0.6]], bumps: [[-1.8, 1.5, 0.34]] } },
    { name: 'Le toboggan', par: 3, tee: [-4.2, 0], cup: [3.9, 1.9], path: [[-1.5, 2.2], [1.5, -2.2]], walls: [[-1.5, -3.4, -1.5, 1], [1.5, 3.4, 1.5, -1]], boost: [[-2.5, 1.7, 0.55, 1, 0.3], [0.1, -1.9, 0.55, 1, -0.15]], hard: { bumps: [[3.1, -0.3, 0.34]], movers: [{ u: 3.3, v: 0.9, au: 1, speed: 1.4, r: 0.24 }] } },
    { name: 'La montagne de chantilly', par: 3, tee: [-4.2, 0], cup: [1.8, 0], hill: { u: 1.8, v: 0, r: 2.4, h: 0.45, flat: 0.45 }, bumps: [[-1.6, 1.1, 0.34], [-1.6, -1.1, 0.34]], hard: { movers: [{ u: 1.8, v: 0, au: 1.7, av: 1.7, speed: 1.1, r: 0.22 }] } },
    { name: 'La machine à bonbons', par: 3, tee: [-4.2, 0], cup: [3.8, -0.8], path: [[-0.9, 0], [0.9, 0]], walls: MILL, mill: true, sand: [[2.4, 2, 0.7]], hard: { movers: [{ u: 2.4, v: 0, av: 1.4, speed: 1.6, r: 0.28 }] } },
    { name: 'Le gâteau géant', par: 4, tee: [-4.2, 0], cup: [1.8, 0], path: [[0.8, 2.5], [4.2, 1.3]], walls: [[0.6, -1.4, 0.6, 1.4], [0.6, 1.4, 2.8, 1.4], [0.6, -1.4, 3.8, -1.4]], bumps: [[-2, 1.2, 0.34], [-2, -1.2, 0.34]], hard: { sand: [[4, -0.1, 0.55]], bumps: [[3, 2.6, 0.3]] } },
  ] },
  { name: 'jungle', holes: [
    { name: 'La rivière aux crocodiles', par: 2, tee: [-4.2, 0], cup: [3.8, 0], water: [[0.2, -2.3, 1.3], [0.2, 2.3, 1.3]], bumps: [[1.9, -0.8, 0.36], [-1.7, 0.95, 0.36]], hard: { movers: [{ u: 0.2, v: 0, av: 0.8, speed: 1.4, r: 0.24 }] } },
    { name: 'Les lianes', par: 4, tee: [-4.2, 0], cup: [3.9, -1.9], path: [[-2, 2.2], [0.4, -2.2], [2.6, 2.2]], walls: [[-2, -3.4, -2, 0.9], [0.4, 3.4, 0.4, -0.9], [2.6, -3.4, 2.6, 0.9]], hard: { bumps: [[-0.8, 0, 0.34], [1.5, 0.2, 0.34]] } },
    { name: 'Le temple perdu', par: 3, tee: [-4.2, 0], cup: [2.4, 0], path: [[-0.8, 2.2]], walls: [[-0.8, -1.3, -0.8, 1.3]], hill: { u: 2.4, v: 0, r: 2.2, h: 0.42, flat: 0.5 }, hard: { bumps: [[0.4, -2.2, 0.34], [4.3, 2.4, 0.34]] } },
    { name: 'La course des singes', par: 3, tee: [-4.2, -1.8], cup: [3.8, 1.8], movers: [{ u: -1.2, v: 0, av: 2.4, speed: 1.2, r: 0.3 }, { u: 1.4, v: 0, av: 2.4, speed: 1.6, phase: 2, r: 0.3 }], hard: { water: [[0.1, 0, 0.7]] } },
    { name: 'La grotte', par: 3, tee: [-4.2, 0], cup: [3.8, -1.6], path: [[-0.6, 0]], walls: [[0, -3.4, 0, 3.4]], water: [[2.3, 0.3, 0.55]], pipes: [
      { in: [-0.6, 0], out: [0.6, -2], to: [1, 0.1], color: '#5a3a22' },
      { in: [-0.6, 2.3], out: [0.6, 2.3], to: [1, -0.6], color: '#2f6b45' },
    ], hard: { bumps: [[2.4, -1.7, 0.3]] } },
    { name: 'La liane géante', par: 4, tee: [-4.2, 0], cup: [3.8, 1.4], path: [[-0.9, 0], [1.1, 0]], walls: FUNNEL, loop: true, sand: [[2.5, -1.7, 0.75]], hard: { bumps: [[2.6, 0.2, 0.3]] } },
  ] },
];

// Les six trous d'un parcours, tels qu'on les joue à cette difficulté.
export function holesFor(course, level) {
  const L = LEVELS[level];
  return COURSES[course].holes.map((h) => {
    const more = level === 2 || level === 4 ? h.hard ?? {} : {};
    const all = (key) => [...(h[key] ?? []), ...(more[key] ?? [])];
    const grow = ([u, v, r, ...rest]) => [u, v, r * L.size, ...rest];
    return {
      ...h,
      walls: h.walls ?? [], path: h.path ?? [], boost: h.boost ?? [], swirl: h.swirl ?? [], pipes: h.pipes ?? [],
      bumps: all('bumps').map(grow), sand: all('sand').map(grow), water: all('water').map(grow), noir: all('noir').map(grow),
      movers: all('movers').map((m) => ({ ...m, r: m.r * L.size, speed: m.speed * L.pace })),
      pace: L.pace,
    };
  });
}

export const hillAt = (h, u, v) => {
  const k = h.hill;
  if (!k) return 0;
  const d = Math.hypot(u - k.u, v - k.v);
  return d >= k.r ? 0 : k.h * Math.min(1, (k.r - d) / (k.r - k.flat));
};
// Où est un obstacle mobile à l'instant t, et à quelle vitesse il va.
export const moverAt = (m, t) => {
  const a = t * m.speed + (m.phase ?? 0), au = m.au ?? 0, av = m.av ?? 0;
  return { u: m.u + au * Math.sin(a), v: m.v + av * Math.cos(a), du: au * m.speed * Math.cos(a), dv: -av * m.speed * Math.sin(a) };
};
export const millTurn = (h, t) => t * 1.05 * h.pace;
const millShut = (h, t) => {
  const a = ((millTurn(h, t) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
  return a < 0.3 || a > Math.PI / 2 - 0.3;
};
const inside = (list, b) => list.some(([u, v, r]) => Math.hypot(b.u - u, b.v - v) < r);
export const inSand = (h, b) => inside(h.sand, b);

// Un choc : on ressort de l'obstacle et l'on rebondit (« vu », « vv » : la vitesse de l'obstacle).
const hit = (b, nx, nz, depth, bounce, vu = 0, vv = 0) => {
  b.u += nx * depth;
  b.v += nz * depth;
  const into = (b.du - vu) * nx + (b.dv - vv) * nz;
  if (into >= 0) return;
  b.du -= (1 + bounce) * into * nx;
  b.dv -= (1 + bounce) * into * nz;
  if (-into > 0.8) b.knock = true;
};

// Un pas de roulement. Ce qui arrive : « sunk » (dans le godet), « eau » ou « noir » (perdue),
// « loop » (dans le looping), « elan » (pas assez vite pour lui), « pipe » (tuyau ou portail).
export function roll(h, b, dt, t, level, kind) {
  const L = LEVELS[level], K = KINDS[kind];
  let event = null;
  if (h.hill) {
    const k = h.hill, du = b.u - k.u, dv = b.v - k.v, d = Math.hypot(du, dv);
    if (d > k.flat && d < k.r) {
      b.du += (du / d) * 2.1 * dt;
      b.dv += (dv / d) * 2.1 * dt;
    }
  }
  for (const [u, v, r, force] of h.swirl) {
    const du = b.u - u, dv = b.v - v, d = Math.hypot(du, dv);
    if (d >= r || d < 1e-4) continue;
    b.du += ((-dv - du * 0.25) / d) * force * h.pace * dt;
    b.dv += ((du - dv * 0.25) / d) * force * h.pace * dt;
  }
  const speed = Math.hypot(b.du, b.dv);
  if (speed > 0) {
    const sand = inSand(h, b) ? 2.6 * speed + 1.4 : 0;
    const next = Math.max(0, speed - ((0.75 * speed + 0.4) * K.drag + sand) * dt);
    b.du *= next / speed;
    b.dv *= next / speed;
  }
  for (const [u, v, r, du, dv] of h.boost) {
    if (Math.hypot(b.u - u, b.v - v) >= r || Math.hypot(b.du, b.dv) > 6.5) continue;
    const n = Math.hypot(du, dv);
    b.du += (du / n) * 11 * dt;
    b.dv += (dv / n) * 11 * dt;
  }
  const before = b.u;
  b.u += b.du * dt;
  b.v += b.dv * dt;
  const walls = h.mill && millShut(h, t) ? [...border, ...h.walls, [-0.6, -0.42, -0.6, 0.42]] : [...border, ...h.walls];
  for (const [u1, v1, u2, v2] of walls) {
    const eu = u2 - u1, ev = v2 - v1, k = Math.max(0, Math.min(1, ((b.u - u1) * eu + (b.v - v1) * ev) / (eu * eu + ev * ev)));
    const du = b.u - u1 - eu * k, dv = b.v - v1 - ev * k, d = Math.hypot(du, dv), min = R + 0.08;
    if (d < min && d > 1e-5) hit(b, du / d, dv / d, min - d, K.wall);
  }
  for (const [bu, bv, rad] of h.bumps) {
    const du = b.u - bu, dv = b.v - bv, d = Math.hypot(du, dv), min = R + rad * 0.62;
    if (d < min && d > 1e-5) hit(b, du / d, dv / d, min - d, K.bump);
  }
  for (const m of h.movers) {
    const at = moverAt(m, t), du = b.u - at.u, dv = b.v - at.v, d = Math.hypot(du, dv), min = R + m.r;
    if (d < min && d > 1e-5) hit(b, du / d, dv / d, min - d, K.bump * 0.6, at.du, at.dv);
  }
  for (const p of h.pipes) {
    if (Math.hypot(b.u - p.in[0], b.v - p.in[1]) > 0.34) continue;
    const s = Math.max(1.6, Math.hypot(b.du, b.dv) * (p.cannon ? 1 : 0.7)), n = Math.hypot(...p.to);
    [b.u, b.v] = p.out;
    b.du = (p.to[0] / n) * s;
    b.dv = (p.to[1] / n) * s;
    event = 'pipe';
  }
  if (h.loop && before < -0.7 && b.u >= -0.7 && Math.abs(b.v) < 0.36) {
    if (b.du >= 3.4) return 'loop';
    b.du = -Math.max(0.8, b.du * 0.6);
    event = 'elan';
  }
  for (const [u, v, r, reach] of h.noir) {
    const du = u - b.u, dv = v - b.v, d = Math.hypot(du, dv);
    if (d < r) return 'noir';
    if (d < reach) {
      b.du += (du / d) * 3.4 * (1 - d / reach) * dt;
      b.dv += (dv / d) * 3.4 * (1 - d / reach) * dt;
    }
  }
  if (inside(h.water, b)) return 'eau';
  const [cu, cv] = h.cup, d = Math.hypot(b.u - cu, b.v - cv), now = Math.hypot(b.du, b.dv);
  if (d < L.cup) {
    if (now < L.fast) return 'sunk';
    // Trop vite : la balle saute le godet en déviant.
    b.du += (b.v - cv) * 1.5;
    b.dv -= (b.u - cu) * 1.5;
  } else if (d < L.near && now < 1.6) {
    // Le bord du godet l'aspire un peu.
    b.du += ((cu - b.u) / d) * L.suck * dt;
    b.dv += ((cv - b.v) / d) * L.suck * dt;
  }
  return event;
}

// La balle est-elle arrêtée ? Ni sur une pente ni dans un tourbillon : là, elle repart.
export const resting = (h, b) => {
  if (Math.hypot(b.du, b.dv) >= 0.07) return false;
  if (h.hill) {
    const d = Math.hypot(b.u - h.hill.u, b.v - h.hill.v);
    if (d > h.hill.flat && d < h.hill.r) return false;
  }
  return !h.swirl.some(([u, v, r]) => Math.hypot(b.u - u, b.v - v) < r);
};

// Le chemin est-il dégagé entre deux points (murs, eau, trous noirs, sable) ?
const toSegment = (pu, pv, u1, v1, u2, v2) => {
  const eu = u2 - u1, ev = v2 - v1, len = eu * eu + ev * ev;
  const k = len ? Math.max(0, Math.min(1, ((pu - u1) * eu + (pv - v1) * ev) / len)) : 0;
  return Math.hypot(pu - u1 - eu * k, pv - v1 - ev * k);
};
const crosses = (a, b, c, d) => {
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
};
export const clear = (h, from, to) => {
  for (const [u1, v1, u2, v2] of h.walls) {
    if (crosses(from, to, [u1, v1], [u2, v2])) return false;
    if (Math.min(toSegment(u1, v1, ...from, ...to), toSegment(u2, v2, ...from, ...to), toSegment(...to, u1, v1, u2, v2)) < R + 0.08) return false;
  }
  return ![...h.water, ...h.noir, ...h.sand].some(([u, v, r]) => toSegment(u, v, ...from, ...to) < r);
};
// Vers où viser : le godet s'il est dégagé, sinon le passage le plus avancé qui le soit.
export function aimAt(h, b) {
  const from = [b.u, b.v], points = [...h.path, h.cup];
  for (let i = points.length - 1; i >= 0; i--) if (clear(h, from, points[i])) return points[i];
  return points.reduce((best, p) => (Math.hypot(p[0] - b.u, p[1] - b.v) < Math.hypot(best[0] - b.u, best[1] - b.v) ? p : best), points[0]);
}
