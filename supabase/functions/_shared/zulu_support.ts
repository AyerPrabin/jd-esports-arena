// When does a player get the admin's WhatsApp? (owner, 2 Jan 2027) ZULU tries first. Not solved after 3 of its
// replies, or the player is very frustrated: the number. Code decides this, never the AI (safeReply removes any number
// the AI writes), so an ordinary question can't bring it out. This is the only file with the number.
import { kbFacts, kbLang, kbNeedsPerson } from './zulu_kb.ts';

const TRIES = 3;
const ADMIN_WA = '+977 986-8813682', ADMIN_WA_LINK = 'https://wa.me/9779868813682';

export const HUMAN_ASK = /\b(talk|speak|chat|connect)( me)? (to|with) (a |an |the )?(real |jd )?(person|human|admin|mod|moderator|owner|staff|support)\b|\breal (person|human)\b.{0,12}\b(please|want|need|chahiyo)|\b(want|need) (a |an )?(human|real person|admin|mod)\b|\b(admin|mod|owner|host|support)( ko| sanga| lai)? ?(number|contact|whatsapp|phone|bolau\w*|kura garnu)|(मान्छे|एडमिन|मोड)(सँग|लाई)? ?(कुरा|बोलाउ|चाहियो|को नम्बर)/i;
const UNSOLVED = /\b(still (not|no|nothing|waiting|same|didn'?t|doesn'?t)|not (solved|fixed|working|yet)|(didn'?t|doesn'?t|did not|does not|won'?t) (work|come|help|open|load)|same (problem|issue|error)|can'?t|cannot|help me|a?ajhai|(b?h|v)ayena|b?haena|aa?yena|milena|chalena|khulena|samasya)\b|अझै|भएन|आएन|मिलेन|खुलेन|चलेन|समस्या/i;
const ANGRY = /\b(fraud|scam(med|mer)?|thagi|thug|chor|useless|worst|angry|frustrat\w*|fed up|wtf|f+u+c+k\w*|bull ?shit|stupid|idiot|bakwas|be?kar|pathetic|muji|machikne)\b|ठगी|ठग|चोर|बेकार|रिस उठ/i;
const SOLVED = /\b(solved|fixed|it works|working now|got it|thank\w*|dhanyabad|milyo|aayo|b?hayo aba)\b|धन्यवाद|मिल्यो|आयो/i;

const unsolved = (t: string) => UNSOLVED.test(t) || HUMAN_ASK.test(t) || kbNeedsPerson(t);
/** The player's message is about something that is wrong (not an ordinary question). */
export const isProblem = (t: string) => unsolved(t) || ANGRY.test(t);
export const gaveAdmin = (t: string) => t.includes(ADMIN_WA_LINK);

export interface Turn { player: boolean; text: string }
// the open problem starts after the last "thanks, solved" and after the last time the number was given
function openIssue(turns: Turn[]): Turn[] {
  let from = 0;
  turns.forEach((t, i) => { if (t.player ? SOLVED.test(t.text) && !isProblem(t.text) : gaveAdmin(t.text)) from = i + 1; });
  const issue = turns.slice(from), start = issue.findIndex((t) => t.player && isProblem(t.text));
  return start < 0 ? [] : issue.slice(start);
}
/** "still not working" names no topic, so the AI drifted to another one: this tells it which problem is open and the facts for it. */
export function troubleNote(turns: Turn[]): string {
  const last = turns[turns.length - 1], open = openIssue(turns), tries = open.filter((t) => !t.player).length;
  if (!tries || !last?.player || !isProblem(last.text)) return '';
  const asked = open.filter((t) => t.player).map((t) => t.text), facts = [...new Set(asked.flatMap(kbFacts))].slice(0, 3);
  return `\n\nOPEN PROBLEM (the player says it is NOT solved after ${tries} ${tries === 1 ? 'reply' : 'replies'}). In their words: "${asked[0].replace(/\s+/g, ' ').slice(0, 200)}".
Stay on exactly this problem, never switch to another topic. Don't repeat a step that is already in this chat. ` +
    (facts.length ? 'Checked facts about it:\n' + facts.map((f) => '- ' + f).join('\n') + '\n' : '') +
    'Give ONE step they have not tried yet. If every step above was tried, ask ONE short question that finds the cause (the exact error text, phone model, or a screenshot). Two or three short sentences, plain and kind.';
}

/** turns: this conversation, oldest first, the player's newest message last. waitedMin: how long a hand-off to the team is unanswered. */
export function adminDue(turns: Turn[], waitedMin = 0): boolean {
  const last = turns[turns.length - 1];
  if (!last?.player || !isProblem(last.text)) return false;
  if (HUMAN_ASK.test(last.text) && turns.some((t) => !t.player && gaveAdmin(t.text))) return true;   // asks for it again
  if (waitedMin >= 15) return true;                                                                   // nobody from the team came
  const open = openIssue(turns), tries = open.filter((t) => !t.player).length;
  if (tries >= TRIES || (HUMAN_ASK.test(last.text) && tries >= 2)) return true;
  // very frustrated about a real problem: one try is enough; swearing alone needs two
  return ANGRY.test(last.text) && tries >= (open.some((t) => t.player && unsolved(t.text)) ? 1 : 2);
}

const LINE = {
  en: `Sorry this is not solved yet. Talk to the JD admin on WhatsApp: ${ADMIN_WA}\n${ADMIN_WA_LINK}\nSend your username, what happened and a screenshot, so it can be settled in one go.`,
  ne: `Sorry, ajhai milena. JD admin sanga WhatsApp ma kura gara: ${ADMIN_WA}\n${ADMIN_WA_LINK}\nUsername, k bhayo ra screenshot pathau, ekai choti ma milos.`,
  dv: `माफ गर्नुहोस्, अझै मिलेन। JD admin सँग WhatsApp मा कुरा गर्नुहोस्: ${ADMIN_WA}\n${ADMIN_WA_LINK}\nUsername, के भयो र screenshot पठाउनुहोस्, एकै पटकमा मिलोस्।`,
};
export const adminLine = (turns: Turn[]) => LINE[[...turns].reverse().filter((t) => t.player).map((t) => kbLang(t.text)).find((l) => l !== 'en') || 'en'];
