// Run with Node 24: node --test tools/zulu-challenge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kbMatch, kbAnswer } from '../supabase/functions/_shared/zulu_kb.ts';

const asks = {
  chcreate: ['how to create challenge', 'challenge kasari khelne', 'how to play challenge'],
  chtimes: ['nobody accepted my challenge', 'challenge kasaile accept garena', 'challenge time limit'],
  chcancel: ['how to cancel challenge', 'accept gareko challenge cancel garne', 'challenge decline'],
  chwin: ['challenge jitda kati paincha', 'minimum stake', 'challenge fee'],
  chinvite: ['challenge a friend', 'sathi lai challenge'],
  chrulebreak: ['opponent le rule todyo', 'opponent cheated challenge', 'emulator bata khelyo'],
  chresult: ['challenge result', 'challenge haryo', 'we won', 'lose', 'loss'],
  lonewolf: ['lone wolf kasari khelne'],
  csrules: ['clash squad rules', 'oscar allowed'],
  withdraw: ['withdraw kasari garne', 'how much can i withdraw', 'kati points withdraw garna milcha', 'minimum withdraw', 'gift points withdraw'],
  withdrawpending: ['withdraw aayena'],
  tenpercent: ['15 point withdraw garda 1 point matra aayo'],
  challenge: ['challenge k ho', 'how to challenge'],
};
for (const [id, qs] of Object.entries(asks)) for (const q of qs)
  test(`"${q}" -> ${id}`, () => assert.equal(kbMatch(q)[0]?.entry.id, id, JSON.stringify(kbMatch(q).map(h => [h.entry.id, +h.score.toFixed(2)]))));

test('numbers match the database rules', () => {
  const a = (q, l = 'en') => kbAnswer(kbMatch(q)[0].entry, l);
  for (const l of ['en', 'ne']) {
    for (const s of [10, 20, 50, 100, 500]) assert.match(a('challenge fee', l), new RegExp(`${s}[^.]*→ ${s * 2 - 2}`));
    assert.match(a('withdraw kasari', l), /100/); assert.match(a('withdraw kasari', l), /Rs 99/);
    assert.match(a('challenge time limit', l), /2 (hours|ghanta)[\s\S]*15 minute[\s\S]*3 (hours|ghanta)[\s\S]*10 minute/);
  }
});
const dv = { challenge: 'च्यालेन्ज के हो', chcreate: 'च्यालेन्ज कसरी खेल्ने?', chtimes: 'मेरो च्यालेन्ज कसैले स्वीकार गरेन', chcancel: 'च्यालेन्ज कसरी रद्द गर्ने', chwin: 'च्यालेन्ज जितेमा कति पाइन्छ',
  chinvite: 'साथीलाई च्यालेन्ज', chrulebreak: 'विपक्षीले नियम तोड्यो', chresult: 'च्यालेन्ज हार्यो', lonewolf: 'लोन वुल्फ कसरी खेल्ने', withdraw: 'पैसा कसरी निकाल्ने' };
for (const [id, q] of Object.entries(dv)) test(`Devanagari: ${id}`, () => {
  const e = kbMatch(q)[0]?.entry; assert.equal(e?.id, id); assert.match(kbAnswer(e, 'dv'), /[ऀ-ॿ]{3}/); assert.doesNotMatch(kbAnswer(e, 'dv'), /जुवा|बाजी/);
});
test('the prompt no longer contradicts itself, and answer ids are unique', () => {
  const p = readFileSync(new URL('../supabase/functions/_shared/zulu.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(p, /nobody accepts in 24 hours|within 12 hours of accepting/);
  const k = readFileSync(new URL('../supabase/functions/_shared/zulu_kb.ts', import.meta.url), 'utf8');
  const ids = [...k.matchAll(/\{ id: '([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), []);
});
test('never calls a challenge a bet', () => {
  for (const q of Object.values(asks).flat()) for (const l of ['en', 'ne'])
    assert.doesNotMatch(kbAnswer(kbMatch(q)[0].entry, l), /\b(bet|betting|wager|gambl\w*|juwa)\b/i);
});

test('every topic answers in Nepali script and its own Nepali questions find it', () => {
  const k = readFileSync(new URL('../supabase/functions/_shared/zulu_kb.ts', import.meta.url), 'utf8');
  const wrong = [];
  let n = 0;
  for (const m of k.matchAll(/\{ id: '([^']+)',(?:\s*(?:small|flag): (?:true|false),)*\s*q: '((?:[^'\\]|\\.)*)'/g)) {
    n++;
    const ps = m[2].split('|').filter((p) => /[ऀ-ॿ]/.test(p));
    if (!ps.length) wrong.push([m[1], 'no Nepali question']);
    for (const p of ps) {
      const e = kbMatch(p)[0]?.entry;
      if (e?.id !== m[1]) wrong.push([p, e?.id, 'not', m[1]]);
      else if (!/[ऀ-ॿ]{2}/.test(kbAnswer(e, 'dv'))) wrong.push([m[1], 'answer not in Nepali script']);
    }
  }
  assert.equal(n, [...k.matchAll(/\{ id: '/g)].length); assert.deepEqual(wrong, []);
});
