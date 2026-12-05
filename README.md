# Prince of Persia — Le Sabbie del Tempo

Platform d'azione in stile *Prince of Persia* classico, scritto in JavaScript puro
su canvas. Nessuna immagine esterna: tutta la grafica e l'audio sono procedurali.

## Avvio

Essendo moduli ES caricati come script classici, basta un server statico:

```bash
cd prince-of-persia-redux
python3 -m http.server 8080
# poi aprire http://127.0.0.1:8080/index.html
```

Opzioni rapide nell'URL (hash):

| hash | effetto |
|---|---|
| `#autostart` | entra subito in gioco, salta la title screen |
| `#level=2` | parte dal capitolo 2 (1-3) |
| `#pos=120,160` | posiziona il principe in coordinate mondo |

## Schermate

Quattro stati veri e propri (`Game.screen`) piu' due overlay:

| stato | contenuto |
|---|---|
| `title` | cornice a arco, titolo, sottotitolo, legenda comandi, `ENTER` |
| `play` | il capitolo in corso + HUD (cuori, vite, nome, punteggio, clessidra) |
| `gameover` | titolo variabile per causa + causa + punteggio + `ENTER` |
| `win` | "LA PRINCIPESSA E' TUA", capitolo, punteggio, tempo residuo |
| overlay `banner` | "CAPITOLO n — nome" per 1,8s all'inizio del capitolo |
| overlay `paused` | "PAUSA" + legenda comandi completa (utile rileggerla a meta' livello) |

La legenda comandi e' unica (`CONTROLS` in `src/render.js`) e viene disegnata
sia in title sia in pausa: niente tasti documentati a meta'.

## Comandi

| tasto | azione |
|---|---|
| ← → (o A/D) | muoviti |
| Shift | corri |
| Spazio (o Z) | salta |
| ↓ (o S) | bordino / carponi |
| ↑ (o W) | risali il bordo, tira la leva |
| X (o J) | attacca — da fermo = parata |
| P | pausa |
| M | audio on/off |

Da fermi, `X` alza la sciabola e para i colpi delle guardie.
In aria non c'è controllo direzionale significativo: l'arco del salto e' fisso,
come nell'originale.

## Meccaniche

- **Salto ad arco fisso**: ~3 blocchi in alto, ~4 in avanti di corsa.
- **Aggrapparsi ai bordi**: in aria verso il muro, il principe si appende.
- **Risali / scendi**: `↑` dal bordo, `↓` per calarsi, appoggiandosi al muro.
- **Niente wall-jump**: i muri non si possono rimbalzare.
- **Spinta dei blocchi**, **leve**, **piastre a pressione**, **cancelli a 2 blocchi**.
- **Pavimenti che cedono**, **punte a pressione**, **dardi**, **getti di fuoco**.
- **Guardie con attacchi telegrafati**: para e colpisci, o schiva.
- **Checkpoint e vite**, **punteggio**, **clessidra** (tempo limite per capitolo).

## Livelli

1. `IL CORTILE DEL TEMPIO` — cortile esterno, bordi e leva per il cancello.
2. `IL CORRIDOIO DELLE LANCE` — dardi, fuoco, buco, blocco su piastra.
3. `LA TORRE DEL VISIR` — guardia, scalata a ripiani, uscita in cima.

## Test automatici

La suite gira in Node senza canvas (engine in una `vm`), e verifica
collisioni, arco del salto, bordo/risalita, combattimento, trappole,
morte/respawn e il completamento dei tre livelli con un bot.

```bash
node tests/sim.js
```

Ultimo esito: **31 pass, 0 fail**.

## Struttura

```
index.html      markup, canvas, touch pad
style.css       scalatura pixel-perfect, scanline, pad touch
src/core.js     costanti, input, audio, collisioni, particelle
src/levels.js   legenda, builder a righe, i 3 capitoli
src/player.js   macchina a stati del principe
src/enemies.js  guardie, scheletri, serpenti, ratti
src/traps.js    cancelli, leve, piastre, blocchi, punte, dardi, fuoco
src/render.js   renderer pixel-art procedurale + HUD e schermate
src/main.js     stato di gioco, loop a passo fisso, camera, API di test
tests/sim.js    suite headless
```
