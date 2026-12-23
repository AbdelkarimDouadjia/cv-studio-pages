/** Lists the sentences of the morning news for scripts/voice.py: `voice-news.ts news.json > list.json`. */
import { readFileSync } from 'node:fs'
import { key, segments } from './segments.ts'

const { items } = JSON.parse(readFileSync(process.argv[2], 'utf8')) as { items: { title: string; text?: string }[] }
const seen = new Set<string>(), packs: Record<string, { k: string; t: string }[]> = {}
items.forEach((i, n) => { for (const t of segments(`${i.title}. ${i.text ?? ''}`)) { const k = key(t); if (!seen.has(k)) { seen.add(k); (packs[`news${n % 3}`] ??= []).push({ k, t }) } } })
console.log(JSON.stringify(packs))
