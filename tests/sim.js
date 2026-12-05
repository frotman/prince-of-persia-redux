'use strict';
/* ============================================================================
   TEST HEADLESS — esegue il motore in Node (senza canvas) e verifica:
     1. parsing livelli
     2. nessuna collisione "in walls" / tunneling
     3. arco di salto e distanza
     4. ledge grab + arrampicata
     5. bot che completa ogni livello
     6. combattimento
   Uso: node tests/sim.js
   ============================================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = ['core.js', 'levels.js', 'traps.js', 'enemies.js', 'player.js', 'render.js', 'main.js'];
const bundle = SRC.map(f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8')).join('\n;\n');

const sandbox = {
  console, Math, JSON, Date, isNaN, isFinite, parseInt, parseFloat, String, Number, Array, Object, Set, Map,
  performance: { now: () => Date.now() },
  requestAnimationFrame: () => { },
  location: { hash: '' },
  window: { addEventListener() { }, AudioContext: undefined },
  document: undefined,
};
const ctx = vm.createContext(sandbox);
vm.runInContext(bundle, ctx, { filename: 'bundle.js' });

const ev = code => vm.runInContext(code, ctx);
const TILE = ev('TILE'), P_H = ev('P_H'), P_W = ev('P_W');
const step = n => ev(`step(${n})`);
const setIn = m => ev(`setIn(${JSON.stringify(m || {})})`);

vm.runInContext(`
var HELD = {};
function setIn(m) {
  for (const k of ['left','right','up','down','jump','attack','run']) Input.set(k, !!(m && m[k]));
}
function step(n) { for (let i=0;i<n;i++) Game.stepOnce(1/60); }
function reset() { Input.clear(); for (let i=0;i<2;i++) Game.stepOnce(1/60); }
function inWall() { return rectBlocked(player.x, player.y, player.w, player.h); }
function pstate() {
  return { x:+player.x.toFixed(2), y:+player.y.toFixed(2), vx:+player.vx.toFixed(1), vy:+player.vy.toFixed(1),
           st: player.state, hp: player.hp, h: player.h, g: player.grounded, f: player.facing };
}
`, ctx);

let pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('  \x1b[32mPASS\x1b[0m ' + name); }
  else { fail++; console.log('  \x1b[31mFAIL\x1b[0m ' + name + (extra !== undefined ? '  -> ' + JSON.stringify(extra) : '')); }
}
function section(t) { console.log('\n\x1b[1m' + t + '\x1b[0m'); }

/* ---------------------------------------------------------------- 1. livelli */
section('1. parsing livelli');
for (let i = 0; i < 3; i++) {
  let info = null, err = null;
  try {
    ev(`Game.loadLevelIdx(${i}); reset();`);
    info = ev(`({name:world.name,w:world.w,h:world.h,start:world.start.slice(),exit:!!world.exit,
      enemies:world.enemies.length, blocks:world.blocks.length, gates:Object.keys(world.gates).length,
      plates:world.plates.length, levers:world.levers.length, softs:world.softs.length,
      spikes:world.spikes.length, darts:world.darts.length, fires:world.fires.length,
      checkpoints:world.checkpoints.length, pickups:world.pickups.length})`);
  } catch (e) { err = e.message; }
  ok(!err, `livello ${i + 1} parseggia`, err);
  if (info) {
    ok(info.exit, `livello ${i + 1} ha un'uscita`);
    const inWall = ev(`rectBlocked(world.start[0]*TILE+2, (world.start[1]+1)*TILE-P_H, P_W, P_H)`);
    ok(!inWall, `livello ${i + 1}: la partenza non e' dentro un muro`);
    console.log('       ', JSON.stringify(info));
  }
}

/* ------------------------------------------------- 2. invarianti di collisione */
section('2. nessuna collisione dentro i muri / tunneling');
{
  // cade da ogni colonna di ogni livello, anche con velocita' enormi
  let bad = [], tunnel = 0;
  for (let i = 0; i < 3; i++) {
    ev(`Game.loadLevelIdx(${i})`);
    const w = ev('world.w'), h = ev('world.h');
    for (let c = 0; c < w; c++) {
      if (ev(`rectBlocked(${c} * TILE + 2, 1, P_W, P_H)`)) continue;   // colonna murata: niente test
      ev(`Game.resetPlayer(${c},0); player.vy = 900; player.state='air';`);
      for (let f = 0; f < 90; f++) {
        ev('Game.stepOnce(1/60)');
        const st = ev(`({wall:rectBlocked(player.x,player.y,player.w,player.h), y:player.y, vy:player.vy})`);
        if (st.wall) { bad.push({ lvl: i + 1, c, y: st.y }); break; }
        if (st.y > h * TILE + 60) { tunnel++; break; }
      }
    }
  }
  ok(bad.length === 0, 'nessun incastro nel terreno cadendo da ogni colonna', bad.slice(0, 5));
}

