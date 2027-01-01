// ---------- interfaccia
const $ = i => document.getElementById(i)
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const virg = n => String(n).replace('.', ',')
const IC = { home: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z', ind: 'M20 12H5M11 5l-7 7 7 7', len: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 21 21', piu: 'M12 4v16M4 12h16', nov: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4', io: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM4 21c0-5 4-7 8-7s8 2 8 7', cuore: 'M12 20.5C5 15.5 3 12 3 8.8A4.8 4.8 0 0 1 12 6.5a4.8 4.8 0 0 1 9 2.3c0 3.2-2 6.700-9 11.700z', riv: 'M20 11a8 8 0 0 0-14.300-4L3.500 9.500M3.500 4v5.500H9M4 13a8 8 0 0 0 14.300 4l2.200-2.500M20.500 20v-5.500H15', stat: 'M5 20v-7M12 20V5M19 20v-11', dia: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 3v18M12.500 8h3.500M12.500 12h3.500', imp: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5' }
const ico = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`
const SB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h14v20l-7-5-7 5z"/></svg>'
const VERSIONE = '/*VERSIONE*/'

let R = { p: 'home' }, mondo = 'am', tipo = 'anime', st = 'iniziare', filtro = 'tutto', lente = false, cercaL = '', solo = false, caso = null, annoS = 'sempre', avvisoV = false, annoD = 'tutto', quantiD = 150, filtroD = 'tutto', altreD = false, soloFin = false
const C = { q: '', anime: null, manga: null, fs: null, fumetti: null }      // la ricerca in Aggiungi resta com'era
const VISTI = new Map()                                                    // schede trovate ma non ancora aggiunte
const scheda = id => T.get(id) || VISTI.get(id)
const ricorda = l => { for (const x of l) if (!T.has(x.id)) VISTI.set(x.id, x); return l }
const mioMondo = x => mondoDi(x) === mondo

// ---- copertine
const URLS = new Map(), inCorso = new Set()
let copF = 0, copG = 0        // anteprime dei fumetti chieste in questa ricerca, al massimo 12, e numero della ricerca
const cop = x => `<span class="co${x.c || T.has(x.id) ? '' : ' v'}" data-cop="${e(x.id)}"><b>${e(nome(x))}</b></span>`
function mettiImg(el, u) { if (!el.isConnected) return; const i = new Image(); i.alt = ''; i.decoding = 'async'; i.onload = () => { if (!el.querySelector('img')) { el.append(i); el.classList.remove('v') } }; i.onerror = () => { const x = scheda(el.dataset.cop) || fo?.x; if (x?.c && !delGcd(x) && u !== x.c && u[0] !== 'b') mettiImg(el, x.c); else el.classList.add('v') }; i.src = u }
async function disegnaCop(el) {
  const id = el.dataset.cop, x = scheda(id) || (fo?.x.id === id ? fo.x : null); if (!x || el.dataset.ok) return; el.dataset.ok = 1
  if (T.has(id)) {
    if (!URLS.has(id)) { const c = await prom((await conDb()).transaction('copertine').objectStore('copertine').get(id)).catch(() => null); if (c && !URLS.has(id)) URLS.set(id, URL.createObjectURL(new Blob([c.b], { type: c.t }))) }
    if (URLS.has(id)) return mettiImg(el, URLS.get(id))
  }
  // il sito dei fumetti non lascia mostrare le sue immagini da fuori: si passa sempre dal ponte
  if (delGcd(x) && !x.mia) {
    const g = copG, c = attivoF() && (ALB.has(id) || !T.has(id) && copF++ < 12) ? await copertinaF(x, () => g === copG).catch(() => null) : null
    if (!c) return el.classList.add('v'); if (!T.has(id) && c.c) x.c = c.c; return mettiImg(el, c.u)
  }
  if (x.c) mettiImg(el, x.c); else el.classList.add('v')
}
const occhio = new IntersectionObserver(l => { for (const o of l) if (o.isIntersecting) { occhio.unobserve(o.target); disegnaCop(o.target) } }, { rootMargin: '300px' })
const guarda = r => { for (const c of r.querySelectorAll('[data-cop]')) if (!c.dataset.ok) occhio.observe(c) }
const dimentica = id => { const u = URLS.get(id); if (u) { URLS.delete(id); setTimeout(() => URL.revokeObjectURL(u), 5000) } }
async function salvaCopertina(x) {
  if (!x.c || inCorso.has(x.id)) return
  inCorso.add(x.id)
  const c = await scaricaCopertina(x)
  if (!c) return inCorso.delete(x.id)
  if (!T.has(x.id)) return
  await scrivi({ cop: [[x.id, c]] }).catch(nonSalvato); dimentica(x.id)
}

// ---- pezzi
const stato = x => x.s ? NS[x.s] : ''
const genere = x => x.film ? 'Anime, film' : x.k === 'anime' && x.forma ? 'Anime, ' + x.forma : x.k === 'manga' && x.forma ? x.forma[0].toUpperCase() + x.forma.slice(1) : NK[x.k]
const anniF = x => x.k === 'fumetti' && x.y && x.y2 && x.y2 !== x.y ? x.y + '-' + x.y2 : x.y || ''
const sotto = x => [x.st ? 'Stagione ' + x.st : '', anniF(x), genere(x), x.ed || '', x.paese || ''].filter(Boolean).join(', ')
function punto(x) {
  if (unico(x)) return x.esce && x.esce > giorno() ? 'Esce il ' + dataBreve(x.esce) : ''
  const t = totale(x), u = usciti(x)
  return x.p ? `${uno(x)} ${x.p}${t ? ' di ' + t : ''}` : t ? tanti(x, t) : u ? tanti(x, u) + (u === 1 ? ' uscito' : ' usciti') : ''
}
const dataQ = q => !q ? 'Data non ricordata' : q.length > 4 ? 'Finito il ' + dataBreve(q) : 'Visto nel ' + q
const letto = x => x.k === 'manga' || x.k === 'fumetti'
const dataF = x => letto(x) ? dataQ(x.q).replace('Visto', 'Letto') : unico(x) ? dataQ(x.q).replace('Finito', 'Visto') : dataQ(x.q)
const tess = (x, s) => `<button class="ti k-${x.k}" data-a="${T.has(x.id) ? 'scheda' : 'apri'}" data-id="${e(x.id)}">${cop(x)}${e(nome(x))}<small>${e(s ?? (x.s === 'completati' ? (x.v ? 'Voto ' + virg(x.v) : '') : punto(x)))}</small></button>`
const fila = l => l.length ? `<div class="fi">${l.join('')}</div>` : '<p class="m">Ancora niente.</p>'
const rot = (n, et) => `<span class="rw" role="img" aria-label="${et || (n ? n + 'ª volta' : 'Rewatch')}">${ico('riv')}${n || ''}</span>`
const rivisto = x => letto(x) ? 'Riletto' : 'Rivisto', rivedendo = x => letto(x) ? 'Lo stai rileggendo' : 'Lo stai rivedendo'
const nVolte = x => `${letto(x) ? 'Letto' : 'Visto'} ${volte(x)} volte`
// un rewatch in corso: riga di Continua, con il suo +1
const rigaR = x => `<div class="ri k-${x.k}"><button class="ti" data-a="scheda" data-id="${e(x.id)}" tabindex="-1" aria-hidden="true">${cop(x)}</button><button class="tx" data-a="scheda" data-id="${e(x.id)}"><strong>${e(x.t)}</strong><small>${e(sotto(x))}</small><small class="inz">${rot(volte(x) + 1)} ${uno(x)} ${x.rp}${totaleR(x) ? ' di ' + totaleR(x) : ''}</small><span class="ba"><i style="width:${Math.min(100, x.rp / (totaleR(x) || 1) * 100)}%"></i></span></button><div class="rx"><button class="sb" data-a="rivisto" data-id="${e(x.id)}" aria-label="Cambia il rewatch di ${e(nome(x))}">${SB}</button><button class="piu" data-a="piur" data-id="${e(x.id)}" aria-label="Segna uno in più nel rewatch di ${e(nome(x))}">+1</button></div></div>`
function riga(x) {
  const pa = pari(x), t = totale(x), piu = x.s === 'corso' && !unico(x) && (!pa || x.k === 'manga' || x.k === 'fumetti')
  return `<div class="ri k-${x.k}"><button class="ti" data-a="scheda" data-id="${e(x.id)}" tabindex="-1" aria-hidden="true">${cop(x)}</button><button class="tx" data-a="scheda" data-id="${e(x.id)}"><strong>${e(x.t)}</strong><small>${e(sotto(x))}</small>${x.s === 'completati' ? `<small>${dataF(x)}${x.riv?.length ? rot(volte(x), nVolte(x)) : ''}</small>${rivede(x) ? `<small>${rivedendo(x)}, ${uno(x).toLowerCase()} ${x.rp}</small>` : ''}` : punto(x) ? `<small>${punto(x)}${pa ? ', <span class="pa">in pari</span>' : ''}${x.s === 'corso' && x.v ? `<span class="dv" role="img" aria-label="Voto ${virg(x.v)}">★ ${virg(x.v)}</span>` : ''}</small>` : ''}${t && x.s === 'corso' ? `<span class="ba"><i style="width:${Math.min(100, x.p / t * 100)}%"></i></span>` : ''}</button><div class="rx"><button class="sb" data-a="apri" data-id="${e(x.id)}" aria-label="Cambia stato di ${e(nome(x))}">${SB}</button>${piu ? `<button class="piu" data-a="piu1" data-id="${e(x.id)}" aria-label="Segna uno in più per ${e(nome(x))}">+1</button>` : x.v ? `<span class="vo" aria-label="Voto ${virg(x.v)}">${virg(x.v)}</span>` : ''}</div></div>`
}
const pill = (v, o, a) => `<div class="pis" role="group">${o.map(([k, n]) => `<button class="pi" data-a="${a}" data-v="${e(k)}" aria-pressed="${v === k}">${e(n)}</button>`).join('')}</div>`
const sel = () => `<div class="mo" role="group" aria-label="Coppia">${Object.entries(MO).map(([k, [n]]) => `<button data-a="mondo" data-v="${k}" aria-pressed="${k === mondo}">${n}</button>`).join('')}</div>`
const indietro = (t, destra = '') => `<div class="te0 sm"><div class="r0${destra ? '' : ' so'}"><button class="ib" data-a="indietro" aria-label="Torna indietro">${ico('ind')}</button><h1>${e(t)}</h1>${destra}</div></div>`
const recenti = l => l.sort((a, b) => (b.mod || 0) - (a.mod || 0))

// ---- schermate
const SCH = {
  home() {
    const tutti = [...T.values()]
    if (!tutti.length) return `<div class="hh"><h1>Segnalibro</h1></div><div class="av1"><p><strong>Qui tieni il segno di tutto quello che guardi e leggi.</strong></p><p class="m">Tocca +, scrivi un nome e scegli la copertina. Le liste restano solo su questo telefono.</p><button class="pi" data-a="vai" data-v="piu">Aggiungi il primo titolo</button></div>${M.chiave ? '' : `<div class="av1"><p><strong>Per film e serie TV serve la chiave TheTVDB.</strong></p><p class="m">Si inserisce una volta sola. Anime e manga funzionano anche senza.</p><button class="pi" data-a="vai" data-v="imp">Inserisci la chiave</button></div>`}${invitoInst()}<button class="ln" data-a="ripristina">Hai già una copia? Ripristinala</button>`
    const c = recenti(tutti.filter(x => x.s === 'corso' && !pari(x) || rivede(x))), pa = tutti.filter(pari).length
    const u = tutti.filter(x => x.s === 'corso' || x.s === 'iniziare').map(x => [x, prossimo(x)]).filter(a => a[1] && giorniDa(a[1].d) > -60).sort((a, b) => a[1].d.localeCompare(b[1].d)).slice(0, 15)
    const nn = M.novita.filter(n => !n.l).length, gg = M.copia ? giorniDa(M.copia) : 999, serve = tutti.length > 4 && M.dopoCopia > 9 && gg > 20
    return `<div class="hh"><h1>Continua</h1><button class="tn" data-a="vai" data-v="nov" aria-label="Novità, ${nn} non lette">${ico('nov')}${nn ? `<i>${nn}</i>` : ''}</button></div>${invitoInst()}${serve ? `<div class="av1"><p><strong>${M.copia ? `L'ultima copia è di ${gg} giorni fa.` : 'Non hai ancora fatto una copia.'}</strong></p><p class="m">Se perdi il telefono, le liste si recuperano solo da lì.</p><button class="pi" data-a="copia">Salva copia</button></div>` : ''}<div class="ca">${c.map(x => rivede(x) ? rigaR(x) : riga(x)).join('') || `<p class="m">${pa ? `Sei in pari. ${pa === 1 ? 'Il titolo resta' : 'I titoli restano'} In corso e ${pa === 1 ? 'torna' : 'tornano'} qui quando esce qualcosa.` : 'Non stai seguendo niente.'}</p>`}</div>${pa && c.length ? `<p class="m" style="margin-top:12px">${pa === 1 ? 'Un altro titolo è' : `Altri ${pa} titoli sono`} in pari: ${pa === 1 ? 'resta In corso e torna' : 'restano In corso e tornano'} qui quando esce qualcosa.</p>` : ''}<h2>In uscita, fra i tuoi titoli</h2>${u.length ? fila(u.map(([x, p]) => tess(x, (p.n ? (p.n === 1 ? 'Inizia ' : `Ep. ${p.n}, `) : 'Esce ') + quando(p.d)))) : '<p class="m">Nessuna data in arrivo.</p>'}<h2>Non sai che cosa scegliere?</h2><div class="pis"><button class="pi" data-a="caso">Pesca a caso dai Da iniziare</button></div>${caso && T.get(caso)?.s === 'iniziare' ? `<div class="gr" style="margin-top:14px">${tess(T.get(caso), NK[T.get(caso).k])}</div>` : ''}`
  },
  liste() {
    if (!MO[mondo][1].includes(tipo)) tipo = MO[mondo][1][0]
    const di = k => [...T.values()].filter(x => gruppo(x) === k && x.s === st), q = norm(cercaL), l = recenti(di(tipo).filter(x => !q || norm(nome(x) + ' ' + (x.o || '') + ' ' + (x.it || '')).includes(q)))
    let c = `<div class="ca">${l.map(riga).join('')}</div>`
    if (st === 'completati') {
      const a = x => (x.q || '').slice(0, 4), m = new Map(); l.sort((x, y) => a(y).localeCompare(a(x)) || (y.q || '').localeCompare(x.q || '') || (y.mod || 0) - (x.mod || 0))
      for (const x of l) { if (!m.has(a(x))) m.set(a(x), []); m.get(a(x)).push(x) }
      c = [...m].map(([y, z]) => `<h2 class="h4n">${y || 'Data non ricordata'}<span>${z.length}</span></h2><div class="ca">${z.map(riga).join('')}</div>`).join('')
    }
    return `<div class="te0">${lente ? `<div class="r0 so"><button class="ib" data-a="lente" aria-label="Chiudi la ricerca">${ico('ind')}</button><input id="filtra" type="search" placeholder="Cerca in questa lista" aria-label="Cerca in questa lista" autocomplete="off" value="${e(cercaL)}"></div>` : `<div class="r0"><button class="ib" data-a="indietro" aria-label="Torna indietro">${ico('ind')}</button>${sel()}<button class="ib" data-a="lente" aria-label="Cerca in questa lista">${ico('len')}</button></div>`}<div class="sg" role="group" aria-label="Stato">${Object.entries(NS).map(([k, n]) => `<button data-a="st" data-v="${k}" aria-pressed="${k === st}">${n}</button>`).join('')}</div><div class="tb" role="group" aria-label="Tipo">${MO[mondo][1].map(k => `<button data-a="tipo" data-v="${k}" aria-pressed="${k === tipo}">${GR[k][0]} <span>${di(k).length}</span></button>`).join('')}</div></div>${l.length ? c : `<p class="m">${q ? 'Nessun titolo con questo nome.' : 'Qui non c\'è ancora niente.'}</p>`}`
  },
  piu: () => `<h1 style="margin-bottom:12px">Aggiungi</h1><input id="cerca" type="search" placeholder="Scrivi un nome" aria-label="Cerca un titolo" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" value="${e(C.q)}"><div style="height:12px"></div>${pill(filtro, [['tutto', 'Tutto'], ...Object.entries(GR).map(([k, g]) => [k, g[0]])], 'filtro')}<div id="ris" aria-live="polite">${risultati()}</div>`,
  scheda() {
    const x = T.get(R.id); if (!x) return indietro('') + '<p class="m">Questo titolo non è più nella tua lista.</p>'
    const t = totale(x), pa = pari(x), pr = prossimo(x), info = [x.gen?.slice(0, 5).join(', '), x.dur ? `${x.dur} minuti${unico(x) ? '' : ' a episodio'}` : ''].filter(Boolean)
    return `<div class="k-${x.k}">${indietro('', `<button class="ib${x.pref ? ' on' : ''}" data-a="pref" data-id="${e(x.id)}" aria-pressed="${!!x.pref}" aria-label="Preferito">${ico('cuore')}</button>`)}<div class="sc"><div>${cop(x)}</div><div><h1>${e(x.t)}</h1><p class="m">${e(sotto(x))}</p>${x.s === 'corso' && x.v ? `<p><strong>Voto ${virg(x.v)}</strong></p>` : ''}${x.s === 'corso' && !unico(x) ? `<div class="ep"><button data-a="meno1" data-id="${e(x.id)}" aria-label="Uno in meno">−</button><b>${x.p}</b><button data-a="piu1" data-id="${e(x.id)}" aria-label="Uno in più">+</button></div><p class="m" style="margin-top:8px">${t ? 'di ' + tanti(x, t) : usciti(x) ? `${UNI[unita(x)][1]}, ${usciti(x)} usciti` : UNI[unita(x)][1] + (letto(x) ? ' letti' : ' visti')}${pa ? ', <span class="pa">in pari</span>' : ''}</p>` : `${punto(x) ? `<p>${punto(x)}</p>` : ''}${x.v ? `<p><strong>Voto ${virg(x.v)}</strong></p>` : ''}${x.s === 'completati' ? `<p>${dataF(x)}</p>` : ''}`}</div></div><button class="bu a" data-a="apri" data-id="${e(x.id)}">${stato(x)}. Modifica</button>${x.s === 'completati' ? rivede(x) ? `<h2>${rivedendo(x)}</h2><div class="ep"><button data-a="menor" data-id="${e(x.id)}" aria-label="Uno in meno">−</button><b>${x.rp}</b><button data-a="piur" data-id="${e(x.id)}" aria-label="Uno in più">+</button></div><p class="m" style="margin:8px 0 0">${totaleR(x) ? 'di ' + tanti(x, totaleR(x)) : uno(x)}</p><div class="bu2"><button class="bu" data-a="smetti" data-id="${e(x.id)}">Smetti</button><button class="bu" data-a="rivisto" data-id="${e(x.id)}">Modifica</button></div>` : `<button class="bu bi" data-a="rivisto" data-id="${e(x.id)}">${ico('riv')}${rivisto(x)}</button>` : ''}${x.riv?.length ? `<h2>${nVolte(x)}</h2><div class="vl"><div><span>1ª</span><span>${x.q ? dataQ(x.q).replace(/^\S+ (il|nel) /, '') : 'Data non ricordata'}</span><b>${x.v ? '★ ' + virg(x.v) : ''}</b></div>${x.riv.map((z, n) => `<button data-a="volta" data-id="${e(x.id)}" data-v="${n}"><span>${n + 2}ª</span><span>${z.q ? dataQ(z.q).replace(/^\S+ (il|nel) /, '') : 'Data non ricordata'}</span><b>${z.v ? '★ ' + virg(z.v) : ''}</b><u>Modifica</u></button>`).join('')}</div>` : ''}${x.s === 'corso' && !unico(x) && !x.ep?.length && (!t || x.cont) && !(t && x.p >= t) ? `<button class="bu" data-a="inpari" data-id="${e(x.id)}">${x.pm === x.p && x.pm != null ? 'Non sono più in pari' : 'Sono in pari con le uscite'}</button>` : ''}${pr ? `<p style="margin:16px 0 0">${pr.n ? 'Episodio ' + pr.n : 'Uscita'}: <strong>${quando(pr.d)}</strong></p>` : ''}${x.trama ? `<h2>Trama</h2><p class="trama" id="trama">${e(x.trama)}</p><button class="ln" data-a="trama" id="tuttaT" hidden>Leggi tutta</button>` : ''}${info.length ? `<p class="m" style="margin-top:12px">${e(info.join('. '))}</p>` : ''}<h2>Le tue note</h2><textarea id="nota" maxlength="4000" aria-label="Le tue note" placeholder="Solo per te">${e(x.nota || '')}</textarea><div id="colleg"></div>${x.o && norm(x.o) !== norm(x.t) ? `<p class="m" style="margin-top:20px">Titolo originale: ${e(x.o)}</p>` : ''}<button class="ln" data-a="vai" data-v="mano" data-id="${e(x.id)}">Correggi titolo, totale o copertina</button></div>`
  },
  nov() {
    const l = M.novita.filter(n => !solo || !n.l)
    return `${indietro('Novità')}<div class="cm">${pill(solo ? 'n' : 't', [['t', 'Tutte'], ['n', 'Non lette']], 'solo').replace('class="pis"', 'class="pis wr"')}${M.novita.some(n => !n.l) ? '<button class="ln" data-a="lette">Segna come lette</button>' : ''}</div>${l.map(n => { const x = T.get(n.id) || { id: n.id, k: 'anime', t: n.t }; return `<button class="no${n.l ? '' : ' nu'}" data-a="novita" data-i="${M.novita.indexOf(n)}">${cop(x)}<span><strong>${e(nome(x))}</strong><small>${e(n.x)}</small></span><small>${quando(n.d)}</small></button>` }).join('') || '<p class="m">Niente di nuovo. Qui compaiono gli episodi usciti dei titoli che segui.</p>'}`
  },
  io() {
    const num = s => [...T.values()].filter(x => mioMondo(x) && x.s === s).length, pr = recenti([...T.values()].filter(x => mioMondo(x) && x.pref))
    const vis = new Set(), att = []; for (let i = D.length - 1; i >= 0 && att.length < 12; i--) { const v = D[i], x = T.get(v.id); if (!x || vis.has(v.id) || !mioMondo(x)) continue; vis.add(v.id); att.push([x, v]) }
    return `<div class="bn">${M.sfondo ? `<img src="${e(M.sfondo)}" alt="">` : '<svg class="bg" viewBox="0 0 600 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="600" height="150" fill="var(--b1)"/><circle cx="430" cy="74" r="46" fill="var(--b3)"/><path d="M0 112 90 62l70 42 96-72 120 84 84-46 140 62v70H0z" fill="var(--b2)"/><path d="M0 130q150-34 300-6t300-10v40H0z" fill="var(--f)"/></svg>'}<button class="tn" data-a="vai" data-v="imp" aria-label="Impostazioni">${ico('imp')}</button></div><div class="tz"><button class="te" data-a="vai" data-v="chi" aria-label="Modifica il profilo"><span class="av">${M.ritratto ? `<img src="${e(M.ritratto)}" alt="">` : e((M.nome || 'S')[0].toUpperCase())}</span><div><h1>${e(M.nome || 'Il tuo nome')}</h1><p>${e(M.frase || 'Tocca per scrivere la tua frase')}</p></div></button><button class="tn" data-a="vai" data-v="stat" aria-label="Statistiche" title="Statistiche">${ico('stat')}</button><button class="tn" data-a="vai" data-v="diario" aria-label="Diario" title="Diario">${ico('dia')}</button></div>${sel()}<div class="nu3">${['iniziare', 'corso', 'completati'].map(s => `<button data-a="lista" data-v="${s}"><b>${num(s)}</b>${NS[s]}</button>`).join('')}</div><h2>Ultime attività</h2>${fila(att.map(([x, v]) => tess(x, `${v.r ? x.ri === v.r ? uno(x) + ' ' + x.rp : rivisto(x) : (v.k === 'p' || v.n && x.p) && x.s === 'corso' && !unico(x) ? uno(x) + ' ' + x.p : stato(x)}${!v.d ? '' : v.d.length > 4 ? ', ' + quando(v.d) : ', nel ' + v.d}`)))}<h2>Preferiti</h2>${pr.length ? fila(pr.map(x => tess(x))) : '<p class="m">Tocca il cuore nella scheda di un titolo.</p>'}`
  },
  diario() {
    const tutte = vociDiario(), anni = [...new Set(tutte.map(v => v.d.slice(0, 4)))].sort().reverse(); if (!anni.includes(annoD)) annoD = 'tutto'
    const qui = tutte.filter(v => (annoD === 'tutto' || v.d.startsWith(annoD)) && (filtroD === 'tutto' || gruppo(v.x) === filtroD) && (!soloFin || v.fin)), mesi = new Map(); let g = ''
    for (const v of qui) { const m = v.d.slice(0, 7); if (!mesi.has(m)) mesi.set(m, []); mesi.get(m).push(v) }
    const voce = v => {
      const { x } = v, d = new Date(v.d + 'T12:00'), nuovo = v.d !== g, [u0, u1] = UNI[v.u] || UNI.ep; g = v.d
      const ep = v.b == null || !v.b ? '' : v.drop ? `${u0.toLowerCase()} ${v.b}` : v.b - v.a === 1 ? `${u0} ${v.b}` : `${u1[0].toUpperCase() + u1.slice(1)} ${v.a + 1}-${v.b}`
      const t = v.drop ? 'Drop' + (ep ? ', ' + ep : '') : v.n0 ? `Arrivato a ${u0.toLowerCase()} ${v.b}` : v.fin ? unico(x) ? '' : 'Finito' + (ep ? ', ' + ep.toLowerCase() : '') : ep
      return `<button class="dr k-${x.k}${nuovo ? '' : ' st2'}" data-a="scheda" data-id="${e(x.id)}"><span class="dg">${v.d.length < 10 ? '' : nuovo ? `<b>${+v.d.slice(8)}</b><i>${d.toLocaleDateString('it-IT', { weekday: 'short' })}</i>` : ''}</span>${cop(x)}<span class="dt"><strong>${e(nome(x))} <em>${x.y || ''}</em></strong><span>${v.fin && v.v ? `<span class="dv" role="img" aria-label="Voto ${virg(v.v)}">★ ${virg(v.v)}</span>` : ''}${v.fin && x.pref ? `<span class="hh1" role="img" aria-label="Preferito">${ico('cuore')}</span>` : ''}${v.r ? rot(v.n) : ''}${t ? `<span>${e(t)}</span>` : ''}</span></span></button>`
    }
    const tm = m => m.length < 7 ? annoD === 'tutto' ? m + ', senza giorno' : 'Senza giorno' : (s => s[0].toUpperCase() + s.slice(1))(new Date(m + '-15T12:00').toLocaleDateString('it-IT', { month: 'long', year: 'numeric' })), nf = l => { const n = l.filter(v => v.fin).length; return n ? `${n} ${n === 1 ? 'finito' : 'finiti'}` : '' }
    let resto = quantiD; const pezzi = []; for (const [m, l] of mesi) { if (resto <= 0) break; pezzi.push([m, l, l.slice(0, resto)]); resto -= l.length }        // con anni di voci si disegnano le prime, le altre scorrendo
    altreD = resto < 0 || pezzi.length < mesi.size
    return `${indietro('Diario', anni.length ? `<select id="annoD" class="pi" aria-label="Anno"><option value="tutto"${annoD === 'tutto' ? ' selected' : ''}>Tutto</option>${anni.map(a => `<option${a === annoD ? ' selected' : ''}>${a}</option>`).join('')}</select>` : '').replace('te0 sm', 'te0 sm dd')}${tutte.length ? `<div class="pis"><button class="pi" data-a="solofin" aria-pressed="${soloFin}">Solo finiti</button><i class="sp"></i>${[['tutto', 'Tutto'], ...Object.entries(GR).map(([k, z]) => [k, z[0]])].map(([k, n]) => `<button class="pi" data-a="filtrod" data-v="${k}" aria-pressed="${filtroD === k}">${n}</button>`).join('')}</div>${pezzi.map(([m, l, vis]) => `<section><h2 class="ms">${tm(m)}<span>${nf(l)}</span></h2>${vis.map(voce).join('')}</section>`).join('') || '<p class="m" style="margin-top:20px">Niente con questi filtri.</p>'}` : '<p class="m">Qui trovi, giorno per giorno, gli episodi che segni e i titoli che finisci.</p>'}`
  },
  stat() {
    const anni = [...new Set(D.map(v => (v.d || '').slice(0, 4)).filter(a => a))].sort().reverse(), qui = d => annoS === 'sempre' || (d || '').startsWith(annoS)
    let min = 0; const n = { ep: 0, cap: 0, vol: 0, num: 0, film: 0 }
    // «Sempre» conta le schede come sono ora; un anno conta solo cio' che ha una data in quell'anno
    if (annoS === 'sempre') for (const x of T.values()) { if (unico(x)) { if (x.s === 'completati') { n.film++; min += (x.dur || 0) * volte(x) } } else { const q = x.p + (x.riv?.length || 0) * totaleR(x) + (x.rp || 0); n[unita(x)] += q; if (unita(x) === 'ep') min += q * (x.dur || 0) } }
    else for (const v of D) if (v.k === 'p' && qui(v.d) && T.has(v.id)) { const d = v.b - v.a; if (v.u !== 'film' || !v.r) n[v.u] = (n[v.u] || 0) + d; if (v.u === 'ep' || v.u === 'film') min += d * (T.get(v.id).dur || v.m || 0) }
    const fin = [...T.values()].filter(x => x.s === 'completati' && qui(x.q)), vt = fin.filter(x => x.v), nr = [...T.values()].reduce((s, x) => s + (x.riv || []).filter(z => qui(z.q)).length, 0), gen = {}, mesi = Array(12).fill(0)
    for (const x of fin) for (const g of x.gen || []) gen[g] = (gen[g] || 0) + 1
    if (annoS !== 'sempre') for (const x of fin) if (x.q.length > 4) mesi[+x.q.slice(5, 7) - 1]++
    const g = Object.entries(gen).sort((a, b) => b[1] - a[1]).slice(0, 8), mx = Math.max(1, ...mesi), perK = Object.keys(NK).map(k => [NK[k], fin.filter(x => x.k === k).length]).filter(a => a[1]), ore = Math.round(min / 60), b = (v, t) => v > 0 ? `<div><b>${v.toLocaleString('it-IT')}</b>${t}</div>` : ''
    return `${indietro('Statistiche')}${pill(annoS, [['sempre', 'Sempre'], ...anni.map(a => [a, a])], 'anno')}<h2>${annoS === 'sempre' ? 'In tutto' : 'Nel ' + annoS}</h2><div class="nb">${b(ore, ore === 1 ? 'ora guardata' : 'ore guardate')}${b(n.ep, n.ep === 1 ? 'episodio' : 'episodi')}${b(n.film, 'film')}${b(n.cap, n.cap === 1 ? 'capitolo' : 'capitoli')}${b(n.vol, n.vol === 1 ? 'volume' : 'volumi')}${b(n.num, n.num === 1 ? 'albo' : 'albi')}${b(fin.length, fin.length === 1 ? 'completato' : 'completati')}${b(nr, 'rewatch')}${vt.length ? `<div><b>${virg(+(vt.reduce((s, x) => s + x.v, 0) / vt.length).toFixed(1))}</b>voto medio</div>` : ''}</div>${!fin.length && !min && !Object.values(n).some(v => v) ? '<p class="m">Ancora niente da contare.</p>' : ''}${perK.length ? `<h2>Completati per tipo</h2>${perK.map(([k, v]) => `<div class="st"><span>${k}</span><span>${v}</span><div class="ba"><i style="width:${v / fin.length * 100}%"></i></div></div>`).join('')}` : ''}${annoS !== 'sempre' && mx && mesi.some(v => v) ? `<h2>Completati per mese</h2><div class="mesi">${mesi.map((v, i) => `<div aria-label="${MESI[i]}: ${v}"><em>${v || ''}</em><i style="height:${Math.round(v / mx * 90)}px"></i>${MESI[i][0].toUpperCase()}</div>`).join('')}</div>` : ''}${g.length ? `<h2>Generi dei completati</h2>${g.map(([k, v]) => `<div class="st"><span>${e(k)}</span><span>${v}</span><div class="ba"><i style="width:${v / g[0][1] * 100}%"></i></div></div>`).join('')}` : ''}<p class="cr" style="margin-top:20px">Le ore sono una stima, dalla durata media degli episodi. ${annoS === 'sempre' ? '' : 'I titoli senza data non sono contati negli anni.'}</p>`
  },
  imp: () => `${indietro('Impostazioni')}<h2 style="margin-top:8px">I tuoi dati</h2><p class="m">Stanno solo su questo telefono: ${T.size} titoli. ${M.copia ? `Ultima copia: ${quando(giorno(new Date(M.copia)))}.` : 'Non hai ancora fatto una copia.'}</p><div class="bu2"><button class="bu" data-a="copia">Salva copia</button><button class="bu" data-a="ripristina">Ripristina</button></div><p class="cr" style="margin-top:10px">Nella copia ci sono liste, voti, note e profilo. Chiave e codice non ci sono, e le copertine si riscaricano da sole.</p>${ANDROID && !intera() ? `<h2>Schermo intero</h2><p class="m" style="margin-bottom:8px">Installata sulla Home, l'app si apre senza la barra del browser.</p>${comeInst()}` : ''}<h2>Chiave TheTVDB</h2><p class="m">Serve per film e serie TV, e per le trame italiane degli anime. Resta su questo telefono.</p><input id="chiave" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Chiave TheTVDB" placeholder="${M.chiave ? 'Chiave salvata' : 'Incolla qui la chiave'}"><div class="bu2"><button class="bu" data-a="chiave">Salva e prova</button>${M.chiave ? '<button class="bu" data-a="viachiave">Togli</button>' : ''}</div><p id="esitoC" role="status" style="margin-top:10px"></p>${PONTE ? `<h2>Ricerca dei fumetti</h2><p class="m">Serve il codice di accesso. Resta su questo telefono.</p><input id="codice" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Codice dei fumetti" placeholder="${M.codice ? 'Codice salvato' : 'Incolla qui il codice'}"><div class="bu2"><button class="bu" data-a="codice">Salva e prova</button>${M.codice ? '<button class="bu" data-a="viacodice">Togli</button>' : ''}</div><p id="esitoF" role="status" style="margin-top:10px"></p>` : ''}<h2>Crediti</h2><div class="cr"><ul><li>Anime: <a href="https://github.com/cedya77/anime-offline-database" target="_blank" rel="noopener">anime-offline-database</a> e <a href="https://github.com/Fribb/anime-lists" target="_blank" rel="noopener">Fribb/anime-lists</a>, con licenza <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL 1.0</a>. L'elenco ridotto è <a href="elenco.json" target="_blank" rel="noopener">scaricabile</a>.</li><li>Film, serie e trame: metadata provided by <a href="https://thetvdb.com" target="_blank" rel="noopener">TheTVDB</a>. Please consider adding missing information or subscribing.</li><li>Manga: <a href="https://mangabaka.org" target="_blank" rel="noopener">MangaBaka</a> e le sue fonti, con licenza <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>.</li>${PONTE ? '<li>Fumetti: <a href="https://www.comics.org" target="_blank" rel="noopener">Grand Comics Database</a>, con licenza <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a>.</li>' : ''}</ul><p>I dati sono ridotti e adattati. Le copertine restano dei rispettivi editori e autori. Queste fonti non hanno legami con Segnalibro.</p></div><p class="cr" style="margin-top:18px">Segnalibro ${VERSIONE}${EL ? `, elenco anime del ${dataBreve(EL.v)}` : ''}</p>`,
  chi: () => `${indietro('Il tuo profilo')}<label>Nome<input id="nome" maxlength="40" autocomplete="off" value="${e(M.nome)}"></label><label>La tua frase<input id="frase" maxlength="120" autocomplete="off" value="${e(M.frase)}"></label><div class="bu2"><button class="bu" data-a="foto" data-v="ritratto">${M.ritratto ? 'Cambia foto' : 'Scegli una foto'}</button><button class="bu" data-a="foto" data-v="sfondo">${M.sfondo ? 'Cambia sfondo' : 'Scegli uno sfondo'}</button></div>${M.ritratto || M.sfondo ? `<div class="bu2">${M.ritratto ? '<button class="ln" data-a="viafoto" data-v="ritratto">Togli la foto</button>' : '<span></span>'}${M.sfondo ? '<button class="ln" data-a="viafoto" data-v="sfondo">Togli lo sfondo</button>' : ''}</div>` : ''}<button class="bu a" data-a="salvachi">Salva</button>`,
  mano() {
    const x = R.id ? T.get(R.id) : null, k = x?.k || R.k || 'fumetti'
    if (R.id && !x) return indietro('') + '<p class="m">Questo titolo non è più nella tua lista.</p>'
    return `${indietro(x ? 'Correggi' : 'Aggiungi a mano')}${x ? '' : `<div style="margin-bottom:14px">${pill(k, Object.entries(NK), 'manok').replace('class="pis"', 'class="pis wr"')}</div>`}<label>Titolo<input id="mt" maxlength="200" autocomplete="off" value="${e(x ? x.t : R.t || '')}"></label><label>Anno<input id="my" type="number" inputmode="numeric" min="1800" max="2100" value="${x?.y || ''}"></label>${unico(x || { k }) ? '' : `<label>Totale di ${x ? UNI[unita(x)][1] : UNI[unita({ k })][1]}, se lo sai<input id="mn" type="number" inputmode="numeric" min="0" max="20000" placeholder="${x && !x.nm && totale(x) ? totale(x) + ' dalla fonte' : 'Lascia vuoto se continua'}" value="${x?.nm || (x?.man && x.n) || ''}"></label>`}${letto({ k }) ? '' : `<label>Durata in minuti${unico(x || { k }) ? '' : ' di un episodio'}<input id="md" type="number" inputmode="numeric" min="0" max="1000" value="${x?.dur || ''}"></label>`}<button class="bu" data-a="foto" data-v="copertina">${fotoM ? 'Copertina scelta. Cambiala' : 'Scegli la copertina dalle foto'}</button><button class="bu a" data-a="salvamano">${x ? 'Salva' : 'Avanti'}</button><p id="esitoM" role="status" style="margin-top:10px"></p>`
  }
}
let fotoM = null, pronta = null
const TAB = { diario: 'io', home: 'home', nov: 'home', piu: 'piu', mano: 'piu', io: 'io', liste: 'io', imp: 'io', chi: 'io', stat: 'io' }
// ---- a schermo intero: installata, l'app si apre senza la barra del browser
let installa = null
const intera = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches || navigator.standalone === true
const ANDROID = /Android/i.test(navigator.userAgent)
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); installa = ev; if (pronto && !fo && !staScrivendo() && (R.p === 'home' || R.p === 'imp')) disegna() })
addEventListener('appinstalled', () => { installa = null; M.noInst = 1; salvaMeta(); if (pronto && !fo) disegna(); dico('Installata. Aprila dalla nuova icona sulla Home.') })
const comeInst = () => installa ? '<button class="pi" data-a="installa">Installa</button>' : '<p class="m">Apri questa pagina in Chrome, tocca i tre puntini, poi «Aggiungi a schermata Home» e «Installa».</p>'
const invitoInst = () => !ANDROID || intera() || M.noInst ? '' : `<div class="av1"><p><strong>Usala a schermo intero</strong></p><p class="m">Installata sulla Home si apre senza la barra del browser. Le liste restano quelle.</p><div class="pis wr">${comeInst()}<button class="pi ng" data-a="noinst">Non ora</button></div></div>`
// mai una pagina nera: se una schermata non si riesce a disegnare si dice che cosa e' successo, e la copia resta possibile
const guasto = er => { console.warn(er); return `<h1>Qualcosa non va</h1><p class="m" style="margin:12px 0">Le tue liste sono ancora sul telefono. Non cancellare i dati e non togliere l'app. Salva una copia, poi manda una foto di questa pagina.</p><p class="m" style="overflow-wrap:anywhere">${e(VERSIONE)}, ${e(R?.p || 'avvio')}: ${e(String(er?.stack || er).slice(0, 300))}</p><div class="bu2"><button class="bu" data-a="aggiorna">Riprova</button><button class="bu" data-a="copia">Salva copia</button></div>` }
let pronto = false        // finche' le liste non sono lette non si disegna e non si scrive: sembrerebbero perse
function disegna(y) {
  if (!pronto) return
  const v = $('vi'), sc = y ?? v.scrollTop, f = document.activeElement, ff = f?.dataset?.a ? [f.dataset.a, f.dataset.id, f.dataset.v] : null
  $('app').className = 'm-' + (R.p === 'stat' || R.p === 'diario' ? 'tt' : mondo)        // valgono per tutto: ne' rosso ne' blu
  $('nav').innerHTML = [['home', 'Home'], ['piu', 'Aggiungi'], ['io', 'Profilo']].map(([k, n]) => `<button data-a="vai" data-v="${k}"${k === 'piu' ? ' class="piu0" aria-label="Aggiungi"' : ''}${TAB[R.p] === k ? ' aria-current="page"' : ''}>${ico(k)}${k === 'piu' ? '' : n}</button>`).join('')
  let h; try { h = (SCH[R.p] || SCH.home)() } catch (er) { h = guasto(er) }
  v.innerHTML = h; v.classList.toggle('lh', h.includes('te0')); v.scrollTop = sc; guarda(v); toast()
  if (ff && !document.contains(f)) [...document.querySelectorAll(`[data-a="${ff[0]}"]`)].find(b => b.dataset.id === ff[1] && b.dataset.v === ff[2])?.focus({ preventScroll: true })
  if (R.p === 'scheda') dopoScheda()
}
function toast() {
  const t = $('app').querySelector('.to'); t?.remove(); if (fo) return
  const h = avviso ? `<span>${e(avviso.testo)}</span>${avviso.solo ? '' : '<button data-a="annulla">Annulla</button>'}` : avvisoV ? '<span>C\'è una versione nuova.</span><button data-a="aggiorna">Aggiorna</button>' : ''
  if (h) $('app').insertAdjacentHTML('beforeend', `<div class="to" role="status">${h}</div>`)
}
let tm = 0
function via(ms = 6000) { clearTimeout(tm); const a = avviso; tm = setTimeout(() => { if (avviso === a) { avviso = null; toast() } }, ms) }
function dico(testo) { avviso = { testo, solo: true }; toast(); via(5000) }
function nonSalvato(err) { console.error(err); dico('Non salvato: ' + (err?.name === 'QuotaExceededError' ? 'la memoria del telefono è piena.' : 'riapri l\'app e riprova.')) }

