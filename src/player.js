'use strict';
/* ============================================================================
   PLAYER — macchina a stati del principe.
   Stati: idle run crawl air hang climb attack push hurt dead
   Regole fedeli al Prince of Persia originale:
     - arco di salto FISSO (nessun salto variabile, controllo in aria quasi nullo)
     - ci si appende ai bordi SOLO se la mano attraversa il bordo del bordo
       e si tiene premuto verso il muro (niente "arrampicate sul nulla")
     - risalita (up) e discesa (giu) appesi, niente wall-jump
   ============================================================================ */

const player = {
  type: 'player', x: 0, y: 0, w: P_W, h: P_H, vx: 0, vy: 0,
  facing: 1, state: 'idle', anim: 0, phase: 0, stepT: 0,
  grounded: false, ceiling: false, hitWall: 0,
  hp: 4, maxHp: 4, iframes: 0,
  guardMeter: 4, guardBreak: 0, guardRegen: 0, guarding: false,
  atkT: 0, atkCd: 0, atkKind: 'mid', atkHit: false,
  hangC: 0, hangR: 0, hangDir: 1,
  climbT: 0, climbKind: 'up',
  hurtT: 0, deadT: 0, deathKind: '',
  fallDist: 0, blink: 0, knock: 0,
};

function resetPlayer(c, r) {
  const p = player;
  p.w = P_W; p.h = P_H;
  p.x = c * TILE + 2;
  p.y = (r + 1) * TILE - P_H;
  p.vx = 0; p.vy = 0;
  p.facing = 1; p.state = 'idle'; p.anim = 0; p.phase = 0; p.stepT = 0;
  p.grounded = false; p.ceiling = false; p.hitWall = 0;
  p.iframes = 0.8; p.guarding = false;
  p.guardMeter = 4; p.guardBreak = 0; p.guardRegen = 0;
  p.atkT = 0; p.atkCd = 0; atkHitDone();
  p.hurtT = 0; p.deadT = 0; p.deathKind = '';
  p.fallDist = 0; p.knock = 0;
  p.hp = p.maxHp;
}

function atkHitDone() { player.atkHit = false; }

/* ---------------- util ---------------- */
function playerRect() { return { x: player.x, y: player.y, w: player.w, h: player.h }; }

function feetRow() { return Math.floor((player.y + player.h + 1) / TILE); }

function tryCrouch() {
  const p = player;
  const ny = p.y + (P_H - P_CROUCH_H);
  if (rectBlocked(p.x, ny, p.w, P_CROUCH_H)) return false;
  p.y = ny; p.h = P_CROUCH_H;
  return true;
}
function tryStand() {
  const p = player;
  const ny = p.y - (P_H - P_CROUCH_H);
  if (rectBlocked(p.x, ny, p.w, P_H)) return false;
  p.y = ny; p.h = P_H;
  return true;
}

/* ---------------- attacco ---------------- */
const ATK_WINDUP = 0.16, ATK_ACTIVE = 0.10, ATK_RECOVER = 0.20;
function startAttack(high, low) {
  const p = player;
  p.state = 'attack'; p.atkT = 0; p.atkHit = false;
  p.atkKind = high ? 'high' : low ? 'low' : 'mid';
  p.vx = 0;
  SFX.swing();
}
function playerAttackBox() {
  const p = player, REACH = 21;
  const y = p.atkKind === 'high' ? p.y - 5 : p.atkKind === 'low' ? p.y + 12 : p.y + 4;
  return { x: p.facing > 0 ? p.x + p.w - 3 : p.x - REACH + 3, y, w: REACH, h: 13 };
}

/* ---------------- appendersi / arrampicarsi ---------------- */
/** Il punto "mano" davanti al principe. */
function handPoint(p) { return { x: p.facing > 0 ? p.x + p.w + 0.5 : p.x - 0.5, y: p.y + 7 }; }

