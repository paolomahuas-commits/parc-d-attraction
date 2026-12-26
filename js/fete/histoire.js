// Les récits du parc : les figures (143), la légende de sa fondatrice (144), les cartels des excursions (132)
// et la boutique de souvenirs (135).
import { THREE } from '../core.js';
import { paint, box, cyl, ball, cone, ring, put, group, gold, white, dark, COLORS } from './outils.js';

export const TALK = {
  rose: [
    'Bonjour, mon petit. Je fais sauter des crêpes ici depuis quarante ans.',
    'Augustine Tourbillon venait toujours à la même heure. Elle prenait sa crêpe au sucre et dessinait des manèges sur la serviette.',
    'Si vous cherchez ses médaillons, commencez par les endroits où elle aimait se cacher : derrière l’eau qui tombe, et au milieu du lagon.',
  ],
  boulon: [
    'Attention à la tête ! Je remonte la Grande Spirale, boulon après boulon.',
    'Le premier manège du parc, c’est moi qui l’ai huilé. Il tourne encore : c’est le carrousel.',
    'Un médaillon ? J’en ai vu briller un près des chèvres, à la ferme. Elles ne l’ont pas mangé, j’espère.',
  ],
  lila: [
    'Un ballon ? Ils s’envolent tout seuls quand on est trop content.',
    'On dit que la montgolfière d’or ne passe que les jours de chance. Levez les yeux de temps en temps.',
    'J’ai vu quelque chose scintiller au bout du labyrinthe, et aussi là-haut, dans les arbres.',
  ],
  moustache: [
    'Moussaillon ! Le lagon n’a pas de secret pour moi. Enfin, presque pas.',
    'Franchissez la passerelle : sur l’île, un coffre attend ceux qui savent marcher sur des planches.',
    'Augustine aimait jouer le soir aux bornes de la salle d’arcade. Elle détestait perdre.',
  ],
};

export const LEGEND = [
  'Augustine Tourbillon n’avait qu’une charrette, un orgue de barbarie et une idée : un endroit où personne ne regarderait sa montre.',
  'Son premier manège tournait à la main. Les enfants du village des Girouettes le poussaient chacun leur tour.',
  'Un soir d’orage, la charrette se réfugia derrière une cascade. C’est là qu’elle dessina le grand huit.',
  'La ferme lui prêta des planches, les pêcheurs de la plage des cordes, et le lagon son reflet.',
  'Quand le parc ouvrit, elle cacha sept médaillons pour que ses visiteurs continuent de le découvrir.',
  'Le gardien du phare raconte qu’elle n’est jamais partie : elle allume encore les lampions, chaque soir, après le dernier visiteur.',
  'Vous avez réuni les sept médaillons. La clef du parc vous revient : « Ici, on ne compte pas les heures, on les fait tourner. »',
];

// ---------- La boutique ----------
export const HATS = {
  oreilles: { name: 'Les oreilles de Tourbi', price: 40 },
  helice: { name: 'La casquette à hélice', price: 50 },
  pirate: { name: 'Le chapeau de pirate', price: 60 },
  magicien: { name: 'Le chapeau de magicien', price: 80 },
  couronne: { name: 'La couronne dorée', price: 150 },
};

