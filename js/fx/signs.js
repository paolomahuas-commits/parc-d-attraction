// Les enseignes : chaque attraction a sa lettre et ses couleurs (47) ; le soir, tubes de néon
// qui palpitent et ampoules qui courent autour du cadre (3).
import { THREE, U } from './common.js';

const FACES = {
  'Grande roue': ['Limelight', 400], 'Roue des fleurs': ['Pacifico', 400], 'Petite roue': ['Fredoka', 600], 'Roue des lucioles': ['Dancing Script', 700],
  'Roue des nuages (3 fois plus grande)': ['Baloo 2', 800], 'Roue Titan (5 fois plus grande)': ['Bungee', 400],
  'Chaises volantes': ['Righteous', 400], Tasses: ['Lobster', 400], 'Bateau pirate': ['Pirata One', 400], Toboggan: ['Luckiest Guy', 400],
  'Autos tamponneuses': ['Bangers', 400], 'Tour de chute': ['Anton', 400], 'La pieuvre': ['Creepster', 400], 'La mine d’or': ['Rye', 400],
  Saloon: ['Rye', 400], Skatepark: ['Permanent Marker', 400], 'Fête foraine': ['Monoton', 400], Billets: ['Alfa Slab One', 400],
  'Chamboule-tout': ['Chewy', 400], Bowling: ['Monoton', 400], Basket: ['Bungee', 400], Anneaux: ['Lobster', 400],
  'Pêche aux canards': ['Sniglet', 800], 'Carabine à bouchons': ['Rye', 400], 'Marteau de force': ['Anton', 400],
  'Ballons et fléchettes': ['Luckiest Guy', 400], 'Tape-taupes': ['Modak', 400], 'Pince à peluches': ['Chewy', 400],
  'Le Canyon du Far West': ['Rye', 400], 'La Terre des Dinosaures': ['Bangers', 400], 'L’Odyssée des Étoiles': ['Righteous', 400], 'La Forêt enchantée': ['Dancing Script', 700],
  'Neige et Aurores': ['Sniglet', 800], 'Le Royaume des Nuages': ['Pacifico', 400], 'Vingt Mille Lieues': ['Pirata One', 400], 'La Ville de nuit': ['Monoton', 400],
  'Le Volcan en éruption': ['Anton', 400], 'Le Pays des Bonbons': ['Lobster', 400], 'Voyage dans le Corps humain': ['Fredoka', 600],
  // Chaque manège a sa lettre à lui : aucune n'est partagée entre deux d'entre eux.
  Carrousel: ['Berkshire Swash', 400], 'Tasses tournantes': ['Lobster', 400], 'Toboggan géant': ['Luckiest Guy', 400], 'Grand huit de la mine': ['Rye', 400],
  'Le Tourbillon Royal': ['Abril Fatface', 400], 'Le Faucon suspendu': ['Ultra', 400], 'Les Rapides': ['Kaushan Script', 400], 'Aquagliss géant': ['Spicy Rice', 400],
  'Le Train Fantôme': ['Metal Mania', 400], 'La Vallée des cibles': ['Sancreek', 400], 'La Tyrolienne': ['Yellowtail', 400], 'Le Saut à l’élastique': ['Knewave', 400],
  'La Catapulte': ['Titan One', 400], 'La Soufflerie': ['Faster One', 400], 'La Chenille': ['Modak', 400], 'Le Grand Prix des karts': ['Racing Sans One', 400],
  'Le Manège des Étoiles': ['Monoton', 400], 'Votre grand huit': ['Permanent Marker', 400], 'Le petit train': ['Chewy', 400], 'Le téléphérique': ['Sniglet', 800],
};
const OTHERS = [['Shrikhand', 400], ['Fredoka', 600], ['Righteous', 400], ['Chewy', 400]];
const hash = (text) => [...text].reduce((h, c) => (h * 31 + c.codePointAt(0)) % 9973, 7);
export const faceOf = (text) => FACES[text] ?? OTHERS[hash(text) % OTHERS.length];

