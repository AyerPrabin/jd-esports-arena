// Daily events that run themselves (owner, 25 Dec 2026): one 50-point and one 20-point event every day.
// Prize = 95% of the points really paid, so it grows with each paid squad. Under 7 squads two hours before the
// start, the same event moves one day on. Pure: (doc, regs, now) in, new doc out, so every rule can be tested.
export const TIERS = [{ auto: 'd50', fee: 50, hh: 19, mm: 30 }, { auto: 'd20', fee: 20, hh: 21, mm: 0 }];
export const SLOTS = 12, MIN_TEAMS = 7, SHARE = 95, DECIDE_MS = 2 * 3600e3;
const NPT = (5 * 60 + 45) * 60e3, DAY = 864e5, LATE_MS = 6 * 3600e3;
const MAPS = ['bermuda', 'purgatory', 'kalahari', 'nexterra', 'solara'];
export type Regs = Map<string, { teams: number; points: number }>;
export const pool = (points: number) => Math.floor(points * SHARE / 100);
const p2 = (n: number) => String(n).padStart(2, '0');
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function when(ms: number) {   // UTC ms -> the Nepal date, time and start fields the site uses
  const d = new Date(ms + NPT), h = d.getUTCHours();
  return { date: `${DOW[d.getUTCDay()]}, ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`, time: `${h % 12 || 12}:${p2(d.getUTCMinutes())} ${h < 12 ? 'AM' : 'PM'} NPT`,
    start: `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}T${p2(h)}:${p2(d.getUTCMinutes())}:00+05:45` };
}
const open = (t: any) => String(t.status || 'upcoming').toLowerCase() === 'upcoming' && !String(t.winner || '').trim();

export function plan(input: any, regs: Regs, now: number) {
  const doc = structuredClone(input), list: any[] = doc.tournaments, log: string[] = [], created: string[] = [];
  let publish = false, prizeOnly = false;
  for (const t of list) {
    if (!t.auto || !open(t)) continue;
    const start = Date.parse(t.start), r = regs.get(t.name) || { teams: 0, points: 0 };
    if (!Number.isFinite(start)) continue;
    const wasGo = t.go === true;
    if (!t.go && now >= start - DECIDE_MS && now < start + LATE_MS) {
      if (r.teams < MIN_TEAMS) {
        let next = start + DAY;
        while (next - now <= DECIDE_MS) next += DAY;
        Object.assign(t, when(next), { postponed: (+t.postponed || 0) + 1 });
        log.push(`${t.name}: ${r.teams} squads, moved to ${t.date}`); publish = true;
      } else { t.go = true; log.push(`${t.name}: ${r.teams} squads, playing`); publish = true; }
    }
    if (now >= Date.parse(t.start)) continue;                      // started: the prize is fixed
    const want = pool(r.points), next = wasGo ? Math.max(want, +t.prize || 0) : want;
    // Locked at the points held when it is decided: a squad that left minutes before (full refund) must not stay in the prize.
    // After that it never drops: a late leaver gets only 10% back, so at worst JD's own 5% covers the gap.
    if (String(next) !== String(t.prize)) { log.push(`${t.name}: prize ${t.prize} -> ${next}`); t.prize = String(next); prizeOnly = true; }
  }
  for (const k of TIERS) {
    const mine = list.filter((t) => t.auto === k.auto);
    if (mine.some((t) => open(t) && Date.parse(t.start) > now)) continue;
    const n = new Date(now + NPT);
    let at = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), k.hh, k.mm) - NPT;
    while (at - now < DECIDE_MS + 3600e3 || mine.some((t) => Date.parse(t.start) === at)) at += DAY;
    const no = 1 + Math.max(0, ...list.map((t) => +(/^JD Free Fire Open #(\d+)$/.exec(t.name || '')?.[1] || 0)));
    const m = [0, 1, 2].map((i) => MAPS[(no + i * 2) % MAPS.length]);
    const w = when(at);
    list.push({ map: m[0], map2: m[1], map3: m[2], date: w.date, game: 'Free Fire BR · Squad', name: `JD Free Fire Open #${no}`, time: w.time, entry: `${k.fee} points`,
      prize: '0', prize_max: String(pool(k.fee * SLOTS)), auto: k.auto, slots: SLOTS, start: w.start, format: 'BR · Best of 3', status: 'upcoming',
      platform: 'Mobile only', platform_mode: 'mobile', teams: [], registered: 0 });
    created.push(`JD Free Fire Open #${no}`); log.push(`new: JD Free Fire Open #${no}, ${w.date} ${w.time}, ${k.fee} points`); publish = true;
  }
  return { doc, publish, prizeOnly: prizeOnly && !publish, created, log };
}
