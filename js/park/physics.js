// La matière du parc : les obstacles fixes (rangés par cases pour les retrouver vite)
// et les personnes, que l'on peut pousser mais jamais traverser.
const CELL = 4;
const key = (i, j) => (i + 512) * 2048 + (j + 512);

// « top » : on peut se tenir dessus. On y monte d'un pas s'il est bas (« step »), sinon d'un saut.
// Les rochers des berges (« wet ») se gravissent à pied par les promeneurs, pas par les passants.
const reachable = (s, y, who) => (s.wet && who?.walker) || y >= s.top - (s.step ?? 0.06);
const inside = (s, x, z, pad) => (s.hw ? Math.abs(x - s.x) < s.hw + pad && Math.abs(z - s.z) < s.hd + pad : Math.hypot(x - s.x, z - s.z) < s.r + pad);

export class SolidGrid {
  constructor(list) {
    this.source = list;
    this.seen = -1;
    this.cells = new Map();
    this.found = [];
    this.pass = 0;
  }

  // Un lieu qui se reconstruit en cours de partie demande à tout reclasser.
  dirty() { this.seen = -1; }

  // La liste grandit au fil de la construction du parc : on reclasse alors tout.
  sync() {
    if (this.seen === this.source.length) return;
    this.seen = this.source.length;
    this.cells.clear();
    for (const s of this.source) {
      if (s.ghost) continue;
      const rx = s.hw ?? s.r, rz = s.hd ?? s.r;
      for (let i = Math.floor((s.x - rx) / CELL); i <= Math.floor((s.x + rx) / CELL); i++) {
        for (let j = Math.floor((s.z - rz) / CELL); j <= Math.floor((s.z + rz) / CELL); j++) {
          const k = key(i, j);
          if (!this.cells.has(k)) this.cells.set(k, []);
          this.cells.get(k).push(s);
        }
      }
    }
  }

  near(x, z, reach) {
    this.sync();
    const out = this.found, pass = ++this.pass;
    out.length = 0;
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++) {
      for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) {
        for (const s of this.cells.get(key(i, j)) ?? []) {
          if (s.pass !== pass) { s.pass = pass; out.push(s); }
        }
      }
    }
    return out;
  }

  // Ressort le rond (p.x, p.z, rayon) de tout ce qu'il chevauche.
  // « y » : hauteur des pieds, pour franchir en sautant ce qui est bas.
  // « hit » reçoit la direction de sortie de chaque choc.
  // « who » : { walker } pour un promeneur, qui entre dans l'eau là où les passants s'arrêtent.
  resolve(p, radius, y = 0, hit = null, who = null) {
    // Deux obstacles voisins peuvent se renvoyer le rond : on repasse tant qu'il en touche un.
    let touched = false;
    for (let pass = 0; pass < 3 && this.pushOut(p, radius, y, hit, who); pass++) touched = true;
    return touched;
  }

  // Y a-t-il un rocher de rive sous (x, z) ?
  onRock(x, z) { return this.near(x, z, 0.2).some((s) => s.wet && s.top !== undefined && inside(s, x, z, 0.3)); }

  // Le dessus du plus haut appui que les pieds (à la hauteur « y ») peuvent atteindre en (x, z).
  topAt(x, z, y, who = null) {
    this.sync();
    let best = 0;
    for (const s of this.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      if (s.top !== undefined && s.top > best && reachable(s, y, who) && inside(s, x, z, 0.12)) best = s.top;
    }
    return best;
  }

  pushOut(p, radius, y, hit, who = null) {
    let touched = false;
    for (const s of this.near(p.x, p.z, radius + 0.1)) {
      // « h » : on passe par-dessus ; « from » : on passe par-dessous (garde-corps d'un pont).
      if ((s.h && y > s.h) || (s.from && y < s.from)) continue;
      // « shore » : la berge retient les passants, pas les promeneurs.
      if (who?.walker && s.shore) continue;
      if (s.top !== undefined && reachable(s, y, who)) continue;
      const dx = p.x - s.x, dz = p.z - s.z;
      if (s.hw) {
        // Un bloc rectangulaire : on ressort par le bord le plus proche.
        const inX = s.hw + radius - Math.abs(dx), inZ = s.hd + radius - Math.abs(dz);
        if (inX <= 0 || inZ <= 0) continue;
        const nx = inX < inZ ? Math.sign(dx || 1) : 0, nz = inX < inZ ? 0 : Math.sign(dz || 1);
        p.x += nx * inX;
        p.z += nz * inZ;
        touched = true;
        hit?.(nx, nz, s);
        continue;
      }
      const d = Math.hypot(dx, dz), r = s.r + radius;
      if (d >= r - 1e-6) continue;
      const nx = d > 0.001 ? dx / d : 1, nz = d > 0.001 ? dz / d : 0;
      p.x = s.x + nx * r;
      p.z = s.z + nz * r;
      touched = true;
      hit?.(nx, nz, s);
    }
    return touched;
  }
}

// ---------- Les personnes ----------
// L'état d'un passant : son écart à sa place (ox, oz), son élan, et ce qu'il ressent.
export const body = () => ({ ox: 0, oz: 0, vx: 0, vz: 0, hit: 0, long: 1, hard: false, calm: 0 });

