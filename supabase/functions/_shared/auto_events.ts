// Daily events that run themselves (owner, 25 Dec 2026): one 50-point and one 20-point event every day.
// Prize = 95% of the points really paid, so it grows with each paid squad. Events are open three days ahead. Under 7 squads two
// hours before the start, its squads are joined into the next day's event (merge_daily_event in event_merge.sql). Pure: (doc, regs, now) in, new doc out, so every rule can be tested.
export const TIERS = [{ auto: 'd50', fee: 50, hh: 19, mm: 30 }, { auto: 'd20', fee: 20, hh: 21, mm: 0 }];
export const SLOTS = 12, MIN_TEAMS = 7, PLAY_MIN = 3, ASK_MS = 4 * 3600e3, SHARE = 95, DECIDE_MS = 2 * 3600e3, AHEAD = 3;
const NPT = (5 * 60 + 45) * 60e3, DAY = 864e5;
const MAPS = ['bermuda', 'purgatory', 'kalahari', 'nexterra', 'solara'];
export type Regs = Map<string, { teams: number; points: number }>;
// an admin's answer to "what should we do?", keyed by event and start, so it dies when the event moves
export type Choices = Map<string, string>;
export const choiceKey = (t: any) => `${t.name}|${Date.parse(t.start)}`;
export const pool = (points: number) => Math.floor(points * SHARE / 100);
const p2 = (n: number) => String(n).padStart(2, '0');
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function when(ms: number) {   // UTC ms -> the Nepal date, time and start fields the site uses
  const d = new Date(ms + NPT), h = d.getUTCHours();
  return { date: `${DOW[d.getUTCDay()]}, ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`, time: `${h % 12 || 12}:${p2(d.getUTCMinutes())} ${h < 12 ? 'AM' : 'PM'} NPT`,
    start: `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}T${p2(h)}:${p2(d.getUTCMinutes())}:00+05:45` };
}
const open = (t: any) => String(t.status || 'upcoming').toLowerCase() === 'upcoming' && !String(t.winner || '').trim();

export function plan(input: any, regs: Regs, now: number, choices: Choices = new Map()) {
  const doc = structuredClone(input), list: any[] = doc.tournaments, log: string[] = [], created: string[] = [];
  let publish = false, prizeOnly = false;
  const n = new Date(now + NPT);
  for (let d = 0; d <= AHEAD; d++) for (const k of TIERS) {
    const at = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + d, k.hh, k.mm) - NPT;
    if (at - now < DECIDE_MS + 3600e3 || list.some((t) => t.auto === k.auto && Date.parse(t.start) === at)) continue;   // too soon, or made (or cancelled by an admin) already
    const no = 1 + Math.max(0, ...list.map((t) => +(/^JD Free Fire Open #(\d+)$/.exec(t.name || '')?.[1] || 0)));
    const m = [0, 1, 2].map((i) => MAPS[(no + i * 2) % MAPS.length]), w = when(at);
    list.push({ map: m[0], map2: m[1], map3: m[2], date: w.date, game: 'Free Fire BR · Squad', name: `JD Free Fire Open #${no}`, time: w.time, entry: `${k.fee} points`,
      prize: '0', prize_max: String(pool(k.fee * SLOTS)), auto: k.auto, slots: SLOTS, start: w.start, format: 'BR · Best of 3', status: 'upcoming',
      platform: 'Mobile only', platform_mode: 'mobile', teams: [], registered: 0 });
    created.push(`JD Free Fire Open #${no}`); log.push(`new: JD Free Fire Open #${no}, ${w.date} ${w.time}, ${k.fee} points`); publish = true;
  }
  for (const t of list) {
    if (!t.auto || !open(t)) continue;
    const start = Date.parse(t.start), r = regs.get(t.name) || { teams: 0, points: 0 };
    if (!Number.isFinite(start)) continue;
    const wasGo = t.go === true;
    if (!t.go && now >= start - DECIDE_MS) {
      const said = choices.get(choiceKey(t));   // no answer = the 7-squad rule; three prizes need three squads
      if (said === 'move' || now >= start || r.teams < (said === 'play' ? PLAY_MIN : MIN_TEAMS)) {   // past the start undecided = the job was down
        const next = list.filter((x) => x.auto === t.auto && open(x) && !x.go && Date.parse(x.start) > Math.max(start, now + DECIDE_MS))
          .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))[0];
        if (!next) { log.push(`${t.name}: no next event to join`); continue; }
        Object.assign(t, { status: 'cancelled', merged_into: next.name, cancel_reason: `Joined with ${next.name.replace('JD Free Fire ', '')} on ${next.date}` });
        log.push(`${t.name}: ${r.teams} squads, joined into ${next.name}`); publish = true; continue;
      }
      t.go = true; log.push(`${t.name}: ${r.teams} squads, playing`); publish = true;
    }
    if (now >= start) continue;                      // started: the prize is fixed
    // Locked at the points held when it is decided: a squad that left minutes before (full refund) must not stay in the prize.
    // After that it never drops: a late leaver gets only 10% back, so at worst JD's own 5% covers the gap.
    const want = pool(r.points), next = wasGo ? Math.max(want, +t.prize || 0) : want;
    if (String(next) !== String(t.prize)) { log.push(`${t.name}: prize ${t.prize} -> ${next}`); t.prize = String(next); prizeOnly = true; }
  }
  return { doc, publish, prizeOnly: prizeOnly && !publish, created, log };
}

