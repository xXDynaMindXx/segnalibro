// Riduce anime-offline-database (ODbL) all'elenco che serve all'app, e aggiunge il collegamento a TheTVDB.
// Uso: node strumenti/elenco.mjs anime.json fribb.json cartella-di-uscita
import fs from 'node:fs'
const [, , fA, fF, out] = process.argv
const db = JSON.parse(fs.readFileSync(fA, 'utf8')), A = db.data
if (!Array.isArray(A) || A.length < 30000) throw new Error('Elenco anime incompleto: ' + A?.length)

export const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’´`.]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()
const slug = s => norm(s).replace(/ /g, '-')
const GEN = { Azione: ['action'], Avventura: ['adventure'], Commedia: ['comedy'], Drammatico: ['drama'], Fantasy: ['fantasy'], Fantascienza: ['sci-fi', 'sci fi', 'science fiction', 'science-fiction'], Romantico: ['romance'], 'Vita quotidiana': ['slice of life'], Soprannaturale: ['supernatural'], Mistero: ['mystery'], Horror: ['horror'], Psicologico: ['psychological'], Thriller: ['thriller'], Sport: ['sports', 'sport'], Musica: ['music'], Mecha: ['mecha'], Storico: ['historical'], Scuola: ['school', 'school life'], Isekai: ['isekai'] }
const G = Object.keys(GEN), TIPI = ['TV', 'MOVIE', 'OVA', 'ONA', 'SPECIAL', 'UNKNOWN'], STATI = ['FINISHED', 'ONGOING', 'UPCOMING', 'UNKNOWN']
const id = (x, re) => { for (const s of x.sources) { const m = s.match(re); if (m) return m[1] } }
const MAL = /myanimelist\.net\/anime\/(\d+)/, ANI = /anidb\.net\/anime\/(\d+)/, AP = /anime-planet\.com\/anime\/([^/?#]+)/

const fr = new Map()
for (const x of JSON.parse(fs.readFileSync(fF, 'utf8'))) { if (x.mal_id) fr.set('m' + x.mal_id, x); if (x.anidb_id) fr.set('d' + x.anidb_id, x) }

const bello = l => l.find(t => /[a-z]/.test(t) && /[A-Z]/.test(t) && !/[A-Z]{5,}/.test(t)) || l.find(t => /[a-z]/.test(t) && /[A-Z]/.test(t)) || l[0]
const titolone = s => s.split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ')
// il titolo inglese e' quello che corrisponde all'indirizzo su Anime-Planet, che usa i nomi inglesi
function inglese(x) {
  const s = id(x, AP); if (!s) return x.title
  const c = [x.title, ...x.synonyms].filter(t => slug(t) === s)
  if (c.length) return bello(c)
  return x.sources.length >= 8 && !/\d/.test(s) ? titolone(s) : x.title
}
const tieni = A.filter(x => !x.tags.includes('hentai'))
const pos = new Map(); tieni.forEach((x, i) => x.sources.forEach(s => pos.set(s, i)))
const visti = new Set(), ids = tieni.map((x, i) => {
  const mal = id(x, MAL), ad = id(x, ANI); let k = mal ? 'm' + mal : ad ? 'd' + ad : 'u' + x.sources[0].replace(/^https?:\/\//, '')
  if (visti.has(k)) k += '~' + i; visti.add(k); return k
})
const righe = tieni.map((x, i) => {
  const mal = id(x, MAL), ad = id(x, ANI), t = inglese(x), o = x.title
  const latini = s => !/[^\u0000-\u024f\u1e00-\u1eff\u2000-\u2bff\u3000-\u303f\uff00-\uffef]/.test(s)
  const nt = norm(t), no = norm(o), alt = [...new Set(x.synonyms.filter(latini).map(norm))].filter(s => s.length > 1 && s !== nt && s !== no)
  const f = fr.get('m' + mal) || fr.get('d' + ad)
  const tv = f?.tvdb_id || 0, st = f?.season?.tvdb ?? 1
  const pic = /anilist\.co/.test(x.picture) || /no_?pic|default|apple-touch/i.test(x.picture) ? '' : x.picture.replace('https://cdn.myanimelist.net/images/anime/', '~')
  const g = G.reduce((m, n, j) => GEN[n].some(w => x.tags.includes(w)) ? m | 1 << j : m, 0)
  const rel = [...new Set(x.relatedAnime.map(s => pos.get(s)).filter(j => j !== undefined && j !== i))].slice(0, 24).map(j => ids[j])
  const pop = Math.min(9, x.sources.length - 1) + (x.score ? Math.round(x.score.arithmeticMean) : 0)
  return [ids[i], t, o === t ? 0 : o, x.animeSeason.year || 0, TIPI.indexOf(x.type), x.episodes || 0, STATI.indexOf(x.status), pic, x.duration ? Math.max(1, Math.round(x.duration.value / 60)) : 0, tv, tv ? st : 0, 0, g, pop, rel, alt.join('|')]
})
// una riga per anime: così ogni aggiornamento cambia poche righe e il repository resta piccolo
const testa = JSON.stringify({ v: db.lastUpdate, licenza: 'ODbL 1.0 https://opendatacommons.org/licenses/odbl/1-0/', fonte: 'https://github.com/cedya77/anime-offline-database, https://github.com/Fribb/anime-lists', generi: G })
fs.writeFileSync(out + '/elenco.json', testa.slice(0, -1) + ',"a":[\n' + righe.map(r => JSON.stringify(r)).join(',\n') + '\n]}\n')
const v = out + '/versione.json', p = fs.existsSync(v) ? JSON.parse(fs.readFileSync(v, 'utf8')) : {}
fs.writeFileSync(v, JSON.stringify({ ...p, elenco: db.lastUpdate }) + '\n')
console.log(righe.length, 'anime,', righe.filter(r => r[9]).length, 'collegati a TheTVDB, del', db.lastUpdate)
