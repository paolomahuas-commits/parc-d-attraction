// La baie du Phare : sa place dans le monde, son rivage, et ce que partagent ses activités.
import { THREE, noise3, applyStyle } from '../core.js';
import { group } from '../park/kit.js';
import { attraction as poste, survol, oeil } from '../chateau/lieu.js';

export const B = { x: -3000, z: 3000 };
export const SEA = -0.5; // le niveau de la mer ; le sable sec est à 0
export const PHARE = { x: 55, z: 16, h: 24 };
export const JETEE = { x: -27, half: 2, z0: 8, z1: 46, y: 0.38 };
export const ESTRAN = { x0: -60, x1: -38, z0: 15, z1: 46 };
export const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, smooth = THREE.MathUtils.smoothstep;
export { wipe, chrono, oeil, survol } from '../chateau/lieu.js';
export { mount, cue } from '../hiver/commun.js';
export const BAIE_JEUX = [
  ['La plongée au tuba', 'Mettre le tuba'], ['Le surf', 'Prendre une planche'], ['Le pédalo et le canoë', 'Monter à bord'], ['Les ricochets', 'Ramasser un galet'],
  ['Le barbecue du soir', 'Allumer le barbecue'], ['Le parc gonflable', 'Sauter sur les boudins'], ['La pêche à pied', 'Prendre un seau'], ['Le phare', 'Monter au phare'],
  ['Le feu d’artifice', 'Composer un feu d’artifice'], ['Le concert de la plage', 'Monter sur scène'], ['Le ballet de drones', 'Piloter les drones'], ['Le cinéma de plage', 'Regarder un film'],
  ['Le grand défilé', 'Composer un défilé'], ['La soirée mousse', 'Entrer dans la mousse'], ['La fête surprise', 'Préparer la fête'],
];

const bend = (x) => 46 * smooth(Math.abs(x), 58, 150); // la baie se referme doucement de chaque côté
const cape = (x, z) => 1 - smooth(Math.hypot(x - 55, z - clamp(z, -6, 20)), 9, 14);
const flat = (x, z) => smooth(x, ESTRAN.x0 - 4, ESTRAN.x0 + 3) * (1 - smooth(x, ESTRAN.x1 - 3, ESTRAN.x1 + 4)) * smooth(z, ESTRAN.z0 - 3, ESTRAN.z0) * (1 - smooth(z, ESTRAN.z1 - 2, ESTRAN.z1 + 6));
// La hauteur du sable et du fond de l'eau, dans le repère de la baie.
export function sol(x, z) {
  const d = z - bend(x);
  let y = d < 4 ? 0 : d < 30 ? -(d - 4) * 0.05 : Math.max(-17, -1.3 - (d - 30) * 0.085);
  const e = flat(x, z), c = cape(x, z);
  if (e > 0) y = lerp(y, -0.4 + noise3(x * 0.35, 3, z * 0.35) * 0.09 - 0.04, e);
  if (c > 0) y = lerp(y, 0, c);
  const back = smooth(-z, 32, 120) + smooth(Math.abs(x), 66, 150) * (1 - smooth(d, -10, 6));
  if (back > 0) y += Math.min(1, back) * (4 + noise3(x * 0.016, 7, z * 0.016) * 34) * smooth(back, 0, 0.6);
  return y;
}
export const floorAt = (x, z) => {
  const lx = x - B.x, lz = z - B.z, y = sol(lx, lz);
  if (Math.abs(lx - JETEE.x) < JETEE.half + 0.2 && lz > JETEE.z0 - 3 && lz < JETEE.z1 + 0.4) return Math.max(y, clamp((lz - JETEE.z0 + 3) * 0.13, 0, JETEE.y));
  return y;
};
// Où l'on marche : la plage et ses premiers mètres d'eau, la jetée, l'estran et le cap du phare.
const LAND = [[-58, -30, 62, 21], [JETEE.x - 1.7, 6, JETEE.x + 1.7, JETEE.z1 - 0.3], [ESTRAN.x0 + 1, 10, ESTRAN.x1 - 1, ESTRAN.z1 - 1], [46, 0, 63, 25]];
export function keepInside(p) {
  let best = null, far = Infinity;
  for (const [x0, z0, x1, z1] of LAND) {
    const x = clamp(p.x - B.x, x0, x1) + B.x, z = clamp(p.z - B.z, z0, z1) + B.z, d = Math.hypot(x - p.x, z - p.z);
    if (d < far) (far = d, best = [x, z]);
  }
  if (best) [p.x, p.z] = best;
}
// « ctx » : le lieu d'où vient la partie ; la baie, ou la maison qui reprend les mêmes outils.
export function repose(p, x, z, facing = 0, { center: O = B, floor = floorAt } = {}) {
  const w = p.walk, px = O.x + x + (p.n > 1 ? 1.2 : 0), pz = O.z + z;
  w.pos.set(px, floor(px, pz), pz);
  w.vel.set(0, 0, 0);
  w.facing = facing;
  w.camYaw = facing + Math.PI;
}
export const attraction = (ctx, o) => {
  const made = poste(ctx, o);
  ctx.spots.at(-1).mark.position.y = ctx.floor(ctx.center.x + o.at[0], ctx.center.z + o.at[1]) + 0.16;
  return made;
};
// Le matériel d'une partie : ses objets (repère de la baie), sa vue, et de quoi tout ranger.
export function partie(ctx, run, { fov = 58, stiff = 7, ciel = null, hide = false } = {}) {
  const p = run.p, g = group(ctx.live), eye = oeil(p, fov, stiff), O = ctx.center;
  if (ciel) ctx.ciels.set(run, ciel);
  if (hide) { p.walk.away = true; p.walk.hero.group.visible = false; }
  run.s = { g, eye, view: eye.view, t: 0, phase: '' };
  run.s.look = (x, y, z, tx, ty, tz) => { eye.view.pos.set(O.x + x, y, O.z + z); eye.view.target.set(O.x + tx, ty, O.z + tz); };
  run.s.dress = () => applyStyle(g);
  run.s.fin = (x, z, facing) => {
    ctx.ciels.delete(run);
    run.s.ride?.release();
    run.s.ride2?.release();
    eye.rendre();
    if (hide) { p.walk.away = false; p.walk.hero.group.visible = true; }
    g.removeFromParent();
    g.traverse((o) => o.geometry?.dispose());
    for (const o of run.match && run.def.team ? run.match.players : [p]) repose(o, x, z, facing, ctx);
  };
  return run.s;
}
// Une poussée du stick compte une fois par geste : « gauche », « droite », « haut », « bas ».
export function cran(s, st) {
  const m = Math.hypot(st?.x ?? 0, st?.y ?? 0);
  if (m < 0.3) s.cran = false;
  if (m < 0.6 || s.cran) return null;
  s.cran = true;
  return Math.abs(st.x) > Math.abs(st.y) ? (st.x > 0 ? 'right' : 'left') : st.y > 0 ? 'up' : 'down';
}
// Une jauge en bas de l'écran ; « zone » : la partie verte.
export function jauge(run, value, zone = null) {
  let j = run.stage.querySelector('.jauge');
  if (value === null) return void j?.remove();
  if (!j) { j = document.createElement('div'); j.className = 'jauge'; j.innerHTML = '<i></i><u></u>'; run.stage.append(j); }
  j.querySelector('i').style.cssText = zone ? `left:${clamp(zone[0], 0, 1) * 100}%;width:${(clamp(zone[1], 0, 1) - clamp(zone[0], 0, 1)) * 100}%` : 'width:0';
  j.querySelector('u').style.left = `${clamp(value, 0, 1) * 100}%`;
}
