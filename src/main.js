'use strict';
/* ============================================================================
   MAIN — stato di gioco, loop a passo fisso, camera, snapshot per i test.
   ============================================================================ */

const cam = { x: 0 };

const Game = {
  screen: 'title',
  paused: false,
  levelIndex: 0,
  lives: 3,
  score: 0,
  timeLeft: 0,
  banner: 0,
  time: 0,
  deathReason: '',
  respawnTile: [2, 12],
  levelDone: false,
  flags: { noEnemyDamage: false },

  onAction(a) {
    if (a === 'mute') { Snd.muted = !Snd.muted; return; }
    if (a === 'pause') { if (this.screen === 'play') this.paused = !this.paused; return; }
    if (a === 'enter') {
      if (this.screen !== 'play') this.startGame();
      return;
    }
    if (a === 'restart' && this.screen === 'play') { this.deathReason = 'RICOMINCIATO'; this.afterDeath(true); }
  },

  startGame() {
    Snd.unlock();
    this.levelIndex = 0; this.lives = 3; this.score = 0; this.timeLeft = 0;
    this.screen = 'play'; this.paused = false;
    seedRng(0xC0FFEE);
    this.loadLevel(0);
  },

  loadLevel(i) {
    loadLevel(i);
    world.outdoor = (i === 0);
    this.timeLeft = world.time;
    this.respawnTile = world.start.slice();
    this.banner = 1.8;
    this.levelDone = false;
    resetPlayer(world.start[0], world.start[1]);
    cam.x = 0;
  },

  setRespawn(c, r) { this.respawnTile = [c, r]; },

  respawnNow() {
    resetPlayer(this.respawnTile[0], this.respawnTile[1]);
    resetEnemies();
    resetSofts();
    resetBlocks();
    resetMechanisms();
    world.projectiles.length = 0;
    this.banner = 0.6;
  },

  afterDeath(restart) {
    if (!restart) this.lives--;
    if (this.lives <= 0 && !restart) {
      this.screen = 'gameover';
      SFX.gameover();
      return;
    }
    if (!restart) this.timeLeft = Math.max(12, this.timeLeft - 8);
    this.respawnNow();
  },

  completeLevel() {
    if (this.levelDone || this.screen !== 'play') return;
    this.levelDone = true;
    this.addScore(500 + Math.floor(Math.max(0, this.timeLeft)) * 5);
    if (this.levelIndex + 1 >= LEVELS.length) {
      this.screen = 'win';
      SFX.win();
      return;
    }
    this.levelIndex++;
    SFX.door();
    this.loadLevel(this.levelIndex);
  },

  addScore(n) { this.score += n; },
  addTime(n) { this.timeLeft = Math.min(world.time + 60, this.timeLeft + n); },
  addShake(n) { world.fx.shake = Math.max(world.fx.shake, n); },
};

function resetSofts() {
  for (const s of world.softs) {
    if (s.state !== 0) { world.grid[s.r][s.c] = 'o'; }
    s.state = 0; s.t = 0; s.shake = 0;
  }
}
function resetBlocks() {
  for (const b of world.blocks) {
    b.x = b.spawnX; b.y = b.spawnY; b.vx = 0; b.vy = 0; b.dead = false; b.grounded = false;
  }
}

/* ---------------- camera ---------------- */
function updateCamera(dt) {
  const max = Math.max(0, world.w * TILE - VW);
  const target = clamp(player.x + player.w / 2 - VW / 2, 0, max);
  cam.x += (target - cam.x) * Math.min(1, dt * 9);
  if (Math.abs(target - cam.x) < 0.4) cam.x = target;
  cam.x = clamp(cam.x, 0, max);
}

/* ---------------- step ---------------- */
function update(dt) {
  Game.time += dt;
  if (Game.banner > 0) Game.banner -= dt;
  Game.timeLeft -= dt;
  if (Game.timeLeft <= 0 && player.state !== 'dead') {
    Game.timeLeft = 25;
    killPlayer('tempo');
    Game.deathReason = 'TEMPO SCADUTO';
  }
  updatePlayer(dt);
  updateEnemies(dt);
  updateWorldObjects(dt);
  if (Game.screen !== 'play' || Game.levelDone) return;
  checkHazards();
  updateParts(dt);
  updateCamera(dt);
  musicTick(dt);
}