// ---- navigazione: ogni schermata e' un passo, cosi' funziona anche il tasto indietro di Android
function vai(r) { history.replaceState({ ...R, y: $('vi').scrollTop }, ''); R = r; history.pushState(R, ''); disegna(0) }
function tornaIndietro() { if (history.state?.b) return; if (history.state?.radice) { R = { p: 'home' }; history.replaceState({ ...R, radice: 1 }, ''); disegna(0) } else history.back() }
addEventListener('popstate', ev => {
  if (!pronto) return
  if (notaT) salvaNota(); chiudiR?.()
  const s = ev.state || { p: 'home' }; if (fo) { fo = null; foglio() }
  const stesso = s.p === R.p && s.id === R.id; R = s; disegna(stesso ? undefined : s.y || 0)
})

// ---- scheda: note, trama, collegati
let notaT = 0
function salvaNota() { clearTimeout(notaT); notaT = 0; const n = $('nota'), x = T.get(n?.dataset.id); if (!x || (x.nota || '') === n.value) return; x.nota = n.value; M.dopoCopia++; scrivi({ put: [x], meta: true }).catch(nonSalvato) }
async function dopoScheda() {
  const id = R.id, x = T.get(id); if (!x) return
  $('nota').dataset.id = id; $('nota').addEventListener('input', () => { clearTimeout(notaT); notaT = setTimeout(salvaNota, 500) }); $('nota').addEventListener('blur', salvaNota)
  const t = $('trama'); if (t && t.scrollHeight > t.clientHeight + 4) $('tuttaT').hidden = false
  let l = [], tit = 'Collegati'
  try {
    if (x.k === 'anime' && x.id[1] !== 'n') l = await collegatiAnime(x)
    else if (x.k === 'serie' && x.tv && M.chiave) { tit = 'Le altre stagioni'; const v = await serieTv(x.tv[0]); l = stagioni(v).filter(s => s.s !== x.st).map(s => candidataStagione(x, v, s.s)) }
  } catch { }
  if (R.p !== 'scheda' || R.id !== id || !l.length || !$('colleg')) return
  ricorda(l); $('colleg').innerHTML = `<h2>${tit}</h2>` + fila(l.map(y => { const z = T.get(y.id) || y; return tess(z, z.s ? NS[z.s] : [z.y || '', z.film ? 'film' : z.forma || ''].filter(Boolean).join(', ')) })); guarda($('colleg'))
}
const radiceS = x => 't' + x.tv[0]
const candidataStagione = (x, v, s) => metti({ id: radiceS(x) + (s ? ':' + s : ''), k: 'serie', t: x.t, o: x.o, it: x.it, y: x.y, s: '', p: 0, v: 0, q: '', c: v.c || x.c, c2: v.c, tv: x.tv, trama: x.trama, tl: x.tl, ...(s ? { st: s } : {}) }, v, s)

