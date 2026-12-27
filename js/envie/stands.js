// Les stands qui font revenir : médailles (170), tournoi de cinq stands (171), peluches géantes (162)
// et une difficulté qui suit le joueur (188). Les jeux à deux en même temps sont dans stands/duels.js.
import { GAMES } from '../stands/index.js';
import { PLUSH_KINDS, PLUSH_NAMES } from '../stands/kit.js';
import { sound } from '../audio.js';
import { node, gauge } from './outils.js';

// Bronze, argent, or.
export const MEDALS = {
  chamboule: [500, 800, 1000], bowling: [15, 25, 35], basket: [800, 2000, 3600], anneaux: [100, 300, 600], canards: [600, 1200, 1800],
  carabine: [300, 550, 800], marteau: [1200, 1900, 2500], flechettes: [400, 700, 1100], taupes: [900, 1600, 2400], pince: [1000, 2000, 3000],
  duel: [900, 1600, 2400], chevaux: [800, 1300, 1800], bataille: [300, 600, 900],
};
const NAMES = ['', 'bronze', 'argent', 'or'];
const WHITE = ['#ffd23f', '#eef6ff', '#ff7ab8', '#6a4cc0'];

export class DefisStands {
  constructor(envie) {
    this.envie = envie;
    this.tour = null;
    const { stands } = envie.game;
    const finish = stands.finish.bind(stands);
    stands.finish = (game, message, prize) => {
      finish(game, message, prize);
      if (!stands.custom) this.finished(game, prize);
    };
    const again = stands.again.bind(stands);
    stands.again = () => {
      const next = this.tour?.next;
      if (next === undefined || next === null) return again();
      this.tour.next = null;
      stands.select(next);
    };
    stands.againLabel = () => (this.tour?.next != null ? 'Manche suivante' : null);
    stands.duel = (won, human) => {
      if (won && !human) this.envie.add('duels');
    };
  }

  get data() { return this.envie.data; }
  medal(id) { return this.data.medals?.[id] ?? 0; }

  finished(game, prize) {
    const { stands } = this.envie.game;
    const id = game.id;
    this.envie.add('stands');
    const got = (MEDALS[id] ?? []).filter((n) => game.score * (game.share ?? 1) >= n).length;
    if (got > this.medal(id)) {
      (this.data.medals ??= {})[id] = got;
      this.envie.add('médailles');
      if (got === 3) this.envie.add('ors');
      this.envie.announce(`Médaille ${got === 3 ? 'd’or' : `de ${NAMES[got]}`} : ${stands.def.name} !`, true);
    }
    // 162. Cinq victoires : une peluche géante.
    if (prize) {
      this.envie.add('lots');
      this.data.wins = (this.data.wins ?? 0) + 1;
      if (this.data.wins % 5 === 0) this.giant();
    }
    if (this.data.adapt !== false) this.adapt(id, got);
    this.step(game);
    this.envie.touch();
  }

  giant() {
    const { stands } = this.envie.game;
    const kind = PLUSH_KINDS[Math.floor(Math.random() * PLUSH_KINDS.length)];
    stands.keep(kind, WHITE[Math.floor(Math.random() * WHITE.length)], true);
    stands.prizes[stands.prizes.length - 1].giant = true;
    stands.store('peluches', JSON.stringify(stands.prizes));
    this.envie.monde.refreshRoom();
    this.envie.announce(`Cinq victoires : ${PLUSH_NAMES[kind]} géant rejoint votre chambre des trophées !`, true);
  }

  // 188. Deux belles parties et le stand se corse ; trois manquées et il se radoucit.
  adapt(id, got) {
    const { stands } = this.envie.game;
    const streak = ((this.data.streak ??= {})[id] ??= { up: 0, down: 0 });
    streak.up = got >= 2 ? streak.up + 1 : 0;
    streak.down = got === 0 ? streak.down + 1 : 0;
    const level = stands.levels[id] ?? 0;
    if (level > 2) return; // « très facile » et « expert » sont un choix : on ne le change pas
    const next = streak.up >= 2 && level < 2 ? level + 1 : streak.down >= 3 && level > 0 ? level - 1 : level;
    if (next === level) return;
    streak.up = streak.down = 0;
    stands.levels[id] = next;
    stands.store('niveaux', JSON.stringify(stands.levels));
    this.envie.announce(next > level ? `Vous progressez : au prochain essai, niveau ${['facile', 'moyen', 'difficile'][next]}.` : `On adoucit un peu : niveau ${['facile', 'moyen', 'difficile'][next]}.`);
  }

