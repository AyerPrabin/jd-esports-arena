// Run with Node 24: node --test tools/zulu-support.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { kbInstant, kbNeedsPerson, kbFallback } from '../supabase/functions/_shared/zulu_kb.ts';
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const PHONE = /986[- ]?8813682|wa\.me/;

test('ZULU has no support number to give', () => {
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
const HUMAN = new Function(src.match(/const HUMAN_ASK = [^\n]*/)[0] + ';return HUMAN_ASK')();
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
