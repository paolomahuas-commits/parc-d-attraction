// Trois mesures suivies (299) : fluidité, temps de chargement, blocages. Elles restent sur l'appareil.
export const mesures = {
  chargement: null, // secondes entre l'ouverture de la page et le parc prêt
  images: 0, // images par seconde, en moyenne glissante
  pire: Infinity,
  blocages: [], // où le joueur a poussé sans avancer
  erreurs: [], // les dernières erreurs, pour un signalement (288)
};

const keep = (list, item, max = 20) => {
  list.push(item);
  if (list.length > max) list.shift();
};
window.addEventListener('error', (e) => keep(mesures.erreurs, `${e.message} (${String(e.filename).split('/').pop()}:${e.lineno})`));
window.addEventListener('unhandledrejection', (e) => keep(mesures.erreurs, String(e.reason?.message ?? e.reason)));

export function loaded() {
  mesures.chargement = Math.round(performance.now() / 100) / 10;
}

let frames = 0, span = 0;
export function frame(raw) {
  if (raw <= 0 || raw > 1) return; // onglet endormi
  frames++;
  span += raw;
  if (span < 2) return;
  mesures.images = Math.round(frames / span);
  mesures.pire = Math.min(mesures.pire, mesures.images);
  frames = span = 0;
}

// Un joueur qui pousse le manche depuis deux secondes sans bouger est bloqué.
const stuck = new WeakMap();
export function watch(player, dt, pushing, place) {
  let s = stuck.get(player);
  if (!s) stuck.set(player, (s = { x: 0, z: 0, t: 0, told: false }));
  const w = player.walk;
  if (!pushing || Math.hypot(w.pos.x - s.x, w.pos.z - s.z) > 0.6) {
    s.x = w.pos.x;
    s.z = w.pos.z;
    s.t = 0;
    s.told = false;
    return false;
  }
  s.t += dt;
  if (s.t < 2 || s.told) return false;
  s.told = true;
  keep(mesures.blocages, { x: Math.round(w.pos.x * 10) / 10, z: Math.round(w.pos.z * 10) / 10, lieu: place, allure: w.hero.id });
  return true;
}

// Ce que l'on sait de l'appareil, sans rien qui désigne la personne.
export function appareil(renderer) {
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
  return {
    écran: `${window.innerWidth}×${window.innerHeight} (×${window.devicePixelRatio})`,
    carte: String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 90),
    tactile: matchMedia('(pointer: coarse)').matches ? 'oui' : 'non',
    cœurs: navigator.hardwareConcurrency ?? '?',
    manettes: [...(navigator.getGamepads?.() ?? [])].filter((g) => g?.connected).map((g) => g.id.slice(0, 60)),
  };
}
