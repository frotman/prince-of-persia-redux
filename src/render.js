'use strict';
/* ============================================================================
   RENDER — tutto disegnato a codice (nessun asset).
   ============================================================================ */

const C = {
  skin: '#d9a06a', skinD: '#a9744a',
  tunic: '#e6dfc6', tunicD: '#b3aa8c',
  sash: '#2f5fae', sashD: '#1e3d75',
  boot: '#6b4a2a', bootD: '#4a3220',
  hair: '#3a2a1c',
  gold: '#e0b040', goldD: '#9c7420',
  steel: '#cfd6de', steelD: '#8b95a3',
  stone: '#8a6f4c', stoneL: '#b09062', stoneD: '#5f4a30', stoneDk: '#3e3020',
  brick: '#7d5a44', brickL: '#a07a58', brickD: '#553a2a',
  blood: '#a52a1c',
};

function px(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0)); }
function rectO(x, y, w, h, col) { ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.strokeRect((x | 0) + 0.5, (y | 0) + 0.5, (w | 0) - 1, (h | 0) - 1); }

/* ------------------------------------------------------------------ */
/* Palette "persiana": blu oltremare, rosso lacca, oro. Ispirata alle   */
/* cornici dell'originale (fregio a motivi ripetuti, angoli d'oro).     */
/* ------------------------------------------------------------------ */
const ORN = {
  navy: '#1e1c72', navyD: '#131148', navyL: '#33309c',
  red: '#a32a16', redD: '#6b1408', redL: '#cf5230',
  gold: '#d8a72a', goldL: '#f2ce6a', goldD: '#8a6210',
  cream: '#f2e4c0', ink: '#0b0710',
};
const ORN_W = 10;
function ornStar(cx, cy, col) { px(cx - 1, cy - 3, 3, 7, col); px(cx - 3, cy - 1, 7, 3, col); }
function ornDiamond(cx, cy, col) { px(cx - 1, cy - 2, 3, 5, col); px(cx - 2, cy - 1, 5, 3, col); }
function ornCorner(x, y) {
  px(x, y, ORN_W, ORN_W, ORN.goldD);
  px(x + 1, y + 1, ORN_W - 2, ORN_W - 2, ORN.gold);
  ornDiamond(x + 5, y + 5, ORN.red);
  px(x + 4, y + 4, 3, 3, ORN.redL);
  px(x + 5, y + 5, 1, 1, ORN.goldL);
}
/* Cornice ornata: banda ORN_W px con motivi alternati e angoli d'oro.
   Restituisce il riquadro interno utile. */
function ornateFrame(x, y, w, h, inner) {
  const B = ORN_W;
  px(x, y, w, h, ORN.redD);
  for (let i = 0; (i + 1) * B <= w; i++) {
    const bx = x + i * B, alt = i % 2 === 0;
    for (const by of [y, y + h - B]) {
      px(bx, by, B, B, alt ? ORN.navy : ORN.red);
      if (alt) ornStar(bx + 5, by + 5, ORN.gold); else ornDiamond(bx + 5, by + 5, ORN.goldL);
      px(bx, by, 1, B, ORN.goldD);
      px(bx + B - 1, by, 1, B, 'rgba(0,0,0,0.35)');
    }
  }
  for (let j = 1; (j + 1) * B <= h - B; j++) {
    const by = y + j * B, alt = j % 2 === 0;
    for (const bx of [x, x + w - B]) {
      px(bx, by, B, B, alt ? ORN.red : ORN.navy);
      if (alt) ornDiamond(bx + 5, by + 5, ORN.goldL); else ornStar(bx + 5, by + 5, ORN.gold);
      px(bx, by, B, 1, ORN.goldD);
    }
  }
  ornCorner(x, y); ornCorner(x + w - B, y); ornCorner(x, y + h - B); ornCorner(x + w - B, y + h - B);
  const ix = x + B, iy = y + B, iw = w - 2 * B, ih = h - 2 * B;
  px(ix, iy, iw, ih, inner || ORN.navy);
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let yy = iy; yy < iy + ih; yy += 2) {
    for (let xx = ix + ((yy >> 1) % 2 ? 1 : 0); xx < ix + iw; xx += 2) ctx.fillRect(xx, yy, 1, 1);
  }
  rectO(ix - 0.5, iy - 0.5, iw + 1, ih + 1, ORN.gold);
  rectO(x - 1.5, y - 1.5, w + 3, h + 3, ORN.goldD);
  return { x: ix, y: iy, w: iw, h: ih };
}
/* Arco a sesto acuto (perlucido): usato come finestra e come cornice. */
function pointedArch(cx, topY, w, baseY) {
  const hw = w / 2, sh = topY + hw * 0.62;
  ctx.beginPath();
  ctx.moveTo(cx - hw, baseY);
  ctx.lineTo(cx - hw, sh);
  ctx.quadraticCurveTo(cx - hw, topY, cx, topY);
  ctx.quadraticCurveTo(cx + hw, topY, cx + hw, sh);
  ctx.lineTo(cx + hw, baseY);
  ctx.closePath();
}
function dome(cx, base, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(cx - r, base);
  ctx.quadraticCurveTo(cx - r, base - r * 1.15, cx, base - r * 1.55);
  ctx.quadraticCurveTo(cx + r, base - r * 1.15, cx + r, base);
  ctx.closePath(); ctx.fill();
}
function minaret(x, base, h, w, col) {
  px(x - w / 2, base - h, w, h, col);
  px(x - w, base - h + 5, w * 2, 2, col);
  dome(x, base - h, w * 0.85, col);
}
/* Sagoma di palazzo con cupole e minareti: il fondale della title. */
function drawPalace(cx, base, col) {
  minaret(cx - 96, base, 66, 7, col);
  minaret(cx + 96, base, 66, 7, col);
  minaret(cx - 60, base, 42, 5, col);
  minaret(cx + 60, base, 42, 5, col);
  px(cx - 34, base - 22, 68, 22, col);
  dome(cx, base - 22, 27, col);
  px(cx - 1, base - 66, 2, 6, col);
  dome(cx - 46, base - 8, 13, col); px(cx - 57, base - 10, 22, 10, col);
  dome(cx + 46, base - 8, 13, col); px(cx + 35, base - 10, 22, 10, col);
  px(cx - 104, base - 6, 208, 6, col);
  ctx.fillStyle = 'rgba(255,214,150,0.10)';
  ctx.beginPath();
  ctx.moveTo(cx - 27, base - 22);
  ctx.quadraticCurveTo(cx - 27, base - 50, cx, base - 63);
  ctx.lineTo(cx, base - 22);
  ctx.closePath(); ctx.fill();
}

