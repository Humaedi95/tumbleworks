// Tumbleworks — physics.js
// A tiny verlet particle-and-constraint engine, written from scratch.
// Particles carry position + previous position; constraints pull pairs
// back to their rest length; collisions keep everything inside the yard.
export const GRAVITY_DEFAULT = 900;

export function makeParticle(x, y, radius, invMass) {
  return { x, y, px: x, py: y, r: radius, invMass, fixed: invMass === 0 };
}

export function makeConstraint(a, b, stiffness) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return { a, b, rest: Math.hypot(dx, dy) || 1, stiffness: stiffness ?? 1 };
}

export class Engine {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.gravity = GRAVITY_DEFAULT;
    this.particles = [];
    this.constraints = [];
    this.segments = []; // static {x1,y1,x2,y2} platforms and ramps
    this.iterations = 5;
    this.onImpact = null; // (strength, x, y) => void
    this.floorY = height; // top surface of the ground
    this.pit = null; // {x, w}: a gap in the floor where parts can fall in
  }

  addParticle(p) { this.particles.push(p); return p; }
  addConstraint(c) { this.constraints.push(c); return c; }

  addSegment(x1, y1, x2, y2) {
    const s = { x1, y1, x2, y2 };
    this.segments.push(s);
    return s;
  }

  removeParticles(list) {
    const dead = new Set(list);
    this.particles = this.particles.filter((p) => !dead.has(p));
    this.constraints = this.constraints.filter(
      (c) => !dead.has(c.a) && !dead.has(c.b)
    );
  }

  step(dt) {
    const g = this.gravity;
    const sub = 2;
    const h = dt / sub;
    for (let s = 0; s < sub; s++) {
      for (const p of this.particles) {
        if (p.fixed) continue;
        const vx = (p.x - p.px) * 0.995;
        const vy = (p.y - p.py) * 0.995;
        p.px = p.x;
        p.py = p.y;
        p.x += vx;
        p.y += vy + g * h * h;
      }
      for (let i = 0; i < this.iterations; i++) {
        this.solveConstraints();
        this.collideBounds();
        this.collideSegments();
        this.collideParticles();
      }
    }
  }

  solveConstraints() {
    for (const c of this.constraints) {
      const a = c.a;
      const b = c.b;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      // Pull the pair toward its rest length, weighted by inverse mass.
      const diff = ((d - c.rest) / d) * c.stiffness;
      const wa = a.invMass;
      const wb = b.invMass;
      const sum = wa + wb;
      if (sum === 0) continue;
      a.x += dx * diff * (wa / sum);
      a.y += dy * diff * (wa / sum);
      b.x -= dx * diff * (wb / sum);
      b.y -= dy * diff * (wb / sum);
    }
  }

  collideBounds() {
    for (const p of this.particles) {
      if (p.x < p.r) { p.x = p.r; }
      if (p.x > this.width - p.r) { p.x = this.width - p.r; }
      if (p.y < p.r) { p.y = p.r; }
      if (p.y > this.floorY - p.r) {
        const inPit = this.pit && p.x > this.pit.x && p.x < this.pit.x + this.pit.w;
        if (!inPit) {
          const impact = Math.abs(p.y - p.py);
          if (impact > 6 && this.onImpact) this.onImpact(impact, p.x, this.floorY - p.r);
          p.y = this.floorY - p.r;
          // Resting friction: a particle barely moving vertically is
          // sitting on the floor, so the floor grips it horizontally.
          if (impact < 3) {
            p.px = p.x - (p.x - p.px) * 0.99;
          }
        }
      }
    }
  }

  collideSegments() {
    for (const p of this.particles) {
      for (const s of this.segments) {
        const dx = s.x2 - s.x1;
        const dy = s.y2 - s.y1;
        const len2 = dx * dx + dy * dy || 1;
        let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = s.x1 + dx * t;
        const cy = s.y1 + dy * t;
        let ox = p.x - cx;
        let oy = p.y - cy;
        const d = Math.hypot(ox, oy);
        if (d < p.r && d > 0.0001) {
          const push = (p.r - d) / d;
          p.x += ox * push;
          p.y += oy * push;
          // Segment friction: rub a quarter of the particle's speed
          // along the segment away on each contact.
          const tl = Math.hypot(dx, dy) || 1;
          const tx = dx / tl;
          const ty = dy / tl;
          const vt = (p.x - p.px) * tx + (p.y - p.py) * ty;
          p.px += tx * vt * 0.25;
          p.py += ty * vt * 0.25;
        } else if (d <= 0.0001) {
          p.y -= p.r;
        }
      }
    }
  }

  collideParticles() {
    const ps = this.particles;
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2);
        const push = (min - d) / d * 0.5;
        const wa = a.invMass;
        const wb = b.invMass;
        const sum = wa + wb;
        if (sum === 0) continue;
        a.x -= (dx * push * 2 * wa) / sum;
        a.y -= (dy * push * 2 * wa) / sum;
        b.x += (dx * push * 2 * wb) / sum;
        b.y += (dy * push * 2 * wb) / sum;
        // Contact damping: bleed a little velocity out of every touching
        // pair, so stacked boxes settle instead of jittering forever.
        for (const p of [a, b]) {
          p.px = p.x - (p.x - p.px) * 0.8;
          p.py = p.y - (p.y - p.py) * 0.8;
        }
        // Friction: shrink the pair's tangential relative velocity, so a
        // box resting on another box stays put instead of sliding off.
        // (dx, dy) still point from a to b; d is their pre-push distance.
        const nx = dx / d;
        const ny = dy / d;
        const rvx = (a.x - a.px) - (b.x - b.px);
        const rvy = (a.y - a.py) - (b.y - b.py);
        const vn = rvx * nx + rvy * ny;
        const tx = rvx - vn * nx;
        const ty = rvy - vn * ny;
        const mu = 0.35;
        a.px += tx * mu * (wa / sum);
        a.py += ty * mu * (wa / sum);
        b.px -= tx * mu * (wb / sum);
        b.py -= ty * mu * (wb / sum);
      }
    }
  }
}