/* ------------------------------------------------------------- 3. arco di salto */
section('3. arco di salto (fisso, alla Prince of Persia)');
{
  ev('Game.loadLevelIdx(0)');
  ev('Game.resetPlayer(4,11)');
  step(5);
  const before = ev('player.y + player.h');
  ev('Input.set("jump",true)'); step(1); ev('Input.set("jump",false)');
  let apex = 0, frames = 0;
  for (let i = 0; i < 80; i++) { ev('Game.stepOnce(1/60)'); apex = Math.max(apex, before - (ev('player.y + player.h'))); if (ev('player.grounded')) { frames = i; break; } }
  const apexTiles = apex / 16;
  ok(apexTiles > 2.6 && apexTiles < 3.4, 'altezza del salto ~3 tile', apexTiles.toFixed(2));
  ok(frames > 24 && frames < 48, 'durata del salto ~0.5s', (frames / 60).toFixed(2) + 's');

  // distanza di corsa
  ev('Game.resetPlayer(4,11)'); step(5);
  ev('Input.set("right",true); Input.set("run",true)'); step(20);
  const x0 = ev('player.x');
  ev('Input.set("jump",true)'); step(1); ev('Input.set("jump",false)');
  for (let i = 0; i < 80 && !ev('player.grounded'); i++) ev('Game.stepOnce(1/60)');
  const dist = (ev('player.x') - x0) / 16;
  ok(dist > 3.2 && dist < 4.6, 'salto di corsa ~4 tile', dist.toFixed(2));
  ev('Input.set("right",false); Input.set("run",false)');

  // NO wall-jump: saltando contro un muro non risale
  ev('Game.loadLevelIdx(0); reset();');
  ev('Game.resetPlayer(28,11)'); step(5);
  ev('Input.set("right",true)'); step(6);
  const yWall = ev('player.y'), xWall = ev('player.x');
  for (let i = 0; i < 90; i++) { ev(`Input.set("jump", ${i % 8 < 2})`); ev('Game.stepOnce(1/60)'); }
  ev('Input.set("right",false)'); step(60);
  ok(ev('player.y') >= yWall - 1,
     'nessun wall-jump: saltando contro un muro non si risale', { y: ev('player.y'), yWall });
  ev('Input.set("right",false)');
}

/* --------------------------------------------------- 4. ledge grab / arrampicata */
section('4. bordo appeso + arrampicata');
{
  ev('Game.loadLevelIdx(0); reset();')
  // ripiano A a fila 10, cols 14-17: il principe corre da sinistra e salta contro il bordo
  ev('Game.resetPlayer(10,11)'); step(4);
  ev('Input.set("right",true); Input.set("run",true)'); step(26);
  ev('Input.set("jump",true)'); step(1); ev('Input.set("jump",false)');
  let grabbed = false;
  for (let i = 0; i < 40; i++) { ev('Game.stepOnce(1/60)'); if (ev('player.state') === 'hang') { grabbed = true; break; } }
  ok(grabbed, 'afferra il bordo saltandoci contro', ev('pstate()'));
  if (grabbed) {
    ev('Input.set("up",true)'); step(1); ev('Input.set("up",false)');
    for (let i = 0; i < 40 && ev('player.state') !== 'idle'; i++) ev('Game.stepOnce(1/60)');
    ok(ev('player.state') === 'idle' && ev('player.grounded'), 'risale dal bordo', ev('pstate()'));
    ok(Math.abs((ev('player.y') + ev('player.h')) - 10 * 16) < 1, 'si ritrova sopra il ripiano', ev('player.y'));
  }
  ev('Input.set("right",false)');

  // cadendo nel vuoto NON deve appendersi al nulla
  ev('Game.loadLevelIdx(1); reset();');
  ev('Game.resetPlayer(20,10)');           // sopra il fossato
  let hung = false;
  for (let i = 0; i < 40; i++) { ev('Game.stepOnce(1/60)'); if (ev('player.state') === 'hang') hung = true; }
  ok(!hung, 'nessun appendimento sul nulla', ev('pstate()'));
}

/* ------------------------------------------------------------------ 5. bot */
section('5. il bot completa i livelli');

