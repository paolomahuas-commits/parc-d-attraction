// Les passages d'un lieu à un autre : une vraie vue du jeu, son nom, et un petit dessin qui patiente.
// Chaque dessin ne bouge que par transformation : il continue même pendant qu'un décor se construit.

// Pour chaque lieu : l'image, le nom affiché et le dessin.
export const LIEUX = {
  walk: ['walk', 'La promenade', 'roue'],
  park: ['park', 'Retour à la fête', 'roue'],
  coaster: ['coaster', 'Les grands voyages', 'train'],
  balade: ['r-jardin', 'La balade enchantée', 'bateau'],
  stands: ['stands', 'Les stands', 'ballons'],
  domino: ['domino', 'Les dominos', 'dominos'],
  menu: ['menu', 'L’entrée du parc', 'roue'],
  tracks: ['tracks', 'Le parc des pistes', 'velo'],
};

export const vue = (key) => `img/lieux/${key}.jpg`;

// L'image est demandée à l'avance ; la promesse se tient même si elle manque.
const wanted = new Map();
export function precharge(key) {
  if (!wanted.has(key)) {
    wanted.set(key, new Promise((done) => {
      const img = new Image();
      img.onload = img.onerror = () => done();
      img.src = vue(key);
    }));
  }
  return wanted.get(key);
}

const TINTS = ['#ff4f8b', '#8fd4ff', '#5fe0cf', '#b69bff'];
const svg = (box, body) => `<svg viewBox="${box}" aria-hidden="true">${body}</svg>`;

const spokes = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2, x = (40 + Math.cos(a) * 31).toFixed(1), y = (40 + Math.sin(a) * 31).toFixed(1);
  return `<path d="M40 40L${x} ${y}" stroke="#ffc531" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="5.5" fill="${TINTS[i % 4]}"/>`;
}).join('');

const car = (x, color) => `<g transform="translate(${x} 0)"><circle cx="13" cy="7" r="4.5" fill="#fff8f0"/><rect x="2" y="10" width="30" height="13" rx="6" fill="${color}"/><circle cx="9" cy="24" r="4" fill="#1d2150" stroke="#fff8f0" stroke-width="1.5"/><circle cx="25" cy="24" r="4" fill="#1d2150" stroke="#fff8f0" stroke-width="1.5"/></g>`;

const wheel = svg('0 0 24 24', '<circle cx="12" cy="12" r="10" fill="none" stroke="#fff8f0" stroke-width="2.5"/><path d="M12 2V22M2 12H22" stroke="#ffc531" stroke-width="1.6"/>');

const wave = Array.from({ length: 12 }, (_, i) => `Q${i * 40 + 10} 1 ${i * 40 + 20} 8Q${i * 40 + 30} 15 ${i * 40 + 40} 8`).join('');

const DESSINS = {
  roue: () => `<span class="pied">${svg('0 0 80 80', '<path d="M40 40L24 76M40 40L56 76M16 76H64" fill="none" stroke="#fff8f0" stroke-width="4" stroke-linecap="round"/>')}</span><span class="tourne">${svg('0 0 80 80', `<circle cx="40" cy="40" r="31" fill="none" stroke="#ffc531" stroke-width="3.5"/>${spokes}<circle cx="40" cy="40" r="5" fill="#fff8f0"/>`)}</span>`,
  train: () => `<span class="voie"></span><span class="rame">${svg('0 0 104 30', car(0, '#5fe0cf') + car(35, '#8fd4ff') + car(70, '#ff4f8b'))}</span>`,
  bateau: () => `<span class="barque">${svg('0 0 60 46', '<path d="M30 4V30" stroke="#fff8f0" stroke-width="2.5"/><path d="M33 6L50 26H33Z" fill="#ff4f8b"/><path d="M27 10L15 26H27Z" fill="#fff8f0"/><path d="M6 31H54L45 43H15Z" fill="#ffc531"/>')}</span><span class="vagues">${svg('0 0 480 16', `<path d="M0 8${wave}" fill="none" stroke="#8fd4ff" stroke-width="3.5" stroke-linecap="round"/>`)}</span>`,
  dominos: () => Array.from({ length: 6 }, (_, i) => `<i style="--i:${i};--c:${TINTS[i % 4]}"></i>`).join(''),
  ballons: () => Array.from({ length: 3 }, (_, i) => `<i style="--i:${i};--c:${TINTS[i]}"></i>`).join(''),
  velo: () => `<span class="engin"><span class="cadre">${svg('0 0 76 46', '<path d="M16 34L32 16H54L60 34M32 16L40 34H16M40 34L54 16M28 12H36M54 16L51 9H58" fill="none" stroke="#ff4f8b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>')}</span><span class="pneu arriere">${wheel}</span><span class="pneu avant">${wheel}</span></span><span class="sol"></span>`,
};

export const dessin = (kind) => `<span class="dessin ${kind}" aria-hidden="true">${(DESSINS[kind] ?? DESSINS.roue)()}</span>`;
