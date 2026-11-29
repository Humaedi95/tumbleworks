// Tumbleworks — main.js
// Bootstrap and game loop: owns the world state, spawns parts, runs the
// engine, handles bombs/rockets/balloons, scores the challenges and keeps
// the HUD honest. "Tumbleworks" is an original name for this sandbox.
import { Engine } from './physics.js';
import { PART_DEFS, spawnPart, removeBody, linkBodies } from './parts.js';
import { drawWorld } from './render.js';
import { Input, buildToolbar, snap } from './input.js';
import { SoundBank } from './audio.js';
import { makeChallenges, updateChallenges, challengeSummary } from './challenges.js';

const WIDTH = 1280;
const HEIGHT = 640;
const GROUND_Y = HEIGHT - 24;

const GRAVITIES = [
  { name: 'Normal', value: 900 },
  { name: 'Low', value: 450 },
  { name: 'Moon', value: 160 },
  { name: 'Zero-G', value: 0 },
];

const state = {
  width: WIDTH,
  height: HEIGHT,
  engine: new Engine(WIDTH, HEIGHT),
  bodies: [],
  effects: [],
  flagY: 170,
  gap: { x: 880, y: 560, w: 150 },
  perchX: 1080,
  perchY: 430,
  paused: false,
  gravityIndex: 0,
  tool: 'crate',
  score: 0,
  announcement: '',
  announceUntil: 0,
  announce(text) {
    this.announcement = text;
    this.announceUntil = performance.now() + 3500;
  },
};

const sounds = new SoundBank();
const challenges = makeChallenges(state);

function buildYard() {
  const e = state.engine;
  e.floorY = GROUND_Y;
  e.pit = { x: state.gap.x, w: state.gap.w };
  // Pit floor, so parts that fall in the gap rest at the bottom of it.
  e.addSegment(state.gap.x, state.gap.y + 72, state.gap.x + state.gap.w, state.gap.y + 72);
  // Left launch ramp — kept short so it never reaches into the tower
  // building zone (x 200-260) and shoves stacked crates sideways.
  e.addSegment(60, 560, 200, 510);
  e.addSegment(300, 430, 520, 430);
  e.addSegment(1080, 430, 1240, 430);
  // A low wall so the tower area stays readable.
  e.addSegment(560, 560, 560, 470);
}

function resetTargets() {
  // Three target crates stacked on the right perch for Knockdown.
  // Spacing 66 = the crate height (52) + two particle radii (14), so the
  // stack starts in contact instead of interpenetrating and exploding.
  for (let i = 0; i < 3; i++) {
    const b = spawnPart(state.engine, 'crate', 1140, state.perchY + 19 - i * 66);
    b.target = true;
    b.color = '#7a4fd0';
    state.bodies.push(b);
  }
}

function spawnAt(tool, x, y) {
  const b = spawnPart(state.engine, tool, snap(x), snap(y));
  if (!b) return null;
  state.bodies.push(b);
  sounds.pop();
  burst(x, y, '#e8b23a', 8);
  return b;
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 20 + Math.random() * 60;
    state.effects.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30,
      size: 3 + Math.random() * 4, color, life: 0.5, maxLife: 0.5,
    });
  }
}

function explode(bomb) {
  const p = bomb.particles[0];
  burst(p.x, p.y, '#ff5a2e', 26);
  burst(p.x, p.y, '#ffd23e', 18);
  sounds.boom();
  // Shove everything nearby away from the blast.
  for (const other of state.bodies) {
    if (other === bomb) continue;
    for (const q of other.particles) {
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 180) {
        const push = (180 - d) * 2.2;
        q.x += (dx / d) * push;
        q.y += (dy / d) * push;
      }
    }
  }
  removeBody(state.engine, bomb);
  state.bodies = state.bodies.filter((b) => b !== bomb);
  state.score += 5;
}

function stepWorld(dt) {
  const e = state.engine;
  // Balloons float up; rockets thrust up; bombs tick down.
  for (const b of [...state.bodies]) {
    if (b.kind === 'balloon') {
      const p = b.particles[0];
      // Buoyancy: push the previous position DOWN, so the verlet
      // velocity (y - py) points up and the balloon drifts skyward.
      p.py += 0.9;
      if (p.y < 60) { p.y = 60; p.py = 60; }
    }
    if (b.kind === 'rocket') {
      const [n, l, r] = b.particles;
      const mx = (l.x + r.x) / 2;
      const my = (l.y + r.y) / 2;
      const dx = n.x - mx;
      const dy = n.y - my;
      const len = Math.hypot(dx, dy) || 1;
      const thrust = 1.6;
      for (const q of b.particles) {
        q.x += (dx / len) * thrust;
        q.y += (dy / len) * thrust;
      }
      b.thrust = 1;
      if (Math.random() < 0.3) burst(mx, my, '#ff9d2e', 2);
    } else {
      b.thrust = 0;
    }
    if (b.kind === 'bomb') {
      b.fuse -= dt;
      if (b.fuse <= 0) explode(b);
    }
  }
  e.step(dt);
  // Impact sounds + sparks from the engine's floor hits.
  e.onImpact = (strength, x, y) => {
    sounds.thud(strength);
    if (strength > 9) burst(x, y, '#c9c9c9', 4);
  };
  // Effects drift and fade.
  for (const pt of state.effects) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 120 * dt;
    pt.life -= dt;
  }
  state.effects = state.effects.filter((pt) => pt.life > 0);
  updateChallenges(state, challenges, sounds);
  if (challenges.tower.done && challenges.knockdown.done && challenges.gap.done) {
    state.score = 100;
  }
}

// ---- Input actions -------------------------------------------------------
let drag = null; // {body, particle, ox, oy}
let linkFrom = null;

