// Les gens que l'on rencontre, surtout à la plage : on les éclabousse, on danse près d'eux, on leur
// parle, on les prend dans les bras, et chacun répond selon son caractère. Ils se souviennent : on ne
// réagit pas au troisième seau d'eau comme au premier, et un grognon finit par se laisser attendrir.
import { everyone } from '../park/crowd.js';
import { DANCES } from '../moves.js';
import { DUOS } from '../duo-gestes.js';
import { pick, wrap } from './outils.js';
import { sound } from '../audio.js';

const { sin, abs, max, min } = Math;
const lerp = (a, b, k) => a + (b - a) * k;

export const MOODS = ['Chacun la sienne', 'Joyeuse', 'Farceuse', 'Timide', 'Grognonne', 'Paisible', 'Imprévisible'];
const TEMPERS = ['joyeux', 'farceur', 'timide', 'grognon', 'calme'];

// ---------- Les attitudes ----------
// « L » et « R » : chaque bras [vers l'avant (négatif), vers l'extérieur, coude]. « turn » : se détourne.
// « near » : s'approche de vous. « legs » : les jambes, pour ceux qui sont debout.
const both = (x, out, e = -0.3) => ({ L: [x, out, e], R: [x, out, e] });
const ACTS = {
  salut: (t) => ({ L: [0, 0.1, -0.1], R: [-0.2, 2.5 + sin(t * 9) * 0.3, -0.3] }),
  sursaut: (t) => ({ ...both(-1.2, 0.75, -0.8), lean: -0.22, y: max(0, sin(min(1, t * 2.4) * Math.PI)) * 0.14 }),
  abri: (t) => ({ ...both(-2.15, -0.15, -1.1), lean: 0.18, turn: 0.5, twist: sin(t * 14) * 0.05 }),
  rire: (t) => ({ ...both(-0.45, -0.1, -1.6), lean: -0.12 + sin(t * 13) * 0.06, y: abs(sin(t * 6.5)) * 0.03 }),
  arrose: (t) => ({ L: [-0.85 + sin(t * 10) * 0.65, 0.2, -0.2], R: [-0.85 - sin(t * 10) * 0.65, 0.2, -0.2], lean: 0.2 }),
  fache: (t) => ({ ...both(-0.95, -0.62, -1.5), lean: -0.06, twist: sin(t * 7) * 0.12 * (t < 1.4 ? 1 : 0) }),
  boude: () => ({ ...both(-0.95, -0.62, -1.5), turn: 2.5 }),
  poing: (t) => ({ L: [0, 0.5, -1.5], R: [-0.9, 1.7 + sin(t * 15) * 0.25, -1.4], lean: 0.1 }),
  danse: (t) => {
    const s = sin(t * 5.6);
    return { L: [-0.5 - s * 0.5, 0.95 + s * 0.5, -1.1], R: [-0.5 + s * 0.5, 0.95 - s * 0.5, -1.1], twist: sin(t * 2.8) * 0.35, y: abs(s) * 0.08, legs: [max(0, s) * -0.35, max(0, -s) * -0.35] };
  },
  tape: (t) => ({ ...both(-0.95, -0.62, -1.5), legs: [0, max(0, sin(t * 9)) * -0.28], twist: sin(t * 4.5) * 0.06 }),
  clap: (t) => ({ ...both(-1.1, -0.15 + abs(sin(t * 8)) * 0.3, -0.85) }),
  parle: (t) => ({ L: [-0.1, 0.1, -0.2], R: [-0.75 + sin(t * 4.6) * 0.3, 0.28, -1.2], twist: sin(t * 1.7) * 0.1 }),
  ecoute: (t) => ({ ...both(-0.1, 0.06, -0.2), lean: max(0, sin(t * 2.6)) * 0.07 }),
  gene: (t) => ({ ...both(-0.75, -0.42, -1.3), lean: 0.12, twist: sin(t * 2.2) * 0.22, turn: 0.35 }),
  recule: () => ({ ...both(-1.25, 0.3, -1), lean: -0.2, near: -0.35 }),
  bras: (t) => ({ ...both(-1.1, 0.85 + sin(t * 5) * 0.06, -0.2), near: 0.35 }),
  serre: (t) => ({ ...both(-1.3, -0.2, -0.9), lean: 0.06, twist: sin(t * 3) * 0.05, near: 1 }),
  secoue: (t) => ({ ...both(-0.5, 0.45 + sin(t * 24) * 0.12, -0.5), twist: sin(t * 20) * 0.22 }),
};

