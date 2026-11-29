// Tumbleworks — parts.js
// Factories that build spawnable parts out of engine particles and
// constraints. Every part is a small body: a list of particles, a list of
// constraints, a kind, a colour and a draw hint for the renderer.
import { makeParticle, makeConstraint } from './physics.js';

let nextId = 1;

function body(kind, particles, constraints, extra) {
  return Object.assign(
    { id: nextId++, kind, particles, constraints, label: kind },
    extra || {}
  );
}

function register(engine, b) {
  for (const p of b.particles) engine.addParticle(p);
  for (const c of b.constraints) engine.addConstraint(c);
  return b;
}

function quad(engine, x, y, half, invMass, kind, color, label) {
  const p = [
    makeParticle(x - half, y - half, 7, invMass),
    makeParticle(x + half, y - half, 7, invMass),
    makeParticle(x + half, y + half, 7, invMass),
    makeParticle(x - half, y + half, 7, invMass),
  ];
  const c = [
    makeConstraint(p[0], p[1], 1), makeConstraint(p[1], p[2], 1),
    makeConstraint(p[2], p[3], 1), makeConstraint(p[3], p[0], 1),
    makeConstraint(p[0], p[2], 1), makeConstraint(p[1], p[3], 1),
  ];
  return register(engine, body(kind, p, c, { color, label, half }));
}

export function spawnCrate(engine, x, y) {
  return quad(engine, x, y, 26, 1, 'crate', '#c98a4b', 'Crate');
}

export function spawnPlank(engine, x, y) {
  const a = makeParticle(x - 55, y, 8, 1);
  const b = makeParticle(x + 55, y, 8, 1);
  const mid = makeParticle(x, y, 6, 1);
  const c = [
    makeConstraint(a, b, 1),
    makeConstraint(a, mid, 1),
    makeConstraint(mid, b, 1),
  ];
  return register(engine, body('plank', [a, mid, b], c, {
    color: '#8a5a2b', label: 'Plank', half: 55,
  }));
}

export function spawnWheel(engine, x, y) {
  const center = makeParticle(x, y, 8, 1);
  const rim = [];
  const n = 8;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    rim.push(makeParticle(x + Math.cos(a) * 24, y + Math.sin(a) * 24, 7, 1));
  }
  const c = [];
  for (let i = 0; i < n; i++) {
    c.push(makeConstraint(center, rim[i], 1));
    c.push(makeConstraint(rim[i], rim[(i + 1) % n], 1));
  }
  return register(engine, body('wheel', [center, ...rim], c, {
    color: '#3e6b8e', label: 'Wheel', radius: 24,
  }));
}

export function spawnBall(engine, x, y) {
  const p = makeParticle(x, y, 18, 1);
  return register(engine, body('ball', [p], [], {
    color: '#d94f3d', label: 'Ball', radius: 18,
  }));
}

export function spawnBalloon(engine, x, y) {
  const p = makeParticle(x, y, 20, 0.4);
  p.lift = true; // renderer + main loop give it buoyancy
  return register(engine, body('balloon', [p], [], {
    color: '#e8b23a', label: 'Balloon', radius: 20,
  }));
}

export function spawnRocket(engine, x, y) {
  const nose = makeParticle(x, y - 22, 7, 1);
  const left = makeParticle(x - 14, y + 16, 7, 1);
  const right = makeParticle(x + 14, y + 16, 7, 1);
  const c = [
    makeConstraint(nose, left, 1),
    makeConstraint(nose, right, 1),
    makeConstraint(left, right, 1),
  ];
  const b = body('rocket', [nose, left, right], c, {
    color: '#e8e8e8', label: 'Rocket',
  });
  b.thrust = 0;
  return register(engine, b);
}

export function spawnBomb(engine, x, y) {
  const p = makeParticle(x, y, 16, 1);
  const b = body('bomb', [p], [], { color: '#2b2b33', label: 'Bomb', radius: 16 });
  b.fuse = 2.2; // seconds until it pops on its own
  return register(engine, b);
}

export const PART_DEFS = [
  { key: 'crate', name: 'Crate', spawn: spawnCrate },
  { key: 'plank', name: 'Plank', spawn: spawnPlank },
  { key: 'wheel', name: 'Wheel', spawn: spawnWheel },
  { key: 'ball', name: 'Ball', spawn: spawnBall },
  { key: 'balloon', name: 'Balloon', spawn: spawnBalloon },
  { key: 'rocket', name: 'Rocket', spawn: spawnRocket },
  { key: 'bomb', name: 'Bomb', spawn: spawnBomb },
];

export function spawnPart(engine, key, x, y) {
  const def = PART_DEFS.find((d) => d.key === key);
  if (!def) return null;
  return def.spawn(engine, x, y);
}

// Remove a whole body (its particles and the constraints touching them).
export function removeBody(engine, b) {
  engine.removeParticles(b.particles);
}

// Link two bodies with a rope: a soft constraint between their nearest
// particles. Returns the constraint or null.
export function linkBodies(engine, a, b) {
  let best = null;
  let bestD = Infinity;
  for (const pa of a.particles) {
    for (const pb of b.particles) {
      const d = Math.hypot(pb.x - pa.x, pb.y - pa.y);
      if (d < bestD) { bestD = d; best = [pa, pb]; }
    }
  }
  if (!best) return null;
  const c = makeConstraint(best[0], best[1], 0.35);
  c.rope = true;
  engine.addConstraint(c);
  return c;
}
