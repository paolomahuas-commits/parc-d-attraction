// Ce qu'on choisit sur chaque stand : essais, niveau, lots, taille, distance, mouvement, décor, zoom.
// Le panneau reprend celui des manèges : la flèche gauche passe au réglage suivant, LB et RB changent.
import { THREE, mat, mesh } from '../core.js';
import { sound } from '../audio.js';
import { ball, box, cyl, glow } from './kit.js';

// Les trois niveaux d'origine gardent leur numéro ; « très facile » et « expert » s'ajoutent à la suite.
export const LEVELS = ['facile', 'moyen', 'difficile', 'très facile', 'expert'];
export const EASIEST = [3, 0, 1, 2, 4];
export const SIZES = [['Petit', 0.75], ['Moyen', 1], ['Grand', 1.2], ['Très grand', 1.4], ['XXL', 1.65]];
export const DISTANCES = [['Tout près', 0.75], ['Normale', 1], ['Loin', 1.3], ['Très loin', 1.65], ['Extrême', 2.1]];
export const HEIGHTS = [['Basse', -0.2], ['Normale', 0], ['Haute', 0.35], ['Très haute', 0.7], ['Vertigineuse', 1.05]];
export const MOVES = ['Normal', 'Immobile', 'Lent', 'Rapide', 'Tourbillon', 'Saccadé'];
export const ZOOMS = [['Très près', 0.62], ['Près', 0.8], ['Normal', 1], ['Large', 1.45], ['Tout le stand', 2.15]];
export const DECORS = [
  { name: 'Fête foraine' },
  { id: 'mer', name: 'Fond marin', colors: ['#14628f', '#d6f3ff'], accent: '#43c4c0' },
  { id: 'espace', name: 'Espace', colors: ['#231a58', '#b9a8ff'], accent: '#8b6fe0' },
  { id: 'jungle', name: 'Jungle', colors: ['#2c6b34', '#eaf7c8'], accent: '#ffb52e' },
  { id: 'neon', name: 'Néon', colors: ['#2a0f45', '#ff5fd2'], accent: '#37f0ff' },
  { id: 'hiver', name: 'Hiver', colors: ['#3f6fa8', '#ffffff'], accent: '#bfe8ff' },
];

const FEW = [3, 5, 10, 15, 20], SECONDS = [20, 30, 45, 60, 90];
// Ce que « les essais » veut dire sur chaque stand.
export const COUNTS = {
  chamboule: ['Balles', FEW], bowling: ['Manches', FEW], basket: ['Ballons', FEW], anneaux: ['Anneaux', FEW],
  canards: ['Durée', SECONDS, ' s'], carabine: ['Bouchons', FEW], marteau: ['Coups', FEW], flechettes: ['Fléchettes', FEW],
  taupes: ['Durée', SECONDS, ' s'], pince: ['Essais', FEW], duel: ['Durée', SECONDS, ' s'],
  chevaux: ['Longueur de course', [10, 14, 18, 25, 35], ' pas'], bataille: ['Durée', SECONDS, ' s'],
};

// Le mouvement choisi à l'instant « t » : un décalage en mètres et une allure.
export function motion(index, t) {
  switch (index) {
    case 1: return { x: 0, y: 0, pace: 0 };
    case 2: return { x: Math.sin(t * 0.8) * 0.28, y: 0, pace: 0.6 };
    case 3: return { x: Math.sin(t * 2.1) * 0.34, y: 0, pace: 1.9 };
    case 4: return { x: Math.cos(t * 1.7) * 0.25, y: Math.sin(t * 1.7) * 0.15, pace: 1.35 };
    case 5: {
      const k = Math.floor(t / 0.8), stops = [-0.3, 0.12, 0.3, -0.12, 0], u = Math.min(1, (t / 0.8 - k) * 5);
      return { x: stops[k % 5] + (stops[(k + 1) % 5] - stops[k % 5]) * u, y: 0, pace: k % 2 ? 2.4 : 0.2 };
    }
    default: return { x: 0, y: 0, pace: 1 };
  }
}

