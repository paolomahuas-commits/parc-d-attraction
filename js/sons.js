// 18. Les cris, les rires, les klaxons et les sifflets sont calculés échantillon par échantillon :
// une source (des cordes vocales, une anche, un souffle), puis ses résonances. Aucun fichier audio.

const TAU = Math.PI * 2;

// Un hasard reproductible : une même graine redonne le même son.
function hazard(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Une résonance : un filtre à deux pôles, de gain 1 en continu.
function resonance(sr) {
  let a = 1, b = 0, c = 0, y1 = 0, y2 = 0;
  return {
    set(f, bw) {
      c = -Math.exp((-TAU * bw) / sr);
      b = 2 * Math.exp((-Math.PI * bw) / sr) * Math.cos((TAU * Math.min(f, sr * 0.45)) / sr);
      a = 1 - b - c;
    },
    run(x) {
      const y = a * x + b * y1 + c * y2;
      y2 = y1;
      y1 = y;
      return y;
    },
  };
}

// Un passe-bande simple, de gain 1 à sa fréquence : pour les bruits et les corps d'instruments.
function band(sr) {
  let b0 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return {
    set(f, q) {
      const w = (TAU * Math.min(f, sr * 0.45)) / sr, alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha;
      b0 = alpha / a0;
      a1 = (-2 * Math.cos(w)) / a0;
      a2 = (1 - alpha) / a0;
    },
    run(x) {
      const y = b0 * x - b0 * x2 - a1 * y1 - a2 * y2;
      x2 = x1;
      x1 = x;
      y2 = y1;
      y1 = y;
      return y;
    },
  };
}

// Ramène le plus fort de l'onde à « peak » et adoucit les deux bouts.
function finish(sr, out, peak = 0.85) {
  let max = 0;
  for (const v of out) max = Math.max(max, Math.abs(v));
  const k = max > 0 ? peak / max : 0, edge = Math.round(sr * 0.006);
  for (let i = 0; i < out.length; i++) {
    const fade = Math.min(1, i / edge, (out.length - 1 - i) / edge);
    out[i] *= k * fade;
  }
  return out;
}

// ---------- La voix ----------
// Les trois premiers formants de quelques voyelles (voix adulte moyenne).
const V = {
  a: [850, 1300, 2800], e: [520, 2050, 2900], i: [310, 2450, 3150], o: [540, 900, 2750],
  u: [350, 800, 2500], oo: [520, 920, 2650], y: [300, 1850, 2350], eu: [480, 1550, 2500], l: [380, 1300, 2600],
};

// « keys » : suite d'instants [t, hauteur, voix, souffle, voyelle, sifflante].
function speak(sr, keys, { tract = 1, seed = 1, vibrato = 0.025, rough = 0, breath = 0.05, jitter = 0.012, open = 0.62, level = 0.85, effort = 0 } = {}) {
  const r = hazard(seed);
  const length = Math.ceil(keys[keys.length - 1][0] * sr);
  const out = new Float32Array(length);
  const F = [resonance(sr), resonance(sr), resonance(sr), resonance(sr), resonance(sr)];
  const hissBand = band(sr), ring = band(sr), edge = band(sr);
  hissBand.set(6200, 1.6);
  // Quand on crie, la voix « porte » : un bloc d'aigus vers 2 500 et 3 500 Hz s'ajoute.
  ring.set(2500 * tract, 1.8);
  edge.set(3600 * tract, 2.2);
  let phase = 0, k = 0, last = 0, drift = 0, shimmer = 1, wobble = 0;
  for (let i = 0; i < length; i++) {
    const t = i / sr;
    while (k < keys.length - 2 && t >= keys[k + 1][0]) k++;
    const A = keys[k], B = keys[k + 1];
    const x = Math.min(1, Math.max(0, (t - A[0]) / Math.max(1e-4, B[0] - A[0])));
    const s = x * x * (3 - 2 * x);
    const mix = (j, d = 0) => (A[j] ?? d) + ((B[j] ?? d) - (A[j] ?? d)) * s;
    let f0 = mix(1);
    const voiced = mix(2), air = mix(3), hiss = mix(5);
    f0 *= 1 + vibrato * Math.sin(TAU * 5.6 * t) * Math.min(1, t / 0.3) + drift;
    phase += f0 / sr;
    if (phase >= 1) {
      phase -= 1;
      drift = (r() * 2 - 1) * jitter;
      shimmer = 1 + (r() * 2 - 1) * 0.09;
    }
    // Les cordes vocales : une bouffée d'air qui s'ouvre lentement et se referme net.
    const up = open * 0.68, down = open * 0.32;
    const flow = phase < up ? 0.5 * (1 - Math.cos((Math.PI * phase) / up)) : phase < up + down ? Math.cos((Math.PI * (phase - up)) / (2 * down)) : 0;
    const pulse = (flow - last) * (sr / f0) * 0.16;
    last = flow;
    const noise = r() * 2 - 1;
    let source = voiced * shimmer * pulse + noise * (air * 0.16 + voiced * breath * (phase < open ? 0.5 : 0.12));
    // La raucité d'un cri : l'amplitude tremble des dizaines de fois par seconde.
    if (rough) {
      wobble += (TAU * (72 + 14 * Math.sin(TAU * 3.1 * t))) / sr;
      source *= 1 - rough * 0.5 * (1 + Math.sin(wobble)) * voiced;
    }
    if (i % 32 === 0) {
      const a = V[A[4]], b = V[B[4]];
      const f = [0, 1, 2].map((j) => (a[j] + (b[j] - a[j]) * s) * tract);
      // Une voix très aiguë ouvre la bouche : le premier formant suit la hauteur.
      f[0] = Math.max(f[0], f0 * 1.04);
      F[0].set(f[0], 90 + f0 * 0.08);
      F[1].set(Math.max(f[1], f[0] + 250), 110);
      F[2].set(f[2], 170);
      F[3].set(3600 * tract, 260);
      F[4].set(4600 * tract, 380);
    }
    let y = source;
    for (const res of F) y = res.run(y);
    if (effort) y += effort * (ring.run(source) * 2.4 + edge.run(source) * 1.5);
    out[i] = y + hiss * hissBand.run(noise) * 2.2;
  }
  // Le rayonnement des lèvres relève un peu les aigus.
  for (let i = length - 1; i > 0; i--) out[i] -= 0.55 * out[i - 1];
  return finish(sr, out, level);
}

// Les exclamations. « p » : hauteur de la voix (0,7 grave, 1 moyenne, 1,7 enfant aigu).
const talk = (p) => ({ f: 250 * p, tract: p ** 0.28 });

const WORDS = {
  youhou: (f) => [[0, f, 0, 0, 'i'], [0.035, f * 1.1, 0.8, 0, 'i'], [0.11, f * 1.3, 1, 0, 'u'], [0.25, f * 1.35, 0.8, 0, 'u'], [0.29, f * 1.4, 0, 0.7, 'u'],
    [0.37, f * 1.7, 0, 0.8, 'u'], [0.42, f * 1.95, 0.9, 0.1, 'oo'], [0.6, f * 2.45, 1, 0, 'oo'], [0.95, f * 2.35, 0.85, 0, 'oo'], [1.2, f * 1.75, 0, 0.05, 'oo']],
  youpi: (f) => [[0, f * 1.2, 0, 0, 'i'], [0.03, f * 1.3, 0.85, 0, 'i'], [0.1, f * 1.45, 1, 0, 'u'], [0.19, f * 1.5, 0.9, 0, 'u'], [0.215, f * 1.5, 0, 0, 'u'],
    [0.3, f * 1.7, 0, 0, 'i'], [0.315, f * 1.8, 0, 0.9, 'i'], [0.345, f * 2.1, 1, 0.1, 'i'], [0.55, f * 2.55, 1, 0, 'i'], [0.8, f * 1.9, 0, 0.1, 'i']],
  ouais: (f) => [[0, f * 1.2, 0, 0, 'u'], [0.045, f * 1.35, 0.9, 0, 'u'], [0.15, f * 1.75, 1, 0, 'a'], [0.45, f * 2.2, 1, 0.05, 'a'], [0.72, f * 2, 0.9, 0.05, 'e'], [0.98, f * 1.4, 0, 0.1, 'i']],
  wouhou: (f) => [[0, f * 1.3, 0, 0, 'u'], [0.05, f * 1.5, 0.9, 0, 'u'], [0.35, f * 2.5, 1, 0, 'o'], [0.5, f * 2.4, 0.8, 0.05, 'u'], [0.55, f * 2.3, 0, 0.6, 'oo'],
    [0.64, f * 2.6, 1, 0.05, 'oo'], [1.05, f * 2.75, 0.9, 0, 'oo'], [1.35, f * 2, 0, 0.1, 'oo']],
  oh: (f) => [[0, f, 0, 0.2, 'o'], [0.035, f * 1.08, 0.9, 0.05, 'o'], [0.22, f * 1.75, 1, 0, 'o'], [0.34, f * 1.65, 0.7, 0, 'o'], [0.46, f * 1.45, 0, 0.05, 'o']],
  aie: (f) => [[0, f * 1.6, 0, 0, 'a'], [0.02, f * 1.9, 1, 0.05, 'a'], [0.15, f * 1.85, 1, 0, 'a'], [0.3, f * 1.35, 0.9, 0, 'i'], [0.44, f, 0.55, 0.1, 'i'], [0.54, f * 0.9, 0, 0.1, 'i']],
  hop: (f) => [[0, f * 1.1, 0, 0.7, 'o'], [0.05, f * 1.2, 0.5, 0.3, 'o'], [0.09, f * 1.45, 1, 0, 'o'], [0.15, f * 1.6, 0.8, 0, 'o'], [0.19, f * 1.6, 0, 0, 'o']],
  salut: (f) => [[0, f, 0, 0, 'a', 0], [0.03, f, 0, 0, 'a', 0.8], [0.1, f * 1.05, 0, 0, 'a', 0.5], [0.13, f * 1.2, 1, 0, 'a', 0], [0.23, f * 1.25, 0.9, 0, 'a', 0],
    [0.27, f * 1.22, 0.55, 0, 'l', 0], [0.33, f * 1.3, 1, 0, 'y', 0], [0.47, f * 1.05, 0.8, 0, 'y', 0], [0.56, f, 0, 0.05, 'y', 0]],
};

// Deux exclamations de plus : un « yaha ! » qui bondit, et un long « ouuuh » qui monte et redescend.
WORDS.yaha = (f) => [[0, f * 1.2, 0, 0, 'i'], [0.03, f * 1.35, 0.8, 0, 'i'], [0.1, f * 1.7, 1, 0, 'a'], [0.24, f * 1.8, 0.9, 0.05, 'a'], [0.28, f * 1.8, 0, 0.7, 'a'],
  [0.35, f * 2.1, 0.95, 0.2, 'a'], [0.55, f * 2.5, 1, 0.05, 'a'], [0.8, f * 2.3, 0.8, 0.05, 'a'], [1.02, f * 1.6, 0, 0.1, 'a']];
WORDS.ouh = (f) => [[0, f * 1.3, 0, 0.1, 'u'], [0.06, f * 1.45, 0.85, 0.05, 'u'], [0.4, f * 2.3, 1, 0, 'oo'], [0.75, f * 2.6, 1, 0, 'oo'], [1.05, f * 2.1, 0.8, 0.05, 'u'], [1.3, f * 1.5, 0, 0.1, 'u']];

// Personne ne crie deux fois pareil : d'une prise à l'autre, le rythme, la hauteur et l'élan changent.
function humain(keys, seed) {
  if (seed <= 1) return keys;
  const r = hazard(seed * 31 + 11), pace = 0.86 + r() * 0.34, lift = 0.94 + r() * 0.14;
  let t = 0, before = 0;
  return keys.map(([at, pitch, ...rest]) => {
    t += (at - before) * pace * (0.9 + r() * 0.22);
    before = at;
    return [t, pitch * lift * (0.97 + r() * 0.06), ...rest];
  });
}

// Un rire : des « ha » qui descendent, chacun précédé de son souffle.
function laugh(f, seed) {
  const r = hazard(seed * 7 + 3), keys = [[0, f * 1.6, 0, 0, 'a']];
  let t = 0.01, pitch = f * (1.7 + r() * 0.2);
  const count = 4 + Math.floor(r() * 3);
  for (let n = 0; n < count; n++) {
    keys.push([t + 0.035, pitch, 0, 0.75, 'a'], [t + 0.055, pitch * 1.04, 0.9, 0.2, 'a'], [t + 0.11, pitch * 0.93, 0.7, 0.15, 'a'], [t + 0.135, pitch * 0.9, 0, 0.1, 'a']);
    t += 0.15 + r() * 0.035;
    pitch *= 0.945;
  }
  keys.push([t + 0.12, pitch, 0, 0, 'a']);
  return keys;
}

// Un cri : il monte d'un coup, tient très haut, puis se brise.
function scream(f, seed) {
  const r = hazard(seed * 13 + 5), top = f * (3.5 + r() * 0.7), long = 0.9 + r() * 0.6;
  const vowel = seed % 3 === 1 ? 'e' : 'a';
  return [[0, f * 1.7, 0, 0.3, 'a'], [0.045, f * 2.6, 0.95, 0.4, 'a'], [0.2, top, 1, 0.3, vowel], [0.2 + long * 0.45, top * (0.92 + r() * 0.12), 1, 0.3, 'a'],
    [0.2 + long * 0.8, top * 0.88, 0.85, 0.35, 'a'], [0.2 + long, top * 0.62, 0.45, 0.4, 'e'], [0.34 + long, top * 0.5, 0, 0.1, 'e']];
}

export function voix(sr, kind, pitch = 1, seed = 1) {
  const { f, tract } = talk(pitch);
  const o = { tract, seed };
  if (kind === 'peur' || kind === 'cri') return speak(sr, scream(f, seed), { ...o, rough: kind === 'cri' ? 0.5 : 0.3, breath: 0.22, jitter: 0.022, vibrato: 0.035, open: 0.42, effort: 0.9 });
  if (kind === 'rire') return speak(sr, laugh(f, seed), { ...o, breath: 0.12, vibrato: 0, level: 0.75 });
  const word = WORDS[kind] ?? WORDS.oh;
  const shout = ['youhou', 'wouhou', 'ouais', 'youpi', 'yaha', 'ouh', 'aie'].includes(kind);
  return speak(sr, humain(word(f), seed), { ...o, breath: 0.07 + (seed % 3) * 0.03, vibrato: ['youhou', 'wouhou', 'ouh'].includes(kind) ? 0.035 : 0.012, open: shout ? 0.42 : 0.56, effort: shout ? 1.1 : 0.35 });
}

// ---------- Les animaux de la ferme ----------
// La même source que pour les voix, avec une gorge plus longue ou plus courte et un autre rythme.
const trill = (f, from, to, rate, vowel, { depth = 0.035, soft = 0.55 } = {}) => {
  // Un bêlement : la voix et la hauteur battent « rate » fois par seconde.
  const keys = [[0, f * 0.9, 0, 0.2, vowel]];
  for (let t = from, n = 0; t < to; t += 0.5 / rate, n++) keys.push([t, f * (1 + (n % 2 ? -depth : depth)), n % 2 ? soft : 1, 0.07, vowel]);
  keys.push([to + 0.09, f * 0.85, 0, 0.05, vowel]);
  return keys;
};
// Des sons brefs et séparés : grognements, caquets, aboiements.
const bursts = (list) => {
  const keys = [[0, list[0][1], 0, 0, list[0][4] ?? 'a']];
  for (const [at, f, length, air = 0.1, vowel = 'a', drop = 0.85] of list) {
    keys.push([at, f * 0.92, 0, air, vowel], [at + length * 0.25, f, 1, air * 0.6, vowel], [at + length * 0.7, f * ((1 + drop) / 2), 0.8, air * 0.5, vowel], [at + length, f * drop, 0, air * 0.3, vowel]);
  }
  return keys;
};
// Un pépiement : des sifflets très courts qui montent.
function chirp(sr, count, seed) {
  const r = hazard(seed), out = new Float32Array(Math.ceil(sr * (count * 0.17 + 0.1)));
  for (let n = 0; n < count; n++) {
    const start = Math.round((n * 0.17 + r() * 0.03) * sr), length = Math.round(0.085 * sr), base = 3100 + r() * 700;
    let phase = 0;
    for (let i = 0; i < length && start + i < out.length; i++) {
      const x = i / length;
      phase += (base * (1 + 0.45 * Math.sin(x * Math.PI))) / sr;
      out[start + i] += Math.sin(TAU * phase) * Math.sin(x * Math.PI) ** 2;
    }
  }
  return out;
}

export function cri(sr, kind, seed = 1) {
  const voice = (keys, o) => speak(sr, keys, { seed, ...o });
  if (kind === 'poussin') return finish(sr, chirp(sr, 4, seed), 0.55);
  if (kind === 'lapin') return finish(sr, chirp(sr, 2, seed + 7), 0.22);
  if (kind === 'vache' || kind === 'veau') {
    const k = kind === 'veau' ? 1.75 : 1, t = kind === 'veau' ? 0.6 : 1;
    return voice([[0, 92 * k, 0, 0.2, 'u'], [0.14 * t, 104 * k, 0.8, 0.1, 'u'], [0.55 * t, 138 * k, 1, 0.07, 'o'], [1.15 * t, 130 * k, 1, 0.07, 'o'], [1.55 * t, 102 * k, 0.6, 0.14, 'u'], [1.75 * t, 90 * k, 0, 0.08, 'u']],
      { tract: kind === 'veau' ? 0.82 : 0.6, rough: 0.14, breath: 0.1, vibrato: 0.015, open: 0.55 });
  }
  if (kind === 'mouton') return voice(trill(300, 0.05, 1, 9, 'e'), { tract: 0.9, breath: 0.14, rough: 0.2 });
  if (kind === 'agneau') return voice(trill(540, 0.04, 0.6, 10, 'e'), { tract: 1.15, breath: 0.12 });
  if (kind === 'chevre') return voice(trill(420, 0.04, 0.85, 13, 'a', { depth: 0.06, soft: 0.35 }), { tract: 1, breath: 0.16, rough: 0.3 });
  if (kind === 'cochon') return voice(bursts([[0.02, 108, 0.17, 0.6, 'o'], [0.24, 122, 0.14, 0.6, 'u'], [0.45, 98, 0.26, 0.7, 'o']]), { tract: 0.7, rough: 0.85, breath: 0.35, jitter: 0.06, open: 0.45 });
  if (kind === 'porcelet') return voice(bursts([[0.02, 760, 0.2, 0.3, 'i', 1.2], [0.3, 840, 0.26, 0.3, 'i', 0.75]]), { tract: 1.25, rough: 0.5, breath: 0.2, effort: 0.6 });
  if (kind === 'cheval' || kind === 'poney') {
    // Le hennissement : la voix part très haut, tremble de plus en plus large et retombe.
    const k = kind === 'poney' ? 1.25 : 1, keys = [[0, 620 * k, 0, 0.5, 'i']];
    for (let t = 0.05, n = 0; t < 1.25; t += 0.052, n++) {
      const f = (900 - 420 * (t / 1.25)) * k * (1 + (n % 2 ? -1 : 1) * (0.03 + 0.11 * (t / 1.25)));
      keys.push([t, f, t > 1.05 ? 0.55 : 1, 0.2, t < 0.7 ? 'i' : 'e']);
    }
    keys.push([1.34, 300 * k, 0, 0.1, 'e'], [1.42, 110, 0, 0.9, 'u'], [1.66, 100, 0, 0, 'u']);
    return voice(keys, { tract: 0.85, breath: 0.2, rough: 0.25, open: 0.45, effort: 0.5 });
  }
  if (kind === 'ane') return voice(bursts([[0.02, 540, 0.34, 0.4, 'i', 1.1], [0.42, 215, 0.55, 0.3, 'a', 0.8], [1.08, 560, 0.32, 0.4, 'i', 1.1], [1.46, 200, 0.7, 0.3, 'a', 0.7]]), { tract: 0.8, rough: 0.45, breath: 0.2, effort: 0.7, open: 0.42 });
  if (kind === 'poule') return voice(bursts([[0.02, 430, 0.07, 0.3, 'o'], [0.16, 450, 0.07, 0.3, 'o'], [0.3, 440, 0.07, 0.3, 'o'], [0.46, 660, 0.28, 0.2, 'a', 0.72]]), { tract: 1.35, rough: 0.35, breath: 0.15 });
  if (kind === 'coq') return voice([...bursts([[0.02, 520, 0.11, 0.2, 'o'], [0.19, 590, 0.11, 0.2, 'o'], [0.36, 790, 0.2, 0.2, 'i', 1.05]]), [0.6, 760, 0, 0.2, 'oo'], [0.66, 840, 1, 0.1, 'oo'], [1.15, 870, 1, 0.1, 'oo'], [1.55, 560, 0.5, 0.2, 'o'], [1.68, 480, 0, 0.1, 'o']], { tract: 1.2, rough: 0.3, breath: 0.12, effort: 0.8, open: 0.42 });
  if (kind === 'canard') return voice(bursts([[0.02, 340, 0.19, 0.25, 'a', 0.75], [0.27, 320, 0.17, 0.25, 'a', 0.75], [0.49, 300, 0.21, 0.25, 'a', 0.7]]), { tract: 1.12, rough: 0.55, breath: 0.1, open: 0.35 });
  if (kind === 'chien') return voice(bursts([[0.02, 340, 0.17, 0.45, 'a', 0.6], [0.3, 360, 0.19, 0.45, 'a', 0.55]]), { tract: 0.95, rough: 0.55, breath: 0.3, effort: 0.6, jitter: 0.03 });
  // Le chat : « mi-a-ou ».
  return voice([[0, 520, 0, 0, 'i'], [0.08, 610, 0.8, 0.03, 'i'], [0.3, 800, 1, 0.02, 'a'], [0.55, 720, 0.95, 0.02, 'a'], [0.8, 520, 0.6, 0.05, 'u'], [0.92, 470, 0, 0.03, 'u']], { tract: 1.25, vibrato: 0.02, breath: 0.06 });
}

// ---------- Les klaxons, sonnettes et trompes ----------
// Une anche ou une lame qui vibre : une onde riche, écrêtée, puis la caisse qui résonne.
function reed(sr, notes, seconds, { body = 2400, q = 1.4, drive = 2.6, attack = 0.012, release = 0.04, bend = 0, seed = 1 } = {}) {
  const r = hazard(seed), length = Math.ceil(sr * seconds), out = new Float32Array(length);
  const box = band(sr), low = band(sr);
  box.set(body, q);
  low.set(body * 0.36, 1);
  const phases = notes.map(() => r());
  for (let i = 0; i < length; i++) {
    const t = i / sr;
    const env = Math.min(1, t / attack) * Math.min(1, (seconds - t) / release);
    const scoop = 1 - bend * Math.exp(-t / 0.03);
    let x = 0;
    notes.forEach((freq, n) => {
      phases[n] += (freq * scoop * (1 + Math.sin(TAU * 31 * t + n) * 0.0025)) / sr;
      phases[n] -= Math.floor(phases[n]);
      // Une impulsion étroite : tous les harmoniques, comme une membrane de klaxon.
      x += phases[n] < 0.32 ? 1 - phases[n] / 0.16 : -0.35;
    });
    const hard = Math.tanh((x / notes.length) * drive);
    out[i] = (hard * 0.35 + box.run(hard) * 1.6 + low.run(hard) * 0.7) * env;
  }
  return out;
}

const join = (sr, parts, gap) => {
  const space = Math.round(sr * gap), total = parts.reduce((n, p) => n + p.length + space, 0) - space;
  const out = new Float32Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length + space;
  }
  return out;
};

