const { prova, vale, esci } = require('./base.cjs'); (async () => {
await Promise.all([prova('anime', async ({ p, A, id, nav, toast, stato, cerca, salva, db }) => {
  await cerca('vinland', 'am37521'); vale('un titolo nuovo parte da iniziare', await stato(), 'Da iniziare')
  await p.evaluate(() => { document.getElementById('wh').scrollTop = 250 }); await p.waitForTimeout(400); vale('episodio 5 porta In corso', await stato(), 'In corso')
  await salva(); vale('conferma', await toast(), 'Vinland Saga: In corso, episodio 5')
  vale('si resta nella ricerca', await p.inputValue('#cerca'), 'vinland')
  await nav('home'); vale('compare in Continua', await p.locator('#vi .ri strong').allTextContents(), ['Vinland Saga'])
  await id('piu1', 'am37521').click(); await id('piu1', 'am37521').click(); vale('+1 due volte', await toast(), 'Vinland Saga: episodio 7'); await A('annulla').click(); vale('annulla un +1', (await db('titoli'))[0].p, 6)
  await id('apri', 'am37521').click(); await p.evaluate(() => { document.getElementById('wh').scrollTop = 24 * 50 }); await p.waitForTimeout(450); vale('ultimo episodio porta Completati', await stato(), 'Completati')
  await A('f-q', '2024').click(); await A('f-v', '9').click(); await A('f-m').click(); await salva()
  let x = (await db('titoli'))[0]; vale('completato con anno e voto', [x.s, x.p, x.q, x.v], ['completati', 24, '2024', 9.5])
  await cerca('frieren', 'am52991'); await A('f-s', 'completati').click(); vale('ricorda l\'ultimo anno scelto', await p.textContent('.ov [data-a="f-q"][aria-pressed=true]'), '2024'); await A('f-q', '').click(); await salva()
  const d = await db('diario'); vale('i titoli vecchi non finiscono nel 2027', d.filter(e => e.id === 'am52991').map(e => e.d), ['', ''])
  await nav('io'); vale('contatori', await p.locator('.nu3 b').allTextContents(), ['0', '0', '2']); await A('lista', 'completati').click()
  vale('completati per anno', await p.locator('#vi h2').allTextContents(), ['20241', 'Data non ricordata1']); await id('scheda', 'am37521').click(); await p.waitForSelector('#colleg h2'); vale('titoli collegati', (await p.locator('#colleg .ti').allTextContents())[0].includes('Vinland Saga Season 2'), true)
  await p.fill('#nota', 'Bello <b>'); await p.waitForTimeout(650); await p.goBack(); vale('il tasto indietro torna alla lista', await p.locator('.sg [aria-pressed=true]').textContent(), 'Completati')
  vale('nota salvata', (await db('titoli')).find(t => t.id === 'am37521').nota, 'Bello <b>')
  await id('apri', 'am37521').click(); await p.goBack(); await p.waitForTimeout(80); vale('indietro chiude il pannello senza cambiare pagina', [await p.locator('.ov').count(), await p.locator('.sg').count(), await p.evaluate(() => document.getElementById('vi').inert)], [0, 1, false])
  await id('apri', 'am37521').click(); await A('f-ri').click(); await p.waitForTimeout(100); vale('rimosso', (await db('titoli')).length, 1); await A('annulla').click(); await p.waitForTimeout(100); vale('annulla la rimozione, diario compreso', [(await db('titoli')).length, (await db('diario')).filter(e => e.id === 'am37521').length > 3], [2, true])
  await p.reload(); await p.waitForSelector('#vi h1'); vale('dopo la riapertura', (await db('titoli')).length, 2); await p.waitForTimeout(300); vale('copertine salvate', (await db('copertine')).length, 2)
}),
prova('ricerca', async ({ p, nav }) => {
  await nav('piu'); const primi = async q => { await p.fill('#cerca', q); await p.waitForTimeout(900); return (await p.locator('#ris .gr').first().locator('.ti').evaluateAll(l => l.map(b => b.childNodes[1].textContent + ' ' + b.querySelector('small').textContent.slice(0, 4)))) }
  for (const [q, t] of [['one piece', 'One Piece 1999'], ['l\'attacco dei giganti', 'Attack on Titan 2013'], ['la città incantata', 'Spirited Away 2001'], ['friren', 'Frieren'], ['your name', 'Your Name 2016'], ['konosuba', 'KonoSuba'], ['steins gate', 'Steins;Gate 2011'], ['demon slayer', 'Demon Slayer'], ['jojo', 'JoJo']]) { const l = await primi(q); vale(`«${q}» trova ${t}`, l[0]?.startsWith(t), true); if (!l[0]?.startsWith(t)) console.log(l) }
  await p.fill('#cerca', 'zzqqxx'); await p.waitForFunction(() => !/Cerco/.test(document.getElementById('ris').textContent), null, { timeout: 20000 }); vale('niente trovato', await p.locator('#ris .ti').count(), 0)
}),
prova('manga', async ({ p, A, id, nav, toast, cerca, salva, db, stato }) => {
  await cerca('berserk', 'm1692'); await A('f-sc').click(); await p.fill('#nx', '120'); vale('numero scritto', await stato(), 'In corso'); await salva(); vale('titolo senza maiuscole urlate', await toast(), 'Berserk: In corso, capitolo 120')
  await cerca('vinland saga', 'm3248'); await A('f-u', 'vol').click(); await A('f-s', 'completati').click(); await salva(); let x = (await db('titoli')).find(t => t.id === 'm3248'); vale('manga a volumi', [x.u, x.p, x.nt], ['vol', 29, { cap: 224, vol: 29 }])
  await nav('home'); await id('scheda', 'm1692').click(); await A('inpari').click(); vale('in pari a mano', /in pari/.test(await p.textContent('.sc')), true); await nav('home'); vale('in pari sparisce da Continua', await p.locator('#vi .ri').count(), 0)
}),
prova('serie', async ({ p, A, id, nav, toast, cerca, salva, db, stato, chiave, o }) => {
  await nav('piu'); await p.fill('#cerca', 'dark'); await p.waitForFunction(() => /serve la chiave/.test(document.getElementById('ris').textContent)); vale('senza chiave lo dice', true, true)
  await chiave(); await cerca('dark', 't100'); await A('f-sta', '1').waitFor(); vale('stagioni', await p.locator('.ov [data-a="f-sta"]').allTextContents(), ['1', '2', '3', 'Tutta la serie'])
  await A('f-sta', '2').click(); await A('f-s', 'completati').click(); await A('f-q', '2023').click(); await salva(); let x = (await db('titoli'))[0]; vale('stagione 2 a sé', [x.id, x.st, x.n, x.p, x.y, x.q], ['t100:2', 2, 8, 8, 2019, '2023'])
  await cerca('dark', 't100'); await A('f-sta', '1').waitFor(); vale('propone la prima che manca', await p.textContent('.ov [data-a="f-sta"][aria-pressed=true]'), '1'); await salva()
  await cerca('dark', 'f900'); vale('film senza In corso', await p.locator('.ov .sg button').allTextContents(), ['Da iniziare', 'Completati', 'Drop']); await A('f-s', 'completati').click(); await A('f-q', '').click(); await salva()
  o.scaduto = 1; await cerca('viva', 't200'); await A('f-sta', '2').waitFor(); await A('f-sta', '2').click(); await A('f-sc').click(); await p.fill('#nx', '2'); await salva(); x = (await db('titoli')).find(t => t.id === 't200:2'); vale('serie ancora in onda: totale non certo', [x.n, x.ep.length], [0, 4]); vale('accesso scaduto rifatto da solo', o.login, 2)
  await nav('home'); vale('in pari con gli usciti: non è in Continua', await p.locator('#vi .ri').count(), 0); vale('in uscita', (await p.locator('#vi .fi .ti small').allTextContents()), ['Ep. 3, fra 5 giorni'])
  await nav('io'); await A('mondo', 'fs').click(); await A('lista', 'iniziare').click(); await id('scheda', 't100:1').click(); await p.waitForSelector('#colleg h2'); vale('altre stagioni', await p.locator('#colleg .ti small').allTextContents(), ['Completati', '2020'])
  await A('trama').click(); vale('trama italiana', /italiano/.test(await p.textContent('#trama')), true)
  await cerca('<img src=x onerror=window.bucato=1>', 'f902'); await A('f-s', 'completati').click(); await salva(); await nav('io'); await nav('home'); vale('un titolo malevolo resta testo', await p.evaluate(() => window.bucato), undefined)
}),
prova('mano', async ({ p, A, id, nav, toast, salva, db }) => {
  await nav('piu'); await A('vai', 'mano').click(); await A('manok', 'fumetti').click(); await p.fill('#mt', 'Kobane Calling'); await p.fill('#my', '2016'); await p.fill('#mn', '1'); const f = p.waitForEvent('filechooser'); await A('foto', 'copertina').click(); await (await f).setFiles(__dirname + '/../icona-512.png'); await p.waitForFunction(() => /scelta/.test(document.querySelector('[data-a=foto]').textContent)); await A('salvamano').click()
  await A('f-s', 'completati').click(); await salva(); await p.waitForTimeout(200); vale('dopo l\'aggiunta a mano si torna ad Aggiungi', await p.locator('#cerca').count(), 1); let x = (await db('titoli'))[0]; vale('fumetto a mano', [x.k, x.t, x.n, x.p, x.mia], ['fumetti', 'Kobane Calling', 1, 1, 1]); vale('foto salvata', (await db('copertine')).length, 1)
  await nav('io'); await A('mondo', 'fs').click(); await A('lista', 'completati').click(); await id('scheda', x.id).click(); await A('vai', 'mano').click(); await p.fill('#mt', 'Kobane Calling Oggi'); await A('salvamano').click(); await p.waitForTimeout(150); vale('titolo corretto', await p.textContent('.sc h1'), 'Kobane Calling Oggi')
  await A('pref').click(); await nav('io'); await A('vai', 'chi').click(); await p.fill('#nome', 'Prova'); await A('salvachi').click(); await p.waitForTimeout(100); vale('nome del profilo', await p.textContent('.te h1'), 'Prova'); await A('vai', 'stat').click(); vale('statistiche', /albo/.test(await p.textContent('.nb')), true)
})]); esci() })()
