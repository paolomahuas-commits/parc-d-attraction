// Les défis : trois par attraction, choisis sur de grandes cartes, avec un bandeau pendant l'épreuve.
// Sept façons de jouer : saisir au passage, esquiver, viser, s'arrêter au bon moment, faire la course
// en rythme, réagir le premier (le dernier est éliminé) et retenir une suite. La huitième, « monde »,
// laisse l'attraction fixer ses propres règles sur sa piste.
import { THREE } from '../core.js';
import { sound } from '../audio.js';
import { prop } from './defis-objets.js';

// Un hasard que l'on peut rejouer : à deux, chacun affronte exactement la même épreuve.
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = THREE.MathUtils.clamp;
const at = new THREE.Vector3(), to = new THREE.Vector3(), dir = new THREE.Vector3(), turned = new THREE.Quaternion(), screen = new THREE.Vector3();
const OPPOSITE = { left: 'right', right: 'left', up: 'down', down: 'up' };
const CUES = { left: '← Penchez à gauche', right: 'Penchez à droite →', down: '↓ Baissez-vous', up: '↑ Redressez-vous' };
const ARROWS = { up: '▲', right: '▶', down: '▼', left: '◀' };
const RIVALS = ['Zoé', 'Malo', 'Inès', 'Noé', 'Lila', 'Sacha', 'Yanis', 'Rose'];
const seconds = (s) => `${s.toFixed(1).replace('.', ',')} s`;

const el = (html) => {
  const box = document.createElement('template');
  box.innerHTML = html.trim();
  return box.content.firstElementChild;
};
const write = (node, text) => {
  if (node.textContent !== text) node.textContent = text;
};

// Pose un objet devant la caméra du joueur : il reste visible, où que l'on regarde.
function ahead(thing, cam, x, y, z) {
  thing.position.set(x, y, z).applyMatrix4(cam.matrixWorld);
  thing.quaternion.copy(cam.quaternion);
}

