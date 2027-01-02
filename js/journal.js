// 40. Le journal de bord : chaque manège, chaque défi laisse une page, avec sa photo prise sur le vif et
// une phrase dans le ton choisi. Ce fichier est toujours chargé ; le bureau de « Chez vous » le décore.
import { sound } from './audio.js';
import { t as tr } from './fete/langue.js';

const CLE = 'parc.journal-bord', PHOTOS = 24, PAGES = 60, W = 240, H = 150;
const lire = (cle, sinon) => { try { return JSON.parse(localStorage.getItem(cle)) ?? sinon; } catch { return sinon; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); return true; } catch { return false; } };
export const TONS_RECIT = [['Conte de fées', 'conte'], ['Carnet d’explorateur', 'explo'], ['Journal télévisé', 'tele'], ['Journal de pirate', 'pirate'], ['Reportage sportif', 'sport'], ['Lettre à un ami', 'lettre']];
export const COUVERTURES = [['Cuir rouge', '#b0303f'], ['Bleu nuit', '#26306a'], ['Vert sapin', '#1f6b4a'], ['Violet', '#7c4fd0'], ['Rose bonbon', '#ff7ab8'], ['Soleil', '#f0a92a'], ['Turquoise', '#16a3a0'], ['Noir élégant', '#2b2836']];
export const PAPIERS = [['Crème', ['#fff7e4', '#4a3a2c', 'uni']], ['Cahier d’école', ['#fdfdff', '#2f3f8f', 'lignes']], ['Parchemin', ['#ecd6a4', '#5a3818', 'taches']], ['Papier à pois', ['#fff0f6', '#8a2a5c', 'pois']], ['Papier étoilé', ['#232a5e', '#ffe9b0', 'etoiles']], ['Papier quadrillé', ['#f6fff6', '#1f5a3a', 'carreaux']]];
export const CADRES = [['Photo instantanée', 'polaroid'], ['Cadre doré', 'dore'], ['Ruban adhésif', 'ruban'], ['Timbre', 'timbre'], ['Pellicule de film', 'film'], ['Cœurs', 'coeurs']];
export const ECRITURES = [['Manuscrite', 'italic 600 26px "Segoe Script","Bradley Hand","Comic Sans MS",cursive'], ['Ronde', '700 25px system-ui,sans-serif'], ['Machine à écrire', '600 23px "Courier New",monospace'], ['Livre ancien', 'italic 600 26px Georgia,serif'], ['Grand titre', '900 25px system-ui,sans-serif']];
export const COLLAGES = [['Étoiles', '★'], ['Cœurs', '♥'], ['Fleurs', '✿'], ['Notes de musique', '♪'], ['Soleils', '☀'], ['Flocons', '❄']];
const RECITS = {
  conte: { debut: 'Il était une fois un grand parc enchanté…', gagne: ['Et le héros triompha, sous les vivats du royaume.', 'La bonne fée l’avait prédit : ce fut une victoire.'], essai: ['L’épreuve fut rude, mais le héros n’avait pas dit son dernier mot.', 'Le dragon gagna cette fois. Une fois seulement.'], lieu: ['Un carrosse merveilleux l’emporta plus haut que les tours.', 'Il découvrit un lieu dont parlent toutes les légendes.'], gout: ['On lui servit un festin digne d’un roi.'] },
  explo: { debut: 'Expédition, premier jour. Le moral est excellent.', gagne: ['Objectif atteint. L’équipe plante son drapeau.', 'Réussite totale ! À signaler aux autres explorateurs.'], essai: ['Terrain difficile. Nouvelle tentative prévue bientôt.', 'L’expédition rebrousse chemin, riche d’expérience.'], lieu: ['Découverte remarquable, notée aussitôt sur la carte.', 'Altitude, vent, frissons : tout a été mesuré.'], gout: ['Provisions excellentes. Il n’en reste plus rien.'] },
  tele: { debut: 'Mesdames et messieurs, bonsoir. Voici les titres.', gagne: ['Victoire historique aujourd’hui, selon tous nos témoins.', 'Un exploit ! Nos envoyés spéciaux en tremblent encore.'], essai: ['Une défaite de justesse. Les experts réclament une revanche.', 'Coup dur ce soir, mais la foule reste debout.'], lieu: ['En direct : des cris de joie entendus dans tout le parc.', 'Notre reporter y est monté. Il n’est pas redescendu le même.'], gout: ['Gastronomie : une dégustation très remarquée.'] },
  pirate: { debut: 'Par mille sabords, quelle journée, moussaillons !', gagne: ['Le trésor est à nous ! Double ration pour l’équipage.', 'Victoire ! Même le perroquet en est resté muet.'], essai: ['Coulés, mais pas vaincus. Nous reviendrons !', 'Tonnerre ! La mer était contre nous.'], lieu: ['Terre en vue, et quelle terre !', 'Ça tanguait plus fort que dans une tempête.'], gout: ['On a tout mangé, jusqu’au fond de la cale.'] },
  sport: { debut: 'Le stade est plein, la journée peut commencer !', gagne: ['Quel final ! Une performance de très haut niveau.', 'C’est gagné ! Le public se lève comme un seul homme.'], essai: ['Une belle résistance. Le match retour sera passionnant.', 'Il a manqué si peu… On en reparlera longtemps.'], lieu: ['Sensations fortes, technique parfaite, sourire immense.', 'Une échauffourée de frissons du départ à l’arrivée.'], gout: ['Pause ravitaillement, menée à un rythme record.'] },
  lettre: { debut: 'Cher ami, il faut absolument que je te raconte.', gagne: ['J’ai gagné ! Tu aurais dû voir ma tête.', 'Tu ne vas pas me croire : j’ai réussi du premier coup, ou presque.'], essai: ['J’ai perdu, mais j’ai tellement ri que cela ne compte pas.', 'La prochaine fois, tu viens m’aider, d’accord ?'], lieu: ['J’ai pensé à toi tout le long. Il faudra y retourner ensemble.', 'C’était si beau que j’en ai oublié de crier.'], gout: ['Je t’en aurais bien gardé, mais il ne reste rien.'] },
};
const GENRE = { gagne: 'gagne', essai: 'essai', goûters: 'gout' };
const images = new Map();
const image = (src) => { if (!images.has(src)) { const i = new Image(); i.src = src; images.set(src, i); } return images.get(src); };

