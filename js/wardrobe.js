// « Mon personnage » : des modèles tout prêts, puis coiffure et couleurs au choix.
import { DEFAULT_LOOK } from './humanoid.js';
import { sound } from './audio.js';
import { pitchOf } from './vehicles.js';

const $ = (id) => document.getElementById(id);

const MODELS = [
  ['Sacha', {}],
  ['Lou', { hairStyle: 'queue', hair: '#e3b454', skin: '#f2c6a0', eyes: '#4a8a4f', shirt: '#e2475f', pants: '#35456b', shoes: '#f4f1ea', cap: false }],
  ['Noé', { hairStyle: 'boucles', hair: '#1c1412', skin: '#8d5a3a', eyes: '#5a3418', shirt: '#3f9bd8', pants: '#2b2b33', shoes: '#f2b42c', cap: false }],
  ['Inès', { hairStyle: 'long', hair: '#4a2a18', skin: '#c98d66', eyes: '#5a3418', shirt: '#7c5cd6', pants: '#2a6f86', shoes: '#ff7ab8', cap: false }],
  ['Maya', { hairStyle: 'chignons', hair: '#8a2f1a', skin: '#f8d9c0', eyes: '#4a8a4f', shirt: '#22b39a', pants: '#c0405a', shoes: '#f4f1ea', cap: false }],
  ['Alex', { hairStyle: 'court', hair: '#a8662c', skin: '#e9b48c', eyes: '#6a5acd', shirt: '#ff7a45', pants: '#4f7a3a', shoes: '#2b2b33', cap: true, capColor: '#3f7fd8' }],
];

const CHOICES = [
  { id: 'age', label: 'Âge', options: [['enfant', 'Enfant'], ['ado', 'Ado'], ['adulte', 'Adulte'], ['aine', 'Aîné']] },
  { id: 'build', label: 'Silhouette', options: [['fine', 'Fine'], ['normale', 'Normale'], ['ronde', 'Ronde'], ['sportive', 'Sportive']] },
  { id: 'face', label: 'Visage', options: [['ovale', 'Ovale'], ['rond', 'Rond'], ['carre', 'Carré'], ['fin', 'Fin']] },
  { id: 'hairStyle', label: 'Coiffure', options: [['court', 'Courte'], ['queue', 'Queue de cheval'], ['long', 'Longue'], ['boucles', 'Bouclée'], ['chignons', 'Chignons'], ['carre', 'Au carré'], ['crete', 'Crête'], ['rase', 'Rase']] },
  { id: 'glasses', label: 'Lunettes', options: [['sans', 'Sans'], ['rondes', 'Rondes'], ['carrees', 'Carrées']] },
  { id: 'beard', label: 'Barbe', options: [['sans', 'Sans'], ['moustache', 'Moustache'], ['barbe', 'Barbe']] },
  { id: 'voice', label: 'Voix', options: [['aigue', 'Aiguë'], ['moyenne', 'Moyenne'], ['grave', 'Grave']] },
  { id: 'cap', label: 'Casquette', options: [['1', 'Avec'], ['0', 'Sans']] },
  { id: 'hair', label: 'Cheveux', colors: ['#1c1412', '#4a2a18', '#6a3d22', '#a8662c', '#e3b454', '#8a2f1a', '#d9d9de', '#e2589a', '#3f7fd8'] },
  { id: 'skin', label: 'Peau', colors: ['#f8d9c0', '#f2c6a0', '#e9b48c', '#c98d66', '#a66e48', '#8d5a3a', '#6a4028'] },
  { id: 'eyes', label: 'Yeux', colors: ['#3f7fc4', '#4a8a4f', '#5a3418', '#8a7440', '#6a5acd', '#3a3636'] },
  { id: 'shirt', label: 'Haut', colors: ['#f2b42c', '#e2475f', '#3f9bd8', '#7c5cd6', '#22b39a', '#ff7a45', '#f4f1ea', '#2b2f45', '#ff7ab8'] },
  { id: 'pants', label: 'Pantalon', colors: ['#2a6f86', '#35456b', '#2b2b33', '#7a5a3a', '#c0405a', '#4f7a3a', '#d8cdb8'] },
  { id: 'capColor', label: 'Couleur de la casquette', colors: ['#12a89a', '#e2475f', '#3f7fd8', '#f2b42c', '#7c5cd6', '#2b2b33'] },
  { id: 'shoes', label: 'Chaussures et sac', colors: ['#e2475f', '#3f7fd8', '#2b2b33', '#f4f1ea', '#22b39a', '#f2b42c', '#7c5cd6', '#ff7ab8'] },
];