// ---------- Les décors en volume ----------
const soft = (color) => mat(color, { rough: 0.8 });
const flat = (color) => glow(color, 0.45, 0.9);
function star(parent, x, y, z, r, color) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    mesh(new THREE.ConeGeometry(r * 0.38, r, 4), flat(color), { parent: g, pos: [Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.55, 0], rot: [0, 0, -a], scale: [1, 1, 0.4], cast: false });
  }
  parent.add(g);
}
const PROPS = {
  mer(add, back) {
    // Des algues qui montent, des bulles, deux poissons et une étoile de mer.
    for (const x of [-3.9, -3.55, -3.2, 3.2, 3.55, 3.9]) for (let i = 0; i < 9; i++) add(ball(0.11 - i * 0.006, 10, 8), soft(i % 2 ? '#2f9a5a' : '#59b852'), [x + Math.sin(i * 0.9 + x) * 0.12, 0.1 + i * 0.19, back + 0.62], { scale: [1, 1.5, 0.5] });
    for (let i = 0; i < 26; i++) add(ball(0.035 + (i % 4) * 0.018, 10, 8), flat('#cfefff'), [-2.9 + ((i * 1.37) % 5.8), 2.5 + ((i * 0.61) % 1.4), back + 0.4 + (i % 3) * 0.08], { cast: false });
    for (const [x, y, s, c] of [[-2.6, 3.05, 1, '#ff9a45'], [2.5, 2.85, -1, '#ffd34a'], [-1.9, 2.55, 1, '#ff7ab8']]) {
      add(ball(0.19, 16, 12), soft(c), [x, y, back + 0.45], { scale: [1.4, 0.85, 0.5] });
      add(new THREE.ConeGeometry(0.14, 0.2, 4), soft(c), [x - s * 0.33, y, back + 0.45], { rot: [0, 0, -s * Math.PI / 2], scale: [1, 1, 0.3] });
      add(ball(0.035, 8, 6), soft('#1d2150'), [x + s * 0.14, y + 0.04, back + 0.55]);
    }
  },
  espace(add, back, group) {
    for (let i = 0; i < 22; i++) star(group, -3.9 + ((i * 1.73) % 7.8), 2.45 + ((i * 0.47) % 1.45), back + 0.35, 0.07 + (i % 3) * 0.03, i % 4 ? '#fff6c8' : '#8fe0ff');
    add(ball(0.42, 24, 18), soft('#ff9a45'), [-2.7, 2.9, back + 0.5]);
    add(new THREE.TorusGeometry(0.66, 0.05, 8, 40), flat('#fff0c0'), [-2.7, 2.9, back + 0.5], { rot: [Math.PI / 2 - 0.4, 0.2, 0] });
    add(ball(0.24, 20, 14), soft('#5cc4ff'), [2.8, 3.1, back + 0.45]);
    add(cyl(0.13, 0.15, 0.5, 16), soft('#fbf7f0'), [2.6, 2.2, back + 0.55], { rot: [0, 0, -0.6] });
    add(new THREE.ConeGeometry(0.13, 0.26, 16), soft('#e2475f'), [2.82, 2.52, back + 0.55], { rot: [0, 0, -0.6] });
    add(new THREE.ConeGeometry(0.1, 0.3, 12), flat('#ffb52e'), [2.38, 1.88, back + 0.55], { rot: [0, 0, Math.PI - 0.6] });
  },
  jungle(add, back) {
    // Des lianes, de grandes feuilles et des fleurs.
    for (const x of [-3.8, -2.9, -2.1, 2.1, 2.9, 3.8]) {
      for (let i = 0; i < 10; i++) add(ball(0.045, 8, 6), soft('#4a7a2a'), [x + Math.sin(i * 0.8 + x * 3) * 0.14, 3.85 - i * 0.17, back + 0.5], { scale: [0.8, 2.2, 0.8] });
      for (let i = 1; i < 9; i += 2) add(ball(0.15, 10, 8), soft(i % 4 === 1 ? '#3f9a3f' : '#6abf4a'), [x + (i % 4 === 1 ? 0.2 : -0.2), 3.85 - i * 0.17, back + 0.52], { scale: [1.4, 0.65, 0.18], rot: [0, 0, i % 4 === 1 ? -0.5 : 0.5] });
    }
    for (let i = 0; i < 12; i++) {
      const x = -3.9 + ((i * 1.91) % 7.8), c = ['#ff5f8f', '#ffd34a', '#ff8a2e'][i % 3];
      for (let k = 0; k < 5; k++) add(ball(0.075, 8, 6), soft(c), [x + Math.cos(k * 1.256) * 0.09, 0.3 + (i % 3) * 0.14 + Math.sin(k * 1.256) * 0.09, back + 0.6], { scale: [1, 1, 0.4] });
      add(ball(0.05, 8, 6), soft('#fff0c0'), [x, 0.3 + (i % 3) * 0.14, back + 0.66]);
    }
  },
  neon(add, back, group) {
    const colors = ['#ff5fd2', '#37f0ff', '#b7ff4a', '#ffd34a'];
    for (let i = 0; i < 8; i++) {
      const x = -3.7 + i * 1.057, c = colors[i % 4];
      if (i % 2) add(new THREE.TorusGeometry(0.24, 0.028, 8, i % 3 ? 3 : 32), flat(c), [x, 2.9 + (i % 3) * 0.22, back + 0.4], { cast: false });
      else star(group, x, 2.8 + (i % 4) * 0.2, back + 0.4, 0.24, c);
    }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(box(0.05, 3.2, 0.05, 0.02), flat(colors[(i + (s > 0 ? 1 : 0)) % 4]), [s * (3.55 + i * 0.22), 1.75, back + 0.5], { cast: false });
    add(box(8, 0.05, 0.05, 0.02), flat('#37f0ff'), [0, 0.12, back + 0.55], { cast: false });
  },
  hiver(add, back) {
    for (let i = 0; i < 60; i++) add(ball(0.022 + (i % 3) * 0.012, 8, 6), flat('#ffffff'), [-4 + ((i * 1.213) % 8), 0.4 + ((i * 0.733) % 3.4), back + 0.35 + (i % 5) * 0.09], { cast: false });
    for (let i = 0; i < 28; i++) add(new THREE.ConeGeometry(0.06, 0.18 + (i % 4) * 0.09, 6), flat('#dff4ff'), [-4 + i * 0.296, 3.62 - (i % 4) * 0.045, back + 0.3], { rot: [Math.PI, 0, 0], cast: false });
    for (const x of [-3.1, 3.1]) {
      add(ball(0.32, 20, 14), soft('#fbfdff'), [x, 0.32, back + 0.8]);
      add(ball(0.23, 18, 14), soft('#fbfdff'), [x, 0.76, back + 0.8]);
      add(ball(0.16, 16, 12), soft('#fbfdff'), [x, 1.08, back + 0.8]);
      add(new THREE.ConeGeometry(0.035, 0.16, 8), soft('#ff8a2e'), [x, 1.08, back + 1.0], { rot: [Math.PI / 2, 0, 0] });
      for (const e of [-1, 1]) add(ball(0.025, 8, 6), soft('#1d2150'), [x + e * 0.06, 1.13, back + 0.945]);
      add(cyl(0.12, 0.12, 0.16, 16), soft('#e2475f'), [x, 1.28, back + 0.8]);
    }
  },
};
export function dress(group, id, depth) {
  const add = (geometry, material, pos, o = {}) => mesh(geometry, material, { parent: group, pos, ...o });
  PROPS[id]?.(add, -depth, group);
}

