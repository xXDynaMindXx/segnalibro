// ---------- dati: tutto sta in IndexedDB sul telefono; in memoria ne teniamo una copia
const norm = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’´`.]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim()
const due = n => String(n).padStart(2, '0')
const giorno = (d = new Date()) => `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`
const T = new Map()          // titoli: id -> scheda
let D = []                   // diario: ogni cambio di avanzamento o di stato, con la data
let M = { nome: '', frase: '', visto: {}, novita: [], chiave: '', codice: '', copia: '', dopoCopia: 0 }
let db
const canale = 'BroadcastChannel' in self ? new BroadcastChannel('segnalibro') : null
const prom = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const fine = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || new Error('annullata')) })

function apriDb() {
  return new Promise((ok, no) => {
    const r = indexedDB.open('segnalibro', 1)
    r.onupgradeneeded = () => {
      const d = r.result
      d.createObjectStore('titoli', { keyPath: 'id' })
      d.createObjectStore('diario', { keyPath: 'i' })
      d.createObjectStore('copertine')
      d.createObjectStore('meta')
    }
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); if (db === r.result) db = null }; ok(r.result) }
    r.onerror = () => no(r.error)
  })
}
// La memoria e' una sola per tutte le schede: chi va in secondo piano la lascia, chi torna la riprende.
// Una scheda addormentata a meta' di una scrittura terrebbe ferme le altre. Se l'apertura non risponde si ritenta.
let aprendo = null, scritture = 0
const conDb = () => db ? Promise.resolve(db) : aprendo ||= (async () => {
  const prove = []; let d
  for (let n = 0; !d; n++) { if (n < 5) prove.push(apriDb()); d = await Promise.race([...prove, ...(n < 5 ? [new Promise(k => setTimeout(k, 2000))] : [])]) }
  for (const q of prove) q.then(x => { if (x !== d) x.close() }, () => { })
  return db = d
})().finally(() => { aprendo = null })
function lasciaDb() { db?.close(); db = null }
async function leggiTutto() {
  const n = scritture, t = (await conDb()).transaction(['titoli', 'diario', 'meta'])
  const [a, b, c] = await Promise.all([prom(t.objectStore('titoli').getAll()), prom(t.objectStore('diario').getAll()), prom(t.objectStore('meta').get('m'))])
  if (n !== scritture) return leggiTutto()        // qualcosa e' stato scritto mentre si leggeva
  T.clear(); for (const x of a) T.set(x.id, x)
  D = b.sort((p, q) => p.i - q.i)
  if (c) M = { ...M, ...c }
}
// Una sola transazione: o entra tutto o niente
async function scrivi({ put = [], del = [], ev = [], delEv = [], meta = false, svuota = false, cop = [] }) {
  scritture++; if (!db) await conDb()
  const nomi = ['titoli', 'diario', 'meta', 'copertine'], t = db.transaction(nomi, 'readwrite'), f = fine(t), s = n => t.objectStore(n)
  if (svuota) nomi.slice(0, 2).concat('copertine').forEach(n => s(n).clear())
  for (const x of put) s('titoli').put(x)
  for (const id of del) s('titoli').delete(id)
  for (const e of ev) s('diario').put(e)
  for (const i of delEv) s('diario').delete(i)
  for (const [id, v] of cop) s('copertine').put(v, id)
  if (meta) s('meta').put(M, 'm')
  await f; if (document.visibilityState === 'hidden') lasciaDb()
  canale?.postMessage(1)
}
const salvaMeta = () => scrivi({ meta: true }).catch(nonSalvato)
let ultimoI = 0
const nuovoI = () => ultimoI = Math.max(ultimoI + 1, Date.now() * 100)

// ---------- lettura di una scheda
const NK = { anime: 'Anime', manga: 'Manga', film: 'Film', serie: 'Serie TV', fumetti: 'Fumetto' }
const NS = { iniziare: 'Da iniziare', corso: 'In corso', completati: 'Completati', drop: 'Drop' }
const GR = { anime: ['Anime', ['anime']], manga: ['Manga', ['manga']], fs: ['Film e serie TV', ['film', 'serie']], fumetti: ['Fumetti', ['fumetti']] }
const MO = { am: ['Anime e manga', ['anime', 'manga']], fs: ['Film, serie e fumetti', ['fs', 'fumetti']] }
const gruppo = x => x.k === 'film' || x.k === 'serie' ? 'fs' : x.k
const mondoDi = x => x.k === 'anime' || x.k === 'manga' ? 'am' : 'fs'
const unico = x => x.k === 'film' || !!x.film          // film, anche anime: niente episodi
const UNI = { ep: ['Episodio', 'episodi'], cap: ['Capitolo', 'capitoli'], vol: ['Volume', 'volumi'], num: ['Numero', 'numeri'] }
const unita = x => x.k === 'manga' ? x.u || 'cap' : x.k === 'fumetti' ? 'num' : 'ep'
const uno = x => UNI[unita(x)][0], tanti = (x, n) => `${n} ${n === 1 ? uno(x).toLowerCase() : UNI[unita(x)][1]}`
const totale = x => unico(x) ? 1 : x.nm || (x.k === 'manga' ? x.nt?.[unita(x)] : x.n) || 0
const usciti = x => {
  if (unico(x)) return 0
  if (x.ep?.length) { const o = giorno(); let n = 0; for (const d of x.ep) if (d && d <= o) n++; return n }
  return (x.k === 'manga' && unita(x) !== 'cap' ? 0 : x.us) || 0
}
const nome = x => x.st ? `${x.t}, stagione ${x.st}` : x.t
// «In pari»: hai visto tutto l'uscito ma il titolo continua
function pari(x) {
  if (x.s !== 'corso' || unico(x)) return false
  const t = totale(x), u = usciti(x)
  if (t && x.p >= t) return false
  if (x.ep?.length) return u > 0 ? x.p >= u : x.pm === x.p && x.pm != null
  if (x.pm != null && x.pm === x.p) return true
  return u > 0 && x.p === u
}
const prossimo = x => { const o = giorno(); if (unico(x)) return x.esce && x.esce > o ? { d: x.esce, n: 0 } : null; if (!x.ep) return null; const i = x.ep.findIndex(d => d && d > o); return i < 0 ? null : { d: x.ep[i], n: i + 1 } }
const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']
const dataBreve = d => { const [a, m, g] = d.split('-'); return `${+g} ${MESI[m - 1]}${+a === new Date().getFullYear() ? '' : ' ' + a}` }
const giorniDa = d => Math.round((new Date(giorno() + 'T12:00') - new Date(d.slice(0, 10) + 'T12:00')) / 864e5)
const quando = d => { const n = giorniDa(d); return n === 0 ? 'oggi' : n === 1 ? 'ieri' : n === -1 ? 'domani' : n < 0 && n > -7 ? `fra ${-n} giorni` : n > 0 && n < 7 ? `${n} giorni fa` : dataBreve(d.slice(0, 10)) }

// ---------- cambi: memoria subito, disco dopo, e sempre annullabili
let avviso = null
const copia = x => x && JSON.parse(JSON.stringify(x))
function cambia(prima, dopo, ev, testo, tolti = []) {
  const id = (dopo || prima).id, ora = Date.now()
  ev = (ev || []).map(e => ({ ...e, i: nuovoI(), id }))
  const via = dopo ? tolti : D.filter(e => e.id === id)
  if (dopo) { dopo.mod = ora; if (!dopo.agg0) dopo.agg0 = ora; T.set(id, dopo) } else T.delete(id)
  D = D.filter(e => !via.includes(e)).concat(ev)
  M.dopoCopia = (M.dopoCopia || 0) + 1
  if (testo) avviso = { id, prima, ev, via, testo }
  return scrivi({ put: dopo ? [dopo] : [], del: dopo ? [] : [id], ev, delEv: via.map(e => e.i), meta: true }).catch(nonSalvato)
}
function annulla() {
  const a = avviso; avviso = null; if (!a) return
  const ora = T.get(a.id)
  if (a.prima) {
    // tiene quello che nel frattempo e' arrivato dalla fonte
    const q = ora ? { ...ora, s: a.prima.s, p: a.prima.p, v: a.prima.v, q: a.prima.q, u: a.prima.u, px: a.prima.px, pm: a.prima.pm, nm: a.prima.nm, nmx: a.prima.nmx, mod: a.prima.mod, riv: a.prima.riv, rp: a.prima.rp, ri: a.prima.ri } : a.prima
    T.set(a.id, q)
  } else T.delete(a.id)
  const s = new Set(a.ev.map(e => e.i)); D = D.filter(e => !s.has(e.i)).concat(a.via).sort((p, q) => p.i - q.i)
  return scrivi({ put: a.prima ? [T.get(a.id)] : [], del: a.prima ? [] : [a.id], ev: a.via, delEv: [...s], meta: true }).catch(nonSalvato)
}
// Gli eventi del diario: d = giorno, anno o vuoto se non si sa; g = salto fatto in una volta; r = a quale rewatch appartiene; n = titolo appena aggiunto
// dc = quando e' arrivato a quel numero, scelto nel pannello di In corso. n su un avanzamento = letto o visto prima di aggiungerlo: nel diario e' un punto d'arrivo, non una giornata
function eventi(prima, dopo, dc) {
  const ev = [], oggi = giorno(), a = prima?.p || 0, b = dopo.p
  const fin = dopo.s === 'completati', corso = dopo.s === 'corso', d = fin ? dopo.q : corso ? dc ?? oggi : prima ? oggi : ''
  const cambioU = prima && unita(prima) !== unita(dopo)
  if (b !== a && !cambioU) ev.push({ k: 'p', d, h: Date.now(), a, b, u: unico(dopo) ? 'film' : unita(dopo), m: dopo.dur || 0, ...(Math.abs(b - a) > 1 ? { g: 1 } : {}), ...(!prima && corso && b > 3 ? { n: 1 } : {}) })
  if (prima?.s !== dopo.s) ev.push({ k: 's', d: fin ? dopo.q : !prima && corso && b ? d : oggi, h: Date.now(), s: dopo.s, ...(prima ? {} : { n: 1 }) })
  return ev
}
// Rewatch: x.riv sono quelli finiti ({ i, q, v }), x.rp e x.ri il numero e il nome di quello in corso. Stato, data e voto della prima volta non cambiano mai
const volte = x => 1 + (x.riv?.length || 0)
const rivede = x => x.rp != null && x.s === 'completati'
const totaleR = x => totale(x) || x.p || 0
// Le voci del diario: titoli finiti (dalle schede, cosi' seguono le correzioni) ed episodi segnati giorno per giorno
function vociDiario() {
  const l = [], tratti = [], ora = new Map(), ult = new Map()
  for (const v of D) {
    const x = T.get(v.id); if (!x) continue; ult.set(v.id + '|' + v.d, v.i)
    if (v.k === 's' && v.s === 'drop' && !v.n && v.d) l.push({ d: v.d, x, drop: 1, b: x.p, u: unita(x), i: v.i })
    if (v.k !== 'p' || unico(x)) continue
    const k = v.id + '|' + (v.r || ''), t = ora.get(k)
    if (v.b < v.a) { if (t && t.u === v.u && v.b >= t.a) t.b = v.b; continue }        // un passo indietro corregge l'ultimo tratto
    if (t && t.d === v.d && t.u === v.u && t.b === v.a && !t.n0 && !v.n) { t.b = v.b; t.i = v.i } else { const z = { d: v.d, x, a: v.a, b: v.b, u: v.u, r: v.r, n0: v.n, i: v.i }; tratti.push(z); ora.set(k, z) }
  }
  const fin = (x, d, v, r, n) => {
    if (!d) return; const g = tratti.findLast(t => t.x === x && t.d === d && (t.r || 0) === r && !t.n0 && !t.via), z = { d, x, fin: 1, v, r, n, i: ult.get(x.id + '|' + d) || 0 }
    if (g) { g.via = 1; if (g.b > g.a && !(g.a === 0 && g.b >= totaleR(x))) { z.a = g.a; z.b = g.b; z.u = g.u } } l.push(z)
  }
  for (const x of T.values()) { if (x.s === 'completati') fin(x, x.q, x.v, 0, 1); (x.riv || []).forEach((z, n) => fin(x, z.q, z.v, z.i, n + 2)) }
  for (const g of tratti) if (!g.via && g.d && g.b > g.a) { const n = g.r ? (g.x.riv || []).findIndex(z => z.i === g.r) : -1; l.push({ ...g, n: !g.r ? 1 : n >= 0 ? n + 2 : g.x.ri === g.r ? volte(g.x) + 1 : 0 }) }
  return l.sort((a, b) => b.d.localeCompare(a.d) || b.i - a.i)
}

// ---------- copia e ripristino
async function faiCopia() {
  const foto = {}
  for (const x of T.values()) if (x.mia) { const c = await prom((await conDb()).transaction('copertine').objectStore('copertine').get(x.id)); if (c) foto[x.id] = await inTesto(c) }
  const { chiave, codice, gettone, ...m } = M
  return JSON.stringify({ tipo: 'segnalibro', versione: 1, fatta: new Date().toISOString(), meta: m, titoli: [...T.values()], diario: D, foto })
}
const inTesto = c => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(f.error); f.readAsDataURL(new Blob([c.b], { type: c.t })) })
function daTesto(u) { const [h, b] = u.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return { t: h.match(/^data:(image\/(?:jpeg|png|webp))/)[1], b: a.buffer } }
// Un file rovinato o di un'altra app non deve toccare i dati: si controlla tutto prima di scrivere
const num = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const DATA = /^(\d{4}(-\d\d-\d\d)?)?$/
function controllaCopia(testo) {
  const c = JSON.parse(testo)
  if (c?.tipo !== 'segnalibro' || !Array.isArray(c.titoli) || !Array.isArray(c.diario)) throw new Error('non è una copia di Segnalibro')
  if (c.versione > 1) throw new Error('viene da una versione più nuova: aggiorna prima l\'app')
  const ids = new Set()
  for (const x of c.titoli) {
    if (!x || typeof x.id !== 'string' || ids.has(x.id) || typeof x.t !== 'string' || !(x.k in NK) || !(x.s in NS) || !num(x.p, 0, 1e5) || !DATA.test(x.q || '') || (x.v && !num(x.v, 1, 10)) || (x.ep && !(Array.isArray(x.ep) && x.ep.every(d => typeof d === 'string' && DATA.test(d)))) || ['n', 'nm', 'us', 'y', 'dur', 'st'].some(k => x[k] != null && !num(x[k], 0, 1e5)) || ['o', 'c', 'trama', 'nota'].some(k => x[k] != null && typeof x[k] !== 'string') || (x.gen && !(Array.isArray(x.gen) && x.gen.every(g => typeof g === 'string'))) || (x.riv && !(Array.isArray(x.riv) && x.riv.every(z => z && num(z.i, 1, 1e18) && DATA.test(z.q || '') && (!z.v || num(z.v, 1, 10))))) || (x.rp != null && !(num(x.rp, 0, 1e5) && num(x.ri, 1, 1e18)))) throw new Error('contiene una scheda danneggiata')
    ids.add(x.id)
  }
  const ii = new Set()
  for (const e of c.diario) { if (!e || !num(e.i, 1, 1e18) || ii.has(e.i) || typeof e.id !== 'string' || !DATA.test(e.d || '') || (e.k === 'p' && !(num(e.a, 0, 1e5) && num(e.b, 0, 1e5)))) throw new Error('contiene un diario danneggiato'); ii.add(e.i) }
  const m = c.meta && typeof c.meta === 'object' ? c.meta : {}
  c.meta = { nome: String(m.nome || '').slice(0, 40), frase: String(m.frase || '').slice(0, 120), ritratto: /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.ritratto) ? m.ritratto : '', sfondo: /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(m.sfondo) ? m.sfondo : '', novita: Array.isArray(m.novita) ? m.novita.filter(n => n && typeof n.id === 'string' && typeof n.t === 'string' && /^\d{4}-\d\d-\d\d$/.test(n.d)) : [] }
  c.cop = Object.entries(c.foto || {}).filter(([id]) => ids.has(id)).map(([id, u]) => [id, daTesto(u)])
  return c
}
async function ripristina(c) {
  const vM = M
  M = { ...M, ...c.meta, copia: c.fatta || '', dopoCopia: 0 }
  try { await scrivi({ put: c.titoli, ev: c.diario, cop: c.cop, meta: true, svuota: true }) } catch (e) { M = vM; throw e }
  await leggiTutto(); ultimoI = D.reduce((m, e) => Math.max(m, e.i), 0); avviso = null
}
