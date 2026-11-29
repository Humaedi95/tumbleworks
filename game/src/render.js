// Tumbleworks — render.js
// Canvas drawing: the yard, the static platforms, every body, ropes,
// particles, flags and the on-screen challenge readouts. All art is drawn
// with canvas paths — no images, no external assets.
export function drawWorld(ctx, state) {
  const { engine, width, height } = state;
  drawSky(ctx, width, height);
  drawYard(ctx, state);
  drawFlagLine(ctx, state);
  for (const b of state.bodies) drawBody(ctx, b);
  drawRopes(ctx, engine);
  drawParticles(ctx, state);
}

function drawSky(ctx, width, height) {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, '#1d2f45');
  g.addColorStop(0.6, '#2c4a63');
  g.addColorStop(1, '#3a5a44');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  // Distant hills, drawn as soft arcs so the scene feels built, not dumped.
  ctx.fillStyle = '#243d33';
  ctx.beginPath();
  ctx.moveTo(0, height - 150);
  ctx.quadraticCurveTo(300, height - 260, 640, height - 150);
  ctx.quadraticCurveTo(980, height - 230, width, height - 140);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
}

function drawYard(ctx, state) {
  const { engine, height } = state;
  // Ground
  ctx.fillStyle = '#5d4a33';
  ctx.fillRect(0, height - 24, state.width, 24);
  ctx.fillStyle = '#6f5b3e';
  ctx.fillRect(0, height - 24, state.width, 5);
  // Static platforms and ramps
  ctx.strokeStyle = '#7d6a4d';
  ctx.lineCap = 'round';
  for (const s of engine.segments) {
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.stroke();
    ctx.strokeStyle = '#8f7c58';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1 - 3);
    ctx.lineTo(s.x2, s.y2 - 3);
    ctx.stroke();
    ctx.strokeStyle = '#7d6a4d';
  }
  // The gap: a dark pit between the two cliffs on the right.
  ctx.fillStyle = '#10161f';
  ctx.fillRect(state.gap.x, state.gap.y, state.gap.w, height - state.gap.y);
  ctx.fillStyle = '#e8b23a';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('GAP — launch a vehicle across!', state.gap.x + 8, state.gap.y - 8);
}

function drawFlagLine(ctx, state) {
  const fy = state.flagY;
  ctx.strokeStyle = '#e8b23a';
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, fy);
  ctx.lineTo(560, fy);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#e8b23a';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('FLAG LINE — build a tower up to here', 48, fy - 8);
}

export function drawBody(ctx, b) {
  ctx.save();
  if (b.kind === 'crate') {
    const [a, c] = [b.particles[0], b.particles[2]];
    const cx = (a.x + c.x) / 2;
    const cy = (a.y + c.y) / 2;
    const ang = Math.atan2(b.particles[1].y - b.particles[0].y, b.particles[1].x - b.particles[0].x);
    // Draw the box out to the particles' rims (half + radius) so the
    // picture matches the collision surface: resting boxes visibly touch.
    const h = b.half + 7;
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = b.color;
    ctx.fillRect(-h, -h, h * 2, h * 2);
    ctx.strokeStyle = '#7a4d22';
    ctx.lineWidth = 3;
    ctx.strokeRect(-h, -h, h * 2, h * 2);
    ctx.beginPath();
    ctx.moveTo(-h, -h);
    ctx.lineTo(h, h);
    ctx.moveTo(h, -h);
    ctx.lineTo(-h, h);
    ctx.stroke();
  } else if (b.kind === 'plank') {
    const a = b.particles[0];
    const c = b.particles[2];
    ctx.strokeStyle = b.color;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
    ctx.strokeStyle = '#5d3a17';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
  } else if (b.kind === 'wheel') {
    const c0 = b.particles[0];
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(c0.x, c0.y, b.radius + 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#22384a';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#dfe9f2';
    ctx.lineWidth = 3;
    for (let i = 1; i < b.particles.length; i++) {
      const p = b.particles[i];
      ctx.beginPath();
      ctx.moveTo(c0.x, c0.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.fillStyle = '#22384a';
    ctx.beginPath();
    ctx.arc(c0.x, c0.y, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.kind === 'ball') {
    const p = b.particles[0];
    radialBall(ctx, p.x, p.y, b.radius, b.color, '#8f2418');
  } else if (b.kind === 'balloon') {
    const p = b.particles[0];
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a87c14';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + b.radius);
    ctx.lineTo(p.x + 6, p.y + b.radius + 18);
    ctx.stroke();
    ctx.fillStyle = '#f4d06f';
    ctx.beginPath();
    ctx.arc(p.x - 6, p.y - 7, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.kind === 'rocket') {
    const [n, l, r] = b.particles;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(n.x, n.y);
    ctx.lineTo(l.x, l.y);
    ctx.lineTo(r.x, r.y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c0392b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(n.x, n.y, 4, 0, Math.PI * 2);
    ctx.fill();
    if (b.thrust > 0) {
      const mx = (l.x + r.x) / 2;
      const my = (l.y + r.y) / 2;
      const fx = mx - n.x;
      const fy = my - n.y;
      const len = Math.hypot(fx, fy) || 1;
      ctx.fillStyle = '#ff9d2e';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(mx + (fx / len) * 34 + 8, my + (fy / len) * 34);
      ctx.lineTo(mx + (fx / len) * 34 - 8, my + (fy / len) * 34);
      ctx.closePath();
      ctx.fill();
    }
  } else if (b.kind === 'bomb') {
    const p = b.particles[0];
    radialBall(ctx, p.x, p.y, b.radius, b.color, '#000000');
    ctx.strokeStyle = '#c9c9c9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + 8, p.y - 12);
    ctx.quadraticCurveTo(p.x + 16, p.y - 22, p.x + 22, p.y - 18);
    ctx.stroke();
    ctx.fillStyle = b.fuse < 0.7 ? '#ff5a2e' : '#ffd23e';
    ctx.beginPath();
    ctx.arc(p.x + 22, p.y - 18, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function radialBall(ctx, x, y, r, color, edge) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, color);
  g.addColorStop(1, edge);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawRopes(ctx, engine) {
  ctx.strokeStyle = '#d8c9a3';
  ctx.lineWidth = 2;
  for (const c of engine.constraints) {
    if (!c.rope) continue;
    ctx.beginPath();
    ctx.moveTo(c.a.x, c.a.y);
    ctx.lineTo(c.b.x, c.b.y);
    ctx.stroke();
  }
}

function drawParticles(ctx, state) {
  // Impact sparks and smoke puffs.
  for (const pt of state.effects) {
    const life = pt.life / pt.maxLife;
    ctx.globalAlpha = Math.max(0, life);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * life + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
