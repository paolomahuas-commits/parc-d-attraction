// Ce que partagent les activités du Parc des neiges : un lieu avec ses réglages (au moins cinq choix
// chacun) et son défi, un rond doré pour commencer, et de quoi prendre en main le personnage, avec sa
// monture, la caméra qui le suit et le stick qui le dirige.
import { THREE, applyStyle } from '../core.js';
import { Passenger } from '../boats/passenger.js';
import { NEIGES } from './lieu.js';
import { bonnetSwap, dressDouble, undressDouble } from './tenue.js';

export const O = NEIGES;
export const clamp = THREE.MathUtils.clamp;
export const lerp = THREE.MathUtils.lerp;
export const chrono = (s) => `${s.toFixed(1).replace('.', ',')} s`;
export const COLOURS = [['Rouge', '#e2475f'], ['Bleu', '#3f7fd8'], ['Jaune', '#ffc531'], ['Vert', '#2fbf6a'], ['Violet', '#7c5cd6'], ['Rose', '#ff5d97'], ['Turquoise', '#12b5a5']];
export const PACES = [['Tranquille', 0.65], ['Douce', 0.82], ['Normale', 1], ['Rapide', 1.2], ['Folle', 1.45]];
// Les cinq niveaux des sports d'équipe : le même pour vos coéquipiers et vos adversaires.
export const NIVEAUX = ['Débutants', 'Amateurs', 'Bons', 'Très forts', 'Champions'];

// Un lieu à personnaliser et son défi. « settings » : [clé, titre, [[nom, valeur]…], choix de départ].
export function activity(ctx, { id, name, inside, spot, settings, defis, onSet, swap, apercu, gestes }) {
  const chosen = Object.fromEntries(settings.map(([key, , , start = 0]) => [key, start]));
  const lists = Object.fromEntries(settings.map(([key, , list]) => [key, list]));
  const opt = (key) => lists[key][chosen[key]][1];
  const bonnets = bonnetSwap(ctx.park);
  const place = (p) => ({
    gestes: gestes?.(p),
    id: `hiver-${id}`, name, defis, apercu, swap: swap ?? bonnets,
    settings: settings.map(([key, title, list]) => ({
      id: key, title, names: list.map((v) => v[0]), at: chosen[key],
      set: (i, p) => {
        chosen[key] = i;
        // Un réglage peut avoir plus à dire que son nom (terrain agrandi, par exemple).
        const note = onSet?.(key, opt(key), chosen);
        ctx.toast(p.guest, typeof note === 'string' ? note : `${list[i][0]}.`);
      },
    })),
  });
  ctx.zone((p) => {
    if (p.guest.riding) return null;
    // Pendant une partie (et tant qu'on reste près de l'endroit où elle finit), le lieu reste celui
    // du jeu, même si la piste mène loin de son point de départ.
    const run = ctx.park.croix?.defis.runs.get(p);
    if (run && String(run.host.id).startsWith('hiver-')) {
      const spot = run.over ? (run.endedAt ??= p.walk.pos.clone()) : null;
      if (!run.over || p.walk.pos.distanceTo(spot) < 5) return run.host.id === `hiver-${id}` ? { place: place(p) } : null;
    }
    return inside(p.walk.pos.x - O.x, p.walk.pos.z - O.z) ? { place: place(p) } : null;
  });
  const [x, z, label, verb = 'Jouer'] = spot;
  ctx.spot(O.x + x, O.z + z, label, verb, (guest) => ctx.play(guest), 1.5, ctx.floor(O.x + x, O.z + z));
  return { opt, chosen, lists };
}

// La consigne au milieu de l'écran.
export function cue(run, text) {
  let line = run.stage.querySelector('.consigne');
  if (!line) {
    line = document.createElement('p');
    line.className = 'consigne haute';
    run.stage.append(line);
  }
  if (line.textContent !== text) line.textContent = text;
}

// Prend la main sur le personnage : son double s'installe sur la monture, et la caméra la suit.
export function mount(ctx, run, thing, { pose = 'stand', seat = [0, 0.1, 0], turn = 0, cam = [7, 0.34], swing = 0, fixed, player } = {}) {
  const p = player ?? run.p, walk = p.walk;
  ctx.moving.add(thing);
  const rider = new Passenger();
  rider.sitOn(thing, walk.hero.rider.look, pose);
  rider.group.position.set(...seat);
  rider.group.rotation.y = turn;
  dressDouble(rider.body, p.n);
  applyStyle(thing);
  const before = walk.indoor;
  walk.stance = null;
  walk.wear?.('walk');
  walk.away = true;
  walk.hero.group.visible = false;
  walk.indoor = { dist: cam[0], pitch: cam[1], by: 'hiver' };
  return {
    thing, rider,
    steer: () => p.steer ?? { x: 0, y: 0 },
    player: p,
    view(dist, pitch) {
      walk.indoor = { dist, pitch, by: 'hiver' };
    },
    // « heading » : la direction regardée ; la caméra reste derrière.
    place(x, y, z, heading, time) {
      thing.position.set(x, y, z);
      thing.rotation.y = heading;
      walk.pos.set(x, y, z);
      walk.vel.set(0, 0, 0);
      walk.vy = 0;
      walk.facing = heading;
      // « swing » : on regarde de trois quarts ou de profil ; « fixed » : la vue ne tourne pas.
      walk.camYaw = fixed ?? heading + Math.PI + swing;
      rider.update(time);
    },
    release(at) {
      undressDouble(rider.body);
      thing.removeFromParent();
      walk.away = false;
      walk.hero.group.visible = true;
      if (walk.indoor?.by === 'hiver') walk.indoor = before ?? null;
      if (at) {
        walk.pos.set(O.x + at[0], ctx.floor(O.x + at[0], O.z + at[1]), O.z + at[1]);
        walk.vel.set(0, 0, 0);
      }
    },
  };
}

// Pour les jeux à pied : on place le personnage et la caméra, puis on les rend comme on les a trouvés.
export function stage(ctx, run, { x, z, facing = Math.PI, dist = 8, pitch = 0.45 }) {
  const saved = run.walkers.map((w, i) => {
    const keep = { w, indoor: w.indoor };
    w.stance = null;
    w.wear?.('walk');
    const px = O.x + x + (run.walkers.length > 1 ? (i ? 1.3 : -1.3) : 0);
    w.pos.set(px, ctx.floor(px, O.z + z), O.z + z);
    w.vel.set(0, 0, 0);
    w.facing = facing;
    w.camYaw = facing + Math.PI;
    w.indoor = { dist, pitch, by: 'hiver' };
    return keep;
  });
  return () => saved.forEach(({ w, indoor }) => w.indoor?.by === 'hiver' && (w.indoor = indoor ?? null));
}
