/** Cuts a French text into sentences. The site and scripts/voice.py use the same cut, so every sentence has its recording. */
export const segments = (t: string): string[] =>
  t.split(/\n+/).flatMap((l) => l.replace(/([.!?…]+(?:\s?[»”])?)\s+(?=[«“–—-]?\s?[A-ZÀ-ÖØ-Þ0-9])/g, '$1\n').split('\n')).map((x) => x.trim()).filter(Boolean)

const clean = (t: string) => t.normalize('NFC').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim()
/** Short stable key of a sentence (cyrb53). */
export function key(t: string): string {
  const s = clean(t)
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}

/** The sentences of a text with the voice that says them. In a dialogue, each new line that opens with a dash changes the speaker. */
export function turns(t: string): { t: string; two: boolean }[] {
  const lines = t.split(/\n+/), talk = lines.filter((l) => /^\s*—/.test(l)).length > 1
  let n = 0
  return lines.flatMap((l) => { const two = talk && /^\s*—/.test(l) && n++ % 2 === 1; return segments(l).map((x) => ({ t: x, two })) })
}
/** The second speaker has recordings of their own. */
export const voiceKey = (x: { t: string; two: boolean }) => key(x.two ? `2|${x.t}` : x.t)
export const find = <T,>(all: Record<string, T>, x: { t: string; two: boolean }): T | undefined => all[voiceKey(x)] ?? all[key(x.t)] ?? all[key(`2|${x.t}`)]