export class Journal {
  constructor({ carnet, defis, players }) {
    Object.assign(this, { carnet, defis, players });
    this.pages = lire(CLE, []);
    this.style = { ton: 0, couverture: 0, papier: 0, cadre: 0, ecriture: 0, collage: 0, ...lire('parc.journal-style', {}) };
    for (const [k, l] of Object.entries(Journal.LISTES)) this.style[k] = (Number(this.style[k]) || 0) % l.length;
    this.vues = new WeakMap(); this.wait = new WeakMap(); this.attente = []; this.want = null; this.version = 0;
  }
  static LISTES = { ton: TONS_RECIT, couverture: COUVERTURES, papier: PAPIERS, cadre: CADRES, ecriture: ECRITURES, collage: COLLAGES };
  get(k) { return Journal.LISTES[k][this.style[k]][1]; }
  regle(k, i) { this.style[k] = i; ecrire('parc.journal-style', this.style); this.version++; }

  // Un manège, un stand, une gourmandise : la photo viendra quelques secondes plus tard, en pleine action.
  note(genre, nom) {
    if (this.pages.some((p) => p.n === nom && p.g === genre && Date.now() - p.t < 180000)) return;
    const page = this.ajoute(genre, nom, null); this.attente.push({ page, dans: genre === 'goûters' ? 2.5 : genre === 'manèges' ? 9 : 6 });
  }
  defi(run, win) {
    const vue = this.vues.get(run), img = vue?.toDataURL('image/jpeg', 0.62) ?? null;
    this.ajoute(win ? 'gagne' : 'essai', run.def.name, img, run.match?.players.length > 1 ? 1 : 0);
  }
  ajoute(g, n, img, duo = 0) {
    const page = { g, n, t: Date.now(), img, duo, v: Math.floor(Math.random() * 2) };
    this.pages.push(page); this.sauve(); return page;
  }
  sauve() {
    while (this.pages.length > PAGES) this.pages.shift();
    let reste = PHOTOS; for (let i = this.pages.length - 1; i >= 0; i--) if (this.pages[i].img && --reste < 0) this.pages[i].img = null;
    this.version++;
    // Mémoire pleine : on sacrifie les plus vieilles photos.
    for (let i = 0; i < PHOTOS && !ecrire(CLE, this.pages); i++) { const p = this.pages.find((q) => q.img); if (!p) break; p.img = null; }
  }
  update(dt, jeu) {
    if (!jeu || this.want) return;
    for (const a of this.attente) if ((a.dans -= dt) <= 0) { this.want = a; this.attente.splice(this.attente.indexOf(a), 1); return; }
    for (const run of this.defis().runs.values()) { if (run.over || run.lead) continue; const w = (this.wait.get(run) ?? 3.5) - dt; this.wait.set(run, w); if (w <= 0) { this.wait.set(run, 7); this.want = { run }; return; } }
  }
  // Juste après le dessin : le seul moment où l'image peut être relue.
  afterRender(canvas) {
    const w = this.want; if (!w) return; this.want = null;
    const c = (w.run && this.vues.get(w.run)) ?? Object.assign(document.createElement('canvas'), { width: W, height: H });
    // À deux, la moitié de l'écran du joueur ; sinon le milieu de l'image.
    const moitie = w.run && this.players.length > 1, left = moitie && w.run.p.n > 1 ? canvas.width / 2 : 0, large = moitie ? canvas.width / 2 : canvas.width, sw = Math.min(large, (canvas.height * W) / H), sh = (sw * H) / W;
    c.getContext('2d').drawImage(canvas, left + (large - sw) / 2, (canvas.height - sh) / 2, sw, sh, 0, 0, W, H);
    if (w.run) this.vues.set(w.run, c); else { w.page.img = c.toDataURL('image/jpeg', 0.62); this.sauve(); }
  }
  // Ce que l'on a fait avec chacun : les passants s'en souviennent.
  get souvenirs() { return this.pages.slice().reverse(); }
  phrase(p) { const r = RECITS[this.get('ton')], l = r[GENRE[p.g] ?? 'lieu']; return l[p.v % l.length]; }

