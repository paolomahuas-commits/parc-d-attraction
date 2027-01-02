// 31. Le ballet de drones : on dessine sur une ardoise, et des centaines de drones le refont dans le ciel.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, put, group, board } from '../park/kit.js';
import { B, SEA, attraction, survol, partie, mount, cue, clamp, cran, smooth } from './lieu.js';
import { orchestre, WAYS } from './rythme.js';
import { AIRS } from './barbecue.js';

const AT = [-31, 5], W = 16, H = 11, CLE = 'parc.drones', SKY = [-31, 41, 82], MAX = 420;
const TONS = { r: '#ff4560', o: '#ff9a35', j: '#ffe03a', v: '#4fe07a', b: '#4a9bff', p: '#ff6fc0', m: '#b06bff', w: '#ffffff' }, CLES = Object.keys(TONS);
const NOMS = { r: 'rouge', o: 'orange', j: 'jaune', v: 'vert', b: 'bleu', p: 'rose', m: 'violet', w: 'blanc' };
// Les modèles : une lettre par couleur, un point pour le vide.
const MODELES = {
  dauphin: ['................', '.......bb.......', '.....bbbbbb.....', '...bbbbbbbbb....', '..bbbbbbbbbbb...', '.bbwbbbwwwbbbb..', 'bbbbbbwwww..bbb.', '...wwwww.....bb.', '....b.......bbbb', '...........bb..b', '................'],
  coeur: ['................', '...pp......pp...', '..rrrp....prrr..', '.rrrrrp..prrrrr.', '.rrwrrrrrrrrrrr.', '.rrrrrrrrrrrrrr.', '..rrrrrrrrrrrr..', '...rrrrrrrrrr...', '.....rrrrrr.....', '.......rr.......', '................'],
  phare: ['......jjjj......', 'jjj..jwwwwj..jjj', '.....rrrrrr.....', '......wwww......', '......rrrr......', '.....wwwwww.....', '.....rrrrrr.....', '....wwwwwwww....', '....rrrrrrrr....', 'bb.bbb.bbb.bbb.b', '..b...b...b...b.'],
  tortue: ['................', '.....vvvvvv.....', '...vvjvvvjvvv...', '..vvvvjvjvvvvv..', '..vjvvvjvvvjvvoo', '..vvvvjvjvvvvvoo', '...vvjvvvjvvv.o.', '....oo....oo....', '...oo......oo...', '................', '................'],
  fusee: ['.......rr.......', '......rrrr......', '.....wwwwww.....', '.....wwbbww.....', '.....wwbbww.....', '.....wwwwww.....', '....rwwwwwwr....', '...rrwwwwwwrr...', '...rr.oooo.rr...', '......ojjo......', '.......jj.......'],
  papillon: ['.mm..........mm.', 'mmpmm..w..wmmpmm', 'mppppmm.ww.mpppm', 'mppjppmwwmppjppm', '.mppppmwwmppppm.', '..mmmmmwwmmmmm..', '...oooowwoooo...', '..ooojoowooojoo.', '..oojjo.woojjoo.', '...ooo...ooo....', '................'],
  baleine: ['......b..b......', '.......bb.......', '.......b........', '...bbbbbbb....b.', '..bbbbbbbbbb.bbb', '.bbwbbbbbbbbbbb.', '.bbbbbbbbbbbbb..', '.wwwwwwwbbbbb...', '..wwwwwwwbbb....', '................', '................'],
  couronne: ['................', '.j.....jj.....j.', 'jrj...jmmj...jbj', '.jj...jjjj...jj.', '.jjj.jjjjjj.jjj.', '.jjjjjjjjjjjjjj.', '.jjrjjjbbjjjvjj.', '.jjjjjjjjjjjjjj.', '.oooooooooooooo.', '................', '................'],
};
const LIBELLES = { dauphin: 'Dauphin', coeur: 'Cœur', phare: 'Phare', tortue: 'Tortue', fusee: 'Fusée', papillon: 'Papillon', baleine: 'Baleine', couronne: 'Couronne' };
const vide = () => Array.from({ length: H }, () => '.'.repeat(W));
const valide = (m) => Array.isArray(m) && m.length === H && m.every((l) => typeof l === 'string' && l.length === W && /^[rojvbpmw.]+$/.test(l));
const lire = () => { try { const m = JSON.parse(localStorage.getItem(CLE)); if (valide(m)) return m; } catch { /* rien d'enregistré */ } return [...MODELES.papillon]; };
const TABLEAUX = [['Mon dessin', 'moi'], ...Object.keys(MODELES).map((k) => [LIBELLES[k], k])];
const TEINTES = [['Celles du dessin', null], ['Aurore', ['#5fffb0', '#4ad0ff', '#b06bff']], ['Feu', ['#ff3a2a', '#ff9a35', '#ffe03a']], ['Glace', ['#ffffff', '#9fe8ff', '#4a9bff']], ['Bonbon', ['#ff6fc0', '#ffe03a', '#8fe8ff']], ['Or', ['#ffe7a0', '#ffc531', '#fff7d8']]];
const NOMBRES = [['Cent drones', 100], ['Cent soixante', 160], ['Deux cent vingt', 220], ['Trois cents', 300], ['Quatre cents', 400]];
const ENVOLS = [['En vague', 'vague'], ['En spirale', 'spirale'], ['En pluie d’étoiles', 'pluie'], ['En tourbillon', 'tourbillon'], ['Ligne par ligne', 'lignes'], ['Dans le désordre', 'hasard']];
const VIES = [['Immobile', 'fixe'], ['Ondule', 'onde'], ['Tourne sur lui-même', 'tour'], ['Respire', 'souffle'], ['Scintille', 'scintille'], ['S’envole et revient', 'vole']];
const TAILLES = [['Petit', 0.75], ['Moyen', 1], ['Grand', 1.3], ['Immense', 1.65], ['Tout le ciel', 2.1]];

