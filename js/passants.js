// Les gens du parc que l'on peut aborder : promeneurs et visiteurs debout.
// Chacun sait saluer, et peut quitter un instant sa place pour vous accompagner.
import { THREE } from './core.js';
import { everyone } from './park/crowd.js';

// Ceux que l'on ne dérange pas : les forains, les balayeurs, les gens assis.
const FREE = new Set(['stroll', 'watch', 'cheer', 'salute']);
const world = new THREE.Vector3();

// La coiffure du passant, reprise telle quelle sur le personnage qui vous suit.
const HAIR = { folk: ['court', 'long', 'chignons', 'court', 'court'], crowd: ['court', 'long', 'chignons', 'court'] };

function fromVisitor(v) {
  const [skin, hair, eyes, shirt, pants, shoes, capColor] = v.colors;
  return {
    at: v.group.position, // les groupes des visiteurs sont posés à l'origine du parc
    h: v.group.scale.x,
    hello(x, z) {
      v.pause = 2.6;
      v.group.rotation.y = Math.atan2(x - v.group.position.x, z - v.group.position.z);
      if (v.mood === 'salute') return;
      const was = v.mood;
      v.mood = 'salute';
      setTimeout(() => (v.mood = was), 2400);
    },
    take() {
      v.taken = true;
      v.group.visible = false;
      return {
        look: { skin, hair, eyes, shirt, pants, shoes, hairStyle: HAIR.crowd[v.style], cap: v.style === 3, capColor, age: v.group.scale.x < 0.9 ? 'enfant' : 'adulte' },
        restore: () => (v.taken = false),
      };
    },
  };
}

function fromFolk(person, scene) {
  return {
    at: person.at,
    h: person.h,
    scene,
    person,
    hello(x, z, kind = 'salut') { scene.react = { kind, x, z, left: 2.5 }; },
    take() {
      person.taken = true;
      return {
        look: {
          skin: person.skin, hair: person.hair, shirt: person.top, pants: person.pants, shoes: person.shoe,
          hairStyle: HAIR.folk[person.style], cap: person.style === 3, capColor: person.capColor, age: person.small ? 'enfant' : 'adulte',
        },
        restore: () => (person.taken = false),
      };
    },
  };
}

// La personne libre la plus proche, ou rien.
export function passerby(park, at, radius = 3.6) {
  let best = null, near = radius;
  for (const v of everyone) {
    if (!v.at || v.taken || v.staff || !FREE.has(v.mood) || !v.group.visible || !v.group.parent) continue;
    if (Math.abs(v.at.x - at.x) > radius || Math.abs(v.at.y - at.z) > radius) continue;
    v.group.getWorldPosition(world);
    const d = Math.hypot(world.x - at.x, world.z - at.z);
    if (d < near && Math.abs(world.y - at.y) < 1.2) (near = d), (best = fromVisitor(v));
  }
  for (const s of park.folk.scenes) {
    // Les gens attablés ou assis restent où ils sont ; le petit sur les épaules aussi.
    if (s.def.seated || s.type === 'epaules' || !s.visible || Math.hypot(s.x - at.x, s.z - at.z) > radius + 4) continue;
    for (const person of s.people) {
      if (person.taken) continue;
      const d = Math.hypot(person.at.x - at.x, person.at.z - at.z);
      if (d < near) (near = d), (best = fromFolk(person, s));
    }
  }
  return best;
}
