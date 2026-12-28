// Le traîneau à chiens et la motoneige : deux circuits à parcourir. Le stick change de trajectoire,
// A donne un coup d'accélérateur, X ralentit. On ramasse les fanions et on évite les rochers.
import { THREE, applyStyle, mat, settings } from '../core.js';
import { sound } from '../audio.js';
import { Passenger } from '../boats/passenger.js';
import { paint, glow, box, cyl, cone, ball, put, group, board } from '../park/kit.js';
import { O, clamp, chrono, COLOURS, activity, cue, mount } from './commun.js';

// Les tracés, par rapport au milieu du parc.
export const SLED = Array.from({ length: 16 }, (_, i) => [18 + Math.sin((i / 16) * Math.PI * 2) * 48, 66 - Math.cos((i / 16) * Math.PI * 2) * 20]);
export const SNOWMOBILE = [[0, 95], [48, 82], [80, 50], [94, 0], [82, -42], [76, -72], [62, -96], [38, -112], [0, -114], [-38, -112], [-62, -96], [-76, -72], [-82, -42], [-94, 0], [-80, 50], [-48, 82]];
const LAPS = [['1 tour', 1], ['2 tours', 2], ['3 tours', 3], ['4 tours', 4], ['5 tours', 5]];
const ROCKS = [['Piste dégagée', 0], ['Quelques rochers', 4], ['Des rochers', 8], ['Beaucoup de rochers', 13], ['Champ de rochers', 20]];
const TEAMS = [['2 chiens', 2], ['3 chiens', 3], ['4 chiens', 4], ['6 chiens', 6], ['8 chiens', 8]];
const BREEDS = [['Huskies', ['#5a616e', '#f4f6fa']], ['Malamutes', ['#3b3a3f', '#d8d2c8']], ['Samoyèdes', ['#f6f4ee', '#ffffff']], ['Chiens du Groenland', ['#a8743f', '#f0e2c8']], ['Labradors', ['#e2b96a', '#f3d9a4']]];
const RIVALS = [['Aucun rival', 0], ['1 rival', 1], ['2 rivaux', 2], ['3 rivaux', 3], ['4 rivaux', 4]];
const ENGINES = [['Tranquille', 14], ['Routière', 18], ['Sportive', 23], ['Puissante', 28], ['Fusée', 34]];

