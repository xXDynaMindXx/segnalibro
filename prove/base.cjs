// Prove nel browser. TheTVDB è finto (serve una chiave): ha la forma descritta nel suo contratto pubblico. MangaBaka è vero.
const { chromium } = require(process.env.PW || 'playwright'), http = require('http'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process')
const SITO = path.join(__dirname, '..'), TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' }
const gg = n => { const d = new Date(Date.now() + n * 864e5); return d.toISOString().slice(0, 10) }
const server = () => new Promise(ok => { const s = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'), f = path.join(SITO, u.pathname === '/' ? 'index.html' : u.pathname); if (s.giu || !fs.existsSync(f)) { if (s.giu) return q.socket.destroy(); r.writeHead(404); return r.end() } r.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'text/plain' }); r.end(s.cambia?.[u.pathname] ?? fs.readFileSync(f)) }); s.listen(0, '127.0.0.1', () => ok(s)) })
const JPG = fs.readFileSync(path.join(SITO, 'icona-512.png'))
const ep = (s, n, d, a) => ({ id: s * 100 + n, seasonNumber: s, number: n, absoluteNumber: a || 0, aired: d, runtime: 50 })
const SERIE = {
  100: { name: 'Dark', status: { name: 'Ended' }, year: '2017', averageRuntime: 55, genres: [{ name: 'Drama' }, { name: 'Science Fiction' }], image: 'https://artworks.thetvdb.com/p/100.jpg', ep: [...Array(10)].map((_, i) => ep(1, i + 1, '2017-12-01')).concat([...Array(8)].map((_, i) => ep(2, i + 1, '2019-06-21')), [...Array(8)].map((_, i) => ep(3, i + 1, '2020-06-27')), [ep(0, 1, '2017-01-01')]) },
  200: { name: 'Viva', status: { name: 'Continuing' }, year: '2025', averageRuntime: 40, genres: [{ name: 'Crime' }], image: '/p/200.jpg', ep: [...Array(6)].map((_, i) => ep(1, i + 1, '2025-02-0' + (i + 1))).concat([ep(2, 1, gg(-9)), ep(2, 2, gg(-2)), ep(2, 3, gg(5)), ep(2, 4, gg(12))]) },
  303867: { name: 'Konosuba', status: { name: 'Continuing' }, year: '2016', averageRuntime: 24, genres: [], image: '', ep: [...Array(10)].map((_, i) => ep(1, i + 1, '2016-01-1' + (i % 10))) }
}
const RIC = { dark: [['series', 100, 'Dark', '2017', { ita: 'Dark', eng: 'Dark' }], ['movie', 900, 'The Dark Knight', '2008', { ita: 'Il cavaliere oscuro', eng: 'The Dark Knight' }], ['series', 901, 'Darker than Black', '2007', {}, ['Anime']]], viva: [['series', 200, 'Viva', '2025', { eng: 'Viva' }]], '<img src=x onerror=window.bucato=1>': [['movie', 902, '<img src=x onerror=window.bucato=1>', '2020', {}]] }
function tvdb(u, q, o) {
  const p = u.pathname.replace('/v4', ''), J = d => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, body: JSON.stringify(d) }); let m
  if (q.method() === 'OPTIONS') return J({})
  if (p === '/login') return q.postDataJSON().apikey === 'giusta' ? J({ data: { token: 'tok' + (o.login = (o.login || 0) + 1) } }) : { ...J({ message: 'no' }), status: 401 }
  if (o.scaduto || !q.headers().authorization) { o.scaduto = 0; return { ...J({}), status: 401 } }
  if (p === '/search') { const k = u.searchParams.get('query').toLowerCase(); return J({ data: (RIC[k] || []).map(([type, id, name, year, translations, genres]) => ({ type, tvdb_id: String(id), id: type + '-' + id, name, year, translations, genres, image_url: `https://artworks.thetvdb.com/p/${id}.jpg`, overviews: { ita: 'Trama in italiano' } })) }) }
  if (m = p.match(/^\/series\/(\d+)\/episodes\/default/)) { const s = SERIE[m[1]]; return s ? J({ data: { series: s, episodes: u.searchParams.get('page') === '0' ? s.ep : [] }, links: { next: null } }) : { ...J({}), status: 404 } }
  if (m = p.match(/^\/series\/(\d+)\/extended/)) { const s = { ...SERIE[m[1]] }; s.seasons = [1, 2, 3].map(n => ({ number: n, type: { type: 'official' }, image: `https://artworks.thetvdb.com/s/${m[1]}-${n}.jpg` })); delete s.ep; return J({ data: s }) }
  if (m = p.match(/^\/(series|movies)\/(\d+)\/translations\/(\w+)/)) return m[3] === 'ita' ? J({ data: { name: 'Nome', overview: 'Trama lunga in italiano. '.repeat(30) } }) : { ...J({}), status: 404 }
  if (m = p.match(/^\/movies\/(\d+)\/extended/)) return J({ data: { runtime: 152, genres: [{ name: 'Action' }], first_release: { date: '2008-07-18' } } })
  return { ...J({}), status: 404 }
}
const MEM = '/tmp/mb'; fs.mkdirSync(MEM, { recursive: true })
const vero = u => { const f = path.join(MEM, encodeURIComponent(u).slice(-150)); if (!fs.existsSync(f)) fs.writeFileSync(f, execFileSync('curl', ['-s', '-m', '20', u])); return fs.readFileSync(f) }
// il ponte vero (ponte/worker.js) gira qui dentro; le risposte del sito dei fumetti restano in MEM
const WORKER = import('data:text/javascript;base64,' + fs.readFileSync(path.join(SITO, 'ponte/worker.js')).toString('base64')).then(m => m.default), fetch0 = globalThis.fetch
globalThis.fetch = async (u, x) => !String(u).includes('comics.org') ? fetch0(u, x) : new Response(vero(String(u)), { headers: { 'content-type': /files1/.test(u) ? 'image/jpeg' : 'application/json' } })
const conPonte = p => { const h = fs.readFileSync(path.join(SITO, 'index.html'), 'utf8').replace(/const PONTE = '[^']*'/, `const PONTE = '${p}'`), c = h.match(/<script>([\s\S]*)<\/script>/)[1]; return h.replace(/'sha256-[^']+'/, () => `'sha256-${require('crypto').createHash('sha256').update(c).digest('base64')}'`) }
async function apri(o = {}) {
  const s = o.s || await server(); if (!o.s) s.cambia = { '/': conPonte(o.ponte || '') }
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' })
  const c = await b.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, acceptDownloads: true, serviceWorkers: o.sw ? 'allow' : 'block', locale: 'it-IT' })
  const err = [], rete = { n: [] }; o.rete = rete
  await c.route(u => u.hostname !== '127.0.0.1', async r => {
    const u = new URL(r.request().url()); rete.n.push(u.href); if (o.senza) return r.abort()
    if (u.hostname === 'api4.thetvdb.com') return r.fulfill(tvdb(u, r.request(), o))
    if (u.hostname === 'api.mangabaka.org') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: vero(u.href) })
    if (u.hostname === 'ponte.prova') { const w = await (await WORKER).fetch(new Request(u.href, { method: r.request().method(), headers: { Origin: 'https://xxdynamindxx.github.io', 'X-Codice': r.request().headers()['x-codice'] || '' } }), { CODICE: 'codice-di-prova' }); if (w.status === 200) (o.chiesteF ||= []).push(u.pathname + u.search); return r.fulfill({ status: w.status, headers: { 'content-type': w.headers.get('content-type'), 'access-control-allow-origin': '*', 'access-control-allow-headers': 'X-Codice' }, body: Buffer.from(await w.arrayBuffer()) }) }
    if (o.vere && !/\/[ps]\/\d/.test(u.pathname)) { let b; try { b = vero(u.href) } catch { return r.abort() } return r.fulfill({ status: 200, contentType: 'image/jpeg', headers: { 'access-control-allow-origin': '*' }, body: b }) }
    return r.fulfill({ status: 200, contentType: 'image/png', headers: o.noCors ? { 'access-control-allow-origin': 'https://altro.it' } : { 'access-control-allow-origin': '*' }, body: JPG })
  })
  const p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', x => err.push(x.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|CORS|ERR_FAILED/.test(m.text())) err.push(m.text()) })
  const url = `http://127.0.0.1:${s.address().port}/`; await p.goto(url); await p.waitForSelector('#vi h1')
  const H = {
    s, b, c, p, err, url, o, A: (a, v) => p.locator(`[data-a="${a}"]${v === undefined ? '' : `[data-v="${v}"]`}`), id: (a, id) => p.locator(`#vi [data-a="${a}"][data-id="${id}"]:not([aria-hidden])`).first(),
    nav: v => p.click(`#nav [data-v="${v}"]`), toast: () => p.textContent('.to span'), stato: () => p.textContent('.ov .sg [aria-pressed=true]'),
    async cerca(q, id) { await H.nav('piu'); await p.fill('#cerca', q); await p.click(`#ris [data-id="${id}"]`); await p.waitForSelector('.ov .bs') },
    salva: async () => { await p.click('[data-a="f-ok"]'); await p.waitForSelector('.ov', { state: 'detached' }); await p.waitForTimeout(60) },
    db: f => p.evaluate(async st => { const d = await new Promise(k => { const r = indexedDB.open('segnalibro'); r.onsuccess = () => k(r.result) }); const a = await new Promise(k => { const r = d.transaction(st).objectStore(st).getAll(); r.onsuccess = () => k(r.result) }); d.close(); return a }, f),
    async chiave() { await H.nav('io'); await H.A('vai', 'imp').click(); await p.fill('#chiave', 'giusta'); await H.A('chiave').click(); await p.waitForFunction(() => /funziona/.test(document.getElementById('esitoC')?.textContent)) },
    fine: async () => { await b.close(); if (!o.s) s.close() }
  }
  return H
}
let no = 0
const vale = (t, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x !== y) { no++; console.log('NO  ' + t + '\n    avuto  ' + x + '\n    atteso ' + y) } else console.log('ok  ' + t) }
async function prova(nome, f, o) { if (process.env.SOLO && !nome.includes(process.env.SOLO)) return; const H = await apri(o); try { await f(H) } catch (x) { no++; console.log('NO  ' + nome + ': ' + x.message.slice(0, 400)); await H.p.screenshot({ path: `/tmp/errore-${nome}.png` }).catch(() => { }) } vale(nome + ': nessun errore nella pagina', H.err, []); await H.fine() }
module.exports = { apri, prova, vale, server, gg, SERIE, esci: () => { console.log(no ? `\n${no} NON PASSATE` : '\nTutte passate'); process.exit(no ? 1 : 0) } }
