// Les trois bornes de la salle d'arcade (142) et le mur d'escalade (140), jouables à la manette,
// au clavier ou au doigt. Tous les jeux et leurs dessins sont propres au parc.
import { sound } from '../audio.js';
import { el, clamp, COLORS } from './outils.js';
import { t } from './langue.js';

const W = 480, H = 480;
const pill = (g, x, y, w, h, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, Math.min(w, h) / 2);
  g.fill();
};
const star = (g, x, y, r, color) => {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.fill();
};
const disc = (g, x, y, r, color) => {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};
const back = (g, a, b) => {
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, a);
  sky.addColorStop(1, b);
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
};

// ---------- Le Ver gourmand : il s'allonge à chaque bonbon ----------
function ver() {
  const N = 20, C = W / N;
  let body = [[8, 10], [7, 10], [6, 10]], dir = [1, 0], next = dir, food = [14, 10], wait = 0, pace = 0.16;
  const place = () => {
    do food = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)];
    while (body.some(([x, y]) => x === food[0] && y === food[1]));
  };
  return {
    title: 'Le Ver gourmand', help: 'Dirigez-le vers les bonbons sans vous cogner.', score: 0, over: false,
    press(d) {
      const v = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[d];
      if (v && (v[0] !== -dir[0] || v[1] !== -dir[1])) next = v;
    },
    step(dt) {
      if (this.over || (wait += dt) < pace) return;
      wait = 0;
      dir = next;
      const head = [body[0][0] + dir[0], body[0][1] + dir[1]];
      if (head[0] < 0 || head[1] < 0 || head[0] >= N || head[1] >= N || body.slice(0, -1).some(([x, y]) => x === head[0] && y === head[1])) {
        this.over = true;
        return;
      }
      body.unshift(head);
      if (head[0] === food[0] && head[1] === food[1]) {
        this.score += 10;
        pace = Math.max(0.07, pace - 0.004);
        sound.pop();
        place();
      } else body.pop();
    },
    draw(g) {
      back(g, '#173a2a', '#0f2440');
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if ((i + j) % 2) { g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(i * C, j * C, C, C); }
      disc(g, (food[0] + 0.5) * C, (food[1] + 0.5) * C, C * 0.38, '#ff4f8b');
      disc(g, (food[0] + 0.38) * C, (food[1] + 0.36) * C, C * 0.1, '#fff');
      body.forEach(([x, y], i) => disc(g, (x + 0.5) * C, (y + 0.5) * C, C * (i ? 0.44 : 0.52), i % 2 ? '#8fd14f' : '#2fbf6a'));
      const [hx, hy] = body[0];
      for (const s of [-1, 1]) {
        const ex = (hx + 0.5 + dir[0] * 0.18 - dir[1] * 0.22 * s) * C, ey = (hy + 0.5 + dir[1] * 0.18 + dir[0] * 0.22 * s) * C;
        disc(g, ex, ey, C * 0.16, '#fff');
        disc(g, ex + dir[0] * 2, ey + dir[1] * 2, C * 0.08, '#1d2150');
      }
    },
  };
}