  // ---------- 171. Le tournoi ----------
  start() {
    const pool = GAMES.map((g, i) => ({ g, i })).filter(({ g }) => !g.together);
    const list = [];
    while (list.length < 5) list.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].i);
    this.tour = { list, at: 0, scores: [], next: null };
    this.play(list[0]);
    this.envie.game.toast('Tournoi : cinq stands, un seul score. Manche 1 sur 5.');
  }

  step(game) {
    const tour = this.tour;
    if (!tour || GAMES[tour.list[tour.at]].id !== game.id) return;
    const { stands } = this.envie.game;
    const points = Math.round(Math.min(1.2, (game.score * (game.share ?? 1)) / MEDALS[game.id][2]) * 100);
    tour.scores.push([GAMES[tour.list[tour.at]].name, points]);
    tour.at++;
    if (tour.at < tour.list.length) {
      tour.next = tour.list[tour.at];
      stands.say(`Tournoi : ${points} points. Appuyez sur « Rejouer » pour la manche ${tour.at + 1} : ${GAMES[tour.next].name}.`);
      return;
    }
    const total = tour.scores.reduce((sum, [, p]) => sum + p, 0);
    const best = total > (this.data.tourBest ?? 0);
    if (best) this.data.tourBest = total;
    this.tour = null;
    this.envie.add('tournois');
    this.envie.give(Math.round(total / 10));
    if (best) this.envie.record(`Nouveau record du tournoi : ${total} points !`);
    else {
      sound.cheer();
      this.envie.announce(`Tournoi terminé : ${total} points.`, true);
    }
    this.envie.game.wait(1800, () => this.results(tour.scores, total));
  }

  results(scores, total) {
    const box = node('div', 'envie-liste');
    for (const [name, points] of scores) box.append(gauge(name, points, 120));
    this.envie.show('Résultat du tournoi', `${total} points. Votre record : ${this.data.tourBest} points.`, [
      { label: 'Un autre tournoi', sub: 'Cinq stands au hasard', run: () => this.start() },
      this.envie.back(() => this.home()),
    ], box);
  }

  play(index) {
    const { app, setMode, stands } = this.envie.game;
    this.envie.close();
    app.rideFrom = app.mode === 'walk' ? 'walk' : app.rideFrom;
    stands.index = index;
    if (app.mode === 'stands') stands.select(index);
    else setMode('stands');
  }

  // ---------- L'écran ----------
  home() {
    const box = node('div', 'envie-liste');
    GAMES.forEach((g) => {
      const m = this.medal(g.id);
      box.append(node('p', 'note', `${g.name} : ${m ? `médaille ${m === 3 ? 'd’or' : `de ${NAMES[m]}`}` : 'pas encore de médaille'} (bronze ${MEDALS[g.id][0]}, or ${MEDALS[g.id][2]})`));
    });
    const together = GAMES.map((g, i) => ({ g, i })).filter(({ g }) => g.together);
    this.envie.show('Défis des stands', this.data.tourBest ? `Record du tournoi : ${this.data.tourBest} points.` : 'Décrochez les médailles d’or.', [
      { label: 'Tournoi de cinq stands', sub: 'Un score unique', run: () => this.start() },
      ...together.map(({ g, i }) => ({ label: g.name, sub: 'À deux en même temps, ou contre Marcel', run: () => this.play(i) })),
      { label: this.data.adapt === false ? 'Difficulté adaptée : non' : 'Difficulté adaptée : oui', sub: 'Le niveau suit vos résultats', pressed: this.data.adapt !== false, run: () => { this.data.adapt = this.data.adapt === false; this.envie.touch(); this.home(); } },
      this.envie.back(),
    ], box);
  }
}