// ---- aggiungi
const gruppi = { anime: cercaAnime, manga: cercaManga, fs: cercaTv, ...(PONTE ? { fumetti: cercaFumetti } : {}) }
const ERR = { rete: 'Non riesco a collegarmi. Controlla la connessione.', troppe: 'Troppe ricerche di fila: riprova fra un paio di minuti.', chiave: 'TheTVDB non accetta la chiave. Controllala nelle impostazioni.', fonte: 'Questa fonte non risponde bene in questo momento.', manca: 'Questa fonte non risponde bene in questo momento.' }
let ferma = null, tc = 0
// i fumetti si cercano solo dal loro filtro: il sito accetta poche richieste e ogni ricerca ne usa varie
function cercaF() {
  const q = C.q.trim(), ac = ferma; if (!q || !ac || !gruppi.fumetti) return
  const ok = l => { if (ac.signal.aborted) return; C.fumetti = Array.isArray(l) ? ricorda(l).map(x => x.id) : l; aggiornaRis() }
  C.fumetti = 'attesa'; aggiornaRis(); copF = 0; copG++; if (q.length < 3) return ok([])
  cercaFumetti(q, ac.signal).then(ok, er => { if (er.tipo !== 'fermata') ok({ er: er.tipo || 'fonte' }); if (!er.tipo) console.error(er) })
}
function cerca(subito) {
  const q = C.q.trim(); clearTimeout(tc); ferma?.abort()
  for (const k in gruppi) C[k] = q ? k === 'fumetti' && filtro !== 'fumetti' ? 'fermo' : 'attesa' : null
  aggiornaRis(); if (!q) return
  const ac = ferma = new AbortController(), ok = k => l => { if (ac.signal.aborted) return; C[k] = Array.isArray(l) ? ricorda(l).map(x => x.id) : l; aggiornaRis() }
  const fa = k => gruppi[k](q, ac.signal).then(ok(k), er => { if (er.tipo !== 'fermata') ok(k)({ er: er.tipo || 'fonte' }); if (!er.tipo) console.error(er) })
  tc = setTimeout(() => { fa('anime') }, subito ? 0 : 120)
  const t2 = setTimeout(() => { if (q.length < 2) { for (const k of ['manga', 'fs']) ok(k)([]); return } for (const k of ['manga', 'fs']) fa(k) }, subito ? 0 : 550)
  let t3 = 0; if (filtro === 'fumetti' && gruppi.fumetti) t3 = setTimeout(cercaF, subito ? 0 : 700)
  ac.signal.addEventListener('abort', () => { clearTimeout(t2); clearTimeout(t3) })
}
function risultati() {
  if (filtro === 'fumetti' && !PONTE) return '<p class="m" style="margin-top:16px">I fumetti si aggiungono a mano: titolo, anno, numero di albi e, se vuoi, una foto della copertina.</p><button class="pi" data-a="vai" data-v="mano">Aggiungi un fumetto</button>'
  if (!C.q.trim()) return `<p class="m" style="margin-top:16px">Scrivi il titolo in italiano, inglese o giapponese, poi scegli dalla copertina.</p><button class="ln" data-a="vai" data-v="mano">Aggiungi a mano</button>`
  const tutto = filtro === 'tutto', ks = tutto ? Object.keys(gruppi) : [filtro]
  let vuoti = 0
  // prima quello che c'e' gia' sul telefono: subito, anche senza rete
  const q = norm(C.q), mie = q.length < 2 ? [] : recenti([...T.values()].filter(x => (tutto || gruppo(x) === filtro) && [nome(x), x.o, x.it].some(s => s && (' ' + norm(s)).includes(' ' + q)))).slice(0, 8), gia = new Set(mie.map(x => x.id))
  const miei = mie.length ? `<h2>Già nella tua lista</h2><div class="ca">${mie.map(x => `<div class="ri k-${x.k}"><button class="ti" data-a="scheda" data-id="${e(x.id)}" tabindex="-1" aria-hidden="true">${cop(x)}</button><button class="tx" data-a="scheda" data-id="${e(x.id)}"><strong>${e(nome(x))}</strong><small>${e(sotto(x))}</small><small>${stato(x)}${x.s === 'completati' && x.q ? ' nel ' + x.q.slice(0, 4) : ''}${x.riv?.length ? rot(volte(x), nVolte(x)) : ''}</small></button>${x.s === 'completati' ? `<button class="pi rv" data-a="rivisto" data-id="${e(x.id)}">${ico('riv')}${rivisto(x)}</button>` : `<button class="sb" data-a="apri" data-id="${e(x.id)}" aria-label="Cambia stato di ${e(nome(x))}">${SB}</button>`}</div>`).join('')}</div>` : ''
  const h = ks.map(k => {
    const v = C[k], tit = tutto ? `<h2 class="h4n">${GR[k][0]}${Array.isArray(v) && v.length > 6 ? `<button class="ln" data-a="filtro" data-v="${k}" style="min-height:30px">Tutti</button>` : ''}</h2>` : '<div style="height:16px"></div>'
    if (v === 'fermo') { vuoti++; return tit + '<button class="pi" data-a="filtro" data-v="fumetti">Cerca fra i fumetti</button>' }
    if (v === 'attesa' || v === null) return tit + '<p class="m">Cerco...</p>'
    if (!Array.isArray(v)) {
      if (v.er === 'codice') return tit + `<p class="m">${M.codice ? 'Il codice dei fumetti non è più valido.' : 'Per cercare i fumetti serve il codice di accesso.'}</p><button class="ln" data-a="vai" data-v="imp">Vai alle impostazioni</button>`
      if (v.er === 'senza') return tit + '<p class="m">Per film e serie TV serve la chiave TheTVDB.</p><button class="ln" data-a="vai" data-v="imp">Vai alle impostazioni</button>'
      return tit + `<p class="m">${ERR[v.er] || ERR.fonte}</p><button class="ln" data-a="riprova">Riprova</button>`
    }
    if (!v.length) { vuoti++; return tutto || mie.length ? '' : tit + '<p class="m">Nessun titolo con questo nome.</p>' }
    const nuovi = v.filter(id => !gia.has(id)), l = (tutto ? nuovi.slice(0, 6) : nuovi).map(scheda).filter(Boolean); if (!l.length) return ''
    return tit + `<div class="gr">${l.map(x => { const m = T.get(x.id) || (x.k === 'serie' ? [...T.values()].find(z => z.k === 'serie' && z.tv?.[0] === x.tv[0]) : null); return tess(x, [anniF(x), k === 'fs' ? NK[x.k] : x.film ? 'film' : x.forma || x.paese || '', x.k === 'fumetti' && (x.n || x.us) ? tanti(x, x.n || x.us) : '', m ? NS[m.s] : ''].filter(Boolean).join(', ')).replace('data-a="scheda"', 'data-a="apri"') }).join('')}</div>`
  }).join('')
  return miei + h + (tutto && vuoti === ks.length && !mie.length ? '<p class="m" style="margin-top:16px">Nessun titolo con questo nome.</p>' : '') + `<p class="m" style="margin:22px 0 0">Non lo trovi?</p><button class="ln" data-a="vai" data-v="mano">Aggiungilo a mano</button>`
}
function aggiornaRis() { const r = $('ris'); if (r) { r.innerHTML = risultati(); guarda(r) } }

