'use strict';
/* ============================================================================
   LEVELS — legenda della mappa + 3 livelli.
   Ogni riga e' costruita con row(LARGHEZZA, [colInizio, colFine, carattere])
   cosi' le colonne sono sempre esatte (niente conteggio di punti).

   LEGENDA
     .  vuoto            #  pietra        o  pavimento che cede
     G  cancello (gruppo 1)  H (2)  J (3)   -> ALTO 2 TILE: si scrive solo
                                              sulla riga in basso
     L  leva (gruppo 1)      K (2)  I (3)
     P  piastra (gruppo 1)   Q (2)  U (3)   -> apre il cancello dello stesso
                                              gruppo, in modo definitivo
     B  blocco spingibile
     X  uscita           C  punto di salvataggio    h  calice (vita + tempo)
     d  lancia dardi ->  q  <- dardi               f  getto di fiamma
     z  punte a pressione (letali)
     T  torcia (arredo)  @  partenza
     g  guardia          k  scheletro     s  serpente     r  ratto

   FISICA (vedi core.js): salto 3 tile in alto, ~4 tile in lungo da corsa,
   sponda afferrabile se il bordo e' entro ~4 tile dai piedi.
   ============================================================================ */

/** Costruisce una riga di `w` caratteri applicando degli span in ordine. */
function row(w) {
  const a = new Array(w).fill('.');
  for (let i = 1; i < arguments.length; i++) {
    const sp = arguments[i];
    const ch = sp[2];
    for (let c = sp[0]; c <= sp[1]; c++) if (c >= 0 && c < w) a[c] = ch;
  }
  return a.join('');
}

/* ------------------------------------------------------------------ */
/* Note di progetto: il principe salta ~3 tile in alto e ~4 in lungo.  */
/* Una sponda e' afferrabile se il suo bordo e' al massimo 4 tile sopra */
/* i piedi; le salite qui sotto sono sempre da 2 o 3 tile.              */
/* ------------------------------------------------------------------ */

/* LIVELLO 1 - Il Cortile del Tempio                                   */
/* Salita a gradoni A(r10) -> B(r8) -> C(r6); la leva in B apre il      */
/* cancello. I gradoni sono adiacenti: si risale di 2 tile per volta.    */
const LEVEL1 = {
  name: 'IL CORTILE DEL TEMPIO',
  time: 150,
  outdoor: true,
  rows: [
    row(64, [30, 30, '#']),
    row(64, [30, 30, '#']),
    row(64, [30, 30, '#']),
    row(64, [30, 30, '#']),
    row(64, [30, 30, '#']),
    row(64, [24, 24, 'h'], [30, 30, '#']),
    row(64, [23, 26, '#'], [30, 30, '#']),
    row(64, [20, 20, 'L'], [23, 26, '#'], [30, 30, '#']),
    row(64, [18, 21, '#'], [30, 30, '#']),
    row(64, [29, 29, 'T'], [30, 30, '#']),
    row(64, [12, 13, 'o'], [14, 17, '#']),
    row(64, [2, 2, '@'], [8, 8, 'T'], [27, 27, 'C'], [30, 30, 'G'],
      [44, 44, 'z'], [52, 52, 'g'], [56, 56, 'T'], [58, 58, 'X']),
    row(64, [0, 63, '#']),
    row(64, [0, 63, '#']),
  ],
};

/* LIVELLO 2 - Il Corridoio delle Lance                                */
/* Blocco -> piastra -> cancello; fossato, dardi, fiamme.                */
const LEVEL2 = {
  name: 'IL CORRIDOIO DELLE LANCE',
  time: 170,
  outdoor: false,
  rows: [
    row(72, [48, 48, '#']),
    row(72, [48, 48, '#']),
    row(72, [48, 48, '#']),
    row(72, [48, 48, '#']),
    row(72, [48, 48, '#']),
    row(72, [33, 33, 'r'], [34, 34, 'h'], [48, 48, '#']),
    row(72, [32, 35, '#'], [48, 48, '#']),
    row(72, [48, 48, '#']),
    row(72, [48, 48, '#']),
    row(72, [26, 29, '#'], [28, 28, 's'], [48, 48, '#']),
    row(72, [30, 30, 'T']),
    row(72, [2, 2, '@'], [5, 5, 'T'], [7, 7, 'C'], [13, 13, 'B'], [17, 17, 'P'],
      [24, 24, 'z'], [36, 36, 'q'], [41, 41, 'k'], [48, 48, 'G'], [52, 52, 'C'],
      [56, 56, 'z'], [60, 60, 'f'], [64, 64, 'g'], [70, 70, 'X']),
    row(72, [0, 71, '#'], [20, 21, '.']),
    row(72, [0, 71, '#'], [20, 21, '.']),
  ],
};

