// Ce que chaque manège propose de propre : ses trois défis et ses deux gestes (flèches haut et bas).
// Les manèges dont le geste agit sur la mécanique elle-même (tasses, chaises, karts, carrousel)
// le définissent à l'endroit où ils sont construits.
import { sound } from '../audio.js';

// ---------- Les défis ----------
const d = (id, name, kind, rule, more = {}) => ({ id, name, kind, rule, ...more });
const sides = ['left', 'right'];

const coaster = (ride) => [
  d('anneaux', 'Les anneaux', 'saisir', `Saisissez les anneaux que ${ride} traverse. Les dorés valent triple.`, { prop: 'anneau', colors: ['#3ee8ff', '#ff6ad5', '#5aff9a'] }),
  d('bras', 'Les bras en l’air', 'eclair', 'Au signal, levez les bras : le dernier à réagir est éliminé.', { signal: 'Les bras !', verb: 'Lever les bras', move: 'bras', cue: 'Le dernier est éliminé' }),
  d('photo', 'La photo parfaite', 'jauge', 'Souriez au bon moment : déclenchez quand le curseur est dans le vert.', { unit: 'Photos réussies', goal: 6, verb: 'Sourire', move: 'bras' }),
];

const wheel = [
  d('ballons', 'Les ballons du ciel', 'viser', 'Visez les ballons qui montent autour de la nacelle.', { prop: 'balle', colors: ['#ff4f6a', '#3ee8ff', '#5aff9a', '#b07cff', '#ff8a3c'], shot: 'etoile' }),
  d('photo', 'La vue parfaite', 'jauge', 'Photographiez le parc quand le curseur est dans le vert.', { unit: 'Belles vues', goal: 6, verb: 'Photographier', move: 'jumelles' }),
  d('fleurs', 'La pluie d’étoiles', 'saisir', 'Attrapez les étoiles qui passent devant la cabine.', { prop: 'etoile' }),
];

const water = [
  d('canards', 'La pêche aux canards', 'saisir', 'Repêchez les canards au passage. Les dorés valent triple.', { prop: 'canard' }),
  d('rochers', 'Gare aux rochers', 'esquiver', 'Penchez la bouée pour éviter les rochers. Trois chocs et c’est fini.', { prop: 'roche', dirs: sides }),
  d('course', 'La course des bouées', 'course', 'Pagayez en rythme pour passer devant les trois autres bouées.', { verb: 'Pagayer' }),
];

