// Opens the site without internet. The build writes the two lists and the two names (vite.config.ts).
const APP = 'sommet-app-7951b3f7026a', VOICE = 'sommet-voice-0a5d63c33b58', NEWS = 'sommet-news'
const FILES = ["assets/Actus-BwObiWtZ.js","assets/Atelier-D_BaUxcC.js","assets/Blanc-DUCY0LMx.js","assets/Cartes-CzEnohyd.js","assets/Civique-Dm5Fwa9m.js","assets/Etagere-3D3WOAps.js","assets/Examens-DT_RoAa3.js","assets/Livres-D05I7aVr.js","assets/Parcours-hzAr2U_6.js","assets/Progres-Cbt2o7lb.js","assets/Reglages-DlzdG7nz.js","assets/copy-BJdHSScY.js","assets/figtree-latin-ext-wght-normal-DCwSJGxG.woff2","assets/figtree-latin-wght-normal-D_ZTVpCC.woff2","assets/gabarito-latin-ext-wght-normal-C-_vgDbo.woff2","assets/gabarito-latin-wght-normal-ZpvQqcqY.woff2","assets/index-Dpqaxmby.js","assets/index-yGSDf7a0.css","assets/paper-DjI4aFFE.js","assets/paris-cH94cq3P.js","assets/plus-BqWLLkZI.js","assets/sounds-DlgPUVKJ.js","assets/trash-BzS4TwIq.js","icon.svg","icon-192.png","manifest.webmanifest","voice/index.json"], BOOKS = ["assets/pdf-Gj5h8ndY.js","assets/pdf.worker.min-B5Yc7dP4.mjs","pdf/standard_fonts/FoxitDingbats.pfb","pdf/standard_fonts/FoxitFixed.pfb","pdf/standard_fonts/FoxitFixedBold.pfb","pdf/standard_fonts/FoxitFixedBoldItalic.pfb","pdf/standard_fonts/FoxitFixedItalic.pfb","pdf/standard_fonts/FoxitSerif.pfb","pdf/standard_fonts/FoxitSerifBold.pfb","pdf/standard_fonts/FoxitSerifBoldItalic.pfb","pdf/standard_fonts/FoxitSerifItalic.pfb","pdf/standard_fonts/FoxitSymbol.pfb","pdf/standard_fonts/LICENSE_FOXIT","pdf/standard_fonts/LICENSE_LIBERATION","pdf/standard_fonts/LiberationSans-Bold.ttf","pdf/standard_fonts/LiberationSans-BoldItalic.ttf","pdf/standard_fonts/LiberationSans-Italic.ttf","pdf/standard_fonts/LiberationSans-Regular.ttf","pdf/wasm/LICENSE_JBIG2","pdf/wasm/LICENSE_OPENJPEG","pdf/wasm/LICENSE_PDFJS_JBIG2","pdf/wasm/LICENSE_PDFJS_OPENJPEG","pdf/wasm/LICENSE_PDFJS_QCMS","pdf/wasm/LICENSE_PDFJS_QUICKJS","pdf/wasm/LICENSE_QCMS","pdf/wasm/LICENSE_QUICKJS","pdf/wasm/jbig2.wasm","pdf/wasm/jbig2_nowasm_fallback.js","pdf/wasm/openjpeg.wasm","pdf/wasm/openjpeg_nowasm_fallback.js","pdf/wasm/qcms_bg.wasm"]
const root = self.registration.scope

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(['./', ...FILES].map((u) => new Request(new URL(u, root), { cache: 'no-cache' })))).then(() => self.skipWaiting()))
})
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    // CV Studio shares this address: only touch our own names. The version before stays, for a tab that is still open.
    const keys = await caches.keys(), old = keys.filter((k) => k.startsWith('sommet-app-') && k !== APP)
    await Promise.all([...old.slice(0, -1), ...keys.filter((k) => k.startsWith('sommet-voice-') && k !== VOICE)].map((k) => caches.delete(k)))
    await self.clients.claim()
  })())
})
// The learner has books on this device: keep the PDF reader too.
self.addEventListener('message', (e) => {
  if (e.data !== 'books') return
  e.waitUntil(caches.open(APP).then((c) => Promise.all(BOOKS.map(async (f) => { const u = new URL(f, root).href; if (!(await c.match(u))) await c.add(u) }))).catch(() => {}))
})

const keep = async (name, req, res) => { if (res.ok && res.status === 200) { const c = await caches.open(name); await c.put(req, res.clone()).catch(() => {}) } return res }
const saved = async (name, req) => (await caches.open(name)).match(req)
const fresh = (req, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('slow')), ms); fetch(req).then(ok, no).finally(() => clearTimeout(t)) })

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url)
  if (req.method !== 'GET' || req.headers.has('range')) return
  if (/\/sommet-news\/(news|voice)\.json$/.test(url.pathname)) return e.respondWith(fresh(req, 8000).then((r) => keep(NEWS, req, r)).catch(async (x) => { const c = await saved(NEWS, req); if (c) return c; throw x }))
  if (!url.href.startsWith(root)) return
  const path = url.href.slice(root.length).split(/[?#]/)[0]
  if (req.mode === 'navigate') return e.respondWith(fresh(req, 5000).catch(async (x) => { const c = await saved(APP, root); if (c) return c; throw x }))
  if (path === 'data/news.json' || path === 'sw.js') return
  const name = /^voice\/.*\.mp3$/.test(path) ? VOICE : APP
  e.respondWith((async () => (await saved(name, req)) ?? (path.startsWith('assets/') ? await caches.match(req) : undefined) ?? keep(name, req, await fetch(req, name === VOICE ? { cache: 'no-cache' } : undefined)))())
})
