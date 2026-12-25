import test from 'node:test';
import assert from 'node:assert/strict';
import { dayNotice, ownerNotes, plan, pool, when } from './auto_events.ts';
const T = (s: string) => Date.parse(s + '+05:45');
const base = () => ({ _published_at: 'x', tournaments: [{ name: 'JD Free Fire Open #3', status: 'upcoming', start: '2026-10-04T20:30:00+05:45', prize: 'Rs 400' }, { name: 'JD Free Fire Open #67', status: 'cancelled', start: '2026-12-25T21:00:00+05:45', prize: '260' }] });
const O = (n: number) => `JD Free Fire Open #${n}`;
const R = (o: Record<number, [number, number]>) => new Map(Object.entries(o).map(([k, [teams, points]]) => [O(+k), { teams, points }]));
const d0 = () => plan(base(), new Map(), T('2026-12-25T10:00:00')).doc;   // 68/69 today, 70/71, 72/73, 74/75
const get = (d: any, n: number) => d.tournaments.find((t: any) => t.name === O(n));
const said = (n: number, start: string, c: string) => new Map([[`${O(n)}|${T(start)}`, c]]);
test('opens today and the next three days, right numbers and maximum', () => {
  const p = plan(base(), new Map(), T('2026-12-25T10:00:00'));
  assert.deepEqual(p.created, [68, 69, 70, 71, 72, 73, 74, 75].map(O));
  const a = get(p.doc, 68), b = get(p.doc, 69), z = get(p.doc, 75);
  assert.deepEqual([a.start, a.time, a.entry, a.prize_max], ['2026-12-25T19:30:00+05:45', '7:30 PM NPT', '50 points', '570']);
  assert.deepEqual([b.start, b.date, b.entry, b.prize_max], ['2026-12-25T21:00:00+05:45', 'Fri, Dec 25', '20 points', '228']);
  assert.deepEqual([z.date, z.entry], ['Mon, Dec 28', '20 points']);
  assert.equal(new Set([a.map, a.map2, a.map3]).size, 3); assert.equal(get(p.doc, 3).prize, 'Rs 400');
});
test('same tick twice changes nothing; the next day adds one day', () => {
  const p = plan(d0(), new Map(), T('2026-12-25T10:05:00')); assert.ok(!p.publish && !p.prizeOnly && !p.log.length);
  assert.deepEqual(plan(d0(), R({ 68: [7, 350], 69: [7, 140] }), T('2026-12-25T18:59:00')).created, []);
  const q = plan(plan(d0(), R({ 68: [7, 350], 69: [7, 140] }), T('2026-12-25T19:00:00')).doc, new Map(), T('2026-12-26T00:01:00'));
  assert.deepEqual([q.created, get(q.doc, 76).date], [[O(76), O(77)], 'Tue, Dec 29']);
});
test('prize follows points paid; a free card counts as a squad, not as money', () => {
  const p = plan(d0(), R({ 69: [7, 120] }), T('2026-12-25T12:00:00'));
  assert.ok(p.prizeOnly); assert.equal(get(p.doc, 69).prize, '114');
  assert.equal(get(plan(p.doc, R({ 69: [6, 100] }), T('2026-12-25T12:10:00')).doc, 69).prize, '95');
});
test('6 squads: joined into the next event of the same price; 7 play', () => {
  const p = plan(d0(), R({ 69: [6, 120], 68: [7, 350] }), T('2026-12-25T19:00:00')), t = get(p.doc, 69);
  assert.deepEqual([t.status, t.merged_into, t.cancel_reason, t.date], ['cancelled', O(71), 'Joined with Open #71 on Sat, Dec 26', 'Fri, Dec 25']);
  assert.equal(get(p.doc, 68).go, true); assert.equal(get(p.doc, 71).status, 'upcoming'); assert.deepEqual(p.created, []);
  const q = plan(p.doc, R({ 71: [6, 120], 68: [7, 350] }), T('2026-12-25T19:05:00'));
  assert.equal(get(q.doc, 71).prize, '114'); assert.equal(get(q.doc, 69).merged_into, O(71)); assert.ok(!q.publish);
  assert.equal(get(plan(q.doc, R({ 71: [6, 120], 70: [7, 350] }), T('2026-12-26T19:00:00')).doc, 71).merged_into, O(73));
});
test('once on, the prize never drops, and it is fixed at the start', () => {
  const p = plan(d0(), R({ 69: [7, 140], 68: [7, 350] }), T('2026-12-25T19:00:00')); assert.equal(get(p.doc, 69).prize, '133');
  const q = plan(p.doc, R({ 69: [6, 120] }), T('2026-12-25T19:40:00')); assert.deepEqual([get(q.doc, 69).prize, get(q.doc, 69).status], ['133', 'upcoming']);
  assert.equal(get(plan(q.doc, R({ 69: [8, 160] }), T('2026-12-25T21:05:00')).doc, 69).prize, '133');
});
test('a squad that left just before the decision is not in the locked prize', () => {
  const p = plan(d0(), R({ 68: [8, 400] }), T('2026-12-25T17:26:00')); assert.equal(get(p.doc, 68).prize, '380');
  assert.deepEqual([get(plan(p.doc, R({ 68: [7, 350] }), T('2026-12-25T17:31:00')).doc, 68)].map((t) => [t.go, t.prize]), [[true, '332']]);
});
test('job was down past the start: joined into a later event, even with 9 squads', () => {
  const p = plan(d0(), R({ 69: [9, 180] }), T('2026-12-25T23:30:00')); assert.equal(get(p.doc, 69).merged_into, O(71)); });
