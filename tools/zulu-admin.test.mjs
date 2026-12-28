// Run with Node 24: node --test tools/zulu-admin.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nameScore, bestMatches } from '../supabase/functions/_shared/name_match.ts';
const squads = ['Jhapali', 'Paragon esports', 'YOUTH ESPORTS', 'TEAM ONE DOT', 'BH HOOD', 'JD ESPORTS', 'RYL Esports', 'VALKYRIX ESPORT', 'Valhalla esp'].map((n) => ({ n }));
const top = (q) => bestMatches(q, squads, (r) => [r.n])[0]?.n;
test('spoken or half remembered names find the right squad', () => {
  for (const [q, want] of [['P esport', 'Paragon esports'], ['paragan', 'Paragon esports'], ['youth', 'YOUTH ESPORTS'], ['one dot', 'TEAM ONE DOT'],
    ['valkirix', 'VALKYRIX ESPORT'], ['valhala', 'Valhalla esp'], ['jhapali', 'Jhapali'], ['JD ESPORTS', 'JD ESPORTS']]) assert.equal(top(q), want, q);
});
test('unknown names and empty text match nothing', () => {
  assert.equal(top('zzqx'), undefined); assert.equal(nameScore('', 'x'), 0); assert.equal(nameScore('x', null), 0);
});
const html = readFileSync(new URL('../admin/index.html', import.meta.url), 'utf8');
const re = (n) => new Function('return ' + html.match(new RegExp(n + '=(/.*?/i?)[,;]'))[1])();
test('money and permanent actions always need a tap', () => {
  const tap = re('ZC_TAP');
  for (const t of ['approve_load', 'reject_load', 'pay_withdrawal', 'reject_withdrawal', 'credit_points', 'refund_entry', 'pay_prizes', 'publish_results', 'cancel_event', 'announce']) assert.ok(tap.test(t), t);
  assert.ok(!tap.test('room_code'));
  const money = re('ZC_MONEY');   // never part of "Confirm all"
  for (const t of ['approve_load', 'pay_withdrawal', 'credit_points', 'refund_entry', 'pay_prizes', 'publish_results', 'cancel_event']) assert.ok(money.test(t), t);
});
test('only a clear confirm counts as yes', () => {
  const yes = re('ZC_YES'), no = re('ZC_NO');
  for (const t of ['confirm', 'Confirm.', 'yes confirm', 'do it', 'कन्फर्म']) assert.ok(yes.test(t), t);
  for (const t of ['yes', 'do not confirm', 'confirm the next event at 10', "don't do it", 'ok']) assert.ok(!yes.test(t), t);
  assert.ok(no.test('cancel') && !no.test('cancel event 76'));
});
