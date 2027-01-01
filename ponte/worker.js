// Passaggio per i fumetti: il Grand Comics Database non risponde alle pagine web, questo sì.
// Gratis su Cloudflare Workers. Non salva niente e passa solo letture, solo a chi ha il codice:
// senza, rifiuta prima di contattare il sito dei fumetti, così un estraneo non ne consuma le richieste.
// Segreti: CODICE (almeno 12 caratteri, lo stesso da scrivere nell'app), GCD_EMAIL e GCD_PASSWORD
const PAGINA = 'https://xxdynamindxx.github.io', GCD = 'https://www.comics.org/api/', GIORNO = 86400
// confronta le impronte, così il tempo di risposta non dice quanto del codice è giusto
const impronta = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
async function uguali(a, b) { const [x, y] = await Promise.all([impronta(a), impronta(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return !d }
export default {
  async fetch(q, env) {
    const u = new URL(q.url), pagina = env?.PAGINA || PAGINA, conto = !!(env?.GCD_EMAIL && env?.GCD_PASSWORD), codice = (env?.CODICE || '').trim()
    const H = { 'Access-Control-Allow-Origin': pagina, Vary: 'Origin', 'X-Content-Type-Options': 'nosniff' }
    const dico = (s, d) => new Response(JSON.stringify(d), { status: s, headers: { ...H, 'Content-Type': 'application/json; charset=utf-8' } }), no = (s, m) => dico(s, { errore: m })
    const chiedi = (x, tipo, tempo) => {
      const h = { 'User-Agent': 'Segnalibro-ponte/2.0', Accept: tipo }
      if (conto && x.startsWith(GCD)) h.Authorization = 'Basic ' + btoa(String.fromCharCode(...new TextEncoder().encode(env.GCD_EMAIL.trim() + ':' + env.GCD_PASSWORD)))
      return fetch(x, { headers: h, redirect: 'follow', cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': tempo, '300-599': 0 } } })
    }
    if (q.method !== 'GET' && q.method !== 'OPTIONS') return no(405, 'solo lettura')
    try {
      // aperto a mano nel browser: dice solo se i segreti ci sono, senza contattare nessuno
      if (u.pathname === '/') return dico(200, { segnalibro: 3, pronto: conto && codice.length >= 12, manca: [!env?.GCD_EMAIL && 'GCD_EMAIL', !env?.GCD_PASSWORD && 'GCD_PASSWORD', codice.length < 12 && (codice ? 'CODICE più lungo, almeno 12 caratteri' : 'CODICE')].filter(Boolean) })
      if (q.headers.get('Origin') !== pagina) return no(403, 'pagina non ammessa')
      if (q.method === 'OPTIONS') return new Response(null, { headers: { ...H, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Allow-Headers': 'X-Codice', 'Access-Control-Max-Age': '86400' } })
      if (codice.length < 12) return no(503, 'manca il segreto CODICE')
      if (!await uguali((q.headers.get('X-Codice') || '').trim(), codice)) return no(401, 'codice sbagliato')
      if (u.pathname === '/prova') {
        const r = await chiedi(GCD + 'series/71071/?format=json', 'application/json', 60)
        return dico(200, { ok: r.ok, stato: r.status })
      }
      const id = u.searchParams.get('id') || '', numero = /^\d{1,9}$/.test(id)
      let r, tipo = 'application/json', tempo = GIORNO
      if (u.pathname === '/cerca') {
        const t = (u.searchParams.get('q') || '').trim().slice(0, 80), p = Math.min(999, Math.max(1, parseInt(u.searchParams.get('p')) || 1)); if (t.length < 2) return no(400, 'nome troppo corto')
        r = await chiedi(`${GCD}series/name/${encodeURIComponent(t)}/?format=json&page=${p}`, tipo, tempo)
      } else if (u.pathname === '/serie' || u.pathname === '/albo') {
        if (!numero) return no(400, 'numero non valido')
        if (u.pathname === '/albo') tempo = GIORNO * 30
        r = await chiedi(`${GCD}${u.pathname === '/albo' ? 'issue' : 'series'}/${id}/?format=json`, tipo, tempo)
      } else if (u.pathname === '/img') {
        let i; try { i = new URL(u.searchParams.get('u') || '') } catch { return no(400, 'immagine non valida') }
        if (i.protocol !== 'https:' || i.port || i.hostname !== 'files1.comics.org') return no(400, 'sito non ammesso')
        tempo = GIORNO * 30; r = await chiedi(i.href, 'image/*', tempo); tipo = r.headers.get('Content-Type') || ''
        if (r.ok && !/^image\/(jpeg|png|webp|gif|avif)/.test(tipo)) return no(502, 'non è un\'immagine')
      } else return no(404, 'indirizzo sconosciuto')
      if (!r.ok) return no([404, 429].includes(r.status) ? r.status : 502, 'la fonte ha risposto ' + r.status)
      return new Response(r.body, { headers: { ...H, 'Content-Type': tipo, 'Cache-Control': 'public, max-age=' + tempo } })
    } catch { return no(502, 'la fonte non risponde') }
  }
}
