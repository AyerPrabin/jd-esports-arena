// Run with Node 24: node --test tools/zulu-support.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { kbInstant, kbNeedsPerson, kbFallback } from '../supabase/functions/_shared/zulu_kb.ts';
import { adminDue, adminLine, gaveAdmin, HUMAN_ASK, troubleNote } from '../supabase/functions/_shared/zulu_support.ts';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const PHONE = /986[- ]?8813682|wa\.me/;

test('the AI has no support number: only zulu_support.ts does', () => {
  for (const f of ['zulu.ts', 'zulu_kb.ts'].map((x) => 'supabase/functions/_shared/' + x).concat('supabase/functions/zulu-auto/index.ts'))
    assert.doesNotMatch(read(f).replace(/export const noPhone[^\n]*/, ''), PHONE, f);
  for (const f of ['home.js', 'ui.js', 'wallet/index.html', 'about/index.html']) assert.doesNotMatch(read(f), /986[- ]?8813682/, f);
});
const noPhone = new Function(stripTypeScriptTypes(read('supabase/functions/_shared/zulu.ts').match(/export const noPhone[^\n]*/)[0].replace('export ', '')) + ';return noPhone')();
test('a number the AI writes anyway is removed, other numbers stay', () => {
  for (const t of ['Call +977 986-8813682 now', 'call 9868813682', '977-9868813682', 'https://wa.me/9779868813682?text=hi', '984 123 4567'])
    assert.doesNotMatch(noPhone(t), /\d{4}|wa\.me/, t);
  const keep = 'Rs 175 (88 / 52 / 35), code 1VDLJI9, 2027-01-02 21:30, UID 1234567890, 500 → 998';
  assert.equal(noPhone(keep), keep);
});
test('known questions are instant, in the player\'s language', () => {
  for (const q of ['tournament rules', 'withdraw kasari garne', 'च्यालेन्ज कसरी खेल्ने', 'challenge kasari khelne', 'room id kaile aaucha', 'पासवर्ड बिर्सिएँ']) assert.ok(kbInstant(q), q);
  assert.match(kbInstant('पैसा कसरी निकाल्ने'), /कम्तीमा/);
});
test('live, personal, serious or unclear questions are never answered from the book alone', () => {
  for (const q of ['when is the next tournament', 'points aayena', 'withdraw aayena', 'mero kati point cha', 'mero refund aayena', 'why am i banned', 'opponent cheated challenge', 'result kaile aaucha',
    'hello my team paid 50 points but the match was cancelled yesterday']) assert.equal(kbInstant(q), null, q);
  assert.equal(kbInstant('withdraw', [], true), null);
});

// the real hand-off code from zulu-auto
const src = read('supabase/functions/zulu-auto/index.ts');
const HUMAN = HUMAN_ASK;
test('asking for a person or a number is recognised, normal questions are not', () => {
  for (const q of ['🙋 I want to talk to a person from the JD team, please.', 'i want to talk to admin', 'admin number', 'admin ko number deu', 'host contact', 'real person please', 'मान्छेसँग कुरा', 'एडमिनको नम्बर'])
    assert.ok(HUMAN.test(q), q);
  for (const q of ['how many people in a squad', 'slot number', 'room id', 'whatsapp number change', 'is the host paying the prize', 'team chat kaha cha']) assert.ok(!HUMAN.test(q), q);
});
test('serious problems go straight to the team', () => {
  for (const q of ['points aayena', 'withdraw aayena', 'why am i banned']) assert.ok(kbNeedsPerson(q), q);
  for (const q of ['tournament rules', 'hello', 'withdraw kasari garne']) assert.ok(!kbNeedsPerson(q), q);
});
const money = new Function(stripTypeScriptTypes(src.slice(src.indexOf('const ago ='), src.indexOf('async function answer('))) + ';return moneyLines')();
test('payments: normal waits are explained, late ones are marked for a person', () => {
  const at = (m) => new Date(Date.now() - m * 60000).toISOString(), none = { data: [] };
  const load = (m) => money({ data: [{ amount: 50, status: 'pending', created_at: at(m) }] }, none, none)[0];
  assert.match(load(20), /20 min ago, being checked, NORMAL/); assert.match(load(61), /OVERDUE/);
  const out = (m) => money(none, { data: [{ amount: 100, payout: 99, status: 'pending', created_at: at(m) }] }, none)[1];
  assert.match(out(600), /NORMAL/); assert.match(out(1500), /OVERDUE/);
  assert.match(money({ error: {} }, none, none)[0], /do not guess/); assert.match(money(none, none, none)[0], /none/);
});