// ---------- Les sept mécaniques ----------
const KINDS = {
  // Les objets arrivent des côtés : on appuie quand ils sont dans le viseur.
  saisir: {
    verb: 'Saisir',
    start(run) {
      run.left = run.def.time ?? 30;
      run.wait = 0.4;
      run.sight.hidden = false;
    },
    update(run, dt, cam) {
      run.left -= dt;
      if (run.left <= 0) return run.end(true, 'Temps écoulé');
      if ((run.wait -= dt) <= 0) {
        run.wait = run.rand(0.75, 1.15);
        const side = run.random() < 0.5 ? -1 : 1, gold = run.random() < 0.16;
        const mesh = prop(run.def.prop, gold ? '#ffd23f' : run.def.colors && run.pick(run.def.colors));
        if (gold) mesh.scale.setScalar(1.3);
        run.add(mesh, { side, gold, t: 0, from: [side * run.rand(3.6, 5.6), run.rand(-0.8, 2), -12], dur: run.rand(1.9, 2.4) });
      }
      let ready = false;
      for (const thing of [...run.things]) {
        thing.t += dt / thing.dur;
        const t = thing.t, [x, y, z] = thing.from;
        if (t <= 1) {
          const k = t * t * (3 - 2 * t);
          ahead(thing.mesh, cam, x * (1 - k), y * (1 - k) - 0.1 * k, z * (1 - k) - 3.2 * k);
        } else ahead(thing.mesh, cam, -thing.side * 3 * (t - 1), -0.1 - 0.8 * (t - 1), -3.2 + 2 * (t - 1));
        thing.mesh.rotateY(Math.sin(run.time * 3 + x) * 0.5);
        if (t > 0.8 && t < 1.14) ready = true;
        if (t > 1.4) run.drop(thing);
      }
      run.sight.classList.toggle('sur', ready);
      run.status(`Score : ${run.score}`, `${Math.ceil(run.left)} s`);
    },
    action(run) {
      const ready = run.things.filter((t) => t.t > 0.8 && t.t < 1.14).sort((a, b) => Math.abs(1 - a.t) - Math.abs(1 - b.t))[0];
      if (!ready) return void sound.tone(180, 0.1, { type: 'square', gain: 0.05 });
      run.score += ready.gold ? 3 : 1;
      run.drop(ready);
      sound.pop();
      sound.note(ready.gold ? 14 : 9, 0.1);
      run.move('saisir');
    },
  },

  // Des obstacles foncent sur vous : penchez-vous du bon côté. Touché trois fois, éliminé.
  esquiver: {
    verb: 'Tenir bon',
    dirs: true,
    start(run) {
      run.left = run.def.time ?? 40;
      run.lives = 3;
      run.wait = 1.2;
      run.stage.append((run.cue = el('<p class="consigne" hidden></p>')));
    },
    update(run, dt, cam) {
      run.left -= dt;
      if (run.left <= 0) return run.end(true, 'Vous avez tenu jusqu’au bout !');
      if (!run.things.length && (run.wait -= dt) <= 0) {
        const from = run.pick(run.def.dirs ?? ['left', 'right', 'up']);
        run.add(prop(run.def.prop), { from, t: 0, dur: Math.max(1.05, 2 - run.score * 0.06), safe: false });
        run.cue.textContent = run.def.cues?.[OPPOSITE[from]] ?? CUES[OPPOSITE[from]];
        run.cue.hidden = false;
        sound.tone(620, 0.12, { type: 'square', gain: 0.06 });
      }
      for (const thing of [...run.things]) {
        thing.t += dt / thing.dur;
        const t = thing.t, k = 1 - Math.min(1, t);
        const x = thing.from === 'left' ? -1 : thing.from === 'right' ? 1 : 0;
        const y = thing.from === 'up' ? 1 : thing.from === 'down' ? -1 : 0;
        const past = Math.max(0, t - 1), away = thing.safe ? past * 7 : 0;
        ahead(thing.mesh, cam, x * (6 * k + away), y * (4 * k + away) + (x ? 0.1 : -0.1), -1.8 - 8 * k + past * 2.5);
        thing.mesh.rotateZ(run.time * 2.4 * (x || 1) * (run.def.spin ?? 1));
        if (t >= 1 && !thing.safe && !thing.hit) {
          thing.hit = true;
          run.lives--;
          run.flash();
          sound.boing();
          run.move('secousse');
          run.drop(thing);
          run.cue.hidden = true;
          run.wait = 1;
          if (run.lives <= 0) return run.end(false, 'Éliminé : touché trois fois');
        } else if (t > 1.35) {
          run.drop(thing);
          run.wait = run.rand(0.35, 0.9);
        }
      }
      run.status(`Esquives : ${run.score}`, `${Math.ceil(run.left)} s`);
    },
    dir(run, way) {
      const thing = run.things.find((t) => !t.safe && !t.hit && t.t > 0.15);
      if (!thing || way !== OPPOSITE[thing.from]) return;
      thing.safe = true;
      run.score++;
      run.cue.hidden = true;
      sound.note(7 + (run.score % 8), 0.1);
      run.move(`penche-${way}`);
    },
  },

  // Des cibles flottent autour du manège : tournez la tête, visez, lancez.
  viser: {
    verb: 'Lancer',
    start(run, cam) {
      run.left = run.def.time ?? 40;
      run.tries = run.def.tries ?? 15;
      run.cool = 0;
      run.shots = [];
      run.sight.hidden = false;
      // Sans siège, les cibles se placent autour du regard du départ.
      cam.getWorldQuaternion((run.base = new THREE.Quaternion()));
      cam.getWorldPosition((run.eye = new THREE.Vector3()));
    },
    update(run, dt, cam) {
      run.left -= dt;
      run.cool -= dt;
      if (run.left <= 0 || (run.tries <= 0 && !run.shots.length)) return run.end(true, run.tries <= 0 ? 'Plus de lancers' : 'Temps écoulé');
      const ride = run.p.guest.riding, seat = ride?.seat;
      if (seat) {
        seat.updateWorldMatrix(true, false);
        seat.getWorldQuaternion(turned);
        run.eye.set(0, ride.eyeHeight ?? 1.38, ride.eyeAhead ?? 0.16).applyMatrix4(seat.matrixWorld);
      } else turned.copy(run.base);
      const gold = run.def.queen;
      while (run.things.length < (run.def.count ?? 3)) {
        const special = gold ? !run.things.some((t) => t.gold) && run.random() < 0.5 : run.random() < 0.16;
        const mesh = prop(run.def.prop, special ? '#ffd23f' : run.def.colors && run.pick(run.def.colors));
        run.scene.add(mesh);
        run.things.push({ mesh, gold: special, az: run.rand(-1.1, 1.1), el: run.rand(-0.04, 0.42), far: run.rand(7.5, 11), age: 0, seed: run.rand(0, 6) });
      }
      cam.getWorldDirection(dir);
      let aimed = null;
      for (const thing of [...run.things]) {
        thing.age += dt;
        // En « bord », le siège regarde vers +z : on inverse pour une cible sans siège.
        const az = thing.az + (seat ? ride.turn ?? 0 : Math.PI) + Math.sin(thing.age * 0.7 + thing.seed) * 0.12;
        at.set(Math.sin(az) * Math.cos(thing.el), Math.sin(thing.el + Math.sin(thing.age + thing.seed) * 0.03), Math.cos(az) * Math.cos(thing.el)).applyQuaternion(turned);
        thing.mesh.position.copy(run.eye).addScaledVector(at, thing.far);
        thing.mesh.quaternion.copy(cam.quaternion);
        thing.mesh.scale.setScalar((thing.gold ? 1.3 : 1.05) * Math.min(1, thing.age * 4) * (thing.gold && run.def.queen ? 0.8 : 1));
        to.copy(thing.mesh.position).sub(cam.position);
        if (to.angleTo(dir) < 0.75 / to.length()) aimed = thing;
        if (thing.age > 9) run.drop(thing);
      }
      run.aimed = aimed;
      run.sight.classList.toggle('sur', Boolean(aimed));
      for (const shot of [...run.shots]) {
        shot.t += dt / 0.24;
        shot.mesh.position.lerpVectors(shot.from, shot.aim?.mesh.position ?? shot.to, Math.min(1, shot.t));
        if (shot.t < 1) continue;
        shot.mesh.removeFromParent();
        run.shots.splice(run.shots.indexOf(shot), 1);
        if (!shot.aim || !run.things.includes(shot.aim)) continue;
        run.score += shot.aim.gold ? 3 : 1;
        run.drop(shot.aim);
        sound.pop();
        sound.note(shot.aim.gold ? 14 : 9, 0.1);
      }
      run.status(`Score : ${run.score}`, `${run.tries} lancers · ${Math.ceil(run.left)} s`);
    },
    action(run, cam) {
      if (run.cool > 0 || run.tries <= 0) return;
      run.cool = 0.35;
      run.tries--;
      const mesh = prop(run.def.shot ?? 'balle');
      mesh.scale.setScalar(0.45);
      run.scene.add(mesh);
      const from = new THREE.Vector3(0.25, -0.45, -0.9).applyMatrix4(cam.matrixWorld);
      cam.getWorldDirection(dir);
      run.shots.push({ mesh, t: 0, from, aim: run.aimed, to: cam.position.clone().addScaledVector(dir, 11) });
      sound.tone(420, 0.14, { type: 'triangle', gain: 0.09, to: 900 });
      run.move('lance');
    },
    stop(run) {
      for (const shot of run.shots ?? []) shot.mesh.removeFromParent();
      run.shots = [];
    },
  },

  // Un curseur va et vient : appuyez quand il est dans le vert. Trois ratés et c'est fini.
  jauge: {
    verb: 'Maintenant !',
    start(run) {
      run.lives = 3;
      run.pos = 0;
      run.way = 1;
      run.speed = 0.75;
      run.width = 0.24;
      run.centre = run.rand(0.3, 0.75);
      run.goal = run.def.goal ?? 8;
      run.stage.append((run.bar = el('<div class="jauge"><i></i><u></u></div>')));
    },
    update(run, dt) {
      run.pos += run.way * run.speed * dt;
      if (run.pos > 1 || run.pos < 0) {
        run.way *= -1;
        run.pos = clamp(run.pos, 0, 1);
      }
      const zone = run.bar.firstElementChild;
      zone.style.left = `${(run.centre - run.width / 2) * 100}%`;
      zone.style.width = `${run.width * 100}%`;
      run.bar.lastElementChild.style.left = `${run.pos * 100}%`;
      run.status(`${run.def.unit ?? 'Réussites'} : ${run.score} / ${run.goal}`);
    },
    action(run) {
      if (Math.abs(run.pos - run.centre) <= run.width / 2) {
        run.score++;
        run.speed *= 1.11;
        run.width *= 0.92;
        run.centre = run.rand(run.width / 2 + 0.05, 0.95 - run.width / 2);
        sound.note(5 + run.score, 0.14);
        run.move(run.def.move ?? 'saisir');
        if (run.score >= run.goal) run.end(true, 'Parfait, sans faiblir !');
      } else {
        run.lives--;
        run.flash();
        sound.boing();
        if (run.lives <= 0) run.end(false, 'Raté trois fois');
      }
    },
  },

  // Contre trois concurrents : appuyez au rythme du cercle qui bat.
  course: {
    verb: 'Allez !',
    start(run) {
      run.wait = 2;
      run.beat = 0.62;
      run.clock = 0;
      const names = run.shuffle(RIVALS).slice(0, 3);
      run.lanes = [{ name: 'Vous', d: 0 }, ...names.map((name) => ({ name, d: 0, v: run.rand(8.6, 11.2) }))];
      run.stage.append((run.track = el(`<div class="couloirs">${run.lanes.map((l, i) => `<div class="${i ? '' : 'moi'}"><b>${l.name}</b><span><i></i></span></div>`).join('')}<em class="battement"></em></div>`)));
    },
    update(run, dt) {
      const beat = run.track.querySelector('.battement');
      if (run.wait > 0) {
        run.wait -= dt;
        run.status(run.wait > 0.6 ? 'Prêts…' : 'Partez !', 'Appuyez en rythme');
        return;
      }
      run.clock += dt;
      const phase = run.clock % run.beat;
      beat.classList.toggle('bat', phase < 0.14 || run.beat - phase < 0.14);
      run.lanes.forEach((lane, i) => (lane.d += dt * (i ? lane.v * (0.75 + run.random() * 0.5) : 2.4)));
      run.lanes.forEach((lane, i) => (run.track.children[i].querySelector('i').style.width = `${Math.min(100, lane.d)}%`));
      const rank = 1 + run.lanes.filter((l) => l !== run.lanes[0] && l.d > run.lanes[0].d).length;
      run.status(`${rank === 1 ? '1er' : `${rank}e`} sur 4`, seconds(run.clock));
      if (!run.lanes.some((l) => l.d >= 100)) return;
      if (rank === 1) {
        run.score = Math.round(run.clock * 10) / 10;
        run.end(true, 'Vous gagnez la course !');
      } else run.end(false, `${run.lanes.slice().sort((a, b) => b.d - a.d)[0].name} gagne. Vous êtes ${rank}e.`);
    },
    action(run) {
      if (run.wait > 0) return;
      const phase = run.clock % run.beat, off = Math.min(phase, run.beat - phase);
      const me = run.lanes[0];
      if (off < 0.15) {
        me.d += 7.4;
        sound.note(6 + Math.floor(me.d / 12), 0.1);
        run.move('saisir');
      } else {
        me.d = Math.max(0, me.d - 1.6);
        sound.tone(170, 0.1, { type: 'square', gain: 0.05 });
      }
    },
    result: (run) => `Temps : ${seconds(run.score)}`,
    low: true,
  },

  // Au signal, appuyez : le dernier à réagir est éliminé, jusqu'au vainqueur.
  eclair: {
    verb: 'Appuyer',
    start(run) {
      const names = run.shuffle(RIVALS).slice(0, 3);
      run.alive = ['Vous', ...names];
      run.times = [];
      run.phase = 'attente';
      run.timer = run.rand(2, 3.6);
      run.stage.append((run.board = el(`<div class="duel"><p class="signal">Attendez…</p><ol>${run.alive.map((n) => `<li><b>${n}</b><span></span></li>`).join('')}</ol></div>`)));
    },
    update(run, dt) {
      const signal = run.board.firstElementChild;
      run.status(run.def.cue ?? 'Le dernier à réagir est éliminé', `${run.alive.length} en lice`);
      if (run.phase === 'attente') {
        write(signal, 'Attendez…');
        signal.classList.remove('go');
        if ((run.timer -= dt) > 0) return;
        run.phase = 'top';
        run.clock = 0;
        run.mine = null;
        run.others = new Map(run.alive.slice(1).map((n) => [n, run.rand(0.32, 0.72) - run.times.length * 0.02]));
        write(signal, run.def.signal ?? 'Maintenant !');
        signal.classList.add('go');
        sound.tone(880, 0.2, { type: 'square', gain: 0.1 });
      } else if (run.phase === 'top') {
        run.clock += dt;
        if (run.mine === null && run.clock < 1.1) return;
        const mine = run.mine ?? 9;
        let last = 'Vous', worst = mine;
        for (const [name, t] of run.others) if (t > worst) (worst = t), (last = name);
        const rows = run.board.lastElementChild.children;
        for (const row of rows) {
          const name = row.firstElementChild.textContent, t = name === 'Vous' ? mine : run.others.get(name);
          if (t !== undefined) row.lastElementChild.textContent = t > 1.05 ? 'trop tard' : `${Math.round(t * 1000)} ms`;
          if (name === last) row.classList.add('dehors');
        }
        if (last === 'Vous') return run.end(false, 'Éliminé : vous étiez le dernier');
        run.times.push(mine);
        run.alive = run.alive.filter((n) => n !== last);
        sound.note(6 + run.times.length * 2, 0.14);
        run.move(run.def.move ?? 'bras');
        if (run.alive.length === 1) {
          run.score = Math.round((run.times.reduce((a, b) => a + b, 0) / run.times.length) * 1000);
          return run.end(true, 'Vous restez le dernier en lice !');
        }
        run.phase = 'attente';
        run.timer = run.rand(1.8, 3.4);
      }
    },
    action(run) {
      if (run.phase === 'attente') return run.end(false, 'Faux départ : éliminé');
      run.mine ??= run.clock;
    },
    result: (run) => `Réaction moyenne : ${run.score} ms`,
    low: true,
  },

  // Une suite de flèches s'allume : refaites-la. Elle s'allonge à chaque réussite.
  memoire: {
    verb: 'Écouter',
    dirs: true,
    start(run) {
      run.lives = 3;
      run.order = [0, 1, 2].map(() => run.pick(['up', 'right', 'down', 'left']));
      run.stage.append((run.pads = el(`<div class="suite">${['up', 'left', 'right', 'down'].map((w) => `<button type="button" data-way="${w}">${ARROWS[w]}</button>`).join('')}</div>`)));
      run.pads.addEventListener('click', (e) => {
        const way = e.target.closest('button')?.dataset.way;
        if (way) KINDS.memoire.dir(run, way);
      });
      KINDS.memoire.replay(run);
    },
    replay(run) {
      run.phase = 'montre';
      run.clock = -0.9;
      run.i = 0;
    },
    light(run, way, bad) {
      const b = run.pads.querySelector(`[data-way="${way}"]`);
      b.classList.add(bad ? 'faux' : 'allume');
      setTimeout(() => b.classList.remove('allume', 'faux'), 320);
      sound.note({ up: 12, right: 9, down: 5, left: 7 }[way], 0.22);
    },
    update(run, dt) {
      if (run.phase === 'montre') {
        run.clock += dt;
        if (run.clock >= 0.55 * run.i) {
          if (run.i < run.order.length) KINDS.memoire.light(run, run.order[run.i++]);
          else {
            run.phase = 'joue';
            run.i = 0;
          }
        }
      }
      run.status(run.phase === 'montre' ? 'Regardez bien…' : `À vous : ${run.i} / ${run.order.length}`);
    },
    dir(run, way) {
      if (run.phase !== 'joue') return;
      if (way !== run.order[run.i]) {
        KINDS.memoire.light(run, way, true);
        run.lives--;
        run.flash();
        if (run.lives <= 0) return run.end(false, 'Trois erreurs');
        return KINDS.memoire.replay(run);
      }
      KINDS.memoire.light(run, way);
      if (++run.i < run.order.length) return;
      run.score = run.order.length;
      if (run.order.length >= 8) return run.end(true, 'Une mémoire sans faille !');
      run.order.push(run.pick(['up', 'right', 'down', 'left']));
      KINDS.memoire.replay(run);
    },
    result: (run) => `Plus longue suite : ${run.score}`,
  },

  // Les règles sont celles de l'attraction elle-même.
  monde: {
    verb: 'Agir',
    start(run) {
      run.def.start?.(run);
    },
    update(run, dt, cam) {
      run.def.update?.(run, dt, cam);
    },
    action(run, cam, p) {
      run.def.action?.(run, cam, p);
    },
    dir(run, way, p) {
      run.def.dir?.(run, way, p);
    },
    stop(run) {
      run.def.stop?.(run);
    },
  },
};

