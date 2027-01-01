# Segnalibro

App web per telefono che tiene il segno di anime, manga, film, serie TV e fumetti.
Si apre da https://xxdynamindxx.github.io/segnalibro/ e si aggiunge alla schermata Home.

Qui c'è solo l'app vuota. Liste, voti, note e chiavi restano sul telefono di chi la usa. **In questo repository non vanno mai messe chiavi né dati personali.**

## Com'è fatta

- `src/` il codice: `dati.js` (salvataggio, copia), `fonti.js` (ricerche), `app.js` (schermate), `stile.css`, `sw.js` (uso senza rete)
- `index.html`, `sw.js` e `versione.json` si generano: `node strumenti/costruisci.mjs 1.3.2`. Il numero va aumentato a ogni modifica, altrimenti i telefoni non avvisano dell'aggiornamento.
- `elenco.json` è l'elenco degli anime ridotto. Lo rinnova ogni lunedì `.github/workflows/elenco.yml`.
- `prove/`: `PW=/percorso/di/playwright node prove/uso.cjs` e `node prove/solide.cjs`

L'indirizzo non va cambiato: con un indirizzo nuovo l'app riparte vuota.

## Ricerca dei fumetti

Il Grand Comics Database non risponde alle pagine web. `ponte/worker.js` fa da passaggio e gira gratis su Cloudflare Workers.

1. Crea un account gratuito su [comics.org](https://www.comics.org/accounts/register/).
2. Su [dash.cloudflare.com](https://dash.cloudflare.com) crea un Worker, sostituisci il suo codice con quello di `ponte/worker.js` e pubblica.
3. Nelle impostazioni del Worker aggiungi tre segreti: `GCD_EMAIL`, `GCD_PASSWORD` e `CODICE`, inventato, di almeno 12 caratteri. Mai qui.
4. Apri l'indirizzo che finisce con `workers.dev`: deve dire `"pronto":true`.
5. Scrivi quell'indirizzo in `PONTE`, in `src/fonti.js`. Se è vuoto, i fumetti si aggiungono solo a mano.

Il codice si scrive una volta nelle impostazioni dell'app. Senza, il Worker rifiuta prima di contattare il sito dei fumetti.

Si usa la versione 2 del servizio ([descrizione](https://www.comics.org/api/v2/schema/)), ancora in sviluppo: con l'account accetta 2.000 richieste al giorno. Ogni ricerca ne usa 2, più una per ogni anteprima (al massimo 12, tre alla volta), e parte solo dal filtro Fumetti. Dopo una quarantina di richieste ravvicinate il sito si ferma per qualche minuto: per questo le anteprime rallentano da sole. Le copertine passano dal Worker perché il sito rifiuta le immagini mostrate da altre pagine.

## Fonti e licenze

- `elenco.json` deriva da [anime-offline-database](https://github.com/cedya77/anime-offline-database) e [Fribb/anime-lists](https://github.com/Fribb/anime-lists) ed è sotto [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- Film, serie TV e trame: [TheTVDB](https://thetvdb.com). Manga: [MangaBaka](https://mangabaka.org), CC BY-NC-SA 4.0. Fumetti: [Grand Comics Database](https://www.comics.org), CC BY-SA 4.0.
- Le copertine restano dei rispettivi editori e autori: qui non ce n'è nessuna. Uso personale e senza guadagno.
- Caratteri [Barlow](https://github.com/jpt/barlow), SIL Open Font License 1.1.