export const DEFIS = {
  carrousel: [
    d('anneau', 'L’anneau d’or', 'saisir', 'Saisissez les anneaux au passage. Les dorés valent triple.', { prop: 'anneau', colors: ['#d5dae4'] }),
    d('course', 'La course des chevaux', 'course', 'Appuyez au rythme du cercle pour distancer trois chevaux.', { verb: 'Au galop !' }),
    d('rodeo', 'Le rodéo', 'esquiver', 'Votre cheval rue : penchez-vous du bon côté. Trois chutes et c’est fini.', { prop: 'fer', dirs: ['left', 'right', 'up'] }),
  ],
  chaises: [
    d('pompon', 'Le pompon', 'jauge', 'Lancez votre chaise : attrapez le pompon quand le curseur est dans le vert.', { unit: 'Pompons', goal: 7, verb: 'Attraper' }),
    d('peluches', 'La pluie de peluches', 'saisir', 'Attrapez les peluches en plein vol.', { prop: 'peluche', colors: ['#c98a50', '#9b7ab8', '#e2a0b8', '#7ab0d8'] }),
    d('anneaux', 'Les anneaux du ciel', 'viser', 'Visez les anneaux qui flottent autour du mât.', { prop: 'anneau', colors: ['#3ee8ff', '#ff6ad5'], shot: 'balle' }),
  ],
  tasses: [
    d('toupie', 'La toupie', 'course', 'Tournez le volant en rythme pour être la tasse la plus rapide.', { verb: 'Tournez !' }),
    d('the', 'Le thé sans une goutte', 'jauge', 'Buvez quand la tasse est droite, c’est-à-dire dans le vert.', { unit: 'Gorgées', goal: 8, verb: 'Boire' }),
    d('volantes', 'Les tasses volantes', 'esquiver', 'La vaisselle vole : penchez-vous. Trois chocs et c’est fini.', { prop: 'tasse', dirs: ['left', 'right', 'down'] }),
  ],
  toboggan: [
    d('chrono', 'La grande glissade', 'course', 'Prenez de l’élan en rythme et arrivez avant les autres.', { verb: 'Élan !' }),
    d('anneaux', 'Les anneaux de la pente', 'saisir', 'Saisissez les anneaux pendant la descente.', { prop: 'anneau', colors: ['#5aff9a', '#3ee8ff'] }),
    d('sol', 'L’atterrissage', 'jauge', 'Posez-vous en douceur : appuyez quand le curseur est dans le vert.', { unit: 'Réceptions', goal: 6, verb: 'Atterrir' }),
  ],
  mine: [
    d('pepites', 'La ruée vers l’or', 'saisir', 'Ramassez les pépites au passage du wagonnet.', { prop: 'pepite' }),
    d('poutres', 'Les poutres de la mine', 'esquiver', 'Baissez-vous sous les poutres, penchez-vous pour les rochers. Trois chocs et c’est fini.', { prop: 'poutre', dirs: ['up', 'up', 'left', 'right'], spin: 0 }),
    d('frein', 'L’arrêt au repère', 'jauge', 'Tirez le frein pile sur le repère.', { unit: 'Arrêts réussis', goal: 6, verb: 'Freiner', move: 'freine' }),
  ],
  grand: coaster('le Tourbillon Royal'),
  faucon: coaster('le Faucon'),
  atelier: coaster('votre grand huit'),
  plongeon: coaster('le Grand Plongeon'),
  surprise: [
    d('cadeaux', 'La pluie de cadeaux', 'saisir', 'Attrapez les étoiles lancées par le manège. Les dorées valent triple.', { prop: 'etoile' }),
    d('reflexe', 'Le tirage éclair', 'eclair', 'Au signal, levez les bras : le dernier à réagir est éliminé.', { signal: 'Surprise !', verb: 'Lever les bras', move: 'bras' }),
    d('ballons', 'Les ballons mystère', 'viser', 'Visez les ballons qui flottent autour du manège.', { prop: 'balle', colors: ['#ff4f6a', '#3ee8ff', '#5aff9a', '#b07cff'], shot: 'balle' }),
  ],
  double: [
    d('anneaux', 'Les anneaux des deux étages', 'saisir', 'Saisissez les anneaux au passage. Les dorés valent triple.', { prop: 'anneau', colors: ['#3ee8ff', '#ff6ad5'] }),
    d('course', 'L’étage le plus rapide', 'course', 'Appuyez au rythme du cercle pour que votre étage tourne le plus vite.', { verb: 'Plus vite !' }),
    d('photo', 'La photo au vol', 'jauge', 'Photographiez l’autre étage quand le curseur est dans le vert.', { unit: 'Photos réussies', goal: 6, verb: 'Photographier' }),
  ],
  cinema: [
    d('popcorn', 'Le maïs soufflé volant', 'saisir', 'Rattrapez les grains de maïs soufflé qui s’envolent. Les dorés valent triple.', { prop: 'balle', colors: ['#fff4d0', '#ffe9a8'] }),
    d('esquive', 'Gare à l’écran', 'esquiver', 'Penchez-vous pour éviter ce qui sort de l’écran. Trois chocs et c’est fini.', { prop: 'roche', dirs: ['left', 'right', 'down'] }),
    d('frisson', 'Même pas peur', 'eclair', 'Au signal, levez les bras : le dernier à réagir est éliminé.', { signal: 'Attention !', verb: 'Lever les bras', move: 'bras' }),
  ],
  karts: [
    d('sprint', 'Le sprint', 'course', 'Passez les vitesses en rythme et franchissez la ligne le premier.', { verb: 'Vitesse !' }),
    d('bananes', 'Les peaux de banane', 'esquiver', 'Évitez les bananes d’un coup de volant. Trois glissades et c’est fini.', { prop: 'banane', dirs: sides }),
    d('dernier', 'L’élimination', 'eclair', 'Au signal, freinez : le dernier à freiner quitte la course.', { signal: 'Freinez !', verb: 'Freiner', move: 'freine', cue: 'Le dernier est éliminé' }),
  ],
  catapulte: [
    d('cerceaux', 'Les cerceaux de feu', 'saisir', 'Traversez les cerceaux : appuyez quand ils sont devant vous.', { prop: 'cerceau', verb: 'Passer' }),
    d('jauge', 'La jauge parfaite', 'jauge', 'Tendez les élastiques au bon moment pour monter toujours plus haut.', { unit: 'Étages gagnés', goal: 8, verb: 'Lâcher' }),
    d('etoiles', 'Décrocher les étoiles', 'viser', 'Visez les étoiles depuis les airs.', { prop: 'etoile', shot: 'balle' }),
  ],
  etoiles: [
    d('constellation', 'La constellation', 'memoire', 'Les étoiles s’allument dans un ordre : refaites-le avec la croix.'),
    d('meteores', 'La pluie de météores', 'esquiver', 'Guidez le traîneau loin des météores. Trois chocs et c’est fini.', { prop: 'meteore', dirs: ['left', 'right', 'up'] }),
    d('cometes', 'La chasse aux comètes', 'viser', 'Visez les comètes qui filent dans le ciel.', { prop: 'comete', colors: ['#8fe8ff', '#ff9ad8', '#b8ff9a'], shot: 'etoile' }),
  ],
  lucioles: [
    d('lucioles', 'Le bocal de lucioles', 'saisir', 'Attrapez les lucioles qui passent devant la cabine.', { prop: 'luciole' }),
    d('reine', 'La luciole reine', 'viser', 'La reine est dorée et plus petite : elle vaut triple.', { prop: 'luciole', colors: ['#d8ff5a', '#8affd0'], queen: true, count: 6, shot: 'etoile' }),
    d('suite', 'Le ballet des lucioles', 'memoire', 'Les lucioles dansent dans un ordre : refaites-le avec la croix.'),
  ],
  'petit-train': [
    d('saluts', 'Les saluts', 'saisir', 'Rendez son salut à chaque visiteur quand sa main est devant vous.', { prop: 'main', verb: 'Saluer' }),
    d('safari', 'Le safari photo', 'viser', 'Photographiez les lapins cachés le long de la voie.', { prop: 'lapin', shot: 'etoile', verb: 'Photographier' }),
    d('courrier', 'Le courrier', 'jauge', 'Lâchez chaque lettre quand la boîte est dans le vert.', { unit: 'Lettres livrées', goal: 8, verb: 'Lâcher', move: 'lance' }),
  ],
  telepherique: [
    d('oiseaux', 'Les canards voyageurs', 'viser', 'Photographiez les canards qui volent à côté de la cabine.', { prop: 'canard', shot: 'etoile', verb: 'Photographier' }),
    d('vent', 'Le coup de vent', 'esquiver', 'La cabine tangue : compensez du bon côté. Trois secousses et c’est fini.', { prop: 'roche', dirs: sides }),
    d('lettres', 'Le courrier des neiges', 'jauge', 'Lâchez le colis quand la cible est dans le vert.', { unit: 'Colis livrés', goal: 7, verb: 'Lâcher', move: 'lance' }),
  ],
  roue: wheel, fleurs: wheel, petite: wheel, nuages: wheel, titan: wheel,
  pirate: [
    d('canon', 'La canonnade', 'viser', 'Visez les tonneaux d’or à coups de canon.', { prop: 'pepite', shot: 'boulet', verb: 'Feu !' }),
    d('tenir', 'Le dernier debout', 'eclair', 'Au signal, agrippez-vous : le dernier passe par-dessus bord.', { signal: 'Tenez bon !', verb: 'S’accrocher', move: 'freine', cue: 'Le dernier est éliminé' }),
    d('butin', 'Le butin', 'saisir', 'Attrapez les pièces au sommet du balancement.', { prop: 'pepite' }),
  ],
  chute: [
    d('reflexe', 'Le réflexe', 'eclair', 'Criez le premier quand la tour lâche : le dernier est éliminé.', { signal: 'Ça tombe !', verb: 'Crier', move: 'bras' }),
    d('ballons', 'Les ballons en chute', 'viser', 'Éclatez les ballons pendant la descente.', { prop: 'balle', colors: ['#ff4f6a', '#3ee8ff', '#5aff9a'], shot: 'etoile' }),
    d('instant', 'Le sang-froid', 'jauge', 'Gardez votre calme : respirez quand le curseur est dans le vert.', { unit: 'Respirations', goal: 8, verb: 'Respirer' }),
  ],
  pieuvre: [
    d('poissons', 'Le festin de la pieuvre', 'saisir', 'Attrapez les poissons qui sautent.', { prop: 'poisson', colors: ['#ff8a3c', '#3ee8ff', '#ff6ad5'] }),
    d('jets', 'Les jets d’eau', 'esquiver', 'Évitez les jets. Trois douches et c’est fini.', { prop: 'bulle', dirs: ['left', 'right', 'down'] }),
    d('bulles', 'Les bulles', 'viser', 'Percez les bulles de la pieuvre.', { prop: 'bulle', shot: 'etoile' }),
  ],
  rafting: water,
  aquagliss: water,
  fantome: [
    d('chasse', 'La chasse aux fantômes', 'viser', 'Chassez les fantômes avec votre lampe.', { prop: 'fantome', shot: 'etoile', verb: 'Éclairer' }),
    d('cloches', 'Les cloches hantées', 'memoire', 'Les cloches sonnent dans un ordre : refaites-le avec la croix.'),
    d('calme', 'Le dernier qui crie', 'eclair', 'Quand le spectre surgit, fermez les yeux avant les autres.', { signal: 'Bouh !', verb: 'Fermer les yeux', move: 'yeux', cue: 'Le dernier est éliminé' }),
  ],
  cibles: [
    d('precision', 'La précision', 'viser', 'Dix lancers, pas un de plus.', { prop: 'anneau', tries: 10, shot: 'balle' }),
    d('pluie', 'La pluie de cibles', 'saisir', 'Touchez les étoiles quand elles sont dans le viseur.', { prop: 'etoile', verb: 'Tirer' }),
    d('duel', 'Le duel', 'eclair', 'Au signal, tirez : le plus lent est éliminé.', { signal: 'Tirez !', verb: 'Tirer', move: 'lance' }),
  ],
  tyrolienne: [
    d('anneaux', 'Les anneaux du câble', 'saisir', 'Saisissez les anneaux pendant la traversée.', { prop: 'anneau' }),
    d('cible', 'La cible d’arrivée', 'jauge', 'Lâchez le sac de sable pile sur la cible.', { unit: 'Dans le mille', goal: 6, verb: 'Lâcher', move: 'lance' }),
    d('course', 'La course des câbles', 'course', 'Ramenez les jambes en rythme pour filer plus vite.', { verb: 'Plus vite !' }),
  ],
  elastique: [
    d('eau', 'Toucher l’eau', 'jauge', 'Tendez la main au plus près de l’eau, sans vous mouiller.', { unit: 'Effleurements', goal: 6, verb: 'Toucher' }),
    d('figures', 'Les figures', 'memoire', 'Refaites l’enchaînement de figures avec la croix.'),
    d('drapeau', 'Le drapeau', 'saisir', 'Arrachez les drapeaux au rebond.', { prop: 'drapeau', colors: ['#ff4f6a', '#ffd23f', '#3ee8ff'] }),
  ],
  soufflerie: [
    d('anneaux', 'Les anneaux portés', 'saisir', 'Saisissez les anneaux soulevés par le vent.', { prop: 'anneau', colors: ['#3ee8ff', '#ffd23f'] }),
    d('rafales', 'Les rafales', 'esquiver', 'Le vent apporte des objets : évitez-les. Trois chocs et c’est fini.', { prop: 'balle', dirs: ['left', 'right', 'up', 'down'] }),
    d('figures', 'La voltige', 'memoire', 'Refaites l’enchaînement de voltige avec la croix.'),
  ],
  chenille: [
    d('pommes', 'La pomme à croquer', 'saisir', 'Croquez les pommes au passage.', { prop: 'pomme', verb: 'Croquer' }),
    d('bache', 'Dans le noir', 'memoire', 'Sous la bâche, des lueurs s’allument : retenez leur ordre.'),
    d('bosses', 'Le maître des bosses', 'eclair', 'À la bosse, levez les bras : le dernier est éliminé.', { signal: 'Bosse !', verb: 'Lever les bras', move: 'bras' }),
  ],
};

