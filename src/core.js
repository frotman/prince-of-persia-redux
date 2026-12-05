'use strict';
/* ============================================================================
   CORE — costanti, RNG deterministico, input, audio, mondo, collisioni.
   Fisica a passo fisso, collisioni "swept" con sotto-passi: nessun tunneling,
   nessun teletrasporto.
   ============================================================================ */

const TILE = 16;
const VW = 448, VH = 256;
const DT = 1 / 60;

/* --- fisica (unita': pixel, secondi) --- */
const GRAV = 1250;
const MAX_FALL = 560;
const WALK_SPEED = 52;
const RUN_SPEED = 110;
const CRAWL_SPEED = 24;
const PUSH_SPEED = 18;
const JUMP_V = 350;          // arco di salto FISSO (alla Prince of Persia)
const AIR_STEER = 45;        // controllo in aria: quasi nullo, come l'originale
const SUBSTEP = 3;           // px per sotto-passo di collisione

/* --- dimensioni del principe --- */
const P_W = 12, P_H = 26, P_CROUCH_H = 14;

/* --- canvas (assegnato nel bootstrap) --- */
let ctx = null;

/* --- mondo --- */
const world = {
  name: '',
  outdoor: false,
  time: 0,
  w: 0, h: 0,
  grid: [],          // caratteri solido/ vuoto
  gateId: [],        // id del cancello per le celle 'G','H','J'
  blocks: [],        // blocchi spingibili
  plates: [],        // piastre a pressione
  levers: [],        // leve
  gates: {},         // id -> {open, t}
  spikes: [],        // trappole a pressione
  softs: [],         // pavimenti che cedono
  darts: [],         // lanciatori di dardi
  fires: [],         // getti di fiamma
  torches: [],
  projectiles: [],
  pickups: [],
  checkpoints: [],
  enemies: [],
  exit: null,
  start: [2, 12],
  fx: { parts: [], shake: 0, flash: 0, texts: [] },
};

/* ---- RNG deterministico (serve per test riproducibili) ---- */
let _rng = 1;
function seedRng(s) { _rng = (s >>> 0) || 1; }
function rnd() { _rng = (_rng * 1664525 + 1013904223) >>> 0; return _rng / 4294967296; }
function rr(a, b) { return a + rnd() * (b - a); }
function pick(arr) { return arr[Math.floor(rnd() * arr.length) % arr.length]; }

/* ---- util ---- */
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function sign(v) { return v < 0 ? -1 : v > 0 ? 1 : 0; }
function aabb(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}
function lerp(a, b, t) { return a + (b - a) * t; }

/* ============================ TILE / SOLIDI ============================ */
const SOLID_CHARS = new Set(['#', '%', '=', 'B', 'o']);
const GATE_CHARS = new Set(['G', 'H', 'J']);
const GATE_GROUP = { G: 1, H: 2, J: 3 };
const LEVER_GROUP = { L: 1, K: 2, I: 3 };
const PLATE_GROUP = { P: 1, Q: 2, U: 3 };
const SPIKE_CHARS = new Set(['^', 'v']);

function tileAt(c, r) {
  if (c < 0 || c >= world.w || r < 0 || r >= world.h) return '.';
  return world.grid[r][c];
}
function gateOpen(id) {
  const g = world.gates[id];
  return !!g && g.open;
}
function solidAt(c, r) {
  if (c < 0 || c >= world.w) return true;      // muri laterali
  if (r < 0) return false;                     // sopra il cielo aperto
  if (r >= world.h) return false;              // sotto: si cade nel vuoto
  const ch = world.grid[r][c];
  if (SOLID_CHARS.has(ch)) return true;
  if (GATE_CHARS.has(ch)) return !gateOpen(GATE_GROUP[ch]);
  return false;
}
function deadlyTileAt(c, r) {
  const ch = tileAt(c, r);
  return SPIKE_CHARS.has(ch);
}

/** Il blocco (entita') che occupa il punto, escluso se stesso. */
function blockAtPx(x, y, exclude) {
  for (const b of world.blocks) {
    if (b === exclude || b.dead) continue;
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return b;
  }
  return null;
}
function rectHitsTiles(x, y, w, h) {
  const c0 = Math.floor(x / TILE), c1 = Math.floor((x + w - 0.001) / TILE);
  const r0 = Math.floor(y / TILE), r1 = Math.floor((y + h - 0.001) / TILE);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (solidAt(c, r)) return true;
  return false;
}
function rectHitsBlocks(x, y, w, h, exclude) {
  for (const b of world.blocks) {
    if (b === exclude || b.dead) continue;
    if (aabb(x, y, w, h, b.x, b.y, b.w, b.h)) return true;
  }
  return false;
}
function rectBlocked(x, y, w, h, exclude) {
  return rectHitsTiles(x, y, w, h) || rectHitsBlocks(x, y, w, h, exclude);
}
/** True se la base dell'entita' ha appoggio. */
function groundUnder(x, y, w, h) {
  return rectBlocked(x + 1, y + h, w - 2, 2, null);
}