// Le couvre-chef, posé sur l'os du cou : le haut du crâne est à trente centimètres au-dessus.
export function makeHat(kind) {
  const g = new THREE.Group();
  if (kind === 'oreilles') {
    for (const s of [-1, 1]) {
      put(g, ball(0.075, 12, 10), paint('#ffb52e'), [s * 0.13, 0.33, 0], null, [1, 1, 0.45]);
      put(g, ball(0.045, 10, 8), paint('#ff7ab8'), [s * 0.13, 0.33, 0.028], null, [1, 1, 0.3]);
    }
    put(g, ring(0.135, 0.016, 24), paint('#e2475f'), [0, 0.22, -0.01]);
  } else if (kind === 'helice') {
    put(g, new THREE.SphereGeometry(0.148, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), paint('#3f7fd8'), [0, 0.21, 0]);
    put(g, cyl(0.012, 0.012, 0.08, 6), gold(), [0, 0.39, 0]);
    const prop = group(g, 0, 0.43, 0);
    for (let i = 0; i < 3; i++) put(prop, box(0.14, 0.012, 0.045), paint(COLORS[i]), [Math.cos(i * 2.09) * 0.07, 0, Math.sin(i * 2.09) * 0.07], [0, -i * 2.09, 0]);
    g.userData.spin = prop;
  } else if (kind === 'pirate') {
    put(g, cyl(0.2, 0.2, 0.03, 3), dark(), [0, 0.27, 0]);
    put(g, new THREE.SphereGeometry(0.135, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), dark(), [0, 0.27, 0]);
    put(g, ball(0.035), white(), [0, 0.33, 0.125]);
    put(g, cone(0.04, 0.22, 6), paint('#e2475f'), [0.12, 0.4, -0.02], [0, 0, -0.5]);
  } else if (kind === 'magicien') {
    put(g, cyl(0.21, 0.21, 0.02, 24), paint('#4a2f9a'), [0, 0.26, 0]);
    put(g, cone(0.14, 0.42, 20), paint('#4a2f9a'), [0, 0.48, 0]);
    for (let i = 0; i < 7; i++) { const a = i * 2.4, h = 0.32 + i * 0.045, r = 0.14 * (1 - (h - 0.27) / 0.42); put(g, ball(0.016, 6, 5), gold(), [Math.cos(a) * r, h, Math.sin(a) * r]); }
  } else {
    put(g, cyl(0.135, 0.125, 0.08, 20), gold(), [0, 0.28, 0]);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      put(g, cone(0.035, 0.1, 8), gold(), [Math.cos(a) * 0.12, 0.36, Math.sin(a) * 0.12]);
      put(g, ball(0.018, 8, 6), paint(COLORS[i % 6], { rough: 0.15 }), [Math.cos(a) * 0.133, 0.28, Math.sin(a) * 0.133]);
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return g;
}

// ---------- Le guide « à ne pas manquer » (147) ----------
export const MUSTSEE = [
  { id: 'grotte', name: 'La grotte derrière la cascade', point: 'grotte', tip: 'Au nord-ouest, traversez le rideau d’eau.' },
  { id: 'ile', name: 'L’île du lagon', point: 'ile', tip: 'Une passerelle part de la rive ouest.' },
  { id: 'ferme', name: 'La ferme', point: 'ferme', tip: 'Les animaux aiment les caresses.' },
  { id: 'plage', name: 'La plage', point: 'plage', tip: 'On y construit des châteaux de sable.' },
  { id: 'marche', name: 'Le Marché Gourmand', point: 'marche', tip: 'Dix spécialités à goûter.' },
  { id: 'boutique', name: 'La boutique de souvenirs', point: 'boutique', tip: 'Vos jetons y trouvent leur emploi.' },
  { id: 'excursions', name: 'Une excursion en petit train', point: 'station', tip: 'Château, phare ou village.' },
  { id: 'branches', name: 'L’accrobranche', point: 'branches', tip: 'La cloche attend au bout du parcours.' },
  { id: 'labyrinthe', name: 'Le labyrinthe végétal', point: 'labyrinthe', tip: 'La sortie est plus loin qu’elle n’en a l’air.' },
  { id: 'balles', name: 'La piscine à balles géante', point: 'balles', tip: 'Plongez !' },
  { id: 'escalade', name: 'Le mur d’escalade', point: 'escalade', tip: 'Battez votre temps.' },
  { id: 'trampolines', name: 'L’aire de trampolines', point: 'trampolines', tip: 'Six toiles pour sauter.' },
  { id: 'concert', name: 'Un concert à la Scène des Lucioles', point: 'concert', tip: 'Toutes les demi-heures, ou à la demande.' },
  { id: 'arcade', name: 'La salle d’arcade', point: 'arcade', tip: 'Trois bornes à essayer.' },
  { id: 'travaux', name: 'Le chantier de la Grande Spirale', point: 'travaux', tip: 'Monsieur Boulon vous attend.' },
  { id: 'parade', name: 'La grande parade', point: 'ticket', tip: 'Elle quitte la fête foraine toutes les vingt minutes.' },
  { id: 'cloture', name: 'Le spectacle de clôture', point: 'ile', tip: 'Drones, fontaines et feux sur le lagon.' },
];

export const STORIES = {
  telescope: 'Dans la longue-vue : la grande roue, le lagon et, tout petit, un marchand de ballons.',
  bell: 'La cloche sonne sur la vallée. Au loin, quelqu’un vous répond par trois coups de tambour.',
  throne: 'Longue vie à vous ! Le royaume vous offre sa plus belle pluie de confettis.',
};
