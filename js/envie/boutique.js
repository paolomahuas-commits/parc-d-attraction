// La boutique (154) : tenues (196), véhicules rares (197), effets, compagnons (163, 198) et
// agrandissements du parc (180). On n'y paie qu'en jetons gagnés en jouant.
import { OUTFITS, VEHICLES, EFFECTS, PARCELS, TROPHIES } from './catalogue.js';
import { node } from './outils.js';
import { PLOT } from './monde.js';
import { sound } from '../audio.js';

export class Boutique {
  constructor(envie) {
    this.envie = envie;
  }

  // Un article : payé une fois, puis utilisé quand on veut.
  item(key, name, price, use, usedLabel, owned = this.envie.owns(key)) {
    if (owned) return { label: name, sub: usedLabel, run: use };
    return { label: name, sub: `${price} jetons`, disabled: this.envie.jetons < price, run: () => this.buy(key, name, price, use) };
  }

  buy(key, name, price, then) {
    if (!this.envie.spend(price)) return;
    this.envie.own(key, `Acheté : ${name} !`);
    sound.star();
    if (key.startsWith('parc:')) {
      this.envie.monde.addParcel(key.slice(5));
      this.envie.announce(`${name} s’installe dans votre parcelle.`);
    }
    then?.();
  }

  header() {
    return node('p', 'note', `Vous avez ${this.envie.jetons} jetons. Chaque activité en rapporte ; la variété les multiplie.`);
  }
  open(title, items) {
    this.envie.show(title, '', [...items, this.envie.back(() => this.home())], this.header());
  }

  home() {
    this.envie.show('Boutique', 'Tout s’achète avec les jetons du parc, jamais avec de l’argent.', [
      { label: 'Tenues', sub: 'À acheter, ou à gagner par un exploit', run: () => this.outfits() },
      { label: 'Véhicules rares', sub: 'Tapis volant et jetpack', run: () => this.vehicles() },
      { label: 'Effets', sub: 'Une traînée derrière vous', run: () => this.effects() },
      { label: 'Compagnons', sub: 'Peluche des manèges et animal', run: () => this.envie.compagnons.home() },
      { label: 'Agrandir le parc', sub: 'Votre parcelle', run: () => this.parcels() },
      { label: 'Chapeaux et affiches', sub: 'La boutique de la fête', run: () => { this.envie.close(); this.envie.game.fete().shop(); } },
      this.envie.back(),
    ], this.header());
  }

  outfits() {
    const items = Object.entries(OUTFITS).map(([id, o]) => {
      const key = `tenue:${id}`;
      const wear = () => this.wear(id);
      if (o.feat && !this.envie.owns(key)) {
        const feat = TROPHIES.find((t) => t.id === o.feat);
        return { label: o.name, sub: `À gagner : ${feat.what.toLowerCase()}`, disabled: true };
      }
      return this.item(key, o.name, o.price, wear, 'Porter');
    });
    this.open('Tenues', items);
  }
  wear(id) {
    const { wardrobe, walk, toast } = this.envie.game;
    const o = OUTFITS[id];
    wardrobe.wear({ ...(walk.hero.base ?? wardrobe.look), ...o.look });
    this.envie.equip('tenue', id);
    toast(`${o.name} : vous voilà habillé !`);
    this.envie.close();
  }

  vehicles() {
    this.open('Véhicules rares', Object.entries(VEHICLES).map(([id, v]) => this.item(`véhicule:${id}`, v.name, v.price, () => this.ride(id), 'Monter')));
  }
  ride(id) {
    const { app, players, pickTravel, setMode, toast } = this.envie.game;
    this.envie.close();
    if (app.mode !== 'walk') setMode('walk');
    if (players[0].guest.riding) return toast('Descendez d’abord du manège.');
    pickTravel(players[0], id);
    toast('Maintenez le bouton de saut pour vous envoler, relâchez pour redescendre.');
  }

  effects() {
    const current = this.envie.data.equip.effet;
    this.open('Effets', Object.entries(EFFECTS).map(([id, e]) => {
      const on = current === id;
      return this.item(`effet:${id}`, e.name, e.price, () => { this.envie.equip('effet', on ? null : id); this.effects(); }, on ? 'Active : appuyer pour l’arrêter' : 'L’activer');
    }));
  }

  parcels() {
    const items = Object.entries(PARCELS).map(([id, p]) => this.item(`parc:${id}`, p.name, p.price, () => { this.parcels(); this.envie.game.toast(`${p.name} vous attend dans votre parcelle.`); }, 'Installé dans votre parcelle'));
    items.push({ label: 'Aller voir ma parcelle', sub: 'S’y rendre tout de suite', run: () => this.visitPlot() });
    this.open('Agrandir le parc', items);
  }
  visitPlot() {
    const { goPlace } = this.envie.game;
    this.envie.close();
    goPlace(PLOT[0], PLOT[1] + 13, 'Votre parcelle');
  }
}