/* ============================ MOVIMENTO ============================ */
/** Muove sull'asse X con sotto-passi: non attraversa mai i solidi. */
function moveX(e, dx, exclude) {
  const dir = sign(dx);
  if (!dir) return false;
  let rem = Math.abs(dx);
  e.hitWall = 0;
  while (rem > 1e-4) {
    const s = Math.min(rem, SUBSTEP);
    rem -= s;
    const nx = e.x + dir * s;
    if (!rectBlocked(nx, e.y, e.w, e.h, exclude)) { e.x = nx; continue; }
    // siamo vicini al muro: avvicina di 0.25px alla volta
    for (let k = s - 0.25; k > 0; k -= 0.25) {
      if (!rectBlocked(e.x + dir * k, e.y, e.w, e.h, exclude)) { e.x += dir * k; break; }
    }
    e.hitWall = dir;
    e.vx = 0;
    return true;
  }
  return false;
}
/** Muove sull'asse Y con sotto-passi. Imposta grounded / ceiling. */
function moveY(e, dy, exclude) {
  const dir = sign(dy);
  e.grounded = false;
  e.ceiling = false;
  if (!dir) { e.grounded = rectBlocked(e.x + 1, e.y + e.h, e.w - 2, 1, exclude); return false; }
  let rem = Math.abs(dy);
  while (rem > 1e-4) {
    const s = Math.min(rem, SUBSTEP);
    rem -= s;
    const ny = e.y + dir * s;
    if (!rectBlocked(e.x, ny, e.w, e.h, exclude)) { e.y = ny; continue; }
    for (let k = s - 0.25; k > 0; k -= 0.25) {
      if (!rectBlocked(e.x, e.y + dir * k, e.w, e.h, exclude)) { e.y += dir * k; break; }
    }
    if (dir > 0) e.grounded = true; else e.ceiling = true;
    e.vy = 0;
    return true;
  }
  return false;
}

/* ============================ FX ============================ */
function spawnParts(x, y, n, opts) {
  const o = opts || {};
  for (let i = 0; i < n; i++) {
    world.fx.parts.push({
      x, y,
      vx: rr(-(o.spread || 40), o.spread || 40) + (o.vx || 0),
      vy: rr(-(o.up || 60), 10) + (o.vy || 0),
      g: o.g === undefined ? 380 : o.g,
      life: rr(0.25, o.life || 0.7),
      t: 0,
      size: o.size || 2,
      color: o.colors ? pick(o.colors) : (o.color || '#c9a06a'),
    });
  }
}
function updateParts(dt) {
  const ps = world.fx.parts;
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i];
    p.t += dt;
    if (p.t >= p.life) { ps.splice(i, 1); continue; }
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  if (world.fx.shake > 0) world.fx.shake = Math.max(0, world.fx.shake - dt * 24);
  if (world.fx.flash > 0) world.fx.flash = Math.max(0, world.fx.flash - dt * 2);
}
function shake(n) { world.fx.shake = Math.max(world.fx.shake, n); }

/* ============================ INPUT ============================ */
const Input = {
  held: {}, prev: {}, latch: {},
  down(a) { return !!this.held[a]; },
  pressed(a) { return !!this.latch[a] || (!!this.held[a] && !this.prev[a]); },
  released(a) { return !this.held[a] && !!this.prev[a]; },
  endFrame() { for (const k in this.held) { this.prev[k] = this.held[k]; this.latch[k] = false; } },
  set(a, v) { v = !!v; if (v && !this.held[a]) this.latch[a] = true; this.held[a] = v; },
  clear() { for (const k in this.held) { this.held[k] = false; this.latch[k] = false; } },
};
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  Space: 'jump', KeyZ: 'jump',
  ShiftLeft: 'run', ShiftRight: 'run',
  KeyX: 'attack', KeyJ: 'attack',
  KeyP: 'pause', Enter: 'enter', KeyR: 'restart', KeyM: 'mute',
};
const PREVENT = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter']);
if (typeof addEventListener === 'function') {
  addEventListener('keydown', e => {
    if (PREVENT.has(e.code)) e.preventDefault();
    const a = KEYMAP[e.code];
    if (a) { if (!Input.held[a]) Input.latch[a] = true; Input.held[a] = true; Snd.unlock(); }
    if (a === 'enter' || a === 'pause' || a === 'restart' || a === 'mute') Game && Game.onAction(a);
  });
  addEventListener('keyup', e => { const a = KEYMAP[e.code]; if (a) Input.held[a] = false; });
  addEventListener('blur', () => Input.clear());
}

