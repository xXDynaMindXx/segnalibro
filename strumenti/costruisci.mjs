// Mette insieme stile e codice in una pagina sola: così un aggiornamento arriva tutto o niente.
// Uso: node strumenti/costruisci.mjs 1.0.0
import fs from 'node:fs'
import { createHash } from 'node:crypto'
const S = new URL('../src/', import.meta.url), O = new URL('../', import.meta.url), l = f => fs.readFileSync(new URL(f, S), 'utf8')
const v = process.argv[2] || JSON.parse(fs.readFileSync(new URL('versione.json', O))).app
if (!/^\d+\.\d+\.\d+$/.test(v)) throw new Error('Manca la versione, per esempio 1.0.0')
const js = ("'use strict';{\n" + ['dati.js', 'fonti.js', 'app.js'].map(l).join('\n') + '\n}').replace('/*VERSIONE*/', () => v)
if (js.includes('</script')) throw new Error('</script nel codice')
const hash = `'sha256-${createHash('sha256').update(js).digest('base64')}'`
fs.writeFileSync(new URL('index.html', O), l('index.html').replace('/*HASH*/', () => hash).replace('/*STILE*/', () => l('stile.css')).replace('/*CODICE*/', () => js))
fs.copyFileSync(new URL('sw.js', S), new URL('sw.js', O))
const f = new URL('versione.json', O), p = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : {}
fs.writeFileSync(f, JSON.stringify({ ...p, app: v }) + '\n')
console.log('Segnalibro', v, Math.round(js.length / 1024), 'KB')