/* LIVELLO 3 - La Torre del Visir                                      */
/* Blocco -> piastra -> cancello; poi la scala delle quattro balconate.  */
const LEVEL3 = {
  name: 'LA TORRE DEL VISIR',
  time: 190,
  outdoor: false,
  rows: [
    row(44, [20, 20, '#']),
    row(44, [20, 20, '#']),
    row(44, [20, 20, '#']),
    row(44, [20, 20, '#']),
    row(44, [20, 20, '#'], [34, 34, 'X']),
    row(44, [20, 20, '#'], [33, 35, '#']),
    row(44, [20, 20, '#'], [31, 31, 'k'], [33, 35, '#']),
    row(44, [20, 20, '#'], [30, 32, '#']),
    row(44, [20, 20, '#'], [28, 28, 'h'], [30, 32, '#']),
    row(44, [20, 20, '#'], [27, 29, '#']),
    row(44, [27, 29, '#']),
    row(44, [1, 1, '@'], [4, 4, 'B'], [8, 8, 'T'], [11, 11, 'P'], [14, 14, 'C'], [17, 17, 'g'],
      [20, 20, 'G'], [22, 22, 'z'], [23, 23, 'C'], [24, 26, '#'], [38, 38, 'T']),
    row(44, [0, 43, '#']),
    row(44, [0, 43, '#']),
  ],
};

const LEVELS = [LEVEL1, LEVEL2, LEVEL3];

/* ============================ PARSER ============================ */
const ENTITY_CHARS = new Set(['@', 'X', 'C', 'h', 'B', 'L', 'K', 'I', 'P', 'Q', 'U',
  'd', 'q', 'f', 'z', 'T', 'g', 'k', 's', 'r']);

function resetWorld() {
  world.outdoor = false;
  world.blocks = []; world.plates = []; world.levers = []; world.gates = {};
  world.spikes = []; world.softs = []; world.darts = []; world.fires = [];
  world.torches = []; world.projectiles = []; world.pickups = [];
  world.checkpoints = []; world.enemies = []; world.exit = null;
  world.fx.parts.length = 0; world.fx.shake = 0; world.fx.flash = 0;
}

function loadLevel(idx) {
  const def = LEVELS[idx];
  resetWorld();
  world.name = def.name;
  world.time = def.time;
  world.outdoor = !!def.outdoor;
  const rows = def.rows;
  world.h = rows.length;
  world.w = rows[0].length;
  for (const r of rows) if (r.length !== world.w) throw new Error('Riga di lunghezza errata: ' + r.length);
  world.grid = rows.map(r => r.split(''));
  world.gateId = rows.map(r => new Array(r.length).fill(0));

  for (let r = 0; r < world.h; r++) {
    for (let c = 0; c < world.w; c++) {
      const ch = world.grid[r][c];
      if (!ch || ch === '.') continue;
      if (GATE_CHARS.has(ch)) {
        const id = GATE_GROUP[ch];
        if (!world.gates[id]) {
          world.gates[id] = {
            open: false, anim: 0, x: c * TILE, y: (r - 1) * TILE,
            w: TILE, h: TILE * 2, r0: r,
          };
          /* il cancello e' alto 2 tile: riempie la tile soprastante */
          if (r > 0 && world.grid[r - 1][c] === '.') {
            world.grid[r - 1][c] = ch;
            world.gateId[r - 1][c] = id;
          }
        }
        world.gateId[r][c] = id;
        continue;
      }
      if (ch === 'o') { world.softs.push({ c, r, t: 0, state: 0, shake: 0 }); continue; }
      if (SPIKE_CHARS.has(ch)) continue;
      if (!ENTITY_CHARS.has(ch)) continue;
      // l'entita' esce dalla griglia
      world.grid[r][c] = '.';
      const px = c * TILE, py = r * TILE;
      switch (ch) {
        case '@': world.start = [c, r]; break;
        case 'X': world.exit = { x: px, y: py - TILE, w: TILE, h: TILE * 2, t: 0 }; break;
        case 'C': world.checkpoints.push({ c, r, x: px + 8, y: py, on: false, t: 0 }); break;
        case 'h': world.pickups.push({ kind: 'chalice', x: px + 8, y: py + 8, t: rnd() * 6, taken: false }); break;
        case 'B': world.blocks.push({
          x: px, y: py, w: TILE, h: TILE, vx: 0, vy: 0, grounded: false, dead: false,
          spawnX: px, spawnY: py,
        }); break;
        case 'L': case 'K': case 'I':
          world.levers.push({ id: LEVER_GROUP[ch], x: px + 4, y: py + 2, on: false, t: 0 }); break;
        case 'P': case 'Q': case 'U':
          world.plates.push({ id: PLATE_GROUP[ch], x: px, y: py + 10, w: TILE, h: 6, held: 0, on: false }); break;
        case 'd': world.darts.push({ x: px + 8, y: py - 6, dir: 1, t: rr(0.4, 1.6), warn: 0 }); break;
        case 'q': world.darts.push({ x: px + 8, y: py - 6, dir: -1, t: rr(0.4, 1.6), warn: 0 }); break;
        case 'f': world.fires.push({ x: px + 2, y: py - TILE, w: 12, h: TILE * 2, t: rr(0, 2), on: false }); break;
        case 'z': world.spikes.push({ x: px + 3, y: py, w: 10, h: TILE, t: 0, up: 0 }); break;
        case 'T': world.torches.push({ x: px + 8, y: py + 6, t: rr(0, 6) }); break;
        case 'g': world.enemies.push(makeEnemy('guard', px, py)); break;
        case 'k': world.enemies.push(makeEnemy('skeleton', px, py)); break;
        case 's': world.enemies.push(makeEnemy('snake', px, py)); break;
        case 'r': world.enemies.push(makeEnemy('rat', px, py)); break;
      }
    }
  }
  if (!world.exit) throw new Error('livello senza uscita');
  if (!world.start) throw new Error('livello senza partenza');
}