function stepOnce(dt) {
  if (Game.screen === 'play' && !Game.paused) update(dt);
  else { Game.time += dt; updateParts(dt); }
  Input.endFrame();
}

/* ---------------- render ---------------- */
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, VW, VH);
  if (Game.screen === 'title') { drawTitle(Game.time); return; }
  const sh = world.fx.shake;
  if (sh > 0) ctx.translate(Math.round(rr(-sh, sh) * 0.5), Math.round(rr(-sh, sh) * 0.5));
  if (world.outdoor) drawSky(Game.time); else drawInterior(Game.time);
  drawTiles(Game.time);
  drawExit(Game.time);
  drawCheckpoints(Game.time);
  drawPlates(Game.time);
  drawLevers(Game.time);
  drawPressureSpikes(Game.time);
  drawDartEmitters(Game.time);
  drawBlocks();
  drawTorches(Game.time);
  drawFires(Game.time);
  drawProjectiles();
  drawEnemies(Game.time);
  drawPrince(Game.time);
  drawParticles();
  drawTorchGlow(Game.time);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawVignette();
  drawHUD(Game.time);
  if (Game.banner > 0 && Game.screen === 'play' && !Game.paused) drawBanner();
  if (Game.paused) drawPause();
  if (Game.screen === 'gameover') drawGameOver(Game.time);
  if (Game.screen === 'win') drawWin(Game.time);
}

/* ---------------- loop ---------------- */
let _acc = 0, _last = 0;
function frame(ts) {
  if (!_last) _last = ts;
  let dt = (ts - _last) / 1000;
  _last = ts;
  if (dt > 0.25) dt = 0.25;
  _acc += dt;
  let guard = 0;
  while (_acc >= DT && guard++ < 6) { stepOnce(DT); _acc -= DT; }
  if (guard >= 6) _acc = 0;
  render();
  requestAnimationFrame(frame);
}

/* ---------------- snapshot / restore (per i test automatici) ------------- */
function snapshot() {
  const w = {};
  for (const k in world) if (k !== 'fx') w[k] = world[k];
  return JSON.stringify({
    w, p: player,
    g: {
      screen: Game.screen, levelIndex: Game.levelIndex, lives: Game.lives, score: Game.score,
      timeLeft: Game.timeLeft, respawnTile: Game.respawnTile, levelDone: Game.levelDone, banner: Game.banner,
    },
    cam: cam.x,
  });
}
function restoreState(s) {
  const o = JSON.parse(s);
  for (const k in world) if (k !== 'fx') delete world[k];
  for (const k in o.w) world[k] = o.w[k];
  if (!world.fx) world.fx = { parts: [], shake: 0, flash: 0, texts: [] };
  for (const k in o.p) player[k] = o.p[k];
  for (const k in o.g) Game[k] = o.g[k];
  cam.x = o.cam;
}

/* ---------------- bootstrap ---------------- */
function setupCanvas() {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  canvas.width = VW; canvas.height = VH;
  ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
}
function boot() {
  setupCanvas();
  ensureStars();
  const h = (typeof location !== 'undefined' && location.hash) ? location.hash : '';
  if (h.includes('autostart')) Game.startGame();
  const m = h.match(/level=(\d+)/);
  if (m) {
    Game.screen = 'play';
    Game.levelIndex = clamp(parseInt(m[1], 10) - 1, 0, LEVELS.length - 1);
    Game.lives = 3; Game.score = 0;
    Game.loadLevel(Game.levelIndex);
  }
  const pm = h.match(/pos=(\d+),(\d+)/);
  if (pm) {
    player.x = clamp(parseInt(pm[1], 10), 0, world.w * TILE - player.w);
    player.y = clamp(parseInt(pm[2], 10), 0, world.h * TILE - player.h);
    player.state = 'air';
  }
  requestAnimationFrame(frame);
}

/* API di test */
Game.snapshot = snapshot;
Game.restore = restoreState;
Game.stepOnce = stepOnce;
Game.update = update;
Game.render = render;
Game.resetPlayer = resetPlayer;
Game.loadLevelIdx = i => { Game.screen = 'play'; Game.paused = false; Game.levelIndex = i; Game.levelDone = false; Game.loadLevel(i); };

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
