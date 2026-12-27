// La barque dans la croix : son allure, ses fanions, deux gestes et trois défis.
import { THREE, applyStyle } from '../core.js';
import { paint, put, group, box, cyl, ball, ring, beam } from '../park/kit.js';
import { sound } from '../audio.js';
import { BOATS } from './boats.js';
import { Particles } from '../effects.js';

const SKINS = [{ name: 'de la rivière' }, { name: 'barque fleurie', key: 'barque' }, { name: 'gondole', key: 'gondole' }, { name: 'drakkar', key: 'drakkar' }, { name: 'cygne', key: 'cygne' }];
const FLAGS = [null, { name: 'rouges', colors: ['#e2475f', '#ffffff'] }, { name: 'arc-en-ciel', colors: ['#e2475f', '#ff8a2a', '#ffd23a', '#2fbf6a', '#3f7fd8', '#8b4fc4'] }, { name: 'bleus', colors: ['#3f7fd8', '#ffffff'] }, { name: 'dorés', colors: ['#ffc531', '#ffe9a0'] }, { name: 'de pirates', colors: ['#22222c', '#f7f2ea'] }];

// « game » : app, aboard() (la barque et sa rivière), photo, wave(p).
export function boatPlace({ app, aboard, photo, wave }) {
  let skin = 0, flags = 0;
  // Les éclaboussures suivent la barque d'une rivière à l'autre.
  const holder = new THREE.Group();
  const drops = new Particles(holder, { capacity: 120, size: 0.3, gravity: 9, drag: 0.5 });
  const splash = (at) => {
    for (let i = 0; i < 40; i++) drops.emit(at, new THREE.Vector3((Math.random() - 0.5) * 2.4, 1.6 + Math.random() * 2.6, (Math.random() - 0.5) * 2.4), '#cdf4ff', 0.7);
  };
  const states = new WeakMap(); // barque → ce qu'on lui a ajouté
  let painted = null;

  const pennants = (i) => {
    const g = new THREE.Group();
    const colors = FLAGS[i].colors;
    for (const z of [-2.4, 2.4]) put(g, cyl(0.035, 0.045, 2.6, 6), paint('#8a5a36'), [0, 1.9, z]);
    beam(g, [0, 3.2, -2.4], [0, 3.2, 2.4], 0.012, paint('#f4e3b0'), 5);
    for (let k = 0; k < 12; k++) put(g, new THREE.ConeGeometry(0.17, 0.38, 3), paint(colors[k % colors.length], { rough: 0.8 }), [0, 2.99, -2.2 + k * 0.4], [Math.PI, Math.PI / 2, 0], [1, 1, 0.2]);
    applyStyle(g);
    return g;
  };
  // La barque change de rivière : on lui remet son allure et ses fanions.
  const apply = () => {
    const boat = aboard().boat;
    if (!boat) return;
    let own = states.get(boat);
    if (!own) {
      const lamp = boat.children.find((c) => c.isLight);
      states.set(boat, (own = { hull: boat.children.filter((c) => !c.userData.guest && !c.isLight), skins: {}, flags: {}, lamp, home: lamp?.position.clone() }));
    }
    const mark = `${boat.id}:${skin}:${flags}`;
    if (mark === painted) return own;
    painted = mark;
    for (const o of own.hull) o.visible = !skin;
    if (skin && !own.skins[skin]) {
      const rig = BOATS[SKINS[skin].key]();
      // Une seule lumière à bord : celle de la barque, déplacée dans la lanterne de la nouvelle.
      rig.lampAt = rig.lantern?.position.clone();
      rig.lantern?.removeFromParent();
      applyStyle(rig.group);
      boat.add(rig.group);
      own.skins[skin] = rig;
    }
    for (const [k, rig] of Object.entries(own.skins)) rig.group.visible = Number(k) === skin;
    if (own.lamp) own.lamp.position.copy(own.skins[skin]?.lampAt ?? own.home);
    if (flags && !own.flags[flags]) boat.add((own.flags[flags] = pennants(flags)));
    for (const [k, g] of Object.entries(own.flags)) g.visible = Number(k) === flags;
    return own;
  };

  // ---------- Les défis ----------
  const reel = () => {
    const a = aboard();
    a.fishing = null;
    a.float.visible = a.rod.visible = a.line.visible = false;
  };
  const gap = (a, t) => a.ahead(t.u);
  const uAhead = (a, metres) => (a.sail.u + metres / a.sail.length) % 1;
  const rock = () => {
    const g = new THREE.Group();
    put(g, new THREE.DodecahedronGeometry(0.85, 0), paint('#8d8a96', { rough: 1 }), [0, 0.25, 0], [0.4, 0.9, 0], [1, 0.85, 1]);
    put(g, new THREE.DodecahedronGeometry(0.45, 0), paint('#6f6b78', { rough: 1 }), [0.6, 0.05, 0.25]);
    put(g, ring(1.05, 0.09, 24), paint('#ffffff'), [0, 0.02, 0]);
    applyStyle(g);
    return g;
  };
  const gate = () => {
    const g = new THREE.Group();
    for (const side of [-1, 1]) {
      put(g, ball(0.42, 14, 10), paint('#e2475f'), [side * 1.65, 0.2, 0]);
      put(g, cyl(0.07, 0.07, 2.2, 8), paint('#ffffff'), [side * 1.65, 1.3, 0]);
    }
    put(g, box(3.3, 0.34, 0.06, 0.02), paint('#ffd23f'), [0, 2.3, 0]);
    applyStyle(g);
    return g;
  };
  const defis = [
    {
      id: 'courant', name: 'Le courant et les rochers', kind: 'monde', verb: 'Tenir la barre', team: true,
      rule: 'Le courant s’emballe : évitez les rochers avec le stick. Trois chocs au plus, pendant quarante-cinq secondes.',
      result: (run) => `Rochers évités : ${run.score}`,
      start(run) {
        run.lives = 3;
        run.left = 45;
        run.next = 1;
      },
      update(run, dt) {
        const a = aboard();
        run.left -= dt;
        a.boost = 0.2;
        if ((run.next -= dt) <= 0 && run.left > 3) {
          run.next = 1.15 + Math.random() * 0.8;
          const t = { u: uAhead(a, 34), off: (Math.random() * 2 - 1) * a.limit };
          const mesh = rock();
          a.at(t.u, t.off, 0, mesh.position);
          run.add(mesh, t);
        }
        for (const t of [...run.things]) {
          const d = gap(a, t);
          if (!t.hit && d < 1.6 && d > -1.6 && Math.abs(t.off - a.off) < 1.45) {
            t.hit = true;
            run.lives--;
            run.flash();
            sound.boing();
            sound.splash();
          }
          if (d < -3) {
            if (!t.hit) run.score++;
            run.drop(t);
          }
        }
        run.status(`${run.score} évités`, `${Math.ceil(run.left)} s`);
        if (run.lives <= 0) run.end(false, 'La coque a souffert');
        else if (run.left <= 0) run.end(true, 'Le courant est vaincu !');
      },
    },
    {
      id: 'peche', name: 'La pêche record', kind: 'monde', verb: 'Ferrer', team: true,
      rule: 'Appuyez dès que le bouchon plonge, et seulement là. Cinq poissons en une minute pour gagner.',
      result: (run) => `Poissons : ${run.score}`,
      start(run) {
        run.left = 60;
        run.wait = 0.4;
        reel();
      },
      action(run) {
        const a = aboard(), line = a.fishing;
        if (line?.bite) {
          a.land(run.p);
          run.score++;
          run.wait = 1.2;
        } else if (line) {
          // Trop tôt : on effraie le poisson, et il faut recommencer à attendre.
          line.t = 0;
          line.wait = 2 + Math.random() * 3;
          run.flash();
          sound.tone(180, 0.15, { type: 'square', gain: 0.06 });
        }
      },
      update(run, dt) {
        const a = aboard();
        run.left -= dt;
        if (!a.fishing && (run.wait -= dt) <= 0) {
          a.cast(run.p);
          if (a.fishing) a.fishing.wait = 1.2 + Math.random() * 2.6;
          run.wait = 0.8;
        }
        run.status(`${run.score} poissons`, `${Math.max(0, Math.ceil(run.left))} s`);
        if (run.left <= 0) run.end(run.score >= 5, run.score >= 5 ? 'Quelle pêche !' : 'La rivière garde ses poissons');
      },
      stop: reel,
    },
    {
      id: 'portes', name: 'Les portes flottantes', kind: 'monde', verb: 'Tenir la barre', team: true,
      rule: 'Passez entre les bouées avec le stick. Dix portes : sept réussies pour gagner.',
      result: (run) => `Portes : ${run.score} / 10`,
      start(run) {
        run.n = 0;
      },
      update(run) {
        const a = aboard();
        if (!run.things.length) {
          if (run.n >= 10) return run.end(run.score >= 7, run.score >= 7 ? 'Barre de maître !' : 'Encore un peu de pratique');
          run.n++;
          const room = Math.max(0, a.limit - 0.6);
          const t = { u: uAhead(a, 22), off: (Math.random() * 2 - 1) * room };
          const mesh = gate();
          a.at(t.u, t.off, 0, mesh.position);
          mesh.rotation.y = a.heading(t.u);
          run.add(mesh, t);
        }
        for (const t of [...run.things]) {
          if (gap(a, t) > 0.3) continue;
          if (Math.abs(a.off - t.off) < 1.45) {
            run.score++;
            sound.note(7 + run.score, 0.14);
          } else {
            run.flash();
            sound.boing();
          }
          run.drop(t);
        }
        run.status(`${run.score} / 10`, `Porte ${Math.min(10, run.n)}`);
      },
    },
  ];

  const settings = () => [
    { id: 'bateau', title: 'Bateau', names: SKINS.map((s) => s.name), at: skin, set: (i) => { skin = i; apply(); } },
    { id: 'fanions', title: 'Fanions', names: FLAGS.map((f) => f?.name ?? 'sans'), at: flags, set: (i) => { flags = i; apply(); } },
  ];
  const gestes = {
    up: {
      label: 'Saluer',
      run: (p) => {
        aboard().bell(p);
        wave(p);
      },
    },
    down: {
      label: 'Main dans l’eau',
      run: (p) => {
        const a = aboard();
        a.feed(p);
        if (a.boat) splash(a.at(a.sail.u, a.off - 1.6, 0.25, new THREE.Vector3()));
        sound.splash();
      },
    },
  };

  return {
    zone() {
      if (app.mode !== 'balade') return null;
      return {
        place: {
          id: 'bateau', name: 'La balade en bateau', settings: settings(), defis, gestes, photo,
          scene: () => aboard().root,
        },
      };
    },
    update(time, dt) {
      if (app.mode !== 'balade') return;
      if (aboard().root.parent && holder.parent !== aboard().root) aboard().root.add(holder);
      drops.update(dt);
      const own = apply();
      own?.skins[skin]?.animate?.(dt, time);
    },
  };
}
