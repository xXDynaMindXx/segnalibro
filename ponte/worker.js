// Passaggio per i fumetti: il Grand Comics Database non risponde alle pagine web, questo sì.
// Gratis su Cloudflare Workers. Non salva niente e accetta solo la pagina di Segnalibro.
const PAGINA = 'https://xxdynamindxx.github.io'
const IMMAGINI = ['files1.comics.org', 'artworks.thetvdb.com', 'cdn.myanimelist.net', 'cdn.mangabaka.org', 'cdn.mangabaka.dev', 'images.mangabaka.dev', 'cdn.anime-planet.com', 'cdn.anisearch.com', 'media.kitsu.app']
export default {
  async fetch(q, env) {
    const u = new URL(q.url), da = q.headers.get('Origin'), pagina = env?.PAGINA || PAGINA
    const H = { 'Access-Control-Allow-Origin': pagina, Vary: 'Origin', 'X-Content-Type-Options': 'nosniff' }
    const no = (s, m) => new Response(JSON.stringify({ errore: m }), { status: s, headers: { ...H, 'Content-Type': 'application/json' } })
    if (da !== pagina) return no(403, 'pagina non ammessa')
    if (q.method === 'OPTIONS') return new Response(null, { headers: { ...H, 'Access-Control-Allow-Methods': 'GET' } })
    if (q.method !== 'GET') return no(405, 'solo lettura')
    const chiedi = async (x, tipo, tempo) => {
      const h = { 'User-Agent': 'Segnalibro-ponte/1.0', Accept: tipo }
      if (x.startsWith('https://www.comics.org/') && env?.GCD_UTENTE && env?.GCD_PASSWORD) h.Authorization = 'Basic ' + btoa(env.GCD_UTENTE + ':' + env.GCD_PASSWORD)
      const r = await fetch(x, { headers: h, redirect: 'follow', cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': tempo, '300-599': 0 } } })
      return r
    }
    try {
      let r, c
      if (u.pathname === '/cerca') {
        const t = (u.searchParams.get('q') || '').trim().slice(0, 80); if (t.length < 2) return no(400, 'nome troppo corto')
        // i risultati sono in ordine alfabetico, 50 per pagina: quello giusto può stare nella seconda o terza
        const pag = n => chiedi(`https://www.comics.org/api/series/name/${encodeURIComponent(t)}/?format=json&page=${n}`, 'application/json', 86400)
        r = await pag(1); if (!r.ok) return no(r.status === 429 ? 429 : 502, 'la fonte ha risposto ' + r.status)
        const d = await r.json(), tutti = [...(d.results || [])], resto = Math.min(4, Math.ceil(d.count / Math.max(1, tutti.length)))
        for (let n = 2; n <= resto; n++) { const x = await pag(n); if (!x.ok) break; tutti.push(...((await x.json()).results || [])) }
        const results = tutti.map(s => ({ api_url: s.api_url, name: s.name, country: s.country, year_began: s.year_began, year_ended: s.year_ended, issue_descriptors: s.issue_descriptors, active_issues: (s.active_issues || []).slice(0, 3) }))
        return new Response(JSON.stringify({ count: d.count, results }), { headers: { ...H, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=86400' } })
      } else if (u.pathname === '/albo') {
        const id = u.searchParams.get('id') || ''; if (!/^\d{1,9}$/.test(id)) return no(400, 'albo non valido')
        r = await chiedi(`https://www.comics.org/api/issue/${id}/?format=json`, 'application/json', 86400); c = 'application/json'
      } else if (u.pathname === '/img') {
        let i; try { i = new URL(u.searchParams.get('u') || '') } catch { return no(400, 'immagine non valida') }
        if (i.protocol !== 'https:' || i.port || !IMMAGINI.includes(i.hostname)) return no(400, 'sito non ammesso')
        r = await chiedi(i.href, 'image/*', 604800); c = r.headers.get('Content-Type') || ''
        if (r.ok && !/^image\/(jpeg|png|webp|gif|avif)/.test(c)) return no(502, 'non è un\'immagine')
      } else return no(404, 'indirizzo sconosciuto')
      if (!r.ok) return no(r.status === 429 ? 429 : 502, 'la fonte ha risposto ' + r.status)
      return new Response(r.body, { headers: { ...H, 'Content-Type': c, 'Cache-Control': 'public, max-age=86400' } })
    } catch { return no(502, 'la fonte non risponde') }
  }
}
