// Souvenirs et partage : le mode photo (115), la carte postale au record (118), le lien ou code de défi (119)
// et le classement entre proches, gardé sur cet appareil (120).
import { sharingAllowed } from '../compte.js';
import { THREE } from '../core.js';
import { sound } from '../audio.js';
import { GAMES } from '../stands/index.js';
import { el, clamp } from './outils.js';
import { drawLogo, drawWheel } from './identite.js';
import { t } from './langue.js';

const FILTERS = [['Aucun', 'none'], ['Sépia', 'sepia(0.9)'], ['Noir et blanc', 'grayscale(1) contrast(1.1)'], ['Vif', 'saturate(1.7) contrast(1.08)'], ['Rétro', 'sepia(0.45) saturate(1.35) contrast(0.92) brightness(1.06)']];
const FRAMES = ['Aucun', 'Carte postale', 'Médaillon'];
const POSES = ['Saluer', 'Danser', 'Salto'];
const TAKE = 10; // secondes d'un extrait filmé à pied

// Les mêmes filtres, appliqués point par point à l'image enregistrée : tous les navigateurs le savent.
function colour(ctx, w, h, kind) {
  if (!kind) return;
  const image = ctx.getImageData(0, 0, w, h), d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const grey = r * 0.3 + g * 0.59 + b * 0.11;
    if (kind === 1 || kind === 4) {
      const k = kind === 1 ? 0.9 : 0.45;
      r += (grey * 1.16 + 18 - r) * k;
      g += (grey * 1.0 + 6 - g) * k;
      b += (grey * 0.78 - b) * k;
    }
    if (kind === 2) r = g = b = (grey - 128) * 1.12 + 128;
    if (kind === 3) {
      r = (grey + (r - grey) * 1.7 - 128) * 1.08 + 128;
      g = (grey + (g - grey) * 1.7 - 128) * 1.08 + 128;
      b = (grey + (b - grey) * 1.7 - 128) * 1.08 + 128;
    }
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
  }
  ctx.putImageData(image, 0, 0);
}

// ---------- Le code d'un défi ----------
// Court, sans caractères ambigus à recopier, avec une petite somme de contrôle contre les fautes de frappe.
const sum = (text) => [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1296, 7).toString(36).padStart(2, '0');
export function encodeChallenge(key, value, name) {
  const body = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([key, value, name])))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `PT-${sum(body)}${body}`;
}
export function decodeChallenge(code) {
  const m = /^\s*PT-([0-9a-z]{2})([A-Za-z0-9_-]{4,400})\s*$/.exec(String(code));
  if (!m || sum(m[2]) !== m[1]) return null;
  try {
    const bytes = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const [key, value, name] = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof key !== 'string' || key.length > 60 || !Number.isFinite(value) || value < 0 || value > 1e7) return null;
    return { key, value, name: String(name ?? '').slice(0, 12) || 'Un proche' };
  } catch {
    return null;
  }
}

export class Souvenir {
  constructor(fete) {
    this.fete = fete;
    this.filter = 0;
    this.frame = 0;
    this.pose_ = 0;
    this.want = false;
    this.orbit = { yaw: 0, pitch: 0.2, dist: 5, lift: 1.1 };
    this.laps = new Map();
  }

