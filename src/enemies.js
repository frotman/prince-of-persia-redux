'use strict';
/* ============================================================================
   ENEMIES — guardie (duello), scheletri, serpenti, ratti.
   Il combattimento alla Prince of Persia: telegrafo, parata, affondo.
   ============================================================================ */

const ENEMY_DEF = {
  guard: { w: 12, h: 26, hp: 5, speed: 46, dmg: 1, windup: 0.44, quick: 0.22, aggro: 160, reach: 24 },
  skeleton: { w: 12, h: 26, hp: 3, speed: 56, dmg: 1, windup: 0.36, quick: 0.18, aggro: 130, reach: 22 },
  snake: { w: 16, h: 12, hp: 2, speed: 0, dmg: 1, windup: 0.38, quick: 0, aggro: 40, reach: 18 },
  rat: { w: 14, h: 10, hp: 1, speed: 84, dmg: 1, windup: 0.2, quick: 0, aggro: 120, reach: 12 },
};

function makeEnemy(type, px, py) {
  const d = ENEMY_DEF[type];
  const e = {
    type, w: d.w, h: d.h,
    x: px + (TILE - d.w) / 2, y: py + TILE - d.h,
    vx: 0, vy: 0, dir: -1,
    hp: d.hp, maxHp: d.hp, speed: d.speed, dmg: d.dmg,
    state: type === 'skeleton' ? 'sleep' : 'idle',
    t: 0, anim: rr(0, 6), stagger: 0, atkCd: rr(0.3, 1.1),
    dead: false, deadT: 0,
    grounded: false, ceiling: false, hitWall: 0,
    spawnX: px + (TILE - d.w) / 2, spawnY: py + TILE - d.h,
    contactCd: 0,
  };
  return e;
}

function resetEnemies() {
  for (const e of world.enemies) {
    if (e.type === 'guard' || e.type === 'skeleton') {
      // i nemici uccisi restano morti: solo i feriti tornano al posto
    }
    e.x = e.spawnX; e.y = e.spawnY;
    e.vx = 0; e.vy = 0; e.state = e.type === 'skeleton' ? 'sleep' : 'idle';
    e.t = 0; e.stagger = 0; e.hp = e.maxHp; e.dead = false; e.deadT = 0;
    e.atkCd = rr(0.3, 1.1); e.contactCd = 0;
  }
}

function enemyStrikeBox(e) {
  const d = ENEMY_DEF[e.type];
  const reach = d.reach;
  return {
    x: e.dir > 0 ? e.x + e.w - 2 : e.x - reach + 2,
    y: e.y + (e.type === 'snake' ? 1 : 4),
    w: reach, h: e.type === 'snake' ? 11 : 15,
  };
}

function groundAhead(e, dir) {
  const px = dir > 0 ? e.x + e.w + 2 : e.x - 3;
  return rectBlocked(px, e.y + e.h, 1, 3, null);
}

function updateEnemies(dt) {
  const p = player;
  for (const e of world.enemies) {
    e.anim += dt;
    e.t += dt;
    if (e.contactCd > 0) e.contactCd -= dt;
    if (e.atkCd > 0) e.atkCd -= dt;
    if (e.dead) { e.deadT += dt; continue; }

    if (e.stagger > 0) {
      e.stagger -= dt;
      e.vx *= 0.86;
      moveX(e, e.vx * dt);
      gravityMove(e, dt);
      if (e.stagger <= 0) e.state = 'idle';
      continue;
    }

    const pcx = p.x + p.w / 2, ecx = e.x + e.w / 2;
    const dx = pcx - ecx;
    const dist = Math.abs(dx);
    const feetGap = Math.abs((p.y + p.h) - (e.y + e.h));
    const alive = p.state !== 'dead';
    const def = ENEMY_DEF[e.type];

    switch (e.state) {
      case 'sleep':
        if (alive && dist < 74 && feetGap < 40) { e.state = 'rise'; e.t = 0; SFX.crumble(); }
        break;
      case 'rise':
        if (e.t > 0.55) { e.state = 'idle'; e.t = 0; }
        break;
      case 'idle':
        e.vx = 0;
        if (alive && dist < def.aggro && feetGap < 44) { e.dir = sign(dx) || e.dir; e.state = 'walk'; e.t = 0; }
        break;
      case 'walk': {
        if (!alive || dist > def.aggro * 1.6) { e.state = 'idle'; break; }
        e.dir = sign(dx) || e.dir;
        if (e.type === 'snake') {
          if (dist < def.reach + 6 && e.atkCd <= 0) { e.state = 'windup'; e.t = 0; e.vx = 0; }
          else e.vx = 0;
        } else if (dist > def.reach) {
          if (groundAhead(e, e.dir) || e.type === 'rat') e.vx = e.dir * e.speed;
          else e.vx = 0;
          moveX(e, e.vx * dt);
        } else {
          e.vx = 0;
          if (e.atkCd <= 0) { e.state = 'windup'; e.t = 0; }
        }
        break;
      }
      case 'windup': {
        e.vx = 0;
        if (e.windupDur === undefined) e.windupDur = (rnd() < 0.3 && def.quick) ? def.quick : def.windup;
        if (e.t >= e.windupDur) {
          e.state = 'strike'; e.t = 0; e.struck = false; e.windupDur = undefined;
          SFX.swing();
        }
        break;
      }
      case 'strike': {
        if (e.type === 'snake' || e.type === 'rat') e.vx = e.dir * 120;
        else e.vx = e.dir * 40;
        if (e.t < 0.12) {
          const box = enemyStrikeBox(e);
          if (!e.struck && aabb(box.x, box.y, box.w, box.h, p.x, p.y, p.w, p.h)) {
            e.struck = true;
            hurtPlayer(e.dmg, e.x + e.w / 2, { enemy: true, kind: e.type === 'guard' ? 'la scimitarra della guardia' : 'artigli' });
          }
        }
        if (e.t > 0.2) { e.state = 'recover'; e.t = 0; e.atkCd = rr(0.7, 1.5); }
        break;
      }
      case 'recover':
        e.vx = 0;
        if (e.t > 0.35) { e.state = 'walk'; e.t = 0; }
        break;
      case 'block':
        e.vx = 0;
        if (e.t > 0.3) { e.state = 'windup'; e.t = 0; }
        break;
      case 'stagger':
        e.state = 'idle';
        break;
    }

    // danno da contatto (serpenti e ratti)
    if ((e.type === 'snake' || e.type === 'rat') && e.contactCd <= 0 &&
      aabb(e.x, e.y, e.w, e.h, p.x, p.y, p.w, p.h)) {
      e.contactCd = 1.2;
      hurtPlayer(e.dmg, e.x + e.w / 2, { enemy: true, kind: e.type === 'snake' ? 'morso di serpente' : 'zampe di ratto' });
    }

    gravityMove(e, dt);
  }
}

function gravityMove(e, dt) {
  e.vy = Math.min(e.vy + GRAV * dt, MAX_FALL);
  moveY(e, e.vy * dt);
  // non camminare fuori dal mondo
  if (e.y > world.h * TILE + 60) { e.dead = true; e.deadT = 0; }
}
