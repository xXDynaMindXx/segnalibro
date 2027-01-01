// Passaggio per i fumetti: il Grand Comics Database non risponde alle pagine web, questo sì.
// Gratis su Cloudflare Workers. Non salva niente e passa solo letture, solo a chi ha il codice:
// senza, rifiuta prima di contattare il sito dei fumetti, così un estraneo non ne consuma le richieste.
// Segreti: CODICE (almeno 12 caratteri, lo stesso da scrivere nell'app), GCD_EMAIL e GCD_PASSWORD
const PAGINA = 'https://xxdynamindxx.github.io', GCD = 'https://www.comics.org/api/v2/', GIORNO = 86400
const CAMPI = ['search', 'name', 'country', 'language', 'series', 'page', 'page_size']
// confronta le impronte, così il tempo di risposta non dice quanto del codice è giusto
const impronta = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
async function uguali(a, b) { const [x, y] = await Promise.all([impronta(a), impronta(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return !d }
export default {
  async fetch(q, env) {
    const u = new URL(q.url), pagina = env?.PAGINA || PAGINA, conto = !!(env?.GCD_EMAIL && env?.GCD_PASSWORD), codice = (env?.CODICE || '').trim()
    const H = { 'Access-Control-Allow-Origin': pagina, Vary: 'Origin', 'X-Content-Type-Options': 'nosniff' }
    const dico = (s, d) => new Response(JSON.stringify(d), { status: s, headers: { ...H, 'Content-Type': 'application/json; charset=utf-8' } }), no = (s, m) => dico(s, { errore: m })
    const chiedi = (x, tipo, tempo) => {
      const h = { 'User-Agent': 'Segnalibro-ponte/4.0', Accept: tipo }
      if (conto && x.startsWith(GCD)) h.Authorization = 'Basic ' + btoa(String.fromCharCode(...new TextEncoder().encode(env.GCD_EMAIL.trim() + ':' + env.GCD_PASSWORD)))
      return fetch(x, { headers: h, redirect: 'follow', cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': tempo, '300-599': 0 } } })
    }
    if (q.method !== 'GET' && q.method !== 'OPTIONS') return no(405, 'solo lettura')
    try {
      // aperto a mano nel browser: dice solo se i segreti ci sono, senza contattare nessuno
      if (u.pathname === '/') return dico(200, { segnalibro: 4, pronto: conto && codice.length >= 12, manca: [!env?.GCD_EMAIL && 'GCD_EMAIL', !env?.GCD_PASSWORD && 'GCD_PASSWORD', codice.length < 12 && (codice ? 'CODICE più lungo, almeno 12 caratteri' : 'CODICE')].filter(Boolean) })
      if (q.headers.get('Origin') !== pagina) return no(403, 'pagina non ammessa')
      if (q.method === 'OPTIONS') return new Response(null, { headers: { ...H, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Allow-Headers': 'X-Codice', 'Access-Control-Max-Age': '86400' } })
      if (codice.length < 12) return no(503, 'manca il segreto CODICE')
      if (!await uguali((q.headers.get('X-Codice') || '').trim(), codice)) return no(401, 'codice sbagliato')
      if (u.pathname === '/prova') {
        const r = await chiedi(GCD + 'series/3172/?format=json', 'application/json', 60)
        return dico(200, { ok: r.ok, stato: r.status })
      }
      let r, tipo = 'application/json', tempo = GIORNO
      const m = u.pathname.match(/^\/(series|issues)\/(\d{1,9}\/)?$/)
      if (m) {
        const v = new URLSearchParams({ format: 'json' }); for (const k of CAMPI) { const x = (u.searchParams.get(k) || '').trim().slice(0, 80); if (x) v.set(k, x) }
        if (!m[2] && !v.get('search') && !v.get('name') && !v.get('series')) return no(400, 'manca che cosa cercare')
        if (m[1] === 'issues') tempo = 300        // gli indirizzi delle copertine sono firmati e scadono
        r = await chiedi(`${GCD}${m[1]}/${m[2] || ''}?${v}`, tipo, tempo)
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
