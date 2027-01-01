// ---------- fonti: elenco anime (nell'app), TheTVDB, MangaBaka, Grand Comics Database (col ponte)
class Errore extends Error { constructor(tipo, m) { super(m || tipo); this.tipo = tipo } }
async function prendi(u, o = {}) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), o.attesa || 15000)
  o.signal?.addEventListener('abort', () => c.abort())
  let r
  try { r = await fetch(u, { ...o, signal: c.signal }) } catch (e) { if (o.signal?.aborted) throw new Errore('fermata'); throw new Errore('rete') } finally { clearTimeout(t) }
  if (r.status === 429) throw new Errore('troppe'); if (r.status === 401) throw new Errore('chiave'); if (r.status === 404) throw new Errore('manca')
  if (!r.ok) throw new Errore('fonte', String(r.status))
  try { return await r.json() } catch { throw new Errore(o.signal?.aborted ? 'fermata' : 'fonte') }
}

// ---- anime
let EL = null, caricaEl = null
function elenco() {
  return EL ? Promise.resolve(EL) : caricaEl ||= (async () => {
    let v = ''; try { v = (await prendi('versione.json', { cache: 'no-cache', attesa: 5000 })).elenco || '' } catch { }
    const j = await prendi('elenco.json' + (v ? '?v=' + v : ''), { attesa: 90000 })
    j.n = j.a.map(r => '|' + norm(r[1]) + '|' + (r[2] ? norm(r[2]) + '|' : '') + r[15] + '|')
    j.pos = new Map(j.a.map((r, i) => [r[0], i]))
    return EL = j
  })().catch(e => { caricaEl = null; throw e })
}
const FORMA = ['', 'film', 'OVA', 'ONA', 'speciale', '']
function daElenco(i) {
  const r = EL.a[i], film = r[4] === 1 && r[5] <= 1, eps = r[5], incerto = r[6] === 1 && eps > 52
  const x = { id: 'a' + r[0], k: 'anime', t: r[1], y: r[3], n: incerto ? 0 : eps, s: '', p: 0, v: 0, q: '', gen: EL.generi.filter((_, j) => r[12] >> j & 1) }
  if (r[2]) x.o = r[2]; if (film) { x.film = 1; x.n = 1 } if (FORMA[r[4]]) x.forma = FORMA[r[4]]
  if (r[7]) x.c = r[7][0] === '~' ? 'https://cdn.myanimelist.net/images/anime/' + r[7].slice(1) : r[7]
  if (r[8]) x.dur = r[8]; if (r[9]) x.tv = [r[9], incerto && r[10] === 1 ? -1 : r[10], r[11]]; if (incerto) x.us = eps; if (r[6] === 2) x.att = 1; if (r[6]) x.cont = 1
  return x
}
const TIPO_P = [7, 5, 1, 2, -4, -6]
function punti(s, q, parole, r) {
  let p = s.includes('|' + q + '|') ? 100 : s.startsWith('|' + q + ' ') ? 72 : s.includes('|' + q + ' ') ? 64 : s.includes('|' + q) ? 56 : (' ' + s.replace(/\|/g, ' ')).includes(' ' + q) ? 42 : 0
  if (!p) { for (const w of parole) if (!s.includes(w)) return 0; p = parole.every(w => s.includes('|' + w) || s.includes(' ' + w)) ? 28 : 10 }
  return p + r[13] * 1.6 + TIPO_P[r[4]]
}
async function cercaAnime(q) {
  const e = await elenco(), k = norm(q); if (!k) return []
  const w = k.split(' '), l = []
  for (let i = 0; i < e.a.length; i++) { const p = punti(e.n[i], k, w, e.a[i]); if (p) l.push([p, i]) }
  if (!l.length && k.length > 3) for (let i = 0; i < e.a.length; i++) { if (e.a[i][13] < 9) continue; const p = simile(e.n[i], k); if (p > .5) l.push([p * 100 + e.a[i][13], i]) }
  return l.sort((a, b) => b[0] - a[0] || e.a[a[1]][3] - e.a[b[1]][3]).slice(0, 36).map(a => daElenco(a[1]))
}
// nome scritto male: confronta a coppie di lettere con l'inizio di ogni titolo
function coppie(s) { const r = new Map(); for (let i = 0; i < s.length - 1; i++) { const c = s.slice(i, i + 2); r.set(c, (r.get(c) || 0) + 1) } return r }
function simile(s, k) {
  const a = coppie(k); let m = 0
  for (const t of s.split('|')) { if (t.length < 3) continue; const u = t.slice(0, k.length + 1); let c = 0; for (const [b, n] of coppie(u)) c += Math.min(n, a.get(b) || 0); m = Math.max(m, 2 * c / (k.length + u.length - 2)) }
  return m
}
async function collegatiAnime(x) {
  const e = await elenco(), i = e.pos.get(x.id.slice(1)); if (i === undefined) return []
  const g = j => e.a[j][4] < 2 ? 0 : e.a[j][4] < 4 ? 1 : 2
  return e.a[i][14].map(k => e.pos.get(k)).filter(j => j !== undefined).sort((a, b) => g(a) - g(b) || (e.a[a][3] || 9999) - (e.a[b][3] || 9999)).map(daElenco)
}