// ---------- Les gestes ----------
const arms = { label: 'Lever les bras', run: (g) => { g.rider.cheer(); sound.voice('wouhou'); } };
const move = (label, name, more) => ({ label, run: (g, tools) => { g.rider.move(name); more?.(g, tools); } });
const brake = {
  label: 'Freiner',
  run: (g, tools) => {
    g.rider.move('freine');
    tools.nudge(g.base, 0.3, 2.8);
    tools.sparks(g, '#ffd23f');
    sound.hiss(1.1, { freq: 3200, q: 1.2, gain: 0.22, to: 900 });
  },
};
const toggle = (label, id, name) => ({
  label,
  run: (g) => {
    const option = g.base.options?.find((o) => o.id === id);
    if (option) {
      option.at = (option.at + 1) % option.names.length;
      option.set(option.at, g);
    }
    if (name) g.rider.move(name);
    sound.note(9, 0.12);
  },
});
const coasterMoves = { up: arms, down: brake };
const wheelMoves = {
  up: toggle('Jumelles', 'jumelles', 'jumelles'),
  down: move('Balancer', 'derape', () => sound.tone(140, 0.7, { type: 'sine', gain: 0.1, to: 90 })),
};
const splash = {
  label: 'Éclabousser',
  run: (g, tools) => {
    g.rider.move('lance');
    tools.spray(g, '#bfeaff');
    sound.splash();
  },
};
const lamp = move('Lampe torche', 'lanterne', (g, tools) => {
  tools.sparks(g, '#fff6c8');
  sound.click(2);
});

