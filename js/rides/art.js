// Vignettes peintes des onze voyages : elles servent aux cartes de choix et aux arches de la gare.

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function paintRide(g, W, H, id) {
  const r = seeded(id.length * 977 + id.charCodeAt(0));
  const sky = (...stops) => {
    const grad = g.createLinearGradient(0, 0, 0, H);
    stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
  };
  const disc = (x, y, radius, color) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x * W, y * H, radius * H, 0, Math.PI * 2);
    g.fill();
  };
  const poly = (color, points) => {
    g.fillStyle = color;
    g.beginPath();
    points.forEach(([x, y], i) => (i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)));
    g.closePath();
    g.fill();
  };
  const stars = (n, top) => { for (let i = 0; i < n; i++) disc(r(), r() * top, 0.004 + r() * 0.008, '#fff'); };
  const track = (color, points) => {
    g.strokeStyle = color;
    g.lineWidth = H * 0.028;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(points[0] * W, points[1] * H);
    for (let i = 2; i < points.length; i += 6) g.bezierCurveTo(points[i] * W, points[i + 1] * H, points[i + 2] * W, points[i + 3] * H, points[i + 4] * W, points[i + 5] * H);
    g.stroke();
  };

  if (id === 'nuages') {
    sky('#3f8fe8', '#bfe4ff');
    for (const [x, y, s] of [[0.25, 0.3, 1], [0.78, 0.18, 0.7]]) {
      disc(x, y, 0.11 * s, '#ff5a7a');
      disc(x, y, 0.06 * s, '#ffd23f');
      poly('#7a4a2a', [[x - 0.025, y + 0.16 * s], [x + 0.025, y + 0.16 * s], [x + 0.02, y + 0.2 * s], [x - 0.02, y + 0.2 * s]]);
    }
    for (let i = 0; i < 60; i++) disc(r(), 0.78 + r() * 0.25, 0.05 + r() * 0.1, `rgba(255,255,255,${0.55 + r() * 0.4})`);
    track('#ffd23f', [0, 0.7, 0.25, 0.3, 0.4, 0.9, 0.62, 0.62, 0.8, 0.4, 0.9, 0.5, 1, 0.45]);
  } else if (id === 'ocean') {
    sky('#22b8d8', '#06315a', '#031430');
    for (let i = 0; i < 5; i++) poly('rgba(255,255,255,0.08)', [[0.1 + i * 0.2, 0], [0.18 + i * 0.2, 0], [i * 0.2, 1], [-0.14 + i * 0.2, 1]]);
    for (const [x, y, s, c] of [[0.3, 0.35, 1, '#ffb52e'], [0.45, 0.28, 0.7, '#ff7a45'], [0.68, 0.55, 1.2, '#ff4f8b']]) {
      disc(x, y, 0.05 * s, c);
      poly(c, [[x - 0.02 * s, y], [x - 0.09 * s, y - 0.05 * s], [x - 0.09 * s, y + 0.05 * s]]);
    }
    for (let i = 0; i < 9; i++) {
      const x = r();
      poly(['#ff6a8a', '#9a6bff', '#ffd23f'][i % 3], [[x, 1], [x + 0.02, 0.8 + r() * 0.1], [x + 0.05, 1]]);
    }
    for (let i = 0; i < 24; i++) disc(r(), r(), 0.006 + r() * 0.012, 'rgba(220,255,255,0.7)');
  } else if (id === 'espace') {
    sky('#04030f', '#1a0f4a', '#3a1260');
    stars(80, 1);
    disc(0.68, 0.36, 0.2, '#e8a860');
    disc(0.64, 0.32, 0.14, '#f4c488');
    g.strokeStyle = 'rgba(255,230,190,0.85)';
    g.lineWidth = H * 0.025;
    g.beginPath();
    g.ellipse(0.68 * W, 0.36 * H, 0.36 * H, 0.08 * H, -0.35, 0, Math.PI * 2);
    g.stroke();
    disc(0.2, 0.72, 0.09, '#4aa8ff');
    track('#3ee8ff', [0, 0.9, 0.3, 1, 0.3, 0.3, 0.55, 0.62, 0.75, 0.85, 0.9, 0.6, 1, 0.7]);
  } else if (id === 'dinos') {
    sky('#6a2a1a', '#ff8a2a', '#ffd28a');
    poly('#3a1a12', [[0.45, 1], [0.66, 0.34], [0.76, 0.34], [1, 1]]);
    poly('#ff5a1a', [[0.66, 0.34], [0.76, 0.34], [0.74, 0.5], [0.71, 0.42], [0.68, 0.56]]);
    for (let i = 0; i < 8; i++) disc(0.71 + (r() - 0.5) * 0.2, 0.3 - r() * 0.24, 0.04 + r() * 0.07, 'rgba(70,45,40,0.7)');
    poly('#1f3a1a', [[0, 0.82], [0.2, 0.74], [0.45, 0.86], [0.7, 0.8], [1, 0.9], [1, 1], [0, 1]]);
    // Un long cou dépasse de la végétation.
    poly('#24361c', [[0.14, 0.86], [0.2, 0.46], [0.27, 0.4], [0.33, 0.43], [0.32, 0.47], [0.26, 0.48], [0.25, 0.7], [0.34, 0.74], [0.4, 0.86]]);
  } else if (id === 'neige') {
    sky('#040a22', '#123a6a', '#6a8ac0');
    stars(40, 0.5);
    for (let k = 0; k < 3; k++) {
      g.strokeStyle = `rgba(${k === 1 ? '150,90,255' : '80,255,170'},0.35)`;
      g.lineWidth = H * 0.09;
      g.beginPath();
      g.moveTo(0, (0.18 + k * 0.08) * H);
      g.bezierCurveTo(0.3 * W, (0.02 + k * 0.1) * H, 0.6 * W, (0.42 + k * 0.03) * H, W, (0.14 + k * 0.09) * H);
      g.stroke();
    }
    poly('#e8f2ff', [[0, 0.76], [0.3, 0.64], [0.62, 0.8], [1, 0.68], [1, 1], [0, 1]]);
    for (const [x, s] of [[0.14, 1], [0.26, 0.7], [0.78, 1.1], [0.9, 0.75]]) {
      for (let k = 0; k < 3; k++) poly('#17332c', [[x - 0.08 * s + k * 0.012, 0.8 - k * 0.09 * s], [x, 0.66 - k * 0.11 * s], [x + 0.08 * s - k * 0.012, 0.8 - k * 0.09 * s]]);
    }
    poly('#c0303a', [[0.45, 0.78], [0.45, 0.68], [0.52, 0.6], [0.59, 0.68], [0.59, 0.78]]);
    disc(0.52, 0.72, 0.028, '#ffd27a');
  } else if (id === 'volcan') {
    sky('#2a1a3a', '#ff8a4a', '#c0361a');
    poly('#2e2224', [[0, 1], [0.24, 0.62], [0.42, 0.3], [0.58, 0.3], [0.76, 0.62], [1, 1]]);
    disc(0.5, 0.3, 0.09, '#ffd23f');
    poly('#ff6a1a', [[0.46, 0.3], [0.54, 0.3], [0.53, 0.52], [0.6, 0.72], [0.55, 1], [0.48, 1], [0.53, 0.74], [0.46, 0.54]]);
    for (let i = 0; i < 34; i++) disc(0.3 + r() * 0.4, r() * 0.3, 0.006 + r() * 0.016, i % 2 ? '#ffb040' : '#ff5a2a');
  } else if (id === 'bonbons') {
    sky('#5fb4ff', '#ffd6ea', '#ffc4dc');
    poly('#b8ecc8', [[0, 0.74], [0.3, 0.64], [0.6, 0.78], [1, 0.66], [1, 1], [0, 1]]);
    poly('#6a3a1c', [[0, 0.92], [0.4, 0.86], [0.7, 0.96], [1, 0.9], [1, 1], [0, 1]]);
    for (const [x, y, s, c] of [[0.2, 0.42, 1, '#ff4f8b'], [0.78, 0.36, 1.2, '#8ae8ff'], [0.52, 0.56, 0.7, '#ffd23f']]) {
      poly('#ffffff', [[x - 0.012, y], [x + 0.012, y], [x + 0.012, 0.82], [x - 0.012, 0.82]]);
      disc(x, y, 0.13 * s, c);
      disc(x, y, 0.08 * s, '#ffffff');
      disc(x, y, 0.045 * s, c);
    }
    for (let i = 0; i < 26; i++) disc(r(), 0.78 + r() * 0.2, 0.008 + r() * 0.012, ['#ff4f8b', '#ffd23f', '#8fe07a', '#c89aff'][i % 4]);
  } else if (id === 'corps') {
    sky('#2a0a20', '#8a2444', '#3a0a1c');
    for (let i = 0; i < 18; i++) {
      const x = r(), y = r(), s = 0.03 + r() * 0.05;
      disc(x, y, s, '#e8263c');
      disc(x, y, s * 0.45, '#a8142a');
    }
    poly('#d81e3c', [[0.5, 0.82], [0.3, 0.52], [0.34, 0.34], [0.43, 0.32], [0.5, 0.42], [0.57, 0.32], [0.66, 0.34], [0.7, 0.52]]);
    track('#8ae8ff', [0, 0.7, 0.22, 0.6, 0.3, 0.3, 0.42, 0.9, 0.55, 0.62, 0.7, 0.66, 1, 0.55]);
  } else if (id === 'canyon') {
    sky('#4a7ac0', '#ffc88a', '#e8904a');
    disc(0.76, 0.3, 0.11, '#fff2c0');
    poly('#b0522e', [[0, 1], [0, 0.42], [0.07, 0.36], [0.2, 0.37], [0.25, 0.7], [0.34, 1]]);
    poly('#93412a', [[0.6, 1], [0.66, 0.6], [0.7, 0.44], [0.84, 0.45], [0.88, 0.62], [1, 0.58], [1, 1]]);
    poly('#d8954e', [[0, 0.86], [0.5, 0.8], [1, 0.9], [1, 1], [0, 1]]);
    for (const [x, y] of [[0.42, 0.84], [0.54, 0.9]]) {
      poly('#3f6a2a', [[x, y], [x, y - 0.2], [x + 0.03, y - 0.2], [x + 0.03, y]]);
      poly('#3f6a2a', [[x - 0.04, y - 0.09], [x - 0.04, y - 0.16], [x - 0.02, y - 0.16], [x - 0.02, y - 0.11], [x, y - 0.11], [x, y - 0.09]]);
    }
  } else if (id === 'ville') {
    sky('#060a1e', '#2a1a5a', '#7a3a8a');
    stars(30, 0.4);
    disc(0.82, 0.2, 0.08, '#e8eeff');
    for (let x = 0; x < 1; x += 0.11) {
      const top = 0.3 + r() * 0.4;
      poly('#110c28', [[x, 1], [x, top], [x + 0.095, top], [x + 0.095, 1]]);
      for (let y = top + 0.04; y < 0.96; y += 0.07) for (let k = 0; k < 3; k++) {
        if (r() < 0.5) poly(r() < 0.7 ? '#ffd890' : '#8ae8ff', [[x + 0.012 + k * 0.028, y], [x + 0.03 + k * 0.028, y], [x + 0.03 + k * 0.028, y + 0.03], [x + 0.012 + k * 0.028, y + 0.03]]);
      }
    }
    track('#ff3ea5', [0, 0.55, 0.25, 0.2, 0.35, 0.8, 0.58, 0.55, 0.75, 0.36, 0.85, 0.66, 1, 0.48]);
  } else {
    sky('#141a52', '#2a7a7a', '#1a4a30');
    stars(30, 0.4);
    disc(0.76, 0.22, 0.1, '#f4f8ff');
    for (const x of [0.05, 0.2, 0.9]) poly('#2a1e18', [[x - 0.05, 1], [x - 0.02, 0.1], [x + 0.02, 0.1], [x + 0.05, 1]]);
    for (const [x, y, s, c] of [[0.36, 0.72, 1.3, '#ff4fa0'], [0.62, 0.82, 1, '#3ee8d0'], [0.5, 0.88, 0.6, '#ffb02a']]) {
      poly('#f0e4d0', [[x - 0.02 * s, 1], [x - 0.015 * s, y], [x + 0.015 * s, y], [x + 0.02 * s, 1]]);
      g.fillStyle = c;
      g.beginPath();
      g.ellipse(x * W, y * H, 0.14 * s * H, 0.1 * s * H, 0, Math.PI, 0);
      g.fill();
    }
    for (let i = 0; i < 30; i++) disc(r(), 0.2 + r() * 0.75, 0.006 + r() * 0.01, '#eaff8a');
  }
}

export function rideCanvas(id, w = 256, h = 160) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paintRide(c.getContext('2d'), w, h, id);
  return c;
}
