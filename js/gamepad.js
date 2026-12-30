// Manette : lecture par l'API Gamepad du navigateur, avec réattribution des boutons
// pour les modèles qui ne suivent pas la disposition « standard ».
const DEAD = 0.24; // zone morte : un stick usé ne fait pas dériver le personnage

export const ACTIONS = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'ls', 'rs', 'up', 'down', 'left', 'right'];
const CROSS = ['up', 'down', 'left', 'right'];
export const STICKS = ['lx', 'ly', 'rx', 'ry'];
// Les manettes qui ne passent pas par le navigateur : le téléphone (123).
export const virtualPads = [];

// Disposition standard : un numéro par position physique.
function standard() {
  const map = {};
  ACTIONS.forEach((name, i) => (map[name] = { b: i }));
  STICKS.forEach((name, i) => (map[name] = { a: i, s: 1, rest: 0 }));
  return map;
}

// Noms imprimés sur chaque marque, à la même position.
const LABELS = {
  xbox: { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', menu: 'Menu', view: 'Affichage', rs: 'RS' },
  playstation: { a: 'Croix', b: 'Rond', x: 'Carré', y: 'Triangle', lb: 'L1', rb: 'R1', lt: 'L2', rt: 'R2', menu: 'Options', view: 'Partage', rs: 'R3' },
  nintendo: { a: 'B', b: 'A', x: 'Y', y: 'X', lb: 'L', rb: 'R', lt: 'ZL', rt: 'ZR', menu: '+', view: '−', rs: 'RS' },
};

function kindOf(id) {
  if (/045e|xbox|xinput/i.test(id)) return 'xbox';
  if (/054c|dualsense|dualshock|playstation|wireless controller/i.test(id)) return 'playstation';
  if (/057e|nintendo|pro controller|joy-con/i.test(id)) return 'nintendo';
  return 'xbox';
}

function radial(x, y) {
  const m = Math.hypot(x, y);
  if (m < DEAD) return [0, 0];
  const k = Math.min(1, (m - DEAD) / (1 - DEAD)) / m;
  return [x * k, y * k];
}

export class Gamepads {
  constructor() {
    this.index = null;
    this.current = null;
    this.lock = null; // à deux : la manette réservée à ce joueur
    this.skip = null; // et celle de l'autre, à laisser tranquille
    this.kind = 'xbox';
    this.map = standard();
    this.custom = false;
    this.blocked = false;
    this.held = new Set();
    this.pressed = new Set();
    this.lx = this.ly = this.rx = this.ry = this.lt = this.rt = 0;
    this.repeat = { dir: '', wait: 0 };
    this.crossRepeat = { dir: '', wait: 0 };
    this.rest = new Map(); // position au repos des axes de chaque manette
    this.oneHand = 'non'; // 'gauche' ou 'droite' : toute la partie tient dans une main
    this.symbols = false; // montrer les symboles propres à la manette (✕ ○ □ △) au lieu de A B X Y
    this.raw = new Set();
  }

  get labels() {
    // A, B, X, Y partout, quelle que soit la manette ; les symboles sont au choix.
    const l = LABELS[this.kind === 'playstation' && !this.symbols ? 'xbox' : this.kind];
    if (this.oneHand === 'gauche') return { ...l, a: l.lb, rt: l.lt, rb: 'Clic stick' };
    if (this.oneHand === 'droite') return { ...l, a: l.rb, rb: 'Clic stick', rs: '' };
    return l;
  }

  list() {
    let real = [];
    try {
      real = navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected) : [];
    } catch {
      this.blocked = virtualPads.length === 0; // la fenêtre qui héberge le jeu interdit la manette
    }
    return [...real, ...virtualPads];
  }

  restOf(g) {
    if (!this.rest.has(g.index)) this.rest.set(g.index, [...g.axes]);
    return this.rest.get(g.index);
  }

  use(g) {
    this.index = g.index;
    this.id = g.id;
    this.kind = kindOf(g.id);
    this.map = standard();
    this.custom = false;
    if (g.virtual) return;
    try {
      const saved = JSON.parse(localStorage.getItem(`parc.pad.${g.id}`));
      if (saved) {
        this.map = saved;
        this.custom = true;
      }
    } catch { /* aucun réglage enregistré */ }
  }

  save(map) {
    // Un bouton réattribué ne doit plus déclencher aussi sa commande d'origine.
    const taken = new Set(Object.values(map).map((m) => (m.b !== undefined ? `b${m.b}` : `a${m.a}`)));
    const base = Object.entries(standard()).filter(([, m]) => !taken.has(m.b !== undefined ? `b${m.b}` : `a${m.a}`));
    this.map = { ...Object.fromEntries(base), ...map };
    this.custom = true;
    try { localStorage.setItem(`parc.pad.${this.id}`, JSON.stringify(this.map)); } catch { /* navigation privée */ }
  }

  reset() {
    this.map = standard();
    this.custom = false;
    try { localStorage.removeItem(`parc.pad.${this.id}`); } catch { /* idem */ }
  }

  value(g, bind) {
    if (!bind) return 0;
    if (bind.b !== undefined) {
      const b = g.buttons[bind.b];
      return b ? Math.max(b.value, b.pressed ? 1 : 0) : 0;
    }
    const v = g.axes[bind.a];
    if (v === undefined) return 0;
    if (bind.v !== undefined) return Math.abs(v - bind.v) < 0.2 ? 1 : 0; // croix lue comme un axe
    const rest = bind.rest ?? 0;
    return ((v - rest) * bind.s) / Math.max(1, Math.abs(bind.s - rest));
  }

  // Un stick qui ne revient pas tout à fait au centre ne doit rien faire avancer.
  stick(g, bind) {
    if (bind?.a === undefined) return this.value(g, bind);
    const rest = this.restOf(g)[bind.a] ?? 0, now = g.axes[bind.a] ?? 0;
    // Un axe bloqué au bout depuis le branchement n'est pas un stick : on l'ignore tant qu'il ne bouge pas.
    if (Math.abs(rest) > 0.9 && Math.abs(now - rest) < 0.02) return 0;
    // Petit décalage d'usure : on le retranche.
    const value = this.value(g, bind);
    return Math.abs(rest) < 0.35 ? value - rest * (bind.s ?? 1) : value;
  }

  // À appeler une fois par image. Renvoie true si une manette vient d'être utilisée.
  poll() {
    const pads = this.list();
    if (this.lock !== null && !pads.some((g) => g.index === this.lock)) this.lock = null; // débranchée
    const busy = (g) => {
      const rest = this.restOf(g);
      return g.buttons.some((b) => b.pressed) || g.axes.some((v, i) => Math.abs(v - rest[i]) > 0.5);
    };
    const mine = pads.filter((g) => (this.lock === null ? g.index !== this.skip : g.index === this.lock));
    const gp = mine.find(busy) ?? mine.find((g) => g.index === this.index) ?? mine[0] ?? null;
    const before = this.raw;
    this.held = this.raw = new Set();
    this.pressed = new Set();
    this.current = gp;
    if (!gp) {
      this.lx = this.ly = this.rx = this.ry = this.lt = this.rt = 0;
      return false;
    }
    if (gp.index !== this.index || gp.id !== this.id) this.use(gp);
    for (const name of ACTIONS) {
      if (this.value(gp, this.map[name]) > 0.5) {
        this.held.add(name);
        if (!before.has(name)) this.pressed.add(name);
      }
    }
    this.steady();
    [this.lx, this.ly] = radial(this.stick(gp, this.map.lx), this.stick(gp, this.map.ly));
    [this.rx, this.ry] = radial(this.stick(gp, this.map.rx), this.stick(gp, this.map.ry));
    this.lt = Math.max(0, this.value(gp, this.map.lt));
    this.rt = Math.max(0, this.value(gp, this.map.rt));
    if (this.oneHand !== 'non') this.single();
    return busy(gp);
  }

  // La croix ne donne qu'une direction à la fois : un pouce qui roule sur la voisine ne doit rien
  // déclencher. Le haut et le bas passent devant ; la gauche et la droite attendent un bref instant,
  // au cas où le pouce finisse par appuyer en haut ou en bas.
  steady() {
    const now = CROSS.filter((d) => this.held.has(d));
    const tapped = !now.length && !this.way ? this.waiting?.dir : null;
    if (!now.length) this.way = this.waiting = null;
    else if (!this.way) {
      const vertical = now.find((d) => d === 'up' || d === 'down');
      if (!vertical) this.waiting ??= { dir: now[0], since: performance.now() };
      if (vertical || performance.now() - this.waiting.since > 70) {
        this.way = vertical ?? this.waiting.dir;
        this.waiting = null;
        this.fresh = true;
      }
    }
    for (const d of CROSS) (this.held.delete(d), this.pressed.delete(d));
    const dir = this.way ?? tapped;
    if (!dir) return;
    this.held.add(dir);
    if (this.fresh || tapped) this.pressed.add(dir);
    this.fresh = false;
  }

  // D'une seule main : la gâchette haute agit, la basse court, le clic du stick tient lieu de RB.
  single() {
    const left = this.oneHand === 'gauche';
    const moved = left ? { lb: 'a', lt: 'rt', ls: 'rb' } : { rb: 'a', rs: 'rb' };
    const rename = (set) => new Set([...set].map((name) => moved[name] ?? name));
    this.held = rename(this.raw);
    this.pressed = rename(this.pressed);
    if (left) {
      this.rt = Math.max(this.rt, this.lt);
      this.lt = 0;
    } else {
      if (Math.hypot(this.rx, this.ry) > Math.hypot(this.lx, this.ly)) [this.lx, this.ly] = [this.rx, this.ry];
      this.rx = this.ry = 0;
    }
  }

  // La croix seule : elle choisit les boutons à l'écran, sans toucher à la caméra.
  cross(dt) {
    const h = this.held;
    const dir = ['up', 'down', 'left', 'right'].find((d) => h.has(d)) ?? '';
    return this.repeated(this.crossRepeat, dir, dt);
  }

  // Le stick gauche seul, pour les menus et le choix des spectacles.
  step(dt) {
    let dir = '';
    if (this.ly < -0.55) dir = 'up';
    else if (this.ly > 0.55) dir = 'down';
    else if (this.lx < -0.55) dir = 'left';
    else if (this.lx > 0.55) dir = 'right';
    return this.repeated(this.repeat, dir, dt);
  }

  // Une direction, puis des répétitions tant qu'on la maintient.
  repeated(r, dir, dt) {
    if (!dir) {
      r.dir = '';
      return '';
    }
    if (dir !== r.dir) {
      r.dir = dir;
      r.wait = 0.4;
      return dir;
    }
    r.wait -= dt;
    if (r.wait > 0) return '';
    r.wait = 0.18;
    return dir;
  }

  get canRumble() {
    const g = this.current;
    return Boolean(g?.vibrationActuator?.playEffect || g?.hapticActuators?.[0]?.pulse);
  }

  rumble(strong, weak, ms) {
    const g = this.current;
    if (!g) return;
    // En dessous de 90 ms, la plupart des moteurs n'ont pas le temps de se faire sentir.
    const duration = Math.max(90, ms);
    const s = Math.min(1, strong * 1.25), w = Math.min(1, weak * 1.25);
    if (g.vibrationActuator?.playEffect) {
      g.vibrationActuator.playEffect('dual-rumble', { startDelay: 0, duration, strongMagnitude: s, weakMagnitude: w })?.catch(() => {});
    } else {
      g.hapticActuators?.[0]?.pulse?.(Math.max(s, w), duration)?.catch?.(() => {});
    }
  }
}