// ---------- Le Mur de bonbons : la balle, la raquette, les briques ----------
function mur() {
  let x = W / 2, ball = { x: W / 2, y: H - 46, vx: 0, vy: 0, stuck: true }, lives = 3, level = 1, bricks = [], move = 0;
  const build = () => {
    bricks = [];
    for (let r = 0; r < 4 + Math.min(3, level - 1); r++) for (let c = 0; c < 8; c++) bricks.push({ x: 6 + c * 59, y: 40 + r * 26, color: COLORS[(r + level) % 6] });
  };
  build();
  return {
    title: 'Mur de bonbons', help: 'Renvoyez la balle. Appuyez sur l’action pour la lancer.', score: 0, over: false,
    get lives() { return lives; },
    press(d) {
      if (d === 'act' && ball.stuck) { ball.stuck = false; ball.vx = 140 * (Math.random() < 0.5 ? -1 : 1); ball.vy = -290 - level * 25; }
    },
    hold(h) { move = (h.right ? 1 : 0) - (h.left ? 1 : 0); },
    point(px) { x = px; },
    step(dt) {
      if (this.over) return;
      x = clamp(x + move * 420 * dt, 48, W - 48);
      if (ball.stuck) { ball.x = x; ball.y = H - 46; return; }
      for (let i = 0; i < 3; i++) {
        const k = dt / 3;
        ball.x += ball.vx * k;
        ball.y += ball.vy * k;
        if (ball.x < 9 || ball.x > W - 9) { ball.vx = Math.abs(ball.vx) * (ball.x < 9 ? 1 : -1); sound.click?.(0.1); }
        if (ball.y < 9) ball.vy = Math.abs(ball.vy);
        if (ball.vy > 0 && ball.y > H - 40 && ball.y < H - 20 && Math.abs(ball.x - x) < 56) {
          const speed = Math.hypot(ball.vx, ball.vy), a = ((ball.x - x) / 56) * 1.05;
          ball.vx = Math.sin(a) * speed;
          ball.vy = -Math.cos(a) * speed;
          sound.note(5, 0.08);
        }
        const hit = bricks.findIndex((b) => ball.x > b.x - 8 && ball.x < b.x + 61 && ball.y > b.y - 8 && ball.y < b.y + 30);
        if (hit >= 0) {
          const b = bricks.splice(hit, 1)[0];
          if (ball.x < b.x || ball.x > b.x + 53) ball.vx *= -1;
          else ball.vy *= -1;
          this.score += 10;
          sound.note(7 + (hit % 6), 0.1);
        }
        if (ball.y > H + 12) {
          lives--;
          ball = { x, y: H - 46, vx: 0, vy: 0, stuck: true };
          if (!lives) this.over = true;
          return;
        }
      }
      if (!bricks.length) { level++; this.score += 100; sound.star(); build(); ball = { x, y: H - 46, vx: 0, vy: 0, stuck: true }; }
    },
    draw(g) {
      back(g, '#2e2458', '#5a2a6a');
      for (const b of bricks) { pill(g, b.x, b.y, 53, 20, b.color); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(b.x + 10, b.y + 4, 24, 4); }
      pill(g, x - 48, H - 36, 96, 14, '#ffc531');
      disc(g, ball.x, ball.y, 9, '#fff7ef');
      for (let i = 0; i < lives; i++) disc(g, 14 + i * 20, H - 10, 6, '#ff4f8b');
    },
  };
}

// ---------- Pluie d'étoiles : on attrape les étoiles, on évite les pétards ----------
function pluie() {
  let x = W / 2, move = 0, items = [], wait = 0, left = 40, lives = 3;
  return {
    title: 'Pluie d’étoiles', help: 'Attrapez les étoiles, évitez les pétards. Quarante secondes.', score: 0, over: false,
    get lives() { return lives; },
    get left() { return Math.ceil(left); },
    press() {},
    hold(h) { move = (h.right ? 1 : 0) - (h.left ? 1 : 0); },
    point(px) { x = px; },
    step(dt) {
      if (this.over) return;
      left -= dt;
      if (left <= 0) { this.over = true; return; }
      x = clamp(x + move * 440 * dt, 40, W - 40);
      if ((wait -= dt) <= 0) {
        wait = 0.22 + left / 130;
        const r = Math.random();
        items.push({ x: 24 + Math.random() * (W - 48), y: -20, v: 130 + Math.random() * 90 + (40 - left) * 4, kind: r < 0.18 ? 'petard' : r < 0.28 ? 'or' : 'etoile' });
      }
      for (const s of items) {
        s.y += s.v * dt;
        if (!s.gone && s.y > H - 58 && s.y < H - 24 && Math.abs(s.x - x) < 46) {
          s.gone = true;
          if (s.kind === 'petard') { lives--; sound.boom(); if (!lives) this.over = true; }
          else { this.score += s.kind === 'or' ? 50 : 10; sound.note(s.kind === 'or' ? 12 : 7, 0.1); }
        }
      }
      items = items.filter((s) => !s.gone && s.y < H + 30);
    },
    draw(g) {
      back(g, '#0d1440', '#3a2a78');
      for (let i = 0; i < 40; i++) disc(g, (i * 137) % W, (i * 89) % H, 1.2, 'rgba(255,255,255,0.5)');
      for (const s of items) {
        if (s.kind === 'petard') { disc(g, s.x, s.y, 14, '#2b2b33'); g.strokeStyle = '#ffb52e'; g.lineWidth = 3; g.beginPath(); g.moveTo(s.x + 6, s.y - 12); g.quadraticCurveTo(s.x + 18, s.y - 24, s.x + 12, s.y - 30); g.stroke(); disc(g, s.x + 12, s.y - 30, 4, '#ff4f8b'); }
        else star(g, s.x, s.y, s.kind === 'or' ? 18 : 13, s.kind === 'or' ? '#ffc531' : '#8fe0ff');
      }
      g.fillStyle = '#e2475f';
      g.beginPath();
      g.moveTo(x - 46, H - 52); g.lineTo(x + 46, H - 52); g.lineTo(x + 30, H - 12); g.lineTo(x - 30, H - 12);
      g.fill();
      pill(g, x - 50, H - 58, 100, 12, '#fff7ef');
      for (let i = 0; i < lives; i++) disc(g, 14 + i * 20, 14, 6, '#ff4f8b');
    },
  };
}

