'use strict';
/* ============================================================================
   TRAPS / MONDO — cancelli, leve, piastre, blocchi spingibili, pavimenti che
   cedono, punte, dardi, fiamme, calici, punti di salvataggio, uscita.
   ============================================================================ */

function openGate(id) {
  const g = world.gates[id];
  if (!g || g.open) return;
  g.open = true;
  SFX.gate();
  Game.addShake(4);
}

/* Al respawn i blocchi tornano al loro posto: anche leve, piastre e cancelli
   devono tornare allo stato iniziale, altrimenti si resta con la piastra vuota
   e il cancello aperto (e l'enigma risolto gratis dopo la morte). */
function resetMechanisms() {
  for (const id in world.gates) { const g = world.gates[id]; g.open = false; g.anim = 0; }
  for (const lv of world.levers) { lv.on = false; lv.t = 0; }
  for (const pl of world.plates) { pl.on = false; pl.held = 0; }
}

function updateWorldObjects(dt) {
  const p = player;

  /* uscita (per prima cosa: puo' cambiare livello) */
  const ex = world.exit;
  if (ex && !Game.levelDone && aabb(p.x, p.y, p.w, p.h, ex.x + 2, ex.y, ex.w - 4, ex.h)) {
    Game.completeLevel();
    return;
  }

  /* cancelli */
  for (const id in world.gates) {
    const g = world.gates[id];
    if (g.open) g.anim = Math.min(1, g.anim + dt * 1.5);
  }

  /* leve (animazione) */
  for (const lv of world.levers) if (lv.on) lv.t = Math.min(1, lv.t + dt * 4);

  /* piastre a pressione */
  for (const pl of world.plates) {
    let on = aabb(p.x, p.y, p.w, p.h, pl.x, pl.y, pl.w, pl.h);
    if (!on) {
      for (const b of world.blocks) {
        if (!b.dead && aabb(b.x, b.y, b.w, b.h, pl.x, pl.y - 6, pl.w, pl.h + 6)) { on = true; break; }
      }
    }
    pl.held = on ? pl.held + dt : Math.max(0, pl.held - dt * 0.6);
    if (pl.held > 0.25 && !pl.on) { pl.on = true; openGate(pl.id); }
  }

  /* blocchi spingibili */
  for (const b of world.blocks) {
    if (b.dead) continue;
    b.vy = Math.min(b.vy + GRAV * dt, MAX_FALL);
    moveY(b, b.vy * dt, b);
    if (b.y > world.h * TILE + 40) { b.dead = true; SFX.crumble(); }
  }

  /* pavimenti che cedono */
  for (const s of world.softs) {
    if (s.state === 2) continue;
    const tx = s.c * TILE, ty = s.r * TILE;
    const standing = aabb(p.x + 1, p.y + p.h, p.w - 2, 4, tx, ty, TILE, TILE);
    let blockOn = false;
    for (const b of world.blocks) if (!b.dead && aabb(b.x, b.y + b.h - 2, b.w, 4, tx, ty, TILE, TILE)) blockOn = true;
    if (standing || blockOn) s.t += dt;
    if (s.t > 0.55 && s.state === 0) { s.state = 1; s.shake = 0; SFX.crumble(); }
    if (s.state === 1) {
      s.shake += dt;
      if (s.shake > 0.3) {
        s.state = 2;
        world.grid[s.r][s.c] = '.';
        spawnParts(tx + TILE / 2, ty + TILE / 2, 12, { colors: ['#8f7048', '#6b5233', '#b79463'], spread: 60, up: 20, g: 500, life: 0.9 });
        Game.addShake(3);
      }
    }
  }

  /* punte a pressione: scattano solo quando ci si sale sopra */
  for (const sp of world.spikes) {
    const trig = aabb(p.x, p.y + p.h - 8, p.w, 8, sp.x, sp.y + TILE - 6, sp.w, 10);
    if (trig && sp.up <= 0) { sp.up = 0.0001; SFX.dart(); }
    if (sp.up > 0) {
      sp.up += dt;
      if (sp.up > 1.2) sp.up = 0;
      else if (sp.up > 0.3 && aabb(p.x, p.y, p.w, p.h, sp.x, sp.y, sp.w, sp.h)) {
        killPlayer('punte');
      }
    }
  }

  /* lanciatori di dardi */
  for (const d of world.darts) {
    const dx = (p.x + p.w / 2) - d.x;
    const inLane = Math.abs((p.y + p.h) - (d.y + 8)) < 30 && dx * d.dir > -20 && Math.abs(dx) < 150;
    d.t -= inLane ? dt : dt * 0.25;
    if (d.t <= 0 && d.warn <= 0 && inLane) d.warn = 0.35;
    if (d.warn > 0) {
      d.warn -= dt;
      if (d.warn <= 0) {
        world.projectiles.push({ x: d.x, y: d.y - 1, vx: d.dir * 190, w: 10, h: 3, dir: d.dir, life: 4 });
        SFX.dart();
        d.t = rr(1.3, 1.9);
      }
    }
  }
  for (let i = world.projectiles.length - 1; i >= 0; i--) {
    const pr = world.projectiles[i];
    pr.life -= dt;
    pr.x += pr.vx * dt;
    const c = Math.floor((pr.x + pr.w / 2) / TILE), r = Math.floor(pr.y / TILE);
    if (pr.life <= 0 || solidAt(c, r)) { world.projectiles.splice(i, 1); continue; }
    if (aabb(pr.x, pr.y, pr.w, pr.h, p.x, p.y, p.w, p.h)) {
      world.projectiles.splice(i, 1);
      hurtPlayer(1, pr.x, { kind: 'dardo' });
      spawnParts(pr.x, pr.y, 5, { colors: ['#cfd6de'], spread: 50, up: 40, g: 300, life: 0.3 });
    }
  }

  /* getti di fiamma */
  for (const f of world.fires) {
    f.t += dt;
    const cyc = f.t % 2.6;
    const was = f.on;
    f.on = cyc < 0.8;
    if (f.on && !was) SFX.fire();
    if (f.on && aabb(p.x, p.y, p.w, p.h, f.x, f.y, f.w, f.h)) {
      hurtPlayer(2, p.x, { kind: 'fiamme' });
    }
    if (f.on && rnd() < 0.6) {
      spawnParts(f.x + f.w / 2, f.y + f.h - 2, 1, {
        colors: ['#ff9c3b', '#ffd257', '#e2593b'], spread: 8, up: 90, g: -40, life: 0.4, size: 2,
      });
    }
  }

  /* calici */
  for (const pk of world.pickups) {
    if (pk.taken) continue;
    pk.t += dt;
    if (aabb(p.x, p.y, p.w, p.h, pk.x - 8, pk.y - 10, 16, 20)) {
      pk.taken = true;
      if (p.hp < p.maxHp) p.hp++;
      Game.addTime(25);
      Game.addScore(300);
      SFX.chalice();
      spawnParts(pk.x, pk.y, 14, { colors: ['#ffd75e', '#fff3b0', '#ffb347'], spread: 60, up: 80, g: 120, life: 0.9 });
    }
  }

  /* punti di salvataggio */
  for (const cp of world.checkpoints) {
    if (cp.on) { cp.t += dt; continue; }
    if (aabb(p.x, p.y, p.w, p.h, cp.x - 8, cp.y - 8, 16, 32)) {
      cp.on = true; cp.t = 0;
      Game.setRespawn(cp.c, cp.r);
      Game.addTime(15);
      SFX.checkpoint();
      spawnParts(cp.x, cp.y + 8, 16, { colors: ['#7fe08a', '#dff7c8'], spread: 40, up: 110, g: 100, life: 1 });
    }
  }

  /* uscita */
}

/** Pericoli statici: punte a terra/soffitto e caduta nel vuoto. */
function checkHazards() {
  const p = player;
  if (p.state === 'dead') return;
  const c0 = Math.floor(p.x / TILE), c1 = Math.floor((p.x + p.w - 0.01) / TILE);
  const r0 = Math.floor(p.y / TILE), r1 = Math.floor((p.y + p.h - 0.01) / TILE);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (deadlyTileAt(c, r)) {
        killPlayer(tileAt(c, r) === 'v' ? 'punte di soffitto' : 'punte');
        return;
      }
    }
  }
  if (p.y > world.h * TILE + 20) { killPlayer('caduta nel vuoto'); }
}