export function circuit(ctx) {
  const curveOf = (points) => new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(O.x + x, 0, O.z + z)), true);
  const rock = paint('#6d7484', { rough: 0.95 }), cap = paint('#ffffff'), wood = paint('#8a5a3b');
  const heightAt = (x, z) => ctx.floor(x, z);
  // Le point du tracé à la distance « u », décalé de « lat » sur le côté.
  const at = (track, u, lat) => {
    const k = ((u / track.length) % 1 + 1) % 1, p = track.path.getPointAt(k), t = track.path.getTangentAt(k);
    const x = p.x - t.z * lat, z = p.z + t.x * lat;
    return { x, z, y: heightAt(x, z), heading: Math.atan2(t.x, t.z), t };
  };
  const trail = (points, color) => {
    const track = { path: curveOf(points) };
    track.path.arcLengthDivisions = 600;
    track.length = track.path.getLength();
    // La piste damée : un ruban continu qui épouse le relief, avec ses bords relevés et les traces.
    const n = Math.round(track.length / 0.8), across = [[-2.9, 0.02, '#ffffff'], [-2.45, 0.09, '#ffffff'], [-2.1, 0.05, '#d3e1f4'], [-0.95, 0.05, '#d8e5f6'], [-0.72, 0.04, '#b9cce8'], [-0.5, 0.05, '#dbe7f7'], [0.5, 0.05, '#dbe7f7'], [0.72, 0.04, '#b9cce8'], [0.95, 0.05, '#d8e5f6'], [2.1, 0.05, '#d3e1f4'], [2.45, 0.09, '#ffffff'], [2.9, 0.02, '#ffffff']];
    const verts = [], tints = [], faces = [], c = new THREE.Color();
    for (let i = 0; i <= n; i++) {
      for (const [lat, lift, color] of across) {
        const a = at(track, ((i % n) / n) * track.length, lat);
        verts.push(a.x, a.y + lift, a.z);
        c.set(color).multiplyScalar(i % 2 ? 1 : 0.985).toArray(tints, tints.length);
      }
    }
    const w = across.length;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < w - 1; j++) {
        const k = i * w + j;
        faces.push(k, k + 1, k + w, k + 1, k + w + 1, k + w);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    const pair = mat('#ffffff', { vertexColors: true, realColor: '#ffffff', rough: 0.9, side: THREE.DoubleSide });
    const ribbon = new THREE.Mesh(geo, pair[settings.style]);
    ribbon.userData.pair = pair;
    ribbon.receiveShadow = true;
    ctx.root.add(ribbon);
    for (let i = 0; i < Math.round(track.length / 9.6); i++) {
      for (const s of [-1, 1]) {
        const p = at(track, i * 9.6, s * 3.4);
        put(ctx.still, cyl(0.06, 0.06, 1.1, 6), paint(color), [p.x, p.y + 0.55, p.z]);
        put(ctx.still, ball(0.09, 8, 6), paint(color), [p.x, p.y + 1.15, p.z]);
      }
    }
    return track;
  };
  const sledTrack = trail(SLED, '#8a5a3b'), mobileTrack = trail(SNOWMOBILE, '#ff7a2e');
  const gate = (track, text, color) => {
    const a = at(track, 0, -3.8), b = at(track, 0, 3.8), mid = at(track, 0, 0);
    for (const p of [a, b]) {
      put(ctx.still, cyl(0.14, 0.16, 4, 8), wood, [p.x, p.y + 2, p.z]);
      ctx.solids.push({ x: p.x, z: p.z, r: 0.25 });
    }
    for (const turn of [0, Math.PI]) {
      const sign = board(text, color, 5, 0.85);
      sign.position.set(mid.x, mid.y + 4.2, mid.z);
      sign.rotation.y = mid.heading + turn;
      ctx.still.add(sign);
    }
  };
  gate(sledTrack, 'Traîneau à chiens', '#8a5a3b');
  gate(mobileTrack, 'Motoneige', '#c0405a');

  const dog = ([coat, belly]) => {
    const g = new THREE.Group(), fur = paint(coat, { rough: 0.95 }), light = paint(belly, { rough: 0.95 });
    put(g, box(0.34, 0.36, 0.82, 0.14), fur, [0, 0.52, 0]);
    put(g, box(0.3, 0.14, 0.6, 0.06), light, [0, 0.38, 0.04]);
    const head = group(g, 0, 0.78, 0.46);
    put(head, box(0.3, 0.28, 0.3, 0.1), fur, [0, 0, 0]);
    put(head, box(0.16, 0.13, 0.2, 0.05), light, [0, -0.05, 0.22]);
    put(head, ball(0.04), paint('#1c1c22'), [0, -0.02, 0.33]);
    for (const s of [-1, 1]) {
      put(head, cone(0.07, 0.16, 6), fur, [s * 0.1, 0.19, -0.04]);
      put(head, ball(0.028), paint('#1c1c22'), [s * 0.08, 0.04, 0.15]);
    }
    put(g, cyl(0.04, 0.08, 0.42, 6), fur, [0, 0.76, -0.46], [-0.7, 0, 0]);
    g.userData.legs = [[-0.11, 0.28], [0.11, 0.28], [-0.11, -0.28], [0.11, -0.28]].map(([x, z]) => {
      const leg = group(g, x, 0.42, z);
      put(leg, box(0.1, 0.42, 0.11, 0.04), fur, [0, -0.2, 0]);
      return leg;
    });
    return g;
  };
  const sled = (color, n, breed) => {
    const g = new THREE.Group();
    g.rotation.order = 'YXZ';
    const body = paint(color, { rough: 0.45 });
    for (const s of [-1, 1]) {
      put(g, box(0.07, 0.08, 2.2, 0.02), wood, [s * 0.38, 0.05, 0.1]);
      put(g, box(0.06, 0.95, 0.06, 0.02), wood, [s * 0.34, 0.55, -0.45], [0.18, 0, 0]);
    }
    put(g, box(0.82, 0.3, 1.1, 0.06), body, [0, 0.33, 0.45]);
    put(g, box(0.8, 0.07, 0.07, 0.02), wood, [0, 1.0, -0.55]);
    put(g, box(0.4, 0.3, 0.3, 0.05), paint('#ffc531'), [0, 0.62, 0.55]);
    // L'attelage, deux par deux, devant le traîneau.
    g.userData.dogs = Array.from({ length: n }, (_, i) => {
      const d = dog(breed);
      d.position.set(n % 2 && i === n - 1 ? 0 : i % 2 ? 0.45 : -0.45, 0, 2 + Math.floor(i / 2) * 1.15);
      g.add(d);
      return d;
    });
    put(g, box(0.035, 0.035, 1.3 + Math.ceil(n / 2) * 1.15, 0.01), paint('#e2475f'), [0, 0.45, 0.9 + Math.ceil(n / 2) * 0.6]);
    return g;
  };
  const mobile = (color) => {
    const g = new THREE.Group();
    g.rotation.order = 'YXZ';
    const body = paint(color, { rough: 0.3 }), black = paint('#23262f', { rough: 0.6 });
    put(g, box(0.82, 0.42, 1.5, 0.16), body, [0, 0.5, 0.15]);
    put(g, box(0.62, 0.3, 0.6, 0.14), body, [0, 0.72, 0.62]);
    put(g, box(0.6, 0.4, 0.05, 0.02), paint('#bfe3ff', { rough: 0.05, metal: 0.4 }), [0, 1.05, 0.74], [-0.5, 0, 0]);
    put(g, box(0.56, 0.16, 0.9, 0.07), black, [0, 0.76, -0.3]);
    put(g, box(0.7, 0.26, 1.7, 0.12), black, [0, 0.18, -0.25]);
    put(g, cyl(0.03, 0.03, 0.8, 8).rotateZ(Math.PI / 2), black, [0, 1.03, 0.36]);
    put(g, box(0.22, 0.12, 0.06, 0.02), glow('#fff2c0', 1.2, 2.5), [0, 0.74, 0.94]);
    for (const s of [-1, 1]) {
      put(g, box(0.16, 0.05, 1.1, 0.02), black, [s * 0.5, 0.04, 0.75]);
      put(g, box(0.16, 0.05, 0.24, 0.02), body, [s * 0.5, 0.11, 1.34], [-0.55, 0, 0]);
      put(g, box(0.06, 0.34, 0.06), black, [s * 0.42, 0.22, 0.7], [0, 0, s * 0.45]);
    }
    return g;
  };

  // Ce qu'on trouve sur la piste : les fanions à ramasser et les rochers.
  const scatter = (run, rocks) => {
    const s = run.s, track = s.track;
    const items = [];
    const n = Math.max(8, Math.round(track.length / 26));
    for (let i = 0; i < n; i++) items.push({ kind: 'flag', u: ((i + 0.6) / n) * track.length, lat: (run.random() - 0.5) * 3.6 });
    for (let i = 0; i < rocks; i++) items.push({ kind: 'rock', u: 18 + ((i + run.random() * 0.6) / Math.max(1, rocks)) * (track.length - 26), lat: (run.random() - 0.5) * 4 });
    for (const it of items) {
      const p = at(track, it.u, it.lat);
      const g = new THREE.Group();
      if (it.kind === 'flag') {
        put(g, cyl(0.05, 0.05, 1.3, 6), wood, [0, 0.65, 0]);
        put(g, box(0.62, 0.4, 0.04, 0.01), glow('#ffd23f', 0.6, 1.8), [0.32, 1.1, 0]);
      } else {
        put(g, ball(0.6, 9, 7).scale(1.2, 0.75, 1), rock, [0, 0.3, 0]);
        put(g, ball(0.34, 8, 6).scale(1.3, 0.55, 1.1), cap, [0, 0.72, 0]);
      }
      g.position.set(p.x, p.y, p.z);
      g.rotation.y = p.heading;
      s.root.add(g);
      it.g = g;
      it.lap = -1;
    }
    s.items = items;
  };

  // La distance qui sépare « from » d'un point du tracé, devant si elle est positive.
  const ahead = (s, to, from) => {
    const L = s.track.length;
    return ((((to - from) % L) + L * 1.5) % L) - L / 2;
  };
  const pose = (run, who, time) => {
    const s = run.s, p = at(s.track, who.u, who.lat), ahead = at(s.track, who.u + 1.2, who.lat);
    return { ...p, pitch: -Math.atan2(ahead.y - p.y, Math.hypot(ahead.x - p.x, ahead.z - p.z)) };
  };
  const animate = (thing, v, time) => {
    for (const [i, d] of (thing.userData.dogs ?? []).entries()) {
      const w = Math.sin(time * (4 + v * 1.1) + i * 1.3) * Math.min(0.8, v * 0.1);
      d.userData.legs.forEach((leg, k) => (leg.rotation.x = k < 2 ? w : -w));
      d.position.y = Math.abs(w) * 0.08;
    }
  };

  const race = (kind, set) => {
    const isSled = kind === 'traineau';
    return {
      id: kind, name: isSled ? 'La course de traîneau' : 'La course de motoneige', kind: 'monde', verb: isSled ? 'Allez !' : 'Turbo', freeze: true,
      buttons: [{ key: 'a', label: isSled ? 'Allez !' : 'Turbo' }, { key: 'x', label: isSled ? 'Tout doux' : 'Freiner' }],
      rule: 'Stick pour vous placer : fanions à prendre, rochers à éviter.',
      result: (run) => `Temps : ${chrono(run.score)} · Fanions : ${run.s?.flags ?? 0}`,
      low: true,
      start(run) {
        const color = set.opt('couleur');
        const thing = isSled ? sled(color, set.opt('chiens'), set.opt('race')) : mobile(color);
        const ride = mount(ctx, run, thing, isSled ? { pose: 'ski', seat: [0, 0.12, -0.8], cam: [10, 0.42] } : { pose: 'car', seat: [0, 0.62, -0.28], cam: [9, 0.36] });
        const root = new THREE.Group();
        ctx.moving.add(root);
        run.s = { ride, root, track: isSled ? sledTrack : mobileTrack, u: 0.1, lat: run.match ? (run.p.n === 1 ? -1.4 : 1.4) : 0, v: 0, wait: 2.6, t: 0, boost: 0, energy: 1, slow: 0, flags: 0, laps: set.opt('tours'), top: isSled ? 8 + set.opt('chiens') * 0.75 : set.opt('moteur'), rivals: [] };
        const s = run.s;
        if (!isSled) {
          s.rivals = Array.from({ length: set.opt('rivaux') }, (_, i) => {
            const color = ['#2fbf6a', '#7c5cd6', '#12b5a5', '#ff5d97'][i], m = mobile(color);
            root.add(m);
            // Un pilote sur chaque motoneige.
            const rider = new Passenger();
            rider.sitOn(m, { shirt: color, pants: '#23304e', cap: true, capColor: color }, 'car');
            rider.group.position.set(0, 0.62, -0.28);
            rider.update(i);
            applyStyle(m);
            return { thing: m, u: 3 + i * 3, lat: (i % 2 ? 1 : -1) * (1 + (i > 1 ? 0.8 : 0)), pace: s.top * (0.84 + run.random() * 0.14) };
          });
        }
        scatter(run, set.opt('rochers'));
        applyStyle(root);
        const p = pose(run, s, 0);
        ride.place(p.x, p.y, p.z, p.heading, 0);
      },
      action(run) {
        const s = run.s;
        if (s.wait > 0 || s.energy < 0.3) return;
        s.energy -= 0.3;
        s.boost = 1.2;
        sound.voice?.(isSled ? 'hop' : 'wouhou');
        sound.hiss?.(0.6, { freq: 700, gain: 0.14 });
      },
      button(run, key) {
        if (key === 'x') run.s.slow = 0.8;
      },
      update(run, dt) {
        const s = run.s, total = s.laps * s.track.length, steer = s.ride.steer();
        s.boost -= dt;
        s.slow -= dt;
        const rank = () => 1 + s.rivals.filter((r) => r.u > s.u).length;
        if (s.wait > 0) {
          s.wait -= dt;
          cue(run, s.wait > 0.8 ? 'Prêt ?' : 'Partez !');
        } else {
          s.t += dt;
          s.energy = Math.min(1, s.energy + dt * 0.12);
          const want = s.top * (s.boost > 0 ? 1.45 : 1) * (s.slow > 0 ? 0.55 : 1) * (1 + steer.y * 0.2);
          s.v += (want - s.v) * Math.min(1, 0.9 * dt);
          s.u += s.v * dt;
          const lat0 = s.lat;
          s.lat = clamp(s.lat + steer.x * -5 * dt, -2.6, 2.6);
          for (const r of s.rivals) {
            // Les rivaux attendent un peu celui qui traîne, et se font moins faciles quand il file.
            const gap = clamp((s.u - r.u) / 60, -1, 1);
            r.u += r.pace * (1 + gap * 0.12) * Math.min(1, s.t / 2.5) * dt;
            // Ils contournent les rochers et ne vous traversent pas.
            const rock = s.items.find((it) => it.kind === 'rock' && ahead(s, it.u, r.u) < 9 && ahead(s, it.u, r.u) > -1 && Math.abs(r.lat - it.lat) < 1.4);
            if (rock) r.lat += clamp(rock.lat + (rock.lat > 0 ? -1.6 : 1.6) - r.lat, -6 * dt, 6 * dt);
            const du = r.u - s.u;
            if (Math.abs(du) < 2.1 && Math.abs(r.lat - s.lat) < 1.05) {
              // On se cogne : on s'écarte, et celui de derrière ne passe pas à travers.
              const side = Math.sign(r.lat - s.lat) || 1;
              r.lat = clamp(r.lat + side * 3 * dt, -2.6, 2.6);
              s.lat = clamp(s.lat - side * 3 * dt, -2.6, 2.6);
              if (du > 0) (s.u = r.u - 2.1), (s.v = Math.min(s.v, r.pace * 0.92));
              else r.u = s.u - 2.1;
              if (!s.knock) (s.knock = 0.5), sound.boing();
            }
          }
          s.knock = Math.max(0, (s.knock ?? 0) - dt);
          const lap = Math.floor(s.u / s.track.length), u = s.u % s.track.length;
          for (const it of s.items) {
            if (it.kind === 'rock') {
              // Un rocher est solide : on bute devant, puis on glisse autour.
              const d = ahead(s, it.u, s.u);
              if (d < -0.6 || d > 1.9) continue;
              if (it.lap !== lap) {
                if (Math.abs(s.lat - it.lat) > 1.15) continue;
                const side = Math.sign(s.lat - it.lat) || (it.lat > 0 ? -1 : 1);
                it.way = Math.abs(it.lat + side * 1.25) > 2.6 ? -side : side;
                it.lap = lap;
                s.v *= 0.3;
                s.boost = 0;
                run.flash();
                sound.boing();
                ctx.confetti.burst(it.g.position.clone().setY(it.g.position.y + 0.9), 24, 3, 0.4, '#ffffff');
                s.said = ['Boum ! Un rocher', 0.9];
              }
              // Après le choc, le manche ne ramène pas dans le rocher.
              const was = (lat0 - it.lat) * it.way, now = (s.lat - it.lat) * it.way;
              const k = Math.max(now, Math.min(1.25, was + 6 * dt));
              s.lat = clamp(it.lat + it.way * k, -2.6, 2.6);
              if (d > 0 && k < 1.15) s.u -= 1.9 - d;
              s.v = Math.max(s.v, 2.5);
              continue;
            }
            if (it.lap === lap || Math.abs(u - it.u) > 1.4 || Math.abs(s.lat - it.lat) > 1.1) continue;
            it.lap = lap;
            s.flags++;
            s.energy = Math.min(1, s.energy + 0.15);
            sound.note(9 + (s.flags % 8), 0.1);
            s.said = ['Fanion !', 0.6];
          }
          for (const it of s.items) if (it.kind === 'flag') it.g.visible = it.lap !== Math.floor(s.u / s.track.length);
          if (s.said && (s.said[1] -= dt) <= 0) s.said = null;
          cue(run, s.said?.[0] ?? '');
        }
        run.stage.querySelector('.consigne').hidden = !s.said && s.wait <= 0;
        const p = pose(run, s);
        s.ride.thing.rotation.x = p.pitch;
        s.ride.thing.rotation.z = isSled ? steer.x * 0.06 : steer.x * 0.22;
        s.ride.place(p.x, p.y, p.z, p.heading - steer.x * 0.12, run.time);
        animate(s.ride.thing, s.v, run.time);
        // Les chiens sautent par-dessus les rochers au lieu de passer au travers.
        for (const d of s.ride.thing.userData.dogs ?? []) {
          for (const it of s.items) {
            if (it.kind !== 'rock') continue;
            const gap = ahead(s, it.u, s.u + d.position.z);
            if (Math.abs(gap) < 1.3 && Math.abs(s.lat - d.position.x - it.lat) < 1.2) d.position.y = Math.max(d.position.y, Math.cos((gap / 1.3) * (Math.PI / 2)) * 1.05);
          }
        }
        for (const r of s.rivals) {
          const q = pose(run, r);
          r.thing.position.set(q.x, q.y, q.z);
          r.thing.rotation.set(q.pitch, q.heading, 0);
        }
        const bar = '▮'.repeat(Math.round(s.energy * 5)) + '▯'.repeat(5 - Math.round(s.energy * 5));
        run.status(`Tour ${Math.min(s.laps, Math.floor(s.u / s.track.length) + 1)} / ${s.laps}${s.rivals.length ? ` · ${rank()}${rank() === 1 ? 'er' : 'e'}` : ''} · Fanions ${s.flags}`, `${bar} ${chrono(s.t)}`);
        run.score = Math.round(s.t * 10) / 10;
        if (s.u >= total) {
          const first = rank() === 1;
          ctx.confetti.burst(new THREE.Vector3(p.x, p.y + 3, p.z), 80, 6, 0.6);
          run.end(first, first ? (s.rivals.length ? 'Vous gagnez la course !' : 'Arrivée !') : `Arrivée en ${rank()}e position`);
        }
      },
      stop(run) {
        const s = run.s;
        if (!s) return;
        s.ride.release(isSled ? [14, 40] : [6, 40]);
        s.root.removeFromParent();
      },
    };
  };

  const sledSet = {}, mobileSet = {};
  const start = at(sledTrack, 0, 0), go = at(mobileTrack, 0, 0);
  Object.assign(sledSet, activity(ctx, {
    id: 'traineau', name: 'Le traîneau à chiens',
    inside: (x, z) => Math.hypot(x - (start.x - O.x), z - (start.z - O.z)) < 7,
    spot: [start.x - O.x + 5.5, start.z - O.z - 2, 'Mener le traîneau à chiens', 'Partir'],
    settings: [['chiens', 'Attelage', TEAMS, 2], ['race', 'Chiens', BREEDS], ['tours', 'Tours', LAPS, 0], ['rochers', 'Rochers', ROCKS, 1], ['couleur', 'Traîneau', COLOURS, 0]],
    defis: [race('traineau', sledSet)],
  }));
  Object.assign(mobileSet, activity(ctx, {
    id: 'motoneige', name: 'La motoneige',
    inside: (x, z) => Math.hypot(x - (go.x - O.x), z - (go.z - O.z)) < 7,
    spot: [go.x - O.x + 5.5, go.z - O.z - 2, 'Monter sur la motoneige', 'Démarrer'],
    settings: [['moteur', 'Moteur', ENGINES, 2], ['rivaux', 'Rivaux', RIVALS, 2], ['tours', 'Tours', LAPS, 0], ['rochers', 'Rochers', ROCKS, 1], ['couleur', 'Motoneige', COLOURS, 1]],
    defis: [race('motoneige', mobileSet)],
  }));
}