// ---------- Le panneau ----------
export class Panel {
  // « rows() » rend les réglages du stand : { title, names, at(), set(i) }.
  constructor(rows) {
    this.rows = rows;
    this.root = null;
    this.at = 0;
  }

  get open() { return Boolean(this.root); }

  toggle() { return this.open ? this.close() : this.show(); }

  show() {
    if (this.root) return;
    const root = document.createElement('div');
    root.className = 'perso';
    root.id = 'stand-perso';
    root.innerHTML = '<div class="feuille"><h3>Personnaliser</h3><ul></ul><p class="aide">Flèche gauche : réglage suivant · LB et RB : changer · B : fermer</p></div>';
    root.addEventListener('click', (e) => {
      const row = e.target.closest('li'), step = Number(e.target.closest('button')?.dataset.step);
      if (!row) return;
      this.at = [...row.parentNode.children].indexOf(row);
      if (step) this.step(step);
      else this.draw();
    });
    document.body.append(root);
    this.root = root;
    this.draw();
    sound.click(2);
  }

  close() {
    if (!this.root) return false;
    this.root.remove();
    this.root = null;
    sound.click(0);
    return true;
  }

  move(d) {
    const n = this.rows().length;
    this.at = (this.at + d + n) % n;
    this.draw();
    sound.click(1);
  }

  step(d) {
    const row = this.rows()[this.at];
    if (!row) return;
    const next = (row.at() + d + row.names.length) % row.names.length;
    row.set(next);
    sound.note(5 + next * 2, 0.12);
    this.draw();
  }

  draw() {
    if (!this.root) return;
    const items = this.rows(), list = this.root.querySelector('ul');
    while (list.children.length > items.length) list.lastChild.remove();
    items.forEach((item, i) => {
      let row = list.children[i];
      if (!row) {
        row = document.createElement('li');
        row.innerHTML = '<small></small><button type="button" data-step="-1">‹</button><strong></strong><button type="button" data-step="1">›</button>';
        list.append(row);
      }
      row.classList.toggle('choisi', i === this.at);
      const title = row.querySelector('small'), value = row.querySelector('strong'), now = item.names[item.at()];
      if (title.textContent !== item.title) title.textContent = item.title;
      if (value.textContent !== now) value.textContent = now;
    });
    const row = list.children[this.at];
    if (row) list.scrollTop = Math.min(row.offsetTop, Math.max(list.scrollTop, row.offsetTop + row.offsetHeight - list.clientHeight));
  }
}
