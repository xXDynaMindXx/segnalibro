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

## Ricerca dei fumetti (facoltativa)

Il Grand Comics Database non risponde alle pagine web. `ponte/worker.js` fa da passaggio e gira gratis su Cloudflare Workers:

1. Su [dash.cloudflare.com](https://dash.cloudflare.com) crea un Worker partendo dall'esempio più semplice.
2. Apri il suo codice, sostituiscilo con quello di `ponte/worker.js` e pubblica.
3. Copia l'indirizzo che finisce con `workers.dev` in Segnalibro, Impostazioni, Ricerca dei fumetti.

Senza account il Grand Comics Database accetta circa 30 richieste all'ora. Con un account gratuito su [comics.org](https://www.comics.org) sono 2.000 al giorno: nome e password si mettono nel Worker come segreti `GCD_UTENTE` e `GCD_PASSWORD`, mai qui.

## Fonti e licenze

- `elenco.json` deriva da [anime-offline-database](https://github.com/cedya77/anime-offline-database) e [Fribb/anime-lists](https://github.com/Fribb/anime-lists) ed è sotto [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Film, serie TV e trame: [TheTVDB](https://thetvdb.com). Manga: [MangaBaka](https://mangabaka.org). Fumetti: [Grand Comics Database](https://www.comics.org), CC BY-SA 4.0.
- Caratteri [Barlow](https://github.com/jpt/barlow), SIL Open Font License 1.1.
