# Segnalibro

App web per telefono che tiene il segno di anime, manga, film, serie TV e fumetti.
Si apre da https://xxdynamindxx.github.io/segnalibro/ e si aggiunge alla schermata Home.

Qui c'è solo l'app vuota. Liste, voti, note e chiavi restano sul telefono di chi la usa. **In questo repository non vanno mai messe chiavi né dati personali.**

## Com'è fatta

- `src/` il codice: `dati.js` (salvataggio, copia), `fonti.js` (ricerche), `app.js` (schermate), `stile.css`, `sw.js` (uso senza rete)
- `index.html`, `sw.js` e `versione.json` si generano: `node strumenti/costruisci.mjs 1.0.1`. Il numero va aumentato a ogni modifica, altrimenti i telefoni non avvisano dell'aggiornamento.
- `elenco.json` è l'elenco degli anime ridotto. Lo rinnova ogni lunedì `.github/workflows/elenco.yml`.
- `prove/`: `PW=/percorso/di/playwright node prove/uso.cjs` e `node prove/solide.cjs`

L'indirizzo non va cambiato: con un indirizzo nuovo l'app riparte vuota.

## Fonti e licenze

- `elenco.json` deriva da [anime-offline-database](https://github.com/cedya77/anime-offline-database) e [Fribb/anime-lists](https://github.com/Fribb/anime-lists) ed è sotto [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Film, serie TV e trame: [TheTVDB](https://thetvdb.com). Manga: [MangaBaka](https://mangabaka.org). I fumetti si aggiungono a mano.
- Caratteri [Barlow](https://github.com/jpt/barlow), SIL Open Font License 1.1.
