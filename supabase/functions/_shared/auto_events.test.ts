import test from 'node:test';
import assert from 'node:assert/strict';
import { plan, pool, when } from './auto_events.ts';
const T = (s: string) => Date.parse(s + '+05:45');
const base = () => ({ _published_at: 'x', tournaments: [{ name: 'JD Free Fire Open #3', status: 'upcoming', start: '2026-10-04T20:30:00+05:45', prize: 'Rs 400' }, { name: 'JD Free Fire Open #67', status: 'cancelled', start: '2026-12-25T21:00:00+05:45', prize: '260' }] });
const R = (o: Record<string, [number, number]>) => new Map(Object.entries(o).map(([k, [teams, points]]) => [k, { teams, points }]));
const d0 = () => plan(base(), new Map(), T('2026-12-25T10:00:00')).doc;
const get = (d: any, n: number) => d.tournaments.find((t: any) => t.name.endsWith('#' + n));
test('creates both events today, right numbers and maximum', () => {
  const p = plan(base(), new Map(), T('2026-12-25T10:00:00'));
  assert.deepEqual(p.created, ['JD Free Fire Open #68', 'JD Free Fire Open #69']);
  const a = get(p.doc, 68), b = get(p.doc, 69);
  assert.deepEqual([a.start, a.time, a.entry, a.prize, a.prize_max], ['2026-12-25T19:30:00+05:45', '7:30 PM NPT', '50 points', '0', '570']);
  assert.deepEqual([b.start, b.date, b.entry, b.prize_max], ['2026-12-25T21:00:00+05:45', 'Fri, Dec 25', '20 points', '228']);
  assert.equal(new Set([a.map, a.map2, a.map3]).size, 3);
  assert.equal(get(p.doc, 3).prize, 'Rs 400');
});
test('same tick twice changes nothing', () => { const p = plan(d0(), new Map(), T('2026-12-25T10:05:00')); assert.ok(!p.publish && !p.prizeOnly && !p.log.length); });
test('prize follows points paid; a free card counts as a squad, not as money', () => {
  const p = plan(d0(), R({ 'JD Free Fire Open #69': [7, 120] }), T('2026-12-25T12:00:00'));
  assert.ok(p.prizeOnly); assert.equal(get(p.doc, 69).prize, '114');
  assert.equal(get(plan(p.doc, R({ 'JD Free Fire Open #69': [6, 100] }), T('2026-12-25T12:10:00')).doc, 69).prize, '95');
});
test('6 squads: moved a day, no second event made, prize kept; then moved again', () => {
  const r = R({ 'JD Free Fire Open #69': [6, 120], 'JD Free Fire Open #68': [7, 350] });
  const p = plan(d0(), r, T('2026-12-25T19:00:00')), t = get(p.doc, 69);
  assert.deepEqual([t.start, t.date, t.postponed, t.prize, t.go], ['2026-12-26T21:00:00+05:45', 'Sat, Dec 26', 1, '114', undefined]);
  assert.deepEqual(p.created, []);
  const q = plan(p.doc, r, T('2026-12-26T19:00:00'));
  assert.deepEqual([get(q.doc, 69).date, get(q.doc, 69).postponed], ['Sun, Dec 27', 2]);
});
test('7 squads: plays, prize never drops after that, fixed at the start, next day opens', () => {
  const p = plan(d0(), R({ 'JD Free Fire Open #69': [7, 140], 'JD Free Fire Open #68': [7, 350] }), T('2026-12-25T19:00:00'));
  assert.equal(get(p.doc, 69).go, true); assert.equal(get(p.doc, 69).prize, '133');
  const q = plan(p.doc, R({ 'JD Free Fire Open #69': [6, 120] }), T('2026-12-25T19:40:00'));
  assert.deepEqual([get(q.doc, 69).prize, get(q.doc, 69).date], ['133', 'Fri, Dec 25']);
  const s = plan(q.doc, R({ 'JD Free Fire Open #69': [8, 160] }), T('2026-12-25T21:05:00'));
  assert.equal(get(s.doc, 69).prize, '133');
  const n = s.doc.tournaments.filter((t: any) => t.auto === 'd20' && t.start > '2026-12-26');
  assert.deepEqual([n.length, n[0].start], [1, '2026-12-26T21:00:00+05:45']);
});
test('job was down past the start: still moved to a future time', () => { const p = plan(d0(), new Map(), T('2026-12-25T23:30:00')); assert.equal(get(p.doc, 69).start, '2026-12-26T21:00:00+05:45'); });
test('admin cancels one: the replacement is the next day, not the same slot', () => {
  const d = d0(); get(d, 69).status = 'cancelled'; const p = plan(d, new Map(), T('2026-12-25T12:00:00'));
  assert.equal(p.doc.tournaments.at(-1).start, '2026-12-26T21:00:00+05:45'); });
test('dates roll over the year and the UTC day', () => {
  assert.deepEqual(when(T('2027-01-01T00:15:00')), { date: 'Fri, Jan 1', time: '12:15 AM NPT', start: '2027-01-01T00:15:00+05:45' });
  assert.deepEqual([pool(240), pool(600), pool(350), pool(20)], [228, 570, 332, 19]); });
test('a squad that left just before the decision is not in the locked prize', () => {
  const p = plan(d0(), R({ 'JD Free Fire Open #68': [8, 400] }), T('2026-12-25T17:26:00'));
  assert.equal(get(p.doc, 68).prize, '380');
  const q = plan(p.doc, R({ 'JD Free Fire Open #68': [7, 350] }), T('2026-12-25T17:31:00'));
  assert.deepEqual([get(q.doc, 68).go, get(q.doc, 68).prize], [true, '332']);
  // join and leave again after the lock: raises it once, never adds up
  const j = plan(q.doc, R({ 'JD Free Fire Open #68': [8, 400] }), T('2026-12-25T17:40:00')).doc;
  const l = plan(j, R({ 'JD Free Fire Open #68': [7, 350] }), T('2026-12-25T17:45:00')).doc;
  assert.equal(get(plan(l, R({ 'JD Free Fire Open #68': [8, 400] }), T('2026-12-25T17:50:00')).doc, 68).prize, '380');
});
