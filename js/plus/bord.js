// La vie à bord et autour des manèges (propositions 15 à 18) : la photo que l'on cadre soi-même, le
// carnet de sensations, la file d'attente avec son jeu du jour, et les passagers qui ont leur caractère.
import { THREE } from '../core.js';
import { sound } from '../audio.js';
import { Visitor } from '../park/crowd.js';
import { pick, ease } from './outils.js';

const at = new THREE.Vector3(), head = new THREE.Vector3(), lens = new THREE.Vector3(), across = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const box = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

// ---------- 18. Les caractères ----------
// Ce que chacun dit selon le moment : départ, montée, sommet, chute, vitesse, calme, arrivée.
const PASSAGERS = {
  peureux: {
    name: 'le peureux', depart: ['Je regrette déjà…', 'Est-ce que c’est solide, au moins ?', 'Je garde les yeux fermés.'], montee: ['Pourquoi est-ce que l’on monte encore ?', 'Ne regardez pas en bas !', 'Je veux descendre !'],
    sommet: ['C’est beaucoup trop haut !', 'Je vois ma maison… et mes erreurs.'], chute: ['Maman !', 'Je le savais !', 'Mon estomac est resté là-haut !'], vitesse: ['Moins vite, par pitié !', 'Mes cheveux s’envolent !'],
    calme: ['Ah, là, cela me va très bien.', 'Restons ici, voulez-vous ?'], fin: ['Je suis vivant !', 'Plus jamais… enfin, peut-être demain.'],
  },
  casse_cou: {
    name: 'le casse-cou', depart: ['Enfin ! Plus vite !', 'Sans les mains, d’accord ?', 'J’ai fait ce tour dix-sept fois.'], montee: ['Allez, encore plus haut !', 'C’est le meilleur moment !'],
    sommet: ['Lâchez tout !', 'On pourrait sauter d’ici !'], chute: ['Ouiiii !', 'Encore ! Encore !', 'Les bras en l’air !'], vitesse: ['On dirait une fusée !', 'C’est tout ?'],
    calme: ['On s’endort, ici.', 'Il manque un looping.'], fin: ['On y retourne tout de suite ?', 'J’en veux dix de plus !'],
  },
  raleur: {
    name: 'le râleur', depart: ['Le siège est dur.', 'Ce n’est pas trop tôt !', 'De mon temps, on attendait moins.'], montee: ['Cela grince, tout ceci.', 'Et il y a du vent, en plus.'],
    sommet: ['La vue ? Bof.', 'On ne voit même pas la mer. Ah, si.'], chute: ['Mon chapeau !', 'Je vais écrire à la direction !'], vitesse: ['Et la limitation de vitesse ?', 'Je n’ai pas signé pour cela !'],
    calme: ['On est en panne ?', 'Je m’ennuie.'], fin: ['C’était trop court.', 'Bon. J’avoue, c’était bien.'],
  },
  blagueur: {
    name: 'le blagueur', depart: ['J’ai enlevé un boulon, c’était un de trop.', 'Vous avez vu le conducteur ? Moi non plus.', 'Si je crie, c’est pour rire.'], montee: ['C’est l’ascenseur le plus lent du monde.', 'Je monte, je monte… comme ma note de glaces.'],
    sommet: ['Je vous l’avais dit : je suis au sommet de ma forme.', 'Coucou, les fourmis !'], chute: ['J’ai perdu mon goûter !', 'Attrapez mes lunettes !'], vitesse: ['On vient de doubler un pigeon !', 'J’ai avalé une mouche. Elle allait bien.'],
    calme: ['Toc, toc ! C’est le vent.', 'Et si l’on chantait ?'], fin: ['Ma tête tourne dans l’autre sens, maintenant.', 'Je reprends mon boulon, merci.'],
  },
  savant: {
    name: 'la savante', depart: ['Savez-vous que l’on part à cause de la gravité ?', 'J’ai tout calculé. Presque tout.'], montee: ['Nous emmagasinons de l’énergie.', 'Plus l’on monte, plus l’on descendra vite.'],
    sommet: ['Énergie maximale !', 'D’ici, on voit à des kilomètres.'], chute: ['C’est l’apesanteur !', 'L’énergie se change en vitesse !'], vitesse: ['L’air nous freine, heureusement.', 'Je sens la force centrifuge !'],
    calme: ['Un instant d’équilibre.', 'Je prends des notes.'], fin: ['Expérience réussie !', 'Il faut recommencer pour vérifier.'],
  },
  reveur: {
    name: 'le rêveur', depart: ['On dirait le début d’un voyage.', 'Fermez les yeux : on s’envole.'], montee: ['Les nuages se rapprochent.', 'J’entends la musique du vent.'],
    sommet: ['Que c’est beau, d’ici…', 'Je resterais là des heures.'], chute: ['On tombe comme une étoile filante !', 'Je vole !'], vitesse: ['Le monde devient un tableau.', 'Tout devient flou, c’est joli.'],
    calme: ['Regardez les gens, tout petits.', 'Je pense à une histoire…'], fin: ['Déjà ? Je rêvais.', 'Je garderai ce moment.'],
  },
};
const CARACTERES = ['au hasard', ...Object.values(PASSAGERS).map((c) => c.name), 'silencieux'];