/** Agganciare un bordo mentre si cade/vola: la mano deve attraversare il bordo. */
function tryGrabLedge(prevHandY) {
  const p = player;
  if (p.state !== 'air') return false;
  const d = p.facing;
  const toward = d > 0 ? Input.down('right') : Input.down('left');
  if (!toward) return false;                 // serve premuto verso il muro
  const fc = Math.floor((d > 0 ? p.x + p.w + 0.5 : p.x - 0.5) / TILE);
  const hy = p.y + 7;
  const r0 = Math.floor(Math.min(prevHandY, hy) / TILE);
  const r1 = Math.floor(Math.max(prevHandY, hy) / TILE);
  for (let r = r0; r <= r1; r++) {
    if (!solidAt(fc, r)) continue;
    if (solidAt(fc, r - 1)) continue;          // non e' il bordo superiore del muro
    const top = r * TILE;
    if (Math.abs(hy - top) > 11) continue;    // la mano deve essere sul bordo
    const nx = d > 0 ? fc * TILE - p.w : (fc + 1) * TILE;
    if (rectBlocked(nx, top + 6, p.w, p.h)) continue;   // il corpo deve starci
    p.x = nx; p.y = top + 6;
    p.vx = 0; p.vy = 0;
    p.state = 'hang'; p.hangC = fc; p.hangR = r; p.hangDir = d;
    SFX.hang();
    spawnParts(p.x + p.w / 2, p.y, 4, { colors: ['#c9a06a', '#8f7048'], spread: 20, up: 20, g: 200 });
    return true;
  }
  return false;
}

function canClimbUp() {
  const p = player;
  if (!solidAt(p.hangC, p.hangR)) return false;
  const nx = p.hangC * TILE + (TILE - p.w) / 2;
  const ny = p.hangR * TILE - p.h;
  return !rectBlocked(nx, ny, p.w, p.h);
}
function climbUpTarget() {
  return { x: player.hangC * TILE + (TILE - player.w) / 2, y: player.hangR * TILE - player.h };
}

/** Giu dal bordo: dal pavimento ci si appende al bordo davanti. */
function tryClimbDownFromFloor() {
  const p = player;
  if (!p.grounded) return false;
  const d = p.facing;
  const br = feetRow();
  const frontCol = Math.floor((d > 0 ? p.x + p.w + 0.5 : p.x - 0.5) / TILE);
  if (solidAt(frontCol, br)) return false;             // c'e' pavimento davanti: non e' un bordo
  const edgeCol = d > 0 ? frontCol - 1 : frontCol + 1;
  if (!solidAt(edgeCol, br)) return false;
  const nx = d > 0 ? edgeCol * TILE + TILE - p.w : edgeCol * TILE;
  const ny = br * TILE + 6;
  if (rectBlocked(nx, ny, p.w, p.h)) return false;
  p.x = nx; p.y = ny; p.vx = 0; p.vy = 0;
  p.state = 'hang'; p.hangC = edgeCol; p.hangR = br; p.hangDir = d;
  SFX.hang();
  return true;
}

/** Scendi di un appiglio mentre sei appeso. */
function climbDownHanging() {
  const p = player;
  const nr = p.hangR + 1;
  const ny = p.y + TILE;
  if (solidAt(p.hangC, nr) && !rectBlocked(p.x, ny, p.w, p.h)) {
    p.hangR = nr; p.y = ny; p.vy = 0;
    SFX.climb();
    // se i piedi toccano terra, appoggiati
    if (groundUnder(p.x, p.y + p.h, p.w, 1)) {
      moveY(p, 6);
      if (p.grounded) { p.state = 'idle'; p.vy = 0; SFX.land(); }
    }
    return true;
  }
  // non si puo' scendere oltre: lasciati cadere
  p.state = 'air'; p.fallDist = 0; p.vy = 30;
  return true;
}

function backJumpFromWall() {
  const p = player;
  p.state = 'air'; p.fallDist = 0;
  p.vy = -JUMP_V * 0.92;
  p.vx = -p.hangDir * 78;
  p.facing = -p.hangDir;
  SFX.jump();
}

/* ---------------- leve ---------------- */
function tryPullLever() {
  for (const lv of world.levers) {
    if (lv.on) continue;
    if (aabb(player.x, player.y, player.w, player.h, lv.x - 6, lv.y - 4, 20, 26)) {
      lv.on = true; lv.t = 0;
      openGate(lv.id);
      SFX.lever();
      return true;
    }
  }
  return false;
}

