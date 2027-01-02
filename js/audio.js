// Tous les sons sont fabriqués par le navigateur : aucun fichier audio.
import { voix, klaxon, sifflet, foule, cri } from './sons.js';

// Les exclamations de joie, tirées au sort à chaque fois ; les enregistrements du dossier « sons »
// (nom de fichier, et pour quoi) passent avant les voix calculées.
const JOIES = ['youhou', 'wouhou', 'youpi', 'ouais', 'yaha', 'ouh', 'rire'];
const ENREGISTRES = { joie: [], rire: [], peur: [] };
const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];

class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = 0;
    this.feel = () => {}; // vibration de manette, branchée par le jeu
    this.cue = () => {}; // indication à l'écran des sons importants
    this.level = 1;
    this.actionLevel = 1; // klaxons, sifflets, cloches, cheval
    this.ducked = 1; // moins de 1 le temps d'une phrase parlée
    this.onDuck = () => {};
    this.samples = new Map(); // les voix et les klaxons déjà calculés
    this.cries = 'joie';
    this.heard = []; // les deux dernières exclamations
    this.real = {}; // les voix enregistrées, une fois chargées
    this.throat = 1; // la hauteur de voix de la personne qui agit
  }
  // 263. L'oreille : où elle est, et de quel côté est la droite.
  listen(x, z, rx, rz) { this.ear = { x, z, rx, rz }; }
  // Un son placé dans l'espace : plus faible au loin, et entendu du bon côté.
  at(x, z, play, reach = 40) {
    if (!this.ctx || this.muted || !this.ear || this.out) return play();
    const dx = x - this.ear.x, dz = z - this.ear.z, d = Math.hypot(dx, dz);
    if (d > reach) return;
    const gain = this.ctx.createGain(), pan = this.ctx.createStereoPanner();
    gain.gain.value = 1 / (1 + (d / 12) ** 2);
    pan.pan.value = d < 0.5 ? 0 : Math.max(-1, Math.min(1, ((dx * this.ear.rx + dz * this.ear.rz) / d) * Math.min(1, d / 5) * 0.85));
    gain.connect(pan).connect(this.bus ?? this.fx);
    this.out = gain;
    this.placed = pan;
    try {
      play();
    } finally {
      this.out = this.placed = null;
    }
  }
  setLevel(level) {
    this.level = level;
    this.mix();
  }
  setActions(level) {
    this.actionLevel = level;
    this.mix();
  }
  // Le temps d'une phrase, tout le reste baisse de 35 % : la voix ressort.
  duck(on) {
    this.ducked = on ? 0.65 : 1;
    this.mix();
    this.onDuck(this.ducked);
  }
  mix() {
    if (!this.fx) return;
    this.fx.gain.value = this.level * this.ducked;
    this.actions.gain.value = 2.5 * this.actionLevel * this.ducked;
  }
  // Ce que le joueur déclenche (klaxon, sifflet…) sonne plus fort, avec son propre réglage.
  action(play) {
    if (!this.actions) return play();
    const before = this.bus;
    this.bus = this.actions;
    if (this.placed) {
      this.placed.disconnect();
      this.placed.connect(this.actions);
    }
    try {
      return play();
    } finally {
      this.bus = before;
    }
  }
  // À appeler depuis un clic ou une touche (règle des navigateurs).
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.6;
    // Limiteur : quand tout sonne à la fois, le son ne sature pas.
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 6;
    this.master.connect(limiter).connect(ctx.destination);
    this.fx = ctx.createGain(); // les bruitages, réglables à part de la musique
    this.fx.connect(this.master);
    this.actions = ctx.createGain();
    this.actions.connect(this.master);
    this.mix();
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 400;
    this.windFilter.Q.value = 0.6;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;
    src.connect(this.windFilter).connect(this.windGain).connect(this.fx);
    src.start();
    this.prepare();
    this.record();
  }
  // Un son calculé une fois, puis gardé.
  sample(key, make) {
    let buffer = this.samples.get(key);
    if (!buffer) {
      const data = make(this.ctx.sampleRate);
      buffer = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate);
      buffer.copyToChannel(data, 0);
      this.samples.set(key, buffer);
    }
    return buffer;
  }
  play(buffer, { gain = 0.5, rate = 1, delay = 0 } = {}) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = buffer;
    s.playbackRate.value = rate;
    g.gain.value = gain;
    s.connect(g).connect(this.out ?? this.bus ?? this.fx);
    s.start(this.ctx.currentTime + delay);
  }
  // Les sons les plus courants sont calculés un à un, au calme, pour ne pas freiner le jeu ensuite.
  prepare() {
    const todo = [
      () => this.sample('voix:salut:0:1', (sr) => voix(sr, 'salut', 1, 1)),
      () => this.sample('voix:hop:0:1', (sr) => voix(sr, 'hop', 1, 1)),
      () => this.sample('voix:youpi:0:1', (sr) => voix(sr, 'youpi', 1, 1)),
      () => this.sample('klaxon:auto:1', (sr) => klaxon(sr, 'auto', 1)),
      () => this.sample('klaxon:sonnette:1', (sr) => klaxon(sr, 'sonnette', 1)),
      () => this.sample('sifflet:train:1', (sr) => sifflet(sr, 'train', 1)),
      () => this.sample('foule:1', (sr) => foule(sr, 1)),
    ];
    const step = () => {
      todo.shift()?.();
      if (todo.length) setTimeout(step, 350);
    };
    setTimeout(step, 1200);
  }
  // Les voix enregistrées arrivent quand elles peuvent : en attendant, les voix calculées suffisent.
  async record() {
    for (const [kind, files] of Object.entries(ENREGISTRES)) for (const file of files) {
      try {
        const buffer = await this.ctx.decodeAudioData(await (await fetch(`sons/${file}`)).arrayBuffer());
        (this.real[kind] ??= []).push(buffer);
      } catch { /* fichier absent : on garde la voix calculée */ }
    }
  }
  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.6;
  }
  wind(speed) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const k = Math.min(1, Math.max(0, (speed - 4) / 24));
    this.windGain.gain.setTargetAtTime(k * k * 0.5, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(250 + k * 900, t, 0.15);
  }
  // 266. Un bruitage ne sonne jamais deux fois pareil : hauteur et force varient un peu.
  vary(amount = 0.08) { return 1 + (Math.random() * 2 - 1) * amount; }
  tone(freq, dur, { type = 'sine', gain = 0.25, to = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out ?? this.bus ?? this.fx);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  hiss(dur, { freq = 2000, q = 1, gain = 0.3, type = 'bandpass', to = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noise;
    const shade = this.vary(0.14);
    freq *= shade;
    if (to) to *= shade;
    gain *= this.vary(0.12);
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.out ?? this.bus ?? this.fx);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  }
  // Les exclamations : une voix calculée, plus ou moins aiguë. « crowd » : on entend quelqu'un d'autre.
  voice(kind, pitch = this.throat, delay = 0, gain = 1) {
    if (!this.ctx || this.muted) return;
    // Le réglage « Cris » : rien du tout, seulement les exclamations de joie, ou tout.
    const scared = kind === 'cri' || kind === 'peur', joy = kind !== 'rire' && JOIES.includes(kind);
    if (scared && this.cries !== 'tous') return void this.hiss(0.9, { freq: 400, q: 0.6, gain: 0.16, to: 1500 }); // un souffle de vent
    if (joy && this.cries === 'aucun') return;
    if (joy) {
      gain *= 0.7;
      // Jamais deux fois la même à la suite, ni la même que l'avant-dernière.
      const left = JOIES.filter((k) => !this.heard.includes(k));
      kind = left[Math.floor(Math.random() * left.length)];
      this.heard = [kind, this.heard[0]];
    }
    const real = this.real[scared ? 'peur' : joy ? 'joie' : kind];
    if (real?.length) {
      const pick = Math.floor(Math.random() * (real.length > 1 ? real.length - 1 : 1));
      real.push(...real.splice(pick, 1)); // la prise choisie passe en dernier : elle ne revient pas tout de suite
      return void this.play(real[real.length - 1], { gain: 0.6 * gain, rate: this.vary(0.05), delay });
    }
    // La hauteur est rangée par paliers ; le reste se règle à la lecture.
    const step = Math.round(Math.log2(pitch) * 4), base = 2 ** (step / 4);
    const takes = kind === 'cri' || kind === 'peur' || kind === 'rire' ? 3 : joy ? 4 : 1;
    const take = 1 + Math.floor(Math.random() * takes);
    const buffer = this.sample(`voix:${kind}:${step}:${take}`, (sr) => voix(sr, kind, base, take));
    const level = { cri: 0.42, peur: 0.34, salut: 0.45, hop: 0.3, aie: 0.45, rire: 0.45 }[kind] ?? 0.42;
    this.play(buffer, { gain: level * gain, rate: (pitch / base) * this.vary(0.04), delay });
  }
  // Les klaxons : « auto » (voiture), « poire » (pouet), « corne » (trompe grave), « sonnette » (vélo).
  horn(kind = 'auto', gain = 1) {
    if (!this.ctx || this.muted) return;
    this.play(this.sample(`klaxon:${kind}:1`, (sr) => klaxon(sr, kind, 1)), { gain: 0.3 * gain, rate: this.vary(0.025) });
  }
  // Les manèges ne font plus crier tout seuls : on ne crie que lorsqu’on le demande.
  thrill() {}
  note(i, gain = 0.22) {
    const f = PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length];
    this.tone(f, 0.9, { type: 'triangle', gain });
    this.tone(f * 3.99, 0.18, { gain: gain * 0.25 });
  }
  pop() {
    this.feel(0.15, 0.6, 70);
    this.hiss(0.09, { freq: 1800, gain: 0.5 });
    this.tone(500 + Math.random() * 500, 0.12 * this.vary(), { to: 120 * this.vary(0.2), gain: 0.2 });
  }
  click(pitch = 1) { this.feel(0, 0.25, 30); this.hiss(0.035, { freq: 2600 * pitch, q: 6, gain: 0.6 }); }
  // Domino : petit « tac » de bois, plus grave et plus lourd quand la pièce est grande.
  domino(h = 1) {
    this.knocks = (this.knocks ?? 0) + 1;
    if (h > 2.5) this.feel(0.45, 0.22, 90);
    else if (this.knocks % 6 === 1) this.feel(0, 0.22, 30);
    const size = Math.max(0.35, h);
    this.hiss(0.032, { freq: (2500 / Math.sqrt(size)) * (0.85 + Math.random() * 0.3), q: 7, gain: 0.5 });
    if (h > 2) this.tone(150 / Math.sqrt(h / 2), 0.24, { to: 45, gain: Math.min(0.45, 0.07 * h) });
  }
  // Lame de marimba : la chute des dominos joue une mélodie.
  marimba(i, gain = 0.15, delay = 0) {
    const f = PENTA[((i % PENTA.length) + PENTA.length) % PENTA.length];
    this.tone(f, 0.42, { gain, delay });
    this.tone(f * 3.9, 0.07, { gain: gain * 0.35, delay });
  }
  // Le grignotage : quelques petits craquements serrés, jamais tout à fait les mêmes.
  nibble() {
    this.cue('Grignotage');
    this.feel(0.05, 0.18, 40);
    for (let i = 0; i < 4; i++) this.hiss(0.03 + Math.random() * 0.025, { freq: 1600 + Math.random() * 2600, q: 5, gain: 0.42 - i * 0.07, delay: i * 0.075 + Math.random() * 0.025 });
  }
  clack() { this.feel(0.05, 0.2, 40); this.hiss(0.04, { freq: 900, q: 4, gain: 0.35 }); }
  boing() { this.cue('Rebond'); this.feel(0.7, 0.4, 160); const v = this.vary(0.14); this.tone(160 * v, 0.35 * this.vary(), { to: 520 * v, type: 'triangle', gain: 0.3 }); }
  star() { this.cue('Récompense'); this.feel(0.2, 0.8, 200); [0, 2, 4, 7].forEach((n, k) => this.tone(PENTA[n + 3] * 2, 0.35, { delay: k * 0.07, gain: 0.14 })); }
  boom() {
    this.cue('Feu d’artifice');
    this.feel(0.8, 0.4, 280);
    this.hiss(1.4, { freq: 700, to: 80, type: 'lowpass', gain: 0.55 });
    this.hiss(0.8, { freq: 5000, q: 0.8, gain: 0.08 });
  }
  // Les sifflets : « train » (à vapeur), « arbitre » (à roulette), « bouche » (deux notes sifflées).
  whistle(kind = 'train', gain = 1) {
    if (!this.ctx || this.muted) return;
    this.action(() => this.play(this.sample(`sifflet:${kind}:1`, (sr) => sifflet(sr, kind, 1)), { gain: 0.26 * gain, rate: this.vary(0.02) }));
  }
  // Le cri d'un animal de la ferme, calculé une fois puis rejoué un peu plus haut ou plus bas.
  animal(kind, gain = 1) {
    if (!this.ctx || this.muted) return;
    this.action(() => this.play(this.sample(`bete:${kind}:1`, (sr) => cri(sr, kind, 1)), { gain: 0.24 * gain, rate: this.vary(0.06) }));
  }
  // La fusée qui monte : un sifflement discret, qui reste avec les bruitages.
  rocket() { const v = this.vary(); this.tone(600 * v, 0.6 * this.vary(), { to: 1700 * v, gain: 0.04 }); }
  // Rugissement : grave, long et rocailleux.
  roar() {
    this.cue('Rugissement');
    this.feel(0.9, 0.3, 700);
    const v = this.vary(0.12);
    this.tone(150 * v, 1.7 * this.vary(), { type: 'sawtooth', gain: 0.16, to: 55 * v });
    this.tone(97 * v, 1.9, { type: 'square', gain: 0.07, to: 42 * v, delay: 0.05 });
    this.hiss(1.6, { freq: 480, to: 140, q: 1.4, gain: 0.45 });
  }
  trainWhistle() {
    this.cue('Sifflet du petit train');
    this.whistle('train');
  }
  splash() { this.cue('Plouf'); this.feel(0.7, 0.7, 450); this.hiss(0.9, { freq: 2400, to: 300, type: 'lowpass', gain: 0.4 }); }
  cheer() {
    this.cue('Applaudissements');
    this.feel(0.4, 0.7, 350);
    if (!this.ctx || this.muted) return;
    this.play(this.sample('foule:1', (sr) => foule(sr, 1)), { gain: 0.5, rate: this.vary(0.05) });
  }
  // Petite boîte à musique générative pour la balade.
  music(dt) {
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.45 + Math.random() * 0.5;
    this.note(Math.floor(Math.random() * 9), 0.07);
    if (Math.random() < 0.22) this.tone(PENTA[[0, 3, 4][Math.floor(Math.random() * 3)]] / 2, 2.6, { gain: 0.07 });
  }
}

export const sound = new Sound();