// ---------- Le mur d'escalade : la bonne main sur la bonne prise ----------
function escalade() {
  const TOP = 24;
  const holds = Array.from({ length: TOP }, (_, i) => (i < 2 ? i % 2 : Math.random() < 0.5 ? 0 : 1));
  let at = 0, time = 0, slip = 0, view = 0;
  return {
    title: 'Le mur d’escalade', help: 'Gauche ou droite : la main qui attrape la prise suivante. Une erreur et vous glissez.', score: 0, over: false, climb: true,
    get time() { return Math.round(time * 10) / 10; },
    press(d) {
      if (this.over || slip > 0 || (d !== 'left' && d !== 'right')) return;
      if ((d === 'right' ? 1 : 0) === holds[at]) {
        at++;
        sound.note(2 + (at % 10), 0.12);
        if (at >= TOP) { this.over = true; sound.cheer(); this.score = this.time; }
      } else {
        at = Math.max(0, at - 2);
        slip = 0.5;
        sound.hiss(0.35, { freq: 700, to: 200, gain: 0.25 });
      }
    },
    step(dt) {
      if (this.over) return;
      if (at > 0 || time > 0) time += dt;
      slip = Math.max(0, slip - dt);
      view += (at - view) * Math.min(1, dt * 8);
    },
    draw(g) {
      back(g, '#8fd4ff', '#e8cf94');
      g.fillStyle = '#c98a5a';
      g.fillRect(70, 0, W - 140, H);
      for (let i = 0; i < 90; i++) disc(g, 80 + ((i * 131) % (W - 160)), ((i * 71 + view * 62) % (H + 20)) - 10, 3, 'rgba(0,0,0,0.12)');
      const Y = (i) => H - 110 - (i - view) * 62;
      holds.forEach((side, i) => {
        const y = Y(i);
        if (y < -20 || y > H + 20) return;
        const x = W / 2 + (side ? 62 : -62);
        pill(g, x - 24, y - 11, 48, 22, COLORS[i % 6]);
        if (i === at) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 34, 0, 7); g.stroke(); }
      });
      if (Y(TOP) > -40) { g.fillStyle = '#ffc531'; g.fillRect(70, Y(TOP) - 30, W - 140, 16); star(g, W / 2, Y(TOP) - 46, 20, '#ff4f8b'); }
      // Le grimpeur.
      const py = H - 96 + (view - at) * 62 + slip * 40, px = W / 2 + (at ? (holds[at - 1] ? 18 : -18) : 0);
      g.strokeStyle = '#1d2150';
      g.lineWidth = 9;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(px, py + 8); g.lineTo(px, py + 44);
      g.moveTo(px, py + 44); g.lineTo(px - 22, py + 76);
      g.moveTo(px, py + 44); g.lineTo(px + 22, py + 76);
      const hand = at && holds[at - 1];
      g.moveTo(px, py + 14); g.lineTo(px - (hand ? 34 : 44), py + (hand ? 14 : -26));
      g.moveTo(px, py + 14); g.lineTo(px + (hand ? 44 : 34), py + (hand ? -26 : 14));
      g.stroke();
      disc(g, px, py - 6, 16, '#f2b98f');
      disc(g, px, py - 14, 14, '#e2475f');
    },
  };
}