// ---------- 17. Les jeux de la file d'attente ----------
// Un par jour, à tour de rôle ; tous se jouent avec le seul bouton A.
export const ATTENTES = [
  { id: 'curseur', name: 'le curseur', text: 'Arrêtez le curseur dans le vert' },
  { id: 'feu', name: 'le feu vert', text: 'Appuyez dès que le feu passe au vert' },
  { id: 'chrono', name: 'le chronomètre', text: 'Arrêtez le chronomètre à 3,0 secondes' },
  { id: 'marteau', name: 'le marteau', text: 'Appuyez le plus vite possible' },
  { id: 'rouleaux', name: 'les rouleaux', text: 'Arrêtez les trois rouleaux : trois images pareilles' },
];
const IMAGES = ['★', '♥', '♣', '♪'];
const today = () => Math.floor(Date.now() / 86400000);
export const jeuDuJour = (ride) => ATTENTES[(today() + ride.id.length) % ATTENTES.length];

export function newWait(ride) {
  const chosen = ride.options?.find((o) => o.id === 'attente')?.at ?? 0;
  const kind = chosen === 6 ? null : chosen ? ATTENTES[chosen - 1] : jeuDuJour(ride);
  if (!kind) return null;
  return {
    kind: kind.id, text: kind.text, pos: 0, dir: 1, left: kind.id === 'marteau' ? 4.5 : 7, zone: 0.2 + Math.random() * 0.55, width: 0.17,
    t: 0, green: 1.4 + Math.random() * 3, hits: 0, reels: [0, 1, 2].map(() => ({ at: Math.floor(Math.random() * 4), stopped: false })),
  };
}
export function stepWait(game, dt) {
  game.t += dt;
  game.left -= dt;
  if (game.kind === 'curseur') {
    game.pos += game.dir * dt * 1.15;
    if (game.pos > 1 || game.pos < 0) (game.dir *= -1), (game.pos = THREE.MathUtils.clamp(game.pos, 0, 1));
  } else if (game.kind === 'feu') game.lit = game.t > game.green;
  else if (game.kind === 'chrono') game.pos = game.t;
  else if (game.kind === 'marteau') game.pos = Math.max(0, game.pos - dt * 0.35);
  else for (const [i, r] of game.reels.entries()) if (!r.stopped) r.at = Math.floor(game.t * (4.2 + i * 0.9) + i) % IMAGES.length;
  return game.left <= 0 ? finish(game, true) : null;
}
// Rend { points, text } quand le jeu est joué, rien s'il continue.
export function pressWait(game) {
  if (game.kind === 'marteau') {
    game.hits++;
    game.pos = Math.min(1, game.pos + 0.09);
    game.best = Math.max(game.best ?? 0, game.pos);
    sound.tone(200 + game.pos * 500, 0.06, { type: 'square', gain: 0.05 });
    return game.pos >= 1 ? finish(game) : null;
  }
  if (game.kind === 'rouleaux') {
    const r = game.reels.find((o) => !o.stopped);
    if (r) (r.stopped = true), sound.click(1);
    return game.reels.every((o) => o.stopped) ? finish(game) : null;
  }
  return finish(game);
}
function finish(game, late = false) {
  const out = (points, text) => ({ points, text });
  if (game.kind === 'curseur') {
    const off = Math.abs(game.pos - game.zone);
    if (late) return out(0, '');
    return off < game.width / 2 ? out(250, 'En plein dans le vert : 250 points !') : off < game.width ? out(100, 'Pas loin : 100 points.') : out(0, 'Raté, mais on part quand même !');
  }
  if (game.kind === 'feu') {
    if (late) return out(0, 'Le feu était vert : on y va !');
    if (!game.lit) return out(0, 'Trop tôt : le feu était encore rouge !');
    const time = game.t - game.green;
    return time < 0.4 ? out(250, 'Quel réflexe : 250 points !') : out(100, 'Bien vu : 100 points.');
  }
  if (game.kind === 'chrono') {
    const off = Math.abs(game.pos - 3);
    return late || off > 0.5 ? out(0, 'Raté, mais on part quand même !') : off < 0.16 ? out(250, 'Pile trois secondes : 250 points !') : out(100, 'Pas loin : 100 points.');
  }
  if (game.kind === 'marteau') return (game.best ?? 0) >= 1 ? out(250, 'La cloche sonne : 250 points !') : game.best > 0.5 ? out(100, 'Belle énergie : 100 points.') : out(0, 'On garde ses forces pour le tour !');
  const same = new Set(game.reels.map((r) => r.at)).size;
  return late && !game.reels.every((r) => r.stopped) ? out(0, '') : same === 1 ? out(500, 'Trois images pareilles : 500 points !') : same === 2 ? out(100, 'Deux pareilles : 100 points.') : out(0, 'Trois images différentes : on part quand même !');
}

