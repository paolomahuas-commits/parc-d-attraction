// La fête foraine : dix stands, leur décor, les records et les peluches gagnées.
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { THREE, mat, mesh, applyStyle, canvasTexture, rng } from '../core.js';
import { sound } from '../audio.js';
import { Confetti } from '../effects.js';
import { booth, box, cyl, ball, wood, canvasCloth, bulbs, twinkle, plush, reticle, cheer, PLUSH_KINDS } from './kit.js';
import { FAMILIES, family, prize as lot, pickPrize, prizeName } from './lots.js';
import { Panel, dress, LEVELS, EASIEST, SIZES, DISTANCES, HEIGHTS, MOVES, ZOOMS, DECORS, COUNTS } from './reglages.js';
import { Chamboule, Bowling, Basket } from './throwing.js';
import { Anneaux, Canards, Carabine, Flechettes } from './skill.js';
import { Marteau, Taupes, Pince } from './fair.js';
import { DuelTaupes, Chevaux, Bataille } from './duels.js';
import { Tape, SPEEDS } from './revoir.js';

const $ = (id) => document.getElementById(id);

export const GAMES = [
  { id: 'chamboule', name: 'Chamboule-tout', short: 'Chamboule', Game: Chamboule, colors: ['#e2475f', '#fff4e4'], help: 'Maintenez le bouton pour prendre de la force et relâchez dans la zone dorée.' },
  { id: 'bowling', name: 'Bowling', Game: Bowling, colors: ['#3b2a6f', '#7c62d0'], depth: 9.4, floor: false, help: 'Lancez quand la jauge est dorée, puis courbez la boule avec le stick pendant qu’elle roule.' },
  { id: 'basket', name: 'Basket', Game: Basket, colors: ['#ff7a2e', '#fff4e4'], help: 'Manette : stick vers le bas, puis d’un coup vers le haut quand la jauge est dorée. Sinon, le bouton. Le cercle finit par bouger.' },
  { id: 'anneaux', name: 'Anneaux', Game: Anneaux, colors: ['#2f9a5a', '#fff4e4'], help: 'Les bouteilles bougent : lancez un peu en avance. Chaque goulot ne compte qu’une fois, la dorée vaut le gros lot.' },
  { id: 'canards', name: 'Pêche aux canards', short: 'Canards', Game: Canards, colors: ['#2f7fd8', '#fff4e4'], help: 'Placez le crochet sur l’anneau d’un canard, puis pêchez avant la fin du temps.' },
  { id: 'carabine', name: 'Carabine à bouchons', short: 'Carabine', Game: Carabine, painted: false, colors: ['#12806f', '#fff4e4'], help: 'Les étoiles rapportent le plus. Bouton X : retenez votre souffle pour viser droit.' },
  { id: 'marteau', name: 'Marteau de force', short: 'Marteau', Game: Marteau, colors: ['#c0405a', '#ffd34a'], help: 'Manette : martelez A pendant trois secondes pour gonfler la force. Sinon, frappez quand la jauge est en haut.' },
  { id: 'flechettes', name: 'Ballons et fléchettes', short: 'Fléchettes', Game: Flechettes, colors: ['#8b4fc4', '#fff4e4'], help: 'Les ballons dorés valent cinq fois plus. Bouton X : retenez votre souffle pour ne plus trembler.' },
  { id: 'taupes', name: 'Tape-taupes', Game: Taupes, colors: ['#e8884a', '#fff4e4'], help: 'Tapez les taupes dès qu’elles sortent. La taupe couronnée vaut cinq fois plus.' },
  { id: 'pince', name: 'Pince à peluches', short: 'Pince', Game: Pince, colors: ['#ff6fa8', '#fff4e4'], help: 'Amenez la pince au-dessus d’un lot, puis faites-la descendre. Le stick droit tourne la machine pour viser juste.' },
  // À deux en même temps ; seul, on affronte un forain.
  { id: 'duel', name: 'Duel de taupes', short: 'Duel', Game: DuelTaupes, together: true, colors: ['#3f7fd8', '#e2475f'], help: 'Tapez plus de taupes que votre adversaire, en même temps que lui.' },
  { id: 'chevaux', name: 'Course de chevaux', short: 'Chevaux', Game: Chevaux, together: true, colors: ['#2f9a5a', '#ffd34a'], help: 'Les trous bougent : visez un peu devant eux. Plus le trou est haut, plus votre cheval avance.' },
  { id: 'bataille', name: 'Bataille de ballons d’eau', short: 'Ballons d’eau', Game: Bataille, together: true, colors: ['#2f7fd8', '#9fe0ff'], help: 'Déplacez-vous, esquivez et lancez vos ballons avant la fin du temps.' },
];