  // ---------- 120. Les records ----------
  // Les épreuves : nom affiché, unité, et le sens dans lequel on progresse.
  meta(key) {
    const [kind, id] = key.split(':');
    if (kind === 'stand') {
      const game = GAMES.find((g) => g.id === id);
      return game ? { label: game.name, unit: 'points', lower: false } : null;
    }
    if (kind === 'manege') {
      const ride = this.fete.game.park.plus.all.find((r) => r.id === id);
      return ride ? { label: `Sensations : ${ride.name}`, unit: 'sur 100', lower: false } : null;
    }
    if (kind === 'piste') {
      const track = this.fete.game.courses.tracks.find((c) => c.def.name === id);
      return track ? { label: `Piste : ${id}`, unit: 's', lower: true } : null;
    }
    const own = { labyrinthe: ['Labyrinthe végétal', 's', true], escalade: ['Mur d’escalade', 's', true], ver: ['Le Ver gourmand', 'points', false], mur: ['Mur de bonbons', 'points', false], pluie: ['Pluie d’étoiles', 'points', false] };
    return own[key] ? { label: own[key][0], unit: own[key][1], lower: own[key][2] } : null;
  }
  // Mes meilleurs résultats, d'où qu'ils viennent.
  mine() {
    const { read } = this.fete;
    const out = { ...read('palmares', {}) };
    for (const [id, score] of Object.entries(read('records', {}))) if (score > 0) out[`stand:${id}`] = score;
    for (const [id, r] of Object.entries(read('frissons', {}))) out[`manege:${id}`] = r.score;
    return out;
  }
  // Note un résultat ; renvoie vrai si c'est un nouveau record.
  score(key, value) {
    const meta = this.meta(key);
    if (!meta) return false;
    const all = this.fete.read('palmares', {});
    const old = all[key];
    if (old !== undefined && (meta.lower ? value >= old : value <= old)) return false;
    all[key] = value;
    this.fete.write('palmares', all);
    return old !== undefined;
  }
  get name() { return (this.fete.game.show.name || '').trim() || 'Moi'; }
  text(meta, value) { return `${value.toLocaleString('fr-FR')} ${meta.unit}`; }

  records() {
    const mine = this.mine(), friends = this.fete.read('proches', {});
    const keys = [...new Set([...Object.keys(mine), ...Object.keys(friends)])].filter((k) => this.meta(k));
    const items = keys.map((key) => {
      const meta = this.meta(key), board = this.board(key);
      const first = board[0];
      return {
        label: meta.label,
        sub: `${mine[key] !== undefined ? `Vous : ${this.text(meta, mine[key])}` : 'Pas encore essayé'}${board.length > 1 ? ` · en tête : ${first.name}` : ''}`,
        run: () => this.detail(key),
      };
    });
    items.push({ label: 'Entrer un code de défi', sub: 'Reçu d’un proche', run: () => this.enter() });
    this.fete.show({ title: 'Records et défis', text: items.length > 1 ? 'Touchez une épreuve pour voir le classement et lancer un défi.' : 'Jouez aux stands, grimpez ou bouclez une piste : vos records apparaîtront ici.', items });
  }
  board(key) {
    const meta = this.meta(key), mine = this.mine()[key];
    const list = [...(this.fete.read('proches', {})[key] ?? [])];
    if (mine !== undefined) list.push({ name: this.name, value: mine, me: true });
    return list.sort((a, b) => (meta.lower ? a.value - b.value : b.value - a.value)).slice(0, 8);
  }
  detail(key) {
    const meta = this.meta(key), board = this.board(key), mine = this.mine()[key];
    const table = el('<ol class="classement"></ol>');
    for (const row of board) {
      const li = el('<li><span></span><b></b></li>');
      li.querySelector('span').textContent = row.name;
      li.querySelector('b').textContent = this.text(meta, row.value);
      if (row.me) li.className = 'moi';
      table.append(li);
    }
    this.fete.show({
      title: meta.label,
      text: 'Classement entre proches, gardé sur cet appareil. Il s’enrichit des codes de défi que vous saisissez.',
      extra: table,
      items: [
        { label: 'Battez mon score', sub: 'Créer un code de défi', disabled: mine === undefined, run: () => this.challenge(key, mine) },
        { label: 'Carte postale', sub: 'Avec ce record', disabled: mine === undefined, run: () => this.postcard(key) },
        { label: 'Retour aux records', run: () => this.records() },
      ],
    });
  }