// Le petit panneau du jeu d'attente ; le curseur garde sa barre, les autres ont leur dessin.
export function showWait(panel, game) {
  const extra = panel.querySelector('.autre') ?? panel.appendChild(box('<div class="autre" aria-hidden="true"></div>'));
  const bar = panel.querySelector('.bar'), line = panel.querySelector('p');
  if (line.dataset.kind !== game.kind) {
    line.dataset.kind = game.kind;
    line.firstChild.textContent = `${game.text} `;
  }
  const barred = game.kind === 'curseur' || game.kind === 'marteau';
  bar.hidden = !barred;
  extra.hidden = barred;
  bar.classList.toggle('force', game.kind === 'marteau');
  let html = '';
  if (game.kind === 'feu') html = `<span class="feu ${game.lit ? 'vert' : ''}"></span>`;
  if (game.kind === 'chrono') html = `<span class="chiffre">${game.t < 1.6 ? game.t.toFixed(1).replace('.', ',') : '?'}</span>`;
  if (game.kind === 'rouleaux') html = game.reels.map((r) => `<span class="rouleau ${r.stopped ? 'pose' : ''}">${IMAGES[r.at]}</span>`).join('');
  if (extra.innerHTML !== html) extra.innerHTML = html;
}

// ---------- 15. Les photos à cadrer ----------
export const PHOTOS = [['automatique', 0], ['une à cadrer', 1], ['trois à cadrer', 3], ['cinq à cadrer', 5], ['aucune', -1]];
const WAIT = 5.5; // secondes pour déclencher

export class Bord {
  constructor(ctx) {
    this.ctx = ctx;
    this.queue = null;
    this.frames = new Map();
    this.said = new Map();
  }

  options(ride) {
    const own = [];
    own.push({ id: 'photo', title: 'Photo souvenir', names: PHOTOS.map((p) => p[0]), at: 1, set() {} });
    own.push({ id: 'voisin', title: 'Passager bavard', names: CARACTERES, at: 0, set: (i, guest) => {
      this.said.delete(guest);
      const who = Object.values(PASSAGERS)[i - 1];
      if (who) this.ctx.events.say(guest.base, pick(who.depart));
    } });
    if (ride.starts) own.push({ id: 'attente', title: 'Jeu d’attente', names: ['celui du jour', ...ATTENTES.map((a) => a.name), 'aucun'], at: 0, set() {} });
    return own;
  }