/* ---------------- sfondo ---------------- */
const stars = [];
function ensureStars() {
  if (stars.length) return;
  for (let i = 0; i < 70; i++) stars.push({ x: Math.random() * VW, y: Math.random() * VH * 0.5, s: Math.random() < 0.25 ? 2 : 1, t: Math.random() * 6 });
}
function drawSky(t) {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, '#090620'); g.addColorStop(0.34, '#1d1246');
  g.addColorStop(0.66, '#4c2450'); g.addColorStop(1, '#8f4a30');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  /* fascia lattea appena accennata */
  ctx.fillStyle = 'rgba(190,180,255,0.045)';
  ctx.save(); ctx.translate(VW * 0.5, 60); ctx.rotate(-0.42);
  ctx.fillRect(-VW, -16, VW * 2, 32); ctx.restore();
  for (const s of stars) {
    const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4 + s.t));
    px(s.x - cam.x * 0.02, s.y, s.s, s.s, 'rgba(255,240,205,' + (0.25 + 0.5 * a).toFixed(2) + ')');
  }
  const mx = 92 - cam.x * 0.04, my = 44;
  const halo = ctx.createRadialGradient(mx, my, 4, mx, my, 40);
  halo.addColorStop(0, 'rgba(242,226,176,0.26)'); halo.addColorStop(1, 'rgba(242,226,176,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 40, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#f6e8bc';
  ctx.beginPath(); ctx.arc(mx, my, 10, 0, 6.2832); ctx.fill();
  ctx.fillStyle = 'rgba(160,140,96,0.45)';
  ctx.beginPath(); ctx.arc(mx - 3, my - 2, 2.5, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 3, my + 4, 1.8, 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 2, my - 5, 1.4, 0, 6.2832); ctx.fill();
  /* citta lontana all'orizzonte */
  skyline(40 - cam.x * 0.07, 170, '#2a1740');
  skyline(300 - cam.x * 0.07, 172, '#251439');
  // piramidi
  mountain(150 - cam.x * 0.10, 176, 200, 84, '#241531');
  mountain(360 - cam.x * 0.06, 186, 150, 62, '#1d1029');
  dunes(cam.x * 0.22, 196, '#3a2038', 'rgba(255,186,120,0.16)');
  dunes(cam.x * 0.40, 216, '#432630', 'rgba(255,170,110,0.12)');
}
/* Skyline di cupole e minareti in lontananza. */
function skyline(off, base, col) {
  const span = 260;
  for (let k = -1; k <= Math.ceil(VW / span) + 1; k++) {
    const bx = ((off % span) + span) % span + k * span;
    px(bx, base - 6, 40, 6, col);
    dome(bx + 10, base - 6, 6, col);
    px(bx + 26, base - 17, 2, 17, col);
    dome(bx + 27, base - 17, 2.5, col);
    px(bx + 34, base - 11, 16, 11, col);
    dome(bx + 42, base - 11, 5, col);
  }
}
function mountain(x, base, w, h, col) {
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x + w / 2, base - h); ctx.lineTo(x + w, base); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,160,0.07)';
  ctx.beginPath(); ctx.moveTo(x + w / 2, base - h); ctx.lineTo(x + w, base); ctx.lineTo(x + w * 0.6, base); ctx.closePath(); ctx.fill();
}
function dunes(off, base, col, rim) {
  const pts = [];
  for (let x = 0; x <= VW; x += 6) {
    pts.push([x, base + Math.sin((x + off) * 0.013) * 12 + Math.sin((x + off) * 0.005 + 2) * 8]);
  }
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(0, VH);
  for (const p of pts) ctx.lineTo(p[0], p[1]);
  ctx.lineTo(VW, VH); ctx.closePath(); ctx.fill();
  if (rim) {
    ctx.strokeStyle = rim; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) { if (i) ctx.lineTo(pts[i][0], pts[i][1]); else ctx.moveTo(pts[i][0], pts[i][1]); }
    ctx.stroke();
  }
}
function drawInterior(t) {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, '#100a09'); g.addColorStop(0.5, '#241713'); g.addColorStop(1, '#3a241b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  // filari di fondo (parallasse lenta)
  const off = -cam.x * 0.35;
  const bw = 32, bh = 16;
  ctx.fillStyle = 'rgba(255,236,200,0.035)';
  for (let r = -1; r < VH / bh + 1; r++) {
    const y = r * bh;
    for (let c = -1; c < VW / bw + 2; c++) {
      const x = c * bw + (r % 2 ? bw / 2 : 0);
      ctx.fillRect(x + (off % bw), y, bw - 1, bh - 1);
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  for (let r = 0; r < VH / bh + 1; r++) ctx.fillRect(0, r * bh, VW, 1);
  /* nicchie a sesto acuto, alternate a paraste */
  const ax = -cam.x * 0.5;
  for (let i = 0; i < 8; i++) {
    const x = ((i * 176 + ax) % (VW + 176) + VW + 176) % (VW + 176) - 88;
    const cx = x + 34;
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    pointedArch(cx, 96, 62, 212); ctx.fill();
    const ng = ctx.createLinearGradient(0, 96, 0, 212);
    ng.addColorStop(0, 'rgba(255,176,104,0.09)'); ng.addColorStop(1, 'rgba(255,140,70,0.02)');
    ctx.fillStyle = ng;
    pointedArch(cx, 100, 56, 212); ctx.fill();
    ctx.strokeStyle = 'rgba(216,167,42,0.22)'; ctx.lineWidth = 1;
    pointedArch(cx, 96, 62, 212); ctx.stroke();
    /* parasta con bisello */
    px(x + 66, 92, 10, 120, 'rgba(0,0,0,0.30)');
    px(x + 66, 92, 2, 120, 'rgba(255,226,176,0.07)');
    px(x + 64, 88, 14, 5, 'rgba(216,167,42,0.20)');
  }
}

/* ---------------- tiles ---------------- */
function drawTiles(t) {
  const c0 = Math.max(0, Math.floor(cam.x / TILE)), c1 = Math.min(world.w - 1, Math.ceil((cam.x + VW) / TILE));
  for (let r = 0; r < world.h; r++) {
    for (let c = c0; c <= c1; c++) {
      const ch = world.grid[r][c];
      if (!ch || ch === '.') continue;
      const x = Math.round(c * TILE - cam.x), y = r * TILE;
      if (ch === '#') drawStone(x, y, c, r);
      else if (ch === '%') drawBrick(x, y, c, r);
      else if (ch === '=') drawSlab(x, y);
      else if (ch === '^') drawSpikeRow(x, y, 1);
      else if (ch === 'v') drawSpikeRow(x, y, -1);
      else if (ch === 'o') drawSoft(x, y, world.softs.find(s => s.c === c && s.r === r));
      else if (GATE_CHARS.has(ch)) drawPortcullis(x, y, world.gates[GATE_GROUP[ch]], r);
    }
  }
}
function drawStone(x, y, c, r) {
  const top = !solidAt(c, r - 1);
  const n = (c * 7 + r * 13) % 4;
  const base = ['#8a6f4c', '#83684a', '#91744f', '#7d6345'][n];
  px(x, y, TILE, TILE, base);
  /* malta: due filari sfalsati come nella muratura originale */
  const sh = (r % 2) ? 8 : 0;
  px(x, y + 7, TILE, 1, C.stoneD);
  px(x, y + TILE - 1, TILE, 1, C.stoneD);
  px(x + ((8 + sh) % TILE), y, 1, 7, C.stoneD);
  px(x + (sh % TILE), y + 8, 1, 8, C.stoneD);
  /* biselli: luce in alto a sinistra, ombra in basso a destra */
  px(x, y, TILE, 1, 'rgba(255,236,190,0.16)');
  px(x, y, 1, TILE, 'rgba(255,236,190,0.08)');
  px(x, y + TILE - 1, TILE, 1, 'rgba(0,0,0,0.34)');
  px(x + TILE - 1, y, 1, TILE, 'rgba(0,0,0,0.26)');
  /* venature e scheggiature */
  const seed = (c * 7 + r * 13) % 5;
  px(x + 2 + seed, y + 5 + (seed % 3), 3, 1, C.stoneD);
  px(x + 8 - seed, y + 11, 2, 1, C.stoneD);
  px(x + 3 + ((seed * 3) % 6), y + 13, 1, 1, 'rgba(255,240,200,0.14)');
  if (top) { px(x, y, TILE, 1, '#d8b078'); px(x, y + 1, TILE, 1, 'rgba(255,222,160,0.22)'); }
}
function drawBrick(x, y, c, r) {
  px(x, y, TILE, TILE, '#4e3626');            // letto di malta
  const off = (r % 2) ? 8 : 0;
  for (let i = -1; i < 3; i++) {
    const bx = x + i * 8 + off;
    if (bx >= x + TILE || bx + 7 <= x) continue;
    for (const [by, bh] of [[y + 1, 5], [y + 9, 5]]) {
      px(bx + 1, by, 6, bh, C.brick);
      px(bx + 1, by, 6, 1, C.brickL);
      px(bx + 1, by + bh - 1, 6, 1, C.brickD);
      if (((c + r + i) & 3) === 0) px(bx + 3, by + 2, 2, 1, 'rgba(0,0,0,0.22)');
    }
  }
  px(x, y + TILE - 1, TILE, 1, C.brickD);
}
function drawSlab(x, y) {
  px(x, y, TILE, TILE, '#6f6a5c');
  px(x, y, TILE, 2, '#9c9482');
  px(x, y + 2, TILE, 1, 'rgba(0,0,0,0.20)');
  px(x, y + TILE - 2, TILE, 2, '#453f36');
  px(x + 1, y + 6, TILE - 2, 1, 'rgba(255,255,255,0.05)');
  px(x, y, 1, TILE, 'rgba(0,0,0,0.22)');
  px(x + TILE - 1, y, 1, TILE, 'rgba(0,0,0,0.16)');
}
function drawSpikeRow(x, y, dir) {
  const base = dir > 0 ? y + TILE : y;
  px(x, dir > 0 ? y + TILE - 4 : y, TILE, 4, '#3a3a44');
  for (let i = 0; i < 3; i++) {
    const sx = x + i * 5 + 1;
    ctx.fillStyle = '#c8ccd4';
    ctx.beginPath();
    if (dir > 0) { ctx.moveTo(sx, base - 3); ctx.lineTo(sx + 2, y + 1); ctx.lineTo(sx + 4, base - 3); }
    else { ctx.moveTo(sx, base + 3); ctx.lineTo(sx + 2, y + TILE - 1); ctx.lineTo(sx + 4, base + 3); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8b9099';
    ctx.fillRect(sx + 2, dir > 0 ? y + 1 : base + 3, 2, 3);
  }
}
function drawSoft(x, y, s) {
  const sh = s && s.state === 1 ? Math.sin(s.shake * 60) * 1.5 : 0;
  x += sh;
  px(x, y, TILE, TILE, '#6b5636');
  px(x, y, TILE, 2, '#8a7048');
  px(x + 3, y + 5, 2, 6, '#3e3020');
  px(x + 9, y + 3, 2, 9, '#3e3020');
  px(x, y + TILE - 2, TILE, 2, '#463622');
}
function drawPortcullis(x, y, g, r) {
  const anim = g ? g.anim : 0;
  const isTop = !!(g && g.r0 != null && r === g.r0 - 1);
  if (isTop) {
    /* la parte alta sparisce dentro il muro */
    if (anim >= 1) return;
    ctx.save(); ctx.globalAlpha = 1 - anim;
  }
  const lift = isTop ? 0 : Math.round(anim * TILE);
  const yy = y - lift;
  /* battenti laterali in legno */
  px(x, yy, 2, TILE, '#3a2818');
  px(x + TILE - 2, yy, 2, TILE, '#3a2818');
  /* barre di ferro con bisello */
  for (let i = 0; i < 3; i++) {
    const bx = x + 3 + i * 4;
    px(bx, yy, 2, TILE, '#5a6068');
    px(bx, yy, 1, TILE, '#8b95a3');
    px(bx + 1, yy, 1, TILE, '#3a3f47');
  }
  /* traverse con rivetti */
  for (const ry of [2, TILE - 5]) {
    px(x, yy + ry, TILE, 3, '#4a5058');
    px(x, yy + ry, TILE, 1, '#7d8794');
    for (let i = 0; i < 3; i++) px(x + 4 + i * 4, yy + ry + 1, 1, 1, C.steel);
  }
  if (anim > 0 && anim < 1) { px(x, y + TILE - 1, TILE, 1, 'rgba(255,220,150,0.2)'); }
  if (isTop) ctx.restore();
}

/* ---------------- oggetti ---------------- */
function drawBlocks() {
  for (const b of world.blocks) {
    if (b.dead) continue;
    const x = Math.round(b.x - cam.x), y = Math.round(b.y);
    px(x, y, b.w, b.h, '#7a6038');
    px(x, y, b.w, 2, '#a08452');
    px(x, y + b.h - 2, b.w, 2, '#4e3d22');
    rectO(x, y, b.w, b.h, '#3e3020');
    px(x + 3, y + 3, b.w - 6, 1, 'rgba(255,255,255,0.12)');
    px(x + 5, y + 7, 6, 4, '#63502e');
  }
}
function drawPlates(t) {
  for (const pl of world.plates) {
    const x = Math.round(pl.x - cam.x), y = Math.round(pl.y);
    const d = pl.on ? 4 : 0;
    px(x + 1, y + d, 14, 5, '#5c4a2c');
    px(x + 1, y + d, 14, 2, pl.on ? '#8a7048' : '#a08452');
    px(x + 3, y + d + 2, 10, 1, pl.on ? '#3e3020' : '#6b5636');
    if (!pl.on) px(x + 6, y - 2, 4, 2, '#8a7048');
  }
}
function drawLevers(t) {
  for (const lv of world.levers) {
    const x = Math.round(lv.x - cam.x), y = Math.round(lv.y);
    px(x - 2, y + 10, 12, 4, '#4a3a24');
    const a = lv.on ? 0.9 : -0.9;
    ctx.save(); ctx.translate(x + 4, y + 10); ctx.rotate(a);
    px(-1, -14, 3, 14, '#8a7048');
    px(-2, -18, 5, 5, lv.on ? '#5ee06a' : '#c0392b');
    ctx.restore();
  }
}
function drawPressureSpikes(t) {
  for (const sp of world.spikes) {
    const x = Math.round(sp.x - cam.x), y = Math.round(sp.y);
    const up = sp.up > 0.12 ? 1 : 0;
    if (up) drawSpikeRow(x - 2, y + TILE - 16, 1);
    else { px(x, y + TILE - 3, sp.w, 3, '#3a3a44'); px(x + 2, y + TILE - 4, 3, 1, '#6b6b78'); }
  }
}
function drawDartEmitters(t) {
  for (const d of world.darts) {
    const x = Math.round(d.x - cam.x), y = Math.round(d.y);
    px(x - 5, y - 6, 10, 12, '#4a3a24');
    px(x - 5, y - 6, 10, 2, '#6b5636');
    px(d.dir > 0 ? x + 2 : x - 6, y - 2, 4, 4, '#241a12');
    if (d.warn > 0 && Math.floor(t * 20) % 2 === 0) px(d.dir > 0 ? x + 3 : x - 5, y - 1, 2, 2, '#ffd257');
  }
}
function drawFires(t) {
  for (const f of world.fires) {
    const x = Math.round(f.x - cam.x), y = Math.round(f.y);
    px(x - 2, y + f.h - 3, f.w + 4, 3, '#4a3a24');
    if (!f.on) continue;
    const h = f.h;
    for (let i = 0; i < h; i += 2) {
      const w = f.w - i * 0.12 + Math.sin(t * 20 + i) * 1.5;
      px(x + (f.w - w) / 2, y + h - i - 2, Math.max(2, w), 3, i < h * 0.35 ? '#ffd257' : i < h * 0.7 ? '#ff9c3b' : '#e2593b');
    }
  }
}
function drawProjectiles() {
  for (const pr of world.projectiles) {
    const x = Math.round(pr.x - cam.x), y = Math.round(pr.y);
    px(x, y, pr.w, 2, '#c8ccd4');
    px(pr.dir > 0 ? x + pr.w - 3 : x, y - 1, 3, 4, '#e8e2d0');
    px(pr.dir > 0 ? x : x + pr.w - 3, y, 3, 2, '#7a4a2a');
  }
}
function drawCheckpoints(t) {
  for (const cp of world.checkpoints) {
    const x = Math.round(cp.x - cam.x), y = Math.round(cp.y);
    px(x - 6, y - 10, 12, 26, '#3e3020');
    px(x - 5, y - 9, 10, 24, '#5c4a2c');
    px(x - 3, y - 7, 6, 20, cp.on ? '#2f5fae' : '#241a12');
    if (cp.on) {
      const a = 0.5 + 0.5 * Math.sin(t * 4);
      px(x - 2, y - 5, 4, 16, 'rgba(127,224,138,' + (0.4 + 0.5 * a).toFixed(2) + ')');
      px(x - 8, y - 12, 16, 2, 'rgba(127,224,138,' + (0.3 * a).toFixed(2) + ')');
    } else {
      px(x - 2, y - 5, 4, 16, '#3a2a1c');
    }
    px(x - 7, y - 12, 14, 3, '#a08452');
    px(x - 7, y + 14, 14, 3, '#a08452');
  }
}
function drawPickups(t) {
  for (const pk of world.pickups) {
    if (pk.taken) continue;
    const bob = Math.sin(t * 2.6 + pk.t) * 2;
    const x = Math.round(pk.x - cam.x), y = Math.round(pk.y + bob);
    ctx.globalAlpha = 0.22;
    px(x - 9, y - 9, 18, 18, '#ffd75e');
    ctx.globalAlpha = 1;
    px(x - 5, y - 6, 10, 5, C.gold);
    px(x - 6, y - 7, 12, 2, '#ffe08a');
    px(x - 1, y - 1, 2, 4, C.goldD);
    px(x - 4, y + 3, 8, 2, C.gold);
    px(x - 3, y - 5, 3, 2, '#fff3b0');
  }
}
function drawExit(t) {
  const e = world.exit;
  if (!e) return;
  const x = Math.round(e.x - cam.x), y = Math.round(e.y);
  px(x - 4, y - 6, e.w + 8, e.h + 6, '#241a12');
  px(x - 4, y - 6, e.w + 8, 3, '#a08452');
  px(x - 4, y - 6, 3, e.h + 6, '#a08452');
  px(x + e.w + 1, y - 6, 3, e.h + 6, '#a08452');
  const a = 0.55 + 0.45 * Math.sin(t * 2.4);
  const g = ctx.createLinearGradient(0, y, 0, y + e.h);
  g.addColorStop(0, 'rgba(255,225,140,' + (0.85 * a).toFixed(2) + ')');
  g.addColorStop(1, 'rgba(190,110,40,' + (0.5 * a).toFixed(2) + ')');
  ctx.fillStyle = g;
  ctx.fillRect(x + 2, y, e.w - 4, e.h);
  px(x + e.w / 2 - 1, y + 8, 2, e.h - 10, 'rgba(255,250,220,' + (0.5 * a).toFixed(2) + ')');
  // arco
  ctx.fillStyle = '#a08452';
  ctx.beginPath();
  ctx.moveTo(x - 4, y);
  ctx.quadraticCurveTo(x + e.w / 2, y - 22, x + e.w + 4, y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#241a12';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + e.w / 2, y - 15, x + e.w, y);
  ctx.closePath(); ctx.fill();
}
function drawTorches(t) {
  for (const tr of world.torches) {
    const x = Math.round(tr.x - cam.x), y = Math.round(tr.y);
    px(x - 2, y, 4, 10, '#4a3a24');
    px(x - 3, y - 2, 6, 3, '#6b5636');
    const fl = Math.sin(t * 12 + tr.t) * 1.2;
    px(x - 2, y - 8 + fl * 0.4, 4, 6, '#ff9c3b');
    px(x - 1, y - 10 + fl * 0.5, 2, 5, '#ffd257');
    px(x - 1, y - 6, 2, 3, '#fff0b0');
  }
}
function drawTorchGlow(t) {
  ctx.globalCompositeOperation = 'lighter';
  for (const tr of world.torches) {
    const x = tr.x - cam.x, y = tr.y - 4;
    if (x < -60 || x > VW + 60) continue;
    const r = 34 + Math.sin(t * 9 + tr.t) * 4;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(255,180,90,0.30)');
    g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/* ---------------- nemici ---------------- */
function drawEnemies(t) {
  for (const e of world.enemies) {
    const x = Math.round(e.x - cam.x);
    if (x < -40 || x > VW + 40) continue;
    if (e.dead) { drawEnemyCorpse(e, x); continue; }
    if (e.type === 'snake') drawSnake(e, x, t);
    else if (e.type === 'rat') drawRat(e, x, t);
    else drawHumanoid(e, x, t, e.type === 'guard' ? 'guard' : 'skeleton');
  }
}
function drawEnemyCorpse(e, x) {
  const y = Math.round(e.y + e.h);
  if (e.type === 'skeleton') { px(x, y - 5, e.w, 5, '#c9c3ae'); px(x + 2, y - 8, 6, 4, '#ded8c2'); }
  else if (e.type === 'snake') { px(x, y - 4, e.w, 4, '#5a6b32'); }
  else if (e.type === 'rat') { px(x, y - 4, e.w, 4, '#6b6157'); }
  else { px(x - 2, y - 6, e.w + 4, 6, e.type === 'guard' ? '#6b2230' : '#8a8a8a'); px(x + 8, y - 3, 10, 2, C.steelD); }
}
function drawSnake(e, x, t) {
  const y = Math.round(e.y + e.h);
  const wig = Math.sin(t * 6 + e.anim) * 1.5;
  const raise = (e.state === 'windup' || e.state === 'strike') ? 6 : 2;
  px(x, y - 4, e.w, 4, '#4a5a2a');
  px(x + 2, y - 6, 10, 3, '#5a6b32');
  ctx.fillStyle = '#5a6b32';
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 4);
  ctx.lineTo(x + 14, y - 4 - raise - 6);
  ctx.lineTo(x + 18, y - 4 - raise);
  ctx.closePath(); ctx.fill();
  px(x + 13, y - 8 - raise, 4, 4, '#6b7d3a');
  px(x + 15, y - 7 - raise, 2, 1, e.state === 'windup' ? '#ff4040' : '#ffd257');
  px(x + 4, y - 8 + wig, 3, 3, '#7d8f42');
}
function drawRat(e, x, t) {
  const y = Math.round(e.y + e.h);
  const hop = Math.abs(Math.sin(t * 14 + e.anim)) * 2;
  px(x + 1, y - 8 - hop, 11, 6, '#6b6157');
  px(x + 9, y - 10 - hop, 5, 4, '#7a7166');
  px(x + 12, y - 9 - hop, 1, 1, '#ff9c9c');
  px(x, y - 6 - hop, 3, 2, '#5a5148');
  for (let i = 0; i < 3; i++) px(x + 2 + i * 4, y - 2 - hop, 2, 2, '#4a4239');
}
function drawHumanoid(e, x, t, kind) {
  const skel = kind === 'skeleton';
  const body = skel ? '#c9c3ae' : '#6b2230';
  const body2 = skel ? '#ded8c2' : '#8f2f3f';
  const cloth = skel ? '#8a8474' : '#2f4a7a';
  const y = Math.round(e.y + e.h);           // piedi
  const cx = Math.round(x + e.w / 2);
  const wind = e.state === 'windup', strike = e.state === 'strike', stagger = e.state === 'stagger' || e.state === 'block';
  const rise = e.state === 'rise' ? (1 - e.t / 0.55) : 0;
  ctx.save();
  ctx.translate(cx, y);
  if (e.dir > 0) ctx.scale(-1, 1);
  ctx.translate(0, rise * 18);
  const walk = e.state === 'walk' ? Math.sin(e.anim * 12) * 3 : 0;
  // gambe
  px(-4, -9, 3, 9 + walk * 0.3, skel ? '#b3ad99' : '#3a2a20');
  px(1, -9, 3, 9 - walk * 0.3, skel ? '#b3ad99' : '#3a2a20');
  // torso
  px(-4, -20, 8, 11, body);
  px(-4, -20, 8, 3, body2);
  px(-5, -17, 2, 6, cloth);
  // testa
  if (skel) { px(-3, -26, 6, 6, '#ded8c2'); px(-2, -23, 2, 2, '#241a12'); px(1, -23, 2, 2, '#241a12'); px(-1, -21, 3, 1, '#241a12'); }
  else {
    px(-3, -26, 6, 6, '#c98a5a');
    px(-4, -28, 8, 3, '#3a2a55');
    px(-4, -28, 8, 1, '#5a4a80');
    px(1, -24, 1, 1, '#241a12');
  }
  // spada
  const ang = wind ? -2.3 : strike ? 0.1 : stagger ? 1.4 : 0.7;
  ctx.save();
  ctx.translate(3, -16);
  ctx.rotate(ang);
  px(-1, -2, 2, 5, C.goldD);
  px(-1, 2, 2, 14, C.steel);
  px(0, 2, 1, 14, '#eef2f6');
  ctx.restore();
  if (wind && e.t > 0.12) px(2, -30, 3, 3, '#ff5a4a');
  ctx.restore();
}

/* ---------------- il principe ---------------- */
function drawPrince(t) {
  const p = player;
  if (p.iframes > 0 && Math.floor(t * 18) % 2 === 0 && p.state !== 'dead') return;
  const x = Math.round(p.x - cam.x + p.w / 2), y = Math.round(p.y + p.h);
  /* ombra di contatto: ancora il personaggio al terreno */
  if (p.grounded && p.state !== 'hang' && p.state !== 'climb') {
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.ellipse(x, y - 1, 7, 2, 0, 0, 6.2832); ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  if (p.facing < 0) ctx.scale(-1, 1);
  switch (p.state) {
    case 'dead': poseDead(p); break;
    case 'hurt': poseHurt(p); break;
    case 'hang': poseHang(p); break;
    case 'climb': poseClimb(p); break;
    case 'attack': poseAttack(p); break;
    case 'crawl': poseCrawl(p); break;
    case 'air': poseAir(p); break;
    case 'push': posePush(p); break;
    default: poseGround(p);
  }
  ctx.restore();
}
function princeHead(dy, tilt) {
  px(-3, -26 + dy, 6, 6, C.skin);
  px(1, -24 + dy, 1, 1, '#241a12');
  px(-4, -28 + dy, 8, 3, C.tunic);
  px(-4, -28 + dy, 8, 1, '#fff8e4');
  px(-4, -25 + dy, 8, 1, '#b03a3a');
  px(-1, -28 + dy, 2, 2, C.gold);
}
function princeSword(len, ang, up) {
  ctx.save();
  ctx.translate(3, up ? -22 : -15);
  ctx.rotate(ang);
  px(-1, 0, 2, 4, C.goldD);
  px(-2, 0, 4, 1, C.gold);
  px(-1, 4, 2, len, C.steel);
  px(0, 4, 1, len, '#eef2f6');
  ctx.restore();
}
function legsRun(ph) {
  const a = Math.sin(ph) * 4, b = Math.sin(ph + Math.PI) * 4;
  px(-4, -9, 3, 9 + a * 0.3, C.boot);
  px(1, -9, 3, 9 + b * 0.3, C.boot);
  px(-4, -2 + a * 0.3, 4, 2, C.bootD);
  px(1, -2 + b * 0.3, 4, 2, C.bootD);
}
function torso() {
  px(-4, -20, 8, 11, C.tunic);
  px(-4, -20, 8, 2, '#fff8e4');
  px(-4, -14, 8, 2, C.sash);
  px(-4, -14, 8, 1, C.sashD);
  px(2, -20, 2, 11, C.tunicD);
  /* piega del tessuto e luce di bordo */
  px(-4, -20, 1, 11, 'rgba(255,255,255,0.22)');
  px(-3, -11, 6, 1, 'rgba(0,0,0,0.22)');
  px(-6, -13, 2, 5, C.sashD);            // falda della fascia
}
function poseGround(p) {
  const run = p.state === 'run' || Math.abs(p.vx) > 6;
  if (run) legsRun(p.phase * 2.2); else { px(-4, -9, 3, 9, C.boot); px(1, -9, 3, 9, C.boot); px(-4, -2, 4, 2, C.bootD); px(1, -2, 4, 2, C.bootD); }
  torso();
  if (p.guarding) {
    px(-5, -19, 3, 7, C.skin);
    princeSword(15, -0.05, false);
    px(3, -22, 2, 6, C.skin);
  } else {
    px(3, -18, 2, 6, C.skin);
    princeSword(13, 0.55, false);
  }
  princeHead(0);
}
function poseAir(p) {
  const up = p.vy < 0;
  if (up) { px(-4, -10, 3, 6, C.boot); px(1, -11, 3, 7, C.boot); }
  else { px(-5, -10, 3, 7, C.boot); px(2, -9, 3, 8, C.boot); }
  torso();
  px(3, -19, 2, 6, C.skin);
  princeSword(13, up ? -0.4 : 0.3, false);
  princeHead(0);
}
function poseCrawl(p) {
  px(-6, -8, 12, 6, C.tunic);
  px(-6, -8, 12, 2, '#fff8e4');
  px(-6, -5, 12, 1, C.sash);
  px(4, -12, 6, 5, C.skin);
  px(4, -13, 6, 2, C.tunic);
  px(4, -11, 1, 1, '#241a12');
  px(-7, -6, 3, 4, C.boot);
  px(3, -4, 4, 3, C.boot);
  px(5, -10, 2, 5, C.skin);
}
function poseHang(p) {
  px(-3, -9, 3, 9, C.boot); px(1, -9, 3, 9, C.boot);
  px(-4, -20, 8, 11, C.tunic);
  px(-4, -14, 8, 2, C.sash);
  px(-4, -27, 2, 8, C.skin);
  px(3, -27, 2, 8, C.skin);
  px(-3, -25, 6, 5, C.skin);
  px(-4, -27, 8, 2, '#b03a3a');
}
function poseClimb(p) {
  const k = Math.min(1, p.climbT / 0.42);
  ctx.translate(0, 0);
  px(-3, -14 + k * 5, 3, 8, C.boot); px(1, -13 + k * 4, 3, 8, C.boot);
  px(-4, -22, 8, 11, C.tunic);
  px(-4, -16, 8, 2, C.sash);
  px(-4, -30 + k * 3, 2, 9, C.skin);
  px(3, -30 + k * 3, 2, 9, C.skin);
  px(-3, -28 + k * 2, 6, 5, C.skin);
  px(-4, -30 + k * 2, 8, 2, '#b03a3a');
}
function poseAttack(p) {
  const k = p.atkT;
  const lunge = k < ATK_WINDUP ? -1 : k < ATK_WINDUP + ATK_ACTIVE ? 3 : 1;
  px(-5, -9, 3, 9, C.boot);
  px(2 + lunge * 0.4, -9, 3, 9, C.boot);
  px(-4, -20, 8, 11, C.tunic);
  px(-4, -14, 8, 2, C.sash);
  const high = p.atkKind === 'high', low = p.atkKind === 'low';
  const ang = k < ATK_WINDUP ? (high ? -2.1 : -1.5) : (high ? -0.5 : low ? 0.9 : 0.05);
  px(2, high ? -22 : -17, 3, 4, C.skin);
  ctx.save();
  ctx.translate(4, high ? -20 : low ? -10 : -16);
  ctx.rotate(ang);
  px(-1, 0, 2, 4, C.goldD);
  px(-1, 4, 2, k < ATK_WINDUP ? 9 : 18, C.steel);
  px(0, 4, 1, k < ATK_WINDUP ? 9 : 18, '#eef2f6');
  ctx.restore();
  px(-3, -26, 6, 6, C.skin);
  px(-4, -28, 8, 3, C.tunic);
  px(-4, -25, 8, 1, '#b03a3a');
  px(-1, -28, 2, 2, C.gold);
}
function posePush(p) {
  px(-5, -9, 3, 9, C.boot); px(0, -9, 3, 9, C.boot);
  px(-4, -20, 8, 11, C.tunic);
  px(-4, -14, 8, 2, C.sash);
  px(3, -19, 4, 3, C.skin);
  px(-3, -25, 6, 5, C.skin);
  px(-4, -27, 8, 2, '#b03a3a');
}
function poseHurt(p) {
  px(-5, -9, 3, 9, C.boot); px(1, -8, 3, 8, C.boot);
  px(-5, -20, 8, 11, C.tunic);
  px(-5, -14, 8, 2, C.sash);
  px(-6, -18, 3, 6, C.skin);
  px(-4, -27, 6, 6, C.skin);
  px(-5, -29, 8, 2, C.tunic);
  princeSword(12, 1.2, false);
}
function poseDead(p) {
  if (p.deathKind === 'punte' || p.deathKind === 'punte di soffitto') {
    px(-4, -22, 8, 22, C.tunic);
    px(-3, -28, 6, 6, C.skin);
    px(-1, -30, 2, 30, '#c8ccd4');
    px(-2, -14, 8, 2, C.sash);
    return;
  }
  px(-8, -6, 16, 5, C.tunic);
  px(-8, -6, 16, 1, '#fff8e4');
  px(6, -8, 5, 4, C.skin);
  px(-10, -4, 4, 3, C.boot);
  px(-4, -3, 6, 2, C.sash);
  px(2, -2, 12, 2, C.steelD);
}

/* ---------------- particelle / fx ---------------- */
function drawParticles() {
  for (const p of world.fx.parts) {
    const a = 1 - p.t / p.life;
    ctx.globalAlpha = Math.max(0, Math.min(1, a * 1.4));
    px(p.x - cam.x, p.y, p.size, p.size, p.color);
  }
  ctx.globalAlpha = 1;
}
function drawVignette() {
  const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
}

/* ---------------- HUD ---------------- */
function drawHeart(x, y, full) {
  ctx.fillStyle = full ? '#d0342c' : '#3a1a24';
  ctx.beginPath();
  ctx.moveTo(x, y + 5);
  ctx.lineTo(x - 5, y); ctx.arc(x - 2.5, y, 2.6, Math.PI, 0);
  ctx.arc(x + 2.5, y, 2.6, Math.PI, 0);
  ctx.lineTo(x, y + 5);
  ctx.fill();
  if (full) {
    px(x - 4, y - 1, 2, 1, '#ff8f7a');
    px(x - 3, y + 2, 1, 2, 'rgba(255,150,130,0.55)');
  } else {
    px(x - 4, y - 1, 2, 1, 'rgba(255,255,255,0.07)');
  }
  px(x - 5, y + 4, 10, 1, 'rgba(0,0,0,0.35)');
}
function drawHourglass(x, y, frac) {
  px(x, y, 14, 2, ORN.gold);
  px(x, y + 12, 14, 2, ORN.gold);
  px(x, y, 1, 14, ORN.goldD); px(x + 13, y, 1, 14, ORN.goldD);
  ctx.fillStyle = 'rgba(170,210,255,0.10)';
  ctx.beginPath(); ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + 12, y + 2); ctx.lineTo(x + 7, y + 7); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 2, y + 12); ctx.lineTo(x + 12, y + 12); ctx.lineTo(x + 7, y + 7); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + 12, y + 2); ctx.lineTo(x + 7, y + 7); ctx.closePath();
  ctx.clip(); px(x + 2, y + 2 + 5 * (1 - frac), 10, 5 * frac + 1, '#e8c060');
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x + 2, y + 12); ctx.lineTo(x + 12, y + 12); ctx.lineTo(x + 7, y + 7); ctx.closePath();
  ctx.clip(); px(x + 2, y + 12 - 5 * (1 - frac), 10, 5 * (1 - frac), '#e8c060');
  ctx.restore();
  if (frac > 0) px(x + 7, y + 6, 1, 3, 'rgba(232,192,96,0.75)');
}
/* Tacca d'angolo per le caselle incorniciate. */
function goldCorners(x, y, w, h, col) {
  for (const [cx, cy] of [[x, y], [x + w - 3, y], [x, y + h - 3], [x + w - 3, y + h - 3]]) {
    px(cx, cy, 3, 1, col); px(cx, cy, 1, 3, col);
  }
}
function drawHUD(t) {
  px(0, 0, VW, 24, 'rgba(8,5,14,0.86)');
  px(0, 24, VW, 1, ORN.goldD);
  px(0, 25, VW, 1, 'rgba(0,0,0,0.55)');
  for (let i = 0; i < VW; i += 8) px(i + ((Math.floor(t * 2) % 2) ? 0 : 4), 22, 4, 2, 'rgba(216,167,42,0.22)');
  ctx.font = 'bold 10px "Courier New", monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  for (let i = 0; i < player.maxHp; i++) drawHeart(12 + i * 13, 11, i < player.hp);
  ctx.fillStyle = ORN.gold;
  ctx.fillText('x' + Game.lives, 12 + player.maxHp * 13 + 4, 11);
  /* nome del capitolo tra due filetti */
  ctx.textAlign = 'center';
  ctx.fillStyle = ORN.goldL;
  ctx.fillText(world.name, VW / 2, 11);
  const nw = ctx.measureText(world.name).width;
  px(VW / 2 - nw / 2 - 26, 11, 20, 1, ORN.goldD);
  px(VW / 2 + nw / 2 + 6, 11, 20, 1, ORN.goldD);
  ornDiamond(VW / 2 - nw / 2 - 30, 11, ORN.goldD);
  ornDiamond(VW / 2 + nw / 2 + 30, 11, ORN.goldD);
  /* clessidra + barra del tempo incorniciata */
  drawHourglass(VW - 84, 5, clamp(Game.timeLeft / (world.time || 1), 0, 1));
  const bw = 54, bx = VW - 66, by = 7;
  const frac = clamp(Game.timeLeft / (world.time || 1), 0, 1);
  px(bx, by, bw, 9, '#160c1a');
  const col = frac > 0.3 ? '#ffd75e' : frac > 0.15 ? '#ff9c3b' : '#e04a4a';
  px(bx, by, Math.max(1, bw * frac), 9, col);
  px(bx, by, Math.max(1, bw * frac), 2, 'rgba(255,255,255,0.30)');
  for (let i = 0; i < bw; i += 6) px(bx + i, by + 7, 3, 1, 'rgba(0,0,0,0.25)');
  rectO(bx - 1.5, by - 1.5, bw + 3, 12, ORN.goldD);
  goldCorners(bx - 2, by - 2, bw + 4, 14, ORN.gold);
  ctx.textAlign = 'right';
  ctx.fillStyle = ORN.cream;
  ctx.fillText(String(Game.score).padStart(6, '0'), VW - 100, 11);
  goldCorners(VW - 148, 4, 52, 15, 'rgba(216,167,42,0.5)');
  ctx.textAlign = 'left';
  if (player.guardBreak > 0) {
    ctx.fillStyle = '#ff9c3b'; ctx.textAlign = 'center';
    ctx.fillText('DIFESA ROTTA!', VW / 2, 34);
    ctx.textAlign = 'left';
  }
}

/* ---------------- schermate ---------------- */
/* Legenda comandi: usata sia dalla title screen sia dalla pausa. */
const CONTROLS = [
  ['FRECCIE / WASD', 'muoviti'],
  ['SU / W', 'risali, tira la leva'],
  ['SPAZIO / Z', 'salta'],
  ['SHIFT', 'corri'],
  ['GIÙ / S', 'bordino, carponi'],
  ['X / J', 'attacca, para se fermo'],
  ['P', 'pausa'],
  ['M', 'audio on/off'],
];
function drawControls(cx, y, size) {
  const lh = size + 4, cols = [cx - 160, cx + 12];
  ctx.font = size + 'px "Courier New", monospace';
  for (let i = 0; i < CONTROLS.length; i++) {
    const c = cols[i < 4 ? 0 : 1], yy = y + (i % 4) * lh;
    ctx.textAlign = 'right'; ctx.fillStyle = '#c8b285';
    ctx.fillText(CONTROLS[i][0], c + 50, yy);
    ctx.textAlign = 'left'; ctx.fillStyle = '#7d6f52';
    ctx.fillText(CONTROLS[i][1], c + 56, yy);
  }
  ctx.textAlign = 'center';
}
function drawTitle(t) {
  const cx = VW / 2;
  /* cielo notturno dietro la cornice */
  const bg = ctx.createLinearGradient(0, 0, 0, VH);
  bg.addColorStop(0, '#0b0722'); bg.addColorStop(0.55, '#1b1038'); bg.addColorStop(1, '#3a1c2c');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);
  ensureStars();
  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + s.t));
    px(s.x, s.y * 1.5, s.s, s.s, 'rgba(255,244,214,' + (0.2 + 0.55 * a).toFixed(2) + ')');
  }
  ctx.fillStyle = 'rgba(6,3,12,0.62)'; ctx.fillRect(0, 0, VW, VH);

  const p = ornateFrame(22, 14, VW - 44, 176, ORN.navyD);

  /* finestra ad arco con il palazzo del sultano */
  ctx.save();
  pointedArch(cx, 30, 196, 116);
  ctx.clip();
  const ag = ctx.createLinearGradient(0, 30, 0, 116);
  ag.addColorStop(0, '#241a6e'); ag.addColorStop(0.6, '#5a2f6a'); ag.addColorStop(1, '#b06a38');
  ctx.fillStyle = ag; ctx.fillRect(cx - 100, 30, 200, 86);
  for (const s of stars) {
    if (s.y * 60 > 78) continue;
    const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.6 + s.t));
    px(cx - 96 + (s.x * 0.42) % 192, 32 + (s.y * 58) % 60, 1, 1, 'rgba(255,246,220,' + (0.25 + 0.6 * a).toFixed(2) + ')');
  }
  ctx.fillStyle = 'rgba(242,226,176,0.12)';
  ctx.beginPath(); ctx.arc(cx + 62, 52, 13, 0, 6.2832); ctx.fill();
  ctx.fillStyle = '#f2e2b0';
  ctx.beginPath(); ctx.arc(cx + 62, 52, 7, 0, 6.2832); ctx.fill();
  drawPalace(cx, 104, '#331952');
  px(cx - 100, 104, 200, 12, '#1a0d2c');
  for (let i = 0; i < 9; i++) px(cx - 84 + i * 21, 106, 3, 3, 'rgba(255,196,110,0.6)');
  for (let i = 0; i < 5; i++) px(cx - 24 + i * 12, 96, 2, 3, 'rgba(255,206,130,0.5)');
  ctx.restore();
  /* bordo oro dell'arco + chiavi di volta */
  ctx.strokeStyle = ORN.gold; ctx.lineWidth = 2;
  pointedArch(cx, 30, 196, 116); ctx.stroke();
  ctx.strokeStyle = ORN.goldD; ctx.lineWidth = 1;
  pointedArch(cx, 33, 190, 116); ctx.stroke();
  ornCorner(cx - 5, 26);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.font = 'bold 29px "Courier New", monospace';
  ctx.fillText('PRINCE OF PERSIA', cx + 2, 141);
  ctx.fillStyle = ORN.goldL;
  ctx.fillText('PRINCE OF PERSIA', cx, 139);
  ctx.fillStyle = ORN.cream; ctx.font = 'bold 11px "Courier New", monospace';
  ctx.fillText('— LE SABBIE DEL TEMPO —', cx, 157);
  if (Math.floor(t * 2) % 2 === 0) {
    ctx.fillStyle = '#fff3b0'; ctx.font = 'bold 12px "Courier New", monospace';
    ctx.fillText('PREMI  ENTER  PER  INIZIARE', cx, 174);
  }
  drawControls(cx, 210, 8);
  ctx.textAlign = 'left';
}
function drawBanner() {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, VH / 2 - 30, VW, 60);
  px(0, VH / 2 - 30, VW, 1, '#b8863b');
  px(0, VH / 2 + 29, VW, 1, '#b8863b');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd75e';
  ctx.font = 'bold 20px "Courier New", monospace';
  ctx.fillText('CAPITOLO ' + (Game.levelIndex + 1), VW / 2, VH / 2 - 6);
  ctx.fillStyle = '#c8b285'; ctx.font = '10px "Courier New", monospace';
  ctx.fillText(world.name, VW / 2, VH / 2 + 14);
  ctx.textAlign = 'left';
}
function drawPause() {
  ctx.fillStyle = 'rgba(6,4,10,0.8)'; ctx.fillRect(0, 0, VW, VH);
  const p = ornateFrame(36, 34, VW - 72, 188, ORN.navyD);
  ctx.textAlign = 'center';
  ctx.fillStyle = ORN.goldL; ctx.font = 'bold 24px "Courier New", monospace';
  ctx.fillText('PAUSA', VW / 2, p.y + 26);
  px(VW / 2 - 60, p.y + 34, 120, 1, ORN.goldD);
  ctx.fillStyle = ORN.cream; ctx.font = '9px "Courier New", monospace';
  ctx.fillText('P per riprendere   R per ricominciare dal checkpoint', VW / 2, p.y + 48);
  drawControls(VW / 2, p.y + 68, 8);
  ctx.textAlign = 'left';
}
/* Titoli di morte: il titolo varia con la causa, la riga sotto resta la causa. */
const DEATH_LINES = [
  { kinds: ['tempo'], title: 'LE SABBIE TI HANNO VINTO' },
  { kinds: ['punte', 'punte di soffitto', 'dardo', 'fiamme'], title: 'TROPPO TARDI' },
  { kinds: ['caduta', 'caduta nel vuoto'], title: 'ADDIO, PRINCIPE' },
  { kinds: ['morso di serpente', 'zampe di ratto'], title: 'ANCORA NO...' },
  { kinds: ['colpo', 'la scimitarra della guardia', 'artigli'], title: 'PRINCIPE, NO!' },
];
function deathTitle(kind) {
  const k = ('' + (kind || '')).toLowerCase();
  for (const d of DEATH_LINES) if (d.kinds.indexOf(k) >= 0) return d.title;
  return 'È FINITA, PRINCIPE';
}
// adagia il titolo nella larghezza disponibile, scalando il corpo
function fitBold(text, max, from, min) {
  let s = from;
  while (s > min) {
    ctx.font = 'bold ' + s + 'px "Courier New", monospace';
    if (ctx.measureText(text).width <= max) break;
    s -= 2;
  }
  ctx.font = 'bold ' + s + 'px "Courier New", monospace';
}
function drawGameOver(t) {
  ctx.fillStyle = 'rgba(10,4,14,0.88)'; ctx.fillRect(0, 0, VW, VH);
  const p = ornateFrame(40, 52, VW - 80, 152, '#2a0e18');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6a5a';
  fitBold(deathTitle(player.deathKind), p.w - 24, 32, 18);
  ctx.fillText(deathTitle(player.deathKind), VW / 2, p.y + 40);
  px(VW / 2 - 70, p.y + 50, 140, 1, ORN.goldD);
  ctx.fillStyle = ORN.cream; ctx.font = '10px "Courier New", monospace';
  ctx.fillText(Game.deathReason, VW / 2, p.y + 68);
  ctx.fillStyle = ORN.goldL; ctx.font = '12px "Courier New", monospace';
  ctx.fillText('PUNTEGGO ' + Game.score, VW / 2, p.y + 92);
  if (Math.floor(t * 2) % 2 === 0) {
    ctx.fillStyle = '#fff3b0';
    ctx.fillText('ENTER PER RIPROVARE', VW / 2, p.y + 118);
  }
  ctx.textAlign = 'left';
}
function drawWin(t) {
  ctx.fillStyle = 'rgba(10,8,20,0.88)'; ctx.fillRect(0, 0, VW, VH);
  const p = ornateFrame(40, 46, VW - 80, 164, ORN.navyD);
  ctx.textAlign = 'center';
  ctx.fillStyle = ORN.goldL; ctx.font = 'bold 24px "Courier New", monospace';
  ctx.fillText('LA PRINCIPESSA E\' TUA', VW / 2, p.y + 34);
  px(VW / 2 - 80, p.y + 44, 160, 1, ORN.goldD);
  ctx.fillStyle = '#8ee08a'; ctx.font = '10px "Courier New", monospace';
  ctx.fillText('Le sabbie si sono fermate. Il regno e\' salvo.', VW / 2, p.y + 62);
  ctx.fillStyle = ORN.cream; ctx.font = '12px "Courier New", monospace';
  ctx.fillText('PUNTEGGO ' + Game.score, VW / 2, p.y + 90);
  ctx.fillText('TEMPO RESIDUO ' + Math.ceil(Game.timeLeft) + 's', VW / 2, p.y + 108);
  if (Math.floor(t * 2) % 2 === 0) {
    ctx.fillStyle = '#fff3b0';
    ctx.fillText('ENTER PER RIGIOCARE', VW / 2, p.y + 136);
  }
  ctx.textAlign = 'left';
}