// Une cloche : des partiels qui ne s'accordent pas et s'éteignent chacun à son rythme.
function bell(sr, f, strikes, seconds, seed) {
  const r = hazard(seed), out = new Float32Array(Math.ceil(sr * seconds));
  const partials = [[1, 1, 0.5], [2.76, 0.6, 0.32], [5.4, 0.35, 0.18], [8.93, 0.2, 0.09]];
  for (const at of strikes) {
    const start = Math.round(at * sr), force = 0.7 + r() * 0.3;
    for (let i = start; i < out.length; i++) {
      const t = (i - start) / sr;
      let v = (r() * 2 - 1) * Math.exp(-t / 0.002) * 0.4;
      for (const [ratio, gain, decay] of partials) v += Math.sin(TAU * f * ratio * t) * gain * Math.exp(-t / decay);
      out[i] += v * force;
    }
  }
  return out;
}

export function klaxon(sr, kind = 'auto', seed = 1) {
  if (kind === 'auto') {
    // Deux notes à la tierce, en deux coups : « tut-tuuut ».
    const notes = [405, 508];
    return finish(sr, join(sr, [reed(sr, notes, 0.16, { seed }), reed(sr, notes, 0.42, { seed: seed + 1 })], 0.085), 0.8);
  }
  if (kind === 'poire') {
    // La trompe à poire : « pouet-pouet ».
    const one = (s) => reed(sr, [233], 0.21, { body: 980, q: 2.6, drive: 3.2, attack: 0.025, release: 0.09, bend: 0.14, seed: s });
    return finish(sr, join(sr, [one(seed), one(seed + 2)], 0.09), 0.8);
  }
  if (kind === 'corne') return finish(sr, reed(sr, [131, 165, 196], 1.5, { body: 620, q: 1.1, drive: 1.8, attack: 0.14, release: 0.35, bend: 0.06, seed }), 0.8);
  // La sonnette de vélo : « dring-dring ».
  const strikes = [];
  for (const start of [0, 0.36]) for (let i = 0; i < 5; i++) strikes.push(start + i * 0.034);
  return finish(sr, bell(sr, 2180, strikes, 1.2, seed), 0.7);
}