export const GESTES = {
  grand: coasterMoves,
  faucon: coasterMoves,
  atelier: coasterMoves,
  plongeon: { up: coasterMoves.up, down: splash },
  surprise: coasterMoves,
  double: coasterMoves,
  cinema: coasterMoves,
  mine: { up: arms, down: move('Se baisser', 'baisse') },
  toboggan: {
    up: move('Se coucher', 'couche', (g, tools) => {
      tools.nudge(g.base, 1.8, 2.4);
      sound.hiss(1, { freq: 700, q: 0.7, gain: 0.2, to: 2600 });
    }),
    down: brake,
  },
  lucioles: {
    up: wheelMoves.up,
    down: move('Lanterne', 'lanterne', (g, tools) => {
      tools.sparks(g, '#d8ff5a');
      [14, 18, 21].forEach((n, i) => sound.note(n, 0.09, i * 0.12));
    }),
  },
  'petit-train': {
    up: { label: 'Siffler', run: () => sound.trainWhistle() },
    down: { label: 'Faire signe', run: (g) => g.rider.wave() },
  },
  telepherique: {
    up: move('Jumelles', 'jumelles'),
    down: { label: 'Faire signe', run: (g) => g.rider.wave() },
  },
  roue: wheelMoves, fleurs: wheelMoves, petite: wheelMoves, nuages: wheelMoves, titan: wheelMoves,
  pirate: { up: arms, down: move('S’accrocher', 'freine') },
  chute: { up: arms, down: move('Fermer les yeux', 'yeux') },
  pieuvre: { up: arms, down: move('Se baisser', 'baisse') },
  rafting: { up: splash, down: move('Se baisser', 'baisse') },
  aquagliss: { up: splash, down: move('Se baisser', 'baisse') },
  fantome: { up: lamp, down: move('Se cacher', 'yeux') },
  cibles: { up: lamp, down: move('Se baisser', 'baisse') },
  tyrolienne: { up: move('Superman', 'ecartes'), down: brake },
  elastique: { up: move('Salto', 'salto'), down: move('Vrille', 'vrille') },
  catapulte: { up: move('Salto', 'salto'), down: move('Bras écartés', 'ecartes') },
  chenille: { up: arms, down: toggle('La bâche', 'bache') },
};