/* ---------------- danno / morte ---------------- */
function hurtPlayer(dmg, fromX, opts) {
  const p = player;
  const o = opts || {};
  if (p.state === 'dead') return;
  if (o.enemy && Game.flags.noEnemyDamage) return;
  if (p.iframes > 0 && !o.ignoreIframes) return;
  if (p.guarding && !o.unblockable) {
    p.guardMeter--;
    p.iframes = 0.25;
    SFX.clang();
    spawnParts(p.x + p.w / 2 + p.facing * 10, p.y + 8, 8, { colors: ['#fff2b0', '#ffd257', '#ff9c3b'], spread: 90, up: 70, g: 260, life: 0.35 });
    if (p.guardMeter <= 0) { p.guardBreak = 1.1; p.guardMeter = 4; }
    return;
  }
  p.hp -= dmg;
  p.iframes = 1.15;
  p.guarding = false;
  Game.addShake(5);
  if (p.hp <= 0) { killPlayer(o.kind || 'colpo'); return; }
  p.state = 'hurt'; p.hurtT = 0.34;
  p.vx = -sign(fromX === undefined ? p.facing : fromX - p.x) * 90;
  p.vy = -110;
  p.grounded = false;
  SFX.hurt();
  spawnParts(p.x + p.w / 2, p.y + 10, 7, { colors: ['#c0392b', '#8e2418'], spread: 60, up: 60 });
}

function killPlayer(kind) {
  const p = player;
  if (p.state === 'dead') return;
  p.state = 'dead'; p.deadT = 0; p.deathKind = kind;
  p.vx = 0; p.vy = 0;
  p.hp = 0;
  Game.deathReason = ('' + kind).toUpperCase();
  SFX.die();
  Game.addShake(7);
  if (kind === 'punte' || kind === 'punte di soffitto') SFX.spike();
}

/* ---------------- stati ---------------- */
function updatePlayer(dt) {
  const p = player;
  p.anim += dt;
  if (p.iframes > 0) p.iframes -= dt;
  if (p.atkCd > 0) p.atkCd -= dt;
  if (p.guardBreak > 0) p.guardBreak -= dt;
  p.guardRegen += dt;
  if (p.guardRegen > 1.4) { p.guardRegen = 0; if (p.guardMeter < 4) p.guardMeter++; }
  p.guarding = false;

  if (p.state === 'dead') { deadState(dt); return; }
  if (p.state === 'hurt') { hurtState(dt); return; }

  const k = {
    L: Input.down('left'), R: Input.down('right'),
    U: Input.down('up'), D: Input.down('down'),
    run: Input.down('run'),
  };
  k.dir = (k.R ? 1 : 0) - (k.L ? 1 : 0);

  switch (p.state) {
    case 'idle': case 'run': case 'crawl': groundState(dt, k); break;
    case 'push': pushState(dt, k); break;
    case 'air': airState(dt, k); break;
    case 'hang': hangState(dt, k); break;
    case 'climb': climbState(dt); break;
    case 'attack': attackState(dt, k); break;
    default: p.state = 'idle';
  }
}

