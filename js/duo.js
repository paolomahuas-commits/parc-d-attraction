// Deux joueurs sur le même écran : découpage de l'image, vue commune, repères et petits panneaux.
import { THREE, canvasTexture } from './core.js';

export const PLAYER_COLORS = ['#ff4f8b', '#0c9a8f'];

// La jauge de fête (confettis, feux d'artifice) de chacun.
export const makeParty = () => ({
  confetti: { label: 'Confettis', level: 0, left: 0, repeat: 0, pointer: false },
  trick: { left: 0 },
  fire: { label: "Feu d'artifice", level: 0, left: 0, repeat: 0, pointer: false },
});

export class DuoScreen {
  constructor(store, recall) {
    this.store = store;
    const read = (key, list) => (list.includes(recall(key)) ? recall(key) : list[0]);
    this.mode = read('split', ['auto', 'split', 'one']);
    this.way = read('splitWay', ['vertical', 'horizontal']);
    this.far = false;
  }

  setMode(mode) {
    this.mode = mode;
    this.store('split', mode);
  }
  setWay(way) {
    this.way = way;
    this.store('splitWay', way);
  }

  // Faut-il deux images ? « forced » : les deux joueurs ne regardent pas la même chose.
  split(distance, forced) {
    if (this.mode === 'one') return false;
    if (this.mode === 'split') return true;
    // Une marge évite que l'écran se coupe et se recolle sans cesse.
    this.far = distance > (this.far ? 18 : 28);
    return this.far || forced;
  }

  // Les deux moitiés, en pixels depuis le coin en haut à gauche : joueur 1 puis joueur 2.
  halves(w, h) {
    if (this.way === 'vertical') {
      const a = Math.ceil(w / 2);
      return [{ x: 0, y: 0, w: a, h }, { x: a, y: 0, w: w - a, h }];
    }
    const a = Math.ceil(h / 2);
    return [{ x: 0, y: 0, w, h: a }, { x: 0, y: a, w, h: h - a }];
  }
}

const mid = new THREE.Vector3();

// La vue commune : on se place entre les deux et l'on recule à mesure qu'ils s'éloignent.
export function sharedPose(out, a, b, walk, aspect) {
  mid.addVectors(a, b).multiplyScalar(0.5);
  const spread = a.distanceTo(b);
  const narrow = aspect < 1 ? 1.4 : 1;
  const sin = Math.sin(walk.camYaw), cos = Math.cos(walk.camYaw);
  const sky = Math.max(0, -walk.camPitch);
  if (sky > 0.05) {
    // Les yeux au ciel : on descend derrière les deux joueurs.
    const d = (6 + spread * 0.8) * narrow;
    out.pos.set(mid.x + sin * d, Math.max(0.7, mid.y * 0.6 + 1.1), mid.z + cos * d);
    out.target.set(out.pos.x - sin * Math.cos(sky) * 10, out.pos.y + Math.sin(sky) * 10, out.pos.z - cos * Math.cos(sky) * 10);
  } else {
    // Au-delà de quatorze mètres la caméra recule moins vite : les joueurs restent lisibles.
    const dist = (walk.camDist + Math.min(spread, 14) * 1.05 + Math.max(0, spread - 14) * 0.7) * narrow;
    const down = Math.max(0.34, walk.camPitch) + Math.min(0.22, spread / 90);
    out.pos.set(mid.x + sin * Math.cos(down) * dist, mid.y + 1.5 + Math.sin(down) * dist, mid.z + cos * Math.cos(down) * dist);
    out.target.set(mid.x, mid.y + 1.2, mid.z);
  }
  out.up.set(0, 1, 0);
  out.fov = 58;
  out.stiff = 6;
  out.cut = false;
  return out;
}

// La pastille numérotée qui flotte au-dessus de chaque joueur.
export function marker(n) {
  const map = canvasTexture(96, 96, (g) => {
    g.fillStyle = PLAYER_COLORS[n - 1];
    g.beginPath();
    g.arc(48, 48, 40, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#fff8f0';
    g.stroke();
    g.fillStyle = '#fff';
    g.font = '800 52px Figtree, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(n), 48, 52);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, toneMapped: false, fog: false }));
  sprite.scale.setScalar(0.42);
  sprite.renderOrder = 20;
  return sprite;
}

// Un panneau par joueur : ses boutons, et ce qui l'attend.
export class DuoHud {
  constructor() {
    this.root = document.createElement('div');
    this.root.id = 'duo';
    this.halves = [1, 2].map((n) => {
      const half = document.createElement('div');
      half.className = 'duo-half';
      half.dataset.n = String(n);
      this.root.append(half);
      return half;
    });
    this.line = document.createElement('i');
    this.line.id = 'duo-line';
    this.root.append(this.line);
    document.body.append(this.root);
    this.shown = ['', ''];
    this.placed = '';
  }

  // « split » : l'image est coupée ; les panneaux suivent alors chaque moitié.
  place(rects, split, key) {
    if (key === this.placed) return;
    this.placed = key;
    this.halves.forEach((half, i) => {
      const r = rects[i];
      Object.assign(half.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
    });
    this.line.hidden = !split;
    if (split) {
      const b = rects[1], upright = b.x > 0;
      Object.assign(this.line.style, upright
        ? { left: `${b.x - 2}px`, top: '0px', width: '4px', height: `${b.h}px` }
        : { left: '0px', top: `${b.y - 2}px`, width: `${b.w}px`, height: '4px' });
    }
  }

  // « data » : { title, points, actions: [[touche, lettre, nom]], hint }
  show(i, data) {
    const key = JSON.stringify(data);
    if (key === this.shown[i]) return;
    this.shown[i] = key;
    const make = (tag, cls, text) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text !== undefined) el.textContent = text;
      return el;
    };
    const head = make('div', 'duo-head');
    head.append(make('b', 'duo-n', String(i + 1)), make('span', '', data.title), make('span', 'duo-points', data.points));
    const acts = make('div', 'duo-acts');
    for (const [name, letter, label] of data.actions) {
      const chip = make('span');
      if (name) chip.append(make('b', `key${letter ? ` k-${letter}` : ''}`, name));
      chip.append(label);
      acts.append(chip);
    }
    const nodes = [head, acts];
    if (data.hint) nodes.unshift(make('p', 'duo-hint', data.hint));
    this.halves[i].replaceChildren(...nodes);
  }
}