// ---------- Ce que chacun répond ----------
// Une réponse : une suite de [attitude, durée, paroles]. « n » : combien de fois vous l'avez déjà fait.
const SEC = { allonge: ['Ma serviette !', 'J’étais presque sec !', 'Mon livre !'], assis: ['Mon château !', 'Attention au château !'], debout: ['Mes chaussures !', 'Hé, j’étais au sec !'], folk: ['Je suis tout habillé !', 'Oh là là !'] };
const SPLASH = {
  joyeux: (n, dry) => [
    [['sursaut', 0.9, dry ?? 'Ouh, elle est fraîche !'], ['rire', 1.2, 'Ha ha !'], ['arrose', 1.7, 'À mon tour !']],
    [['abri', 0.7, 'Encore ?'], ['arrose', 2.2, 'Vous allez voir !'], ['rire', 1]],
    [['abri', 1, 'Pouce, pouce !'], ['rire', 1.6, 'J’abandonne, vous avez gagné !']],
  ][n % 3],
  farceur: (n, dry) => [
    [['abri', 0.5, dry ?? 'Oh ! La guerre est déclarée !'], ['arrose', 2.4, 'Prenez ça !']],
    [['rire', 0.9, 'Raté !'], ['arrose', 2.6, 'Moi, je vise mieux !']],
    [['abri', 0.5], ['arrose', 1.4, 'Et de un…'], ['arrose', 1.8, '… et de deux !'], ['rire', 1, 'Revanche quand vous voulez !']],
  ][n % 3],
  timide: (n, dry) => [
    [['abri', 1, dry ?? 'Oh !'], ['gene', 1.8, 'Euh… ce n’est rien.']],
    [['abri', 1.2, 'S’il vous plaît…'], ['gene', 1.6]],
    [['gene', 0.8, 'Bon… tant pis pour vous !'], ['arrose', 1.5], ['rire', 1.4, 'Oh, que c’est amusant !']],
  ][min(n, 2)],
  grognon: (n, dry) => [
    [['sursaut', 0.8, dry ?? 'Mes lunettes !'], ['fache', 2.2, 'Vous trouvez cela drôle ?']],
    [['sursaut', 0.5], ['poing', 2.2, 'J’appelle le maître-nageur !']],
    [['boude', 2.8, 'Je ne vous parle plus.']],
    [['fache', 0.9, 'Vous l’aurez voulu…'], ['arrose', 2.2, 'Tenez !'], ['rire', 1.6, 'Ha ! Cela fait du bien.']],
  ][n < 3 ? n : 3],
  calme: (n, dry) => [
    [['secoue', 1, dry ?? 'Elle est bonne, n’est-ce pas ?'], ['salut', 1.4]],
    [['secoue', 1], ['parle', 1.8, 'Cela rafraîchit, merci.']],
  ][n % 2],
};
const DANCE = {
  joyeux: (n) => [[['clap', 0.8], ['danse', 5, 'note']], [['danse', 6, 'J’adore cette danse !']]][n % 2],
  farceur: (n) => [[['rire', 0.8], ['danse', 5, 'Regardez celui-ci !']], [['danse', 3.5, 'Plus vite !'], ['salut', 1.2]]][n % 2],
  timide: (n) => [[['ecoute', 0.8], ['clap', 3, 'Vous dansez bien.']], [['gene', 1, 'Bon… une seule.'], ['danse', 4.5, 'note'], ['gene', 1]]][min(n, 1)],
  grognon: (n) => [[['fache', 2.6, 'Pff…']], [['tape', 3.4, 'Ce rythme n’est pas mauvais.']], [['tape', 1], ['danse', 4.5, 'N’en parlez à personne !']]][min(n, 2)],
  calme: () => [['clap', 3, 'Bravo !'], ['danse', 2.4]],
};
const HELLO = {
  eau: ['Bonjour ! L’eau est délicieuse.', 'Salut ! Vous venez nager ?', 'Bonjour ! Attention aux vagues.'],
  nage: ['Une seconde… je compte mes longueurs !', 'Bonjour ! Plus que dix longueurs.'],
  flotte: ['Chut… je dérive.', 'Bonjour ! On est bien, là-dessus.'],
  allonge: ['Hm ? Ah, bonjour !', 'Bonjour ! Je ne dormais pas, je réfléchissais.'],
  assis: ['Bonjour ! Regardez notre château !', 'Salut ! Il manque une tour, non ?'],
  debout: ['Bonjour ! Belle journée.', 'Salut ! Le sable brûle les pieds.', 'Bonjour ! Vous visitez le parc ?'],
  folk: ['Bonjour !', 'Salut ! Belle journée.', 'Oh, bonjour !'],
};
const ADVICE = [
  'Allez voir l’observatoire : on y marche dans les étoiles.', 'Au nord de la plage, la marée attaque les châteaux !', 'La Glisse change de plan quand on le demande.',
  'Le concours de châteaux ? Un juré adore le sable noir…', 'Les grosses vagues arrivent par trois. Plongez dessous !', 'Le téléphérique mène aux neiges. Prenez un bonnet !',
  'À la forêt des cimes, ne regardez pas en bas.', 'La galerie des stands a de nouveaux jeux.', 'Le soir, le lagon s’illumine. C’est superbe.', 'La mer de balles a des toboggans cachés.',
];
const OWN = {
  joyeux: ['Je ris depuis ce matin !', 'Vous êtes sympathique, vous !', 'On danse ?'],
  farceur: ['Attention derrière vous ! … Non, rien.', 'J’ai caché un crabe. Je ne dis pas où.', 'Le dernier à l’eau a perdu !'],
  timide: ['Je… j’aime bien votre tenue.', 'D’habitude, on ne me parle pas.', 'Merci d’être venu.'],
  grognon: ['Il y a du sable. Partout.', 'De mon temps, les vagues étaient plus grosses.', 'Bon… vous n’êtes pas si mal.'],
  calme: ['J’écoute les vagues.', 'Rien ne presse, n’est-ce pas ?', 'Quelle belle lumière.'],
};
const ASK = ['Bonjour !', 'Que me conseillez-vous ?', 'Et vous, comment allez-vous ?', 'Au revoir !'];
const BYE = ['À bientôt !', 'Bonne fête !', 'Revenez me voir !'];
const HUG = {
  joyeux: (n) => [[['bras', 0.8, n ? 'Encore un ? Avec joie !' : 'Oh, un câlin !'], ['serre', 2.8, 'coeur'], ['rire', 1.2, 'Cela fait du bien !']]],
  farceur: () => [[['bras', 0.7, 'Venez par là !'], ['serre', 2.4, 'coeur'], ['rire', 1.4, 'Guili guili !']]],
  timide: (n) => [[['gene', 1.1, n ? 'Oh… d’accord.' : 'Moi ?'], ['serre', 2.8, 'coeur'], ['gene', 1.4, 'Merci…']]],
  calme: () => [[['bras', 0.7], ['serre', 3, 'coeur'], ['salut', 1.2, 'Prenez soin de vous.']]],
  grognon: (n, liked) => (liked || n >= 2
    ? [[['fache', 1, 'Bon… un petit, alors.'], ['serre', 2.6, 'coeur'], ['gene', 1.5, 'Ne le répétez pas.']]]
    : [[['recule', 1.8, n ? 'Non, c’est non !' : 'On se connaît ?'], ['fache', 1.2]]]),
};
const NO_HUG = {
  nage: [['salut', 1.6, 'Pas maintenant, je nage !']],
  flotte: [['sursaut', 1, 'Doucement, je vais couler !'], ['rire', 1]],
  assis: [['salut', 1.8, 'Je suis plein de sable !'], ['rire', 1]],
  allonge: [['salut', 1.8, 'J’ai de la crème partout !'], ['rire', 1]],
};

