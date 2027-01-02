// 40. Le bureau du journal : un grand livre ouvert sur vos derniers souvenirs, à décorer, à lire, et trois jeux
// de mémoire faits avec vos propres photos.
import { THREE, applyStyle, mat } from '../core.js';
import { sound } from '../audio.js';
import { paint, glow, box, cyl, cone, ball, put, group, board } from '../park/kit.js';
import { Journal } from '../journal.js';
import { M, attraction, survol, partie, cue, question, ORDRE } from './lieu.js';

const AT = [-17, 11.4], K = [-17, 17];
// Quand le journal est encore mince, des vues du parc complètent les jeux.
const VUES = [['Le Grand Canyon', 'canyon'], ['Le pays des bonbons', 'bonbons'], ['Le fond de l’océan', 'ocean'], ['La cité de Pétra', 'petra'], ['Le Taj Mahal', 'taj'], ['La Grande Muraille', 'muraille'], ['Le volcan', 'volcan'], ['Le Colisée', 'colisee'], ['Au-dessus des nuages', 'nuages'], ['Dans l’espace', 'espace'], ['La forêt', 'foret'], ['Le Machu Picchu', 'machu'], ['Les montagnes enneigées', 'neige'], ['Les dinosaures', 'dinos'], ['Venise', 'r-venise'], ['Le Nil', 'r-nil']];