export class Jeux {
  constructor(fete) {
    this.fete = fete;
    this.game = null;
    this.held = {};
    this.music = 'arcade';
    this.box = el(`<div id="jeu" hidden role="dialog" aria-modal="true"><div class="feuille">
      <header><h2></h2><p class="score" aria-live="polite"></p></header>
      <canvas width="${W}" height="${H}"></canvas>
      <p class="aide"></p>
      <div class="touches"><button type="button" data-d="left" aria-label="Gauche">◀</button><button type="button" data-d="up" aria-label="Haut">▲</button><button type="button" data-d="act" aria-label="Action">●</button><button type="button" data-d="down" aria-label="Bas">▼</button><button type="button" data-d="right" aria-label="Droite">▶</button></div>
      <div class="barre"><button type="button" class="chip" data-do="again">${t('Rejouer')}</button><button type="button" class="chip" data-do="quit">${t('Quitter')}</button></div>
    </div></div>`);
    document.body.append(this.box);
    this.canvas = this.box.querySelector('canvas');
    this.g = this.canvas.getContext('2d');
    this.scoreLine = this.box.querySelector('.score');
    this.box.querySelector('[data-do="again"]').addEventListener('click', (e) => { e.currentTarget.blur(); this.start(this.id); });
    this.box.querySelector('[data-do="quit"]').addEventListener('click', () => this.close());
    for (const b of this.box.querySelectorAll('.touches button')) {
      const d = b.dataset.d;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.held[d] = true; this.game?.press(d); });
      for (const type of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(type, () => (this.held[d] = false));
    }
    this.canvas.addEventListener('pointerdown', (e) => this.touch(e, true));
    this.canvas.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') this.touch(e, false); });
    window.addEventListener('keyup', (e) => {
      const d = this.direction(e.code);
      if (d) this.held[d] = false;
    });
  }
  get active() { return Boolean(this.game); }
  touch(e, down) {
    const r = this.canvas.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
    if (!this.game) return;
    this.game.point?.(x);
    if (!down) return;
    if (this.game.climb) this.game.press(x < W / 2 ? 'left' : 'right');
    else if (this.id === 'ver') this.game.press(Math.abs(x - W / 2) > Math.abs(y - H / 2) ? (x < W / 2 ? 'left' : 'right') : y < H / 2 ? 'up' : 'down');
    else this.game.press('act');
  }

  arcade(id) { this.music = 'arcade'; this.start(id); }
  climb() { this.music = null; this.start('escalade'); }
  start(id) {
    this.id = id;
    this.game = { ver, mur, pluie, escalade }[id]();
    this.done = false;
    this.held = {};
    this.box.hidden = false;
    this.box.querySelector('h2').textContent = t(this.game.title);
    const pad = this.fete.game.padActive();
    this.box.querySelector('.aide').textContent = t(this.game.help) + (pad ? ' ' + t('Manette : A agit, Y recommence, B quitte.') : '');
    this.box.dataset.kind = id;
    this.game.draw(this.g);
    // Ici les boutons de la manette jouent : aucun bouton de l'écran n'est mis en surbrillance.
    this.fete.game.focus.reset();
  }
  close() {
    this.game = null;
    this.box.hidden = true;
    this.fete.game.focus.reset();
  }
  direction(code) {
    return { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Space: 'act' }[code];
  }
  key(e) {
    if (e.code === 'Escape') { this.close(); return true; }
    const d = this.direction(e.code);
    if (!d) return false;
    e.preventDefault();
    this.held[d] = true;
    if (!e.repeat) this.game.press(d);
    return true;
  }
  pad(gamepad, dt, direction) {
    const on = (b) => gamepad.pressed.has(b);
    if (on('b')) return this.close(), true;
    if (on('y')) this.start(this.id);
    if (on('a') || on('rt')) {
      if (this.game.over) this.start(this.id);
      else this.game.press('act');
    }
    if (this.game?.climb) {
      // Sur le mur, on peut aussi utiliser X et B... ou les gâchettes, une par main.
      if (on('left') || on('lb') || on('lt')) this.game.press('left');
      if (on('right') || on('rb') || on('rt')) this.game.press('right');
    } else if (direction) this.game.press(direction);
    const held = gamepad.held;
    this.padHeld = { left: held.has('left') || gamepad.lx < -0.4, right: held.has('right') || gamepad.lx > 0.4 };
    return true;
  }

  update(dt) {
    const game = this.game;
    if (!game) return;
    game.hold?.({ left: this.held.left || this.padHeld?.left, right: this.held.right || this.padHeld?.right });
    game.step(Math.min(dt, 0.05));
    game.draw(this.g);
    let line = game.climb ? `${game.time.toLocaleString('fr-FR')} s` : `${t('Score')} : ${game.score}`;
    if (game.left !== undefined) line += ` · ${game.left} s`;
    const best = this.fete.photo.mine()[this.id];
    if (best !== undefined) line += ` · ${t('Record')} : ${best.toLocaleString('fr-FR')}${game.climb ? ' s' : ''}`;
    if (this.scoreLine.textContent !== line) this.scoreLine.textContent = line;
    if (game.over && !this.done) this.finish(game);
    if (game.over) {
      const g = this.g;
      g.fillStyle = 'rgba(12,10,40,0.72)';
      g.fillRect(0, H / 2 - 62, W, 124);
      g.fillStyle = '#fff7ef';
      g.textAlign = 'center';
      g.font = '400 36px Shrikhand, cursive';
      g.fillText(t(game.climb ? 'Au sommet !' : 'Partie terminée'), W / 2, H / 2 - 6);
      g.font = '800 20px Figtree, sans-serif';
      g.fillText(this.note, W / 2, H / 2 + 34);
    }
  }
  finish(game) {
    this.done = true;
    const value = game.climb ? game.time : game.score;
    const first = this.fete.photo.mine()[this.id] === undefined;
    const record = value > 0 && this.fete.photo.score(this.id, value);
    const won = game.climb ? (this.fete.once('escalade') ? 25 : 5) : Math.min(30, Math.floor(game.score / 40));
    this.fete.jetons += won;
    this.note = `${record ? `${t('Nouveau record')} ! ` : first ? '' : ''}+ ${won} ${t('jetons')}`;
    if (record) sound.cheer();
  }
}
