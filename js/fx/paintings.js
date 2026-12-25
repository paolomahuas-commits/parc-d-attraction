// Des fresques peintes pour chaque stand (33) et des intérieurs bien remplis (35).
import { THREE, rng, canvasMap } from './common.js';

const TAU = Math.PI * 2;
// Petits motifs dessinés à la main.
function disc(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, TAU);
  g.fill();
}
function star(g, x, y, r, color, turn = 0) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU - Math.PI / 2 + turn, d = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fill();
}
function box(g, x, y, w, h, color, radius = 6) {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x, y, w, h, radius);
  g.fill();
}
const SCENES = {
  chamboule(g) {
    // Une pyramide de boîtes qui vole en éclats.
    const can = (x, y, turn) => {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      box(g, -34, -48, 68, 96, '#d9dee8', 10);
      box(g, -34, -18, 68, 36, '#e2475f', 0);
      star(g, 0, 0, 14, '#ffd23f');
      g.restore();
    };
    [[360, 300, 0], [440, 300, 0], [520, 300, 0], [398, 200, -0.2], [486, 190, 0.35], [455, 82, 0.9], [610, 130, 1.4], [300, 120, -1.1]].forEach((c) => can(...c));
    disc(g, 180, 190, 54, '#c98a50');
    g.strokeStyle = '#fff8f0';
    g.lineWidth = 7;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.moveTo(40 + i * 12, 150 + i * 40);
      g.lineTo(116, 164 + i * 30);
      g.stroke();
    }
  },
  bowling(g) {
    for (const [x, y, turn] of [[470, 230, 0], [545, 210, 0.5], [405, 215, -0.6], [610, 140, 1.2], [350, 130, -1.3]]) {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.fillStyle = '#fffaf0';
      g.beginPath();
      g.ellipse(0, 40, 34, 72, 0, 0, TAU);
      g.fill();
      disc(g, 0, -46, 24, '#fffaf0');
      box(g, -22, -30, 44, 14, '#e2475f', 4);
      g.restore();
    }
    disc(g, 200, 260, 76, '#3b2a6f');
    for (const [x, y] of [[180, 236], [212, 228], [204, 262]]) disc(g, x, y, 10, '#120d26');
  },
  basket(g) {
    box(g, 470, 40, 200, 140, '#fffaf0');
    g.strokeStyle = '#e2475f';
    g.lineWidth = 9;
    g.strokeRect(530, 90, 80, 62);
    g.beginPath();
    g.ellipse(570, 180, 68, 16, 0, 0, TAU);
    g.stroke();
    g.strokeStyle = '#fffaf0';
    g.lineWidth = 3;
    for (let i = -3; i <= 3; i++) {
      g.beginPath();
      g.moveTo(570 + i * 20, 192);
      g.lineTo(570 + i * 11, 262);
      g.stroke();
    }
    g.setLineDash([14, 14]);
    g.beginPath();
    g.moveTo(130, 300);
    g.quadraticCurveTo(330, -40, 560, 160);
    g.stroke();
    g.setLineDash([]);
    disc(g, 150, 275, 58, '#f07a2a');
    g.strokeStyle = '#5a2c14';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(92, 275);
    g.lineTo(208, 275);
    g.moveTo(150, 217);
    g.lineTo(150, 333);
    g.stroke();
  },
  anneaux(g, r) {
    for (let i = 0; i < 7; i++) {
      const x = 90 + i * 98, c = i === 3 ? '#ffc531' : '#2f9a5a';
      box(g, x - 24, 210, 48, 130, c, 16);
      box(g, x - 10, 160, 20, 56, c, 8);
    }
    g.lineWidth = 13;
    for (const [x, y, c] of [[188, 172, '#e2475f'], [384, 168, '#4aa8ff'], [300, 70, '#ff7ab8'], [520, 96, '#ffd23f']]) {
      g.strokeStyle = c;
      g.beginPath();
      g.ellipse(x, y, 40, 14, r() * 0.6 - 0.3, 0, TAU);
      g.stroke();
    }
  },
  canards(g, r) {
    g.fillStyle = '#2f7fd8';
    g.fillRect(0, 230, 720, 130);
    g.strokeStyle = '#bfe4ff';
    g.lineWidth = 6;
    for (let y = 250; y < 340; y += 34) {
      g.beginPath();
      for (let x = 0; x <= 720; x += 20) g.lineTo(x, y + Math.sin(x / 26 + y) * 7);
      g.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const x = 110 + i * 165, y = 215 + (i % 2) * 28;
      g.fillStyle = '#ffd23f';
      g.beginPath();
      g.ellipse(x, y, 58, 38, 0, 0, TAU);
      g.fill();
      disc(g, x + 36, y - 42, 29, '#ffd23f');
      box(g, x + 56, y - 46, 30, 14, '#f07a2a', 7);
      disc(g, x + 46, y - 50, 5, '#1d2150');
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(x, y - 52, 13, 0, TAU);
      g.stroke();
    }
    for (let i = 0; i < 30; i++) disc(g, r() * 720, 236 + r() * 110, 2 + r() * 4, '#ffffff');
  },
  carabine(g, r) {
    for (let i = 0; i < 12; i++) star(g, 60 + r() * 600, 40 + r() * 120, 14 + r() * 22, ['#ffd23f', '#fffaf0', '#ff7ab8'][i % 3], r());
    g.save();
    g.translate(250, 270);
    g.rotate(-0.18);
    box(g, -180, -4, 190, 46, '#8a5a30', 16);
    box(g, -10, -2, 300, 20, '#4a4e5a', 8);
    box(g, -30, 18, 46, 46, '#4a4e5a', 8);
    g.restore();
    for (const [x, y] of [[560, 205], [620, 190], [668, 180]]) box(g, x, y, 34, 22, '#c98a50', 8);
  },
  marteau(g) {
    box(g, 330, 30, 60, 320, '#e2475f', 14);
    for (let i = 0; i < 10; i++) box(g, 340, 310 - i * 28, 40, 18, ['#2fbf6a', '#ffd23f', '#ff7a45', '#e2475f'][Math.floor(i / 3)], 5);
    disc(g, 360, 40, 34, '#ffc531');
    g.strokeStyle = '#fffaf0';
    g.lineWidth = 7;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.beginPath();
      g.moveTo(360 + Math.cos(a) * 46, 40 + Math.sin(a) * 46);
      g.lineTo(360 + Math.cos(a) * 80, 40 + Math.sin(a) * 80);
      g.stroke();
    }
    g.save();
    g.translate(520, 250);
    g.rotate(0.75);
    box(g, -12, -120, 24, 200, '#c98a50', 8);
    box(g, -68, -168, 136, 64, '#4a4e5a', 14);
    g.restore();
    star(g, 160, 190, 66, '#ffd23f', 0.2);
  },
  flechettes(g, r) {
    const colors = ['#e2475f', '#3f9bd8', '#f2b42c', '#22b39a', '#ff7ab8', '#ffd23f'];
    for (let i = 0; i < 16; i++) {
      const x = 70 + (i % 8) * 84 + r() * 20, y = 80 + Math.floor(i / 8) * 120 + r() * 26;
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x, y + 36);
      g.quadraticCurveTo(x + 14, y + 66, x - 4, y + 92);
      g.stroke();
      g.fillStyle = colors[i % colors.length];
      g.beginPath();
      g.ellipse(x, y, 30, 38, 0, 0, TAU);
      g.fill();
      disc(g, x - 10, y - 14, 7, 'rgba(255,255,255,0.75)');
    }
    g.save();
    g.translate(560, 300);
    g.rotate(-0.6);
    box(g, -110, -6, 180, 12, '#4a4e5a');
    star(g, -116, 0, 26, '#e2475f');
    box(g, 68, -3, 50, 6, '#fffaf0', 2);
    g.restore();
  },
  taupes(g) {
    for (const [x, y, up] of [[140, 280, 1], [320, 300, 0.4], [480, 270, 1], [620, 300, 0.7]]) {
      g.fillStyle = '#5a3420';
      g.beginPath();
      g.ellipse(x, y + 24, 78, 24, 0, 0, TAU);
      g.fill();
      const h = 130 * up;
      box(g, x - 46, y + 20 - h, 92, h, '#a66e48', 44);
      if (up > 0.5) {
        for (const s of [-1, 1]) disc(g, x + s * 18, y - h + 58, 7, '#1d2150');
        disc(g, x, y - h + 80, 13, '#ff8ab8');
      }
    }
    g.save();
    g.translate(360, 100);
    g.rotate(-0.7);
    box(g, -10, -10, 20, 150, '#c98a50', 8);
    box(g, -60, -50, 120, 56, '#e2475f', 18);
    g.restore();
  },
  pince(g, r) {
    g.strokeStyle = '#c9cdd8';
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(360, 0);
    g.lineTo(360, 100);
    g.stroke();
    for (const s of [-1, 0, 1]) {
      g.beginPath();
      g.moveTo(360, 100);
      g.quadraticCurveTo(360 + s * 90, 130, 360 + s * 56, 185);
      g.stroke();
    }
    disc(g, 360, 100, 22, '#e2475f');
    for (let i = 0; i < 11; i++) {
      const x = 50 + i * 63, y = 300 - r() * 46, c = ['#c98a50', '#ff8ab8', '#8fd8ff', '#ffd23f', '#b48bff'][i % 5];
      disc(g, x, y, 40, c);
      for (const s of [-1, 1]) {
        disc(g, x + s * 27, y - 31, 15, c);
        disc(g, x + s * 12, y - 7, 5, '#1d2150');
      }
      disc(g, x, y + 10, 6, '#1d2150');
    }
  },
};

