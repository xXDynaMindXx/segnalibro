const { chromium } = require(process.argv[2]); (async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }), p = await b.newPage()
  for (const n of [180, 192, 512]) { await p.setViewportSize({ width: n, height: n }); await p.setContent(`<body style="margin:0"><svg viewBox="0 0 512 512" width="${n}" height="${n}" style="display:block"><rect width="512" height="512" fill="#16181d"/><path d="M164 112h184a18 18 0 0 1 18 18v270l-110-78-110 78V130a18 18 0 0 1 18-18z" fill="#d6345a"/><path d="M256 112h92a18 18 0 0 1 18 18v270l-110-78z" fill="#2f6fe0"/></svg>`); await p.screenshot({ path: `icona-${n}.png` }) }
  await b.close() })()