const actions = {
  selectTool(key) {
    state.tool = key;
    linkFrom = null;
    toolbar.highlight(key);
    updateHud();
  },
  togglePause() {
    state.paused = !state.paused;
    updateHud();
  },
  cycleGravity() {
    state.gravityIndex = (state.gravityIndex + 1) % GRAVITIES.length;
    state.engine.gravity = GRAVITIES[state.gravityIndex].value;
    state.announce('Gravity: ' + GRAVITIES[state.gravityIndex].name);
    updateHud();
  },
  clearAll() {
    for (const b of [...state.bodies]) {
      if (!b.target) removeBody(state.engine, b);
    }
    state.bodies = state.bodies.filter((b) => b.target);
    state.score = 0;
    state.announce('Yard cleared — build something new!');
    updateHud();
  },
  toggleSound() {
    const on = sounds.toggle();
    state.announce(on ? 'Sound on' : 'Sound off');
    updateHud();
  },
  onPress(x, y) {
    sounds.ensure();
    // Record the press; a real drag starts only once the mouse moves,
    // so a plain click always spawns instead of grabbing a nearby part.
    this.press = { x, y };
    this.pressCandidate = pickBody(x, y);
  },
  onMove(x, y) {
    if (this.press && this.pressCandidate && !drag) {
      const moved = Math.hypot(x - this.press.x, y - this.press.y);
      if (moved > 8) {
        const b = this.pressCandidate;
        let best = null;
        let bestD = Infinity;
        for (const p of b.particles) {
          const d = Math.hypot(p.x - x, p.y - y);
          if (d < bestD) { bestD = d; best = p; }
        }
        if (bestD < 60) {
          drag = { body: b, particle: best, ox: best.x - x, oy: best.y - y, lx: x, ly: y };
        }
        this.press = null;
      }
    }
    if (drag) {
      const p = drag.particle;
      p.x = x + drag.ox;
      p.y = y + drag.oy;
      p.px = p.x - (x - drag.lx) * 0.6;
      p.py = p.y - (y - drag.ly) * 0.6;
      drag.lx = x;
      drag.ly = y;
    }
  },
  onRelease() {
    if (drag) { drag = null; this.press = null; return; }
    if (!this.press) return;
    const { x, y } = this.press;
    this.press = null;
    this.handleClick(x, y);
  },
  handleClick(x, y) {
    if (state.tool === 'delete') {
      const b = pickBody(x, y);
      if (b && !b.target) {
        removeBody(state.engine, b);
        state.bodies = state.bodies.filter((o) => o !== b);
        burst(x, y, '#d94f3d', 10);
      }
      return;
    }
    if (state.tool === 'link') {
      const b = pickBody(x, y);
      if (!b) return;
      if (!linkFrom) {
        linkFrom = b;
        state.announce('Link: now click a second part');
      } else if (linkFrom !== b) {
        linkBodies(state.engine, linkFrom, b);
        state.announce('Roped together!');
        sounds.pop();
        linkFrom = null;
      }
      return;
    }
    spawnAt(state.tool, x, y);
  },
  onKey(key) {
    const map = { 1: 'crate', 2: 'plank', 3: 'wheel', 4: 'ball', 5: 'balloon', 6: 'rocket', 7: 'bomb' };
    if (map[key]) { actions.selectTool(map[key]); return; }
    if (key === ' ') { actions.togglePause(); }
    if (key === 'g' || key === 'G') actions.cycleGravity();
    if (key === 'c' || key === 'C') actions.clearAll();
    if (key === 'm' || key === 'M') actions.toggleSound();
    if (key === 'Delete' || key === 'Backspace') actions.selectTool('delete');
  },
};

function pickBody(x, y) {
  let best = null;
  let bestD = Infinity;
  for (const b of state.bodies) {
    for (const p of b.particles) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = b; }
    }
  }
  return bestD < 70 ? best : null;
}

// ---- HUD -----------------------------------------------------------------
const hud = document.getElementById('hud');
const statusLine = document.getElementById('status');
const announceEl = document.getElementById('announce');

function updateHud() {
  const s = challengeSummary(challenges);
  const g = GRAVITIES[state.gravityIndex];
  statusLine.textContent =
    'Tool: ' + state.tool + '  |  Gravity: ' + g.name +
    '  |  Parts: ' + state.bodies.length +
    '  |  Score: ' + state.score +
    (state.paused ? '  |  PAUSED' : '') +
    '  |  Challenges ' + s.done + '/3 — ' + s.lines.join('  ·  ');
  if (performance.now() < state.announceUntil) {
    announceEl.textContent = state.announcement;
    announceEl.style.opacity = '1';
  } else {
    announceEl.style.opacity = '0';
  }
}

// ---- Boot ----------------------------------------------------------------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = WIDTH;
canvas.height = HEIGHT;

buildYard();
resetTargets();
const toolbar = buildToolbar(document.getElementById('toolbar'), PART_DEFS, actions);
new Input(canvas, state, actions);
toolbar.highlight('crate');
updateHud();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!state.paused) stepWorld(dt);
  drawWorld(ctx, state);
  updateHud();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Small automation hook so screenshots can drive the real game.
window.__tumble = {
  state,
  challenges,
  spawn: (tool, x, y) => spawnAt(tool, x, y),
  reset: () => {
    for (const b of [...state.bodies]) removeBody(state.engine, b);
    state.bodies = [];
    buildYardReset();
    resetTargets();
  },
  setTool: (t) => actions.selectTool(t),
  pause: (v) => { state.paused = v; updateHud(); },
};

function buildYardReset() {
  state.engine.segments.length = 0;
  buildYard();
}