// ---- TheTVDB
const TV = 'https://api4.thetvdb.com/v4'
async function entra(chiave) {
  const r = await prendi(TV + '/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ apikey: chiave }) })
  const g = r?.data?.token; if (!g) throw new Errore('chiave'); return g
}
let entrata = null
async function tv(p, signal) {
  if (!M.chiave) throw new Errore('senza')
  for (let giro = 0; ; giro++) {
    if (!M.gettone) { entrata ||= entra(M.chiave).then(g => { M.gettone = g; return salvaMeta() }).finally(() => entrata = null); await entrata }
    try { return await prendi(TV + p, { headers: { Authorization: 'Bearer ' + M.gettone }, signal }) } catch (e) { if (e.tipo !== 'chiave' || giro) throw e; M.gettone = '' }
  }
}
const GENT = { Action: 'Azione', Adventure: 'Avventura', Comedy: 'Commedia', Drama: 'Drammatico', Fantasy: 'Fantasy', 'Science Fiction': 'Fantascienza', Romance: 'Romantico', Mystery: 'Mistero', Horror: 'Horror', Thriller: 'Thriller', Crime: 'Poliziesco', History: 'Storico', War: 'Guerra', Western: 'Western', Documentary: 'Documentario', Family: 'Famiglia', Animation: 'Animazione', Children: 'Bambini', Musical: 'Musical', Sport: 'Sport', 'Martial Arts': 'Arti marziali', Suspense: 'Suspense', 'Mini-Series': 'Miniserie', Reality: 'Reality', Anime: 'Anime' }
const imm = u => !u ? '' : /^https:\/\//.test(u) ? u : 'https://artworks.thetvdb.com' + (u[0] === '/' ? '' : '/') + u
async function cercaTv(q, signal) {
  const r = await tv('/search?limit=40&query=' + encodeURIComponent(q), signal), k = norm(q), l = []
  for (const [i, x] of (r.data || []).entries()) {
    const film = x.type === 'movie'; if (!film && x.type !== 'series') continue
    const nomi = [x.name, ...Object.values(x.translations || {}), ...(x.aliases || [])].filter(Boolean).map(norm)
    const anime = (x.genres || []).includes('Anime')
    const p = (nomi.includes(k) ? 50 : nomi.some(n => n.startsWith(k + ' ')) ? 30 : nomi.some(n => (' ' + n).includes(' ' + k)) ? 18 : 0) - i - (anime ? 40 : 0) - (x.image_url ? 0 : 12)
    const id = +(x.tvdb_id || String(x.id).replace(/\D/g, '')); if (!id) continue
    l.push([p, { id: (film ? 'f' : 't') + id, k: film ? 'film' : 'serie', t: x.translations?.eng || x.name, o: x.name, y: +x.year || 0, n: film ? 1 : 0, s: '', p: 0, v: 0, q: '', c: imm(x.image_url), mini: imm(x.thumbnail), tv: [id, film ? 0 : -2, 0], trama: x.overviews?.ita || x.overviews?.eng || x.overview || '', it: x.translations?.ita || '' }])
  }
  return l.sort((a, b) => b[0] - a[0]).map(a => a[1])
}
const serieMem = new Map()
async function serieTv(id, fresco) {
  const m = serieMem.get(id); if (m && !fresco && Date.now() - m.h < 36e5) return m.v
  const e = []; let base = null
  for (let p = 0; p < 6; p++) { const r = await tv(`/series/${id}/episodes/default?page=${p}`); base ||= r.data.series || {}; e.push(...(r.data.episodes || [])); if (!r.links?.next || !(r.data.episodes || []).length) break }
  const d = (await tv(`/series/${id}/extended?short=true`)).data
  const v = { ep: e.map(z => ({ s: z.seasonNumber, n: z.number, a: z.absoluteNumber || 0, d: z.aired || '', m: z.runtime || 0 })), finita: d.status?.name === 'Ended', dur: d.averageRuntime || 0, gen: (d.genres || []).map(g => GENT[g.name] || g.name), y: +d.year || +(d.firstAired || '').slice(0, 4) || 0, c: imm(d.image), sta: (d.seasons || []).filter(z => !z.type || z.type.type === 'official' || z.type.type === 'default' || z.type.id === 1).map(z => ({ n: z.number, c: imm(z.image) })) }
  serieMem.set(id, { h: Date.now(), v }); return v
}
const stagioni = v => [...new Set(v.ep.map(e => e.s).filter(s => s > 0))].sort((a, b) => a - b).map(s => { const l = v.ep.filter(e => e.s === s); return { s, n: l.length, y: +(l.find(e => e.d)?.d || '').slice(0, 4) || 0, ep: l } })
// x diventa una stagione (s>0) o la serie intera (s=0)
function metti(x, v, s) {
  const S = stagioni(v), l = s ? S.find(z => z.s === s)?.ep || [] : S.flatMap(z => z.ep), o = giorno()
  const ult = l.reduce((m, e) => e.d > m ? e.d : m, ''), vecchia = ult && ult < o && giorniDa(ult) > 45
  const certa = l.length > 0 && l.every(e => e.d && e.d <= o) && (v.finita || s > 0 && (S.some(z => z.s > s) || vecchia)) || v.finita && l.length > 0
  x.ep = certa ? [] : l.map(e => e.d); x.n = certa ? l.length : 0        // finita: basta il totale
  const du = l.filter(e => e.m).map(e => e.m); x.dur = du.length ? Math.round(du.reduce((a, b) => a + b, 0) / du.length) : v.dur || x.dur || 0
  x.gen = v.gen.length ? v.gen : x.gen
  x.y = (s ? S.find(z => z.s === s)?.y : v.y) || x.y; x.sm = S.filter(z => z.ep.some(e => e.d && e.d <= o)).length
  if (s && !x.mia) x.c = v.sta.find(z => z.n === s)?.c || x.c
  return x
}
async function trama(x) {
  const che = x.k === 'film' ? 'movies' : 'series'
  for (const l of ['ita', 'eng']) try { const r = await tv(`/${che}/${x.tv[0]}/translations/${l}`); if (r.data?.overview) return { trama: r.data.overview, tl: l, it: l === 'ita' ? r.data.name || '' : '' } } catch (e) { if (!['manca', 'fonte'].includes(e.tipo)) throw e }
  return {}
}
// Anime: gli episodi della sua stagione dentro la serie di TheTVDB
function epAnime(x, v) {
  delete x.ep; if (!x.cont) return        // finito: basta il totale
  const [, s, o] = x.tv; let l
  if (s === -1) l = v.ep.filter(e => e.s > 0).sort((a, b) => a.a - b.a || a.s - b.s || a.n - b.n); else if (s > 0) l = v.ep.filter(e => e.s === s && e.n > o).sort((a, b) => a.n - b.n); else return
  if (x.n) { if (l.length < x.n && !l.some(e => e.d > giorno())) { if (l.length < x.n * .8) return } l = l.length > x.n && x.n <= 30 ? l.slice(-x.n) : l.slice(0, x.n) }        // stagione divisa in due parti: quella in onda e' l'ultima
  if (l.length) x.ep = l.map(e => e.d)
}

// ---- MangaBaka
const MB = 'https://api.mangabaka.org/v1/series/'
const GENM = { action: 'Azione', adventure: 'Avventura', comedy: 'Commedia', drama: 'Drammatico', fantasy: 'Fantasy', sci_fi: 'Fantascienza', romance: 'Romantico', slice_of_life: 'Vita quotidiana', supernatural: 'Soprannaturale', mystery: 'Mistero', horror: 'Horror', psychological: 'Psicologico', thriller: 'Thriller', sports: 'Sport', music: 'Musica', mecha: 'Mecha', historical: 'Storico', school_life: 'Scuola' }
const nonUrla = t => t.length > 3 && t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s\-(:"“])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : t
function daManga(d) {
  const en = (d.titles || []).filter(t => t.language === 'en'), t = nonUrla((en.find(z => z.is_primary && z.traits?.includes('official')) || en.find(z => z.traits?.includes('official')) || {}).title || d.title), fin = d.status === 'completed' || d.status === 'cancelled'
  const cap = Math.floor(+d.total_chapters) || 0, vol = Math.floor(+d.final_volume) || 0
  const x = { id: 'm' + d.id, k: 'manga', t, y: d.year || 0, s: '', p: 0, v: 0, q: '', u: 'cap', nt: fin ? { cap, vol } : {}, us: fin ? 0 : cap, c: d.cover?.x350?.x1 || d.cover?.x250?.x2 || d.cover?.raw?.url || '', c2: d.cover?.raw?.url || '', gen: [...new Set((d.genres || []).map(g => GENM[g]).filter(Boolean))], trama: (d.description || '').replace(/<[^>]+>/g, '').trim(), tl: 'eng' }
  const o = nonUrla(d.romanized_title || d.title); if (o && norm(o) !== norm(t)) x.o = o
  if (d.type && d.type !== 'manga') x.forma = d.type === 'oel' ? 'in inglese' : d.type
  return x
}
async function cercaManga(q, signal) {
  const r = await prendi(MB + 'search?limit=30&q=' + encodeURIComponent(q), { signal }), k = norm(q)
  return (r.data || []).filter(d => d.state === 'active' && d.type !== 'novel' && d.content_rating !== 'pornographic').map((d, i) => { const x = daManga(d), n = [norm(x.t), norm(x.o || ''), ...(d.titles || []).map(t => norm(t.title))], po = d.popularity?.global?.current; return [(n.includes(k) ? 40 : n.some(z => z.startsWith(k)) ? 20 : 0) + (po ? Math.max(0, 25 - Math.log2(po) * 2) : 0) - i * .8, x] }).sort((a, b) => b[0] - a[0]).map(a => a[1])
}

// ---- Fumetti: il sito non accetta chiamate dalle pagine web, serve il ponte
const PAESI = { it: 'Italia', us: 'Stati Uniti', fr: 'Francia', gb: 'Regno Unito', es: 'Spagna', de: 'Germania', be: 'Belgio', br: 'Brasile', jp: 'Giappone', ca: 'Canada', nl: 'Paesi Bassi', ar: 'Argentina', mx: 'Messico', se: 'Svezia', dk: 'Danimarca', no: 'Norvegia', fi: 'Finlandia', pt: 'Portogallo', au: 'Australia' }
const PONTE = 'https://segnalibro.segnalibro-app.workers.dev'        // indirizzo del Worker di ponte/worker.js; vuoto = fumetti solo a mano
const attivoF = () => !!(PONTE && M.codice)
// il codice impedisce agli estranei di consumare le poche richieste concesse dal sito dei fumetti
// il sito dei fumetti si ferma per un po' oltre una quarantina di domande al minuto: qui si contano quelle dell'ultimo minuto
const domande = []; let pausaF = 0
const segna = () => { domande.push(Date.now()) }, ultime = () => { while (domande.length && Date.now() - domande[0] > 6e4) domande.shift(); return domande.length }
const daPonte = (p, o = {}) => { segna(); return prendi(PONTE + p, { attesa: 25000, ...o, headers: { 'X-Codice': o.codice || M.codice } }).catch(er => { if (er.tipo === 'troppe') pausaF = Date.now() + 12e4; if (er.tipo === 'chiave') throw new Errore('codice'); throw er }) }
const ART = /^(il|lo|la|l|i|gli|le|the|a|an|un|uno|una|les|el|los|las|der|die|das|de|het|o|os|as) /
const ordine = s => norm(String(s).replace(/['’]/g, ' ')).replace(ART, '')
const SER = new Map()
function serieF(v, signal) {
  const k = new URLSearchParams(v).toString(); if (SER.has(k)) return SER.get(k)
  const r = daPonte('/series/?' + k, { signal }).then(d => ({ tot: d.count || 0, l: d.results || [] })); SER.set(k, r); r.catch(() => SER.delete(k)); return r
}
// due domande insieme: le edizioni italiane e quelle di tutto il mondo. Il sito mette gia' prima i titoli esatti
const mondoF = async (v, signal) => (await Promise.all([serieF({ ...v, country: 'it', page_size: 100 }, signal), serieF({ ...v, page_size: 100 }, signal)])).flatMap(z => z.l)
const ALIAS = [[/\bspider ?man\b/i, 'Spider-Man'], [/\bx ?men\b/i, 'X-Men'], [/\bant ?man\b/i, 'Ant-Man'], [/\bx ?force\b/i, 'X-Force'], [/\bshe ?hulk\b/i, 'She-Hulk']]
async function cercaFumetti(q, signal) {
  if (!attivoF()) throw new Errore('codice')
  q = q.replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim(); for (const [a, b] of ALIAS) q = q.replace(a, b)
  let l = await mondoF({ search: q }, signal); if (!l.length) l = (await serieF({ name: q, page_size: 100 }, signal)).l        // name non bada agli accenti
  const w = q.split(/[\s:,.–-]+/).filter(Boolean)
  if (!l.length && w.length > 1) {        // "batman anno uno" si chiama "Batman: Anno uno"
    const v = []; for (let i = 1; i < Math.min(w.length, 4); i++) for (const s of [': ', ' - ']) v.push(w.slice(0, i).join(' ') + s + w.slice(i).join(' '))
    l = (await Promise.all([...new Set(v)].filter(t => t !== q).map(t => serieF({ search: t, page_size: 100 }, signal)))).flatMap(z => z.l)
    if (!l.length) {        // ultima prova: la parola piu' lunga, tenendo solo chi le contiene tutte
      const nn = w.map(norm), t = [...w].sort((a, b) => b.length - a.length)[0]; if (t.length > 3) l = (await mondoF({ name: t }, signal)).filter(x => { const s = norm(x.name); return nn.every(a => s.includes(a)) })
    }
  }
  const k = ordine(q), visti = new Map()
  for (const d of l) {
    const id = +d.id; if (!id || visti.has(id)) continue
    const n = d.issue_count || 0, s = ordine(d.name.replace(/\s*\[.*$/, '') || d.name), fin = !!d.year_ended
    const p = (s === k ? 45 : s.startsWith(k + ' ') ? 20 : (' ' + s).includes(' ' + k + ' ') ? 8 : 0) + ({ it: 30, us: 16, gb: 6, fr: 3, be: 3 }[d.country] || 0) + Math.min(14, 2 * Math.log2(n + 1))
    visti.set(id, [p, { id: 'g' + id, k: 'fumetti', t: d.name, y: d.year_began || 0, y2: d.year_ended || 0, n: fin ? n : 0, us: fin ? 0 : n, s: '', p: 0, v: 0, q: '', gen: [], paese: PAESI[d.country] || (d.country || '').toUpperCase(), ed: d.publisher?.name || '' }])
  }
  return [...visti.values()].sort((a, b) => b[0] - a[0] || a[1].y - b[1].y).slice(0, 60).map(a => a[1])
}
// la copertina sta negli albi: si chiede solo per i risultati che si vedono
const ALB = new Map(); let inCoda = 0
// la prima copertina di una serie, gia' scaricata. Le anteprime (con vale) vanno tre alla volta e aspettano se le domande sono troppe,
// cosi' resta sempre posto per cercare; quella di un titolo appena aggiunto passa subito
function copertinaF(x, vale) {
  const m = ALB.get(x.id); if (m) { if (!vale) m.presto = true; return m }
  const s = { presto: !vale }
  const r = (async () => {
    for (;;) {
      while (!s.r?.presto && !s.presto && (inCoda > 2 || ultime() >= 26 || Date.now() < pausaF)) { if (!vale()) throw new Errore('fermata'); await new Promise(ok => setTimeout(ok, 200)) }
      if (vale && !s.r?.presto && !vale()) throw new Errore('fermata')
      inCoda++; segna()
      try {
        const r = await fetch(PONTE + '/cop?series=' + x.id.slice(1), { headers: { 'X-Codice': M.codice }, signal: AbortSignal.timeout?.(20000) })
        if (r.status === 404) return null
        if (r.status === 429) { pausaF = Date.now() + 12e4; if (s.presto || s.r?.presto) throw new Errore('troppe'); continue }
        if (!r.ok) throw new Errore('fonte')
        const b = await r.blob(); return { b, u: URL.createObjectURL(b), c: r.headers.get('X-Copertina') || '' }
      } finally { inCoda-- }
    }
  })()
  s.r = r; ALB.set(x.id, r); r.catch(() => ALB.delete(x.id))
  if (ALB.size > 90) { const [k, v] = ALB.entries().next().value; ALB.delete(k); v.then(z => z && setTimeout(() => URL.revokeObjectURL(z.u), 5000), () => { }) }
  return r
}
const delGcd = x => x.k === 'fumetti' && /^g\d/.test(x.id)

// ---------- dettagli dopo l'aggiunta e aggiornamenti periodici. Cambia solo cio' che viene dalla fonte
async function arricchisci(x, fresco) {
  const n = {}
  if (x.k === 'manga' && /^m\d/.test(x.id)) { const d = daManga((await prendi(MB + x.id.slice(1))).data); Object.assign(n, { nt: d.nt, us: d.us, gen: d.gen, trama: d.trama, tl: d.tl, c: d.c, c2: d.c2 }) }
  else if (delGcd(x) && attivoF()) {
    if (!x.c) { const c = await copertinaF(x); if (c?.c) n.c = c.c }
    if (fresco) { const d = await daPonte(`/series/${x.id.slice(1)}/`), q = d.issue_count || 0; n.n = d.year_ended ? q : 0; n.us = d.year_ended ? 0 : q; n.y2 = d.year_ended || 0 }
  }
  else if (x.tv && M.chiave) {
    if (!x.trama || x.tl === 'eng' || x.k !== 'anime' && !x.tl) Object.assign(n, await trama(x))
    if (x.k === 'film') { const d = (await tv(`/movies/${x.tv[0]}/extended?short=true`)).data; if (d.runtime) n.dur = d.runtime; n.gen = (d.genres || []).map(g => GENT[g.name] || g.name); if (d.first_release?.date) n.esce = d.first_release.date.slice(0, 10) }
    else { const v = await serieTv(x.tv[0], fresco), y = { ...x, ...n }; if (x.k === 'serie') { metti(y, v, x.st || 0); for (const k of ['ep', 'n', 'dur', 'gen', 'sm', 'c', 'y']) n[k] = y[k] } else if (!unico(x)) { if (EL) { const i = EL.pos.get(x.id.slice(1)); if (i !== undefined) { const e = daElenco(i); y.n = n.n = e.n; n.us = e.us || 0; n.cont = y.cont = e.cont || 0 } } epAnime(y, v); n.ep = y.ep || [] } }
  }
  // film anime: non hanno un collegamento, si cercano per nome e anno solo per la trama
  else if (x.k === 'anime' && x.film && !x.trama && M.chiave) for (const t of [x.t, x.o].filter(Boolean)) {
    const k = norm(t), d = ((await tv('/search?type=movie&limit=10&query=' + encodeURIComponent(t))).data || []).find(z => Math.abs(+z.year - x.y) < 2 && [z.name, ...Object.values(z.translations || {}), ...(z.aliases || [])].some(a => a && norm(a) === k))
    if (d?.overviews?.ita || d?.overviews?.eng) { n.trama = d.overviews.ita || d.overviews.eng; n.tl = d.overviews.ita ? 'ita' : 'eng'; break }
  }
  if (x.c && !fresco) delete n.c
  if (x.mia) delete n.c
  return n
}
// quanto spesso riguardare una scheda, in ore; 0 = mai
function ogni(x) {
  if (x.man || unico(x) && !(x.esce > giorno())) return 0
  if (x.k === 'fumetti') return attivoF() && x.s === 'corso' && /^g\d/.test(x.id) && !x.n ? 24 * 7 : 0
  if (x.s === 'corso') return 12
  if (x.s === 'iniziare') return prossimo(x) || x.att || x.k === 'serie' && !x.n ? 24 : 24 * 30
  if (x.s === 'completati' && x.k === 'serie') return 24 * 7
  return 0
}

// ---------- copertine: salvate piccole sul telefono; se il sito non lo permette, si tiene l'originale nella cache
async function piccola(blob, lato = 400) {
  const u = URL.createObjectURL(blob)
  try {
    const i = new Image(); i.src = u; await i.decode()
    const w = Math.min(lato, i.naturalWidth), h = Math.round(i.naturalHeight * w / i.naturalWidth), c = document.createElement('canvas'); c.width = w; c.height = h
    c.getContext('2d').drawImage(i, 0, 0, w, h)
    const b = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .82)); if (!b) throw new Error('immagine')
    return { t: 'image/jpeg', b: await b.arrayBuffer() }
  } finally { URL.revokeObjectURL(u) }
}
async function scaricaCopertina(x) {
  let vie = [x.c, x.c2].filter(Boolean)
  if (delGcd(x) && !x.mia) { if (!attivoF()) return null; const z = await copertinaF(x).catch(() => null); return z ? piccola(z.b).catch(() => null) : null }
  for (const u of vie) try {
    const r = await fetch(u, { mode: 'cors', cache: 'no-store', signal: AbortSignal.timeout?.(20000) }); if (!r.ok) continue
    const b = await r.blob(); if (b.size > 2e7) continue
    return await piccola(b)
  } catch { }
  if ('caches' in self) try { const c = await caches.open('segnalibro-copertine'); if (!await c.match(x.c)) await c.put(x.c, await fetch(x.c, { mode: 'no-cors' })) } catch { }
  return null
}