export class Defis {
  constructor({ scene, toast, store, recall, rectOf }) {
    Object.assign(this, { scene, toast, store, recall, rectOf });
    this.menus = new Map(); // joueur → les cartes affichées
    this.runs = new Map(); // joueur → l'épreuve en cours
  }

  // ---------- À deux ----------
  // L'autre épreuve du même duel, tant que son joueur la joue.
  other(run) {
    return run.match?.runs.find((r) => r !== run && this.runs.get(r.p) === r) ?? null;
  }
  // Éliminé ou arrivé avant l'autre : on le regarde finir.
  watched(p) {
    const run = this.runs.get(p);
    return run?.waiting ? this.other(run)?.p ?? null : null;
  }
  // Un duel est en cours : l'écran se partage, chacun voit sa propre épreuve. « apart » : une même
  // partie où les deux joueurs se font face.
  get duel() {
    for (const run of this.runs.values()) if (run.match && (!run.def.team || run.apart) && this.other(run)) return true;
    return false;
  }

  state(p) {
    const run = this.runs.get(p);
    return run ? (run.over ? 'fin' : 'jeu') : this.menus.has(p) ? 'menu' : null;
  }

  // Certaines épreuves mènent elles-mêmes le personnage : le stick ne le fait plus marcher.
  holds(p) {
    const run = this.runs.get(p);
    return Boolean(run && !run.over && run.def.freeze);
  }