  // ---------- Une page dessinée ----------
  page(g, w, h, p, numero = 0) {
    const [fond, encre, motif] = this.get('papier'), police = this.get('ecriture'), cadre = this.get('cadre'), k = w / 520;
    g.save(); g.fillStyle = fond; g.fillRect(0, 0, w, h); g.scale(k, k); const L = 520, T = h / k;
    g.fillStyle = g.strokeStyle = encre; g.globalAlpha = 0.16; g.lineWidth = 2;
    if (motif === 'lignes') { for (let y = 60; y < T; y += 34) g.fillRect(0, y, L, 2); g.globalAlpha = 0.4; g.fillStyle = '#ff5d6c'; g.fillRect(46, 0, 2, T); }
    if (motif === 'carreaux') { for (let y = 0; y < T; y += 26) g.fillRect(0, y, L, 1.5); for (let x = 0; x < L; x += 26) g.fillRect(x, 0, 1.5, T); }
    if (motif === 'pois') for (let y = 0; y < T; y += 44) for (let x = (y / 44) % 2 ? 22 : 0; x < L; x += 44) { g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
    if (motif === 'etoiles') { g.globalAlpha = 0.5; g.font = '16px system-ui'; for (let i = 0; i < 46; i++) g.fillText('✦', (i * 97) % L, (i * 61) % T); }
    if (motif === 'taches') for (let i = 0; i < 16; i++) { g.globalAlpha = 0.07; g.beginPath(); g.ellipse((i * 131) % L, (i * 211) % T, 50 + (i % 4) * 22, 30 + (i % 3) * 20, i, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ecris = (text, y, font, max = 430, pas = 34) => { g.font = font; let line = ''; for (const mot of text.split(' ')) { if (line && g.measureText(`${line} ${mot}`).width > max) { g.fillText(line, L / 2, y); y += pas; line = mot; } else line = line ? `${line} ${mot}` : mot; } g.fillText(line, L / 2, y); return y + pas; };
    if (!p) { ecris(tr(RECITS[this.get('ton')].debut), T * 0.4, police); g.font = '60px system-ui'; g.fillText(this.get('collage'), L / 2, T * 0.68); g.restore(); return; }
    const X = 80, Y = 96, PW = 360, PH = 225; ecris(tr(p.n), 52, `900 ${tr(p.n).length > 26 ? 24 : 30}px system-ui,sans-serif`, 470, 28);
    g.save(); g.translate(L / 2, Y + PH / 2); g.rotate(((numero % 3) - 1) * 0.035); g.translate(-L / 2, -Y - PH / 2);
    if (cadre === 'polaroid') { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(X - 10, Y - 6, PW + 28, PH + 50); g.fillStyle = '#ffffff'; g.fillRect(X - 14, Y - 14, PW + 28, PH + 52); }
    if (cadre === 'dore') { g.fillStyle = '#b8801a'; g.fillRect(X - 20, Y - 20, PW + 40, PH + 40); g.fillStyle = '#ffd35a'; g.fillRect(X - 15, Y - 15, PW + 30, PH + 30); g.fillStyle = '#c98f22'; g.fillRect(X - 6, Y - 6, PW + 12, PH + 12); }
    if (cadre === 'timbre') { g.fillStyle = '#ffffff'; g.fillRect(X - 16, Y - 16, PW + 32, PH + 32); g.fillStyle = fond; for (let x = X - 16; x <= X + PW + 16; x += 20) for (const y of [Y - 16, Y + PH + 16]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } for (let y = Y - 16; y <= Y + PH + 16; y += 20) for (const x of [X - 16, X + PW + 16]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); } }
    if (cadre === 'film') { g.fillStyle = '#1a1822'; g.fillRect(X - 20, Y - 30, PW + 40, PH + 60); g.fillStyle = '#f4f0e6'; for (let x = X - 10; x < X + PW + 10; x += 28) { g.fillRect(x, Y - 23, 15, 15); g.fillRect(x, Y + PH + 8, 15, 15); } }
    if (cadre === 'coeurs') { g.fillStyle = '#ff6f9f'; g.font = '34px system-ui'; for (let x = X; x <= X + PW; x += 36) { g.fillText('♥', x, Y - 8); g.fillText('♥', x, Y + PH + 8); } for (let y = Y; y <= Y + PH; y += 36) { g.fillText('♥', X - 8, y); g.fillText('♥', X + PW + 8, y); } }
    const pic = p.img && image(p.img);
    if (pic?.complete && pic.naturalWidth) { const r = Math.max(PW / pic.naturalWidth, PH / pic.naturalHeight), sw = PW / r, sh = PH / r; g.drawImage(pic, (pic.naturalWidth - sw) / 2, (pic.naturalHeight - sh) / 2, sw, sh, X, Y, PW, PH); } else { const q = g.createLinearGradient(X, Y, X + PW, Y + PH); q.addColorStop(0, '#8fd0ff'); q.addColorStop(1, '#ffc4dc'); g.fillStyle = q; g.fillRect(X, Y, PW, PH); g.fillStyle = '#ffffff'; g.font = '110px system-ui'; g.fillText(this.get('collage'), L / 2, Y + PH / 2); }
    if (cadre === 'ruban') { g.fillStyle = 'rgba(255,220,120,.85)'; for (const [x, y, a] of [[X, Y, -0.7], [X + PW, Y, 0.7], [X, Y + PH, 0.7], [X + PW, Y + PH, -0.7]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillRect(-44, -13, 88, 26); g.restore(); } }
    g.restore(); g.fillStyle = encre;
    const fin = ecris(tr(this.phrase(p)), Y + PH + 76, police);
    g.font = '700 19px system-ui,sans-serif'; g.globalAlpha = 0.75; const d = new Date(p.t); g.fillText(`${d.toLocaleDateString()} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}${p.duo ? ` · ${tr('À deux')}` : ''}`, L / 2, Math.min(T - 24, fin + 8));
    g.globalAlpha = 0.9; g.font = '34px system-ui'; g.fillStyle = ['#ff6f9f', '#ffb52e', '#3fb8ff', '#5fc46a'][numero % 4]; for (const [x, y] of [[34, 40], [486, 46], [40, T - 40], [482, T - 44]]) g.fillText(this.get('collage'), x, y);
    g.restore();
  }

  // ---------- Le livre ouvert ----------
  ouvrir(at = Math.max(0, this.pages.length - 1)) {
    const { node, panel } = this.carnet.view, d = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
    const chip = (text, run) => { const b = d('button', 'chip big', text); b.type = 'button'; b.addEventListener('click', () => { sound.unlock(); run(); }); return b; };
    panel.textContent = ''; const livre = d('div', 'livre'), c = d('canvas'); livre.style.setProperty('--c', this.get('couverture')); c.width = 520; c.height = 620; c.setAttribute('role', 'img'); livre.append(c);
    const n = this.pages.length, compte = d('p', 'note'); let i = Math.min(at, Math.max(0, n - 1));
    const voir = () => { const p = this.pages[i]; this.page(c.getContext('2d'), 520, 620, p, i); c.setAttribute('aria-label', p ? `${tr(p.n)}. ${tr(this.phrase(p))}` : tr('Votre journal est encore vide.')); compte.textContent = n ? `${i + 1} / ${n}` : ''; const pic = p?.img && image(p.img); if (pic && !pic.complete) pic.addEventListener('load', voir, { once: true }); };
    const tourne = (k) => { if (!n) return; i = (i + k + n) % n; sound.hiss(0.18, { freq: 2600, gain: 0.06 }); voir(); };
    const row = d('div', 'row wrap'); row.append(chip('Page précédente', () => tourne(-1)), chip('Page suivante', () => tourne(1)), chip('Première page', () => { i = 0; voir(); }), chip('Fermer', () => this.carnet.close()));
    panel.append(d('h2', '', 'Mon journal de bord'), livre, compte, row); if (!n) panel.append(d('p', 'note', 'Faites un manège ou un défi : sa page s’écrira toute seule, avec une photo.'));
    voir(); node.hidden = false; panel.scrollTop = 0; this.carnet.focusOpen();
  }
}