// ---------- Jouer une réponse ----------
// « sort » : debout, eau, assis, allonge, flotte, nage ou folk. « folk » : la troupe dessinée en série.
class Scene {
  constructor(ctx, who, steps, p) {
    Object.assign(this, { ctx, who, steps, p, i: -1, t: 0, all: 0, k: 0 });
    this.next();
  }
  next() {
    this.i++;
    this.t = 0;
    const step = this.steps[this.i];
    if (!step) return;
    const { who, ctx, p } = this, [id, time, text] = step;
    if (text) ctx.park.folk.shout({ at: who.at, h: who.h }, text, min(time + 0.6, 3.6));
    if (id === 'arrose') {
      const w = p.walk;
      ctx.effects.water.splash(w.pos.x, w.pos.y + 0.5, w.pos.z, 0.9);
      sound.splash();
      w.reactTo('froid', 1.3);
    } else if (id === 'rire') p.walk.hero.say?.('rire');
    else if (id === 'serre') this.ctx.rencontres.embrace(p, who, time);
  }
  tick(dt) {
    const step = this.steps[this.i];
    if (!step) return false;
    this.t += dt;
    this.all += dt;
    const last = this.i === this.steps.length - 1;
    this.k = last && step[1] - this.t < 0.3 ? max(0, (step[1] - this.t) / 0.3) : min(1, this.k + dt * 5);
    if (this.t >= step[1]) this.next();
    return this.i < this.steps.length;
  }
  target(at) {
    const step = this.steps[min(this.i, this.steps.length - 1)], a = ACTS[step[0]](this.t), to = this.p.walk.pos;
    const dx = to.x - at.x, dz = to.z - at.z, d = Math.hypot(dx, dz) || 1;
    // S'approcher jusqu'à pouvoir se toucher, ou reculer d'un pas.
    const go = (a.near ?? 0) > 0 ? max(0, d - 0.52) * a.near : (a.near ?? 0);
    this.go = lerp(this.go ?? 0, go, 0.2);
    return { ...a, ry: Math.atan2(dx, dz) + (a.turn ?? 0), ox: (dx / d) * this.go, oz: (dz / d) * this.go };
  }
  // Un visiteur ou un baigneur (js/park/crowd.js) : sa pose du moment glisse vers l'attitude.
  pose(v) {
    const g = v.group, k = this.k, sort = this.who.sort;
    // Sa place et sa direction d'avant, qu'il retrouvera en finissant.
    const home = (this.home ??= { x: g.position.x, z: g.position.z, ry: g.rotation.y });
    const a = this.target(home), low = sort === 'flotte' || sort === 'nage';
    if (low) {
      if (sort === 'nage') g.rotation.x = lerp(g.rotation.x, 0.15, k), g.position.y = lerp(g.position.y, -0.86, k);
    } else if (sort === 'allonge') {
      // Il se redresse et s'assied sur sa serviette.
      g.rotation.x = lerp(-Math.PI / 2, 0, k);
      g.position.y = lerp(0.2, -0.64 * v.group.scale.x, k);
      v.legs.forEach((leg) => (leg.rotation.x = lerp(leg.rotation.x, -1.5, k)));
      v.body.rotation.y = max(-1, min(1, wrap(a.ry - g.rotation.y))) * k;
    } else if (sort === 'assis') v.body.rotation.y = max(-1.1, min(1.1, wrap(a.ry - g.rotation.y))) * k;
    else {
      g.rotation.y = home.ry + wrap(a.ry - home.ry) * k;
      g.position.x = home.x + a.ox * k;
      g.position.z = home.z + a.oz * k;
      g.position.y += (a.y ?? 0) * k;
      v.body.rotation.y = lerp(v.body.rotation.y, a.twist ?? 0, k);
      if (sort !== 'eau') v.legs.forEach((leg, i) => (leg.rotation.x = lerp(leg.rotation.x, a.legs?.[i] ?? 0, k)));
    }
    if (sort !== 'assis') v.body.rotation.x = lerp(v.body.rotation.x, a.lean ?? 0, k);
    v.arms.forEach((arm, i) => {
      const [x, out] = i ? a.R : a.L, side = i ? 1 : -1;
      arm.rotation.set(lerp(arm.rotation.x, x, k), 0, lerp(arm.rotation.z, side * out, k));
    });
  }
  // Quelqu'un de la troupe (js/park/folk.js).
  fold(p, seated) {
    const k = this.k, a = this.target(p.at);
    if (seated) p.turn = max(-1.2, min(1.2, wrap(a.ry - p.ry))) * k;
    else {
      p.ry += wrap(a.ry - p.ry) * k;
      p.at.x += a.ox * k;
      p.at.z += a.oz * k;
      p.at.y = lerp(p.y, a.y ?? 0, k);
      p.twist = lerp(p.twist, a.twist ?? 0, k);
      p.lean = lerp(p.lean, a.lean ?? 0, k);
      p.tilt *= 1 - k;
      p.legs.forEach((leg, i) => (leg.x = lerp(leg.x, a.legs?.[i] ?? 0, k), leg.k = lerp(leg.k, abs(a.legs?.[i] ?? 0) * 1.6, k)));
    }
    p.arms.forEach((arm, i) => {
      const [x, out, e] = i ? a.R : a.L;
      arm.x = lerp(arm.x, x, k);
      arm.out = lerp(arm.out, out, k);
      arm.e = lerp(arm.e, e, k);
    });
  }
}