const BOT = `
var BOT = { jumpHeld:false, atkHeld:false, upHeld:false };
function botNear(d) {
  var best=null, bd=d;
  for (const e of world.enemies) {
    if (e.dead) continue;
    const dx = (e.x + e.w/2) - (player.x + player.w/2);
    if (Math.abs((e.y + e.h) - (player.y + player.h)) > 24) continue;
    if (Math.abs(dx) < bd) { bd = Math.abs(dx); best = e; }
  }
  return best;
}
/* 'jump' = si salta sopra, 'stop' = ci si ferma davanti, null = niente */
function botHazardAhead(px) {
  for (const f of world.fires) {
    const d = f.x - px, cyc = f.t % 2.6;
    if ((cyc < 0.9 || cyc > 2.0) && d > -26 && d < 46) return 'stop';
  }
  for (const sp of world.spikes) { const d = sp.x + sp.w / 2 - px; if (d > 16 && d < 34) return 'jump'; }
  return null;
}
function botDartClose(px) {
  for (const pr of world.projectiles) if (Math.abs(pr.x - px) < 44) return true;
  return false;
}
function botStep(i) {
  const p = player;
  const inp = {};
  let wantJump = false, wantUp = false, wantAtk = false;
  const en = botNear(52);
  if (p.state === 'hang') { wantUp = true; }
  else if (p.state === 'climb' || p.state === 'attack' || p.state === 'hurt' || p.state === 'dead') { }
  else {
    const dir = 1;
    const front = p.x + p.w + 3;
    const blk = blockAtPx(front, p.y + p.h - 8, null);
    var gateShut = false;
    for (const gid in world.gates) if (!world.gates[gid].open) gateShut = true;
    const pushing = gateShut && blk && blockPushable(blk, dir);
    const wallAhead = rectBlocked(front, p.y + p.h - 20, 1, 20);
    const hz = botHazardAhead(front);
    if (en) {
      if (Math.abs((en.x + en.w/2) - (p.x + p.w/2)) < 30) wantAtk = true;
      else { inp.right = true; inp.run = true; }
    } else if (hz === 'stop') { /* fermo in attesa della fiamma */ }
    else {
      inp.right = true; inp.run = true;
      if (hz === 'jump') wantJump = p.grounded;
      else if (wallAhead && !pushing) wantJump = true;
      else if (p.grounded && !rectBlocked(front + 1, p.y + p.h + 2, 1, 4)) wantJump = true;
      for (const lv of world.levers) if (!lv.on && Math.abs(lv.x - (p.x + p.w/2)) < 16) wantUp = true;
      if (botDartClose(front)) { inp.down = true; wantJump = false; }
    }
  }
  if (wantJump && !BOT.jumpHeld) { inp.jump = true; BOT.jumpHeld = true; } else BOT.jumpHeld = inp.jump || false;
  if (wantUp && !BOT.upHeld) { inp.up = true; BOT.upHeld = true; } else BOT.upHeld = inp.up || false;
  if (wantAtk && !BOT.atkHeld) { inp.attack = true; BOT.atkHeld = true; } else BOT.atkHeld = inp.attack || false;
  setIn(inp);
  Game.stepOnce(1/60);
}
function botRun(maxFrames) {
  Game.flags.noEnemyDamage = true;
  BOT.jumpHeld = BOT.atkHeld = BOT.upHeld = false;
  var log = [];
  for (var i = 0; i < maxFrames; i++) {
    botStep(i);
    if (Game.screen === 'win' || Game.levelDone) return { ok: true, frames: i, x: player.x };
    if (player.state === 'dead') return { ok: false, why: 'morto: ' + player.deathKind, frames: i, x: player.x, y: player.y };
    if (rectBlocked(player.x, player.y, player.w, player.h)) return { ok: false, why: 'incastrato nel muro', frames: i, x: player.x, y: player.y };
    if (i % 600 === 599) log.push({ i: i, x: +player.x.toFixed(0), y: +player.y.toFixed(0), st: player.state });
  }
  return { ok: false, why: 'timeout', frames: maxFrames, x: player.x, y: player.y, log: log };
}
`;
vm.runInContext(BOT, ctx);

for (let i = 0; i < 3; i++) {
  ev(`Game.startGame(); Game.loadLevelIdx(${i}); Game.flags.noEnemyDamage = true; reset();`);
  const r = ev('botRun(9000)');
  ok(r.ok, `livello ${i + 1} completato dal bot` + (r.ok ? ` in ${(r.frames / 60).toFixed(1)}s` : ''),
    r.ok ? undefined : { why: r.why, x: Math.round(r.x), y: Math.round(r.y), log: r.log });
}
ev('Game.flags.noEnemyDamage = false');