  // ---------- Les passagers ----------
  talk(dt, guest, state) {
    const base = state.base, choice = base.options?.find((o) => o.id === 'voisin')?.at ?? 0;
    if (choice === CARACTERES.length - 1 || base.drives) return;
    let t = this.said.get(guest);
    if (!t || t.state !== state) {
      const kinds = Object.keys(PASSAGERS);
      t = { state, who: PASSAGERS[choice ? kinds[choice - 1] : pick(kinds)], wait: 1.5, top: 0, was: '', used: new Set() };
      this.said.set(guest, t);
    }
    if (state.game || base.waiting) return;
    if ((t.wait -= dt) > 0) return;
    const up = state.vel.y;
    t.top = Math.max(t.top, state.h);
    const moment = t.was === '' ? 'depart' : up < -6 ? 'chute' : up > 1.5 ? 'montee' : state.h > 12 && state.h > t.top * 0.9 ? 'sommet' : state.speed > 11 ? 'vitesse' : 'calme';
    if (moment === t.was && moment !== 'calme') return void (t.wait = 1);
    const line = t.who[moment].find((l) => !t.used.has(l)) ?? null;
    t.was = moment;
    t.wait = line ? 5 + Math.random() * 4 : 2;
    if (!line) return;
    t.used.add(line);
    this.ctx.events.say(base, line);
    if (moment === 'chute') sound.voice('ouh');
  }

  farewell(guest) {
    const t = this.said.get(guest);
    this.said.delete(guest);
    if (t && t.state.t > 9) this.ctx.events.say({ at: guest.walk.pos, h: 2 }, pick(t.who.fin));
  }

  // ---------- Cadrer sa photo ----------
  // Au moment fort, tout ralentit : on se voit dans le viseur, on recadre, et l'on déclenche.
  aim(dt, guest, state, strength) {
    const base = state.base;
    const wanted = PHOTOS[base.options?.find((o) => o.id === 'photo')?.at ?? 0][1];
    let f = this.frames.get(guest);
    if (wanted < 1 && !f) return wanted < 0;
    state.taken ??= 0;
    state.rest = (state.rest ?? 5) - dt;
    if (!f) {
      if (state.taken >= wanted || state.rest > 0 || state.game || base.waiting || !(strength > 1.4 || state.rest < -6)) return true;
      f = { state, left: WAIT, yaw0: guest.walk.camYaw, pitch0: guest.walk.camPitch, seed: Math.random() * 9, rate: base.rate, off: 0, ui: this.viewer(guest) };
      base.rate *= 0.4;
      guest.cut = true;
      this.frames.set(guest, f);
      sound.click(2);
    }
    f.left -= dt;
    f.ui.querySelector('em').textContent = Math.max(0, Math.ceil(f.left));
    if (f.left <= 0) this.shutter(guest, true);
    return true;
  }