// Chacun reprend sa place exacte.
const settle = (scene) => {
  const v = scene.who.key;
  scene.k = 0;
  if (v.group && scene.home) scene.pose(v);
  if (v.acting === scene) v.acting = null;
};

export function meetings(ctx) {
  const souls = new WeakMap(); // ce que chacun retient de vous
  const scenes = new Set();
  let mood = 0;
  const soul = (key) => {
    let s = souls.get(key);
    if (!s) souls.set(key, (s = { own: pick(TEMPERS), n: {}, like: 0, friend: false }));
    return s;
  };
  const temper = (s) => (mood === 0 ? s.own : mood === 6 ? pick(TEMPERS) : TEMPERS[mood - 1]);

  // ---------- Qui est là ? ----------
  const around = (at, reach) => {
    const out = [];
    const add = (key, pos, h, sort, beach = false) => {
      const d = Math.hypot(pos.x - at.x, pos.z - at.z);
      if (d < reach) out.push({ key, at: pos, h, sort, d, beach });
    };
    for (const { v, sort } of ctx.bathers ?? []) if (v?.group.visible && v.group.parent.visible) add(v, v.group.position, v.group.scale.x, sort, true);
    for (const v of everyone) if (v.at && !v.taken && !v.staff && v.group.visible && v.mood !== 'vendor' && v.mood !== 'sweep') add(v, v.group.position, v.group.scale.x, v.mood === 'sit' ? 'assis' : 'debout');
    for (const s of ctx.park.folk?.scenes ?? []) {
      if (!s.visible || s.type === 'epaules' || Math.hypot(s.x - at.x, s.z - at.z) > reach + 4) continue;
      for (const person of s.people) if (!person.taken) add(person, person.at, person.h, s.def.seated ? 'assis' : 'folk');
    }
    return out.sort((a, b) => a.d - b.d);
  };
  const close = new Map(); // la personne à portée de chaque joueur, cherchée une fois par image

  const start = (p, who, steps) => {
    const before = who.key.acting;
    if (before) settle(before), scenes.delete(before);
    const scene = new Scene(ctx, who, steps, p);
    who.key.acting = scene;
    scenes.add(scene);
    return scene;
  };
  const befriend = (p, s) => {
    if (s.friend || s.like < 3) return;
    s.friend = true;
    p.walk.reward('Un nouvel ami', 60);
    ctx.open('toast', p.guest, 'Cette personne se souviendra de vous !');
  };
  const count = (s, kind) => (s.n[kind] = (s.n[kind] ?? 0) + 1) - 1;
  const face = (p, who) => {
    const w = p.walk;
    w.facing = Math.atan2(who.at.x - w.pos.x, who.at.z - w.pos.z);
    w.vel.set(0, 0, 0);
  };

  const splash = (p) => {
    const w = p.walk, fx = Math.sin(w.facing), fz = Math.cos(w.facing);
    for (const who of around(w.pos, 3.2).filter((o) => o.d < 1.3 || ((o.at.x - w.pos.x) * fx + (o.at.z - w.pos.z) * fz) / o.d > 0.45).slice(0, 4)) {
      const s = soul(who.key), t = temper(s), n = count(s, 'eau');
      s.like += t === 'grognon' ? (n >= 3 ? 1 : -1) : t === 'timide' ? 0 : 1;
      ctx.effects.water.splash(who.at.x, max(0.1, who.at.y + 1), who.at.z, 0.7);
      start(p, who, SPLASH[t](n, who.sort === 'eau' || who.sort === 'nage' || who.sort === 'flotte' ? undefined : n ? undefined : pick(SEC[who.sort])));
      befriend(p, s);
    }
  };
  const dance = (p) => {
    for (const who of around(p.walk.pos, 7).slice(0, 12)) {
      // La troupe du parc danse déjà avec vous : on ne reprend que ceux de la plage et les promeneurs.
      if (who.key.b && who.key.hands) continue;
      if (who.key.acting || who.sort === 'nage') continue;
      const s = soul(who.key), t = temper(s), n = count(s, 'danse');
      s.like += t === 'grognon' && n < 2 ? 0 : 1;
      start(p, who, [['ecoute', 0.3 + Math.random() * 1.2], ...DANCE[t](n)]);
      befriend(p, s);
    }
  };
  const talk = (p, who) => {
    const s = soul(who.key), t = temper(s), n = count(s, 'mots') % 4;
    face(p, who);
    p.guest.tell(ASK[n]);
    p.walk.hero.say?.('salut');
    const angry = t === 'grognon' && s.like < -1;
    const line = angry ? 'Je ne vous parle plus.' : n === 0 ? pick(HELLO[who.sort]) : n === 1 ? pick(ADVICE) : n === 2 ? pick(OWN[t]) : pick(BYE);
    s.like++;
    const body = angry ? 'boude' : n === 0 || n === 3 ? 'salut' : t === 'timide' ? 'gene' : 'parle';
    start(p, who, [['ecoute', 0.9], [body, 2.6 + line.length * 0.02, line], ...(angry ? [['fache', 1.2, 'Bon… qu’y a-t-il ?']] : [])]);
    befriend(p, s);
  };
  const hug = (p, who) => {
    const s = soul(who.key), t = temper(s), n = count(s, 'bras');
    face(p, who);
    if (NO_HUG[who.sort]) return void start(p, who, NO_HUG[who.sort]);
    let steps = HUG[t](n, s.like >= 1)[0];
    const yes = steps.some(([id]) => id === 'serre');
    // Trempé, on n'est pas reçu de la même façon par qui est au sec.
    if (yes && who.sort !== 'eau' && p.walk.wetFor > 0) steps = [['sursaut', 0.9, 'Mais vous êtes trempé !'], ['rire', 0.9], ...steps.slice(1)];
    if (yes) s.like++;
    start(p, who, steps);
    if (!yes) ctx.open('toast', p.guest, 'Parlez-lui d’abord, ou faites-lui voir une danse.');
    befriend(p, s);
  };

  ctx.rencontres = {
    around, soul, scenes,
    setting: () => ({ id: 'humeur', title: 'Humeur des passants', names: MOODS, at: mood, set: (i, p) => { mood = i; ctx.open('toast', p.guest, `Humeur des passants : ${MOODS[i].toLowerCase()}.`); } }),
    // Vous ouvrez les bras en même temps que l'autre se blottit.
    embrace(p, who, time) {
      const h = p.walk.hero;
      if (h.id !== 'walk' || p.walk.stance) return;
      face(p, who);
      h.act = null;
      const session = { beat: 0 };
      h.emote({ id: 'calin', name: 'Un câlin', time, points: 40, duo: { session, pose: (r, s, a) => DUOS.calin.pose(r, s, a) } });
    },
  };

  // ---------- Les gestes proposés ----------
  // Sur le sable et dans l'eau, les réglages et les défis du lieu restent à gauche et à droite.
  let asking = false;
  const zone = (p) => {
    const w = p.walk, who = close.get(w);
    if (asking || !who || p.guest.riding || w.mate || w.hero.id !== 'walk' || (w.stance && w.stance.kind !== 'swim')) return null;
    asking = true;
    const rest = ctx.zones.reduce((found, other) => found ?? (other === zone ? null : other(p)), null);
    asking = false;
    if (rest?.place && rest.place.id !== 'sable' && rest.place.id !== 'baignade') return rest;
    const down = { label: 'Prendre dans les bras', run: () => hug(p, who) };
    const up = { label: 'Parler', run: () => talk(p, who) };
    if (rest?.place) return { ...rest, place: { ...rest.place, gestes: { up, down } } };
    // Ailleurs dans le parc, la flèche du haut garde son rôle : on discute par la roue des gestes.
    return who.beach ? { up, down, ...rest } : { down, ...rest };
  };
  ctx.zones.unshift(zone);

  const last = new WeakMap();
  ctx.updaters.push((dt) => {
    // Les gens passent avant les lieux, même ceux bâtis après eux.
    if (ctx.zones[0] !== zone) ctx.zones.splice(ctx.zones.indexOf(zone), 1), ctx.zones.unshift(zone);
    for (const { walk: w, guest } of ctx.walkers()) {
      const p = { walk: w, guest };
      const here = !guest.riding && w.hero.id === 'walk' && w.pos.y < 1.4;
      close.set(w, here ? around(w.pos, 2)[0] ?? null : null);
      const seen = last.get(w) ?? {};
      const wet = ['eclabousse', 'asperge'].includes(w.react?.id) ? w.react : null, stroke = w.stance?.splashing > 0.9;
      if (here && ((wet && wet !== seen.wet && wet.id === 'eclabousse') || (stroke && !seen.stroke))) splash(p);
      const act = w.hero.act && DANCES.has(w.hero.act.id) ? w.hero.act : null;
      if (here && act && act !== seen.act) dance(p);
      last.set(w, { wet, stroke, act });
    }
    for (const scene of scenes) {
      if (scene.tick(dt)) continue;
      scenes.delete(scene);
      settle(scene);
    }
  });
}