const WORDS = {
  soft: ['Pardon !', 'Après vous.', 'Oups !', 'Je vous en prie.', 'Excusez-moi !'],
  mid: ['Hé !', 'Attention !', 'Doucement !', 'Mais enfin !', 'Oh là !'],
  hard: ['Aïe !', 'Ouille !', 'Mes lunettes !', 'Ma glace !', 'Regardez devant vous !'],
};
export const word = (kind) => WORDS[kind][Math.floor(Math.random() * WORDS[kind].length)];

const probe = { x: 0, z: 0 };

// Un pas de la rencontre entre le promeneur et une personne posée en (x, z) hors écart.
// « who » : { x, z, y, vx, vz, speed, radius, push: {x, z} } ; renvoie le genre de choc, ou null.
export function meet(b, x, z, radius, who, dt, grid, { fixed = false, alert = true, moving = false, heading = null } = {}) {
  // À deux joueurs, chacun ne réagit qu'au plus proche (et à pied dans le parc).
  const other = who.other;
  if (other && other.y < 1.3 && (who.y >= 1.3 || Math.hypot(x - other.x, z - other.z) < Math.hypot(x - who.x, z - who.z))) who = other;
  b.who = who;
  let event = null;
  const wx = x + b.ox, wz = z + b.oz;
  const dx = wx - who.x, dz = wz - who.z, d = Math.hypot(dx, dz) || 0.001;
  const min = radius + who.radius;
  const nx = dx / d, nz = dz / d;
  b.calm -= dt;
  b.hit -= dt;
  if (who.y < 1.3) {
    // Qui voit arriver un engin lancé s'écarte de sa route.
    if (!fixed && alert && who.speed > 6.5 && d < Math.min(9, who.speed * 0.8 + 1.5)) {
      const ux = who.vx / who.speed, uz = who.vz / who.speed;
      const ahead = dx * ux + dz * uz, aside = dx * -uz + dz * ux;
      if (ahead > 0 && Math.abs(aside) < min + 0.55) {
        const s = aside < 0 ? -1 : 1, k = 16 * dt;
        b.vx += -uz * s * k;
        b.vz += ux * s * k;
      }
    }
    // 261. Au pas, chacun se décale de lui-même avant d'arriver au contact.
    if (!fixed && who.speed > 0.6 && who.speed <= 6.5 && d < 2.6 && d > min) {
      const ux = who.vx / who.speed, uz = who.vz / who.speed;
      const ahead = dx * ux + dz * uz, aside = dx * -uz + dz * ux;
      if (ahead > 0 && Math.abs(aside) < min + 0.35) {
        const s = aside < 0 ? -1 : 1, k = 11 * dt * (1.2 - d / 2.6);
        b.vx += -uz * s * k;
        b.vz += ux * s * k;
      }
    } else if (heading && who.speed <= 0.6 && d < 2.6 && d > min) {
      // Celui qui marche contourne le promeneur arrêté sur son chemin.
      const [hx, hz] = heading, ahead = -(dx * hx + dz * hz), side = dx * hz - dz * hx;
      if (ahead > 0 && Math.abs(side) < min + 0.4) {
        const s = side < 0 ? -1 : 1, k = 12 * dt * (1.2 - d / 2.6);
        b.vx += hz * s * k;
        b.vz += -hx * s * k;
      }
    }
    if (d < min) {
      const overlap = min - d;
      const closing = who.vx * nx + who.vz * nz;
      // Un passant immobile ne fait jamais bouger un promeneur immobile.
      const give = fixed ? 0 : who.speed < 0.4 ? 1 : 0.7;
      b.ox += nx * overlap * give;
      b.oz += nz * overlap * give;
      who.push.x -= nx * overlap * (1 - give);
      who.push.z -= nz * overlap * (1 - give);
      if (closing > 0.5 && b.calm <= 0) {
        b.hard = !fixed && closing > 7.5;
        event = b.hard ? 'hard' : closing > 3.5 ? 'mid' : 'soft';
        b.long = b.hit = b.hard ? 2.8 : event === 'mid' ? 1.6 : 1.1;
        b.calm = b.hit + 0.6;
        if (!fixed) {
          const k = Math.min(7, closing * 0.6);
          b.vx += nx * k;
          b.vz += nz * k;
        }
      }
    }
  }
  if (!fixed) {
    b.ox += b.vx * dt;
    b.oz += b.vz * dt;
    const slow = Math.exp(-6 * dt);
    b.vx *= slow;
    b.vz *= slow;
    // Une fois le promeneur passé, chacun retourne à sa place.
    if (d > 3 && b.hit <= 0) {
      const back = Math.max(0, 1 - dt * 0.7);
      b.ox *= back;
      b.oz *= back;
    }
    const far = Math.hypot(b.ox, b.oz);
    if (far > 3.5) { b.ox *= 3.5 / far; b.oz *= 3.5 / far; }
    // Une personne poussée ne traverse ni banc, ni fontaine, ni stand.
    if (grid && (moving || b.ox || b.oz)) {
      probe.x = x + b.ox;
      probe.z = z + b.oz;
      if (grid.resolve(probe, radius)) { b.ox = probe.x - x; b.oz = probe.z - z; }
    }
  }
  return event;
}