const rand = rng(17);
const rr = (a, b) => a + rand() * (b - a);
const hit = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();

export class Stands {
  constructor(renderer, { store, recall, toast }) {
    this.store = store;
    this.toast = toast;
    this.scene = new THREE.Scene();
    this.games = new Map();
    this.booths = new Map(); // un décor par stand, habillage et famille de lots
    this.index = 0;
    this.panel = new Panel(() => this.rows());
    this.eye = new THREE.Vector3(0, 2, 2);
    this.ray = new THREE.Raycaster();
    this.dusk = 0;
    this.shake = 0;
    this.tape = new Tape(); // le ralenti de la fin de manche
    this.overFor = 0;
    this.againLabel = () => null;
    // À deux, chacun son tour : « prefix » dit à qui c'est, « verdict » complète l'annonce de fin.
    this.prefix = () => '';
    this.verdict = () => '';
    this.onRound = null;
    this.played = false;
    const read = (key, fallback) => {
      try { return JSON.parse(recall(key)) ?? fallback; } catch { return fallback; }
    };
    this.best = read('records', {});
    this.prizes = read('peluches', []);
    this.levels = read('niveaux', {});
    this.choices = read('reglages', {});
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environmentIntensity = 0.3;
    this.buildFairground();
    this.confetti = new Confetti(this.scene, 2500);
    this.sight = reticle();
    this.scene.add(this.sight);
    this.shelf = new THREE.Group();
    this.scene.add(this.shelf);
    this.trophy = null;

    const bar = $('stand-pick');
    GAMES.forEach((g, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.value = g.id;
      b.textContent = g.short ?? g.name;
      b.addEventListener('click', () => { sound.unlock(); this.select(i); b.blur(); });
      bar.append(b);
    });
    $('stand-again').addEventListener('click', (e) => { sound.unlock(); this.again(); e.currentTarget.blur(); });
  }

  // ---------- Le champ de foire, derrière le stand ----------
  buildFairground() {
    const s = this.scene;
    this.hemi = new THREE.HemisphereLight('#fff1dc', '#5c4a80', 1.35);
    s.add(this.hemi);
    const sun = new THREE.DirectionalLight('#ffe0b4', 1.9);
    sun.position.set(2.5, 6, 3.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 7, bottom: -5, near: 1, far: 22 });
    sun.shadow.bias = -0.0004;
    sun.target.position.set(0, 0, -3);
    s.add(sun, sun.target);
    this.sun = sun;
    this.lamp = new THREE.PointLight('#ffb870', 6, 11, 1.6);
    this.lamp.position.set(0, 3.3, -1.3);
    s.add(this.lamp);

    this.sky = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { dusk: { value: 0 } },
      vertexShader: 'varying vec3 v; void main(){ v = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float dusk; varying vec3 v;
        void main(){
          float h = clamp(normalize(v).y * 2.6 + 0.08, 0.0, 1.0);
          vec3 day = mix(vec3(1.0, 0.66, 0.46), mix(vec3(0.72, 0.55, 0.85), vec3(0.2, 0.38, 0.85), smoothstep(0.3, 1.0, h)), smoothstep(0.0, 0.45, h));
          vec3 night = mix(vec3(0.42, 0.18, 0.38), mix(vec3(0.12, 0.09, 0.3), vec3(0.015, 0.02, 0.09), smoothstep(0.3, 1.0, h)), smoothstep(0.0, 0.45, h));
          gl_FragColor = vec4(mix(day, night, dusk), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), this.sky);
    s.add(sky);

