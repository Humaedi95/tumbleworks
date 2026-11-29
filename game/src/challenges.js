// Tumbleworks — challenges.js
// Three small goals beyond free play. Each one reads the live simulation
// and reports a visible score/result the player can improve by rebuilding.
//   1. Tower — stack parts so the highest piece reaches the flag line.
//   2. Knockdown — shove every target crate off its perch.
//   3. Gap Jump — get a wheel (or any part) across the pit to the far side.
export function makeChallenges(state) {
  return {
    tower: { best: 0, done: false, label: 'Tower' },
    knockdown: { remaining: 0, done: false, label: 'Knockdown' },
    gap: { done: false, label: 'Gap Jump' },
  };
}

export function updateChallenges(state, challenges, sounds) {
  const { bodies, flagY, gap, height } = state;

  // --- Tower: the highest particle of a real stack — crates and planks
  // only (a balloon or rocket flying up is not a tower), counted only
  // when the part is supported: resting on the ground, or resting on
  // another supported part. A crate blasted into a high corner is not
  // a tower, however still it sits. ---
  const top = towerTop(state);
  const towerHeight = Math.max(0, Math.round((height - 24 - top) / 10) * 10);
  if (towerHeight > challenges.tower.best) {
    challenges.tower.best = towerHeight;
  }
  if (!challenges.tower.done && top <= flagY) {
    challenges.tower.done = true;
    sounds.chime();
    state.announce('TOWER COMPLETE! You reached the flag line!');
  }

  // --- Knockdown: target crates still resting on their perch ---
  const targets = bodies.filter((b) => b.target);
  let standing = 0;
  for (const t of targets) {
    const p = t.particles[0];
    if (p.y < state.perchY + 40 && p.x > state.perchX - 10 && p.x < state.perchX + 220) {
      standing++;
    }
  }
  challenges.knockdown.remaining = standing;
  if (!challenges.knockdown.done && targets.length > 0 && standing === 0) {
    challenges.knockdown.done = true;
    sounds.chime();
    state.announce('KNOCKDOWN! Every target crate is off the perch!');
  }

  // --- Gap Jump: any body part past the far edge of the pit, above the pit
  // floor (a part sitting in the pit does not count) ---
  if (!challenges.gap.done) {
    for (const b of bodies) {
      for (const p of b.particles) {
        if (p.x > gap.x + gap.w + 6 && p.y < 600) {
          challenges.gap.done = true;
          sounds.chime();
          state.announce('GAP JUMP! Your vehicle made it across!');
          break;
        }
      }
      if (challenges.gap.done) break;
    }
  }
}

// Highest particle of a supported stack of crates/planks: a part counts
// when it rests on the ground or on another counted part (near contact,
// with horizontal overlap). Unsupported parts — mid-air, on a shelf, or
// wedged in a corner by a blast — never count.
function towerTop(state) {
  const floorY = state.height - 24;
  const parts = state.bodies
    .filter((b) => !b.target && (b.kind === 'crate' || b.kind === 'plank'))
    .map((b) => {
      let top = Infinity, bottom = -Infinity, left = Infinity, right = -Infinity;
      for (const p of b.particles) {
        top = Math.min(top, p.y);
        bottom = Math.max(bottom, p.y);
        left = Math.min(left, p.x);
        right = Math.max(right, p.x);
      }
      return { top, bottom, left, right, supported: bottom >= floorY - 30 };
    });
  let changed = true;
  while (changed) {
    changed = false;
    for (const it of parts) {
      if (it.supported) continue;
      for (const s of parts) {
        if (!s.supported) continue;
        // In contact, the upper part's lowest particle sits one diameter
        // (two radii, 14) above the lower part's highest particle.
        const gap = it.bottom - s.top;
        if (gap >= -20 && gap <= 5 && it.right > s.left && it.left < s.right) {
          it.supported = true;
          changed = true;
          break;
        }
      }
    }
  }
  let top = state.height;
  for (const it of parts) {
    if (it.supported) top = Math.min(top, it.top);
  }
  return Math.max(0, top);
}

export function challengeSummary(challenges) {
  const done = Object.values(challenges).filter((c) => c.done).length;
  return {
    done,
    total: 3,
    lines: [
      'Tower: best ' + challenges.tower.best + 'cm' + (challenges.tower.done ? ' — DONE' : ''),
      'Knockdown: ' + challenges.knockdown.remaining + ' targets left' + (challenges.knockdown.done ? ' — DONE' : ''),
      'Gap Jump: ' + (challenges.gap.done ? 'DONE' : 'not yet'),
    ],
  };
}
