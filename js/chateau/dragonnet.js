// La couveuse (proposition 7) : on prend soin d'un œuf, un dragonnet en sort, tiré au hasard, et vous suit.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, cyl, ball, cone, put, group, board } from '../park/kit.js';
import { cue } from '../hiver/commun.js';
import { C, attraction, survol, clamp, wipe, repose, oeil, fut, pierre } from './lieu.js';
import { dragonModel, ROBES } from './dragon.js';

const AT = [-25.6, 4.4], NID = [-28.4, 4.2], KEY = 'parc.dragonnets';
const COQUILLES = [['Surprise', null], ['Nacre', ['#fff3e6', '#ffb6d4']], ['Émeraude', ['#3fbf7f', '#d8ffe0']], ['Lave', ['#7a2a2a', '#ffae3a']], ['Nuit étoilée', ['#2f2f6a', '#ffe45e']], ['Menthe', ['#a8e6cf', '#3f9a8a']], ['Bonbon', ['#ff8ac0', '#ffffff']], ['Or', ['#ffc531', '#fff6d0']]];
const TEMPERAMENTS = [['Très doux', 0.65], ['Calme', 0.82], ['Curieux', 1], ['Remuant', 1.25], ['Volcanique', 1.6]];
const COMPAGNIE = [['Il vous suit', 'suit'], ['Il vole au-dessus', 'vole'], ['Sur votre épaule', 'epaule'], ['Il fait des rondes', 'ronde'], ['Il reste au nid', 'nid']];
const TOURS = [['3 mélanges', 3], ['5 mélanges', 5], ['7 mélanges', 7], ['10 mélanges', 10], ['15 mélanges', 15]];
// Ce que l'œuf réclame, et le bouton qui y répond.
const BESOINS = [['a', 'J’ai froid…', 'Réchauffer', '#ff8a2a'], ['x', 'Une caresse ?', 'Caresser', '#ff7ab8'], ['y', 'Une chanson !', 'Chanter', '#5fc8ff']];

