# Prince of Persia — Le Sabbie del Tempo

**[▶ Giocali su GitHub Pages](https://frotman.github.io/prince-of-persia-redux/)**

Platform d'azione in stile *Prince of Persia* classico, scritto in JavaScript puro
su canvas. Nessuna immagine esterna: tutta la grafica e l'audio sono procedurali.

![Title screen](docs/screenshots/title.png)

## Grafica

Tutto e' disegnato a runtime con primitive canvas, senza asset. Il livello visivo
e' ispirato alle cornici dell'originale (blu oltremare, rosso lacca, oro):

- **cornice persiana** (`ornateFrame`): banda a motivi alternati - celle blu con
  stella a quattro punte e celle rosse con rombo - piu' angoli d'oro. Unica
  funzione usata da title, pausa, game over e vittoria.
- **arco a sesto acuto** (`pointedArch`): finestra della title screen con la
  sagoma del palazzo del sultano (cupole e minareti) e, nei corridoi, nicchie
  a sesto acuto con paraste e luce calda.
- **muratura vera** (`drawStone`/`drawBrick`): filari sfalsati con malta, bisello
  chiaro in alto a sinistra, ombra in basso a destra e variante deterministica
  per tile (nessun flicking).
- **fondale esterno stratificato**: cielo a quattro fermate, fascia lattea, luna
  con alone e crateri, skyline di cupole in lontananza, piramidi, dune con
  filetto di luce sulla cresta - il tutto con parallasse a velocita' diverse.
- **cancello in ferro** con barre bisellate e traverse rivettate, che sparisce
  verso l'alto su due tile.
- **HUD ornata**: filetto d'oro con dentini, nome del capitolo tra due rombi,
  clessidra con sabbia che scorre, barra del tempo e punteggio incorniciati.
- **ombre di contatto** sotto il principe e i nemici: i personaggi appoggiano
  davvero a terra.

## Le tre ambientazioni

| | |
|---|---|
| ![Capitolo 1](docs/screenshots/livello-1-cortile.png) | **1. IL CORTILE DEL TEMPIO** — cortile esterno, bordi e risalite, la leva che apre il cancello. |
| ![Capitolo 2](docs/screenshots/livello-2.png) | **2. IL CORRIDOIO DELLE LANCE** — dardi, fuoco, fossato, blocco da spingere sulla piastra. |
| ![Capitolo 3](docs/screenshots/livello-3.png) | **3. LA TORRE DEL VISIR** — guardia, cancello, scalata a ripiani fino all'uscita. |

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
| `title` | cornice ornata con finestra a sesto acuto sul palazzo, titolo, sottotitolo, legenda comandi, `ENTER` |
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

Ultimo esito: **35 pass, 0 fail**.

La stessa suite gira su CI a ogni push su `main` e su ogni pull request
(`.github/workflows/test.yml`).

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
docs/screenshots/  schermate del README
```

## Colophon

Gioco scritto interamente da agente AI: modello **halogen-qwen3.8-flash-next**
su **bosgame**, con **AI Toolbox Cockpit**.

## Nota

Omaggio non commerciale al platform a cui si ispira: nessun asset, sprite,
livello o musica dell'originale e' stato usato o copiato. Grafica disegnata
interamente a runtime con primitive di canvas, audio sintetizzato con WebAudio.
Nessuna affiliazione con i detentori del marchio.