/* ============================ AUDIO ============================ */
const Snd = {
  ctx: null, master: null, muted: false, musicT: 0, musicIdx: 0, musicOn: true,
  unlock() {
    if (typeof AudioContext === 'undefined' && typeof webkitAudioContext === 'undefined') return;
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.9;
        this.master.connect(this.ctx.destination);
      } catch (e) { this.ctx = null; return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, dur, type, vol, slideTo, delay) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, freq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq || 900;
    const g = this.ctx.createGain();
    g.gain.value = vol || 0.12;
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t);
  },
};
const SFX = {
  step() { Snd.noise(0.05, 0.05, 320); },
  jump() { Snd.tone(240, 0.12, 'triangle', 0.09, 420); },
  land() { Snd.noise(0.09, 0.09, 260); },
  climb() { Snd.tone(180, 0.1, 'triangle', 0.09, 260); },
  hang() { Snd.tone(150, 0.12, 'triangle', 0.08, 110); },
  swing() { Snd.noise(0.12, 0.07, 1600); },
    clang() { Snd.tone(1400, 0.16, 'square', 0.07, 700); Snd.noise(0.1, 0.09, 2600); },
  hitEnemy() { Snd.tone(180, 0.14, 'sawtooth', 0.12, 90); Snd.noise(0.1, 0.08, 700); },
  hurt() { Snd.tone(300, 0.22, 'sawtooth', 0.14, 70); },
  die() { [420, 320, 240, 160, 110].forEach((f, i) => Snd.tone(f, 0.26, 'sawtooth', 0.13, f * 0.6, i * 0.11)); },
  spike() { Snd.tone(900, 0.2, 'square', 0.1, 120); Snd.noise(0.2, 0.1, 1200); },
  dart() { Snd.tone(1100, 0.07, 'square', 0.05, 700); },
  fire() { Snd.noise(0.5, 0.09, 480); },
  crumble() { Snd.noise(0.4, 0.14, 200); },
  lever() { Snd.tone(300, 0.09, 'square', 0.1, 180); Snd.noise(0.12, 0.07, 500); },
  gate() { Snd.tone(120, 0.6, 'sawtooth', 0.1, 70); Snd.noise(0.5, 0.08, 240); },
  chalice() { [523, 659, 784, 1046].forEach((f, i) => Snd.tone(f, 0.2, 'triangle', 0.11, 0, i * 0.08)); },
  checkpoint() { [392, 523, 659].forEach((f, i) => Snd.tone(f, 0.22, 'triangle', 0.1, 0, i * 0.09)); },
  door() { [330, 440, 550, 660].forEach((f, i) => Snd.tone(f, 0.24, 'square', 0.1, 0, i * 0.1)); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => Snd.tone(f, 0.3, 'triangle', 0.12, 0, i * 0.14)); },
  gameover() { [300, 240, 190, 140, 90].forEach((f, i) => Snd.tone(f, 0.4, 'sawtooth', 0.12, f * 0.7, i * 0.2)); },
  timeup() { [200, 200, 150].forEach((f, i) => Snd.tone(f, 0.4, 'square', 0.12, 60, i * 0.25)); },
};
/* musica: arpeggio modale, sobrio */
const MAQAM = [293.66, 311.13, 349.23, 369.99, 392.00, 466.16, 493.88, 587.33];
function musicTick(dt) {
  if (!Snd.ctx || Snd.muted || !Snd.musicOn) return;
  Snd.musicT -= dt;
  if (Snd.musicT > 0) return;
  Snd.musicT = 0.30 + rnd() * 0.16;
  const step = pick([-2, -1, -1, 1, 1, 2, 3]);
  Snd.musicIdx = clamp(Snd.musicIdx + step, 0, MAQAM.length - 1);
  if (rnd() < 0.1) Snd.musicIdx = Math.floor(rnd() * MAQAM.length);
  const f = MAQAM[Snd.musicIdx] * (rnd() < 0.18 ? 2 : 1);
  Snd.tone(f, 0.34, 'triangle', 0.045, f * 0.99);
  if (rnd() < 0.22) Snd.tone(f / 2, 0.5, 'sine', 0.03);
}