export function dragonnet(ctx) {
  const set = {}, [nx, nz] = NID, straw = paint('#d6b04e', { rough: 1 });
  let family = [], baby = null, shell = null, busy = 0;
  try { family = JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { /* stockage refusé */ }
  put(ctx.still, fut(1.5, 1.7, 0.7, 24), pierre(), [nx, 0.35, nz]);
  for (let i = 0; i < 26; i++) { const a = i * 2.4; put(ctx.still, cyl(0.05, 0.05, 1.1, 5), straw, [nx + Math.cos(a) * 1.05, 0.8 + (i % 3) * 0.08, nz + Math.sin(a) * 1.05], [Math.PI / 2, 0, a + (i % 3) * 0.3]); }
  ctx.solid(nx, nz, { r: 1.75 });
  const sign = board('La couveuse', '#2fa85f', 3, 0.7); sign.position.set(nx + 0.2, 3.1, nz + 1.5); sign.rotation.y = 1.3; ctx.live.add(sign); put(ctx.still, cyl(0.06, 0.08, 2.8, 8), paint('#2b2440'), [nx + 0.1, 1.4, nz + 1.5]);

  const oeuf = (parent, [base, spot], r = 0.72) => {
    const g = group(parent), b = paint(base, { rough: 0.3 }), c = paint(spot, { rough: 0.4 });
    put(g, ball(r, 26, 20), b, [0, r * 1.28, 0], null, [1, 1.3, 1]);
    for (let i = 0; i < 16; i++) { const a = i * 2.4, y = -0.85 + (i / 15) * 1.7, q = Math.sqrt(Math.max(0, 1 - y * y)); put(g, ball(r * (0.1 + (i % 3) * 0.05), 10, 8), c, [Math.cos(a) * q * r, r * 1.28 + y * r * 1.3, Math.sin(a) * q * r], null, [1, 1, 1]); }
    applyStyle(g); return g;
  };
  const coque = () => set.opt('coquille') ?? COQUILLES[1 + Math.floor(Math.random() * 7)][1];
  const pose = () => { wipe(shell); shell = oeuf(ctx.live, (set.skin = coque())); shell.position.set(nx, 0.72, nz); };
  const model = (d) => { const m = dragonModel(ROBES[d.robe % ROBES.length][1], 0.24, { cornes: d.cornes, ailes: d.ailes, motif: d.motif }); applyStyle(m.g); return m; };
  const call = () => { wipe(baby?.g); const d = family.at(-1); baby = d ? model(d) : null; if (baby) { baby.g.position.set(nx + 1.6, 1.4, nz); ctx.live.add(baby.g); } };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(family.slice(-24))); } catch { /* stockage refusé */ } };
  const goal = new THREE.Vector3(), before = new THREE.Vector3();
  let fly = 0;
  ctx.updaters.push((dt, time, guests) => {
    if (shell && !busy) shell.rotation.z = Math.max(0, Math.sin(time * 0.9) - 0.75) * Math.sin(time * 22) * 0.5;
    if (!baby) return;
    baby.g.visible = !busy;
    const w = guests[0], how = set.opt('compagnie'), home = !w || w.pos.z < C.z - 250 || w.away || how === 'nid', f = w?.facing ?? 0;
    if (home) goal.set(nx + 1.5, 1.35, nz - 1.2);
    else if (how === 'epaule') goal.set(w.pos.x - C.x + Math.cos(f) * 0.42, 1.95, w.pos.z - C.z - Math.sin(f) * 0.42);
    else if (how === 'ronde') goal.set(w.pos.x - C.x + Math.sin(time * 1.4) * 2.6, 2 + Math.sin(time * 2.1) * 0.6, w.pos.z - C.z + Math.cos(time * 1.4) * 2.6);
    else goal.set(w.pos.x - C.x - Math.sin(f) * 1.5 + Math.cos(f) * 0.9, how === 'vole' ? 3.1 : 1.05 + Math.sin(time * 3) * 0.12, w.pos.z - C.z - Math.cos(f) * 1.5 - Math.sin(f) * 0.9);
    before.copy(baby.g.position);
    if (before.distanceTo(goal) > 25) baby.g.position.copy(goal); else baby.g.position.lerp(goal, 1 - Math.exp(-dt * (how === 'epaule' ? 12 : 3)));
    const moved = before.sub(baby.g.position).negate(), v = moved.length() / Math.max(dt, 0.001), want = v > 0.6 && how !== 'epaule' ? Math.atan2(moved.x, moved.z) : f;
    baby.g.rotation.y += Math.atan2(Math.sin(want - baby.g.rotation.y), Math.cos(want - baby.g.rotation.y)) * Math.min(1, dt * 7);
    fly = Math.max(0, fly - dt);
    baby.fly(dt, time, { effort: clamp(0.3 + v * 0.12, 0.3, 1), open: fly > 0 ? 1 : 0, rest: how === 'epaule' && !home });
    if (fly > 0) for (let i = 0; i < 2; i++) ctx.sparks.emit(baby.mouth(), goal.set(Math.sin(baby.g.rotation.y) * 4, 0.6, Math.cos(baby.g.rotation.y) * 4).add(before.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)), i ? '#ffb52e' : '#ff6a1f', 0.45, 1.2);
  });

  const DEFS = { eclosion: ['L’éclosion', 'Écoutez ce que l’œuf réclame et répondez vite : le bon geste le fait éclore'], gobelets: ['Où est le dragonnet ?', 'Suivez bien l’œuf des yeux pendant que tout se mélange'] };
  const defi = (mode) => ({
    id: `oeuf-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: mode === 'eclosion' ? 'Réchauffer' : 'C’est celui-là', freeze: true, rule: DEFS[mode][1],
    buttons: mode === 'eclosion' ? BESOINS.map(([key, , label]) => ({ key, label })) : [{ key: 'a', label: 'C’est celui-là' }],
    arrows: mode === 'eclosion' ? undefined : { left: 'À gauche', right: 'À droite', up: '—', down: '—' },
    result: (run) => (mode === 'eclosion' ? `Soins réussis : ${run.score}` : `Bonnes réponses : ${run.score}`),
    start(run) {
      busy++; const g = group(ctx.live), s = (run.s = { g, warm: 0, need: null, wait: 1.4, t: 0, eye: oeil(run.p, 46, 6), skin: coque(), round: 0, at: 1, eggs: [], phase: 'montre' });
      s.eye.view.pos.set(C.x + nx + 5.2, 3.3, C.z + nz - 3.9); s.eye.view.target.set(C.x + nx, 1.6, C.z + nz);
      if (shell) shell.visible = false;
      if (mode === 'eclosion') { s.egg = oeuf(g, s.skin, 0.85); s.egg.position.set(nx, 0.72, nz); s.mark = group(g, nx, 3.5, nz); } else {
        run.lives = 3;
        for (let i = 0; i < 3; i++) { const e = oeuf(g, s.skin, 0.55); s.eggs.push({ g: e, x: i, from: i, to: i }); }
        s.eye.view.pos.set(C.x + nx + 10.4, 3.5, C.z + nz + 0.2); s.eye.view.target.set(C.x + nx + 4, 1.1, C.z + nz + 0.2); s.home = [nx + 5, nz + 0.2];
        s.baby = model({ robe: Math.floor(run.random() * ROBES.length), cornes: 'droites', ailes: 'petites', motif: 'taches' }); g.add(s.baby.g); s.hint = put(g, cone(0.22, 0.5, 4), glow('#ffcf3a', 1, 2.2), [0, 0, 0], [Math.PI, 0, 0]); applyStyle(g); melange(run);
      }
    },
    action(run) { if (mode === 'eclosion') return soin(run, 'a'); const s = run.s; if (s.phase !== 'choix') return; devine(run); },
    button(run, key) { if (mode === 'eclosion' && key !== 'a') soin(run, key); },
    dir(run, way) { const s = run.s; if (mode === 'eclosion' || s.phase !== 'choix') return; if (way === 'left') s.at = Math.max(0, s.at - 1); if (way === 'right') s.at = Math.min(2, s.at + 1); sound.click(1); },
    update(run, dt) { (mode === 'eclosion' ? couver : suivre)(run, dt); },
    stop(run) { busy--; const s = run.s; if (!s) return; s.eye.rendre(); wipe(s.g); if (shell) shell.visible = true; repose(run.p, AT[0], AT[1], -Math.PI / 2); },
  });
  // ---------- L'éclosion ----------
  function ask(run) { const s = run.s; s.need = Math.floor(run.random() * 3); s.left = (2.6 - s.warm * 0.011) / set.opt('caractere'); s.full = s.left; cue(run, BESOINS[s.need][1]); wipe(s.sign); s.sign = group(s.mark); const c = glow(BESOINS[s.need][3], 1, 2); if (s.need === 0) { put(s.sign, cone(0.3, 0.8, 12), c, [0, 0.1, 0]); put(s.sign, ball(0.3), c, [0, -0.25, 0]); } else if (s.need === 1) { for (const k of [-1, 1]) put(s.sign, ball(0.25), c, [k * 0.18, 0.1, 0]); put(s.sign, cone(0.38, 0.6, 16), c, [0, -0.25, 0], [Math.PI, 0, 0]); } else { put(s.sign, ball(0.2), c, [-0.2, -0.25, 0]); put(s.sign, cyl(0.05, 0.05, 0.8, 7), c, [0, 0.1, 0]); put(s.sign, cone(0.14, 0.4, 6), c, [0.13, 0.4, 0], [0, 0, 2.1]); } applyStyle(s.sign); sound.note(3 + s.need * 2, 0.12); }
  function soin(run, key) {
    const s = run.s; if (s.need === null || s.born) return;
    if (BESOINS[s.need][0] === key) { run.score++; s.warm = Math.min(100, s.warm + 9); s.joy = 0.6; sound.note(6 + (run.score % 8), 0.18); ctx.sparks.emit(before.set(C.x + nx, 2.6, C.z + nz), goal.set(0, 2, 0), BESOINS[s.need][3], 1); } else { s.warm = Math.max(0, s.warm - 7); s.shake = 0.6; sound.boing(); cue(run, 'Il boude : ce n’était pas cela.'); }
    s.need = null; s.wait = 0.55; wipe(s.sign); s.sign = null;
  }
  function couver(run, dt) {
    const s = run.s; s.t += dt; s.joy = Math.max(0, (s.joy ?? 0) - dt); s.shake = Math.max(0, (s.shake ?? 0) - dt);
    if (s.born) { s.born.t += dt; const k = s.born.t; s.born.m.g.position.y = 1.1 + Math.min(1, k) * 0.9 + Math.sin(run.time * 4) * 0.1; s.born.m.g.rotation.y = 1.5 + Math.sin(run.time * 2) * 0.5; s.born.m.fly(dt, run.time, { effort: 0.8, open: k > 1.4 && k < 2.4 ? 1 : 0 }); for (const h of s.halves) { h.v.y -= 9 * dt; h.g.position.addScaledVector(h.v, dt); h.g.rotation.x += dt * 4; if (h.g.position.y < 0.2) h.v.set(0, 0, 0); } if (k > 3.4) run.end(true, `${s.born.name} vous adopte !`); return; }
    s.egg.rotation.z = Math.sin(run.time * 26) * (s.shake * 0.35 + s.joy * 0.12 + s.warm * 0.0006); s.egg.scale.setScalar(1 + s.joy * 0.12);
    if (s.sign) s.sign.rotation.y = Math.sin(run.time * 3) * 0.4;
    run.status(`Chaleur : ${Math.round(s.warm)} %`, `Soins réussis : ${run.score}`);
    if (s.warm >= 100) return naitre(run);
    if (s.need === null) { if ((s.wait -= dt) <= 0) ask(run); return; }
    if ((s.left -= dt) <= 0) { s.warm = Math.max(0, s.warm - 5); s.need = null; s.wait = 0.5; wipe(s.sign); s.sign = null; cue(run, 'Trop tard : il a soupiré.'); sound.tone(240, 0.4, { type: 'sine', gain: 0.1, to: 150 }); }
    else if (s.sign) s.sign.scale.setScalar(0.5 + (s.left / s.full) * 0.6);
    if (s.t > 90) run.end(false, 'L’œuf s’est rendormi. Revenez le voir !');
  }
  function naitre(run) {
    const s = run.s, D = ctx.dragon, any = (l) => l[Math.floor(Math.random() * l.length)][1], d = { robe: Math.floor(Math.random() * ROBES.length), cornes: any(D.CORNES), ailes: any(D.AILES), motif: any(D.MOTIFS), nom: any(D.NOMS) };
    wipe(s.egg); wipe(s.sign); s.halves = [-1, 1].map((k) => { const g = group(s.g, nx, 1.6, nz); put(g, new THREE.SphereGeometry(0.85, 20, 10, 0, 6.29, 0, 1.35), paint(s.skin[0], { side: THREE.DoubleSide }), [0, 0, 0], [k > 0 ? 0 : Math.PI, 0, 0], [1, 1.2, 1]); applyStyle(g); return { g, v: new THREE.Vector3((Math.random() - 0.5) * 3, k > 0 ? 6 : 1, k * 2.5) }; });
    const m = model(d); m.g.scale.setScalar(1.7); m.g.position.set(nx, 1.2, nz); s.g.add(m.g); s.born = { m, t: 0, name: d.nom };
    family.push(d); keep(); call(); sound.star(); sound.cheer?.(); ctx.confetti.burst(before.set(C.x + nx, 2.6, C.z + nz), 110, 8, 0.6, '#ffd23f');
    run.status(`Il s’appelle ${d.nom} !`, `Dragonnets élevés : ${family.length}`); cue(run, 'Crac… Le voilà !');
  }
  // ---------- Le jeu des trois œufs ----------
  const place = (s, e, x, y = 0) => e.g.position.set(s.home[0] + y * 0.9, 0.12, s.home[1] + (x - 1) * -1.75);
  function melange(run) { const s = run.s; s.round++; s.phase = 'montre'; s.t = 0; s.hide = Math.floor(run.random() * 3); s.swaps = 3 + s.round; s.turn = null; s.eggs.forEach((e, i) => { e.x = i; place(s, e, i); }); s.at = 1; cue(run, 'Regardez où il se cache…'); }
  function suivre(run, dt) {
    const s = run.s, hid = s.eggs[s.hide]; s.t += dt;
    const show = s.phase === 'montre' ? Math.max(0, 1 - Math.max(0, s.t - 1.4) * 2) : s.phase === 'reponse' ? Math.min(1, s.t * 3) : 0;
    s.eggs.forEach((e) => { e.g.children[0].parent.scale.y = 1; if (e === hid || (s.phase === 'reponse' && e === s.eggs[s.pick])) e.g.position.y = 0.12 + show * 1.7; else e.g.position.y = 0.12; });
    s.baby.g.visible = show > 0.05; s.baby.g.position.set(hid.g.position.x, 0.55, hid.g.position.z); s.baby.g.rotation.y = 1.57; s.baby.fly(dt, run.time, { rest: true, open: s.phase === 'reponse' && s.good ? 1 : 0 });
    s.hint.visible = s.phase === 'choix';
    if (s.phase === 'montre' && s.t > 2.1) { s.phase = 'melange'; s.t = 0; cue(run, 'Ne le quittez pas des yeux !'); }
    if (s.phase === 'melange') {
      const T = Math.max(0.2, (0.62 - s.round * 0.035) / set.opt('caractere'));
      if (!s.turn) { if (s.swaps-- <= 0) { s.phase = 'choix'; s.t = 0; cue(run, 'Où est-il ? Gauche, droite, puis A.'); return; } const [a, b] = run.shuffle([0, 1, 2]); s.turn = { a: s.eggs[a], b: s.eggs[b], k: 0 }; sound.hiss(0.15, { freq: 700, gain: 0.14 }); }
      const q = s.turn; q.k = Math.min(1, q.k + dt / T); const e = q.k * q.k * (3 - 2 * q.k), lift = Math.sin(q.k * Math.PI);
      place(s, q.a, q.a.x + (q.b.x - q.a.x) * e, lift); place(s, q.b, q.b.x + (q.a.x - q.b.x) * e, -lift);
      if (q.k >= 1) { [q.a.x, q.b.x] = [q.b.x, q.a.x]; s.turn = null; }
    }
    if (s.phase === 'choix') { const st = run.p.steer?.x ?? 0; if (Math.abs(st) > 0.5 && !s.moved) { s.moved = true; s.at = clamp(s.at + Math.sign(st), 0, 2); sound.click(1); } if (Math.abs(st) < 0.3) s.moved = false; s.hint.position.set(s.home[0], 2.2 + Math.sin(run.time * 5) * 0.12, s.home[1] + (s.at - 1) * -1.75); }
    if (s.phase === 'reponse' && s.t > 1.9) { if (run.lives <= 0) return void run.end(false, 'Il est trop malin !'); if (s.round >= set.opt('tours')) return void run.end(true, 'Quel œil !'); melange(run); }
    run.status(`Mélange ${s.round} sur ${set.opt('tours')}`, `Bonnes réponses : ${run.score}`);
  }
  function devine(run) { const s = run.s; s.pick = s.eggs.findIndex((e) => e.x === s.at); s.good = s.pick === s.hide; s.phase = 'reponse'; s.t = 0; if (s.good) { run.score++; sound.star(); cue(run, 'Coucou ! Il était bien là.'); } else { run.lives--; run.flash(); sound.boing(); cue(run, 'Perdu ! Il se cachait ailleurs.'); } }

  Object.assign(set, attraction(ctx, {
    id: 'oeuf', name: 'La couveuse du dragon', at: [AT[0], AT[1], 2.2], label: 'S’occuper de l’œuf', verb: 'Couver',
    settings: [['coquille', 'Coquille', COQUILLES], ['caractere', 'Caractère', TEMPERAMENTS, 1], ['tours', 'Mélanges', TOURS, 1], ['compagnie', 'Votre dragonnet', COMPAGNIE]],
    defis: ['eclosion', 'gobelets'].map(defi), onSet: (k) => { if (k === 'coquille') pose(); },
    gestes: () => ({ up: { label: 'Faire cracher le dragonnet', run: () => { if (!baby) return void ctx.say('Faites d’abord éclore un œuf.'); fly = 1.2; sound.hiss(0.6, { freq: 900, to: 400, gain: 0.18 }); } }, down: { label: 'Changer de dragonnet', run: () => { if (family.length < 2) return void ctx.say('Faites éclore d’autres œufs pour agrandir la famille.'); family.unshift(family.pop()); keep(); call(); ctx.say(`${family.at(-1).nom} arrive !`); } } }),
    apercu: survol(ctx, { around: () => ({ x: C.x + nx, y: 1.5, z: C.z + nz, far: 4.4, high: 1.5, from: 1.4, span: 0.6 }) }),
  }));
  pose(); call();
  ctx.dragonnet = { set, get family() { return family; } };
  return set;
}
