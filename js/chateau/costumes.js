// La boutique de costumes (proposition 9) : on se déguise de la tête aux pieds, et l'on garde tout sur soi.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, cyl, put, group, board } from '../park/kit.js';
import { Passenger } from '../boats/passenger.js';
import { cue } from '../hiver/commun.js';
import { outfit, wearAll } from '../hiver/tenue.js';
import { COSTUMES, TEINTES, CAPES, OBJETS, deguiser } from '../deguisements.js';
import { C, attraction, survol, wipe, repose, oeil } from './lieu.js';

const AT = [-19.6, 15.4], LOOK = 2.4; // le client, devant le miroir
const PIECES = [['costume', 'Costume', COSTUMES], ['teinte', 'Couleurs', TEINTES], ['cape', 'Cape', CAPES], ['objet', 'À la main', OBJETS]];
const ALLURE = [['Très lent', 1.7], ['Tranquille', 1.3], ['Normal', 1], ['Pressé', 0.75], ['Éclair', 0.55]];
const COMBIEN = [['3 clients', 3], ['4 clients', 4], ['5 clients', 5], ['7 clients', 7], ['10 clients', 10]];

export function costumes(ctx) {
  const set = {}, any = (l, from = 0) => from + Math.floor(Math.random() * (l.length - from));
  const wood = paint('#8a5a34', { rough: 0.9 });
  // Deux mannequins et une penderie, à côté de l'étal des étoffes.
  const mannequin = (x, z, ry, o) => { const g = group(ctx.live, x, 0, z, ry), m = new Passenger(); put(g, cyl(0.42, 0.48, 0.16, 20), wood, [0, 0.08, 0]); m.sitOn(g, { skin: '#e8d3b4', hair: '#e8d3b4', hairStyle: 'rase', shirt: '#e8d3b4', trim: '#e8d3b4', pants: '#d8c0a0', shoes: '#8a5a34', eyes: '#6a4427' }, 'stand'); m.group.position.y = 0.16; const list = []; const habit = (q) => { list.splice(0).forEach((n) => n.removeFromParent()); deguiser(m.body, q, (os, n) => { applyStyle(n); os.add(n); list.push(n); }); }; habit(o); applyStyle(g); return { g, m, habit }; };
  const dolls = [mannequin(-25.4, 18.6, 2.2, { costume: 2, teinte: 3, cape: 3, objet: 3 }), mannequin(-23.6, 20.6, 2.5, { costume: 1, teinte: 1, cape: 2, objet: 1 })];
  for (const [x, z] of [[-25.4, 18.6], [-23.6, 20.6]]) ctx.solid(x, z, { r: 0.55 });
  { const sign = board('Costumes', '#8b4fc4', 2.8, 0.66); sign.position.set(-24.9, 3, 20.2); sign.rotation.y = 2.35; ctx.live.add(sign); put(ctx.still, cyl(0.06, 0.08, 2.7, 8), wood, [-25, 1.35, 20.3]); ctx.solid(-25, 20.3, { r: 0.2 }); }
  ctx.updaters.push((dt, time) => dolls.forEach((d, i) => { d.g.rotation.y = 2.3 + Math.sin(time * 0.5 + i * 2) * 0.5; d.m.update(time); }));
  const enfile = (p, o) => { Object.assign(outfit(p.n), o); wearAll(ctx.park, p); };
  const hasard = () => ({ costume: any(COSTUMES, 1), teinte: any(TEINTES), cape: any(CAPES), objet: any(OBJETS) });

  const DEFS = { memoire: ['La commande du roi', 'Regardez bien la tenue demandée, puis retrouvez-la de mémoire'], vite: ['Les clients pressés', 'Habillez tous les clients comme le modèle, le plus vite possible'] };
  const defi = (mode) => ({
    id: `costume-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: 'Valider', freeze: true, low: mode === 'vite', rule: DEFS[mode][1],
    buttons: [{ key: 'a', label: 'Valider' }, { key: 'y', label: 'Revoir le modèle' }], arrows: { left: 'Choix précédent', right: 'Choix suivant', up: 'Ligne au-dessus', down: 'Ligne au-dessous' },
    result: (run) => (mode === 'vite' ? `Temps : ${String(run.score).replace('.', ',')} s` : `Détails justes : ${run.score}`),
    start(run) {
      const g = group(ctx.live), s = (run.s = { g, eye: oeil(run.p, 44, 7), round: 0, line: 0, mine: [1, 0, 0, 0], t: 0, done: 0 });
      // Le modèle à gauche, l'élève à droite, devant les étoffes.
      s.model = mannequin(-15.2, 18.9, 2.7, {}); s.mine3d = mannequin(-16.9, 18.1, 2.7, {}); g.add(s.model.g, s.mine3d.g);
      s.eye.view.pos.set(C.x - 13.5, 2.05, C.z + 13.2); s.eye.view.target.set(C.x - 16.05, 1.02, C.z + 18.5);
      s.box = document.createElement('ul'); s.box.className = 'traits'; run.stage.append(s.box);
      suivant(run, mode);
    },
    dir(run, way) { const s = run.s; if (s.done > 0) return; if (way === 'up' || way === 'down') s.line = (s.line + (way === 'up' ? 3 : 1)) % 4; else { const n = PIECES[s.line][2].length; s.mine[s.line] = (s.mine[s.line] + (way === 'left' ? n - 1 : 1)) % n; if (s.line === 0 && !s.mine[0]) s.mine[0] = way === 'left' ? n - 1 : 1; s.mine3d.habit(of(s.mine)); } sound.click(1); tableau(run); },
    action(run) { valider(run, mode); },
    button(run, key) { const s = run.s; if (key === 'y' && mode === 'memoire' && s.hidden && !s.done) { s.look = 1.6; run.lives--; run.flash(); if (run.lives <= 0) run.end(false, 'Le roi attend toujours sa tenue.'); } },
    update(run, dt) {
      const s = run.s; s.model.m.update(run.time); s.mine3d.m.update(run.time);
      if (mode === 'vite' && !s.done) s.t += dt;
      if (s.look > 0) { s.look -= dt; s.model.g.visible = true; if (s.look <= 0) { s.hidden = true; s.model.g.visible = false; cue(run, 'À vous ! Haut et bas : la ligne. Gauche et droite : le choix.'); } }
      if (s.done > 0 && (s.done -= dt) <= 0) { s.done = 0; if (s.round >= total(mode)) return void run.end(mode === 'vite' || run.score >= s.round * 4 * 0.6, mode === 'vite' ? 'Tous les clients sont ravis !' : run.score >= s.round * 4 * 0.6 ? 'Le roi est enchanté !' : 'Le roi part en chemise de nuit…'); suivant(run, mode); }
      s.mine3d.g.rotation.y = 2.7 + Math.sin(run.time * 1.3) * 0.25;
      run.status(mode === 'vite' ? `Client ${Math.min(s.round, total(mode))} sur ${total(mode)}` : `Tenue ${Math.min(s.round, total(mode))} sur ${total(mode)}`, mode === 'vite' ? `${s.t.toFixed(1).replace('.', ',')} s` : `Détails justes : ${run.score}`);
    },
    stop(run) { const s = run.s; if (!s) return; s.eye.rendre(); wipe(s.g); repose(run.p, AT[0], AT[1], 2.35); },
  });
  const total = (mode) => (mode === 'vite' ? set.opt('combien') : 4), of = ([costume, teinte, cape, objet]) => ({ costume, teinte, cape, objet });
  function suivant(run, mode) {
    const s = run.s; s.round++; s.goal = PIECES.map(([, , l], i) => Math.floor(run.random() * (l.length - (i ? 0 : 1))) + (i ? 0 : 1)); s.mine = [1 + (s.goal[0] % (COSTUMES.length - 1)), (s.goal[1] + 3) % TEINTES.length, 0, 0]; s.line = 0;
    s.model.habit(of(s.goal)); s.mine3d.habit(of(s.mine)); s.model.g.visible = true; s.hidden = false; s.look = mode === 'memoire' ? 4.5 * set.opt('allure') : 0; if (mode === 'memoire') run.lives ??= 4;
    cue(run, mode === 'memoire' ? 'Retenez-la bien…' : 'Copiez la tenue du mannequin de gauche.'); tableau(run);
  }
  function tableau(run) { const s = run.s; s.box.replaceChildren(...PIECES.map(([, title, l], i) => { const row = document.createElement('li'); row.className = i === s.line ? 'on' : ''; const a = document.createElement('span'), b = document.createElement('b'); a.textContent = title; b.textContent = l[s.mine[i]][0]; row.append(a, b); return row; })); }
  function valider(run, mode) {
    const s = run.s; if (s.done > 0 || s.look > 0) return;
    const good = s.goal.filter((v, i) => v === s.mine[i]).length; s.model.g.visible = true;
    if (mode === 'vite' && good < 4) { s.t += 3; run.flash(); sound.boing(); cue(run, `Il reste ${4 - good} différence(s) : trois secondes de pénalité.`); return; }
    run.score = mode === 'vite' ? Math.round(s.t * 10) / 10 : run.score + good; s.done = mode === 'vite' ? 0.7 : 1.9; sound[good === 4 ? 'star' : 'pop'](); cue(run, good === 4 ? 'Parfait, tout y est !' : `${good} détails justes sur 4.`);
    if (good === 4) ctx.confetti.burst(new THREE.Vector3(C.x - 22, 2.4, C.z + 14), 50, 6, 0.5, '#ffd23f');
  }
  Object.assign(set, attraction(ctx, {
    id: 'costumes', name: 'La boutique de costumes', at: [AT[0], AT[1], 1.9], label: 'Essayer un costume', verb: 'S’habiller',
    settings: [...PIECES, ['allure', 'Temps pour regarder', ALLURE, 2], ['combien', 'Clients', COMBIEN]], defis: ['memoire', 'vite'].map(defi),
    lire: (key, p) => (key in outfit(p.n) ? outfit(p.n)[key] : undefined),
    onSet(key, v, chosen, p) { if (key in outfit(p.n)) { enfile(p, { [key]: chosen[key] }); sound.note(5 + (chosen[key] % 7), 0.12); } },
    gestes: () => ({ up: { label: 'Un costume au hasard', run: (p) => { const o = hasard(); enfile(p, o); sound.star(); ctx.confetti.burst(p.walk.pos.clone().setY(1.6), 40, 5, 0.5, '#ff7ab8'); ctx.say(`${COSTUMES[o.costume][0]}, ${TEINTES[o.teinte][0].toLowerCase()} !`); } }, down: { label: 'Reprendre vos vêtements', run: (p) => { enfile(p, { costume: 0, cape: 0, objet: 0, masque: 0 }); sound.pop(); ctx.say('Vous voilà de nouveau vous-même.'); } } }),
    apercu: miroir(ctx, () => ({})),
  }));
  ctx.costumes = { set, hasard, enfile };
  return set;
}
// L'aperçu tourne autour du joueur lui-même : c'est lui que l'on habille.
export function miroir(ctx, more) {
  let who = null;
  const a = survol(ctx, { around: (key) => { const w = who.walk, q = more(key); return { x: w.pos.x, y: 1.12, z: w.pos.z, far: LOOK + 0.5, high: 0.35, from: key === 'cape' ? w.facing + 2.6 : w.facing, span: 0.8, ...q }; } });
  return { ...a, open(p) { who = p; a.open(p); } };
}

const any = (l) => l[Math.floor(Math.random() * l.length)];