// ---------- Les sifflets ----------
export function sifflet(sr, kind = 'train', seed = 1) {
  const r = hazard(seed);
  if (kind === 'train') {
    // La vapeur : trois tuyaux accordés et beaucoup de souffle ; un coup bref, puis un long.
    const blow = (seconds) => {
      const length = Math.ceil(sr * seconds), out = new Float32Array(length);
      const pipes = [370, 466, 556].map((f) => {
        const air = band(sr), air2 = band(sr);
        return { f, phase: r(), air, air2 };
      });
      for (let i = 0; i < length; i++) {
        const t = i / sr;
        const env = Math.min(1, t / 0.09) * Math.min(1, (seconds - t) / 0.22);
        // La pression monte puis retombe : la note aussi.
        const press = 1 - 0.09 * Math.exp(-t / 0.07) - 0.05 * Math.max(0, 1 - (seconds - t) / 0.22);
        const noise = r() * 2 - 1;
        let v = 0;
        for (const p of pipes) {
          const f = p.f * press * (1 + Math.sin(TAU * 6.3 * t + p.f) * 0.004 + (r() - 0.5) * 0.004);
          p.phase += f / sr;
          if (i % 64 === 0) (p.air.set(f, 22), p.air2.set(f * 3, 14));
          v += Math.sin(TAU * p.phase) * 0.5 + Math.sin(TAU * p.phase * 3) * 0.14 + p.air.run(noise) * 3.2 + p.air2.run(noise) * 1.1;
        }
        out[i] = (v + noise * 0.09) * env;
      }
      return out;
    };
    return finish(sr, join(sr, [blow(0.55), blow(1.35)], 0.14), 0.8);
  }
  if (kind === 'arbitre') {
    // Le sifflet à roulette : la bille hache le son une trentaine de fois par seconde.
    const seconds = 0.6, length = Math.ceil(sr * seconds), out = new Float32Array(length), air = band(sr);
    air.set(3300, 6);
    let p1 = 0, p2 = 0, ball = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sr;
      const env = Math.min(1, t / 0.025) * Math.min(1, (seconds - t) / 0.06);
      ball += (TAU * (38 + 7 * Math.sin(TAU * 4 * t))) / sr;
      const pea = Math.sin(ball);
      p1 += (2900 + 190 * pea) / sr;
      p2 += (3420 + 220 * pea) / sr;
      out[i] = (Math.sin(TAU * p1) + 0.6 * Math.sin(TAU * p2) + air.run(r() * 2 - 1) * 2.4) * (0.62 + 0.38 * pea) * env;
    }
    return finish(sr, out, 0.6);
  }
  // Le sifflement d'une personne : « fuit-fuiou ».
  const sweep = (seconds, from, to, s) => {
    const length = Math.ceil(sr * seconds), out = new Float32Array(length), air = band(sr), rr = hazard(s);
    let phase = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sr, x = t / seconds;
      const env = Math.min(1, t / 0.035) * Math.min(1, (seconds - t) / 0.05);
      const f = from * (to / from) ** (x * x * (3 - 2 * x)) * (1 + Math.sin(TAU * 7 * t) * 0.006);
      phase += f / sr;
      if (i % 64 === 0) air.set(f, 14);
      out[i] = (Math.sin(TAU * phase) + Math.sin(TAU * phase * 2) * 0.05 + air.run(rr() * 2 - 1) * 1.5) * env;
    }
    return out;
  };
  return finish(sr, join(sr, [sweep(0.2, 1350, 2300, seed), sweep(0.46, 2350, 1200, seed + 4)], 0.07), 0.6);
}

