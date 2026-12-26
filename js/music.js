// Musique de fête foraine et ambiances, entièrement fabriquées par le navigateur. Airs originaux.

const freq = (m) => 440 * 2 ** ((m - 69) / 12);
const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// « E5:1 G5:.5 -:2 » : note et durée en temps ; « - » est un silence.
function bars(lines) {
  return lines.map((line) => {
    let at = 0;
    return line.split(' ').map((token) => {
      const [name, length] = token.split(':');
      const beats = Number(length);
      const m = name === '-' ? null : 12 * (Number(name.slice(-1)) + 1) + STEPS[name[0]] + (name.includes('#') ? 1 : 0);
      const note = { at, beats, m };
      at += beats;
      return note;
    }).filter((n) => n.m != null);
  });
}

const CHORDS = {
  C: [48, 60, 64, 67], G7: [43, 59, 62, 65], F: [41, 60, 65, 69], G: [43, 59, 62, 67], D7: [38, 60, 62, 66], A7: [45, 61, 64, 67],
  Dm: [38, 62, 65, 69], Bb: [46, 62, 65, 70], Gm: [43, 62, 67, 70], D: [38, 62, 66, 69], Bm: [47, 62, 66, 71], A: [45, 61, 64, 69],
  'F#m': [42, 61, 66, 69], Am: [45, 60, 64, 69], C7: [48, 60, 64, 70], E7: [40, 59, 62, 68],
  Cm: [48, 60, 63, 67], Eb: [39, 58, 63, 67], Em: [40, 59, 64, 67],
};