export function bureau(ctx) {
  const set = {}, J = ctx.journal?.(), at = new THREE.Vector3(), bois = paint('#8a5a34', { rough: 0.9 }), clair = paint('#c9925a', { rough: 0.9 }), or = paint('#ffc531', { rough: 0.3, metal: 0.6 }), vert = paint('#4f9a46', { rough: 1 });
  // La gloriette, ses fleurs grimpantes, le pupitre et le livre géant.
  const g = group(ctx.still, K[0], 0, K[1]); put(g, cyl(4.6, 4.8, 0.3, 8), clair, [0, 0.1, 0], [0, 0.3927, 0]); for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.3927, x = Math.sin(a) * 4.1, z = Math.cos(a) * 4.1; put(g, cyl(0.12, 0.15, 3.7, 12), paint('#fff7ef', { rough: 0.6 }), [x, 2, z]); ctx.solid(K[0] + x, K[1] + z, { r: 0.25, tall: 4 }); for (let k = 0; k < 9; k++) { const t = k * 0.9; put(g, ball(0.13, 8, 6), vert, [x + Math.sin(t) * 0.16, 0.4 + k * 0.4, z + Math.cos(t) * 0.16]); if (k % 2) put(g, ball(0.09, 9, 6), paint(['#ff8ab8', '#ffffff', '#b58cf0'][(i + k) % 3]), [x + Math.sin(t) * 0.25, 0.45 + k * 0.4, z + Math.cos(t) * 0.25]); } }
  put(g, cone(5.3, 2, 8), paint('#5f8fd0', { rough: 0.8 }), [0, 4.85, 0], [0, 0.3927, 0]); put(g, ball(0.26, 16, 12), or, [0, 5.95, 0]); put(g, cyl(4.5, 4.5, 0.2, 8), paint('#fff7ef'), [0, 3.85, 0], [0, 0.3927, 0]);
  put(g, box(3.4, 0.9, 1.3, 0.06), bois, [0, 0.7, 0.9]); ctx.solid(K[0], K[1] + 0.9, { hw: 1.8, hd: 0.8, tall: 3 });
  put(g, cyl(0.16, 0.2, 0.3, 16), paint('#26306a', { rough: 0.2 }), [1.35, 1.3, 0.55]); put(g, cone(0.07, 0.8, 8), paint('#ffffff'), [1.42, 1.8, 0.55], [0, 0, -0.25], [1, 1, 0.25]); put(g, cyl(0.03, 0.05, 0.3, 8), or, [-1.55, 1.3, 0.6]); put(g, ball(0.14, 16, 12), glow('#ffe08a', 0.9, 2.8), [-1.55, 1.55, 0.6]);
  { const s = board('Mon journal', '#26306a', 3, 0.7); s.position.set(K[0], 3.45, K[1] - 4.15); s.rotation.y = Math.PI; ctx.live.add(s); }
  // Le livre : deux pages dessinées, une couverture, un signet.
  const livre = group(ctx.live, K[0], 2.02, K[1] + 0.75), pages = [-1, 1].map(() => { const c = Object.assign(document.createElement('canvas'), { width: 520, height: 620 }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c, t, m: mat('#ffffff', { map: t, realColor: '#ffffff', rough: 0.9 }) }; });
  livre.rotation.x = 0.42; const couv = group(livre);
  const relier = () => { for (const o of [...couv.children]) (o.removeFromParent(), o.geometry?.dispose()); const c = paint(J?.get('couverture') ?? '#b0303f', { rough: 0.6 }); for (const s of [-1, 1]) { put(couv, box(1.5, 1.86, 0.06, 0.03), c, [s * 0.74, 0, 0.09]); for (let i = 0; i < 4; i++) put(couv, box(1.4, 1.74, 0.02, 0.005), paint(i % 2 ? '#f4ead2' : '#fff8e8'), [s * 0.72, 0, 0.05 - i * 0.014]); for (const y of [-0.9, 0.9]) put(couv, box(0.12, 0.12, 0.08, 0.02), or, [s * 1.46, y, 0.09]); } put(couv, box(0.16, 1.86, 0.1, 0.03), c, [0, 0, 0.11]); put(couv, box(0.07, 2.3, 0.01, 0.003), paint('#ffc531'), [0.1, -0.2, -0.012]); applyStyle(couv); };
  pages.forEach((p, i) => put(livre, new THREE.PlaneGeometry(1.42, 1.72), p.m, [(i ? -1 : 1) * 0.72, 0, -0.012], [0, Math.PI, 0]));
  let vu = -1, retard = 0;
  const dessiner = () => { if (!J) return; vu = J.version; const n = J.pages.length, l = [J.pages[n - 2] ?? null, J.pages[n - 1] ?? null]; pages.forEach((p, i) => { J.page(p.c.getContext('2d'), 520, 620, l[i], n - 2 + i + 4); p.t.needsUpdate = true; }); retard = 0.6; };
  ctx.updaters.push((dt, time) => { if (!J) return; if (J.version !== vu) { relier(); dessiner(); } else if (retard > 0 && (retard -= dt) <= 0) { dessiner(); retard = 0; } livre.position.y = 2.02 + Math.sin(time * 1.3) * 0.02; });

  const DEFS = { flou: ['Le souvenir flou', 'La photo se précise peu à peu : plus vous trouvez tôt, plus vous marquez'], ordre: ['Dans quel ordre ?', 'Les photos défilent une fois. Remettez-les dans l’ordre'], morceaux: ['La photo en morceaux', 'Échangez les morceaux. Flèches : se déplacer. A : prendre, puis échanger'] };
  const album = (run) => { const vus = new Map(); for (const p of J?.souvenirs ?? []) if (p.img && !vus.has(p.n)) vus.set(p.n, p.img); return [...run.shuffle([...vus]), ...run.shuffle(VUES).map(([n, f]) => [n, `img/lieux/${f}.jpg`])]; };
  const defi = (mode) => ({
    id: `journal-${mode}`, name: DEFS[mode][0], kind: 'monde', freeze: true, rule: DEFS[mode][1], verb: mode === 'morceaux' ? 'Prendre' : 'Regarder', buttons: [{ key: 'a', label: mode === 'morceaux' ? 'Prendre ou échanger' : 'Regarder' }],
    arrows: mode === 'morceaux' ? { left: 'Case à gauche', up: 'Case du haut', right: 'Case à droite', down: 'Case du bas' } : { left: 'Réponse de gauche', up: 'Réponse du haut', right: 'Réponse de droite', down: 'Réponse du bas' },
    result: (run) => ({ flou: `Points : ${run.score} sur 24`, ordre: `Suites remises en ordre : ${run.score} sur 5`, morceaux: `Photos reconstituées : ${run.score} sur 3` })[mode],
    start(run) {
      const s = partie(ctx, run, { fov: 50, hide: true }); s.look(K[0] + 0.3, 3.35, K[1] - 3.5, K[0], 1.55, K[1] + 0.8); s.photo = document.createElement('div'); s.photo.className = `cliche ${mode}`; run.stage.append(s.photo); s.album = album(run); s.n = 0; s.pause = 0.8;
      if (mode === 'morceaux') { s.left = 150; photo(run); } else run.lives = 3;
    },
    action(run) { if (mode === 'morceaux') prendre(run); }, button() {},
    dir(run, way) { const s = run.s; if (mode === 'flou' && s.choix) deviner(run, way); if (mode === 'ordre' && s.attend) ranger(run, way); if (mode === 'morceaux' && !(s.fini > 0)) { const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[way], x = (s.cur % s.W) + dx, y = Math.floor(s.cur / s.W) + dy; if (x >= 0 && x < s.W && y >= 0 && y < s.H) { s.cur = y * s.W + x; sound.click(1); cases(run); } } },
    update(run, dt) { const s = run.s; s.t += dt; s.pause -= dt; ({ flou, ordre, morceaux })[mode](run, dt); },
    stop(run) { if (!run.s) return; question(run); run.s.photo.remove(); run.s.fin(...AT, 0); },
  });
  // ---------- Le souvenir flou ----------
  function flou(run, dt) {
    const s = run.s; run.status(`Points : ${run.score}`, `Photo ${Math.min(8, s.n + 1)} sur 8`);
    if (s.choix) { s.u += dt / 11; const k = Math.max(0, 1 - s.u); s.photo.firstChild.style.filter = `blur(${(k * 26).toFixed(1)}px) saturate(${(0.35 + (1 - k) * 0.65).toFixed(2)})`; s.photo.firstChild.style.transform = `scale(${(1 + k * 0.9).toFixed(3)})`; if (s.u > 1.25) deviner(run, null); return; }
    if (s.pause > 0) return; if (s.n >= 8) return void run.end(run.score >= 13, run.score >= 13 ? 'Quelle mémoire !' : 'Tout est encore un peu flou…');
    const [nom, src] = s.album[s.n % s.album.length], i = document.createElement('i'); i.style.backgroundImage = `url("${src}")`; i.style.filter = 'blur(26px)'; s.photo.replaceChildren(i); s.nom = nom; s.u = 0; s.choix = run.shuffle([nom, ...run.shuffle(s.album.filter(([n]) => n !== nom)).slice(0, 3).map((q) => q[0])]); question(run, 'Quel est ce souvenir ?', s.choix); cue(run, '');
  }
  function deviner(run, way) { const s = run.s, rep = way && s.choix[ORDRE.indexOf(way)]; s.choix = null; question(run); s.n++; s.pause = 1.5; const i = s.photo.firstChild; i.style.filter = i.style.transform = ''; if (rep === s.nom) { const pts = s.u < 0.4 ? 3 : s.u < 0.7 ? 2 : 1; run.score += pts; sound.star(); cue(run, ['', 'Trouvé !', 'Bien vu !', 'Incroyable !'][pts]); } else { run.lives--; run.flash(); sound.boing(); cue(run, s.nom); if (run.lives <= 0) run.end(false, 'Tout est encore un peu flou…'); } }
  // ---------- Dans quel ordre ? ----------
  const vignette = (src, cls = '') => { const i = document.createElement('i'); i.className = cls; i.style.backgroundImage = `url("${src}")`; return i; };
  function ordre(run) {
    const s = run.s; run.status(`Suites : ${run.score} sur 5`, s.attend ? `Photo ${s.k + 1} sur 4` : 'Regardez bien…'); if (s.pause > 0 || s.attend) return; if (s.phase !== 'film') { if (run.score >= 5) return void run.end(true, 'Votre mémoire est un album !'); s.suite = run.shuffle(s.album.slice(0, 12)).slice(0, 4); s.phase = 'film'; s.k = 0; }
    if (s.k < 4) { s.photo.className = 'cliche ordre'; s.photo.replaceChildren(vignette(s.suite[s.k][1])); cue(run, s.suite[s.k][0]); sound.click(2); s.k++; s.pause = Math.max(0.75, 1.9 - run.score * 0.25); return; }
    s.phase = ''; s.attend = run.shuffle(s.suite); s.k = 0; s.photo.className = 'cliche croix'; s.photo.replaceChildren(...s.attend.map(([, src], i) => vignette(src, ORDRE[i]))); cue(run, 'De la première à la dernière !');
  }
  function ranger(run, way) { const s = run.s, i = ORDRE.indexOf(way), q = s.attend[i], node = s.photo.children[i]; if (node.classList.contains('pris')) return; if (q === s.suite[s.k]) { node.classList.add('pris'); node.dataset.n = s.k + 1; s.k++; sound.note(6 + s.k * 2, 0.15); if (s.k < 4) return; run.score++; sound.star(); cue(run, 'Dans l’ordre !'); } else { run.lives--; run.flash(); sound.boing(); cue(run, `C’était : ${s.suite[s.k][0]}`); if (run.lives <= 0) { s.attend = null; return void run.end(false, 'Les pages se sont mélangées…'); } } s.attend = null; s.phase = ''; s.pause = 1.4; }
  // ---------- La photo en morceaux ----------
  function photo(run) { const s = run.s; [s.W, s.H] = [[3, 2], [4, 2], [4, 3]][Math.min(2, run.score)]; s.src = s.album[run.score][1]; const n = s.W * s.H; do s.ordre = run.shuffle(Array.from({ length: n }, (_, i) => i)); while (s.ordre.filter((v, i) => v === i).length > 1); s.cur = 0; s.tenu = null; cases(run); cue(run, s.album[run.score][0]); }
  function cases(run) { const s = run.s, n = s.ordre.length; if (s.photo.children.length !== n) s.photo.replaceChildren(...Array.from({ length: n }, () => document.createElement('i'))); s.photo.style.setProperty('--w', s.W); s.photo.style.setProperty('--h', s.H); s.ordre.forEach((v, i) => { const c = s.photo.children[i]; c.style.backgroundImage = `url("${s.src}")`; c.style.backgroundSize = `${s.W * 100}% ${s.H * 100}%`; c.style.backgroundPosition = `${((v % s.W) / (s.W - 1)) * 100}% ${(Math.floor(v / s.W) / (s.H - 1)) * 100}%`; c.className = `${i === s.cur ? 'on' : ''} ${i === s.tenu ? 'tenu' : ''}`; }); }
  function prendre(run) { const s = run.s; if (s.fini > 0) return; if (s.tenu === null) s.tenu = s.cur; else { [s.ordre[s.tenu], s.ordre[s.cur]] = [s.ordre[s.cur], s.ordre[s.tenu]]; s.tenu = null; if (s.ordre.every((v, i) => v === i)) { run.score++; s.fini = 1.8; s.cur = -1; sound.star(); cue(run, 'Reconstituée !'); } } sound.click(3); cases(run); }
  function morceaux(run, dt) { const s = run.s; s.left -= dt; run.status(`Photos : ${run.score} sur 3`, `${Math.max(0, Math.ceil(s.left))} s`); if (s.fini > 0 && (s.fini -= dt) <= 0) { if (run.score >= 3) return void run.end(true, 'Pas un morceau ne manque !'); photo(run); } if (s.left <= 0) run.end(false, 'Il reste des morceaux sur la table…'); }

  const vue = survol(ctx, { around: () => ({ x: M.x + K[0], y: 1.75, z: M.z + K[1] + 0.75, far: 3.7, high: 1.6, from: Math.PI, span: 0.2 }) });
  Object.assign(set, attraction(ctx, {
    id: 'journal', name: 'Mon journal', at: [...AT, 2.4], label: 'Ouvrir mon journal', verb: 'Lire',
    settings: [['ton', 'Ton du récit'], ['couverture', 'Couverture'], ['papier', 'Papier'], ['cadre', 'Cadre des photos'], ['ecriture', 'Écriture'], ['collage', 'Autocollants']].map(([k, t]) => [k, t, Journal.LISTES[k], J?.style[k] ?? 0]),
    lire: (k) => J?.style[k], onSet: (k, v, chosen) => { J?.regle(k, chosen[k]); }, defis: ['flou', 'ordre', 'morceaux'].map(defi),
    gestes: () => ({ up: { label: 'Lire mon journal', run: () => J?.ouvrir() }, down: { label: 'Le décorer au hasard', run: () => { for (const [k, l] of Object.entries(Journal.LISTES)) J?.regle(k, Math.floor(Math.random() * l.length)); sound.star(); ctx.confetti.burst(at.set(M.x + K[0], 3, M.z + K[1]), 40, 3, 0.4, '#ffd23f'); } } }),
    apercu: vue,
  }));
  relier();
}