    const cobbles = canvasTexture(256, 256, (g) => {
      g.fillStyle = '#6d5a64';
      g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 8; y++) {
        for (let x = 0; x < 8; x++) {
          g.fillStyle = `hsl(${rr(18, 34)}, ${rr(16, 30)}%, ${rr(48, 64)}%)`;
          g.beginPath();
          g.roundRect(x * 32 + (y % 2) * 16 + 2, y * 32 + 2, 28, 28, 9);
          g.fill();
        }
      }
    });
    cobbles.wrapS = cobbles.wrapT = THREE.RepeatWrapping;
    cobbles.repeat.set(26, 26);
    mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), mat('#ffffff', { map: cobbles, rough: 0.9 }), { parent: s, pos: [0, -0.27, 0], cast: false });

    // Des chapiteaux, une grande roue, des fanions et des lumières au loin.
    const palette = [['#e2475f', '#fff4e4'], ['#3f7fd8', '#fff4e4'], ['#ffb52e', '#e2475f'], ['#8b4fc4', '#ffd9ec'], ['#2f9a5a', '#fff4e4']];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      const x = side * rr(4.8, 22), z = rr(-28, -4) - (Math.abs(x) < 8 ? 9 : 0);
      const [a, b] = palette[i % palette.length];
      const r = rr(1.1, 2.3), h = rr(1.5, 2.3);
      mesh(cyl(r, r, h, 20, true), canvasCloth(a, b, 16), { parent: s, pos: [x, h / 2 - 0.27, z], cast: false });
      mesh(new THREE.ConeGeometry(r * 1.18, r * 0.95, 20, 1, true), canvasCloth(a, b, 20), { parent: s, pos: [x, h - 0.27 + r * 0.47, z], cast: false });
      mesh(ball(0.14, 10, 8), mat('#ffd34a', { glow: [0.6, 1.4] }), { parent: s, pos: [x, h + r * 0.95 - 0.2, z], cast: false });
    }
    this.wheel = new THREE.Group();
    this.wheel.position.set(-13, 8.6, -34);
    this.wheel.rotation.y = 0.35;
    s.add(this.wheel);
    const frame = mat('#f4efe6', { rough: 0.5 });
    for (const r of [7, 5.2]) mesh(new THREE.TorusGeometry(r, 0.09, 8, 72), frame, { parent: this.wheel, cast: false });
    this.gondolas = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      mesh(box(0.07, 7, 0.07), frame, { parent: this.wheel, pos: [Math.cos(a) * 3.5, Math.sin(a) * 3.5, 0], rot: [0, 0, a - Math.PI / 2], cast: false });
      const seat = new THREE.Group();
      seat.position.set(Math.cos(a) * 7, Math.sin(a) * 7, 0);
      mesh(box(0.9, 0.7, 0.6, 0.2), mat(['#e2475f', '#ffb52e', '#3f7fd8', '#2fbf6a'][i % 4], { glow: [0.15, 0.7] }), { parent: seat, pos: [0, -0.45, 0], cast: false });
      this.wheel.add(seat);
      this.gondolas.push(seat);
    }
    for (const x of [-1, 1]) mesh(box(0.25, 10, 0.25), frame, { parent: s, pos: [-13 + x * 2.2, 4.1, -34.6], rot: [0, 0, x * 0.22], cast: false });
    this.lights = [];
    for (const [z, y] of [[-8.5, 5.4], [-13, 6.6], [-19, 8]]) {
      this.lights.push(...bulbs(s, new THREE.Vector3(-13, y, z), new THREE.Vector3(0, y - 0.6, z - 1), 26, 0.9));
      this.lights.push(...bulbs(s, new THREE.Vector3(0, y - 0.6, z - 1), new THREE.Vector3(13, y, z), 26, 0.9));
    }
    const dot = canvasTexture(64, 64, (g) => {
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.4, 'rgba(255,255,255,0.55)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
    });
    const count = 420;
    const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      positions.set([rr(-40, 40), rr(0.3, 7), rr(-48, -9)], i * 3);
      c.set(['#ffd9a0', '#ff9ac0', '#9fd8ff', '#fff1a8'][i % 4]).toArray(colors, i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.bokeh = new THREE.PointsMaterial({ size: 0.45, map: dot, vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    s.add(new THREE.Points(geo, this.bokeh));
  }

  // ---------- Choisir un stand ----------
  get def() { return GAMES[this.index]; }

  select(i) {
    this.panel.close();
    this.custom = null;
    this.tape.stop(); // on range le ralenti avant de changer de stand
    this.index = (i + GAMES.length) % GAMES.length;
    const def = this.def;
    if (this.current) this.scene.remove(this.current.stand, this.current.game.group);
    let game = this.games.get(def.id);
    if (!game) {
      game = new def.Game(this);
      game.id = def.id;
      this.games.set(def.id, game);
    }
    this.current = { ...this.booth(def), game };
    this.scene.add(this.current.stand, game.group);
    game.relot?.();
    this.fillShelf();
    this.again();
    this.restyle(this.scene);
    const bar = $('stand-pick');
    for (const b of bar.children) b.setAttribute('aria-pressed', String(b.dataset.value === def.id));
    const active = bar.children[this.index];
    bar.scrollLeft = active.offsetLeft - bar.offsetLeft - (bar.clientWidth - active.clientWidth) / 2;
    this.store('stand', def.id);
    this.onSelect?.();
  }

  get game() { return this.current.game; }
  get level() { return this.custom?.level ?? this.levels[this.def.id] ?? 0; }

  // ---------- Les réglages du stand ----------
  // Ceux d'un stand dont le joueur a écrit les règles restent ceux d'origine.
  choice(key) { return this.custom ? null : this.choices[this.def.id]?.[key] ?? null; }
  get size() { return SIZES[this.choice('taille') ?? 1][1]; }
  get distance() { return this.def.id === 'pince' ? 1 : DISTANCES[this.choice('distance') ?? 1][1]; }
  get height() { return HEIGHTS[this.choice('distance') ?? 1][1]; }
  get moving() { return this.choice('mouvement') ?? 0; }
  get lots() { return this.choices[this.def.id]?.lots ?? 'peluches'; }
  get zoom() { return this.choices[this.def.id]?.zoom ?? 1; }

  choose(key, value) {
    const mine = (this.choices[this.def.id] ??= {});
    if (value === undefined) delete mine[key];
    else mine[key] = value;
    this.store('reglages', JSON.stringify(this.choices));
  }

  rows() {
    const id = this.def.id, claw = id === 'pince';
    const [title, values, unit = ''] = COUNTS[id];
    // Une nouvelle partie avec ce réglage.
    const restart = (key, value) => {
      this.custom = null;
      this.choose(key, value);
      this.again();
      this.restyle(this.scene);
    };
    const scale = (key, label, list) => ({ title: label, names: list.map(([name]) => name), at: () => this.choices[id]?.[key] ?? 1, set: (i) => restart(key, i) });
    const zooms = ZOOMS.map(([, k]) => Math.abs(Math.log(k / this.zoom)));
    const courses = this.game.courses;
    const course = courses ? [{ title: 'Parcours', names: courses, at: () => this.choices[id]?.parcours ?? 0, set: (i) => restart('parcours', i) }] : [];
    return [
      { title, names: ['Normal', ...values.map((v) => `${v}${unit}`)], at: () => values.indexOf(this.choices[id]?.essais) + 1, set: (i) => restart('essais', i ? values[i - 1] : undefined) },
      { title: 'Niveau', names: ['Très facile', 'Facile', 'Moyen', 'Difficile', 'Expert'], at: () => EASIEST.indexOf(this.level), set: (i) => this.setLevel(EASIEST[i]) },
      ...course,
      { title: claw ? 'Dans la machine' : 'Lots à gagner', names: FAMILIES.map((f) => f.name), at: () => FAMILIES.indexOf(family(this.lots)), set: (i) => this.setLots(FAMILIES[i].id) },
      scale('taille', claw ? 'Taille du bac' : 'Taille des cibles', SIZES),
      scale('distance', claw ? 'Hauteur de la pince' : 'Distance', claw ? HEIGHTS : DISTANCES),
      { title: 'Mouvement', names: MOVES, at: () => this.moving, set: (i) => restart('mouvement', i) },
      { title: 'Décor', names: DECORS.map((d) => d.name), at: () => this.choices[id]?.decor ?? 0, set: (i) => { this.choose('decor', i); this.redecorate(); } },
      { title: 'Zoom', names: ZOOMS.map(([name]) => name), at: () => zooms.indexOf(Math.min(...zooms)), set: (i) => this.choose('zoom', ZOOMS[i][1]) },
    ];
  }

  setLots(id) {
    this.choose('lots', id);
    this.redecorate();
    this.game.relot?.();
  }

  // LB et RB : la famille de lots suivante.
  cycleLots(step) {
    const at = FAMILIES.indexOf(family(this.lots));
    const next = FAMILIES[(at + step + FAMILIES.length) % FAMILIES.length];
    this.setLots(next.id);
    this.panel.draw();
    this.toast(`Lots : ${next.name}`);
  }

  // La baraque, avec son habillage et ses lots à gagner.
  booth(def) {
    const look = DECORS[this.choices[def.id]?.decor ?? 0], lots = this.choices[def.id]?.lots ?? 'peluches';
    const key = `${def.id}/${look.id ?? ''}/${lots}`;
    let made = this.booths.get(key);
    if (!made) {
      const depth = def.depth ?? 4.6;
      const b = booth({ id: def.id, title: def.name, colors: look.colors ?? def.colors, accent: look.accent, depth: def.depth, floor: def.floor ?? true, cast: def.cast ?? true, painted: def.painted ?? true, gift: lots === 'peluches' ? null : (size) => pickPrize(lots, size).view });
      if (def.floor === false) mesh(box(8.8, 0.1, depth + 1.2), mat('#3a2f52', { rough: 0.8 }), { parent: b.group, pos: [0, -0.22, -depth / 2 + 0.4] });
      dress(b.group, look.id, depth);
      made = { stand: b.group, lights: b.lights, hanging: b.hanging, people: b.people, front: b.front, roof: b.roof, depth };
      this.booths.set(key, made);
    }
    return made;
  }

  redecorate() {
    this.scene.remove(this.current.stand);
    this.current = { ...this.booth(this.def), game: this.game };
    this.scene.add(this.current.stand);
    this.fillShelf();
    this.restyle(this.scene);
  }

  // 282. Un stand dont le joueur a écrit les règles : un jeu, un objectif, des essais, un vent, un lot.
  playCustom(rules) {
    this.select(GAMES.findIndex((g) => g.id === rules.game.id));
    this.custom = rules;
    this.again();
  }

  cycleLevel(step) {
    this.setLevel(EASIEST[(EASIEST.indexOf(this.level) + step + EASIEST.length) % EASIEST.length]);
  }

  setLevel(grade) {
    this.custom = null;
    this.levels[this.def.id] = grade;
    this.store('niveaux', JSON.stringify(this.levels));
    this.again();
    this.restyle(this.scene);
    this.toast(`Niveau ${LEVELS[this.level]}`);
  }

  // Force du vent entre -1 et 1, ou null quand ce jeu n'en a pas.
  showWind(k) {
    const el = $('stand-wind');
    el.hidden = k === null;
    if (k === null) return;
    const force = Math.abs(k) > 0.66 ? 'fort' : Math.abs(k) > 0.33 ? 'moyen' : 'léger';
    el.textContent = `Vent ${force} ${k > 0 ? '▶▶▶'.slice(0, Math.ceil(Math.abs(k) * 3)) : '◀◀◀'.slice(0, Math.ceil(Math.abs(k) * 3))}`;
  }

  again() {
    if (this.played) {
      this.played = false;
      this.onRound?.();
    }
    this.flushTrophy();
    this.tape.clear();
    this.overFor = 0;
    $('pops').replaceChildren();
    this.game.reset();
    const own = this.custom;
    if (own) {
      if (own.counter) this.game[own.counter[0]] = own.count;
      if (this.game.windy) {
        const k = [0, 0.4, 0.9, 0.2, 1.35][own.wind] * (Math.random() < 0.5 ? -1 : 1);
        this.game.wind = k * 0.34;
        this.showWind(own.wind ? k : null);
      }
    }
    $('stand-level').textContent = `Niveau : ${LEVELS[this.level]}`;
    $('stand-again').classList.remove('big');
    this.showEnd();
    $('stand-action').textContent = this.game.action;
    this.say(own ? `${this.prefix()}${own.name} : marquez ${own.goal} points pour gagner ${own.prize}.` : `${this.prefix()}${this.def.help}`);
    this.refresh();
  }

  restyle(object) { applyStyle(object); }

  // ---------- La fin d'une manche : rejouer, revoir, quitter ----------
  // Un instant de répit, pour que le dernier tir ne relance pas la partie.
  get ready() { return Boolean(this.current) && this.game.over && this.overFor > 0.9; }

  replay() {
    if (!this.ready || !this.tape.play(this.game.group)) return false;
    this.showEnd();
    return true;
  }

  stopReplay() {
    if (!this.tape.playing) return false;
    this.tape.stop();
    this.showEnd();
    return true;
  }

  replaySpeed(step) {
    this.tape.faster(step);
    this.showEnd();
  }

  replayFilter() {
    this.tape.filter();
    this.showEnd();
  }

  showEnd() {
    const bar = $('stand-row'), done = this.ready;
    $('stand-replay').hidden = !this.tape.playing;
    $('stand-replay-speed').textContent = `×${String(SPEEDS[this.tape.speed]).replace('.', ',')}`;
    $('stand-replay-what').textContent = this.tape.onlyGood && this.tape.hasGood ? 'Les réussites' : 'Tous les essais';
    bar.classList.toggle('fini', done);
    bar.classList.toggle('ralenti', this.tape.playing);
    $('stand-end').hidden = !done;
    $('stand-again-label').textContent = (done && this.againLabel()) || 'Rejouer';
    $('stand-watch-label').textContent = this.tape.playing ? 'Arrêter le ralenti' : 'Revoir';
  }

  // ---------- Les peluches gagnées, alignées au fond du stand ----------
  slot(i) {
    const z = -this.current.depth + 0.32;
    return new THREE.Vector3(-2.45 + (i % 14) * 0.377, 2.86, z);
  }

  fillShelf() {
    this.shelf.clear();
    if (!this.current) return;
    const z = -this.current.depth + 0.3;
    const shown = this.prizes.slice(-14);
    // L'étagère de vos gains n'apparaît qu'avec le premier lot.
    if (shown.length) {
      mesh(box(5.1, 0.06, 0.34), wood(), { parent: this.shelf, pos: [0, 2.82, z] });
      // Deux chaînes la tiennent à la charpente.
      const chain = mat('#ffcf4a', { rough: 0.3, metal: 0.8 });
      for (const x of [-2.42, 2.42]) {
        for (const e of [-0.13, 0.13]) mesh(cyl(0.014, 0.014, 1.45, 6), chain, { parent: this.shelf, pos: [x, 3.55, z + e], cast: false });
        mesh(box(0.06, 0.05, 0.4), chain, { parent: this.shelf, pos: [x, 2.79, z], cast: false });
      }
    }
    shown.forEach((p, i) => {
      const toy = lot(p.kind, p.color, p.giant ? 0.62 : p.big ? 0.42 : 0.3);
      toy.position.copy(this.slot(i));
      this.shelf.add(toy);
    });
    this.restyle(this.shelf);
  }

  // Ranger une peluche sans être devant un stand (boutique, tombola).
  keep(kind = PLUSH_KINDS[Math.floor(Math.random() * PLUSH_KINDS.length)], color, big = true) {
    const toy = lot(kind, color, big ? 0.55 : 0.4);
    this.prizes.push({ kind, color: color ?? toy.userData.color, big });
    if (this.prizes.length > 60) this.prizes.shift();
    this.store('peluches', JSON.stringify(this.prizes));
    return { toy, kind };
  }

  // Une peluche de plus : elle tournoie devant le joueur avant de rejoindre l'étagère.
  award(kind, color, big = true) {
    this.flushTrophy();
    // Sans lot désigné, on en tire un dans la famille choisie pour ce stand.
    if (!kind && this.lots !== 'peluches') ({ kind } = pickPrize(this.lots));
    const won = this.keep(kind, color, big);
    const toy = won.toy;
    kind = won.kind;
    const from = this.game.camera.target.clone().lerp(this.eye, 0.45);
    toy.position.copy(from);
    this.scene.add(toy);
    this.restyle(toy);
    this.trophy = { view: toy, from, t: 0 };
    this.toast(`Vous gagnez ${prizeName(kind)} !`);
    this.celebrate(from);
    this.refresh();
  }

  flushTrophy() {
    if (!this.trophy) return;
    this.scene.remove(this.trophy.view);
    this.trophy = null;
    this.fillShelf();
  }

  finish(game, message, prize) {
    const own = this.custom;
    if (own) {
      this.played = true;
      const won = game.score >= own.goal;
      this.say(won ? `Objectif atteint : ${game.score} points. Vous gagnez ${own.prize} !` : `${game.score} points. Il en manquait ${own.goal - game.score}.`);
      $('stand-again').classList.add('big');
      if (won) this.award(undefined, undefined, false);
      return this.refresh();
    }
    // Avec plus d'essais que d'habitude, le record compte à proportion.
    const fair = Math.round(game.score * (game.share ?? 1));
    const record = fair > (this.best[game.id] ?? 0);
    if (record) {
      this.best[game.id] = fair;
      this.store('records', JSON.stringify(this.best));
    }
    this.played = true;
    this.say(`${message}${record && game.score ? ' Nouveau record !' : ''}${this.verdict(game)}`);
    $('stand-again').classList.add('big');
    if (prize) this.award(undefined, undefined, prize === 'grand');
    this.refresh();
  }

  celebrate(at) {
    this.joy = 2.6;
    this.confetti.burst(tmp.copy(at), 140, 4.5, 0.45);
    this.confetti.burst(tmp.set(-2.6, 3.4, -1), 90, 4, 0.5);
    this.confetti.burst(tmp.set(2.6, 3.4, -1), 90, 4, 0.5);
    sound.star();
  }

  // ---------- Affichage ----------
  say(text) { $('stand-msg').textContent = text; }

  refresh() {
    if (!this.current) return;
    const game = this.game, [n, label] = game.left();
    $('stand-score').textContent = game.score.toLocaleString('fr-FR');
    $('stand-left').textContent = String(n);
    $('stand-left-label').textContent = label;
    $('stand-best').textContent = (this.best[game.id] ?? 0).toLocaleString('fr-FR');
    $('stand-prizes').textContent = String(this.prizes.length);
  }

  // Les points s'envolent de l'endroit touché.
  pop(text, at, big = false) {
    if (!this.camera) return;
    tmp.copy(at).project(this.camera);
    const el = document.createElement('span');
    el.textContent = text;
    el.className = big ? 'pop big' : 'pop';
    el.style.left = `${(tmp.x * 0.5 + 0.5) * 100}%`;
    el.style.top = `${(-tmp.y * 0.5 + 0.5) * 100}%`;
    $('pops').append(el);
    setTimeout(() => el.remove(), 1100);
    if (big) this.shake = 0.25;
  }

  cameraPose(out, aspect) {
    const c = this.game.camera;
    out.target.copy(c.target);
    tmp.copy(c.pos).sub(c.target);
    const dist = tmp.length();
    const fov = aspect < 1 ? Math.min(92, c.fov * 1.22) : c.fov;
    // Sur un écran étroit, on recule juste assez pour voir tout le jeu.
    const half = dist * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect;
    const back = Math.max(1, c.width / 2 / half);
    // Le zoom du joueur, et le recul quand on choisit de jouer plus loin.
    const away = this.zoom * Math.pow(this.distance, 0.6);
    // En s'éloignant, on recadre sur toute la baraque : le forain, ses clients, l'enseigne.
    out.target.lerp(tmp2.set(0, 1.9, -2.6), THREE.MathUtils.clamp((away - 1) / 1.1, 0, 1) * 0.85);
    const slow = this.tape.playing ? Math.sin(this.tape.progress * Math.PI) : 0;
    out.pos.copy(out.target).addScaledVector(tmp, back * 1.1 * away * (1 - slow * 0.18));
    out.pos.x += slow * c.width * 0.22;
    out.pos.y += this.game.tilt ?? 0;
    out.up.set(0, 1, 0);
    out.fov = c.fov;
    out.stiff = 5;
    return out;
  }

  // Le point de l'écran touché ou survolé déplace le viseur.
  point(camera, x, y) {
    this.ray.setFromCamera({ x, y }, camera);
    if (this.ray.ray.intersectPlane(this.game.plane, hit)) {
      if (this.game.turn) this.game.group.worldToLocal(hit);
      this.game.aim.copy(hit);
      this.game.clampAim();
    }
  }

  update(dt, time, ctl, camera, dusk) {
    this.camera = camera;
    this.eye.copy(camera.position);
    const game = this.game;
    // Vue de près et par-dessus : l'auvent s'efface pour ne pas cacher le jeu.
    this.current.front.visible = camera.position.y < 3.2 || camera.position.z > 4.5;
    this.current.roof.visible = camera.position.y < 3.6 || camera.position.z > 3;
    // LT éloigne la vue, RT la rapproche ; on retient le zoom de chaque stand.
    if (ctl.zoom) this.choose('zoom', THREE.MathUtils.clamp(this.zoom * Math.exp(ctl.zoom * dt * 1.2), 0.55, 2.3));
    // Le stick droit tourne la machine quand elle s'y prête ; sinon il aide à viser.
    if (game.turn && (ctl.rx || ctl.ry)) game.look(ctl.rx, ctl.ry, dt);
    const x = THREE.MathUtils.clamp(ctl.x + (game.turn ? 0 : ctl.rx ?? 0), -1, 1);
    const y = THREE.MathUtils.clamp(ctl.y + (game.turn ? 0 : ctl.ry ?? 0), -1, 1);
    // Panneau ou menu ouvert : la partie attend.
    const paused = this.panel.open || Boolean(this.frozen?.());
    if (this.tape.playing) {
      if (!this.tape.step(dt)) this.showEnd();
    } else if ((x || y) && !paused) game.steer(x, y, dt);
    if (!this.tape.playing && !paused) {
      // Un essai commence : un appui, ou un lancer de moins à jouer.
      const left = game.timed ? 0 : game.left()[0];
      game.tick(dt, time, ctl);
      if (!game.over && (ctl.press || (!game.timed && game.left()[0] < left))) this.tape.act(game.clipSeconds ?? 3.5);
      if (game.over) {
        const was = this.ready;
        this.overFor += dt;
        if (!was && this.ready) this.showEnd();
      }
      // On filme la manche, et encore un instant après le dernier coup.
      if (this.overFor < 1.2) this.tape.record(game.group, dt);
    }

    const sight = this.sight;
    sight.visible = game.reticle && !game.over && !this.tape.playing && !paused;
    game.toWorld(sight.position.copy(game.shot));
    if (game.flat) sight.rotation.set(-Math.PI / 2, 0, 0);
    else sight.quaternion.copy(camera.quaternion);
    sight.scale.setScalar(Math.max(0.6, camera.position.distanceTo(game.shot) * 0.17));

    const gauge = game.over || this.tape.playing ? null : game.gauge;
    $('stand-gauge').hidden = !gauge;
    if (gauge) {
      $('stand-zone').style.left = `${gauge.zone[0] * 100}%`;
      $('stand-zone').style.width = `${(gauge.zone[1] - gauge.zone[0]) * 100}%`;
      $('stand-mark').style.left = `${gauge.value * 100}%`;
    }

    const t = this.trophy;
    if (t) {
      t.t += dt;
      t.view.rotation.y += dt * 5;
      const k = THREE.MathUtils.smoothstep(t.t, 1.3, 2.3);
      t.view.position.lerpVectors(t.from, this.slot(Math.min(13, this.prizes.length - 1)), k);
      t.view.position.y += Math.sin(t.t * 5) * 0.05 * (1 - k);
      t.view.scale.setScalar(THREE.MathUtils.lerp(0.55, 0.38, k) * Math.min(1, t.t * 3));
      if (t.t > 2.35) this.flushTrophy();
    }

    this.dusk += Math.sign(dusk - this.dusk) * Math.min(Math.abs(dusk - this.dusk), dt * 0.9);
    this.sky.uniforms.dusk.value = this.dusk;
    this.hemi.intensity = 1.35 - this.dusk * 0.75;
    this.sun.intensity = 1.9 - this.dusk * 1.3;
    this.lamp.intensity = 5 + this.dusk * 7;
    this.bokeh.opacity = 0.42 + this.dusk * 0.5;
    this.wheel.rotation.z += dt * 0.09;
    for (const g of this.gondolas) g.rotation.z = -this.wheel.rotation.z;
    twinkle(this.lights, time);
    twinkle(this.current.lights, time);
    this.joy = Math.max(0, (this.joy ?? 0) - dt);
    cheer(this.current.people, time, this.joy);
    this.current.hanging.forEach((toy, i) => (toy.rotation.z = Math.sin(time * 1.3 + i * 1.7) * 0.05));
    this.confetti.update(dt);
  }
}