const TRACKS = {
  // Entrée du parc : valse d'orgue de manège.
  foire: {
    bpm: 172, beats: 3, chords: 'C C G7 G7 G7 G7 C C F F C C G7 G7 C C',
    tune: bars(['E5:1 G5:1 C6:1', 'B5:.5 A5:.5 G5:2', 'F5:1 G5:1 D6:1', 'C6:.5 B5:.5 A5:1 G5:1', 'D5:1 F5:1 B5:1', 'A5:.5 G5:.5 F5:2', 'E5:1 G5:1 E5:1', 'C5:2 G4:1',
      'A5:2 F5:1', 'A5:.5 A#5:.5 C6:2', 'G5:2 E5:1', 'G5:.5 A5:.5 G5:1 E5:1', 'F5:1 E5:1 D5:1', 'B4:1 D5:1 F5:1', 'E5:1 G5:1 B5:1', 'C6:2 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pluck(t, freq(i % 2 ? root + 7 : root), 0.2, 0.5);
      for (const b of [1, 2]) {
        for (const n of chord) m.organ(t + b * spb, freq(n), spb * 0.5, 0.028);
        m.hat(t + b * spb, 0.02);
      }
      for (const n of tune) {
        m.organ(t + n.at * spb, freq(n.m), n.beats * spb * 0.92, 0.085);
        if (i >= 8) m.bell(t + n.at * spb, freq(n.m + 12), 0.025);
      }
      if (i % 4 === 0) m.bell(t, freq(chord[0] + 24), 0.05);
    },
  },
  // Montagnes russes : galop.
  montagnes: {
    bpm: 148, beats: 2, chords: 'G G D7 D7 D7 D7 G G C C G G A7 A7 D7 D7',
    tune: bars(['G5:.5 B5:.5 D6:.5 B5:.5', 'E6:.5 D6:.5 B5:.5 G5:.5', 'A5:.5 F#5:.5 A5:.5 C6:.5', 'B5:.5 A5:.5 F#5:.5 D5:.5', 'F#5:.5 A5:.5 C6:.5 E6:.5', 'D6:1 C6:.5 A5:.5', 'B5:.5 D6:.5 G6:.5 D6:.5', 'G5:1 D5:1',
      'E6:.5 E6:.5 G6:.5 E6:.5', 'C6:.5 E6:.5 G5:.5 C6:.5', 'D6:.5 D6:.5 B5:.5 D6:.5', 'G5:.5 B5:.5 D6:.5 B5:.5', 'C#6:.5 E6:.5 A5:.5 E6:.5', 'G6:.5 E6:.5 C#6:.5 A5:.5', 'D6:.5 F#6:.5 A6:.5 F#6:.5', 'D6:.5 C6:.5 A5:.5 F#5:.5']),
    bar(m, i, [root, ...chord], tune, spb, t, { energy }) {
      const drum = 0.35 + energy * 0.9;
      for (const b of [0, 1]) {
        m.kick(t + b * spb, 0.28 * drum);
        m.pluck(t + b * spb, freq(b ? root + 7 : root), 0.16, 0.28);
        m.snare(t + (b + 0.5) * spb, 0.1 * drum);
        for (const n of chord) m.organ(t + (b + 0.5) * spb, freq(n), spb * 0.3, 0.022);
        m.hat(t + b * spb, 0.03 * drum);
        m.hat(t + (b + 0.5) * spb, 0.02 * drum);
      }
      for (const n of tune) {
        if (i < 8) m.brass(t + n.at * spb, freq(n.m - 12), n.beats * spb * 0.85, 0.05 + energy * 0.02);
        m.organ(t + n.at * spb, freq(n.m), n.beats * spb * 0.85, i < 8 ? 0.035 : 0.075);
        if (i >= 8) m.bell(t + n.at * spb, freq(n.m + 12), 0.018);
      }
      if (i === 7 || i === 15) m.cymbal(t + spb, 0.05 * drum);
    },
  },
  // Promenade : marche balancée, sifflotée.
  promenade: {
    bpm: 108, beats: 4, chords: 'F Dm Bb C F Dm Gm C',
    tune: bars(['C6:1 A5:.5 C6:.5 F6:1 C6:1', 'D6:1 A5:.5 D6:.5 F6:2', 'D6:.5 C6:.5 A#5:1 D6:1 F6:1', 'E6:1 D6:.5 C6:.5 G5:2', 'A5:1 C6:1 F6:.5 E6:.5 D6:1', 'F6:1 D6:.5 A5:.5 D6:2', 'A#5:.5 D6:.5 G6:1 F6:.5 E6:.5 D6:1', 'C6:1.5 G5:.5 C6:2']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      const swing = (b) => (b % 1 ? Math.floor(b) + 0.62 : b) * spb;
      for (let b = 0; b < 4; b++) {
        if (b % 2 === 0) m.pluck(t + b * spb, freq(b ? root + 7 : root), 0.17, 0.45);
        else {
          for (const n of chord) m.pluck(t + b * spb, freq(n), 0.04, 0.22);
          m.wood(t + b * spb, 900, 0.07);
        }
        m.hat(t + b * spb, 0.018);
        m.hat(t + swing(b + 0.5), 0.011);
      }
      for (const n of tune) m.whistle(t + swing(n.at), freq(n.m), n.beats * spb * 0.9, 0.055);
    },
  },
  // Balade en barque : boîte à musique.
  balade: {
    bpm: 66, beats: 4, chords: 'D Bm G A D F#m G A',
    tune: bars(['F#5:2 A5:2', 'D5:3 -:1', 'B5:2 G5:2', 'A5:3 -:1', 'D6:2 A5:2', 'C#6:3 -:1', 'B5:1 D6:1 G5:2', 'E5:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pad(t, freq(root), 4 * spb, 0.03);
      for (const n of chord) m.pad(t, freq(n), 4 * spb, 0.014);
      const arp = [0, 1, 2, 1, 0, 1, 2, 1];
      arp.forEach((k, step) => m.bell(t + step * 0.5 * spb, freq(chord[k] + 12), 0.016));
      for (const n of tune) m.bell(t + n.at * spb, freq(n.m), 0.075);
    },
  },
  // Dominos : la musique grossit à mesure que la chute avance.
  dominos: {
    bpm: 100, beats: 4, chords: 'Am F C G',
    tune: bars(['A5:2 E6:2', 'F6:2 C6:2', 'G6:2 E6:2', 'D6:1 E6:1 F6:1 G6:1']),
    bar(m, i, [root, ...chord], tune, spb, t, { falling, progress }) {
      for (const n of chord) m.pad(t, freq(n), 4 * spb, 0.012);
      if (!falling) {
        for (let b = 0; b < 4; b++) m.wood(t + b * spb, b ? 700 : 950, 0.03);
        m.pluck(t, freq(root + 12), 0.07, 0.6);
        m.pluck(t + 2.5 * spb, freq(chord[2]), 0.04, 0.5);
        return;
      }
      const ostinato = [root + 12, chord[1] - 12, chord[0], chord[1] - 12, chord[2] - 12, chord[1] - 12, chord[0], chord[1] - 12];
      ostinato.forEach((n, step) => m.pluck(t + step * 0.5 * spb, freq(n + 12), step % 4 ? 0.032 : 0.05, 0.2));
      for (let b = 0; b < 4; b++) m.wood(t + b * spb, 850, 0.025);
      if (progress > 0.12) for (const b of [0, 2]) m.pluck(t + b * spb, freq(root), 0.15, 0.7);
      if (progress > 0.3) {
        m.kick(t, 0.2);
        m.kick(t + 2 * spb, 0.2);
        for (const b of [1, 3]) m.snare(t + b * spb, 0.05);
      }
      if (progress > 0.5) {
        for (let step = 0; step < 8; step++) m.hat(t + step * 0.5 * spb, 0.016);
        for (const n of chord) m.organ(t, freq(n), 3.6 * spb, 0.014);
      }
      if (progress > 0.75) for (const n of tune) m.brass(t + n.at * spb, freq(n.m - 12), n.beats * spb * 0.9, 0.045);
    },
  },
  // Sous l'océan : nappes lentes et clochettes qui ondulent.
  abysses: {
    bpm: 58, beats: 4, chords: 'Am F C G Dm Bb F G',
    tune: bars(['E5:3 C5:1', 'A5:4', 'G5:2 E5:2', 'D5:4', 'F5:2 A5:2', 'D6:3 -:1', 'C6:2 A5:2', 'B5:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pad(t, freq(root), 4 * spb, 0.034);
      for (const n of chord) m.pad(t, freq(n), 4 * spb, 0.015);
      for (let k = 0; k < 6; k++) m.bell(t + k * 0.66 * spb, freq(chord[k % 3] + (k > 2 ? 24 : 12)), 0.01);
      for (const n of tune) m.pad(t + n.at * spb, freq(n.m), n.beats * spb, 0.028);
    },
  },
  // L'espace : arpèges lents et longue mélodie.
  cosmos: {
    bpm: 76, beats: 4, chords: 'Dm Bb F C Dm Gm Bb A',
    tune: bars(['A5:4', 'D6:2 F6:2', 'C6:4', 'G5:2 E6:2', 'F6:4', 'D6:2 A#5:2', 'F6:2 D6:2', 'E6:4']),
    bar(m, i, [root, ...chord], tune, spb, t, { energy }) {
      m.pad(t, freq(root - 12), 4 * spb, 0.05);
      for (const n of chord) m.pad(t, freq(n), 4 * spb, 0.012);
      for (let k = 0; k < 16; k++) m.pluck(t + k * 0.25 * spb, freq(chord[[0, 1, 2, 1][k % 4]] + (k % 8 < 4 ? 12 : 24)), 0.012 + energy * 0.012, 0.18);
      for (const n of tune) m.pad(t + n.at * spb, freq(n.m), n.beats * spb * 0.95, 0.036);
    },
  },
  // Les dinosaures : tambours et cuivres.
  jungle: {
    bpm: 112, beats: 4, chords: 'Dm Dm Bb C Dm Gm A7 Dm',
    tune: bars(['D5:1.5 F5:.5 A5:2', 'A5:.5 G5:.5 F5:1 D5:2', 'D5:1 F5:1 A#5:2', 'C6:1.5 A#5:.5 G5:2', 'A5:1 D6:1 C6:1 A5:1', 'G5:2 A#5:2', 'A5:1 C#6:1 E6:2', 'D6:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t, { energy }) {
      for (const [b, p] of [[0, 0.3], [0.75, 0.16], [1.5, 0.22], [2, 0.3], [3, 0.18], [3.5, 0.2]]) m.kick(t + b * spb, p * (0.7 + energy * 0.5));
      for (let k = 0; k < 8; k++) m.wood(t + k * 0.5 * spb, k % 3 ? 420 : 620, 0.045);
      m.pluck(t, freq(root), 0.16, 0.6);
      m.pluck(t + 2 * spb, freq(root + 7), 0.13, 0.6);
      for (const n of tune) m.brass(t + n.at * spb, freq(n.m - 12), n.beats * spb * 0.9, 0.055);
    },
  },
  // Neige et aurores : valse à grelots.
  flocons: {
    bpm: 132, beats: 3, chords: 'G D C G Am Bm C D',
    tune: bars(['B5:2 D6:1', 'A5:2 F#5:1', 'G5:1 A5:1 C6:1', 'B5:3', 'C6:2 E6:1', 'D6:2 F#6:1', 'E6:1 D6:1 C6:1', 'A5:2 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pluck(t, freq(root), 0.14, 0.7);
      for (const b of [1, 2]) for (const n of chord) m.pluck(t + b * spb, freq(n), 0.035, 0.25);
      for (let k = 0; k < 6; k++) m.hat(t + k * 0.5 * spb, k % 2 ? 0.01 : 0.022);
      for (const n of tune) {
        m.bell(t + n.at * spb, freq(n.m), 0.07);
        m.pad(t + n.at * spb, freq(n.m - 12), n.beats * spb, 0.012);
      }
    },
  },
  // Far West : cavalcade et harmonica sifflé.
  western: {
    bpm: 132, beats: 4, chords: 'G G C G Am G D7 G',
    tune: bars(['D6:1 B5:.5 D6:.5 G6:2', 'F#6:.5 E6:.5 D6:1 B5:2', 'E6:1 G6:1 E6:.5 D6:.5 C6:1', 'D6:3 -:1', 'C6:1 E6:1 A6:1.5 G6:.5', 'D6:1 B5:1 G5:2', 'F#5:.5 A5:.5 C6:1 E6:1 D6:1', 'G5:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      for (let b = 0; b < 4; b++) {
        m.pluck(t + b * spb, freq(b % 2 ? root + 7 : root), 0.15, 0.3);
        for (const n of chord) m.pluck(t + (b + 0.5) * spb, freq(n), 0.028, 0.14);
        for (const [k, p] of [[0, 0.06], [0.33, 0.03], [0.66, 0.045]]) m.wood(t + (b + k) * spb, k ? 1300 : 900, p);
      }
      for (const n of tune) m.whistle(t + n.at * spb, freq(n.m - 12), n.beats * spb * 0.92, 0.07);
    },
  },
  // Ville de nuit : pulsation électronique.
  neon: {
    bpm: 118, beats: 4, chords: 'Am F C G',
    tune: bars(['E6:.5 -:.5 E6:.5 C6:.5 A5:1 C6:1', 'F6:1.5 E6:.5 C6:2', 'G6:.5 -:.5 G6:.5 E6:.5 C6:1 E6:1', 'D6:1.5 B5:.5 G5:2']),
    bar(m, i, [root, ...chord], tune, spb, t, { energy }) {
      for (let b = 0; b < 4; b++) {
        m.kick(t + b * spb, 0.3);
        m.hat(t + (b + 0.5) * spb, 0.035);
        if (b % 2) m.snare(t + b * spb, 0.09);
        m.pluck(t + b * spb, freq(root), 0.12, 0.22);
        m.pluck(t + (b + 0.5) * spb, freq(root + 12), 0.1, 0.2);
        for (const n of chord) m.brass(t + (b + 0.5) * spb, freq(n), spb * 0.22, 0.016 + energy * 0.008);
      }
      for (const n of tune) m.organ(t + n.at * spb, freq(n.m - 12), n.beats * spb * 0.8, 0.06);
    },
  },
  // Forêt enchantée : flûte et harpe.
  feerie: {
    bpm: 84, beats: 3, chords: 'D A Bm F#m G D G A',
    tune: bars(['F#6:2 A6:1', 'E6:3', 'D6:1 F#6:1 B6:1', 'A6:2 C#6:1', 'B5:1 D6:1 G6:1', 'F#6:2 D6:1', 'G6:1 B6:1 D6:1', 'E6:3']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pad(t, freq(root), 3 * spb, 0.03);
      [0, 1, 2, 1, 2, 1].forEach((k, step) => m.pluck(t + step * 0.5 * spb, freq(chord[k] + 12), 0.028, 0.9));
      for (const n of tune) m.whistle(t + n.at * spb, freq(n.m - 12), n.beats * spb * 0.95, 0.045);
      if (i % 4 === 3) for (let k = 0; k < 5; k++) m.bell(t + (2 + k * 0.18) * spb, freq(chord[k % 3] + 36), 0.012);
    },
  },
};

// ---------- Les airs du parc : un par manège et un par coin de promenade ----------
const beatTune = (m, tune, t, spb, play) => { for (const n of tune) play(t + n.at * spb, freq(n.m), n.beats * spb, n.m); };

Object.assign(TRACKS, {
  // Carrousel : orgue de barbarie et clochettes.
  carrousel: {
    bpm: 150, beats: 3, chords: 'C Am F G7 C Am Dm G7',
    tune: bars(['G5:1 C6:1 E6:1', 'E6:2 C6:1', 'A5:1 C6:1 F6:1', 'D6:2 B5:1', 'E6:1 G6:1 E6:1', 'C6:1 A5:1 C6:1', 'F6:1 E6:1 D6:1', 'G5:2 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pluck(t, freq(root), 0.16, 0.45);
      for (const b of [1, 2]) for (const n of chord) m.organ(t + b * spb, freq(n), spb * 0.35, 0.022);
      for (let k = 0; k < 6; k++) m.wood(t + k * 0.5 * spb, 1650, k % 2 ? 0.006 : 0.014);
      beatTune(m, tune, t, spb, (at, f, length) => {
        m.organ(at, f, length * 0.88, 0.055);
        m.bell(at, f * 2, 0.022);
      });
    },
  },
  // Grande roue : une valse lente, comme en apesanteur.
  azur: {
    bpm: 88, beats: 3, chords: 'C G Am F C G F G',
    tune: bars(['E6:3', 'D6:2 B5:1', 'C6:3', 'A5:2 C6:1', 'G6:3', 'D6:2 G6:1', 'F6:2 A5:1', 'D6:3']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pad(t, freq(root), 3 * spb, 0.034);
      for (const n of chord) m.pad(t, freq(n), 3 * spb, 0.012);
      [0, 1, 2, 1, 2, 1].forEach((k, step) => m.bell(t + step * 0.5 * spb, freq(chord[k] + 12), 0.012));
      beatTune(m, tune, t, spb, (at, f, length) => {
        m.pad(at, f, length, 0.04);
        m.bell(at, f, 0.035);
      });
    },
  },
  // Chaises volantes : on s'envole.
  envol: {
    bpm: 168, beats: 3, chords: 'D D A7 A7 D G A7 D',
    tune: bars(['F#5:1 A5:1 D6:1', 'F#6:2 E6:1', 'G5:1 A5:1 C#6:1', 'E6:2 D6:1', 'F#6:1 A6:1 F#6:1', 'G6:2 D6:1', 'C#6:1 E6:1 A5:1', 'D6:2 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pluck(t, freq(root), 0.17, 0.5);
      for (const b of [1, 2]) for (const n of chord) m.pluck(t + b * spb, freq(n), 0.04, 0.2);
      m.pad(t, freq(root + 12), 3 * spb, 0.022);
      beatTune(m, tune, t, spb, (at, f, length) => m.whistle(at, f, length * 0.93, 0.065));
      if (i === 0 || i === 4) m.cymbal(t, 0.035);
    },
  },
  // Tasses tournantes : polka.
  tasses: {
    bpm: 126, beats: 2, chords: 'F F C7 C7 C7 C7 F F',
    tune: bars(['C6:.5 F6:.5 A6:.5 F6:.5', 'C6:.5 F6:.5 A6:1', 'G6:.5 E6:.5 C6:.5 E6:.5', 'A#5:.5 C6:.5 E6:1', 'G5:.5 A#5:.5 C6:.5 E6:.5', 'G6:.5 F6:.5 E6:.5 D6:.5', 'F6:.5 C6:.5 A5:.5 C6:.5', 'F6:1 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      for (const b of [0, 1]) {
        m.pluck(t + b * spb, freq(b ? root + 7 : root), 0.17, 0.25);
        for (const n of chord) m.organ(t + (b + 0.5) * spb, freq(n), spb * 0.28, 0.022);
        m.wood(t + (b + 0.5) * spb, b ? 1250 : 1000, 0.045);
        m.hat(t + b * spb, 0.02);
      }
      beatTune(m, tune, t, spb, (at, f, length) => {
        m.bell(at, f, 0.05);
        m.pluck(at, f / 2, 0.05, Math.min(0.3, length));
      });
    },
  },
  // Bateau pirate : chanson de marins qui tangue.
  marins: {
    bpm: 96, beats: 2, chords: 'Am Am G G F G Am Am',
    tune: bars(['A5:.66 A5:.34 C6:.66 B5:.34', 'A5:.66 B5:.34 C6:.66 E6:.34', 'D6:.66 D6:.34 B5:.66 D6:.34', 'G5:.66 B5:.34 D6:1', 'F6:.66 E6:.34 D6:.66 C6:.34', 'B5:.66 C6:.34 D6:.66 B5:.34', 'C6:.66 B5:.34 A5:.66 G5:.34', 'A5:2']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.kick(t, 0.24);
      m.snare(t + spb, 0.08);
      for (const b of [0, 1]) {
        m.pluck(t + b * spb, freq(b ? root + 7 : root), 0.17, 0.4);
        for (const n of chord) m.organ(t + (b + 0.66) * spb, freq(n), spb * 0.25, 0.022);
      }
      beatTune(m, tune, t, spb, (at, f, length) => {
        m.brass(at, f / 2, length * 0.9, 0.055);
        m.whistle(at, f, length * 0.9, 0.025);
      });
    },
  },
  // Toboggan : xylophone qui dégringole.
  glissade: {
    bpm: 132, beats: 2, chords: 'C F G7 C C F G7 C',
    tune: bars(['C7:.25 B6:.25 A6:.25 G6:.25 E6:.5 C6:.5', 'A6:.25 G6:.25 F6:.25 E6:.25 C6:.5 A5:.5', 'G5:.25 B5:.25 D6:.25 F6:.25 G6:1', 'E6:.5 C6:.5 G5:1', 'E6:.5 G6:.5 C7:.5 G6:.5', 'F6:.5 A6:.5 C7:1', 'B6:.25 A6:.25 G6:.25 F6:.25 D6:.5 B5:.5', 'C6:1 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      for (const b of [0, 1]) {
        m.kick(t + b * spb, 0.16);
        m.pluck(t + b * spb, freq(b ? root + 7 : root), 0.15, 0.3);
        for (const n of chord) m.pluck(t + (b + 0.5) * spb, freq(n), 0.035, 0.14);
        m.hat(t + (b + 0.5) * spb, 0.025);
      }
      beatTune(m, tune, t, spb, (at, f) => {
        m.wood(at, f, 0.09);
        m.pluck(at, f, 0.05, 0.16);
      });
    },
  },
  // Autos tamponneuses : rock'n'roll.
  turbo: {
    bpm: 144, beats: 4, chords: 'A A D A E7 D A E7',
    tune: bars(['A5:.5 C#6:.5 E6:1 C#6:.5 A5:.5 -:1', 'A5:.5 C#6:.5 E6:.5 F#6:.5 E6:2', 'F#6:1 D6:.5 A5:.5 F#6:1 D6:1', 'E6:1 C#6:1 A5:2', 'G#5:.5 B5:.5 E6:1 D6:.5 B5:.5 G#5:1', 'F#5:.5 A5:.5 D6:1 C6:1 A5:1', 'C#6:.5 E6:.5 A6:1 E6:2', 'E6:1 D6:1 B5:1 G#5:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      [0, 4, 7, 9, 10, 9, 7, 4].forEach((step, k) => m.pluck(t + k * 0.5 * spb, freq(root + step), 0.11, 0.2));
      for (let b = 0; b < 4; b++) {
        if (b % 2) m.snare(t + b * spb, 0.12);
        else m.kick(t + b * spb, 0.3);
        m.hat(t + b * spb, 0.03);
        m.hat(t + (b + 0.5) * spb, 0.022);
      }
      for (const b of [1.5, 3.5]) for (const n of chord) m.organ(t + b * spb, freq(n), spb * 0.3, 0.025);
      beatTune(m, tune, t, spb, (at, f, length) => m.brass(at, f / 2, length * 0.85, 0.06));
    },
  },
  // Kiosque du jardin fleuri : java à l'accordéon (deux voix à peine désaccordées).
  musette: {
    bpm: 156, beats: 3, chords: 'Am Am E7 E7 E7 E7 Am Am Dm Dm Am Am E7 E7 Am Am',
    tune: bars(['E5:1 A5:1 C6:1', 'E6:2 D#6:1', 'E6:1 D6:1 B5:1', 'G#5:2 E5:1', 'G#5:1 B5:1 D6:1', 'F6:2 E6:1', 'D6:.5 C6:.5 B5:1 C6:1', 'A5:2 -:1',
      'F5:1 A5:1 D6:1', 'F6:2 D6:1', 'C6:1 E6:1 A6:1', 'E6:2 C6:1', 'B5:1 D6:1 F6:1', 'E6:.5 D6:.5 C6:1 B5:1', 'A5:1 C6:1 E6:1', 'A5:2 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pluck(t, freq(i % 2 ? root + 7 : root), 0.15, 0.45);
      for (const b of [1, 2]) for (const n of chord) m.organ(t + b * spb, freq(n), spb * 0.3, 0.019);
      beatTune(m, tune, t, spb, (at, f, length) => {
        m.organ(at, f, length * 0.94, 0.048);
        m.organ(at, f * 1.008, length * 0.94, 0.038);
      });
    },
  },
  // Village gourmand : un swing qui met en appétit.
  gourmand: {
    bpm: 118, beats: 4, chords: 'C Am Dm G7 C Am F G7',
    tune: bars(['E6:1 G6:.5 E6:.5 C6:2', 'C6:.5 D6:.5 E6:1 A5:2', 'F6:1 A6:.5 F6:.5 D6:2', 'B5:.5 D6:.5 G6:1 F6:2', 'G6:1 E6:1 C6:.5 D6:.5 E6:1', 'A6:1.5 G6:.5 E6:2', 'F6:.5 E6:.5 F6:.5 A6:.5 C7:2', 'B6:1 G6:1 D6:1 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      const swing = (b) => (b % 1 ? Math.floor(b) + 0.66 : b) * spb;
      [0, 4, 7, 9].forEach((step, b) => m.pluck(t + b * spb, freq(root + (i % 4 === 1 && step === 4 ? 3 : step)), 0.14, 0.4));
      for (let b = 0; b < 4; b++) {
        m.hat(t + b * spb, b % 2 ? 0.03 : 0.015);
        m.hat(t + swing(b + 0.5), 0.011);
      }
      for (const b of [1, 3]) for (const n of chord) m.pluck(t + b * spb, freq(n), 0.038, 0.16);
      beatTune(m, tune, t, spb, (at, f, length, note) => m.whistle(t + swing((at - t) / spb), freq(note - 12), length * 0.9, 0.07));
    },
  },
  // Aire de jeux : une comptine à la boîte à musique.
  comptine: {
    bpm: 112, beats: 4, chords: 'C G F C F C G C',
    tune: bars(['C6:.5 E6:.5 G6:1 E6:1 G6:1', 'D6:.5 G6:.5 B6:1 G6:2', 'A6:1 F6:.5 A6:.5 C7:1 A6:1', 'G6:2 E6:2', 'F6:.5 A6:.5 F6:1 D6:1 F6:1', 'E6:.5 G6:.5 E6:1 C6:2', 'D6:1 E6:.5 F6:.5 G6:1 B5:1', 'C6:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      for (let b = 0; b < 4; b++) m.pluck(t + b * spb, freq(b % 2 ? chord[1] : root + 12), 0.07, 0.35);
      for (let b = 0; b < 4; b++) m.wood(t + (b + 0.5) * spb, 1400, 0.02);
      beatTune(m, tune, t, spb, (at, f) => m.bell(at, f, 0.065));
    },
  },
  // Bord du lagon : bossa tranquille.
  lagon: {
    bpm: 90, beats: 4, chords: 'Dm Gm C F Bb Gm A7 Dm',
    tune: bars(['A5:1.5 D6:.5 F6:2', 'D6:1.5 A#5:.5 G5:2', 'E6:1.5 D6:.5 C6:2', 'A5:3 -:1', 'D6:1.5 F6:.5 A#6:2', 'G6:1.5 F6:.5 D6:2', 'E6:1 C#6:1 A5:2', 'D6:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      for (const n of chord) m.pad(t, freq(n), 4 * spb, 0.012);
      for (const [b, p] of [[0, 0.14], [1.5, 0.09], [2, 0.12], [3.5, 0.08]]) m.pluck(t + b * spb, freq(b % 2 ? root + 7 : root), p, 0.5);
      for (const b of [0, 0.75, 1.5, 2.5, 3]) m.wood(t + b * spb, 760, 0.03);
      for (let k = 0; k < 8; k++) m.hat(t + k * 0.5 * spb, 0.008);
      beatTune(m, tune, t, spb, (at, f, length) => m.whistle(at, f, length * 0.92, 0.045));
    },
  },
  // Stands : marche de kermesse.
  kermesse: {
    bpm: 128, beats: 2, chords: 'C C F C G7 G7 C G7',
    tune: bars(['G5:.5 C6:.5 C6:.5 E6:.5', 'G6:1 E6:1', 'A6:.5 F6:.5 C6:.5 A5:.5', 'G5:1 E6:1', 'D6:.5 F6:.5 B5:.5 D6:.5', 'F6:1 D6:1', 'E6:.5 C6:.5 G5:.5 E6:.5', 'D6:1 G5:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      for (const b of [0, 1]) {
        m.pluck(t + b * spb, freq(b ? root + 7 : root), 0.16, 0.3);
        for (const n of chord) m.pluck(t + (b + 0.5) * spb, freq(n), 0.035, 0.16);
        m.snare(t + (b + 0.5) * spb, 0.05);
      }
      m.kick(t, 0.18);
      beatTune(m, tune, t, spb, (at, f, length) => m.brass(at, f / 2, length * 0.85, 0.05));
    },
  },
});

// Les morceaux des propositions 101 à 150, tous composés pour le parc.
Object.assign(TRACKS, {
  // La parade et la fanfare : une marche de cuivres.
  parade: {
    bpm: 116, beats: 4, chords: 'C C F C G G C G7',
    tune: bars(['G5:1 C6:1 C6:.5 D6:.5 E6:1', 'D6:1 C6:1 G5:2', 'A5:1 C6:1 F6:.5 E6:.5 D6:1', 'E6:3 G5:1',
      'D6:1 B5:1 G5:.5 A5:.5 B5:1', 'D6:1 F6:1 E6:2', 'C6:.5 C6:.5 E6:1 G6:1 E6:1', 'D6:2 G5:1 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      for (let b = 0; b < 4; b++) {
        if (b % 2 === 0) { m.kick(t + b * spb, 0.3); m.pluck(t + b * spb, freq(b ? root + 7 : root), 0.2, 0.4); }
        else { m.snare(t + b * spb, 0.11); for (const n of chord) m.organ(t + b * spb, freq(n), spb * 0.3, 0.02); }
        m.snare(t + (b + 0.75) * spb, 0.035);
      }
      beatTune(m, tune, t, spb, (at, f, length) => { m.brass(at, f / 2, length * 0.85, 0.07); m.whistle(at, f * 2, length * 0.6, 0.015); });
      if (i % 4 === 0) m.cymbal(t, 0.06);
    },
  },
  // Le spectacle de clôture : une grande valse qui monte.
  finale: {
    bpm: 138, beats: 3, chords: 'F C Dm Bb F C Bb C',
    tune: bars(['C6:2 A5:1', 'E6:2 G5:1', 'F6:1 E6:1 D6:1', 'D6:2 A#5:1', 'A6:2 F6:1', 'G6:2 E6:1', 'F6:1 D6:1 A#5:1', 'C6:3']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pad(t, freq(root), 3 * spb, 0.05);
      for (const n of chord) m.pad(t, freq(n), 3 * spb, 0.018);
      m.kick(t, 0.22);
      for (const b of [1, 2]) for (const n of chord) m.organ(t + b * spb, freq(n), spb * 0.4, 0.018);
      beatTune(m, tune, t, spb, (at, f, length) => { m.brass(at, f / 2, length * 0.95, 0.055); m.organ(at, f, length * 0.9, 0.05); m.bell(at, f * 2, 0.03); });
      if (i % 4 === 0) m.cymbal(t, 0.07);
    },
  },
  // La salle d'arcade : des bips joyeux.
  arcade: {
    bpm: 132, beats: 4, chords: 'Am F C G Am F G G',
    tune: bars(['A5:.5 E6:.5 A5:.5 C6:.5 E6:1 D6:1', 'F6:.5 C6:.5 A5:.5 F5:.5 A5:2', 'E6:.5 G6:.5 E6:.5 C6:.5 G5:1 C6:1', 'D6:.5 B5:.5 G5:.5 B5:.5 D6:2',
      'A6:.5 G6:.5 E6:.5 C6:.5 A5:2', 'C6:.5 F6:.5 A6:.5 F6:.5 C6:2', 'B5:.5 D6:.5 G6:.5 B6:.5 G6:1 D6:1', 'G5:1 B5:1 D6:2']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      for (let k = 0; k < 8; k++) m.pluck(t + k * 0.5 * spb, freq(k % 2 ? root + 12 : root), 0.08, 0.12);
      for (const b of [1, 3]) m.hat(t + b * spb, 0.03);
      for (const b of [0, 2]) m.kick(t + b * spb, 0.16);
      beatTune(m, tune, t, spb, (at, f, length) => m.whistle(at, f, length * 0.5, 0.035));
    },
  },
});

// ---------- Un air pour chacune des sept merveilles ----------
Object.assign(TRACKS, {
  // La Grande Muraille : cithare, flûte et gong sur une gamme de cinq notes.
  dragon: {
    bpm: 96, beats: 4, chords: 'C Am C G Am C G C',
    tune: bars(['E5:1 G5:1 A5:1 C6:1', 'A5:1.5 G5:.5 E5:2', 'G5:1 A5:.5 C6:.5 D6:1 E6:1', 'D6:3 -:1', 'E6:1 D6:1 C6:1 A5:1', 'G5:1.5 A5:.5 C6:2', 'D6:.5 C6:.5 A5:.5 G5:.5 E5:1 G5:1', 'C6:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      m.pad(t, freq(root), 4 * spb, 0.028);
      [0, 2, 3, 2, 0, 2, 3, 2].forEach((k, step) => m.pluck(t + step * 0.5 * spb, freq((chord[k % 3]) + (k > 2 ? 12 : 0)), 0.03, 0.5));
      for (const b of [0, 2]) m.kick(t + b * spb, 0.16);
      for (const b of [1, 2.5, 3]) m.wood(t + b * spb, 760, 0.05);
      beatTune(m, tune, t, spb, (at, f, length) => m.whistle(at, f, length * 0.95, 0.06));
      if (i % 4 === 0) { m.cymbal(t, 0.03); m.bell(t, freq(root), 0.09); }
    },
  },
  // Pétra : luth et percussions sur la route des caravanes.
  desert: {
    bpm: 92, beats: 4, chords: 'D D Gm D Cm Gm Eb D',
    tune: bars(['D5:1.5 D#5:.5 F#5:2', 'G5:.5 F#5:.5 D#5:.5 F#5:.5 D5:2', 'G5:1.5 A5:.5 A#5:1 A5:1', 'F#5:3 -:1', 'C6:1 A#5:.5 A5:.5 G5:2', 'A#5:.5 A5:.5 G5:.5 F#5:.5 G5:2', 'D#5:1 G5:1 F#5:.5 D#5:.5 D5:1', 'D5:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t, { energy }) {
      m.pad(t, freq(root), 4 * spb, 0.034);
      for (const b of [0, 2]) m.kick(t + b * spb, 0.26 * (0.7 + energy * 0.4));
      for (const b of [0.5, 1.5, 3, 3.5]) m.wood(t + b * spb, b < 3 ? 1100 : 820, 0.06);
      for (let k = 0; k < 8; k++) m.hat(t + k * 0.5 * spb, k % 2 ? 0.016 : 0.008);
      for (const b of [0, 1.5, 2, 3]) m.pluck(t + b * spb, freq(chord[0] - 12), 0.07, 0.3);
      beatTune(m, tune, t, spb, (at, f, length) => {
        m.brass(at, f / 2, length * 0.9, 0.04);
        m.pluck(at, f, 0.06, Math.min(0.5, length));
      });
    },
  },
  // Rio : une bossa nova ensoleillée.
  bossa: {
    bpm: 130, beats: 4, chords: 'Dm G7 C A7 Dm G7 C C',
    tune: bars(['F5:1.5 A5:1 C6:.5 A5:1', 'B5:1.5 G5:1 F5:1.5', 'E5:1.5 G5:1 C6:.5 B5:1', 'C#6:1.5 A5:.5 G5:2', 'A5:1.5 D6:1 F6:.5 E6:1', 'D6:1.5 B5:1 G5:1.5', 'C6:2 E5:1 G5:1', 'C6:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      for (const [b, p] of [[0, 0], [1.5, 7], [2, 0], [3.5, 7]]) m.pluck(t + b * spb, freq(root + p), 0.15, 0.35);
      for (const b of i % 2 ? [1, 2.5] : [0, 1.5, 3]) {
        for (const n of chord) m.pluck(t + b * spb, freq(n), 0.036, 0.3);
        m.wood(t + b * spb, 1500, 0.035);
      }
      for (let k = 0; k < 8; k++) m.hat(t + k * 0.5 * spb, k % 2 ? 0.022 : 0.01);
      for (const b of [0, 2]) m.kick(t + b * spb, 0.12);
      beatTune(m, tune, t, spb, (at, f, length) => m.whistle(at, f / 2, length * 0.9, 0.065));
    },
  },
  // Le Machu Picchu : flûte de pan et charango.
  andes: {
    bpm: 104, beats: 4, chords: 'Am G Am E7 C G Am Am',
    tune: bars(['A5:.5 C6:.5 E6:1 D6:.5 C6:.5 A5:1', 'B5:.5 D6:.5 G5:1 B5:2', 'C6:.5 E6:.5 A6:1 G6:.5 E6:.5 C6:1', 'B5:1.5 G#5:.5 E5:2', 'E6:1 G6:.5 E6:.5 C6:1 E6:1', 'D6:1 B5:.5 D6:.5 G6:2', 'E6:.5 D6:.5 C6:.5 B5:.5 A5:2', 'A5:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t) {
      for (let k = 0; k < 8; k++) for (const n of chord) m.pluck(t + k * 0.5 * spb, freq(n + 12), k % 3 === 0 ? 0.022 : 0.011, 0.16);
      for (const b of [0, 1.5, 2]) m.kick(t + b * spb, 0.2);
      m.pluck(t, freq(root), 0.15, 0.6);
      m.pluck(t + 2 * spb, freq(root + 7), 0.11, 0.5);
      beatTune(m, tune, t, spb, (at, f, length) => {
        m.whistle(at, f / 2, length * 0.95, 0.06);
        m.pad(at, f / 2, length, 0.012);
      });
    },
  },
  // Chichén Itzá : tambours de bois et ocarina.
  maya: {
    bpm: 104, beats: 4, chords: 'Em Em G D Em C D Em',
    tune: bars(['E5:1 G5:.5 A5:.5 B5:2', 'B5:.5 D6:.5 B5:.5 A5:.5 G5:2', 'D6:1.5 B5:.5 G5:1 B5:1', 'A5:3 -:1', 'E6:1 D6:.5 B5:.5 D6:2', 'C6:1 G5:1 E5:2', 'F#5:1 A5:1 D6:1 A5:1', 'E5:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t, { energy }) {
      m.pad(t, freq(root - 12), 4 * spb, 0.04);
      for (const [b, p] of [[0, 0.3], [0.5, 0.14], [1.5, 0.22], [2, 0.3], [2.75, 0.14], [3.5, 0.2]]) m.kick(t + b * spb, p * (0.7 + energy * 0.4));
      for (const b of [0.75, 1, 1.75, 2.5, 3, 3.25]) m.wood(t + b * spb, b % 1 ? 480 : 640, 0.065);
      for (let k = 0; k < 8; k++) m.hat(t + k * 0.5 * spb, k % 4 === 2 ? 0.026 : 0.01);
      beatTune(m, tune, t, spb, (at, f, length) => m.whistle(at, f, length * 0.9, 0.055));
    },
  },
  // Le Colisée : fanfare et marche des légions.
  rome: {
    bpm: 108, beats: 4, chords: 'C F C G7 Am F G7 C',
    tune: bars(['C5:.75 C5:.25 C5:.5 E5:.5 G5:2', 'A5:1 F5:1 C6:2', 'G5:.75 G5:.25 G5:.5 E5:.5 C6:2', 'B5:1 D6:1 G5:2', 'C6:1.5 B5:.5 A5:1 E5:1', 'F5:1 A5:1 C6:1 F6:1', 'D6:.5 D6:.5 D6:.5 B5:.5 G5:1 B5:1', 'C6:3 -:1']),
    bar(m, i, [root, ...chord], tune, spb, t, { energy }) {
      for (const b of [0, 2]) {
        m.kick(t + b * spb, 0.3);
        m.pluck(t + b * spb, freq(b ? root + 7 : root), 0.17, 0.5);
      }
      for (const b of [1, 1.75, 3, 3.5, 3.75]) m.snare(t + b * spb, b % 1 ? 0.045 : 0.09);
      for (const b of [1, 3]) for (const n of chord) m.organ(t + b * spb, freq(n), spb * 0.45, 0.02);
      beatTune(m, tune, t, spb, (at, f, length) => m.brass(at, f, length * 0.88, 0.055 + energy * 0.015));
      if (i % 4 === 0) m.cymbal(t, 0.045);
    },
  },
  // Le Taj Mahal : bourdon, cordes pincées et tablas.
  raga: {
    bpm: 72, beats: 4, chords: 'C C C C C C C C',
    tune: bars(['B4:1 D5:1 E5:2', 'F#5:1 E5:.5 D5:.5 E5:2', 'G5:1.5 F#5:.5 A5:2', 'G5:.5 F#5:.5 E5:.5 D5:.5 C5:2', 'E5:1 F#5:1 A5:1 B5:1', 'C6:2.5 B5:.5 A5:1', 'G5:.5 A5:.5 F#5:.5 G5:.5 E5:1 D5:1', 'C5:3 -:1']),
    bar(m, i, [root], tune, spb, t) {
      m.pad(t, freq(root), 4 * spb, 0.04);
      m.pad(t, freq(root + 7), 4 * spb, 0.022);
      [55, 60, 60, 48].forEach((n, k) => m.pluck(t + k * spb, freq(n), 0.04, 1.1));
      for (const [b, f, p] of [[0, 180, 0.09], [0.75, 520, 0.05], [1.5, 520, 0.05], [2, 180, 0.08], [2.5, 620, 0.04], [3, 520, 0.06], [3.33, 620, 0.04], [3.66, 620, 0.04]]) m.wood(t + b * spb, f, p);
      beatTune(m, tune, t, spb, (at, f, length) => {
        m.pluck(at, f, 0.11, Math.min(1.2, length));
        m.pluck(at + 0.09, f * 2, 0.025, 0.3);
        m.pad(at, f, length * 0.9, 0.012);
      });
    },
  },
});

export class Music {
  constructor() {
    this.ctx = null;
    this.on = true;
    this.volume = this.crowdVolume = this.ducked = 1;
    this.name = null;
    this.state = { energy: 0.5, falling: false, progress: 0 };
    this.timers = { bird: 2, cricket: 1, scream: 0, crowd: 0, water: 0, whee: 6, bells: 3 };
  }

  attach(ctx, destination, noise) {
    if (this.ctx) return;
    this.ctx = ctx;
    this.noise = noise;
    this.master = destination;
    const gain = (value, to) => {
      const g = ctx.createGain();
      g.gain.value = value;
      g.connect(to);
      return g;
    };
    this.bus = gain(this.on ? 1.4 * this.volume * this.ducked : 0, destination);
    this.air = gain(this.crowdVolume, destination); // ambiances
    // Léger écho, pour que les notes respirent.
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.23;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.24;
    this.echo = gain(0.16, delay);
    delay.connect(feedback).connect(delay);
    delay.connect(this.bus);

    const wave = (partials) => ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials));
    this.organWave = wave([0, 1, 0.55, 0.32, 0.26, 0.07, 0.12]);
    this.lfo = ctx.createOscillator();
    this.lfo.frequency.value = 5.6;
    this.vibrato = ctx.createGain();
    this.vibrato.gain.value = 7; // en centièmes de demi-ton
    this.lfo.connect(this.vibrato);
    this.lfo.start();

    const loop = (type, frequency, q) => {
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = frequency;
      filter.Q.value = q;
      const out = gain(0, this.air);
      source.connect(filter).connect(out);
      source.start(ctx.currentTime, Math.random());
      return { filter, gain: out.gain };
    };
    this.crowd = loop('bandpass', 620, 0.8);
    this.murmur = loop('bandpass', 1150, 1.4);
    this.water = loop('lowpass', 520, 0.5);
    this.rumble = loop('lowpass', 150, 0.9);
  }

  setOn(on) {
    this.on = on;
    if (this.bus) this.bus.gain.setTargetAtTime(on ? 1.4 * this.volume * this.ducked : 0, this.ctx.currentTime, 0.1);
  }

  // La musique d'un côté, la foule et les ambiances de l'autre.
  setLevels(music, crowd) {
    this.volume = music;
    this.crowdVolume = crowd;
    this.setOn(this.on);
    if (this.air) this.air.gain.value = crowd * this.ducked;
  }

  // Le temps d'une phrase parlée, musique et ambiance s'effacent un peu.
  duck(k) {
    this.ducked = k;
    this.setOn(this.on);
    if (this.air) this.air.gain.value = this.crowdVolume * k;
  }

  // L'essai du curseur : quelques notes, ou un brin de foule, à la force réglée.
  sample(kind) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    if (kind === 'music') {
      // L'air en cours s'entend déjà : on n'ajoute des notes que s'il se tait.
      if (this.on && this.name) return;
      const g = this.ctx.createGain();
      g.gain.value = 1.4 * this.volume;
      g.connect(this.master);
      [0, 4, 7, 12].forEach((n, i) => {
        const o = this.ctx.createOscillator(), a = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = 392 * 2 ** (n / 12);
        a.gain.setValueAtTime(0.0001, t + i * 0.16);
        a.gain.exponentialRampToValueAtTime(0.1, t + i * 0.16 + 0.02);
        a.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 0.5);
        o.connect(a).connect(g);
        o.start(t + i * 0.16);
        o.stop(t + i * 0.16 + 0.55);
      });
      return;
    }
    const src = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), a = this.ctx.createGain();
    src.buffer = this.noise;
    f.type = 'bandpass';
    f.frequency.value = 700;
    f.Q.value = 0.9;
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(0.14, t + 0.25);
    a.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    src.connect(f).connect(a).connect(this.air);
    src.start(t, Math.random());
    src.stop(t + 0.95);
    for (let i = 0; i < 3; i++) {
      const o = this.ctx.createOscillator(), b = this.ctx.createGain(), at = t + 0.2 + i * 0.14;
      o.frequency.setValueAtTime(1800 + i * 200, at);
      o.frequency.exponentialRampToValueAtTime(2600, at + 0.08);
      b.gain.setValueAtTime(0.0001, at);
      b.gain.exponentialRampToValueAtTime(0.05, at + 0.02);
      b.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
      o.connect(b).connect(this.air);
      o.start(at);
      o.stop(at + 0.12);
    }
  }

  // Le nom de tous les morceaux : les essais les jouent un à un.
  get names() { return Object.keys(TRACKS); }

  // Change de morceau avec un fondu.
  play(name) {
    if (!this.ctx || name === this.name) return;
    const t = this.ctx.currentTime;
    if (this.out) {
      const old = this.out;
      old.gain.setTargetAtTime(0, t, 0.35);
      setTimeout(() => old.disconnect(), 4000);
    }
    this.name = name;
    this.out = this.ctx.createGain();
    this.out.gain.setValueAtTime(0.0001, t);
    this.out.gain.setTargetAtTime(1, t + 0.1, 0.4);
    this.out.connect(this.bus);
    this.out.connect(this.echo);
    this.barIndex = 0;
    this.nextBar = this.began = t + 0.25;
  }

  // Le nombre de temps écoulés dans l'air en cours : pour danser en mesure.
  get beat() {
    const track = TRACKS[this.name];
    if (!track || !this.ctx || !this.on || this.began === undefined) return null;
    return Math.max(0, this.ctx.currentTime - this.began) * track.bpm / 60;
  }

  // Programme les mesures jusqu'à l'instant donné.
  schedule(until) {
    const track = TRACKS[this.name];
    if (!track) return;
    const spb = 60 / track.bpm;
    const chords = track.chords.split(' ');
    while (this.nextBar < until) {
      const i = this.barIndex % chords.length;
      track.bar(this, i, CHORDS[chords[i]], track.tune[i], spb, this.nextBar, this.state);
      this.enrich(track, CHORDS[chords[i]], spb, this.nextBar);
      this.nextBar += spb * track.beats;
      this.barIndex++;
    }
  }

  // 264. Plus il se passe de choses, plus l'orchestre grossit : d'abord les percussions, puis
  // un accompagnement en arpèges, enfin la grosse caisse et les cuivres.
  enrich(track, [, ...chord], spb, t) {
    const level = this.intensity ?? 0;
    if (level < 0.3) return;
    for (let b = 0; b < track.beats; b++) {
      this.hat(t + (b + 0.25) * spb, 0.012 + level * 0.012);
      this.hat(t + (b + 0.75) * spb, 0.012 + level * 0.012);
    }
    if (level < 0.55) return;
    for (let step = 0; step < track.beats * 2; step++) this.pluck(t + step * 0.5 * spb, freq(chord[step % 3] + 12), 0.03, 0.25);
    if (level < 0.8) return;
    for (let b = 0; b < track.beats; b++) this.kick(t + b * spb, 0.16);
    for (const n of chord) this.brass(t, freq(n), spb * 0.6, 0.016);
  }

  // Appelé à chaque image.
  update(dt, { track, energy = 0.5, falling = false, progress = 0, dusk = 0, crowd = 0, water = 0, rumble = 0, birds = false, whee = false, bells = false }) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    this.state.energy = energy;
    this.state.falling = falling;
    this.state.progress = progress;
    this.play(track);
    if (this.nextBar < now) this.nextBar = now + 0.05; // après une pause, on ne rattrape pas le retard
    if (this.on) this.schedule(now + 0.35);
    else this.nextBar = now + 0.05;

    const timers = this.timers;
    for (const key in timers) timers[key] -= dt;
    if (timers.crowd <= 0) {
      timers.crowd = 0.25 + Math.random() * 0.35;
      this.crowd.gain.setTargetAtTime(crowd * (0.6 + Math.random() * 0.8), now, 0.25);
      this.murmur.gain.setTargetAtTime(crowd * Math.random() * 0.5, now, 0.18);
      this.crowd.filter.frequency.setTargetAtTime(450 + Math.random() * 350, now, 0.3);
    }
    if (timers.water <= 0) {
      timers.water = 0.5 + Math.random() * 0.8;
      this.water.gain.setTargetAtTime(water * (0.3 + Math.random()), now, 0.3);
    }
    this.rumble.gain.setTargetAtTime(rumble * 0.5, now, 0.1);
    this.rumble.filter.frequency.setTargetAtTime(90 + rumble * 180, now, 0.1);
    if (birds && dusk < 0.3 && timers.bird <= 0) {
      timers.bird = 1.5 + Math.random() * 4;
      this.bird(now);
    }
    if (dusk > 0.6 && timers.cricket <= 0) {
      timers.cricket = 0.7 + Math.random() * 1.2;
      for (let k = 0; k < 4; k++) this.voice(now + k * 0.055, 4300, 0.03, 0.008, this.air);
    }
    // Grelots lointains.
    if (bells && timers.bells <= 0) {
      timers.bells = 4 + Math.random() * 6;
      for (let k = 0; k < 6; k++) this.voice(now + k * 0.11, 3100 + Math.random() * 700, 0.12, 0.012, this.air);
    }
    if (whee && timers.whee <= 0) {
      timers.whee = 9 + Math.random() * 10;
      this.scream(0.35);
    }
  }

  // Cris de joie des passagers.
  scream(level = 1) {
    if (!this.ctx || this.ctx.state !== 'running' || this.timers.scream > 0) return;
    this.timers.scream = 3.5;
    const ctx = this.ctx;
    for (let k = 0; k < 4; k++) {
      const t = ctx.currentTime + k * 0.09 + Math.random() * 0.12;
      const base = 520 + Math.random() * 420, length = 0.8 + Math.random() * 0.7;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(base * 0.8, t);
      osc.frequency.linearRampToValueAtTime(base * 1.35, t + length * 0.35);
      osc.frequency.linearRampToValueAtTime(base * 0.95, t + length);
      this.vibrato.connect(osc.detune);
      osc.onended = () => { try { this.vibrato.disconnect(osc.detune); } catch { /* déjà détaché */ } };
      const mouth = ctx.createBiquadFilter();
      mouth.type = 'bandpass';
      mouth.frequency.value = 1100 + Math.random() * 500;
      mouth.Q.value = 3.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.05 * level, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t + length);
      osc.connect(mouth).connect(g).connect(this.air);
      osc.start(t);
      osc.stop(t + length + 0.05);
    }
  }

  bird(t) {
    const base = 2600 + Math.random() * 1800;
    const n = 2 + Math.floor(Math.random() * 4);
    for (let k = 0; k < n; k++) {
      const at = t + k * (0.09 + Math.random() * 0.05);
      const osc = this.ctx.createOscillator();
      osc.frequency.setValueAtTime(base, at);
      osc.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * 0.3), at + 0.07);
      this.envelope(osc, at, 0.012, 0.022, 0.08, this.air);
    }
  }

  // Petite fanfare quand le dernier domino est couché.
  fanfare() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.on) return;
    const t = this.ctx.currentTime + 0.05;
    [[72, 0, 0.16], [76, 0.16, 0.16], [79, 0.32, 0.16], [84, 0.5, 0.9]].forEach(([m, at, length]) => {
      this.brass(t + at, freq(m), length, 0.09, this.bus);
      this.organ(t + at, freq(m + 12), length, 0.05, this.bus);
    });
    for (const m of [60, 64, 67]) this.organ(t + 0.5, freq(m), 0.9, 0.04, this.bus);
    this.cymbal(t + 0.5, 0.12, this.bus);
  }

  // ---------- Instruments ----------
  envelope(source, t, attack, peak, end, out) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + end);
    source.connect(g).connect(out);
    source.start(t);
    source.stop(t + end + 0.03);
  }

  voice(t, f, length, peak, out, type = 'sine', attack = 0.006) {
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = f;
    this.envelope(osc, t, attack, peak, length, out);
  }

  // Note tenue : attaque, maintien, puis extinction.
  held(osc, t, length, peak, out, attack) {
    // Détache le vibrato quand la note est finie, pour ne pas accumuler les liaisons.
    osc.onended = () => { try { this.vibrato.disconnect(osc.detune); } catch { /* sans vibrato */ } };
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + Math.max(attack, length - 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, t + length + 0.07);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + length + 0.1);
  }

  // Deux jeux d'anches à peine désaccordés : le « musette » de l'accordéon.
  organ(t, f, length, peak, out = this.out) {
    for (const [cents, share] of [[-5, 0.62], [6, 0.48]]) {
      const osc = this.ctx.createOscillator();
      osc.setPeriodicWave(this.organWave);
      osc.frequency.value = f;
      osc.detune.value = cents;
      this.vibrato.connect(osc.detune);
      this.held(osc, t, length, peak * share, out, 0.018);
    }
  }

  whistle(t, f, length, peak) {
    const osc = this.ctx.createOscillator();
    osc.frequency.value = f;
    this.vibrato.connect(osc.detune);
    this.held(osc, t, length, peak, this.out, 0.045);
  }

  brass(t, f, length, peak, out = this.out) {
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = f;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, t);
    filter.frequency.linearRampToValueAtTime(2600, t + 0.06);
    filter.frequency.linearRampToValueAtTime(1400, t + length);
    filter.connect(out);
    this.held(osc, t, length, peak, filter, 0.025);
  }

  pad(t, f, length, peak) {
    for (const cents of [-7, 7]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      osc.detune.value = cents;
      this.held(osc, t, length, peak, this.out, Math.min(0.7, length * 0.3));
    }
  }

  // 265. Une corde pincée calculée comme une vraie corde : une secousse qui tourne et s'amortit (Karplus-Strong).
  string(f) {
    const key = Math.round(f * 2);
    let buffer = (this.strings ??= new Map()).get(key);
    if (buffer) return buffer;
    const rate = this.ctx.sampleRate, period = Math.max(2, Math.round(rate / f));
    buffer = this.ctx.createBuffer(1, Math.round(rate * 1.2), rate);
    const data = buffer.getChannelData(0), ring = new Float32Array(period);
    for (let i = 0; i < period; i++) ring[i] = Math.random() * 2 - 1;
    let k = 0;
    for (let i = 0; i < data.length; i++) {
      const next = (k + 1) % period;
      data[i] = ring[k];
      ring[k] = (ring[k] + ring[next]) * 0.498;
      k = next;
    }
    this.strings.set(key, buffer);
    return buffer;
  }

  pluck(t, f, peak, length) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.string(f);
    const g = this.ctx.createGain(), end = Math.min(1.15, length * 1.6);
    g.gain.setValueAtTime(peak * 1.5, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + end);
    source.connect(g).connect(this.out);
    source.start(t);
    source.stop(t + end + 0.02);
  }

  // Les partiels d'une lame de métal : ils s'éteignent d'autant plus vite qu'ils sont aigus.
  bell(t, f, peak) {
    this.voice(t, f, 1.3, peak, this.out);
    this.voice(t, f * 2.76, 0.45, peak * 0.3, this.out);
    this.voice(t, f * 5.4, 0.18, peak * 0.12, this.out);
  }

  wood(t, f, peak) { this.voice(t, f, 0.07, peak, this.out, 'sine', 0.002); }

  kick(t, peak) {
    const osc = this.ctx.createOscillator();
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.11);
    this.envelope(osc, t, 0.004, peak, 0.16, this.out);
  }

  burst(t, type, f, q, length, peak, out) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peak, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    source.connect(filter).connect(g).connect(out);
    source.start(t, Math.random());
    source.stop(t + length + 0.02);
  }

  snare(t, peak) { this.burst(t, 'bandpass', 1900, 0.9, 0.09, peak, this.out); }
  hat(t, peak) { this.burst(t, 'highpass', 7000, 0.7, 0.04, peak, this.out); }
  cymbal(t, peak, out = this.out) { this.burst(t, 'highpass', 5200, 0.5, 0.9, peak, out); }
}

export { TRACKS };
export const music = new Music();