export function drones(ctx) {
  const set = {}, live = group(ctx.live), sombre = paint('#2b2440', { rough: 0.5, metal: 0.3 }), bois = paint('#8a5a30', { rough: 1 }), NUIT = { dusk: 1, night: 1 };
  let mien = lire();
  // L'ardoise, le radeau de départ et l'essaim.
  const table = group(ctx.still, AT[0], 0, AT[1] + 1.7); put(table, box(2.2, 1, 0.7, 0.1), sombre, [0, 0.5, 0]); put(table, box(2.4, 0.08, 1, 0.03), paint('#1c9fc4'), [0, 1.08, 0], [-0.3, 0, 0]); ctx.solid(AT[0], AT[1] + 1.7, { hw: 1.2, hd: 0.5, tall: 1.2 });
  { const sign = board('Ballet de drones', '#1c9fc4', 3.5, 0.7); sign.position.set(AT[0] - 5, 2.5, AT[1] + 1); sign.rotation.y = Math.PI; ctx.live.add(sign); for (const s of [-1, 1]) { put(ctx.still, cyl(0.05, 0.07, 2.6, 8), bois, [AT[0] - 5 + s * 1.8, 1.25, AT[1] + 1]); ctx.solid(AT[0] - 5 + s * 1.8, AT[1] + 1, { r: 0.2, tall: 3 }); } }
  put(ctx.still, box(16, 0.4, 9, 0.1), sombre, [SKY[0], SEA + 0.1, SKY[2] - 20]);
  const ecran = document.createElement('canvas'); ecran.width = W * 20; ecran.height = H * 20;
  const image = new THREE.CanvasTexture(ecran); image.colorSpace = THREE.SRGBColorSpace;
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.86), new THREE.MeshBasicMaterial({ map: image })); m.rotation.set(-1.27, 0, Math.PI, 'YXZ'); m.rotation.set(-Math.PI / 2 - 0.3, 0, Math.PI); m.position.set(AT[0], 1.14, AT[1] + 1.7); live.add(m); }
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const rond = document.createElement('canvas'); rond.width = rond.height = 64; { const g = rond.getContext('2d'), q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.28, 'rgba(255,255,255,.95)'); q.addColorStop(0.5, 'rgba(255,255,255,.28)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
  const essaim = new THREE.Points(geo, new THREE.PointsMaterial({ size: 3.1, map: new THREE.CanvasTexture(rond), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); essaim.frustumCulled = false; live.add(essaim);
  const vols = Array.from({ length: MAX }, (_, i) => ({ x: SKY[0] - 7 + (i % 24) * 0.6, y: SEA + 0.6, z: SKY[2] - 24 + Math.floor(i / 24) * 0.45, tx: 0, ty: 0, tz: 0, on: 0, wait: 0, c: new THREE.Color('#ffffff'), k: new THREE.Color('#ffffff') }));
  const c0 = new THREE.Color(); let temps = 0, leve = false, arrivee = 0;
  const peindre = (m, curseur) => { const g = ecran.getContext('2d'); g.fillStyle = '#12102b'; g.fillRect(0, 0, ecran.width, ecran.height); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = m[y][x]; g.fillStyle = k === '.' ? '#26224a' : TONS[k]; g.beginPath(); g.arc(x * 20 + 10, y * 20 + 10, k === '.' ? 2.5 : 8, 0, 7); g.fill(); } if (curseur) { g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.strokeRect(curseur[0] * 20 + 1, curseur[1] * 20 + 1, 18, 18); } image.needsUpdate = true; };
  const choisi = () => (set.opt('tableau') === 'moi' ? mien : MODELES[set.opt('tableau')]);
  // Répartir les drones sur les cases peintes ; « part » : la fraction déjà en place (dessin mystère).
  function former(m, { part = 1, envol = set.opt('envol'), melange } = {}) {
    const cases = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x] !== '.') cases.push([x, y, m[y][x]]);
    const n = cases.length ? Math.min(MAX, set.opt('nombre')) : 0, pas = 3.3, teintes = set.opt('teinte'); leve = n > 0; arrivee = 0;
    vols.forEach((d, i) => {
      if (i >= n * part) { d.on = 0; d.wait = Math.random() * 0.5; return; }
      const [x, y, k] = cases[(melange ? melange[i % cases.length] ?? i : i) % cases.length], tour = Math.floor(i / cases.length), a = tour * 2.4 + (x * 7 + y * 3) % 6, r = tour ? 1.15 : 0;
      d.tx = (W / 2 - 0.5 - x) * pas + Math.cos(a) * r; d.ty = (H / 2 - y) * pas + Math.sin(a) * r; d.tz = tour ? 0.3 : 0; d.on = 1; d.k.set(teintes ? teintes[(x + y) % teintes.length] : TONS[k]);
      const u = x / W, v = y / H; d.wait = { vague: u * 1.6, spirale: (Math.atan2(v - 0.5, u - 0.5) / 6.3 + 0.5) * 1.8, pluie: v * 1.4 + Math.random() * 0.5, tourbillon: Math.hypot(u - 0.5, v - 0.5) * 2, lignes: y * 0.17, hasard: Math.random() * 1.9 }[envol]; d.envol = envol; d.age = 0;
    });
    sound.hiss(1.4, { freq: 320, to: 760, gain: 0.12 });
  }
  const poser = () => { leve = false; for (const d of vols) { d.on = 0; d.wait = Math.random() * 1.2; } };
  ctx.updaters.push((dt) => {
    temps += dt; arrivee += dt; const T = set.opt('taille'), vie = set.opt('vie'), t = temps, doux = Math.min(1, dt * 1.9);
    essaim.visible = ctx.ciels.size > 0 || leve;
    for (let i = 0; i < MAX; i++) {
      const d = vols[i]; d.wait -= dt; let X = SKY[0] - 7 + (i % 24) * 0.6, Y = SEA + 0.6, Z = SKY[2] - 24 + Math.floor(i / 24) * 0.45, lum = 0.12;
      if (d.on && d.wait <= 0) {
        d.age += dt; let x = d.tx * T, y = d.ty * T, z = d.tz;
        if (vie === 'onde') { z += Math.sin(x * 0.16 + t * 2) * 2.4; y += Math.sin(x * 0.14 + t * 1.7) * 0.9; } if (vie === 'tour') { const a = t * 0.55; z = x * Math.sin(a); x *= Math.cos(a); } if (vie === 'souffle') { const q = 1 + Math.sin(t * 1.6) * 0.12; x *= q; y *= q; } if (vie === 'vole') { x += Math.sin(t * 0.5) * 9; y += Math.sin(t) * 2.4; }
        const k = smooth(d.age, 0, 2.4); if (d.envol === 'spirale' || d.envol === 'tourbillon') { const a = (1 - k) * (d.envol === 'spirale' ? 3.2 : 6), q = Math.cos(a), w = Math.sin(a), xx = x * q - y * w; y = x * w + y * q; x = xx; } if (d.envol === 'pluie') y += (1 - k) * 26;
        X = SKY[0] + x; Y = SKY[1] + y * 0.94; Z = SKY[2] + z; lum = 1.7 * (vie === 'scintille' ? 0.45 + 0.75 * Math.abs(Math.sin(t * 3 + i * 1.7)) : 1);
      }
      d.x += (X - d.x) * doux; d.y += (Y - d.y) * doux; d.z += (Z - d.z) * doux; d.c.lerp(c0.copy(d.on ? d.k : c0.set('#8fb8ff')).multiplyScalar(lum), Math.min(1, dt * 3));
      pos[i * 3] = d.x; pos[i * 3 + 1] = d.y; pos[i * 3 + 2] = d.z; col[i * 3] = d.c.r; col[i * 3 + 1] = d.c.g; col[i * 3 + 2] = d.c.b;
    }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
  });

  const DEFS = { dessin: ['Mon dessin dans le ciel', 'Peignez l’ardoise case par case, puis faites décoller les drones'], copie: ['Le modèle à recopier', 'Les cases qui clignotent ont perdu leur couleur : rendez-la-leur avant la fin du temps'], mystere: ['Le dessin mystère', 'Les drones arrivent un par un : devinez le dessin avant qu’il ne soit complet'] };
  const defi = (mode) => ({
    id: `drones-${mode}`, name: DEFS[mode][0], kind: 'monde', verb: mode === 'mystere' ? 'Un indice' : 'Peindre', freeze: true, rule: DEFS[mode][1],
    buttons: mode === 'mystere' ? [{ key: 'a', label: 'Un indice' }] : mode === 'dessin' ? [{ key: 'a', label: 'Peindre ou effacer' }, { key: 'x', label: 'Changer de couleur' }, { key: 'y', label: 'Faire décoller' }] : [{ key: 'a', label: 'Peindre' }, { key: 'x', label: 'Changer de couleur' }],
    arrows: mode === 'mystere' ? { left: 'Réponse de gauche', up: 'Réponse du haut', right: 'Réponse de droite', down: 'Réponse du bas' } : { left: 'Case à gauche', right: 'Case à droite', up: 'Case du haut', down: 'Case du bas' },
    result: (run) => (mode === 'dessin' ? `Émerveillement : ${run.score}` : mode === 'copie' ? `Cases réparées : ${run.score}` : `Dessins devinés : ${run.score}`),
    start(run) {
      const s = partie(ctx, run, { fov: 60, stiff: 4, ciel: NUIT }); s.ride = mount(ctx, run, new THREE.Group(), { pose: 'idle' }); s.cx = 8; s.cy = 5; s.ton = 'p'; s.hold = 0;
      if (mode !== 'mystere') { s.cv = document.createElement('canvas'); s.cv.width = W * 34; s.cv.height = H * 34; s.cv.className = 'ardoise'; run.stage.append(s.cv); }
      if (mode === 'dessin') s.phase = 'table'; if (mode === 'copie') { s.left = 75; s.ronde = 0; abimer(run); } if (mode === 'mystere') { run.lives = 3; enigme(run); }
      s.dress();
    },
    dir(run, way) { geste(run, mode, way); },
    action(run) { const s = run.s; if (mode === 'mystere') { if (s.phase === 'choix') { s.part = Math.min(1, s.part + 0.12); s.aides++; former(MODELES[s.bon], { part: s.part, melange: s.melange }); } return; } if (s.phase === 'ciel') return void (sound.pop(), former(mien, { envol: run.pick(ENVOLS)[1] })); marquer(run, mode); },
    button(run, key) { const s = run.s; if (mode === 'mystere' || s.phase === 'ciel') return; if (key === 'x') { s.ton = CLES[(CLES.indexOf(s.ton) + 1) % CLES.length]; sound.note(CLES.indexOf(s.ton), 0.12); } if (mode !== 'dessin') return; if (key === 'y') decoller(run); },
    update(run, dt) {
      const s = run.s, st = s.ride.steer(), m = Math.hypot(st.x, st.y); s.t += dt; if (mode === 'mystere' || s.phase === 'ciel') { const c = cran(s, st); if (c) geste(run, mode, c); } else if (m > 0.5) { s.hold -= dt; if (s.hold <= 0) { geste(run, mode, Math.abs(st.x) > Math.abs(st.y) ? (st.x > 0 ? 'right' : 'left') : st.y > 0 ? 'up' : 'down'); s.hold = s.first ? 0.11 : 0.28; s.first = true; } } else { s.hold = 0; s.first = false; }
      s.ride.place(B.x + AT[0], 0, B.z + AT[1] + 0.5, 0, run.time); const h = s.ride.rider.body; h.hold(0, -0.25, 1.15, 0.45); h.hold(1, 0.2 + Math.sin(s.t * 5) * 0.1, 1.2, 0.45); s.look(AT[0] + Math.sin(s.t * 0.12), 2.5, AT[1] - 4.8, SKY[0], 33, SKY[2]);
      if (s.cv) ardoise(s, mode); ({ dessin: montrer, copie: reparer, mystere: deviner })[mode](run, dt);
    },
    stop(run) { if (!run.s) return; poser(); peindre(mien); run.s.fin(...AT, 0); },
  });
  const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(mien)); } catch { /* stockage plein ou refusé */ } peindre(mien); };
  const mettre = (m, x, y, k) => { const l = m[y]; m[y] = l.slice(0, x) + k + l.slice(x + 1); };
  function ardoise(s, mode) {
    const g = s.cv.getContext('2d'), m = mode === 'copie' ? s.copie : mien, L = 34; g.clearRect(0, 0, s.cv.width, s.cv.height); g.fillStyle = 'rgba(18,16,43,.86)'; g.beginPath(); g.roundRect(0, 0, s.cv.width, s.cv.height, 18); g.fill();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = m[y][x], manque = mode === 'copie' && s.trous.some((q) => q[0] === x && q[1] === y && !q[3]); g.fillStyle = manque ? `rgba(255,255,255,${0.35 + Math.abs(Math.sin(s.t * 5)) * 0.5})` : k === '.' ? '#332e5e' : TONS[k]; g.beginPath(); g.arc(x * L + 17, y * L + 17, manque ? 11 : k === '.' ? 3.5 : 13, 0, 7); g.fill(); }
    g.strokeStyle = TONS[s.ton]; g.lineWidth = 5; g.beginPath(); g.roundRect(s.cx * L + 2.5, s.cy * L + 2.5, L - 5, L - 5, 8); g.stroke();
    s.cv.hidden = s.phase === 'ciel';
  }
  function geste(run, mode, way) {
    const s = run.s;
    if (mode === 'mystere') { if (s.phase === 'choix') repondre(run, way); return; } if (s.phase === 'ciel') return;
    if (way === 'left') s.cx = (s.cx + W - 1) % W; if (way === 'right') s.cx = (s.cx + 1) % W; if (way === 'up') s.cy = (s.cy + H - 1) % H; if (way === 'down') s.cy = (s.cy + 1) % H; sound.click(1.2);
  }
  function marquer(run, mode) {
    const s = run.s;
    if (mode === 'dessin') { mettre(mien, s.cx, s.cy, mien[s.cy][s.cx] === s.ton ? '.' : s.ton); garder(); sound.note(CLES.indexOf(s.ton) + 2, 0.12); return; }
    const q = s.trous.find((o) => o[0] === s.cx && o[1] === s.cy && !o[3]); if (!q) return void sound.click(0.5);
    if (q[2] !== s.ton) { s.left -= 2; run.flash(); sound.boing(); cue(run, 'Ce n’est pas la bonne couleur : regardez ses voisines.'); return; }
    q[3] = true; mettre(s.copie, s.cx, s.cy, s.ton); run.score++; sound.star(); if (s.trous.every((o) => o[3])) { former(MODELES[s.nom]); cue(run, 'Le dessin est réparé !'); s.ronde++; s.left += 12; abimer(run); }
  }
  function decoller(run) { const s = run.s, cases = mien.join('').replace(/\./g, ''); if (cases.length < 12) return void cue(run, 'Peignez au moins douze cases.'); s.phase = 'ciel'; s.t2 = 0; s.cases = cases; s.o = orchestre(set.opt('musique')); former(mien); cue(run, 'Décollage !'); }
  function montrer(run, dt) {
    const s = run.s; if (s.phase === 'table') { run.status(`Cases peintes : ${mien.join('').replace(/\./g, '').length}`, `Couleur : ${NOMS[s.ton]}`); if (s.t < 6) cue(run, 'A : peindre. X : couleur. Y : faire décoller les drones.'); return; }
    s.t2 += dt; s.o.update(dt); const tons = new Set(s.cases).size, goal = Math.min(1000, 250 + Math.min(70, s.cases.length) * 6 + tons * 70); run.score = Math.round(goal * clamp(s.t2 / 9, 0, 1)); run.status(`Émerveillement : ${run.score}`, 'Votre dessin vole !'); if (Math.random() < dt * 0.6) ctx.ola?.(1.5);
    if (s.t2 > 15) { sound.cheer?.(); run.end(run.score >= 600, run.score >= 600 ? 'Toute la plage photographie votre dessin !' : 'Joli ! Ajoutez des cases et des couleurs pour l’éblouir.'); }
  }
  function abimer(run) { const s = run.s, noms = Object.keys(MODELES).filter((k) => k !== s.nom); s.nom = run.pick(noms); s.copie = [...MODELES[s.nom]]; const pleins = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = s.copie[y][x]; if (k !== '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => s.copie[y + b]?.[x + a] === k).length >= 2) pleins.push([x, y, k]); } s.trous = run.shuffle(pleins).slice(0, 4 + s.ronde); }
  function reparer(run, dt) { const s = run.s; s.left -= dt; const q = s.trous.filter((o) => !o[3]).length; run.status(`Cases réparées : ${run.score} sur 15`, `${Math.max(0, Math.ceil(s.left))} s · Couleur : ${NOMS[s.ton]}`); if (s.t < 5) cue(run, 'Rejoignez une case qui clignote. X : couleur. A : peindre.'); void q; if (run.score >= 15) return void run.end(true, 'Les drones vous remercient !'); if (s.left <= 0) run.end(false, 'Il restait des cases sans couleur.'); }
  function enigme(run) { const s = run.s, noms = Object.keys(MODELES), l = run.shuffle(noms.filter((k) => k !== s.bon)).slice(0, 4); s.choix = l; s.bon = run.pick(l); s.part = 0.08; s.aides = 0; s.phase = 'choix'; s.pause = 0; const n = MODELES[s.bon].join('').replace(/\./g, '').length; s.melange = run.shuffle(Array.from({ length: n }, (_, i) => i)); former(MODELES[s.bon], { part: s.part, melange: s.melange, envol: 'hasard' }); s.panneau?.remove(); s.panneau = document.createElement('div'); s.panneau.className = 'reponses'; s.panneau.innerHTML = WAYS.map((w, i) => `<b class="${w}">${{ left: '←', down: '↓', up: '↑', right: '→' }[w]} <span>${LIBELLES[l[i]]}</span></b>`).join(''); run.stage.append(s.panneau); }
  function repondre(run, way) {
    const s = run.s, nom = s.choix[WAYS.indexOf(way)]; s.phase = 'vu'; s.pause = 2.6; former(MODELES[s.bon]);
    if (nom === s.bon) { run.score++; sound.star(); cue(run, s.part < 0.45 ? 'Quel œil ! Deviné tout de suite.' : 'Bien vu !'); } else { run.lives--; run.flash(); sound.boing(); cue(run, 'Regardez : ce n’était pas celui-là.'); }
  }
  function deviner(run, dt) {
    const s = run.s; run.status(`Dessins devinés : ${run.score} sur 7`, s.phase === 'choix' ? `Drones en place : ${Math.round(s.part * 100)} %` : 'Le voici !');
    if (s.phase === 'vu') { s.pause -= dt; if (s.pause > 0) return; if (run.score >= 7) return void run.end(true, 'Rien ne vous échappe !'); if (run.lives <= 0) return void run.end(false, 'Le ciel garde son secret.'); enigme(run); return; }
    s.part += dt * 0.055; s.tick = (s.tick ?? 0) - dt; if (s.tick <= 0) { s.tick = 0.7; const n = Math.min(MAX, set.opt('nombre')) * Math.min(1, s.part); vols.forEach((d, i) => { if (i < n && !d.on) { const cases = []; const m = MODELES[s.bon]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (m[y][x] !== '.') cases.push([x, y, m[y][x]]); const [x, y, k] = cases[s.melange[i % cases.length]]; Object.assign(d, { tx: (W / 2 - 0.5 - x) * 3.3, ty: (H / 2 - y) * 3.3, tz: 0, on: 1, wait: Math.random() * 0.5, age: 0 }); d.k.set(TONS[k]); } }); }
    if (s.part >= 1.25) repondre(run, '');
  }
  const vue = survol(ctx, { around: () => ({ x: B.x + SKY[0], y: 31, z: B.z + SKY[2], far: 78, high: -27, from: Math.PI, span: 0.04 }), close: () => { ctx.ciels.delete('drones'); poser(); } });
  Object.assign(set, attraction(ctx, {
    id: 'drones', name: 'Le ballet de drones', at: [...AT, 2.2], label: 'Piloter les drones', verb: 'Dessiner',
    settings: [['tableau', 'Dessin', TABLEAUX, 1], ['teinte', 'Couleurs', TEINTES], ['nombre', 'Drones', NOMBRES, 2], ['envol', 'Décollage', ENVOLS], ['vie', 'Mouvement', VIES, 1], ['taille', 'Taille', TAILLES, 1], ['musique', 'Musique', AIRS]],
    defis: ['dessin', 'copie', 'mystere'].map(defi), onSet: (k) => { if (k === 'musique') { const m = set.opt('musique'); m.notes.slice(0, 8).forEach((n, i) => sound.tone(m.base * 2 ** (n / 12), 0.3, { type: m.son, gain: 0.07, delay: (i * 60) / m.bpm })); return; } if (['tableau', 'teinte', 'nombre', 'envol'].includes(k)) { if (k === 'envol') for (const d of vols) Object.assign(d, { x: SKY[0], y: SEA + 1, z: SKY[2] - 20 }); former(choisi()); } },
    gestes: () => ({ up: { label: leve ? 'Poser les drones' : 'Faire décoller', run: () => { if (leve) { poser(); ctx.ciels.delete('drones'); } else { ctx.ciels.set('drones', NUIT); former(choisi()); } } }, down: set.opt('tableau') === 'moi' ? { label: 'Effacer mon ardoise', run: () => { mien = vide(); garder(); sound.hiss(0.3, { freq: 1500, gain: 0.2 }); ctx.say('Ardoise vide : à vous de dessiner.'); } } : { label: 'Dessin suivant', run: () => { set.chosen.tableau = (set.chosen.tableau + 1) % TABLEAUX.length; ctx.ciels.set('drones', NUIT); former(choisi()); ctx.say(`${TABLEAUX[set.chosen.tableau][0]}.`); } } }),
    apercu: { ...vue, open(q) { ctx.ciels.set('drones', NUIT); former(choisi()); vue.open(q); } },
  }));
  peindre(mien); applyStyle(live); void glow;
}
