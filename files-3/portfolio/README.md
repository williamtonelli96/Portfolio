# William Tonelli – Portfolio

Frontpage: "I find solutions by connections." con un puzzle di tubi giocabile. Quando tutti gli 8 elementi sono collegati, il titolo diventa verde.

## Struttura
- `index.html` – pagina
- `css/style.css` – stile
- `js/puzzle.js` – logica del puzzle (canvas, nessuna dipendenza)
- `work/nordic-bridge.html`, `css/case.css`, `js/case.js` – pagina case study (modello per gli altri progetti)

## Da completare
- Link di Linkedin, Email e Resume in `index.html`
- Foto del profilo: sostituisci l'avatar "WT" nel dock con `<img src="assets/profile.jpg" alt="">`
- Pagine `#works`, `#quests`, `#profile`

## Provarlo in locale
Apri `index.html` nel browser, oppure: `python3 -m http.server` e vai su http://localhost:8000

## Pubblicarlo su GitHub Pages
1. Crea un repository su GitHub e carica questi file (`git init`, `git add .`, `git commit`, `git push`).
2. Nel repository: Settings, Pages, Source "Deploy from a branch", branch `main`, cartella `/ (root)`.
3. Dopo qualche minuto il sito è online su `https://<utente>.github.io/<repo>/`.