  // ---------- 119. Battez mon score ----------
  challenge(key, value) {
    // Sans prénom, le destinataire lira « Un proche » : deux « Moi » se confondraient.
    const meta = this.meta(key), code = encodeChallenge(key, value, (this.fete.game.show.name || '').trim());
    // Dans Claude, l'adresse de la page ne se partage pas : on transmet le code seul.
    const link = window.claude ? '' : `${location.origin}${location.pathname}#defi=${code}`;
    const message = `Battez mon score au Parc Tourbillon ! ${meta.label} : ${this.text(meta, value)}. ${link ? link : `Code du défi : ${code}`}`;
    const box = el('<div class="defi"><textarea readonly rows="4"></textarea></div>');
    const area = box.querySelector('textarea');
    area.value = message;
    area.addEventListener('focus', () => area.select());
    this.fete.show({
      title: 'Votre défi',
      text: link ? 'Envoyez ce message : le lien ouvre le parc avec votre défi.' : 'Envoyez ce message à un proche. Il saisira le code dans « Records et défis ».',
      extra: box,
      items: [
        {
          label: 'Copier le message',
          disabled: !sharingAllowed(),
          run: () => {
            const done = () => this.fete.game.toast('Message copié.');
            const byHand = () => { area.focus(); area.select(); this.fete.game.toast('Sélectionnez le texte, puis copiez-le.'); };
            if (navigator.clipboard?.writeText) navigator.clipboard.writeText(message).then(done, byHand);
            else byHand();
          },
        },
        { label: 'Retour', run: () => this.detail(key) },
      ],
    });
  }
  enter() {
    const box = el('<div class="defi"><input type="text" maxlength="420" autocomplete="off" spellcheck="false" placeholder="PT-…" aria-label="Code du défi"></div>');
    const input = box.querySelector('input');
    const accept = () => {
      if (!this.accept(input.value)) this.fete.game.toast('Ce code n’est pas reconnu. Vérifiez qu’il est complet.');
    };
    input.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') accept(); if (e.key === 'Escape') input.blur(); });
    this.fete.show({ title: 'Entrer un code de défi', text: 'Collez ou saisissez le code reçu.', extra: box, items: [{ label: 'Relever le défi', run: accept }, { label: 'Retour', run: () => this.records() }] });
  }
  accept(code) {
    const c = decodeChallenge(code);
    const meta = c && this.meta(c.key);
    if (!meta) return false;
    const friends = this.fete.read('proches', {});
    const list = (friends[c.key] ?? []).filter((r) => r.name !== c.name);
    list.push({ name: c.name, value: c.value });
    friends[c.key] = list.slice(-7);
    this.fete.write('proches', friends);
    this.fete.game.toast(`${c.name} vous défie : ${meta.label}, ${this.text(meta, c.value)}.`);
    this.detail(c.key);
    return true;
  }

