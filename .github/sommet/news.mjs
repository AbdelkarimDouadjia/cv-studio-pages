// Collects titles and links from public feeds and writes public/data/news.json.
// Every source may fail alone: then its last stories are kept.
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const OUT = process.env.NEWS_OUT ?? new URL('../public/data/news.json', import.meta.url)
const get = async (url) => {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; sommet-b2-news/1.0)', 'Accept-Language': 'fr-FR,fr;q=0.9' }, signal: AbortSignal.timeout(15000) })
  if (!r.ok) throw new Error(`${r.status} ${url}`)
  return r.text()
}
const names = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', agrave: 'à', ecirc: 'ê', ccedil: 'ç', rsquo: '’', laquo: '«', raquo: '»', hellip: '…' }
const decode = (s) => s.replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&(\w+);/g, (m, n) => names[n] ?? m)
const clean = (s = '') => decode(decode(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
const cut = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)).replace(/[,;: ]+$/, '') + '…')
const tag = (x, t) => x.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i'))?.[1]

/** RSS or Atom to a short list. Only https links are kept. */
export function parseFeed(xml, source, kind, max = 12) {
  return (xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) ?? []).map((x) => {
    const link = clean(tag(x, 'link')) || decode(x.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? ''), date = new Date(clean(tag(x, 'pubDate') ?? tag(x, 'published') ?? tag(x, 'updated') ?? ''))
    const text = kind === 'video' ? '' : cut(clean(tag(x, 'description') ?? tag(x, 'summary') ?? ''), 220)
    return { source, kind, title: cut(clean(tag(x, 'title')), 160), url: link.replace(/^http:/, 'https:'), date: isNaN(date) ? new Date().toISOString() : date.toISOString(), ...(text ? { text } : {}) }
  }).filter((i) => i.title && /^https:\/\//.test(i.url)).slice(0, max)
}

/** The channel page gives the id of its own feed. */
const channel = async (handle) => {
  const id = (await get(`https://www.youtube.com/@${handle}`)).match(/"externalId":"(UC[\w-]{22})"|channel_id=(UC[\w-]{22})/)
  if (!id) throw new Error(`No channel id for ${handle}`)
  return `https://www.youtube.com/feeds/videos.xml?channel_id=${id[1] ?? id[2]}`
}
/** Apple's open directory gives the feed of a podcast. */
const podcast = async (id, word) => {
  const p = JSON.parse(await get(`https://itunes.apple.com/lookup?id=${id}`)).results?.[0]
  if (!p?.feedUrl || !new RegExp(word, 'i').test(p.collectionName)) throw new Error(`No podcast feed for ${id}`)
  return p.feedUrl
}
const SOURCES = [
  { source: 'RFI, Journal en français facile', kind: 'easy', url: () => podcast(1573764973, 'facile') },
  { source: '1jour1actu', kind: 'kids', url: () => 'https://www.1jour1actu.com/feed' },
  { source: 'franceinfo', kind: 'news', url: () => 'https://www.franceinfo.fr/titres.rss', also: 'https://www.francetvinfo.fr/titres.rss' },
  { source: 'Easy French', kind: 'video', url: () => channel('EasyFrench'), max: 5 },
  { source: 'innerFrench', kind: 'video', url: () => channel('innerFrench'), max: 4 },
  { source: 'HugoDécrypte', kind: 'video', url: () => channel('hugodecrypteactus'), max: 5 },
]

async function main() {
  const old = JSON.parse(await readFile(OUT, 'utf8').catch(() => '{"items":[]}'))
  let fresh = 0
  const lists = await Promise.all(SOURCES.map(async (s) => {
    for (const make of [s.url, s.also && (() => s.also)].filter(Boolean)) {
      try {
        const items = parseFeed(await get(await make()), s.source, s.kind, s.max)
        if (items.length) { fresh++; console.log(`${s.source}: ${items.length}`); return items }
        console.log(`${s.source}: empty feed`)
      } catch (e) { console.log(`${s.source}: ${e.message}`) }
    }
    return old.items.filter((i) => i.source === s.source)
  }))
  if (!fresh) return console.log('No source answered. The old file is kept.')
  // Channels are mixed by date; written news keeps the order of its newspaper.
  const items = lists.flat(), vids = items.filter((i) => i.kind === 'video').sort((a, b) => b.date.localeCompare(a.date))
  await writeFile(OUT, JSON.stringify({ updated: new Date().toISOString(), items: [...items.filter((i) => i.kind !== 'video'), ...vids] }, null, 1) + '\n')
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main()