  // Parmi elles, celles où RT fait quand même courir.
  sprints(p) { return Boolean(this.runs.get(p)?.def.sprint); }

  usesArrows(p) {
    const run = this.runs.get(p);
    return Boolean(run && !run.over && (run.kind.dirs || run.def.dir));
  }

  // Une épreuve « libre » se sert des flèches sans retenir le personnage : on continue de marcher.
  free(p) {
    const run = this.runs.get(p);
    return Boolean(run && !run.over && run.def.free);
  }

  verb(p) {
    const run = this.runs.get(p);
    if (run?.waiting) return 'Spectateur';
    if (run) return run.over ? 'Rejouer' : run.def.verb ?? run.kind.verb;
    return this.menus.has(p) ? 'Lancer' : null;
  }

  // ---------- Les cartes ----------
  // host : { id, name, list: les défis, extras: [{ label, run }], valid: () => toujours sur place ? }
  open(p, host) {
    this.close(p);
    const best = (def) => this.recall(`defi-${host.id}-${def.id}`);
    const show = (def, value) => ((def.low ?? KINDS[def.kind].low) ? (def.kind === 'eclair' ? `${value} ms` : seconds(Number(value))) : value);
    const root = el(`<div class="defi-menu" role="dialog" aria-label="Défis"><div class="feuille">
      <h3></h3>
      <div class="cartes">${host.list.map((def) => `<button type="button" class="carte"><strong></strong><span></span><small></small></button>`).join('')}</div>
      <div class="extras">${(host.extras ?? []).map(() => '<button type="button" class="chip"></button>').join('')}</div>
      <p class="aide">◀ ▶ choisir · A lancer · B fermer</p>
    </div></div>`);
    write(root.querySelector('h3'), `Défis : ${host.name}`);
    const buttons = [...root.querySelectorAll('.carte'), ...root.querySelectorAll('.extras button')];
    host.list.forEach((def, i) => {
      write(buttons[i].querySelector('strong'), def.name);
      write(buttons[i].querySelector('span'), def.rule);
      const value = best(def);
      write(buttons[i].querySelector('small'), value ? `Record : ${show(def, value)}` : 'Pas encore de record');
    });
    (host.extras ?? []).forEach((extra, i) => write(buttons[host.list.length + i], extra.label));
    buttons.forEach((b, i) => b.addEventListener('click', () => {
      b.blur();
      const menu = this.menus.get(p);
      if (menu) (menu.at = i), this.confirm(p);
    }));
    document.body.append(root);
    this.menus.set(p, { host, root, buttons, at: 0 });
    this.mark(p);
    this.place(root, p);
    sound.note(9, 0.12);
  }