// What the owner is told, once each (the title is the key): event on, event moved, results still missing.
export function ownerNotes(doc: any, regs: Regs, now: number, choices: Choices = new Map()) {
  const out: { event: string; title: string; body: string }[] = [];
  for (const t of doc.tournaments) {
    if (!t.auto) continue;
    const start = Date.parse(t.start), n = regs.get(t.name)?.teams || 0;
    if (t.merged_into && now < start) out.push({ event: t.merged_into, title: `🔁 ${t.name} joined into ${t.merged_into}`, body: `Too few squads for ${t.date}, so its squads now play in ${t.merged_into}. Nothing for you to do.` });
    if (!open(t)) continue;
    if (!t.go && n >= PLAY_MIN && n < MIN_TEAMS && now >= start - ASK_MS && now < start - DECIDE_MS && !choices.has(choiceKey(t)))
      out.push({ event: t.name, title: `❓ ${t.name}, ${t.date}: play or join tomorrow?`, body: `${n} squads so far, prize Rs ${t.prize}. No answer by ${when(start - DECIDE_MS).time} = ZULU joins them into the next day's event unless ${MIN_TEAMS} squads join. Choose in Mod panel → Daily events: /mod/#daily` });
    if (t.go && now < start) out.push({ event: t.name, title: `✅ ${t.name} is ON, ${t.date}`, body: `${n} squads, prize Rs ${t.prize}. Make the room and add the code before ${t.time}.` });
    else if (t.go && now >= start + 3 * 3600e3 && now < start + 2 * DAY) out.push({ event: t.name, title: `📋 Results needed: ${t.name}`, body: `It started ${t.date}, ${t.time}. Enter the results so the Rs ${t.prize} prize is paid.` });
  }
  return out;
}

// One push a day to all players, from 10 AM in Nepal: today's events that can still be joined.
export function dayNotice(doc: any, now: number) {
  const d = new Date(now + NPT), key = `daily:${d.toISOString().slice(0, 10)}`, today = when(now).date;
  const ev = doc.tournaments.filter((t: any) => t.auto && open(t) && t.date === today && Date.parse(t.start) > now + DECIDE_MS).sort((a: any, b: any) => Date.parse(a.start) - Date.parse(b.start));
  if (d.getUTCHours() < 10 || !ev.length) return null;
  return { key, body: ev.map((t: any) => `${t.time.replace(' NPT', '')}: ${t.entry}, prize up to Rs ${t.prize_max}`).join('. ') + '. The prize grows with every squad.' };
}

export function postponeSolo(t:any, list:any[], now:number) {
  const old=Date.parse(t.start);
  if(!t.name.startsWith('JD Solo BR 28 · ') || !open(t) || !Number.isFinite(old) || old-now>900000) return false;
  let slot = old + DAY;
  while(slot<=now+900000) slot+=DAY;
  const day=when(slot).date;
  // Keep each paid ticket on its original event. Avoid other start times.
  while(list.some(x=>open(x)&&Math.abs(Date.parse(x.start)-slot)<1800000)) slot-=1800000;
  if(slot<=now+900000 || when(slot).date!==day) return false;
  Object.assign(t,when(slot),{postponed_from:t.start});
  return true;
}