  viewer(guest) {
    const ui = box('<div class="viseur" role="status"><i></i><i></i><i></i><i></i><p><span>Cadrez votre visage, puis appuyez</span> <b class="key k-a"></b> <em></em></p></div>');
    ui.querySelector('.key').textContent = document.querySelector('#ride-game .key')?.textContent || 'A';
    const r = this.ctx.events.rect?.(guest);
    if (r) Object.assign(ui.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px`, right: 'auto', bottom: 'auto' });
    document.body.append(ui);
    return ui;
  }

  // La vue du viseur : devant le siège, un peu tremblante, que l'on corrige au stick droit ou à la souris.
  pose(guest, out, time) {
    const f = this.frames.get(guest), seat = guest.riding?.seat;
    if (!f || !seat?.parent) return false;
    const s = f.seed, walk = guest.walk;
    const dx = Math.sin(time * 0.9 + s) * 0.75 + Math.sin(time * 2.1 + s * 2) * 0.16 + wrap(walk.camYaw - f.yaw0) * 1.9;
    const dy = Math.sin(time * 1.15 + s * 3) * 0.42 - (walk.camPitch - f.pitch0) * 1.7;
    f.off = Math.hypot(dx, dy * 1.2);
    seat.updateWorldMatrix(true, false);
    head.set(0, 1.1, 0).applyMatrix4(seat.matrixWorld);
    lens.fromArray(guest.base.photoFrom ?? [0.35, 1.7, 2.9]).applyMatrix4(seat.matrixWorld);
    across.subVectors(head, lens).normalize().cross(UP).normalize();
    out.pos.copy(lens);
    out.target.copy(head).addScaledVector(across, dx).addScaledVector(UP, dy);
    out.up.copy(UP);
    f.view = { pos: out.pos.clone(), target: out.target.clone() };
    out.fov = 46;
    out.stiff = 1000;
    out.climb = 0;
    out.carry = null;
    return true;
  }

  holding(guest) { return this.frames.has(guest); }

  // Le déclencheur : la note dépend du cadrage ; passé le délai, l'appareil se déclenche tout seul.
  shutter(guest, late = false) {
    const f = this.frames.get(guest);
    if (!f) return false;
    const note = Math.round(THREE.MathUtils.clamp(100 - f.off * 85, 5, 100)), state = f.state;
    const shot = this.ctx.events.photo(guest, f.view ?? null);
    state.taken++;
    state.rest = 5;
    if (shot && note >= (state.framed ?? -1)) (state.framed = note), (state.photo = shot);
    if (shot) (state.shots ??= []).push(shot);
    guest.walk.score += note * 3;
    sound.click(3);
    sound.note(note > 70 ? 16 : 8, 0.16);
    this.ctx.events.say(state.base, late ? `Déclenché tout seul ! Cadrage : ${note} sur 100.` : note > 85 ? `Photo parfaite ! Cadrage : ${note} sur 100.` : note > 55 ? `Belle photo ! Cadrage : ${note} sur 100.` : `Un peu de travers… Cadrage : ${note} sur 100.`);
    if (note > 70) guest.rider.cheer?.();
    this.close(guest);
    return true;
  }

  close(guest) {
    const f = this.frames.get(guest);
    if (!f) return;
    f.state.base.rate = f.rate;
    f.ui.remove();
    guest.walk.camYaw = f.yaw0;
    guest.walk.camPitch = f.pitch0;
    guest.cut = true;
    this.frames.delete(guest);
  }

  // ---------- La file d'attente ----------
  // Une file se forme devant le manège dont on approche : elle avance, bavarde, et danse un peu.
  line(dt, time, guests, rides) {
    const walker = guests.find((g) => !g.riding);
    let ride = null, near = 30;
    if (walker && walker.walk.pos.z < 400) for (const r of rides) {
      if (!r.spot || r.rest) continue;
      const d = Math.hypot(r.spot.x - walker.walk.pos.x, r.spot.z - walker.walk.pos.z);
      if (d < near) (near = d), (ride = r);
    }
    const q = this.queue;
    if (ride && (!q || q.ride !== ride) && (!q || near < 14)) this.form(ride);
    else if (!ride && q && !guests.some((g) => g.base === q.ride)) this.disperse();
    if (!this.queue) return;
    const { folk, way, from } = this.queue;
    this.queue.clock -= dt;
    if (this.queue.clock < 0) {
      // Le premier est monté : il repart au bout de la file, et tout le monde avance d'un pas.
      this.queue.clock = 7 + Math.random() * 5;
      const first = folk.shift();
      folk.push(first);
      first.far = true;
      if (walker && near < 12 && Math.random() < 0.6) this.ctx.events.say({ at: folk[0].v.group.position, h: 2.1 }, pick(FILE));
    }
    folk.forEach((p, i) => {
      const x = from.x + way.x * i * 0.95, z = from.z + way.z * i * 0.95, g = p.v.group.position;
      if (p.far) (p.far = false), g.set(x + way.x * 2, 0, z + way.z * 2);
      const d = Math.hypot(x - g.x, z - g.z), step = Math.min(1, dt * 2.2);
      g.x += (x - g.x) * step;
      g.z += (z - g.z) * step;
      const moving = d > 0.12;
      p.v.group.rotation.y = Math.atan2(-way.x, -way.z) + Math.sin(time * 0.5 + i * 2) * 0.35;
      const swing = moving ? Math.sin(time * 9 + i) * 0.5 : 0;
      p.v.legs.forEach((l, k) => (l.rotation.x = k ? swing : -swing));
      // Chacun s'occupe à sa façon : il regarde l'heure, danse, salue, sautille ou bâille.
      const act = (p.act + Math.floor(time / 6)) % 5, [a, b] = p.v.arms;
      b.rotation.x = ease(b.rotation.x, act === 0 ? -1.5 : act === 1 ? -2 + Math.sin(time * 7) * 0.5 : act === 2 ? -2.8 : -0.1, dt, 5);
      b.rotation.z = ease(b.rotation.z, act === 2 ? 0.3 + Math.sin(time * 8) * 0.3 : act === 0 ? -0.5 : 0.1, dt, 5);
      a.rotation.x = ease(a.rotation.x, act === 1 ? -2 - Math.sin(time * 7) * 0.5 : act === 4 ? -2.4 : swing, dt, 5);
      a.rotation.z = -0.1;
      p.v.body.position.y = act === 3 ? Math.abs(Math.sin(time * 6 + i)) * 0.12 : 0;
    });
  }

  form(ride) {
    const spot = ride.spot, solids = this.solids();
    const rails = ride.track?.P?.filter((p) => p.y < 4 && Math.hypot(p.x - spot.x, p.z - spot.z) < 12) ?? [];
    const c = ride.centre ?? at.set(0, 0, 0);
    const out = Math.atan2(spot.x - c.x, spot.z - c.z);
    let found = null;
    for (const gap of [2.3, 3.4, 5]) for (const turn of found ? [] : [0.5, -0.5, 0.9, -0.9, 0.2, -0.2, 1.3, -1.3, 1.7, -1.7, 2.3, -2.3, 2.9, -2.9]) {
      const way = { x: Math.sin(out + turn), z: Math.cos(out + turn) };
      const from = { x: spot.x + way.x * gap, z: spot.z + way.z * gap };
      const clear = [0, 1, 2, 3, 4, 5].every((i) => {
        const x = from.x + way.x * i * 0.95, z = from.z + way.z * i * 0.95;
        return this.open(solids, x, z) && !rails.some((p) => Math.hypot(p.x - x, p.z - z) < 1.8) && !this.ctx.spots.some((s) => s.r && Math.hypot(s.x - x, s.z - z) < 1.3);
      });
      if (clear) { found = { way, from }; break; }
    }
    if (!found) return this.disperse();
    const folk = this.queue?.folk ?? this.spare ?? Array.from({ length: 6 }, (_, i) => ({ v: new Visitor(this.ctx.moving, {}), act: i }));
    folk.forEach((p, i) => {
      p.v.group.visible = true;
      p.v.group.position.set(found.from.x + found.way.x * i * 0.95, 0, found.from.z + found.way.z * i * 0.95);
    });
    this.queue = { ride, folk, clock: 4, ...found };
  }

  // Ni obstacle, ni voie : la file tient debout sur du sol libre.
  open(solids, x, z) {
    return !solids.some((s) => !s.ghost && (s.hw ? Math.abs(x - s.x) < s.hw + 0.5 && Math.abs(z - s.z) < s.hd + 0.5 : Math.hypot(x - s.x, z - s.z) < s.r + 0.5));
  }

  disperse() {
    for (const p of this.queue?.folk ?? []) p.v.group.visible = false;
    if (this.queue) (this.spare = this.queue.folk), (this.queue = null);
  }
}
const FILE = [
  'Encore trois personnes et c’est à moi !', 'On m’a dit que c’était le meilleur manège.', 'Vous avez joué au jeu du jour ?', 'Je garde votre place, si vous voulez.', 'J’ai mangé trop de barbe à papa…',
  'C’est mon cinquième tour !', 'Vous croyez que j’ai la bonne taille ?', 'Plus que cinq minutes !', 'Oh, regardez là-haut !', 'Après, on fait la grande roue.',
];