function groundState(dt, k) {
  const p = player;

  // 1) discesa dal bordo (priorita' sulla accovacciamento)
  if (Input.pressed('down') && p.grounded && p.h === P_H && tryClimbDownFromFloor()) return;

  // 2) accovaccia / striscia
  if (k.D) { if (p.h === P_H) tryCrouch(); }
  else if (p.h === P_CROUCH_H) tryStand();
  const crouched = p.h === P_CROUCH_H;

  if (k.dir) p.facing = k.dir;

  // 3) spinta di un blocco
  const pushing = !!(k.dir && p.grounded && !crouched &&
    (() => { const b = blockAheadOfPlayer(k.dir); return b && blockPushable(b, k.dir); })());
  const spd = crouched ? CRAWL_SPEED : (pushing ? PUSH_SPEED : (k.run ? RUN_SPEED : WALK_SPEED));

  // 4) attack
  if (Input.pressed('attack') && p.atkCd <= 0) { startAttack(k.U, k.D); return; }

  // 5) salto (non da accovacciati): l'arco e' fisso, ma eredita la direzione premuta
  if (Input.pressed('jump') && !crouched) {
    p.vx = k.dir * spd;
    p.vy = -JUMP_V; p.state = 'air'; p.grounded = false; p.fallDist = 0;
    SFX.jump();
    return;
  }

  // 6) leva
  if (Input.pressed('up') && tryPullLever()) return;

  // 7) guardia: da fermo, in piedi, con un nemico davanti
  p.guarding = !k.dir && !crouched && p.grounded && p.guardBreak <= 0 && threatNear(p.facing);

  p.vx = k.dir * spd;
  moveX(p, p.vx * dt);
  if (pushing) {
    const b = blockAheadOfPlayer(k.dir);
    if (b) moveX(b, p.vx * dt, b);
  }

  if (p.grounded && k.dir) {
    p.stepT -= dt * (k.run ? 1.6 : 1);
    if (p.stepT <= 0) { SFX.step(); p.stepT = 0.3; }
  }
  p.phase += Math.abs(p.vx) * dt * 0.16;

  applyGravity(dt);
  moveY(p, p.vy * dt);

  if (!p.grounded) { p.state = 'air'; p.fallDist = 0; }
  else if (crouched) p.state = 'crawl';
  else if (pushing) p.state = 'push';
  else p.state = k.dir ? 'run' : 'idle';
}

function pushState(dt, k) {
  const p = player;
  const b = blockAheadOfPlayer(k.dir);
  if (!k.dir || !b || !blockPushable(b, k.dir) || !p.grounded) { p.state = 'idle'; return; }
  p.vx = k.dir * PUSH_SPEED;
  p.facing = k.dir;
  moveX(p, p.vx * dt);
  moveX(b, p.vx * dt, b);
  p.phase += dt * 6;
  applyGravity(dt);
  moveY(p, p.vy * dt);
  if (!p.grounded) p.state = 'air';
}

function blockAheadOfPlayer(dir) {
  const p = player;
  const px = dir > 0 ? p.x + p.w + 1.5 : p.x - 1.5;
  return blockAtPx(px, p.y + p.h - 8, null);
}
function blockPushable(b, dir) {
  if (!b.grounded) return false;
  if (rectHitsTiles(b.x + dir * 2, b.y, b.w, b.h)) return false;
  if (rectHitsBlocks(b.x + dir * 2, b.y, b.w, b.h, b)) return false;
  return true;
}

function airState(dt, k) {
  const p = player;
  const prevHand = p.y + 7;
  // controllo in aria: minimo (l'arco di salto resta quasi fisso)
  if (k.dir) p.vx = clamp(p.vx + k.dir * AIR_STEER * dt, -RUN_SPEED * 1.15, RUN_SPEED * 1.15);
  applyGravity(dt);
  moveX(p, p.vx * dt);
  moveY(p, p.vy * dt);
  if (p.vy > 0) p.fallDist += p.vy * dt;
  if (p.grounded) { land(); return; }
  tryGrabLedge(prevHand);
}

function land() {
  const p = player;
  const d = p.fallDist;
  p.fallDist = 0;
  p.state = 'idle';
  p.vx = 0;
  SFX.land();
  spawnParts(p.x + p.w / 2, p.y + p.h, d > 40 ? 8 : 4, { colors: ['#b79463', '#8f7048'], spread: 40, up: 26, g: 300, life: 0.4 });
  if (d > 170) { hurtPlayer(3, p.x, { ignoreIframes: false, kind: 'caduta' }); return; }
  if (d > 100) { hurtPlayer(1, p.x, { kind: 'caduta' }); return; }
}

function hangState(dt, k) {
  const p = player;
  p.vx = 0; p.vy = 0;
  if (!solidAt(p.hangC, p.hangR)) { p.state = 'air'; p.fallDist = 0; return; }
  if (Input.pressed('up')) {
    if (canClimbUp()) { p.state = 'climb'; p.climbKind = 'up'; p.climbT = 0; SFX.climb(); return; }
  }
  if (Input.pressed('down')) { climbDownHanging(); return; }
  if (Input.pressed('jump')) { backJumpFromWall(); return; }
}

