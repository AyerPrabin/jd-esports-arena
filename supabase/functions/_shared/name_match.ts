// Finds the squad / player the organiser means when the name was spoken or half remembered
// ("p esport" -> "Paragon esports"). Pure, no imports: tested by tools/zulu-admin.test.mjs.
const COMMON = new Set(['esports', 'esport', 'esp', 'team', 'squad', 'gaming', 'the', 'clan', 'official']);
export const words = (s: unknown): string[] => String(s ?? '').normalize('NFKC').toLowerCase()
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean);
function grams(s: string): Set<string> {
  const t = ' ' + s + ' ', out = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2));
  return out;
}
function dice(a: string, b: string): number {
  const x = grams(a), y = grams(b);
  let n = 0;
  for (const g of x) if (y.has(g)) n++;
  return (2 * n) / (x.size + y.size);
}
// 0..1. Common words ("esports", "team") count little, so "p esport" does not match every esports squad equally.
export function nameScore(query: unknown, name: unknown): number {
  const q = words(query), n = words(name);
  if (!q.length || !n.length) return 0;
  if (q.join('') === n.join('')) return 1;
  let got = 0, total = 0;
  for (const w of q) {
    const weight = COMMON.has(w) ? 0.25 : 1;
    let best = 0;
    for (const m of n) {
      const s = w === m ? 1 : m.startsWith(w) ? (w.length === 1 ? 0.7 : 0.9) : w.startsWith(m) && m.length > 2 ? 0.8 : dice(w, m);
      if (s > best) best = s;
    }
    got += weight * best; total += weight;
  }
  return Math.min(0.99, Math.max(got / total, dice(q.join(''), n.join(''))));
}
export function bestMatches<T>(query: unknown, rows: T[], names: (r: T) => unknown[], limit = 6, min = 0.5): (T & { match: number })[] {
  return rows.map((r) => ({ ...r, match: Math.round(100 * Math.max(0, ...names(r).filter(Boolean).map((x) => nameScore(query, x)))) }))
    .filter((r) => r.match >= min * 100).sort((a, b) => b.match - a.match).slice(0, limit);
}