// ---- pannello del segnalibro: una bozza, si applica solo con Salva
let fo = null, annoU = 'oggi', annoC = ''
const maxi = x => unita(x) === 'ep' && totale(x) ? totale(x) : Math.max(totale(x), usciti(x) + 30, (x.p || 0) + 60, 150)
function apri(x, s) {
  const y = copia(x), nuovo = !T.has(x.id); y.v ||= 0; y.p ||= 0
  fo = { x: y, nuovo, s: s || y.s || 'iniziare', p: y.p, v: y.v, q: y.s === 'completati' ? y.q || '' : null, scrivi: maxi(y) > 600, ult: y.s }
  if (s === 'completati') fo.p = totale(y) || y.p
  history.pushState({ ...R, b: 1 }, ''); $('app').querySelector('.to')?.remove(); foglio(true)
  if (nuovo && y.k === 'serie' && y.tv) caricaStagioni()
}
async function caricaStagioni() {
  const f = fo, x = f.x; f.att = 1; f.errS = 0; foglio()
  try { const v = await serieTv(x.tv[0]); if (fo !== f) return; f.sv = v; f.sta = stagioni(v); f.base = copia(x); f.att = 0; if (f.sta.length) scegliStagione(x.st ?? (x.vuole && f.sta.some(s => s.s === x.vuole) ? x.vuole : f.sta.find(s => !T.has(radiceS(x) + ':' + s.s))?.s ?? f.sta[0].s)); foglio() } catch (er) { if (fo === f) { f.att = 0; f.errS = er.tipo || 'fonte'; foglio() } }
}
function scegliStagione(s) { const f = fo, y = candidataStagione(f.base, f.sv, s), g = T.get(y.id); f.x = g ? copia(g) : y; f.nuovo = !g; f.scelta = s; f.p = g ? g.p : 0; f.s = g ? g.s : f.s; f.v = g ? g.v : f.v; if (g?.s === 'completati') f.q = g.q; else if (f.s === 'completati') f.p = totale(y) || usciti(y); f.scrivi = maxi(f.x) > 600 }
// ---- quando: una scelta sola fra Oggi, Giorno, Anno e Non ricordo, uguale per i completati e per In corso
const dataScelta = () => fo.q ?? fo.qc ?? (fo.riv || annoU === 'oggi' ? giorno() : annoU)
const primaP = () => { const g = T.get(fo.x.id); return !g ? 0 : fo.riv ? rivede(g) ? g.rp : 0 : g.p }
// l'avanzamento che ha portato al numero di adesso: se il numero non cambia, la data che si vede e si corregge e' la sua
const ultimoP = () => { const g = T.get(fo.x.id), r = fo.riv ? g?.ri || -1 : 0, v = D.findLast(v => v.id === fo.x.id && v.k === 'p' && (v.r || 0) === r); return v && v.b === fo.p && v.b > v.a && (v.u === 'film' || v.u === unita(fo.x)) ? v : null }
const fermo = () => T.has(fo.x.id) && !fo.nuovo && fo.p === primaP()
const cambioU = () => { const g = T.get(fo.x.id); return !fo.riv && g && unita(g) !== unita(fo.x) }
const dataCorso = () => fo.qc ?? (fermo() ? ultimoP()?.d ?? '' : fo.nuovo && fo.p > 3 ? annoC : giorno())
const spento = () => fo.s !== 'corso' ? '' : !fo.p ? `Prima scegli ${letto(fo.x) ? 'a che punto sei' : "l'episodio"}.` : cambioU() ? 'Il passaggio fra capitoli e volumi non va nel diario.' : fermo() && !ultimoP() ? 'Cambia il numero per segnare una data.' : ''
const dataOra = () => fo.s === 'corso' ? dataCorso() : dataScelta()
const modo = () => { const q = dataOra(); return fo.modo || (q === giorno() ? 'o' : q.length > 4 ? 'g' : q ? 'a' : 'n') }
const metteData = q => { fo.manca = 0; if (fo.s === 'corso') fo.qc = q; else fo.q = q }
function quandoDentro() {
  const no = spento(), q = dataOra(), m = no ? '' : modo(), o = giorno(), A = new Date().getFullYear()
  const b = (k, a, v, n) => `<button data-a="${a}"${v == null ? '' : ` data-v="${v}"`} aria-pressed="${m === k}"${no ? ' disabled' : ''}>${n}</button>`
  const sotto = no ? `<p class="m">${no}</p>` : m === 'o' ? `<p class="m">${new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>`
    : m === 'g' ? `<input id="fd" type="date" max="${o}" min="1950-01-01" value="${q.length > 4 ? q : ''}" aria-label="Giorno">`
    : m === 'a' ? `<div class="an" role="group" aria-label="Anno">${Array.from({ length: A - 1949 }, (_, i) => String(A - i)).map(a => `<button data-a="f-q" data-v="${a}" aria-pressed="${a === q}">${a}</button>`).join('')}</div>`
    : '<p class="m">Nel diario non comparirà.</p>'
  return `<div class="sg qs${no ? ' spento' : ''}" role="group" aria-label="Data">${b('o', 'f-q', o, 'Oggi')}${b('g', 'f-g', null, 'Giorno')}${b('a', 'f-alt', null, 'Anno')}${b('n', 'f-q', '', 'Non ricordo')}</div><div class="qz">${sotto}</div>${fo.manca ? '<p class="m" role="alert" style="margin:8px 0 0">Scegli un giorno, non dopo oggi.</p>' : ''}`
}
// si ridisegna solo questa parte, e solo se cambia: la rotella sopra puo' essere in movimento
function aggiornaQuando() {
  const w = $('qd'); if (!w) return; const h = quandoDentro(); if (w.dataset.h === h) return
  const f = w.contains(document.activeElement) ? document.activeElement.dataset : null; w.innerHTML = h; w.dataset.h = h; ascoltaQuando()
  if (f?.a) (w.querySelector(`[data-a="${f.a}"][data-v="${f.v}"]`) || w.querySelector(`[data-a="${f.a}"]`))?.focus({ preventScroll: true })
}
function ascoltaQuando() {
  const a = $('qd')?.querySelector('.an'), s = a?.querySelector('[aria-pressed=true]'); if (s) a.scrollLeft = s.offsetLeft - (a.clientWidth - s.offsetWidth) / 2
  // un giorno non valido non resta scritto facendo finta di niente: vale come non scelto
  $('fd')?.addEventListener('change', ev => { const v = ev.target.value, si = v && v >= '1950' && v <= giorno(); fo.modo = 'g'; if (fo.s === 'corso') fo.qc = si ? v : ''; else fo.q = si ? v : ''; if (si && fo.manca) { fo.manca = 0; $('qd').querySelector('[role=alert]')?.remove() } })
}
function foglio(fuoco) {
  const v = $('app').querySelector('.ov'); if (!fo) { v?.remove(); for (const d of [$('vi'), $('nav')]) d.inert = false; toast(); return }
  const { x, s, p } = fo, F = unico(x), sc = v?.querySelector('.bc')?.scrollTop || 0
  const sta = x.k === 'serie' && fo.nuovo !== undefined && fo.sta?.length ? `<h2 style="margin-top:0">Quale stagione?</h2><div class="pis">${fo.sta.map(z => `<button class="pi" data-a="f-sta" data-v="${z.s}" aria-pressed="${fo.scelta === z.s}">${z.s}${T.has(radiceS(x) + ':' + z.s) ? ' ✓' : ''}</button>`).join('')}<button class="pi" data-a="f-sta" data-v="0" aria-pressed="${fo.scelta === 0}">Tutta la serie</button></div><div style="height:16px"></div>` : fo.att ? '<p class="m">Carico le stagioni...</p>' : fo.errS ? `<p class="m">${ERR[fo.errS] || ERR.fonte} Le stagioni non si sono caricate.</p><button class="ln" data-a="f-ris">Riprova</button>` : ''
  const un = x.k === 'manga' && !fo.riv ? `<div class="pis wr" style="margin-top:14px;justify-content:center">${['cap', 'vol'].map(u => `<button class="pi" data-a="f-u" data-v="${u}" aria-pressed="${unita(x) === u}">${u === 'cap' ? 'Capitoli' : 'Volumi'}</button>`).join('')}</div>` : ''
  const numero = F || s === 'completati' && (fo.riv || totale(x)) ? '' : `<div class="ro"><span>${uno(x)}</span>${fo.scrivi ? `<input class="nx" id="nx" type="number" inputmode="numeric" min="0" max="20000" value="${p}" aria-label="${uno(x)}">` : `<div class="wh" id="wh" tabindex="0" role="spinbutton" aria-label="${uno(x)}" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="${maxi(x)}">${Array.from({ length: maxi(x) + 1 }, (_, i) => `<button data-a="f-nu" data-v="${i}" tabindex="-1"${i === p ? ' class="x"' : ''}>${i}</button>`).join('')}</div>`}<span>${fo.riv ? totaleR(T.get(x.id)) ? 'di ' + totaleR(T.get(x.id)) : '' : totale(x) ? 'di ' + totale(x) : usciti(x) ? usciti(x) + ' usciti' : ''}</span></div><div class="centro"><button class="ln" data-a="f-sc">${fo.scrivi ? 'Torna alla rotella' : 'Scrivi il numero'}</button></div>`
  const corso = s === 'corso' && !F, fin = s !== 'completati' && !corso ? '' : `<h2>${corso ? 'Quando ci sei arrivato?' : fo.riv ? `Quando l'hai ${rivisto(x).toLowerCase()}?` : F ? 'Quando l\'hai visto?' : 'Quando l\'hai finito?'}</h2><div id="qd">${quandoDentro()}</div>${corso && fo.riv ? '' : `<h2>${fo.riv ? 'Che voto gli dai stavolta?' : 'Che voto gli dai?'} <span>${corso ? 'Per ora' : fo.riv && T.get(x.id).v ? 'La prima: ' + virg(T.get(x.id).v) : 'Puoi saltarlo'}</span></h2>${voto()}`}`
  const h = `<button data-a="f-ch" aria-label="Chiudi senza salvare"></button><div class="bs k-${x.k}" role="dialog" aria-modal="true" aria-label="${e(nome(x))}"><button class="gp" data-a="f-ch" aria-label="Chiudi"></button><div class="bh">${cop(x)}<span><strong>${e(x.t)}</strong><small>${fo.riv ? `${fo.n != null ? fo.n + 2 : volte(T.get(x.id)) + 1}ª volta. ${T.get(x.id).q ? 'Resta fra i completati del ' + T.get(x.id).q.slice(0, 4) : 'Resta fra i completati'}` : e(sotto(x))}</small></span></div>${sta && !fo.sta ? sta : ''}<div class="sg${F ? ' tre' : ''}${fo.riv ? ' due' : ''}"${fo.riv && (F || fo.n != null) ? ' hidden' : ''} role="group" aria-label="Stato">${(fo.riv ? [['completati', 'Finito'], ['corso', letto(x) ? 'Lo sto rileggendo' : 'Lo sto rivedendo']] : Object.entries(NS)).filter(a => fo.riv || !F || a[0] !== 'corso').map(([k, n]) => `<button data-a="f-s" data-v="${k}" aria-pressed="${k === s}">${n}</button>`).join('')}</div><div class="bc">${!fo.riv && fo.ult === 'completati' && s === 'corso' ? `<p class="m" style="margin:14px 0 0">Così esce dai completati e perde la data. Se lo stai ${letto(x) ? 'rileggendo' : 'rivedendo'}, può restare dov'è.</p><button class="ln" data-a="f-rv">${letto(x) ? 'Lo sto rileggendo' : 'Lo sto rivedendo'}</button>` : ''}${fo.sta ? '<div style="height:16px"></div>' + sta : ''}${un}${numero}${fin}</div><div class="bb2">${fo.nuovo || fo.riv && fo.n == null ? '<button data-a="f-ch">Annulla</button>' : '<button data-a="f-ri">Rimuovi</button>'}<button data-a="f-ok"${fo.att ? ' disabled' : ''}>Salva</button></div></div>`
  if (v) { v.innerHTML = h; v.querySelector('.bs').style.animation = 'none'; v.querySelector('.bc').scrollTop = sc } else $('app').insertAdjacentHTML('beforeend', `<div class="ov">${h}</div>`)
  const O = $('app').querySelector('.ov'); guarda(O)
  for (const d of [$('vi'), $('nav')]) d.inert = true
  const w = $('wh'); if (w) {
    w.scrollTop = p * 50; let t = 0
    w.addEventListener('scroll', () => { const n = Math.min(maxi(fo?.x || x), Math.max(0, Math.round(w.scrollTop / 50))); if (!fo || $('wh') !== w) return; if (n !== fo.p) { w.querySelector('.x')?.classList.remove('x'); w.children[n]?.classList.add('x'); fo.p = n; w.setAttribute('aria-valuenow', n) } clearTimeout(t); t = setTimeout(() => { if (!fo || $('wh') !== w) return; if (regola()) statoNuovo(); else aggiornaQuando() }, 180) }, { passive: true })
    w.addEventListener('keydown', ev => { const k = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[ev.key]; if (k) { ev.preventDefault(); w.scrollTop = (fo.p + k) * 50 } })
  }
  ascoltaVoto()
  $('nx')?.addEventListener('input', ev => { fo.p = Math.min(20000, Math.max(0, parseInt(ev.target.value) || 0)); if (regola()) statoNuovo(); else aggiornaQuando() })
  if ($('qd')) $('qd').dataset.h = quandoDentro()
  ascoltaQuando()
  if (fuoco) (fo.riv ? O.querySelector('.bb2 [data-a="f-ok"]') : O.querySelector('.sg [aria-pressed=true]')).focus({ preventScroll: true })
}
// voto: dieci stelle da toccare o scorrere, mezzi compresi, e due pulsanti per aggiustare di mezzo punto
const STELLE = `<svg viewBox="0 0 240 24" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<path transform="translate(${i * 24})" d="M12 2.800l2.800 5.900 6.400.800-4.700 4.500 1.200 6.400-5.700-3.100-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.800z"/>`).join('')}</svg>`
const voto = () => `<div class="vv${fo.v ? '' : ' vuoto'}" id="vv"><div class="vr"><button data-a="f-vm" data-v="-0.5" aria-label="Mezzo punto in meno">−</button><b id="vn">${fo.v ? virg(fo.v) : 'Tocca o scorri le stelle'}</b><button data-a="f-vm" data-v="0.5" aria-label="Mezzo punto in più">+</button></div><div class="vs" id="vs" role="slider" tabindex="0" aria-label="Voto" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${fo.v || 0}" aria-valuetext="${fo.v ? virg(fo.v) : 'Nessun voto'}">${STELLE}<i style="clip-path:inset(0 ${100 - (fo.v || 0) * 10}% 0 0)">${STELLE}</i></div><button class="ln" data-a="f-v0">Togli il voto</button></div>`
function segnaVoto(v) {
  fo.v = v = v ? Math.min(10, Math.max(1, v)) : 0; const w = $('vs'); if (!w) return
  $('vv').classList.toggle('vuoto', !v); $('vn').textContent = v ? virg(v) : 'Tocca o scorri le stelle'; w.querySelector('i').style.clipPath = `inset(0 ${100 - v * 10}% 0 0)`; w.setAttribute('aria-valuenow', v); w.setAttribute('aria-valuetext', v ? virg(v) : 'Nessun voto')
}
function ascoltaVoto() {
  const w = $('vs'); if (!w) return
  const da = ev => { const r = w.getBoundingClientRect(); segnaVoto(Math.max(1, Math.ceil((ev.clientX - r.left) / r.width * 20) / 2)) }
  let giu = false, x0 = 0, mosso = false
  w.addEventListener('pointerdown', ev => { if (ev.button) return; giu = true; mosso = false; x0 = ev.clientX; try { w.setPointerCapture(ev.pointerId) } catch { } })
  // finche' il dito non va di lato potrebbe voler scorrere il pannello: il voto non si tocca
  w.addEventListener('pointermove', ev => { if (!giu || !mosso && Math.abs(ev.clientX - x0) < 6) return; mosso = true; da(ev) })
  w.addEventListener('pointerup', ev => { if (giu) da(ev); giu = false })
  w.addEventListener('pointercancel', () => { giu = false })
  w.addEventListener('keydown', ev => { const k = { ArrowRight: .5, ArrowUp: .5, ArrowLeft: -.5, ArrowDown: -.5 }[ev.key]; if (k) { ev.preventDefault(); segnaVoto((fo.v || .5) + k) } })
}
// dall'1 in poi e' In corso. Completato lo decide sempre chi usa l'app: il numero raggiunto non basta, l'opera puo' continuare
function regola() { if (fo.riv || fo.s !== 'iniziare' || fo.p < 1) return false; fo.s = 'corso'; return true }
function statoNuovo() { fo.modo = null; if (fo.s === 'completati' && !fo.riv && totale(fo.x)) fo.p = totale(fo.x); foglio() }
// pannello del rewatch: nuovo, in corso, oppure uno gia' finito da correggere (n)
function apriR(x, s, n) { statoR(x, s, n); history.pushState({ ...R, b: 1 }, ''); $('app').querySelector('.to')?.remove(); foglio(true) }
function statoR(x, s, n) {
  const y = copia(x), z = n == null ? null : x.riv[n], corso = n == null && rivede(x); y.p = corso ? x.rp : 0
  fo = { x: y, riv: 1, n, corso, s: s || (corso ? 'corso' : 'completati'), p: corso ? x.rp : 0, v: z?.v || 0, q: z ? z.q || '' : null, scrivi: maxi(y) > 600, ult: '' }
}
// le volte si contano in ordine di data, anche se registrate dopo; quelle senza data per prime
const inOrdine = l => l.sort((a, b) => a.q < b.q ? -1 : a.q > b.q ? 1 : a.i - b.i)
// corretta solo la data, a numero fermo: si sposta l'ultimo avanzamento (e l'inizio, se era insieme)
function dataMossa() { const v = fo.qc != null && !spento() && fermo() && ultimoP(); return v && v.d !== fo.qc ? D.filter(z => z === v || z.id === v.id && z.k === 's' && z.n && z.s === 'corso' && z.d === v.d) : [] }
function salvaR() {
  const f = fo, prima = copia(T.get(f.x.id)), y = copia(prima), t = totaleR(prima); let ev = [], tolti = [], testo
  if (f.n != null) {
    const z = y.riv[f.n], q = dataScelta(); if (q !== z.q) { tolti = D.filter(v => v.id === y.id && v.r === z.i && v.d === z.q); ev = tolti.map(v => ({ ...v, d: q })) } z.q = q; z.v = f.v; y.riv = inOrdine(y.riv); testo = 'rewatch corretto'
  } else {
    const r = y.ri || nuovoI(), a = prima.rp || 0, fin = f.s === 'completati', mosso = fin ? [] : dataMossa(), b = fin ? unico(y) ? 1 : t || a : f.p, d = fin ? dataScelta() : dataCorso(); tolti = mosso; ev = mosso.map(v => ({ ...v, d })); delete y.rp; delete y.ri
    if (a !== b) ev.push({ k: 'p', d, h: Date.now(), a, b, u: unico(y) ? 'film' : unita(y), m: y.dur || 0, r, ...(Math.abs(b - a) > 1 ? { g: 1 } : {}) })
    if (fin) { y.riv = inOrdine([...(y.riv || []), { i: r, q: d, v: f.v }]); ev.push({ k: 'r', d, h: Date.now(), r }); testo = `${volte(y)}ª volta` } else { y.rp = b; y.ri = r; testo = `${rivedendo(y).toLowerCase()}, ${uno(y).toLowerCase()} ${b}` }
  }
  cambia(prima, y, ev, `${nome(y)}: ${testo}`, tolti); via(); chiudi(); proteggi()
}
function chiudi() { fo = null; foglio(); if (history.state?.b) history.back(); else disegna() }
function salva() {
  // «Giorno» senza un giorno: salvare terrebbe di nascosto un'altra data
  if ((fo.s === 'completati' || fo.s === 'corso' && !unico(fo.x) && !spento()) && modo() === 'g' && dataOra().length < 5) { fo.manca = 1; aggiornaQuando(); return $('fd')?.focus() }
  if (fo.riv) return salvaR()
  const f = fo, prima = copia(T.get(f.x.id)), x = prima ? { ...copia(prima), ...copia({ u: f.x.u, px: f.x.px, nm: f.x.nm, nmx: f.x.nmx }) } : copia(f.x)
  if (prima && !f.x.nm) delete x.nm; if (prima && !f.x.nmx) delete x.nmx
  x.s = f.s; x.p = f.p; x.v = f.v || 0
  if (x.s === 'completati') { x.q = dataScelta(); x.p = totale(x) || f.p; if (prima?.s !== 'completati') annoU = x.q === giorno() ? 'oggi' : x.q } else { x.q = ''; if (x.s === 'iniziare') x.p = 0; if (unico(x)) x.p = 0 }
  if (x.pm != null && x.pm !== x.p) delete x.pm
  const dc = x.s === 'corso' ? dataCorso() : null, mosso = x.s === 'corso' ? dataMossa() : []; if (!prima && x.s === 'corso' && x.p > 3 && f.qc != null && f.qc.length < 5) annoC = f.qc
  const nuovo = !prima; if (nuovo) { x.uv = usciti(x); delete x.vuole }
  const det = x.s === 'corso' && !unico(x) && x.p ? `, ${uno(x).toLowerCase()} ${x.p}` : ''
  // corretta la data di un titolo gia' finito: si sposta anche quello che nel diario aveva la vecchia
  const sposta = prima?.s === 'completati' && x.s === 'completati' && prima.q !== x.q ? D.filter(v => v.id === x.id && !v.r && !v.n && (v.d || '') === (prima.q || '')) : mosso
  if (x.s !== 'completati') { delete x.rp; delete x.ri } else if (x.rp != null && unita(prima) !== unita(x)) x.rp = 0
  cambia(prima, x, [...sposta.map(v => ({ ...v, d: mosso.length ? dc : x.q, ...(mosso.length && v.k === 'p' && !v.a && v.b > 3 && v.g ? { n: 1 } : {}) })), ...eventi(prima, x, dc)], `${nome(x)}: ${NS[x.s]}${det}`, sposta); via(); chiudi(); proteggi()
  if (nuovo) { VISTI.delete(x.id); salvaCopertina(x); arricchisci(x).then(n => applica(x.id, n), () => { }).then(() => salvaCopertina(T.get(x.id) || {})) }
  if (f.cop) scrivi({ cop: [[x.id, f.cop]] }).then(() => { dimentica(x.id); disegna() }, nonSalvato)
}
// dati arrivati dalla fonte: non toccano mai stato, numeri, voti e note
function applica(id, n, zitto) {
  const x = T.get(id); if (!x) return; n ||= {}
  for (const k in n) if (n[k] !== undefined) x[k] = n[k]
  x.agg = Date.now(); const nuove = novitaDi(x); if (nuove.length) M.novita = [...nuove, ...M.novita].slice(0, 100)
  scrivi({ put: [x], meta: !!nuove.length }).catch(nonSalvato)
  if (!zitto && !fo && !staScrivendo()) disegna()
}
const staScrivendo = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)
let chiesto = false
function proteggi() { if (!chiesto) { chiesto = true; navigator.storage?.persist?.().catch(() => { }) } }