function climbState(dt) {
  const p = player;
  p.climbT += dt;
  p.vx = 0; p.vy = 0;
  const dur = 0.42;
  if (p.climbT >= dur) {
    const t = climbUpTarget();
    if (rectBlocked(t.x, t.y, p.w, p.h)) { p.state = 'hang'; p.climbT = 0; return; }
    p.x = t.x; p.y = t.y;
    p.state = 'idle'; p.grounded = true; p.facing = p.hangDir;
    spawnParts(p.x + p.w / 2, p.y + p.h, 5, { colors: ['#b79463'], spread: 30, up: 20, g: 300 });
  }
}

function attackState(dt, k) {
  const p = player;
  p.atkT += dt;
  p.vx = 0;
  if (p.atkT > ATK_WINDUP && p.atkT < ATK_WINDUP + ATK_ACTIVE) {
    p.vx = p.facing * 26;
    if (!p.atkHit) hitEnemiesWith(playerAttackBox());
  }
  moveX(p, p.vx * dt);
  applyGravity(dt);
  moveY(p, p.vy * dt);
  if (p.atkT >= ATK_WINDUP + ATK_ACTIVE + ATK_RECOVER) {
    p.state = p.grounded ? 'idle' : 'air';
    p.atkCd = 0.1;
    atkHitDone();
  }
}

function hurtState(dt) {
  const p = player;
  p.hurtT -= dt;
  p.vx *= 0.86;
  applyGravity(dt);
  moveX(p, p.vx * dt);
  moveY(p, p.vy * dt);
  if (p.hurtT <= 0 && p.grounded) { p.state = 'idle'; p.vx = 0; }
}

function deadState(dt) {
  const p = player;
  p.deadT += dt;
  if (p.deathKind === 'caduta' || p.deathKind === 'punte') { /* fermo */ }
  else { applyGravity(dt); moveY(p, p.vy * dt); }
  if (p.deadT > 1.4) Game.afterDeath();
}

function applyGravity(dt) {
  const p = player;
  p.vy = Math.min(p.vy + GRAV * dt, MAX_FALL);
}

/** C'è un nemico minaccioso davanti? (per la guardia) */
function threatNear(dir) {
  const p = player;
  for (const e of world.enemies) {
    if (e.dead) continue;
    const dx = (e.x + e.w / 2) - (p.x + p.w / 2);
    if (sign(dx) !== dir && Math.abs(dx) > 6) continue;
    if (Math.abs(dx) > 46) continue;
    if (Math.abs((e.y + e.h / 2) - (p.y + p.h / 2)) > 26) continue;
    return true;
  }
  return false;
}

/** Il principe colpisce con la spada. */
function hitEnemiesWith(box) {
  const p = player;
  for (const e of world.enemies) {
    if (e.dead) continue;
    if (!aabb(box.x, box.y, box.w, box.h, e.x, e.y, e.w, e.h)) continue;
    p.atkHit = true;
    // le guardie possono parare se non sono in telegrafo
    if (e.type === 'guard' && (e.state === 'idle' || e.state === 'walk' || e.state === 'block') && rnd() < 0.32) {
      e.state = 'block'; e.t = 0; e.atkCd = 0.2;
      SFX.clang();
      spawnParts(e.x + e.w / 2, e.y + 8, 8, { colors: ['#fff2b0', '#ffd257'], spread: 80, up: 60, g: 260, life: 0.3 });
      return;
    }
    if (e.state === 'stagger') { /* gia' interrotto: niente doppio colpo */ }
    e.hp -= 1;
    e.stagger = e.type === 'guard' ? 0.42 : 0.5;
    e.state = 'stagger'; e.t = 0;
    e.vx = p.facing * 70;
    SFX.hitEnemy();
    spawnParts(e.x + e.w / 2, e.y + e.h / 2, 8, { colors: ['#c0392b', '#7c1f14'], spread: 70, up: 60 });
    if (e.hp <= 0) {
      e.dead = true; e.deadT = 0;
      Game.addScore(150);
      spawnParts(e.x + e.w / 2, e.y + e.h / 2, 14, { colors: ['#c0392b', '#3a2a20', '#e0d6bd'], spread: 100, up: 90 });
    }
    return;
  }
}