test('admin cancels one: it is not made again, and is not a target', () => {
  const d = d0(); get(d, 71).status = 'cancelled'; const p = plan(d, R({ 69: [2, 40], 68: [7, 350] }), T('2026-12-25T19:00:00'));
  assert.deepEqual([p.created, get(p.doc, 69).merged_into], [[], O(73)]); });
test('admin answer: play with 4, join with 8, play with 2 refused', () => {
  const S = '2026-12-25T21:00:00', run = (k: number, c: any) => get(plan(d0(), R({ 69: [k, k * 20] }), T('2026-12-25T19:05:00'), c).doc, 69);
  assert.deepEqual([run(4, said(69, S, 'play'))].map((t) => [t.go, t.prize]), [[true, '76']]);
  assert.equal(run(8, said(69, S, 'move')).merged_into, O(71)); assert.equal(run(2, said(69, S, 'play')).merged_into, O(71)); assert.equal(run(4, new Map()).merged_into, O(71));
});
test('admin is asked once, only when it is a real choice', () => {
  const ask = (k: number, x: string, c: any = new Map()) => ownerNotes(d0(), R({ 69: [k, k * 20] }), T(x), c).filter((n) => n.title.startsWith('❓'));
  const a = ask(4, '2026-12-25T17:30:00'); assert.equal(a.length, 1); assert.match(a[0].body, /by 7:00 PM NPT/); assert.equal(ask(6, '2026-12-25T18:00:00')[0].title, a[0].title);
  assert.deepEqual([ask(4, '2026-12-25T16:30:00'), ask(2, '2026-12-25T18:00:00'), ask(7, '2026-12-25T18:00:00'), ask(4, '2026-12-25T18:00:00', said(69, '2026-12-25T21:00:00', 'move'))].map((x) => x.length), [0, 0, 0, 0]);
});
test('owner is told: on, joined, results needed, and nothing once finished', () => {
  const r = R({ 68: [7, 350], 69: [3, 60] }), d = plan(d0(), r, T('2026-12-25T19:05:00')).doc, at = (x: string) => ownerNotes(d, r, T(x)).map((n) => n.title);
  assert.deepEqual(at('2026-12-25T19:05:00'), [`✅ ${O(68)} is ON, Fri, Dec 25`, `🔁 ${O(69)} joined into ${O(71)}`]);
  assert.deepEqual(at('2026-12-25T22:35:00'), [`📋 Results needed: ${O(68)}`]); get(d, 68).status = 'completed'; assert.deepEqual(at('2026-12-25T22:35:00'), []);
});
test('one player message a day, from 10 AM Nepal, only for events still open', () => {
  const d = d0(); assert.equal(dayNotice(d, T('2026-12-25T09:59:00')), null);
  assert.deepEqual(dayNotice(d, T('2026-12-25T10:00:00')), { key: 'daily:2026-12-25', body: '7:30 PM: 50 points, prize up to Rs 570. 9:00 PM: 20 points, prize up to Rs 228. The prize grows with every squad.' });
  assert.equal(dayNotice(d, T('2026-12-25T19:30:00')), null); assert.equal(dayNotice(d, T('2026-12-26T10:00:00'))!.key, 'daily:2026-12-26');
});
test('dates roll over the year and the UTC day', () => {
  assert.deepEqual(when(T('2027-01-01T00:15:00')), { date: 'Fri, Jan 1', time: '12:15 AM NPT', start: '2027-01-01T00:15:00+05:45' });
  assert.deepEqual([pool(240), pool(600), pool(350), pool(20)], [228, 570, 332, 19]); });
