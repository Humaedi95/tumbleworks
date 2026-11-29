// Tumbleworks — input.js
// Mouse + keyboard + toolbar. Click a tool, then click the yard to spawn;
// drag a part to fling it; Delete mode removes a body; Link mode ropes two
// bodies together. Grid snap keeps placement precise.
export const GRID = 5;

export function snap(v) {
  return Math.round(v / GRID) * GRID;
}

export class Input {
  constructor(canvas, state, actions) {
    this.canvas = canvas;
    this.state = state;
    this.actions = actions;
    this.mouse = { x: 0, y: 0, down: false };
    this.grabbed = null; // {particle, dx, dy}
    this.linkFrom = null;
    this.bind();
  }

  toWorld(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * this.state.width,
      y: ((e.clientY - r.top) / r.height) * this.state.height,
    };
  }

  bind() {
    const c = this.canvas;
    c.addEventListener('mousedown', (e) => {
      const p = this.toWorld(e);
      this.mouse = { x: p.x, y: p.y, down: true };
      this.actions.onPress(p.x, p.y, e.button);
    });
    c.addEventListener('mousemove', (e) => {
      const p = this.toWorld(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.actions.onMove(p.x, p.y);
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
      this.actions.onRelease();
    });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      this.actions.onKey(e.key);
    });
  }
}

// Build the toolbar buttons from the part list plus the action tools.
// Returns the selected-tool getter/setter used by main.js.
export function buildToolbar(bar, defs, actions) {
  const tools = [];
  const mk = (label, title, onClick, key) => {
    const b = document.createElement('button');
    b.className = 'tool';
    b.textContent = label;
    b.title = title;
    b.dataset.key = key;
    b.addEventListener('click', () => onClick());
    bar.appendChild(b);
    tools.push(b);
    return b;
  };
  for (const d of defs) {
    mk(d.name, 'Spawn a ' + d.name + ' (click the yard to place it)', () => {
      actions.selectTool(d.key);
    }, d.key);
  }
  mk('Delete', 'Click a part to remove it', () => actions.selectTool('delete'), 'delete');
  mk('Link', 'Click two parts to rope them together', () => actions.selectTool('link'), 'link');
  mk('Pause', 'Freeze / resume the simulation (Space)', () => actions.togglePause(), 'pause');
  mk('Gravity', 'Cycle gravity: normal / low / moon / zero (G)', () => actions.cycleGravity(), 'gravity');
  mk('Clear', 'Remove everything you built (C)', () => actions.clearAll(), 'clear');
  mk('Sound', 'Mute / unmute synthesized sounds (M)', () => actions.toggleSound(), 'sound');
  return {
    highlight(key) {
      for (const b of tools) b.classList.toggle('active', b.dataset.key === key);
    },
  };
}
