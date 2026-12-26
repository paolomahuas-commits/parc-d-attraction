// L'identité visuelle du parc (146) : le logo, les affiches, les tickets et les cartes postales.
// Tout est dessiné ici : aucun fichier d'image, aucune œuvre empruntée.

const INK = '#1d2150', CANDY = '#e2475f', SUN = '#ffc531', SKY = '#3f7fd8', CREAM = '#fff7ef';

// La marque : une roue d'or à huit nacelles.
export function drawWheel(g, x, y, r, turn = 0) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = SUN;
  g.lineWidth = r * 0.1;
  g.beginPath();
  g.arc(0, 0, r, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = turn + (i / 8) * Math.PI * 2;
    g.lineWidth = r * 0.05;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    g.stroke();
    g.fillStyle = [CANDY, SKY, '#2fbf6a', '#8b4fc4'][i % 4];
    g.beginPath();
    g.arc(Math.cos(a) * r, Math.sin(a) * r, r * 0.17, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = CREAM;
  g.beginPath();
  g.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export function title(g, text, x, y, size, { fill = CREAM, shadow = CANDY, max } = {}) {
  g.font = `400 ${size}px Shrikhand, "Figtree", cursive`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = size * 0.17;
  g.strokeStyle = INK;
  g.strokeText(text, x, y + size * 0.09, max);
  g.fillStyle = shadow;
  g.fillText(text, x, y + size * 0.07, max);
  g.fillStyle = fill;
  g.fillText(text, x, y, max);
}

export function drawLogo(g, w, h, { plate = false, turn = 0.2 } = {}) {
  g.clearRect(0, 0, w, h);
  if (plate) {
    g.fillStyle = INK;
    g.beginPath();
    g.roundRect(6, h * 0.14, w - 12, h * 0.72, h * 0.3);
    g.fill();
    g.strokeStyle = SUN;
    g.lineWidth = h * 0.035;
    g.stroke();
  }
  const r = h * 0.3, left = h * 0.5 + r + h * 0.16, room = w - left - h * 0.14, x = left + room / 2;
  drawWheel(g, h * 0.5, h * 0.5, r, turn);
  // La plus grande taille qui tient dans la place restante.
  const fit = (text, size) => {
    g.font = `400 ${size}px Shrikhand, "Figtree", cursive`;
    return Math.min(size, (size * room) / g.measureText(text).width);
  };
  const one = fit('Parc Tourbillon', h * 0.42);
  if (one >= h * 0.28) return title(g, 'Parc Tourbillon', x, h * 0.5, one, { max: room });
  // Trop étroit pour une ligne : le nom se met sur deux.
  const two = fit('Tourbillon', h * 0.34);
  title(g, 'Parc', x, h * 0.5 - two * 0.56, two, { max: room });
  title(g, 'Tourbillon', x, h * 0.5 + two * 0.56, two, { max: room });
}

export const POSTERS = [
  { title: 'Grand Huit', sub: 'Dix-huit voyages à couper le souffle', a: '#3f7fd8', b: '#1d2150', art: 'huit' },
  { title: 'Grandes Roues', sub: 'De dix à cinquante mètres de rayon', a: '#ff7a45', b: '#8a2f5a', art: 'roue' },
  { title: 'La Parade', sub: 'Chars, fanfare et danseurs', a: '#e2475f', b: '#5a1d50', art: 'etoiles' },
  { title: 'Marché Gourmand', sub: 'Dix spécialités à goûter', a: '#2fae5f', b: '#145a4a', art: 'gourmand' },
  { title: 'Soir de Fête', sub: 'Feux, drones et fontaines', a: '#7c5cd6', b: '#141040', art: 'feux' },
  { title: 'L’Accrobranche', sub: 'La cloche tout là-haut', a: '#4f9a4f', b: '#1f4a3a', art: 'arbre' },
  { title: 'La Légende', sub: 'Sept médaillons à retrouver', a: '#c9a24a', b: '#5a3a1a', art: 'medaille' },
  { title: 'La Plage', sub: 'Aux portes du parc', a: '#38b6e8', b: '#1a5a9a', art: 'mer' },
];

const ART = {
  huit(g, w, h) {
    g.strokeStyle = SUN;
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(0, h * 0.9);
    g.bezierCurveTo(w * 0.2, h * 0.1, w * 0.45, h * 0.1, w * 0.55, h * 0.6);
    g.bezierCurveTo(w * 0.65, h, w * 0.85, h * 0.2, w, h * 0.4);
    g.stroke();
    for (let i = 0; i < 3; i++) { g.fillStyle = CANDY; g.fillRect(w * (0.18 + i * 0.09), h * (0.36 - i * 0.07), 18, 14); }
  },
  roue(g, w, h) { drawWheel(g, w / 2, h / 2, Math.min(w, h) * 0.4, 0.3); },
  etoiles(g, w, h) {
    for (let i = 0; i < 22; i++) star(g, ((i * 83) % 97) / 97 * w, ((i * 47) % 89) / 89 * h, 6 + (i % 4) * 4, [SUN, CREAM, '#8fe0ff'][i % 3]);
  },
  gourmand(g, w, h) {
    g.fillStyle = '#c9772e';
    g.beginPath(); g.moveTo(w * 0.42, h * 0.95); g.lineTo(w * 0.3, h * 0.45); g.lineTo(w * 0.54, h * 0.45); g.fill();
    for (const [x, y, c] of [[0.42, 0.34, '#ff7ab8'], [0.36, 0.44, CREAM], [0.49, 0.44, '#7a3f2a']]) { g.fillStyle = c; g.beginPath(); g.arc(w * x, h * y, w * 0.1, 0, 7); g.fill(); }
    g.fillStyle = CANDY; g.beginPath(); g.arc(w * 0.73, h * 0.6, w * 0.13, 0, 7); g.fill();
    g.fillStyle = CREAM; g.fillRect(w * 0.72, h * 0.25, 4, h * 0.22);
  },
  feux(g, w, h) {
    for (const [cx, cy, c] of [[0.3, 0.35, SUN], [0.7, 0.55, '#8fe0ff'], [0.45, 0.75, CANDY]]) {
      g.strokeStyle = c; g.lineWidth = 3;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; g.beginPath(); g.moveTo(w * cx + Math.cos(a) * 10, h * cy + Math.sin(a) * 10); g.lineTo(w * cx + Math.cos(a) * 40, h * cy + Math.sin(a) * 40); g.stroke(); }
    }
  },
  arbre(g, w, h) {
    g.fillStyle = '#7a5232'; g.fillRect(w * 0.45, h * 0.45, w * 0.1, h * 0.55);
    g.fillStyle = '#8fd14f'; for (const [x, y, r] of [[0.5, 0.3, 0.24], [0.32, 0.45, 0.17], [0.68, 0.45, 0.17]]) { g.beginPath(); g.arc(w * x, h * y, w * r, 0, 7); g.fill(); }
    star(g, w * 0.5, h * 0.3, 16, SUN);
  },
  medaille(g, w, h) {
    g.fillStyle = SUN; g.beginPath(); g.arc(w / 2, h / 2, w * 0.3, 0, 7); g.fill();
    g.strokeStyle = '#8a6a1a'; g.lineWidth = 6; g.stroke();
    star(g, w / 2, h / 2, w * 0.19, CREAM);
  },
  mer(g, w, h) {
    g.fillStyle = SUN; g.beginPath(); g.arc(w * 0.7, h * 0.25, w * 0.12, 0, 7); g.fill();
    for (let i = 0; i < 4; i++) { g.strokeStyle = CREAM; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, h * (0.55 + i * 0.12) + Math.sin(x / 18 + i) * 6); g.stroke(); }
  },
};
export function star(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.fill();
}

