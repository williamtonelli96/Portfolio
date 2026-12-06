# William Tonelli – Portfolio

Concept: seguire il path, le linee, connettere.

## Navigazione
- **Home** (`index.html`): titolo + puzzle. Due linee si diramano: in orizzontale verso **Timeline**, in verticale verso **Works**.
- Scroll orizzontale, swipe o click su "Timeline" portano alla timeline. Scroll verticale, swipe o click su "Works" portano all'elenco progetti. Le frecce della tastiera funzionano allo stesso modo (fuori dal puzzle).
- **Timeline**: hover (o focus/tap) su un nodo verde fa comparire una diramazione che porta al progetto.
- **Works**: 4 box, ognuno porta alla pagina progetto in `work/`.
- Ogni pagina progetto finisce con due diramazioni: torna a Works o vai al progetto successivo (ordine: Nordic Bridge, Aurora, SCU Recensioni, M1.4.1 PNRR).

## Struttura
- `index.html`, `css/style.css`, `js/app.js` (navigazione e timeline), `js/puzzle.js` (puzzle su canvas)
- `work/*.html`, `css/case.css`, `js/case.js` – pagine progetto

## Da completare
- Link di Linkedin, Email e Resume
- `work/aurora.html` è un modello vuoto
- Immagini dei box in Works: aggiungi `style="--img:url(../assets/nome.jpg)"` al link `.card`
- Riquadri tratteggiati nelle pagine progetto

## Provarlo in locale
Apri `index.html` nel browser, oppure `python3 -m http.server` e vai su http://localhost:8000

## Pubblicarlo su GitHub Pages
Carica i file in un repository, poi Settings, Pages, "Deploy from a branch", branch `main`, cartella root.

## Transizioni tra le pagine
Le pagine progetto (`work/*.html`) vengono mostrate da `index.html` dentro due iframe e scorrono in orizzontale accanto a Works, in modo che le linee combacino (la linea di Works a destra entra nella linea "Works" del progetto, a 24vh). Il tasto Works, lo scorrimento indietro (rotellina verso l'alto in cima, scorrimento orizzontale a sinistra, swipe, Esc) e il tasto indietro del browser riportano a Works con la stessa animazione. Il progetto successivo arriva in diagonale, così la diramazione in basso incontra la linea d'ingresso della pagina dopo. Aprendo direttamente un file di `work/` le pagine funzionano anche da sole, con link normali.