export function mural(id, [a, b]) {
  const map = canvasMap(720, () => {});
  const c = map.image;
  c.height = 360;
  const g = c.getContext('2d');
  const r = rng([...id].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 3));
  const dark = `#${new THREE.Color(a).multiplyScalar(0.5).getHexString()}`;
  const sky = g.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, dark);
  sky.addColorStop(1, a);
  g.fillStyle = sky;
  g.fillRect(0, 0, 720, 360);
  // Des rayons de soleil et une pluie d'étoiles derrière la scène.
  g.fillStyle = 'rgba(255,255,255,0.09)';
  for (let i = 0; i < 18; i += 2) {
    g.beginPath();
    g.moveTo(360, 300);
    g.arc(360, 300, 620, (i / 18) * TAU, ((i + 1) / 18) * TAU);
    g.fill();
  }
  for (let i = 0; i < 26; i++) star(g, r() * 720, r() * 240, 3 + r() * 9, 'rgba(255,240,190,0.75)', r());
  SCENES[id]?.(g, r);
  g.strokeStyle = '#ffc531';
  g.lineWidth = 16;
  g.strokeRect(8, 8, 704, 344);
  g.strokeStyle = b;
  g.lineWidth = 5;
  g.strokeRect(22, 22, 676, 316);
  map.needsUpdate = true;
  return new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.65), new THREE.MeshStandardMaterial({ map, roughness: 0.85 }));
}