/* ---------------------------------------------------------------- 6. combattimento */
section('6. combattimento');
{
  ev('Game.loadLevelIdx(0); Game.flags.noEnemyDamage = true; player.hp = player.maxHp; reset();');
  const gx = ev('world.enemies[0].x');
  ev(`Game.resetPlayer(Math.floor(${gx}/TILE)-5, 11)`);
  step(4);
  let guardHit = false, killed = false;
  for (let i = 0; i < 1500; i++) {
    const d = ev('Math.abs((world.enemies[0].x + world.enemies[0].w/2) - (player.x + player.w/2))');
    setIn({ right: d > 22, attack: i % 30 < 2 });
    ev('Game.stepOnce(1/60)');
    if (ev('world.enemies[0].hp') < ev('world.enemies[0].maxHp')) guardHit = true;
    if (ev('world.enemies[0].dead')) { killed = true; break; }
  }
  setIn({});
  ok(guardHit, 'il principe può colpire la guardia');
  ok(killed, 'la guardia può essere uccisa', { hp: ev('world.enemies[0].hp'), st: ev('world.enemies[0].state') });

  ev('Game.flags.noEnemyDamage = false');
  ev('Game.loadLevelIdx(0); player.hp = player.maxHp; reset();');
  ev(`Game.resetPlayer(Math.floor(${gx}/TILE)-4, 11)`);
  let hurt = false;
  for (let i = 0; i < 900; i++) {
    const d = ev('Math.abs((world.enemies[0].x + world.enemies[0].w/2) - (player.x + player.w/2))');
    setIn({ right: true });
    ev('Game.stepOnce(1/60)');
    if (ev('player.hp') < ev('player.maxHp')) { hurt = true; break; }
  }
  setIn({});
  ok(hurt, 'la guardia riesce a ferire il principe', ev('player.hp'));
}

/* ------------------------------------------------------- 7. morte / respawn */
section('7. morte e respawn');
{
  ev('Game.startGame()');
  ev('Game.loadLevelIdx(0); reset();');
  const cp = ev('world.checkpoints[0]');
  ev(`Game.resetPlayer(${cp.c}, ${cp.r}); Game.setRespawn(${cp.c}, ${cp.r});`);
  step(4);
  ev('killPlayer("test")');
  for (let i = 0; i < 140 && ev('player.state') === 'dead'; i++) ev('Game.stepOnce(1/60)');
  ok(ev('player.state') !== 'dead', 'respawn dopo la morte', ev('pstate()'));
  ok(Math.abs(ev('player.x') - (cp.c * TILE + 2)) < 2, 'respawn al punto di salvataggio', ev('player.x'));
  ok(ev('Game.lives') === 2, 'la vita cala', ev('Game.lives'));
  for (let i = 0; i < 4; i++) { ev('killPlayer("test")'); for (let j = 0; j < 140 && ev('player.state') === 'dead'; j++) ev('Game.stepOnce(1/60)'); }
  ok(ev('Game.screen') === 'gameover', 'game over dopo aver finito le vite', ev('Game.screen'));
}

/* ------------------------------------------------------------- 8. trappole */
section('8. trappole');
{
  ev('Game.loadLevelIdx(0); reset();');
  ok(ev('world.softs.length') > 0, 'pavimenti che cedono presenti');
  ev('Game.loadLevelIdx(1); reset();');
  // il blocco spinto sulla piastra apre il cancello
  ev('Game.resetPlayer(11,11)');
  ev('Input.set("right",true); Input.set("run",true)');
  let opened = false;
  for (let i = 0; i < 600; i++) { ev('Game.stepOnce(1/60)'); if (ev('world.gates[1].open')) { opened = true; break; } }
  ev('Input.set("right",false); Input.set("run",false)');
  ok(opened, 'blocco -> piastra -> cancello aperto', { gate: ev('world.gates[1]'), block: ev('({x:world.blocks[0].x,y:world.blocks[0].y})') });

  /* Al respawn il blocco torna al via: anche piastra e cancello devono
     tornare indietro, altrimenti l'enigma resta risolto gratis. */
  ev('Game.lives = 3');
  ev('killPlayer("test")');
  for (let i = 0; i < 240; i++) ev('Game.stepOnce(1/60)');
  ok(ev('player.state') !== 'dead', 'respawn avvenuto');
  ok(ev('world.gates[1].open') === false, 'respawn: cancello richiuso');
  ok(ev('world.plates[0].on') === false, 'respawn: piastra rilasciata');
  ok(Math.round(ev('world.blocks[0].x')) === 13 * 16, 'respawn: blocco tornato al via',
    { x: ev('world.blocks[0].x'), spawnX: ev('world.blocks[0].spawnX') });

  ev('Game.loadLevelIdx(0); reset();');
  ev('Game.resetPlayer(42,11)'); step(2);
  ev('Input.set("right",true)');
  let spiked = false;
  for (let i = 0; i < 180; i++) { ev('Game.stepOnce(1/60)'); if (ev('player.state') === 'dead') { spiked = true; break; } }
  ev('Input.set("right",false)');
  ok(spiked, 'le punte a pressione uccidono', ev('player.deathKind'));
}

console.log('\n' + (fail === 0 ? '\x1b[32m' : '\x1b[31m') + `${pass} pass, ${fail} fail\x1b[0m`);
process.exit(fail === 0 ? 0 : 1);