  mark(p) {
    const menu = this.menus.get(p);
    menu?.buttons.forEach((b, i) => b.classList.toggle('choisi', i === menu.at));
  }

  place(node, p) {
    const rect = this.rectOf(p);
    Object.assign(node.style, { left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` });
  }

  close(p) {
    this.menus.get(p)?.root.remove();
    this.menus.delete(p);
    this.quit(p);
  }

  quit(p) {
    const run = this.runs.get(p);
    if (!run) return;
    const other = this.other(run), mate = Boolean(run.lead);
    this.runs.delete(p);
    p.touched?.clear(); // le bouton tenu disparaît avec le jeu
    run.gone = true;
    run.clear();
    if (!run.over && !mate) run.kind.stop?.(run);
    run.root.remove();
    run.host.exit?.();
    // La partie commune s'arrête avec celui qui la mène ; sinon l'autre, s'il attendait, a son résultat.
    if (run.def.team && !mate && other) this.quit(other.p);
    else if (other?.waiting) this.card(other);
  }

  // ---------- L'épreuve ----------
  play(p, host, def) {
    this.close(p);
    // Les deux joueurs au même endroit : l'épreuve les prend tous les deux.
    const mate = this.mate?.(p, host, def);
    if (!mate) return void this.begin(p, host, def);
    this.close(mate.p);
    const match = { seed: (Math.random() * 1e9) | 0, runs: [], players: [p, mate.p], shared: {} };
    this.begin(p, host, def, match);
    // « team » : une seule barque, on joue la même partie à deux.
    if (def.team) this.join(mate, this.runs.get(p));
    else this.begin(mate.p, mate.host, mate.def, match);
  }

  // Le second d'une équipe : il suit la partie et peut appuyer lui aussi.
  join(mate, lead) {
    const root = el('<div class="defi equipe"><p class="bandeau"><b></b><span class="points"></span><span class="vies"></span><span class="reste"></span></p><div class="scene"></div><button type="button" class="quitter">Arrêter</button></div>');
    write(root.querySelector('b'), lead.def.name);
    document.body.append(root);
    const run = { p: mate.p, host: mate.host, def: lead.def, kind: lead.kind, root, lead, match: lead.match, things: [], time: 0, score: 0, over: null, stage: root.querySelector('.scene'), clear() {} };
    root.querySelector('.quitter').addEventListener('click', (e) => { e.currentTarget.blur(); this.close(mate.p); });
    if (lead.def.buttons) this.keys(root, mate.p, lead.def);
    this.runs.set(mate.p, run);
    lead.match.runs.push(run);
    this.place(root, mate.p);
  }

  begin(p, host, def, match = null) {
    const kind = KINDS[def.kind];
    const random = match ? seeded(match.seed) : Math.random;
    const root = el(`<div class="defi"><p class="bandeau"><b></b><span class="points"></span><span class="vies"></span><span class="reste"></span></p>
      <div class="scene"></div><i class="viseur" hidden></i>
      <button type="button" class="quitter">Arrêter</button><button type="button" class="agir"></button></div>`);
    document.body.append(root);
    const run = {
      p, host, def, kind, root, match, scene: this.scene, time: 0, score: 0, lives: null, things: [], over: null,
      random,
      rand: (a, b) => a + random() * (b - a),
      pick: (list) => list[Math.floor(random() * list.length)],
      shuffle: (list) => list.map((v) => [random(), v]).sort((a, b) => a[0] - b[0]).map((e) => e[1]),
      // Ce que les deux partagent : « drives » le fait avancer, « alone » (plus personne d'autre ne joue) le range.
      shared: match?.shared ?? {},
      get drives() { return !match || match.runs.find((r) => !r.over && !r.gone) === run; },
      get alone() { return !match || !match.runs.some((r) => r !== run && !r.over && !r.gone); },
      // En équipe (une barque, des bougies communes), les deux joueurs comptent.
      get walkers() { return def.team && match ? match.players.map((o) => o.walk) : [p.walk]; },
      stage: root.querySelector('.scene'), sight: root.querySelector('.viseur'),
      add: (mesh, data) => {
        (host.scene?.() ?? this.scene).add(mesh);
        run.things.push({ mesh, ...data });
      },
      drop: (thing) => {
        thing.mesh.removeFromParent();
        const i = run.things.indexOf(thing);
        if (i >= 0) run.things.splice(i, 1);
      },
      clear: () => {
        for (const t of run.things) t.mesh.removeFromParent();
        run.things.length = 0;
      },
      status: (points, rest = '') => {
        write(root.querySelector('.points'), points);
        write(root.querySelector('.reste'), rest);
        write(root.querySelector('.vies'), run.lives === null ? '' : '♥'.repeat(Math.max(0, run.lives)) + '♡'.repeat(Math.max(0, 3 - run.lives)));
      },
      flash: () => {
        root.classList.remove('touche');
        void root.offsetWidth;
        root.classList.add('touche');
      },
      // Le personnage accompagne le geste, quand il est assis sur un manège.
      move: (name) => {
        if (p.guest.riding) p.guest.rider.move?.(name);
      },
      end: (win, title) => this.end(p, win, title),
    };
    write(root.querySelector('.bandeau b'), def.name);
    write(root.querySelector('.agir'), def.verb ?? kind.verb);
    root.querySelector('.quitter').addEventListener('click', (e) => { e.currentTarget.blur(); this.close(p); });
    root.querySelector('.agir').addEventListener('pointerdown', (e) => { e.preventDefault(); this.confirm(p); });
    root.querySelector('.agir').hidden = Boolean(kind.dirs);
    if (def.buttons) this.keys(root, p, def);
    this.runs.set(p, run);
    match?.runs.push(run);
    this.place(root, p);
    host.enter?.();
    const cam = p.camera ?? this.camera;
    cam.updateMatrixWorld();
    kind.start?.(run, cam);
    this.toast(def.rule);
    sound.star();
  }

  // Plusieurs gestes au choix : une rangée de boutons, A, X et Y, qui remplace le bouton unique.
  keys(root, p, def) {
    const agir = root.querySelector('.agir');
    if (agir) agir.hidden = true;
    const row = el('<div class="touches"></div>');
    for (const { key, label } of def.buttons) {
      const b = el('<button type="button"><i></i><span></span></button>');
      b.dataset.key = key;
      write(b.querySelector('i'), key.toUpperCase());
      write(b.querySelector('span'), label);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); p.touched?.add(key); this.button(p, key); });
      for (const type of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(type, () => p.touched?.delete(key));
      row.append(b);
    }
    root.append(row);
  }

  // X et Y ne servent qu'aux épreuves qui les annoncent ; A passe aussi par « confirm ».
  button(p, key) {
    const run = this.runs.get(p);
    if (!run || this.menus.has(p)) return false;
    const lead = run.lead && !run.lead.over ? run.lead : run;
    // Sur la carte de fin, Y rouvre la liste des défis.
    if (lead.over) {
      const prepare = key === 'x' && run.host.prepare;
      if (key !== 'y' && !prepare) return false;
      if (run.time - run.over?.since > 0.8) {
        if (prepare) (this.close(p), prepare(run.def));
        else this.open(p, run.host);
      }
      return true;
    }
    if (!lead.def.buttons?.some((b) => b.key === key)) return false;
    if (key === 'a') return this.confirm(p);
    if (!lead.over && !run.waiting) lead.def.button?.(lead, key, p);
    return true;
  }

  end(p, win, title) {
    const run = this.runs.get(p);
    if (!run || run.over) return;
    const { def, host, kind } = run;
    run.over = { win, title, at: run.time };
    for (const o of run.match?.players ?? [p]) o.touched?.clear();
    run.clear();
    kind.stop?.(run);
    run.sight.hidden = true;
    run.stage.textContent = '';
    run.root.querySelector('.touches')?.remove();
    run.root.querySelector('.agir').hidden = true;
    run.root.querySelector('.quitter').hidden = true;
    const key = `defi-${host.id}-${def.id}`, low = def.low ?? kind.low, best = Number(this.recall(key)) || 0;
    // Une course ou un duel perdus ne comptent pas pour le record.
    const counts = low ? win && run.score > 0 : run.score > 0;
    const record = counts && (!best || (low ? run.score < best : run.score > best));
    if (record) this.store(key, String(run.score));
    run.record = record ? 'Nouveau record !' : best ? `Record : ${low ? (def.kind === 'eclair' ? `${best} ms` : seconds(best)) : best}` : '';
    const points = win ? (low ? 200 : Math.round(run.score * 20)) : Math.round(low ? 20 : run.score * 10);
    p.walk.score += points;
    run.status('', '');
    if (win) {
      sound.star();
      sound.cheer?.();
    } else sound.tone(160, 0.4, { type: 'sawtooth', gain: 0.08, to: 90 });
    const other = this.other(run);
    // En équipe, le second reçoit le même résultat.
    if (def.team) {
      this.card(run);
      if (other) Object.assign(other, { over: { ...run.over }, score: run.score, record: run.record }), this.card(other);
      return;
    }
    if (other && !other.over) return this.wait(run, other);
    this.card(run);
    if (other?.waiting) this.card(other);
  }

  // Éliminé ou arrivé : en spectateur jusqu'à la fin de l'autre.
  wait(run, other) {
    run.waiting = true;
    const n = other.p.n, panel = el('<div class="spectateur"><strong></strong><span></span></div>');
    write(panel.querySelector('strong'), run.over.win ? 'Terminé !' : 'Éliminé !');
    write(panel.querySelector('span'), `Vous regardez le joueur ${n}.`);
    run.stage.append(panel);
    run.root.classList.add('regarde');
  }

  // Le résultat : le sien et, à deux, qui l'emporte.
  card(run) {
    const { p, def, host, kind } = run;
    const other = def.team ? null : this.other(run);
    run.waiting = false;
    run.over.since = run.time;
    run.root.querySelector('.touches')?.remove();
    run.root.classList.remove('regarde');
    run.stage.textContent = '';
    const format = def.result ?? kind.result ?? ((r) => `Score : ${r.score}`);
    const low = def.low ?? kind.low;
    let title = run.over.title, detail = low && !run.over.win ? '' : format(run.lead ?? run);
    if (other?.over) {
      const best = this.winner(run, other);
      title = !best ? 'Égalité !' : `Le joueur ${best.p.n} gagne !`;
      const line = (r) => `Joueur ${r.p.n} : ${low && !r.over.win && !r.score ? r.over.title : format(r)}`;
      detail = [run, other].sort((a, b) => a.p.n - b.p.n).map(line).join(' · ');
    }
    const card = el('<div class="fin"><h3></h3><p class="detail"></p><p class="record"></p><div><button type="button" class="chip" data-do="again">Rejouer (A)</button><button type="button" class="chip" data-do="prep">Réglages (X)</button><button type="button" class="chip" data-do="menu">Autres défis (Y)</button><button type="button" class="chip" data-do="close">Fermer (B)</button></div></div>');
    write(card.querySelector('h3'), title);
    write(card.querySelector('.detail'), detail);
    write(card.querySelector('.record'), run.record ?? '');
    if (!host.prepare || (!def.settings && host.list.some((d) => d.settings))) card.querySelector('[data-do="prep"]').remove();
    card.addEventListener('click', (e) => {
      const what = e.target.closest('button')?.dataset.do;
      if (what === 'again') this.play(p, host, def);
      else if (what === 'prep') (this.close(p), host.prepare(def));
      else if (what === 'menu') this.open(p, host);
      else if (what === 'close') this.close(p);
    });
    run.root.querySelector('.fin')?.remove();
    run.root.append(card);
  }

  // Réussir vaut mieux que rater ; ensuite le score, puis la durée tenue.
  winner(a, b) {
    if (a.over.win !== b.over.win) return a.over.win ? a : b;
    const low = a.def.low ?? a.kind.low;
    // Quand tout va au plus petit (temps, coups), un score nul veut dire « pas de résultat ».
    if (a.score !== b.score && (!low || (a.score > 0 && b.score > 0))) return (a.score < b.score) === Boolean(low) ? a : b;
    if (Math.abs(a.over.at - b.over.at) < 0.5) return null;
    // Pour une course, finir plus tôt ; pour une survie, tenir plus longtemps.
    return (a.over.at < b.over.at) === Boolean(low && a.over.win) ? a : b;
  }

  // ---------- Les commandes ----------
  press(p, way) {
    const menu = this.menus.get(p);
    if (menu) {
      const n = menu.buttons.length, cards = menu.host.list.length;
      if (way === 'left' || way === 'right') menu.at = (menu.at + (way === 'right' ? 1 : -1) + n) % n;
      else if (n > cards) menu.at = menu.at < cards ? cards : 0;
      this.mark(p);
      sound.click(1);
      return true;
    }
    let run = this.runs.get(p);
    if (!run) return false;
    run = run.lead ?? run;
    if (!run.over) run.kind.dir?.(run, way, p);
    return true;
  }

  confirm(p) {
    const menu = this.menus.get(p);
    if (menu) {
      const { host, at: i } = menu;
      if (i < host.list.length) {
        if (!host.prepare) this.play(p, host, host.list[i]);
        else (this.close(p), host.prepare(host.list[i]));
      }
      else {
        this.close(p);
        host.extras[i - host.list.length].run();
      }
      return true;
    }
    let run = this.runs.get(p);
    if (!run) return false;
    if (run.waiting) return true;
    if (run.lead && !run.lead.over) run = run.lead;
    // Le temps d'un instant, la fin ne se relance pas toute seule sur un appui en trop.
    if (run.over) {
      if (run.time - run.over.since > 0.8) this.play(p, run.host, run.def);
      return true;
    }
    run.kind.action?.(run, p.camera ?? this.camera, p);
    return true;
  }

  back(p) {
    if (!this.menus.has(p) && !this.runs.has(p)) return false;
    this.close(p);
    sound.click(0);
    return true;
  }

  update(dt, camera, shown) {
    this.camera = camera;
    for (const [p, menu] of this.menus) {
      if (!menu.host.valid()) {
        this.close(p);
        continue;
      }
      menu.root.hidden = !shown;
      this.place(menu.root, p);
    }
    for (const [p, run] of this.runs) {
      if (!run.host.valid()) {
        this.quit(p);
        continue;
      }
      run.root.hidden = !shown;
      if (!shown) continue;
      this.place(run.root, p);
      // Le nom des touches suit ce que le joueur tient : manette ou clavier.
      for (const b of run.root.querySelectorAll('.touches button')) write(b.firstChild, this.keyName?.(p, b.dataset.key) ?? b.dataset.key.toUpperCase());
      run.time += dt;
      if (run.over) {
        run.over.since ??= run.time;
        // Le spectateur suit les chiffres de celui qui joue encore.
        const other = run.waiting && this.other(run);
        if (other) {
          const points = other.root.querySelector('.points').textContent;
          write(run.stage.querySelector('.spectateur span'), `Vous regardez le joueur ${other.p.n}. ${points}`);
        }
        continue;
      }
      // Le second d'une équipe recopie l'affichage de celui qui mène.
      if (run.lead) {
        for (const part of ['.points', '.vies', '.reste']) write(run.root.querySelector(part), run.lead.root.querySelector(part).textContent);
        continue;
      }
      const cam = p.camera ?? camera;
      cam.updateMatrixWorld();
      run.kind.update(run, dt, cam);
      if (run.match && !run.def.team) this.layer(run);
    }
  }

  // À deux, les objets de l'épreuve ne se voient que dans la moitié de leur joueur (calque 1 ou 2).
  layer(run) {
    const tint = (mesh) => {
      if (mesh.userData.calque === run.p.n) return;
      mesh.traverse((o) => o.layers.set(run.p.n));
      mesh.userData.calque = run.p.n;
    };
    for (const t of run.things) tint(t.mesh);
    for (const shot of run.shots ?? []) tint(shot.mesh);
  }
}