  // ---------- 115. Le mode photo ----------
  start() {
    const { game } = this.fete;
    const p = game.players[0];
    if (game.app.mode !== 'walk' || p.guest.riding) return game.toast('Le mode photo s’ouvre pendant la promenade, à pied.');
    this.p = p;
    this.orbit = { yaw: p.walk.facing, pitch: 0.18, dist: 5, lift: 1.1 };
    this.fete.cine.play({
      kind: 'photo',
      pose: (out) => this.view(out),
      onStep: (dt) => { this.keys(dt); this.roll(dt); },
      onStop: () => { game.canvas.style.filter = ''; this.listen(false); if (this.take) game.plus.souvenirs.stopFilm(); },
      pad: (gamepad, dt, cross) => this.pad(gamepad, dt, cross),
      buttons: this.buttons(),
      help: t('Stick ou flèches : tourner · gâchettes ou molette : approcher'),
    });
    this.apply();
    this.listen(true);
  }
  // Les flèches et la molette tournent et approchent la vue, tant que le mode photo est ouvert.
  listen(on) {
    if (!this.onKey) {
      this.onKey = (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Minus', 'Equal'].includes(e.code)) return;
        if (e.type === 'keydown') e.preventDefault();
        if (this.held) this.held[e.code] = e.type === 'keydown';
      };
      this.onWheel = (e) => this.turn(0, 0, Math.sign(e.deltaY) * 0.6);
      this.onDrag = (e) => { if (e.buttons && e.target.id === 'cine') this.turn(-e.movementX * 0.006, e.movementY * 0.004, 0); };
    }
    this.held = on ? {} : null;
    const way = on ? 'addEventListener' : 'removeEventListener';
    window[way]('keydown', this.onKey, true);
    window[way]('keyup', this.onKey, true);
    window[way]('wheel', this.onWheel);
    window[way]('pointermove', this.onDrag);
  }
  buttons() {
    return [
      { label: `Pose : ${POSES[this.pose_]}`, run: () => this.strike() },
      { label: `Filtre : ${FILTERS[this.filter][0]}`, run: () => { this.filter = (this.filter + 1) % FILTERS.length; this.apply(); } },
      { label: `Cadre : ${FRAMES[this.frame]}`, run: () => { this.frame = (this.frame + 1) % FRAMES.length; this.apply(); } },
      { label: 'Prendre la photo', run: () => { this.want = true; } },
      ...(this.fete.game.plus.souvenirs.canFilm ? [{ label: this.take ? 'Arrêter le film' : 'Filmer 10 secondes', run: () => this.film() }] : []),
      { label: 'Quitter', run: () => this.fete.cine.stop() },
    ];
  }
  apply() {
    const { game } = this.fete;
    game.canvas.style.filter = FILTERS[this.filter][1] === 'none' ? '' : FILTERS[this.filter][1];
    const at = game.focus.el ? [...document.querySelectorAll('#cine .barre button')].indexOf(game.focus.el) : -1;
    this.fete.cine.setButtons(this.buttons());
    document.getElementById('cine').dataset.frame = String(this.frame);
    if (at >= 0) { game.focus.reset(); game.focus.show(); for (let i = 0; i < at; i++) game.focus.move('right'); }
  }
  strike() {
    this.p.walk.hero.perform(this.pose_);
    sound.pop();
    this.pose_ = (this.pose_ + 1) % POSES.length;
    this.apply();
  }
  view(out) {
    const { yaw, pitch, dist, lift } = this.orbit, at = this.p.walk.pos;
    out.target.set(at.x, at.y + lift, at.z);
    out.pos.set(at.x + Math.sin(yaw) * Math.cos(pitch) * dist, Math.max(0.3, at.y + lift + Math.sin(pitch) * dist), at.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    out.fov = 46;
    out.stiff = 12;
  }
  turn(dyaw, dpitch, dzoom) {
    const o = this.orbit;
    o.yaw += dyaw;
    o.pitch = clamp(o.pitch + dpitch, -0.2, 1.2);
    o.dist = clamp(o.dist + dzoom, 1.8, 14);
  }
  keys(dt) {
    const k = this.held;
    if (!k) return;
    this.turn(((k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0)) * dt * 1.8, ((k.ArrowUp ? 1 : 0) - (k.ArrowDown ? 1 : 0)) * dt, ((k.Minus ? 1 : 0) - (k.Equal ? 1 : 0)) * dt * 5);
  }
  pad(gamepad, dt, cross) {
    const { game, cine } = this.fete, on = (b) => gamepad.pressed.has(b);
    if (on('b')) return cine.stop(), true;
    this.turn((gamepad.lx + gamepad.rx) * dt * 1.8, -(gamepad.ly + gamepad.ry) * dt, (gamepad.lt - gamepad.rt) * dt * 5);
    if (!game.focus.active) game.focus.show();
    else if (cross === 'left' || cross === 'right') game.focus.move(cross);
    game.focus.idle = 0;
    if (on('a')) game.focus.click();
    if (on('y')) this.strike();
    if (on('x')) this.want = true;
    return true;
  }

  // ---------- 117. L'extrait vidéo, à pied ----------
  // La vue tourne doucement autour du promeneur pendant que l'on filme.
  film() {
    const { game } = this.fete, { souvenirs } = game.plus;
    if (this.take) return souvenirs.stopFilm();
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 2 * Math.round((640 * game.canvas.height) / game.canvas.width);
    const started = souvenirs.startFilm(canvas, 'parc-tourbillon', (clip) => {
      this.take = null;
      if (this.fete.cine.current?.kind === 'photo') this.fete.cine.stop();
      if (!clip) return game.toast('Le film n’a pas pu être gardé.');
      if (game.app.mode === 'walk') this.showFilm(clip);
    });
    if (!started) return game.toast('La vidéo n’est pas possible sur cet écran.');
    souvenirs.onFoot = true;
    this.take = { g: canvas.getContext('2d'), start: performance.now() };
    this.apply();
  }
  roll(dt) {
    if (!this.take) return;
    this.turn(dt * 0.3, 0, 0);
    // Dix vraies secondes, même sur un appareil qui peine.
    if (performance.now() - this.take.start >= TAKE * 1000) this.fete.game.plus.souvenirs.stopFilm();
  }
  showFilm(clip) {
    const video = el('<video class="image" controls autoplay loop muted playsinline></video>');
    if (this.filmUrl) URL.revokeObjectURL(this.filmUrl);
    video.src = this.filmUrl = URL.createObjectURL(clip.blob);
    // Là où l'aperçu n'est pas permis, il reste le bouton d'enregistrement.
    video.addEventListener('error', () => video.remove());
    const { plus, toast } = this.fete.game;
    this.fete.show({
      title: 'Votre film', text: 'Enregistrez-le, puis envoyez-le à qui vous voulez.', extra: video,
      items: [
        { label: 'Enregistrer la vidéo', run: () => plus.souvenirs.saveFilm().then(toast) },
        { label: 'Fermer', run: () => this.fete.screen.close() },
      ],
    });
  }

  // Appelé juste après le dessin de l'image : c'est le seul moment où l'on peut la relire.
  afterRender(canvas) {
    if (this.take) {
      // Le film garde le filtre choisi, que la toile du jeu ne porte qu'à l'écran.
      const { g } = this.take;
      g.filter = FILTERS[this.filter][1];
      g.drawImage(canvas, 0, 0, g.canvas.width, g.canvas.height);
    }
    if (!this.want) return;
    this.want = false;
    const { game, cine } = this.fete;
    const W = 1280, H = Math.round((W * canvas.height) / canvas.width);
    const shot = document.createElement('canvas');
    shot.width = W;
    shot.height = H;
    const g = shot.getContext('2d', { willReadFrequently: true });
    g.drawImage(canvas, 0, 0, W, H);
    colour(g, W, H, this.filter);
    const final = this.frame ? this.dress(shot, this.frame) : shot;
    const url = final.toDataURL('image/jpeg', 0.86);
    cine.flash();
    sound.clack();
    // Une copie plus petite pour l'album, qui tient dans la mémoire de l'appareil.
    const small = document.createElement('canvas');
    small.width = 640;
    small.height = Math.round((640 * final.height) / final.width);
    small.getContext('2d').drawImage(final, 0, 0, small.width, small.height);
    game.plus.souvenirs.keep({ photo: { url: small.toDataURL('image/jpeg', 0.8) }, name: 'Photo au parc' });
    game.envie()?.add('photos');
    game.wait(350, () => {
      cine.stop();
      this.showPicture(url, 'Votre photo', 'Elle est rangée dans votre album.', 'photo-parc-tourbillon');
    });
  }
  showPicture(url, title, text, file) {
    const img = el('<img class="image" alt="">');
    img.src = url;
    img.alt = title;
    const { plus, toast } = this.fete.game;
    this.fete.show({
      title, text, extra: img,
      items: [
        { label: 'Enregistrer l’image', run: () => plus.souvenirs.download(file, 'jpg', url).then(toast) },
        { label: 'Voir l’album', run: () => { this.fete.screen.close(); plus.openAlbum(); } },
        { label: 'Fermer', run: () => this.fete.screen.close() },
      ],
    });
  }

  // ---------- 118. La carte postale ----------
  dress(photo, kind, record = this.best()) {
    const W = photo.width, H = photo.height;
    const c = document.createElement('canvas');
    if (kind === 2) {
      c.width = c.height = Math.min(W, H);
      const g = c.getContext('2d'), s = c.width;
      g.fillStyle = '#1d2150';
      g.fillRect(0, 0, s, s);
      g.save();
      g.beginPath();
      g.arc(s / 2, s / 2, s * 0.45, 0, Math.PI * 2);
      g.clip();
      g.drawImage(photo, (W - s) / 2, (H - s) / 2, s, s, 0, 0, s, s);
      g.restore();
      g.strokeStyle = '#ffc531';
      g.lineWidth = s * 0.03;
      g.beginPath();
      g.arc(s / 2, s / 2, s * 0.46, 0, Math.PI * 2);
      g.stroke();
      return c;
    }
    const m = Math.round(W * 0.028), band = Math.round(W * 0.13);
    c.width = W + m * 2;
    c.height = H + m * 2 + band;
    const g = c.getContext('2d');
    g.fillStyle = '#fff8f0';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(photo, m, m);
    g.fillStyle = '#1d2150';
    g.textBaseline = 'middle';
    g.font = `400 ${Math.round(W * 0.045)}px Shrikhand, cursive`;
    g.fillText('Salutations du Parc Tourbillon !', m * 1.5, H + m * 1.5 + band * 0.34, W * 0.68);
    g.font = `800 ${Math.round(W * 0.022)}px Figtree, sans-serif`;
    g.fillText(record ? `Mon record : ${record}` : `Souvenir du ${new Date().toLocaleDateString('fr-FR')}`, m * 1.5, H + m * 1.5 + band * 0.74, W * 0.68);
    drawWheel(g, c.width - m - band * 0.55, H + m + band * 0.52, band * 0.3, 0.2);
    return c;
  }
  best(key) {
    const mine = this.mine();
    const k = key ?? Object.keys(mine).find((id) => this.meta(id));
    const meta = k && this.meta(k);
    return meta ? `${meta.label}, ${this.text(meta, mine[k])}` : '';
  }
  // La carte d'un record : la dernière photo de l'album, ou une vue dessinée du parc.
  postcard(key) {
    const { plus } = this.fete.game;
    const last = plus.souvenirs.album[0]?.url;
    const make = (image) => {
      const base = document.createElement('canvas');
      base.width = 1280;
      base.height = 720;
      const g = base.getContext('2d');
      if (image) g.drawImage(image, 0, 0, 1280, 720);
      else {
        const sky = g.createLinearGradient(0, 0, 0, 720);
        sky.addColorStop(0, '#3a2a78');
        sky.addColorStop(1, '#ff8ab0');
        g.fillStyle = sky;
        g.fillRect(0, 0, 1280, 720);
        g.save();
        g.translate(240, 130);
        drawLogo(g, 800, 460, {});
        g.restore();
      }
      this.showPicture(this.dress(base, 1, this.best(key)).toDataURL('image/jpeg', 0.86), 'Carte postale', 'Enregistrez-la, puis envoyez-la à qui vous voulez.', 'carte-postale-parc-tourbillon');
    };
    if (!last) return make(null);
    const img = new Image();
    img.onload = () => make(img);
    img.onerror = () => make(null);
    img.src = last;
  }

  // ---------- Les pistes au chronomètre ----------
  lap(walker, dt) {
    const { courses, toast } = this.fete.game;
    let run = this.laps.get(walker);
    if (walker.course !== courses) return void this.laps.delete(walker);
    if (!run) this.laps.set(walker, (run = { track: null, i: 0, done: 0, t: 0, off: 0, tick: 0 }));
    run.t += dt;
    run.tick -= dt;
    if (run.tick > 0) return;
    run.tick = 0.1;
    let best = null, at = 0, d = Infinity;
    for (const track of courses.tracks) {
      for (let i = 0; i < track.samples.length; i += 2) {
        const q = track.samples[i], e = (q.x - walker.pos.x) ** 2 + (q.z - walker.pos.z) ** 2;
        if (e < d) (d = e), (best = track), (at = i);
      }
    }
    if (d > 36) {
      // Hors piste plus de deux secondes : le tour est abandonné.
      if ((run.off += 0.1) > 2) run.track = null;
      return;
    }
    run.off = 0;
    if (run.track !== best) return void Object.assign(run, { track: best, i: at, done: 0, t: 0 });
    const n = best.samples.length;
    let step = at - run.i;
    if (step > n / 2) step -= n;
    if (step < -n / 2) step += n;
    run.i = at;
    run.done += step;
    if (Math.abs(run.done) < n - 3) return;
    const time = Math.round(run.t * 10) / 10;
    Object.assign(run, { done: 0, t: 0 });
    const record = this.score(`piste:${best.def.name}`, time);
    sound.star();
    toast(`Tour bouclé en ${time.toLocaleString('fr-FR')} s${record ? ' : record !' : ''}`);
    this.fete.saw('pistes');
    this.fete.once(`tour-${best.def.name}`) && (this.fete.jetons += 15);
  }
}