export function drawPoster(g, w, h, p) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, p.a);
  sky.addColorStop(1, p.b);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = CREAM;
  g.lineWidth = w * 0.03;
  g.strokeRect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08);
  drawWheel(g, w / 2, h * 0.1, w * 0.07);
  title(g, p.title, w / 2, h * 0.23, w * 0.15, { max: w * 0.86 });
  g.save();
  g.translate(w * 0.1, h * 0.34);
  ART[p.art](g, w * 0.8, h * 0.42);
  g.restore();
  g.fillStyle = CREAM;
  g.font = `800 ${w * 0.062}px Figtree, sans-serif`;
  g.textAlign = 'center';
  g.fillText(p.sub, w / 2, h * 0.84, w * 0.84);
  g.font = `400 ${w * 0.08}px Shrikhand, cursive`;
  g.fillStyle = SUN;
  g.fillText('Parc Tourbillon', w / 2, h * 0.92, w * 0.84);
}

// Le même logo, en dessin vectoriel animé, pour l'écran d'accueil et le chargement (105, 126).
export function logoSvg(size = 120) {
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2, x = 50 + Math.cos(a) * 38, y = 50 + Math.sin(a) * 38;
    return `<line x1="50" y1="50" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${SUN}" stroke-width="2.5"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${[CANDY, SKY, '#2fbf6a', '#8b4fc4'][i % 4]}" stroke="${INK}" stroke-width="1.5"/>`;
  }).join('');
  return `<svg class="logo-roue" viewBox="0 0 100 112" width="${size}" height="${size * 1.12}" aria-hidden="true">
    <path d="M50 50 L28 108 M50 50 L72 108" stroke="${CREAM}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g class="tourne"><circle cx="50" cy="50" r="38" fill="none" stroke="${SUN}" stroke-width="4"/>${spokes}<circle cx="50" cy="50" r="7" fill="${CREAM}"/></g>
  </svg>`;
}