export class Wardrobe {
  constructor(walk, { store, recall, unlock }) {
    this.walk = walk;
    this.key = 'look'; // « look2 » pour le second joueur
    this.store = store;
    this.recall = recall;
    this.open = false;
    this.look = this.saved('look', 0);
    walk.hero.restyle(this.look);

    const box = $('wardrobe');
    const row = (label) => {
      const set = document.createElement('div');
      set.className = 'set';
      const title = document.createElement('span');
      title.textContent = label;
      const group = document.createElement('div');
      group.className = 'seg';
      set.append(title, group);
      box.append(set);
      return group;
    };
    const button = (group, text, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.addEventListener('click', () => { unlock(); onClick(); b.blur(); });
      group.append(b);
      return b;
    };
    const models = row('Personnages tout prêts');
    this.firstButton = null;
    for (const [name, look] of MODELS) {
      const b = button(models, name, () => this.wear({ ...DEFAULT_LOOK, ...look }));
      this.firstButton ??= b;
    }
    this.marks = [];
    for (const choice of CHOICES) {
      const group = row(choice.label);
      for (const option of choice.options ?? choice.colors.map((c) => [c, ''])) {
        const [value, text] = option;
        const wanted = choice.id === 'cap' ? value === '1' : value;
        const b = button(group, text, () => {
          this.wear({ ...this.look, [choice.id]: wanted });
          // La voix se fait entendre quand on la choisit.
          if (choice.id === 'voice' || choice.id === 'age') sound.voice('salut', pitchOf(this.look));
        });
        if (choice.colors) {
          b.className = 'swatch';
          b.style.background = value;
          b.setAttribute('aria-label', `${choice.label} : couleur ${choice.colors.indexOf(value) + 1}`);
        }
        this.marks.push({ b, id: choice.id, wanted });
      }
    }
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'chip';
    done.textContent = 'Terminé';
    done.addEventListener('click', () => this.toggle(false));
    box.append(done);
    this.mark();
  }

  // L'allure enregistrée, ou à défaut l'un des personnages tout prêts.
  saved(key, model) {
    let saved = null;
    try { saved = JSON.parse(this.recall(key)); } catch { /* rien d'enregistré */ }
    return { ...DEFAULT_LOOK, ...(saved ?? MODELS[model][1]) };
  }

  wear(look) {
    this.look = look;
    this.walk.hero.restyle(look);
    this.store(this.key, JSON.stringify(look));
    this.mark();
  }

  mark() {
    for (const { b, id, wanted } of this.marks) b.setAttribute('aria-pressed', String(this.look[id] === wanted));
  }

  toggle(on = !this.open, who = null) {
    if (on === this.open) return;
    this.open = on;
    document.body.classList.toggle('dressing', on);
    // « who » : le joueur qui se change (le premier par défaut).
    if (on && who) {
      this.walk = who.walk;
      this.key = who.key;
      this.look = { ...(who.walk.hero.base ?? who.walk.hero.rider.look) };
      this.mark();
    }
    const walk = this.walk;
    if (on) {
      if (walk.lookingUp) walk.lookUp(); // on baisse les yeux avant de se regarder
      walk.posing = { angle: walk.facing, aspect: innerWidth / innerHeight };
      this.travel = walk.hero.id;
      walk.hero.set('walk'); // on descend du véhicule le temps de se changer
    } else {
      walk.facing = walk.posing.angle;
      walk.posing = null;
      walk.hero.set(this.travel);
    }
    $('dress').setAttribute('aria-pressed', String(on));
  }

  first() { return this.firstButton; }
}
