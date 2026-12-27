// Le parc des pistes dans la croix : sa monture, son casque et sa traînée, deux gestes et trois défis.
import { THREE, mat, applyStyle } from '../core.js';
import { Particles } from '../effects.js';
import { paint, put, group } from '../park/kit.js';
import { sound } from '../audio.js';
import { copy, squat, seconds } from '../fete/epreuves.js';

const HELMETS = [null, { name: 'rouge', color: '#e2475f' }, { name: 'bleu', color: '#3f7fd8' }, { name: 'doré', color: '#ffc531' }, { name: 'vert', color: '#2fbf6a' }, { name: 'rose', color: '#ff5d97' }];
const TRAILS = ['sans', 'étincelles', 'arc-en-ciel', 'flammes', 'flocons'];
const RAINBOW = ['#ff4a5a', '#ff9a2a', '#ffd23a', '#4ae07a', '#3f9fff', '#b06aff'];

// « game » : scene, courses, travels(p), pistes() (les courses), players.
export function pistesPlace(game) {
  const { scene, courses, travels, pistes, players } = game;
  const looks = new Map(); // promeneur → { casque, trainee }
  const look = (walk) => looks.get(walk) ?? looks.set(walk, { helmet: 0, trail: 0, mesh: null }).get(walk);
  const sparks = new Particles(scene, { capacity: 400, size: 0.26, additive: true, gravity: 1, drag: 1.5 });

  const helmet = (walk, i) => {
    const own = look(walk);
    own.helmet = i;
    own.mesh?.removeFromParent();
    own.mesh = null;
    const neck = walk.hero.rider?.neck;
    if (!i || !neck) return;
    const g = group(neck);
    const shell = paint(HELMETS[i].color, { rough: 0.3, metal: 0.3 });
    put(g, new THREE.SphereGeometry(0.2, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), shell, [0, 0.2, -0.01], [-0.2, 0, 0]);
    put(g, new THREE.BoxGeometry(0.2, 0.02, 0.09), shell, [0, 0.21, 0.19]);
    put(g, new THREE.BoxGeometry(0.03, 0.03, 0.34), mat('#ffffff'), [0, 0.395, -0.03], [-0.15, 0, 0]);
    applyStyle(g);
    own.mesh = g;
  };

  const grab = (walk) => {
    if (!walk.onGround) return;
    walk.vy = 9.6;
    walk.airDone = true;
    squat(walk, 0.75);
    walk.reward?.('Grab', 120);
    sound.hiss(0.3, { freq: 900, to: 2400, gain: 0.14 });
  };
  const crouch = (walk) => {
    squat(walk, 1.8);
    // Ramassé sur soi, on file un peu plus vite.
    walk.speed *= 1.18;
    walk.vel.multiplyScalar(1.18);
  };

  const ARROWS = [{ way: 'left', arrow: '◀', slot: 0 }, { way: 'up', arrow: '▲', slot: 1 }, { way: 'right', arrow: '▶', slot: 2 }];
  const moves = ARROWS.map((m) => ({ ...m, label: m.arrow }));
  const defis = () => [
    {
      id: 'course', name: 'La course contre les trois', kind: 'monde', verb: 'Sauter', low: true,
      rule: 'Un tour complet de la piste la plus proche, contre Zoé, Marcel et Paco. Arrivez en tête.',
      result: (run) => `Temps : ${seconds(run.score)}`,
      start(run) {
        const race = pistes();
        // À deux, une seule course : le second rejoint celle qui vient de partir.
        if (!run.drives && run.shared.race) return void (run.race = run.shared.race);
        const at = run.p.walk.pos;
        const far = (track) => Math.min(...track.samples.map((q) => (q.x - at.x) ** 2 + (q.z - at.z) ** 2));
        let best = 0;
        race.tracks.forEach((track, i) => { if (far(track) < far(race.tracks[best])) best = i; });
        race.start(best, run.match?.players);
        run.race = run.shared.race = race.race;
      },
      action(run) { run.p.padJump = true; },
      update(run) {
        const race = run.race, live = pistes().race;
        const mine = race?.places.get(run.p.walk);
        if (!race || (live !== race && !mine)) return run.end(false, 'Course abandonnée');
        run.status(race.wait > 0.6 ? 'Attention…' : race.track.def.name, race.wait > 0.6 ? '' : seconds(race.t));
        if (mine) {
          run.score = Math.round(mine.t * 10) / 10;
          run.end(mine.rank === 1, mine.rank === 1 ? 'Première place !' : `Arrivée ${mine.rank}e sur ${race.rivals.length + race.walks.length}`);
        }
      },
      stop(run) { if (run.alone && run.race && !run.race.over && pistes().race === run.race) pistes().stop(); },
    },
    copy({
      id: 'figures', name: 'Les figures imposées', rounds: 8, window: 2.6,
      rule: 'Une figure s’affiche : faites-la avec la flèche indiquée, avant qu’elle ne disparaisse. Trois erreurs au plus.',
      moves,
      start: (run) => moves.forEach((m) => { m.label = `${m.arrow} ${run.p.walk.hero.actions?.[m.slot]?.name ?? 'Figure'}`; }),
      hit: (run, move) => run.p.walk.perform(move.slot),
    }),
    {
      id: 'saut', name: 'Le saut le plus long', kind: 'monde', verb: 'Sauter',
      rule: 'Prenez de l’élan en courant ou sur une monture, puis sautez. Trois essais, le plus long compte : six mètres pour gagner.',
      result: (run) => `Plus long saut : ${String(run.score).replace('.', ',')} m`,
      start(run) {
        run.jumps = 0;
        run.from = null;
        run.ground = true;
        // La voiturette ne saute pas : on l'échange le temps du défi.
        const walk = run.p.walk;
        run.parked = walk.hero.id === 'auto';
        if (run.parked) walk.wear('walk'), helmet(walk, look(walk).helmet);
      },
      stop(run) {
        const walk = run.p.walk;
        if (run.parked && walk.onGround) walk.wear('auto'), helmet(walk, look(walk).helmet);
        run.parked = false;
      },
      action(run) { run.p.padJump = true; },
      update(run) {
        const walk = run.p.walk;
        if (run.ground && !walk.onGround) run.from = walk.pos.clone();
        if (walk.onGround && run.from) {
          const far = Math.hypot(walk.pos.x - run.from.x, walk.pos.z - run.from.z);
          run.from = null;
          // Un sautillement sur place ne compte pas.
          if (far > 1) {
            run.jumps++;
            const metres = Math.round(far * 10) / 10;
            if (metres > run.score) run.score = metres;
            sound.note(5 + Math.min(12, Math.round(far)), 0.16);
          }
        }
        run.ground = walk.onGround;
        run.status(`Meilleur ${String(run.score).replace('.', ',')} m`, `Essai ${Math.min(3, run.jumps + 1)} / 3`);
        if (run.jumps >= 3) run.end(run.score >= 6, run.score >= 6 ? 'Quel envol !' : 'Il fallait plus d’élan');
      },
    },
  ];

  const settings = (p) => {
    const walk = p.walk, own = look(walk), list = travels(p);
    return [
      { id: 'monture', title: 'Monture', names: list.map((t) => t.name), at: Math.max(0, list.findIndex((t) => t.id === walk.hero.id)), set: (i) => { if (walk.onGround && !walk.stance) walk.wear(list[i].id), helmet(walk, own.helmet); } },
      { id: 'casque', title: 'Casque', names: HELMETS.map((h) => h?.name ?? 'sans'), at: own.helmet, set: (i) => helmet(walk, i) },
      { id: 'trainee', title: 'Traînée', names: TRAILS, at: own.trail, set: (i) => { own.trail = i; } },
    ];
  };

  let hue = 0;
  return {
    zone(p) {
      if (p.walk.course !== courses || p.guest.riding) return null;
      return {
        place: {
          id: 'pistes', name: 'Le parc des pistes', settings: settings(p), defis: defis(),
          extras: courses.tracks.map((track, i) => ({ label: `Course : ${track.def.name}`, run: () => { if (p === players[0]) pistes().start(i); } })),
          gestes: { up: { label: 'Attraper la planche', run: () => grab(p.walk) }, down: { label: 'S’accroupir', run: () => crouch(p.walk) } },
        },
      };
    },
    update(dt) {
      sparks.update(dt);
      hue += dt * 9;
      for (const [walk, own] of looks) {
        if (!own.trail || walk.course !== courses || Math.hypot(walk.vel.x, walk.vel.z) < 2) continue;
        const color = own.trail === 2 ? RAINBOW[Math.floor(hue) % 6] : own.trail === 3 ? (Math.random() < 0.5 ? '#ff5a1f' : '#ffb020') : own.trail === 4 ? (Math.random() < 0.5 ? '#ffffff' : '#9fdcff') : '#ffd86a';
        for (let k = 0; k < 2; k++) sparks.emit(new THREE.Vector3(walk.pos.x + (Math.random() - 0.5) * 0.4, walk.pos.y + 0.15 + Math.random() * 0.3, walk.pos.z + (Math.random() - 0.5) * 0.4), new THREE.Vector3((Math.random() - 0.5) * 0.6, 0.5, (Math.random() - 0.5) * 0.6), color, 0.7);
      }
    },
  };
}