// ---------- La foule ----------
// Des mains qui claquent, chacune à son rythme, et quelques voix qui lancent leur joie.
export function foule(sr, seed = 1) {
  const r = hazard(seed * 31 + 11), seconds = 2.3, out = new Float32Array(Math.ceil(sr * seconds));
  const claps = band(sr);
  for (let person = 0; person < 26; person++) {
    const beat = 0.19 + r() * 0.11, tone = 900 + r() * 1700, force = 0.25 + r() * 0.55;
    for (let at = r() * beat; at < seconds - 0.1; at += beat * (0.9 + r() * 0.2)) {
      const start = Math.round(at * sr), length = Math.round(sr * 0.03);
      // La salve monte vite puis retombe lentement.
      const swell = Math.min(1, at / 0.25) * Math.min(1, (seconds - at) / 0.9);
      claps.set(tone * (0.9 + r() * 0.2), 1.3);
      for (let i = 0; i < length && start + i < out.length; i++) out[start + i] += claps.run(r() * 2 - 1) * Math.exp(-i / (sr * 0.006)) * force * swell;
    }
  }
  let max = 0;
  for (const v of out) max = Math.max(max, Math.abs(v));
  const shouts = [['ouais', 0.8], ['wouhou', 1.25], ['ouais', 1.5], ['youhou', 1.05]];
  shouts.forEach(([kind, pitch], n) => {
    const voice = voix(sr, kind, pitch * (0.93 + r() * 0.14), seed + n), start = Math.round((0.03 + n * 0.11 + r() * 0.2) * sr);
    for (let i = 0; i < voice.length && start + i < out.length; i++) out[start + i] += voice[i] * max * 0.42;
  });
  return finish(sr, out, 0.75);
}
