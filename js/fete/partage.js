// Les amis comptés dans la commande : ils viennent autour de vous, chacun avec sa part, se régalent
// quelques secondes, puis repartent.
import { THREE, applyStyle } from '../core.js';
import { sound } from '../audio.js';
import { Visitor, everyone } from '../park/crowd.js';
import { makeTreat } from './gourmandises.js';

const parties = new Map(); // un groupe d'amis par promeneur
const STAY = 10;

export const friendsOf = (guest) => parties.get(guest)?.friends.length ?? 0;

function leave(guest) {
  for (const { v } of parties.get(guest)?.friends ?? []) {
    v.group.removeFromParent();
    const at = everyone.indexOf(v);
    if (at >= 0) everyone.splice(at, 1);
  }
  parties.delete(guest);
}

export function share(park, guest, kind, treat, n) {
  leave(guest);
  if (n <= 0) return;
  const { pos, facing } = guest.walk;
  const friends = Array.from({ length: n }, (_, i) => {
    // Sur les côtés et un peu en arrière : jamais dans le comptoir.
    const turn = facing + (i % 2 ? -1 : 1) * (1.45 + Math.floor(i / 2) * 0.6);
    const x = pos.x + Math.sin(turn) * 1.4, z = pos.z + Math.cos(turn) * 1.4;
    const v = new Visitor(park.group, { scale: 1.05 });
    v.stand(x, z, turn + Math.PI);
    v.group.position.set(x, pos.y, z);
    const hand = new THREE.Group();
    hand.position.set(0, -0.6, 0.05);
    v.arms[1].add(hand);
    const up = new THREE.Group();
    hand.add(up);
    const food = new THREE.Group();
    up.add(food);
    makeTreat(kind, { ...treat, number: 1 }, up, food);
    applyStyle(hand);
    return { v, up };
  });
  parties.set(guest, { friends, age: 0 });
  sound.pop();
}

export function feast(dt) {
  for (const [guest, party] of parties) {
    party.age += dt;
    if (party.age > STAY) {
      leave(guest);
      continue;
    }
    party.friends.forEach(({ v, up }, i) => {
      // La part monte à la bouche et redescend, en restant droite.
      const lift = Math.max(0, Math.sin(party.age * 2.4 + i * 1.3));
      v.arms[1].rotation.x = -0.85 - lift * 1.2;
      up.rotation.x = -v.arms[1].rotation.x;
    });
  }
}