// ---- novità: confronta gli episodi usciti con l'ultima volta
function novitaDi(x) {
  const r = [], u = usciti(x), o = giorno()
  if (x.uv == null) { x.uv = u } else if (u > x.uv) {
    if (x.s === 'corso' && u > x.p) r.push({ id: x.id, t: nome(x), d: x.ep?.[u - 1] || o, x: u - x.uv === 1 ? `${uno(x)} ${u} disponibile` : `${u - x.uv} ${UNI[unita(x)][1]} nuovi` })
    else if (x.s === 'iniziare' && !x.uv) r.push({ id: x.id, t: nome(x), d: x.ep?.[0] || o, x: 'È iniziato' })
    x.uv = u
  } else if (u < x.uv) x.uv = u
  if (x.k === 'serie' && x.st && x.sm) { if (x.smv != null && x.sm > x.smv && x.s !== 'drop' && ![...T.values()].some(z => z.tv?.[0] === x.tv[0] && z.k === 'serie' && z.st > x.st)) r.push({ id: x.id, t: nome(x), d: o, x: `Stagione ${x.sm} disponibile`, st: x.sm }); x.smv = x.sm }
  return r
}
function controllaDate() {
  const put = [], n = []; for (const x of T.values()) { if (!x.ep) continue; const v = x.uv; n.push(...novitaDi(x)); if (x.uv !== v) put.push(x) }
  if (n.length) M.novita = [...n, ...M.novita].slice(0, 100)
  if (put.length) scrivi({ put, meta: true }).catch(nonSalvato)
}
const epCoerenti = x => { if (x.n && x.ep.length > x.n) x.ep = x.ep.slice(0, x.n) }
// Un seguito nuovo degli anime completati o in corso, quando cambia l'elenco
async function controllaSeguiti() {
  const a = [...T.values()].filter(x => x.k === 'anime' && x.id[0] === 'a'); if (!a.length) return
  const el = await elenco(), put = [], n = [], gia = new Set(M.novita.map(z => z.y))
  for (const x of a) {
    if (x.rv0 === el.v) continue; const i = el.pos.get(x.id.slice(1)); if (i === undefined) continue
    const f = daElenco(i); x.rv0 = el.v; put.push(x)
    for (const k of ['n', 'us', 'cont', 'att']) if (f[k]) x[k] = f[k]; else if (k === 'n') x.n = 0; else delete x[k]
    if (!x.cont) delete x.ep; else if (x.ep) epCoerenti(x)
    if (x.s !== 'completati' && x.s !== 'corso') { delete x.rv; continue }
    const usciteR = el.a[i][14].map(k => el.pos.get(k)).filter(j => j !== undefined && [0, 1, 3].includes(el.a[j][4]) && el.a[j][6] < 2 && el.a[j][13] > 5).map(j => el.a[j][0])
    if (x.rv) for (const k of usciteR) if (!x.rv.includes(k) && !T.has('a' + k) && !gia.has('a' + k)) { const y = daElenco(el.pos.get(k)); gia.add(y.id); n.push({ id: x.id, t: nome(x), d: giorno(), x: `È uscito ${y.t}`, y: y.id }) }
    x.rv = usciteR
  }
  if (n.length) M.novita = [...n, ...M.novita].slice(0, 100)
  if (put.length) await scrivi({ put, meta: !!n.length })
  if (n.length && !fo && !staScrivendo()) disegna()
}
let giro = false
async function aggiornaFonti() {
  if (giro || !navigator.onLine) return; giro = true
  try {
    const ora = Date.now(), l = [...T.values()].filter(x => { const o = ogni(x); return o && ora - (x.agg || 0) > o * 36e5 && (x.k === 'manga' || x.k === 'fumetti' || M.chiave && x.tv) || !x.agg && x.k !== 'fumetti' && !x.man && (x.k === 'manga' || M.chiave && (x.tv || x.film)) }).sort((a, b) => (a.agg || 0) - (b.agg || 0)).slice(0, 60)
    for (const x of l) { try { applica(x.id, await arricchisci(x, !!x.agg), true) } catch (er) { if (['rete', 'troppe', 'chiave', 'senza'].includes(er.tipo)) { if (er.tipo !== 'chiave') break } else if (T.has(x.id)) { x.agg = ora } } await new Promise(ok => setTimeout(ok, 350)) }
    if (l.length && !fo && !staScrivendo() && ['home', 'nov', 'liste'].includes(R.p)) disegna()
    // copertine che mancano ancora, per esempio dopo un ripristino
    const ci = new Set(await prom((await conDb()).transaction('copertine').objectStore('copertine').getAllKeys())), m = [...T.values()].filter(x => x.c && !ci.has(x.id))
    if (!avviso && !fo) { const or = [...ci].filter(k => !T.has(k)); if (or.length) { const t = (await conDb()).transaction('copertine', 'readwrite'); for (const k of or) t.objectStore('copertine').delete(k); await fine(t) } }
    for (let i = 0; i < m.length; i += 3) await Promise.all(m.slice(i, i + 3).map(salvaCopertina))
    await controllaSeguiti()
  } catch (er) { console.error(er) } finally { giro = false }
}
async function controllaVersione() { try { const v = await prendi('versione.json', { cache: 'no-store', attesa: 8000 }); if (v.app && v.app !== VERSIONE) { avvisoV = true; if (!avviso) toast() } if (EL && v.elenco && v.elenco !== EL.v) { EL = null; caricaEl = null } } catch { } }