function fit(g, text, face, weight, width, size) {
  do g.font = `${weight} ${size--}px "${face}", "Shrikhand", "Figtree", system-ui, sans-serif`;
  while (g.measureText(text).width > width && size > 16);
}
// Le panneau peint, tel qu'on le voit de jour.
function day(g, W, H, text, color, face, weight) {
  g.clearRect(0, 0, W, H);
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(0, 0, W, H, 52);
  g.fill();
  g.fillStyle = '#fff8f0';
  g.beginPath();
  g.roundRect(18, 18, W - 36, H - 36, 36);
  g.fill();
  g.strokeStyle = color;
  g.lineWidth = 4;
  g.beginPath();
  g.roundRect(30, 30, W - 60, H - 60, 28);
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fit(g, text, face, weight, W - 110, 100);
  g.lineJoin = 'round';
  g.lineWidth = 9;
  g.strokeStyle = color;
  g.strokeText(text, W / 2 + 3, H / 2 + 9);
  g.fillStyle = '#1d2150';
  g.fillText(text, W / 2, H / 2 + 6);
}
// Le même, de nuit : fond sombre et tubes lumineux.
function night(g, W, H, text, color, face, weight) {
  g.shadowBlur = 0;
  g.fillStyle = '#120d26';
  g.fillRect(0, 0, W, H);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  fit(g, text, face, weight, W - 110, 100);
  const hsl = new THREE.Color(color).getHSL({});
  const tube = `hsl(${Math.round(hsl.h * 360)}, 100%, 66%)`;
  const other = `hsl(${Math.round(hsl.h * 360 + 160) % 360}, 100%, 68%)`;
  g.shadowColor = tube;
  g.shadowBlur = 26;
  g.strokeStyle = tube;
  g.lineWidth = 11;
  g.strokeText(text, W / 2, H / 2 + 6);
  g.strokeText(text, W / 2, H / 2 + 6);
  g.shadowBlur = 8;
  g.strokeStyle = '#ffffff';
  g.lineWidth = 3.5;
  g.strokeText(text, W / 2, H / 2 + 6);
  g.shadowColor = other;
  g.shadowBlur = 22;
  g.strokeStyle = other;
  g.lineWidth = 8;
  g.beginPath();
  g.roundRect(30, 30, W - 60, H - 60, 28);
  g.stroke();
  g.stroke();
  g.shadowBlur = 0;
}

export function neonSign(text, color, width = 4.2, height = 0.95) {
  const W = 768, H = Math.max(96, Math.round((W * height) / width));
  const [face, weight] = faceOf(text);
  const canvases = [0, 1].map(() => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  });
  const [map, neon] = canvases.map((c) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  });
  const draw = () => {
    day(canvases[0].getContext('2d'), W, H, text, color, face, weight);
    night(canvases[1].getContext('2d'), W, H, text, color, face, weight);
    map.needsUpdate = neon.needsUpdate = true;
  };
  draw();
  // La lettre arrive parfois après le premier tracé : on repasse dessus.
  document.fonts?.load(`${weight} 90px "${face}"`, text).then(draw).catch(() => {});
  const material = new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false });
  const uniforms = { uNeon: { value: neon }, uTime: U.time, uDusk: U.dusk, uAspect: { value: W / H }, uSeed: { value: (hash(text) % 628) / 100 } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uNeon;\nuniform float uTime, uDusk, uAspect, uSeed;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          float lit = smoothstep(0.12, 0.75, uDusk);
          float flick = 0.94 + 0.06 * sin(uTime * 11.0 + uSeed) - step(0.975, fract(sin(floor(uTime * 9.0) + uSeed * 7.0) * 43758.5453)) * 0.4;
          float run = fract(uTime * 0.2 + uSeed);
          float sweep = 0.8 + 0.55 * smoothstep(0.16, 0.0, abs(vMapUv.x - run * 1.5 + 0.25));
          vec3 tubes = texture2D(uNeon, vMapUv).rgb * flick * sweep * 1.45;
          diffuseColor.rgb = mix(diffuseColor.rgb, tubes, lit);
          // Les ampoules du tour, l'une après l'autre.
          vec2 p = vec2(vMapUv.x * uAspect, vMapUv.y);
          float left = p.x, right = uAspect - p.x, low = p.y, top = 1.0 - p.y;
          float edge = min(min(left, right), min(low, top));
          if (edge < 0.13) {
            float s = low == edge ? p.x : right == edge ? uAspect + p.y : top == edge ? uAspect * 2.0 + 1.0 - p.x : uAspect * 2.0 + 2.0 - p.y;
            float cell = floor(s / 0.17);
            vec2 local = vec2(mod(s, 0.17) - 0.085, edge - 0.062);
            float dot_ = 1.0 - smoothstep(0.035, 0.05, length(local));
            float on = step(mod(cell - floor(uTime * 7.0), 3.0), 0.5);
            vec3 bulb = mix(vec3(0.55, 0.36, 0.12), vec3(1.0, 0.86, 0.42) * (1.0 + lit * 1.3), on);
            diffuseColor.rgb = mix(diffuseColor.rgb, bulb, dot_ * diffuseColor.a);
          }
        }`);
  };
  material.customProgramCacheKey = () => 'enseigne';
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
}
