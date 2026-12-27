// Deterministic answers for the JD Solo BR 28 series. Only public schedule fields
// enter the response. Personal questions, disputes and other modes go to support.
import { kbLang } from './zulu_kb.ts';

type Slot = {
  name?: string; start?: string; status?: string; winner?: string; host?: string;
  slots?: string | number; confirmed?: number; mode?: string;
};
type Lang = ReturnType<typeof kbLang>;
const series = /\b(?:jd )?solo\s*br(?: 28(?!\s*(?:kills?|किल)))?\b|सोलो\s*(?:बी\s*आर|बिआर|br)(?: 28(?!\s*(?:kills?|किल)))?/i;
const normalize = (s: string) => s.toLowerCase().trim()
  .replace(/[०-९]/g, c => String(c.charCodeAt(0) - 0x966))
  .replace(/[!?,।]+|[.]+$/g, ' ').replace(/\s+/g, ' ').trim();
const zone = 'Asia/Kathmandu';

function schedule(rows: Slot[] | null, now: number, lang: Lang, all: boolean) {
  const pick = (en: string, ne: string, dv: string) => ({ en, ne, dv })[lang];
  if (!Array.isArray(rows)) return pick('I can’t verify the schedule.', 'Schedule verify garna sakina.', 'तालिका जाँच्न सकिनँ।');
  const games = rows.filter(t => t && /^JD Solo BR 28 · \d{4}-\d{2}-\d{2}$/.test(t.name || '') &&
    !t.host && !t.winner && (!t.mode || t.mode === 'solo') && t.status === 'upcoming' && Date.parse(t.start || '') > now)
    .sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!));
  if (!games.length) return pick('No upcoming Solo BR 28 game is listed.', 'Ahile arko Solo BR 28 dekhina.', 'अर्को Solo BR 28 खेल अहिले सूचीमा छैन।');

  const date = new Intl.DateTimeFormat(lang === 'dv' ? 'ne-NP' : 'en-US', {
    timeZone: zone, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
  });
  return pick('Solo BR 28 · Nepal time', 'Solo BR 28 · Nepal ko samaya', 'Solo BR 28 · नेपाली समय') + '\n' +
    games.slice(0, all ? 7 : 1).map(t => {
      const start = date.format(Date.parse(t.start!));
      const n = t.confirmed, capacity = Number(t.slots);
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || !Number.isInteger(capacity) || capacity <= 0) return start;
      const left = Math.max(0, capacity - n);
      return start + ' · ' + n + '/' + capacity + ' ' + pick('registered', 'darta', 'दर्ता') +
        ' · ' + pick(left + ' left', left + ' baki', left + ' बाँकी');
    }).join('\n');
}

// previous holds only the last ZULU answer and is used as a topic hint. No
// earlier answers, account text, room data or player text are echoed back.
export async function soloReply(message: string, previous: string, preferred: 'en' | 'ne',
    load: () => Promise<Slot[] | null>, now = Date.now()): Promise<string | null> {
  const q = normalize(message);
  const direct = series.test(q);
  if (!direct && !/^(?:JD )?Solo BR 28\b/i.test(previous.trim())) return null;
  const request = q.replace(series, ' ').replace(/\s+/g, ' ').trim();
  const calc = request.match(/^(?:(?:and|what about|how much for|for|ani|अनि|ma|मा) )?(\d{1,3})\s*(?:kills?|किल)(?: (?:ko |ma |मा )?(?:kati|kati huncha|kati aaucha|kati paincha|कति|कति आउँछ|कति हुन्छ))?$/);
  // Match whole questions so, e.g., "my Solo BR prize is missing" is never
  // mistaken for a price inquiry, including during multi-message bursts.
  const r = request.replace(/^(?:and |ani |अनि |ko |को )/, '');
  const times = /^(?:next|next match|next game|next event|schedule|all dates|time|date|slots?|seats?|slots left|seats left|when|when is|when is the next|when is next|what time|what time is|how many seats|how many slots|kaile|kahile|kaile ho|kati baje|time kati baje|slot kati|कहिले|कति बजे|कहिले हो|समय|तालिका|कति सिट)$/;
  const terms = /^(?:entry(?: fee)?|fee|price|rules|prizes?|per kill|minimum(?: players)?|min players|how much|kati|entry kati|entry kati ho|per kill kati|kati jana|kati players|प्रवेश शुल्क|शुल्क|नियम|प्रति किल|कति जना|पुरस्कार)$/;
  const wantsTime = (direct && !r) || times.test(r.replace(/ (?:game|match|event)$/, ''));
  if (!calc && !wantsTime && !terms.test(r)) return null;
  const detected = kbLang(q);
  const lang = detected !== 'en' ? detected : !direct && kbLang(previous) !== 'en'
    ? kbLang(previous) : preferred === 'ne' ? 'dv' : 'en';
  const pick = (en: string, ne: string, dv: string) => ({ en, ne, dv })[lang];
  const lines: string[] = [];
  if (wantsTime) {
    lines.push(schedule(await load().catch(() => null), now, lang, /schedule|all dates|तालिका/.test(r)));
  }
  if (calc) {
    const n = Number(calc[1]), gross = n * 28, net = gross - 30;
    if (n > 47) return pick('Solo BR 28 has 48 slots. Enter 0–47 kills.', 'Solo BR 28 ma 48 slot chhan. 0–47 kill rakha.', 'Solo BR 28 मा ४८ सिट छन्। ०–४७ किल राख्नुहोस्।');
    lines.push(pick(
      'Solo BR 28 · ' + n + ' verified kills × Rs 28 = Rs ' + gross + '. After the Rs 30 entry, ' + (net < 0 ? 'a loss of Rs ' + -net : 'Rs ' + net) + '.',
      'Solo BR 28 · ' + n + ' verified kill × Rs 28 = Rs ' + gross + '. Rs 30 entry katda Rs ' + Math.abs(net) + (net < 0 ? ' ghata.' : ' baki.'),
      'Solo BR 28 · ' + n + ' प्रमाणित किल × रु २८ = रु ' + gross + '। रु ३० शुल्क कटाउँदा रु ' + Math.abs(net) + (net < 0 ? ' घाटा।' : ' बाँकी।')));
  } else {
    lines.push(pick(
      'Solo BR 28 costs Rs 30. Each verified kill pays Rs 28. With fewer than 20 eligible players, the ticket moves to the next day at no extra charge.',
      'Solo BR 28 ko entry Rs 30 huncha, harek verified kill ko Rs 28. 20 jana yogya player napuge ticket arko din sarcha. Feri tirnu pardaina.',
      'Solo BR 28 मा प्रवेश रु ३० र प्रति प्रमाणित किल रु २८। २० योग्य खेलाडी नपुगे टिकट अर्को दिन सर्छ। फेरि शुल्क लाग्दैन।'));
  }
  if (wantsTime) lines.push('/events/');
  if (/rules|नियम/.test(r)) lines.push('/rules/');
  return lines.join('\n');
}