// ---- azioni
function aggiungi1(x, n) {
  const t = totale(x); if (n > 0 && t && x.p + n >= t && (unita(x) !== 'ep' || !x.ep?.length || usciti(x) >= t)) return apri(x, 'completati')
  if (x.p + n < 0) return
  const prima = copia(x), y = copia(x); y.p += n; delete y.pm
  cambia(prima, y, eventi(prima, y), `${nome(y)}: ${uno(y).toLowerCase()} ${y.p}`); via(); proteggi(); disegna()
}
// +1 del rewatch: all'ultimo episodio chiede data e voto
function avantiR(x, n) {
  if (n > 0 && totaleR(x) && x.rp + n >= totaleR(x)) return apriR(x, 'completati'); if (x.rp + n < 0) return
  const y = copia(x); y.rp += n; cambia(copia(x), y, [{ k: 'p', d: giorno(), h: Date.now(), a: x.rp, b: y.rp, u: unita(x), m: x.dur || 0, r: x.ri }], `${nome(x)}: rewatch, ${uno(x).toLowerCase()} ${y.rp}`); via(); disegna()
}
const AZ = {
  rivisto(d) { apriR(T.get(d.id)) }, volta(d) { apriR(T.get(d.id), 'completati', +d.v) }, piur(d) { avantiR(T.get(d.id), 1) }, menor(d) { avantiR(T.get(d.id), -1) },
  smetti(d) { const x = T.get(d.id), y = copia(x); delete y.rp; delete y.ri; cambia(copia(x), y, [], `${nome(x)}: rewatch interrotto`); via(); disegna() },
  async installa() { const i = installa; if (!i) return; installa = null; try { await i.prompt(); await i.userChoice } catch { } disegna() }, noinst() { M.noInst = 1; salvaMeta(); disegna(); dico('Lo ritrovi nelle impostazioni.') },
  solofin() { soloFin = !soloFin; quantiD = 150; disegna(0) }, filtrod(d) { filtroD = d.v; quantiD = 150; disegna(0) },
  vai(d) { if (d.v === 'diario') quantiD = 150; if (d.v === R.p && !d.id) { $('vi').scrollTo({ top: 0, behavior: 'smooth' }); return } fotoM = null; if (d.v === 'mano') return vai({ p: 'mano', id: d.id, k: filtro === 'fs' ? 'film' : filtro === 'tutto' ? 'fumetti' : filtro, t: d.id ? '' : C.q.trim() }); vai({ p: d.v }); if (d.v === 'piu' && !C.q) $('cerca').focus() },
  indietro: tornaIndietro, scheda(d) { vai({ p: 'scheda', id: d.id }) }, apri(d) { const x = scheda(d.id); if (x) apri(x) },
  mondo(d) { mondo = d.v; if (!MO[mondo][1].includes(tipo)) tipo = MO[mondo][1][0]; disegna(R.p === 'liste' ? 0 : undefined) },
  lista(d) { st = d.v; lente = false; cercaL = ''; const c = k => [...T.values()].filter(x => gruppo(x) === k && x.s === st).length, [a, b] = MO[mondo][1]; if (![a, b].includes(tipo) || !c(tipo)) tipo = c(a) || !c(b) ? a : b; vai({ p: 'liste' }) },
  st(d) { st = d.v; disegna(0) }, tipo(d) { tipo = d.v; disegna(0) },
  lente() { lente = !lente; cercaL = ''; disegna(0); if (lente) $('filtra').focus() },
  piu1(d) { aggiungi1(T.get(d.id), 1) }, meno1(d) { aggiungi1(T.get(d.id), -1) },
  async annulla() { const id = avviso?.id; clearTimeout(tm); annulla(); if (id && T.has(id)) salvaCopertina(T.get(id)); disegna() },
  aggiorna() { location.reload() }, caso() { const l = [...T.values()].filter(x => x.s === 'iniziare' && x.id !== caso); caso = l.length ? l[Math.floor(Math.random() * l.length)].id : caso; if (!caso) return dico('Non hai niente in Da iniziare.'); disegna(); $('vi').scrollTop = $('vi').scrollHeight },
  solo(d) { solo = d.v === 'n'; disegna() }, lette() { for (const n of M.novita) n.l = 1; salvaMeta(); disegna() },
  novita(d) { const n = M.novita[d.i]; n.l = 1; salvaMeta(); const x = T.get(n.id); if (n.y) return elenco().then(el => { const i = el.pos.get(n.y.slice(1)); if (T.has(n.y)) vai({ p: 'scheda', id: n.y }); else if (i !== undefined) { disegna(); apri(ricorda([daElenco(i)])[0]) } }, () => dico(ERR.rete)); if (!x) { disegna(); return dico('Questo titolo non è più nella tua lista.') } if (n.st) { disegna(); return apri({ id: radiceS(x), k: 'serie', t: x.t, o: x.o, y: x.y, s: '', p: 0, v: 0, q: '', c: x.c, tv: x.tv, trama: x.trama, tl: x.tl, vuole: n.st }) } vai({ p: 'scheda', id: n.id }) },
  pref(d) { const x = T.get(d.id); x.pref = x.pref ? 0 : 1; M.dopoCopia++; scrivi({ put: [x], meta: true }).catch(nonSalvato); disegna() },
  inpari(d) { const x = T.get(d.id); if (x.pm === x.p && x.pm != null) delete x.pm; else x.pm = x.p; scrivi({ put: [x] }).catch(nonSalvato); disegna() },
  trama() { $('trama').classList.add('tutta'); $('tuttaT').hidden = true },
  filtro(d) { filtro = d.v; disegna(); if (d.v === 'fumetti' && C.fumetti === 'fermo') cercaF() }, riprova() { filtro === 'fumetti' ? cercaF() : cerca(true) }, anno(d) { annoS = d.v; disegna() },
  async copia() {
    // iPhone accetta la condivisione solo subito dopo il tocco: se la preparazione e' stata lunga, si ritenta con il file pronto
    const f = pronta || new File([await faiCopia()], `segnalibro-${giorno()}.json`, { type: 'application/json' }); pronta = null; let ok = false
    try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); ok = true } } catch (er) { if (er.name === 'AbortError') return dico('Copia annullata.'); if (er.name === 'NotAllowedError' && navigator.userActivation?.isActive === false) { pronta = f; setTimeout(() => pronta = null, 30000); return dico('La copia è pronta: tocca di nuovo Salva copia.') } }
    if (!ok) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000) }
    M.copia = new Date().toISOString(); M.dopoCopia = 0; await salvaMeta(); disegna(); dico(ok ? 'Copia consegnata.' : 'Copia scaricata.')
  },
  ripristina() { $('file').click() },
  async chiave() {
    const k = $('chiave').value.trim(), o = $('esitoC'); if (!k) { o.textContent = 'Incolla prima la chiave.'; return } o.textContent = 'Provo la chiave...'
    try { const g = await entra(k); M.chiave = k; M.gettone = g; await salvaMeta(); disegna(); $('esitoC').textContent = 'La chiave funziona.'; C.fs = null; if (C.q) cerca(true); aggiornaFonti() } catch (er) { o.textContent = er.tipo === 'rete' ? ERR.rete + ' La chiave non è stata salvata.' : 'TheTVDB non accetta questa chiave. Controlla di averla copiata tutta.' }
  },
  async codice() {
    const k = $('codice').value.trim(), o = $('esitoF'); if (!k) { o.textContent = 'Incolla prima il codice.'; return } o.textContent = 'Provo il codice...'
    try { const r = await daPonte('/prova', { codice: k }); M.codice = k; await salvaMeta(); disegna(); $('esitoF').textContent = r.ok ? 'Il codice funziona: ora puoi cercare i fumetti.' : r.stato === 401 || r.stato === 403 ? 'Il codice è giusto, ma il sito dei fumetti non accetta email o password del passaggio.' : 'Il codice è giusto, ma il sito dei fumetti ora non risponde. Riprova più tardi.'; if (C.q) cerca(true) } catch (er) { o.textContent = er.tipo === 'codice' ? 'Codice sbagliato. Controlla di averlo copiato tutto.' : (er.tipo === 'rete' ? ERR.rete : 'Il passaggio non risponde bene.') + ' Il codice non è stato salvato.' }
  },
  viacodice() { M.codice = ''; salvaMeta(); disegna(); $('esitoF').textContent = 'Codice tolto da questo telefono.' },
  viachiave() { M.chiave = ''; M.gettone = ''; salvaMeta(); disegna(); $('esitoC').textContent = 'Chiave tolta da questo telefono.' },
  foto(d) { const f = $('immagine'); f.dataset.per = d.v; f.click() }, viafoto(d) { leggiChi(); M[d.v] = ''; salvaMeta(); disegna() },
  salvachi() { leggiChi(); salvaMeta(); tornaIndietro() },
  manok(d) { const t = $('mt').value, y = $('my').value; R = { ...R, k: d.v, t }; history.replaceState(R, ''); disegna(); $('my').value = y },
  async salvamano() {
    const t = $('mt').value.trim(), n = i => { const v = parseInt($(i)?.value); return v > 0 && v <= 20000 ? v : 0 }, y = n('my'), x0 = R.id && T.get(R.id)
    if (!t) { $('esitoM').textContent = 'Scrivi il titolo.'; return } if (y && (y < 1800 || y > 2100)) { $('esitoM').textContent = 'Controlla l\'anno.'; return }
    if (x0) {
      x0.t = t; x0.y = y || x0.y; if ($('mn')) { if (x0.man) { x0.n = n('mn'); if (x0.k === 'manga') x0.nm = x0.n } else if (n('mn')) x0.nm = n('mn'); else delete x0.nm } if ($('md') && n('md')) x0.dur = n('md'); if (fotoM) x0.mia = 1
      M.dopoCopia++; await scrivi({ put: [x0], meta: true, cop: fotoM ? [[x0.id, fotoM]] : [] }).catch(nonSalvato); dimentica(x0.id); fotoM = null; dico('Corretto.'); return tornaIndietro()
    }
    const x = { id: 'n' + Date.now().toString(36), k: R.k, t, y, n: unico({ k: R.k }) ? 1 : n('mn'), s: '', p: 0, v: 0, q: '', man: 1, gen: [] }; if (n('md')) x.dur = n('md'); if (x.k === 'manga') { x.u = 'cap'; x.nt = {}; if (x.n) x.nm = x.n } if (fotoM) x.mia = 1
    const c = fotoM; fotoM = null; ricorda([x]); apri(x); fo.cop = c; fo.mano = 1
  },
  // dentro il pannello
  'f-ch': chiudi, 'f-ok'() { const m = fo.mano; salva(); if (m) addEventListener('popstate', () => tornaIndietro(), { once: true }) },
  'f-ri'() { const x = T.get(fo.x.id); if (fo.riv) { const y = copia(x), [z] = y.riv.splice(fo.n, 1); if (!y.riv.length) delete y.riv; cambia(copia(x), y, [], `${nome(x)}: rewatch tolto`, D.filter(v => v.id === x.id && v.r === z.i)); via(); return chiudi() } cambia(copia(x), null, [], `${nome(x)}: rimosso`); via(); const sch = R.p === 'scheda' && R.id === x.id; chiudi(); if (sch) addEventListener('popstate', () => tornaIndietro(), { once: true }) },
  'f-nu'(d) { $('wh').scrollTo({ top: d.v * 50, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) },
  'f-rv'() { statoR(T.get(fo.x.id), 'corso'); foglio(true) },
  'f-sc'() { fo.scrivi = !fo.scrivi; if (!fo.scrivi) fo.p = Math.min(fo.p, maxi(fo.x)); foglio(); if (fo.scrivi) { $('nx').focus(); $('nx').select() } },
  'f-s'(d) { fo.modo = null; fo.manca = 0; if (fo.riv) { if (d.v === 'corso' && totaleR(T.get(fo.x.id)) && fo.s === 'completati' && fo.p >= totaleR(T.get(fo.x.id))) fo.p = T.get(fo.x.id).rp || 0; fo.s = d.v; return foglio() } const t = totale(fo.x); if (d.v === 'completati' && fo.s !== 'completati') fo.pp = fo.p; const era = fo.s; fo.s = d.v; if (d.v === 'completati') fo.p = t || fo.p || usciti(fo.x); else if (d.v === 'iniziare') fo.p = 0; else if (era === 'completati') fo.p = fo.pp ?? fo.p; foglio() },
  'f-q'(d) { fo.modo = null; metteData(d.v); aggiornaQuando() }, 'f-g'() { fo.modo = 'g'; fo.manca = 0; aggiornaQuando(); const i = $('fd'); i?.focus({ preventScroll: true }); try { i?.showPicker() } catch { } },
  'f-alt'() { fo.modo = null; const u = fo.s === 'corso' ? annoC : annoU; metteData(dataOra().slice(0, 4) || (/^\d{4}/.test(u) ? u.slice(0, 4) : String(new Date().getFullYear()))); aggiornaQuando() },
  'f-vm'(d) { segnaVoto(fo.v + +d.v) }, 'f-v0'() { segnaVoto(0); $('vs').focus({ preventScroll: true }) },
  'f-u'(d) { const x = fo.x; if (unita(x) === d.v) return; const p = fo.p; fo.p = x.px || 0; x.px = p; x.u = d.v; fo.modo = null; if (x.nm) { const m = x.nm; if (x.nmx) x.nm = x.nmx; else delete x.nm; x.nmx = m } if (fo.s === 'completati') fo.p = totale(x) || fo.p; fo.scrivi = maxi(x) > 600; foglio() },
  'f-sta'(d) { scegliStagione(+d.v); foglio() }, 'f-ris'() { caricaStagioni() }
}
function leggiChi() { if ($('nome')) { M.nome = $('nome').value.trim(); M.frase = $('frase').value.trim() } }
$('app').addEventListener('click', ev => {
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return
  const d = { ...b.dataset }, r = AZ[d.a]?.(d); r?.catch?.(nonSalvato)
  if (fo && d.a.startsWith('f-') && !document.contains(b)) [...$('app').querySelectorAll(`.ov [data-a="${d.a}"]`)].find(z => z.dataset.v === d.v)?.focus({ preventScroll: true })
})
$('app').addEventListener('input', ev => {
  if (ev.target.id === 'cerca') { C.q = ev.target.value; cerca() }
  if (ev.target.id === 'filtra') { cercaL = ev.target.value; const n = ev.target.selectionStart; disegna(0); const f = $('filtra'); f.focus(); f.setSelectionRange(n, n) }
})
addEventListener('keydown', ev => { if (ev.key === 'Escape') { if (chiudiR) chiudiR(); else if (fo) chiudi() } if (ev.key === 'Enter' && ev.target.id === 'cerca') ev.target.blur() })
$('vi').addEventListener('scroll', () => { const v = $('vi'); if (altreD && R?.p === 'diario' && !fo && v.scrollTop + v.clientHeight > v.scrollHeight - 1500) { quantiD += 300; disegna() } }, { passive: true })
$('app').addEventListener('change', ev => { if (ev.target.id === 'annoD') { annoD = ev.target.value; quantiD = 150; disegna(0) } })
$('file').addEventListener('change', async ev => {
  const f = ev.target.files[0]; ev.target.value = ''; if (!f) return
  let c; try { c = controllaCopia(await f.text()) } catch (er) { return dico('Copia non valida: ' + (er instanceof SyntaxError ? 'il file non si legge.' : er.message + '.')) }
  if (T.size) { $('app').insertAdjacentHTML('beforeend', `<div class="ov" id="conf"><button aria-label="Annulla"></button><div class="bs" role="alertdialog" aria-label="Conferma ripristino"><h1 style="margin:10px 0 10px">Sostituire le tue liste?</h1><p>Ora hai ${T.size} titoli. La copia${c.fatta ? ` del ${dataBreve(giorno(new Date(c.fatta)))}` : ''} ne ha ${c.titoli.length} e prende il loro posto.</p><div class="bb2"><button>Annulla</button><button id="sost">Sostituisci</button></div></div></div>`); const si = await new Promise(ok => $('conf').addEventListener('click', z => { z.stopPropagation(); const b = z.target.closest('button'); if (b) ok(b.id === 'sost') })); $('conf').remove(); if (!si) return }
  try { await ripristina(c); for (const id of [...URLS.keys()]) dimentica(id); inCorso.clear(); disegna(0); dico(`Ripristinati ${T.size} titoli.`); via(); aggiornaFonti() } catch (er) { nonSalvato(er) }
})
// foto e sfondo: si sposta con un dito, si ingrandisce con due o con la barra. Piu' piccola del riquadro, intorno resta la stessa foto sfocata
let chiudiR = null
async function ritaglio(file, per) {
  const g = await piccola(file, 2000), u = URL.createObjectURL(new Blob([g.b], { type: g.t })), i = new Image(); i.src = u; i.alt = ''; i.draggable = false
  try {
    await i.decode(); chiudiR?.(); leggiChi()
    const tondo = per === 'ritratto', v = document.createElement('div'); v.className = 'ov'; v.id = 'rit'
    v.innerHTML = `<div class="bs" role="dialog" aria-modal="true" aria-label="${tondo ? 'Sistema la foto' : 'Sistema lo sfondo'}"><h1 style="margin:10px 0 6px">${tondo ? 'Sistema la foto' : 'Sistema lo sfondo'}</h1><p class="m">Trascina per spostarla. Con due dita o con la barra la rimpicciolisci e la ingrandisci.</p><div class="rq ${per}"><canvas></canvas></div><label class="zo">Grandezza<input type="range" min="0" max="100" step="0.5"></label><div class="bb2" style="margin-top:6px"><button>Annulla</button><button>Usa questa</button></div></div>`
    $('app').append(v); for (const d of [$('vi'), $('nav')]) d.inert = true
    const q = v.querySelector('.rq'), b = v.querySelector('input'), [no, si] = v.querySelectorAll('.bb2 button'), W = q.clientWidth, H = q.clientHeight, w = i.naturalWidth, h = i.naturalHeight
    const pieno = Math.max(W / w, H / h), min = Math.min(W / w, H / h), max = pieno * 4, fra = (x, a, z) => Math.min(z, Math.max(a, x)); let z = pieno, x = 0, y = 0
    // lo sfondo sfocato: la foto ridotta a pochi punti e ringrandita
    const velo = document.createElement('canvas'); velo.width = 16; velo.height = Math.max(2, Math.round(16 * H / W)); { const k = Math.max(velo.width / w, velo.height / h); velo.getContext('2d').drawImage(i, (velo.width - w * k) / 2, (velo.height - h * k) / 2, w * k, h * k) }
    const dipingi = (c, k) => { c.width = Math.round(W * k); c.height = Math.round(H * k); const t = c.getContext('2d'); t.imageSmoothingQuality = 'high'; t.drawImage(velo, 0, 0, c.width, c.height); t.fillStyle = '#0005'; t.fillRect(0, 0, c.width, c.height); t.drawImage(i, (W / 2 + x - w * z / 2) * k, (H / 2 + y - h * z / 2) * k, w * z * k, h * z * k) }
    const tela = q.querySelector('canvas'); let att = 0
    const mostra = () => { const a = Math.abs(w * z - W) / 2, o = Math.abs(h * z - H) / 2; x = fra(x, -a, a); y = fra(y, -o, o); b.value = Math.log(z / min) / Math.log(max / min) * 100; att ||= requestAnimationFrame(() => { att = 0; dipingi(tela, Math.min(2, devicePixelRatio || 1)) }) }
    const scala = (n, mx = 0, my = 0) => { n = fra(n, min, max); x = mx + (x - mx) * n / z; y = my + (y - my) * n / z; z = n; mostra() }
    const dita = new Map(), medio = () => { const l = [...dita.values()], r = q.getBoundingClientRect(); return { x: l.reduce((s, p) => s + p[0], 0) / l.length - r.left - W / 2, y: l.reduce((s, p) => s + p[1], 0) / l.length - r.top - H / 2, d: l.length > 1 ? Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) : 0 } }
    q.addEventListener('pointerdown', ev => { if (dita.size < 2) { dita.set(ev.pointerId, [ev.clientX, ev.clientY]); q.setPointerCapture(ev.pointerId) } })
    q.addEventListener('pointermove', ev => { if (!dita.has(ev.pointerId)) return; const a = medio(); dita.set(ev.pointerId, [ev.clientX, ev.clientY]); const n = medio(); x += n.x - a.x; y += n.y - a.y; if (a.d && n.d) scala(z * n.d / a.d, n.x, n.y); else mostra() })
    for (const t of ['pointerup', 'pointercancel']) q.addEventListener(t, ev => dita.delete(ev.pointerId))
    q.addEventListener('wheel', ev => { ev.preventDefault(); scala(z * Math.exp(-ev.deltaY / 500)) }, { passive: false })
    b.addEventListener('input', () => scala(min * (max / min) ** (b.value / 100))); mostra(); si.focus({ preventScroll: true })
    const ok = await new Promise(f => { chiudiR = () => f(false); no.onclick = () => f(false); si.onclick = () => f(true) })
    if (!ok) return null
    const c = document.createElement('canvas'); dipingi(c, (tondo ? 400 : 1200) / W)
    return c.toDataURL('image/jpeg', .85)        // toBlob a schermo fermo puo' restare in attesa
  } finally { chiudiR = null; $('rit')?.remove(); if (!fo) for (const d of [$('vi'), $('nav')]) d.inert = false; URL.revokeObjectURL(u) }
}
$('immagine').addEventListener('change', async ev => {
  const f = ev.target.files[0], per = ev.target.dataset.per; ev.target.value = ''; if (!f) return
  try {
    const c = per === 'copertina' ? await piccola(f) : await ritaglio(f, per); if (!c) return
    if (per === 'copertina') { fotoM = c; for (const b of $('vi').querySelectorAll('[data-a="foto"]')) b.textContent = 'Copertina scelta. Cambiala' } else { M[per] = c; await salvaMeta(); disegna() }
  } catch { dico('Non riesco a leggere questa immagine.') }
})
canale && (canale.onmessage = async () => { if (!pronto || fo || staScrivendo()) return; await leggiTutto(); disegna() })
addEventListener('pagehide', () => { if (notaT) salvaNota() })
document.addEventListener('visibilitychange', async () => { if (!pronto) return; if (document.visibilityState === 'hidden') { if (notaT) salvaNota(); lasciaDb() } else { try { await leggiTutto() } catch (er) { console.warn(er) } controllaDate(); if (!fo && !staScrivendo()) disegna(); controllaVersione(); aggiornaFonti() } })
// con la tastiera aperta l'app si accorcia, così Salva resta visibile
self.visualViewport?.addEventListener('resize', () => { const v = visualViewport, t = v.scale < 1.05 && innerHeight - v.height > 120; $('app').style.height = t ? v.height + 'px' : ''; if (t) scrollTo(0, 0) })
addEventListener('online', () => { if (!pronto) return; aggiornaFonti(); if (C.q && R.p === 'piu') cerca(true) })