// P = player, Z = ZULU
const talk = (...a) => a.map((t) => ({ player: t.startsWith('P '), text: t.slice(2) }));
const Z = 'Z Please check your wallet history.';
test('admin WhatsApp: only after 3 tries at a real problem', () => {
  const p = 'P points aayena';
  assert.equal(adminDue(talk(p)), false);
  assert.equal(adminDue(talk(p, Z, 'P still not working')), false);
  assert.equal(adminDue(talk(p, Z, 'P still not', Z, 'P ajhai aayena')), false);
  assert.equal(adminDue(talk(p, Z, 'P still not', Z, 'P ok wait', Z, 'P ajhai aayena')), true);
  assert.equal(adminDue(talk('P पैसा आएन', Z, 'P अझै आएन', Z, 'P भएन', Z, 'P अझै आएन')), true);
});
test('ordinary questions never bring it out, however many', () => {
  assert.equal(adminDue(talk('P rules', Z, 'P which map', Z, 'P room id kaile aaucha', Z, 'P prize kati', Z, 'P when is the next match')), false);
  assert.equal(adminDue(talk('P rules', Z, 'P which map', Z, 'P prize kati', Z, 'P points aayena')), false);   // the problem only starts now
  assert.equal(adminDue(talk('P points aayena', Z, 'P still not', Z, 'P ok', Z, 'P when is the next match')), false);
  assert.equal(adminDue(talk('P points aayena', Z, 'P still not', Z, 'P milyo thanks', Z, 'P withdraw aayena')), false);   // solved, new problem
});
test('very frustrated: sooner, but ZULU always gets one try', () => {
  assert.equal(adminDue(talk('P this is fraud, points aayena')), false);
  assert.equal(adminDue(talk('P points aayena', Z, 'P you are useless, this is a scam')), true);
  assert.equal(adminDue(talk('P fuck you', Z, 'P stupid bot')), false);
});
test('asking for a person: third time, and again at once after it was given', () => {
  const ask = 'P i want to talk to admin';
  assert.equal(adminDue(talk(ask)), false); assert.equal(adminDue(talk(ask, Z, ask)), false); assert.equal(adminDue(talk(ask, Z, ask, Z, ask)), true);
  const given = 'Z ' + adminLine(talk(ask));
  assert.equal(adminDue(talk(ask, given, 'P admin number?')), true);
  assert.equal(adminDue(talk(ask, given, 'P when is the next match')), false);
  assert.equal(adminDue(talk('P points aayena', Z, 'P ajhai aayena'), 20), true);   // the team was asked 20 minutes ago
});
test('the line is in the player\'s language and has the WhatsApp link', () => {
  for (const [q, re] of [['P still not working', /Talk to the JD admin/], ['P ajhai points aayena bro', /kura gara/], ['P अझै आएन', /कुरा गर्नुहोस्/]]) {
    const l = adminLine(talk(q)); assert.match(l, re); assert.match(l, /986-8813682/); assert.ok(gaveAdmin(l));
  }
});

const zsrc = stripTypeScriptTypes(read('supabase/functions/_shared/zulu.ts')), grab = (a, b) => zsrc.slice(zsrc.indexOf(a), zsrc.indexOf(b));
const { fixSite, cleanStream } = new Function((grab('export const noPhone', '// Last check on every reply')).replace(/export /g, '') + ';return { fixSite, cleanStream }')();
test('a misspelled JD address is corrected, other addresses stay', () => {
  for (const t of ['jodesp.co.uk', 'jdesports.co.uk', 'www.jdesport.com', 'jdsport.co.uk', 'JDEsport.co.uk', 'jdesportsarena.com']) assert.equal(fixSite(`Open ${t}/wallet/ now.`), 'Open jdesport.co.uk/wallet/ now.', t);
  for (const t of ['https://jdesport.co.uk/rules/', 'discord.gg/dgvQTbNvVu', '@jdesportsarena', 'esewa.com.np', 'google.com', 'prabin@jdesport.co.uk']) assert.equal(fixSite(t), t);
});
test('a streamed reply is cleaned too, wherever the pieces are cut', () => {
  const full = 'Open jodesp.co.uk in Chrome, or call +977 986-8813682 today. Rs 99, 21:30 and 1VDLJI9 stay.';
  for (let n = 1; n < 12; n++) { let o = ''; const c = cleanStream((t) => { o += t; }); for (let i = 0; i < full.length; i += n) c.push(full.slice(i, i + n)); c.end();
    assert.equal(o, 'Open jdesport.co.uk in Chrome, or call the JD Esports chat today. Rs 99, 21:30 and 1VDLJI9 stay.', 'pieces of ' + n); }
});
test('things that don\'t work get the checked steps first, but not the same steps twice', () => {
  for (const [q, re] of [['google login bhayena', /Chrome/], ['google login not working', /Chrome/], ['app khulena', /download/], ['notification aayena', /Notifications/], ['i forgot my password', /Forgot password/], ['photo upload hudaina', /Photos/], ['एप खुलेन', /download/]]) {
    const a = kbInstant(q); assert.match(String(a), re, q); assert.equal(kbInstant(q, [], true, [a]), null, q);
  }
});
test('"still not working" keeps the AI on the first problem', () => {
  const n = troubleNote(talk('P google login bhayena', Z, 'P ajhai bhayena', Z, 'P still not working'));
  assert.match(n, /google login bhayena/); assert.match(n, /after 2 replies/); assert.match(n, /email and password/); assert.doesNotMatch(n, /Autostart/);
  assert.equal(troubleNote(talk('P google login bhayena')), ''); assert.equal(troubleNote(talk('P rules', Z, 'P which map')), '');
});