;(async () => {
  const tardi = setTimeout(() => { $('vi').innerHTML = `<h1>La memoria non risponde</h1><p class="m" style="margin:12px 0">Se Segnalibro è aperto anche in un'altra scheda, chiudila: questa pagina si sblocca da sola. Altrimenti chiudi il browser dalle app recenti e riaprilo. Le tue liste sono ancora sul telefono: non cancellare i dati e non togliere l'app. Versione ${e(VERSIONE)}.</p><button class="bu" data-a="aggiorna">Riprova</button>` }, 5000)
  try { await conDb(); await leggiTutto() } catch (er) { clearTimeout(tardi); console.error(er); $('vi').innerHTML = '<h1>Non riesco ad aprire i dati</h1><p class="m" style="margin-top:12px">La memoria del browser non è disponibile. Se stai navigando in privato, apri l\'app dall\'icona sulla Home.</p>'; return }
  pronto = true; clearTimeout(tardi); ultimoI = D.reduce((m, v) => Math.max(m, v.i), 0); try { controllaDate() } catch (er) { console.warn(er) }
  history.replaceState({ p: 'home', radice: 1 }, ''); R = history.state; disegna(0)
  if (T.size) proteggi()
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(er => console.warn('uso senza rete non disponibile', er))
  controllaVersione(); setTimeout(() => { elenco().catch(() => { }).then(aggiornaFonti) }, 1200)
})()
