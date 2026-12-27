// Run with node --test games/ludo.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { createLudo } from "./ludo.js";
import { ludoReply } from "./practice.js";

test("Classic requires six to enter and the third consecutive six ends a turn", () => {
  const s = createLudo(2, true);
  assert(!s.apply(0));
  s.apply(1);
  assert.equal(s.turn, 1);
  for (const a of [6, 0, 6, 1, 6]) assert(s.apply(a));
  assert.equal(s.turn, 0);
  assert.deepEqual(s.pieces[1], [0, 0, -1, -1]);
});
test("Captures grant an extra turn, stars protect all pawns, and home requires an exact move", () => {
  const s = createLudo(2, true);
  s.pieces[0][0] = 32;
  s.pieces[1] = [7, 8, -1, -1];
  s.apply(1);
  s.apply(0);
  assert.deepEqual(s.pieces[1], [-1, 8, -1, -1]);
  assert.equal(s.turn, 0);
  s.apply(1);
  s.apply(0);
  assert.equal(s.pieces[1][1], 8);
  const t = createLudo(2, true);
  t.pieces[0] = [56, 56, 56, 55];
  t.apply(2);
  assert.equal(t.turn, 1);
  t.apply(1);
  t.apply(1);
  t.apply(3);
  assert.equal(t.result, "Red wins!");
});
for (const classic of [true, false])
  for (const n of [2, 4]) {
    test(`${classic ? "Classic" : "Strategy"} · ${n} players finish with identical replays`, () => {
      let seed = 101;
      for (let attempt = 0; attempt < (classic ? 60 : 1); attempt++) {
        const s = createLudo(n, classic),
          replay = createLudo(n, classic);
        function play(a) {
          assert(s.apply(a));
          assert(replay.apply(a));
        }
        for (let i = 0; i < 5000 && !s.result; i++) {
          if (classic && !s.roll) {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            play(1 + Math.floor((seed / 2 ** 32) * 6));
            continue;
          }
          const [a, k] = ludoReply(s);
          if (!classic) play(a);
          play(k);
        }
        assert(s.result);
        assert.equal(s.result, replay.result);
        assert.deepEqual(s.pieces, replay.pieces);
        assert(!s.apply(6));
      }
    });
  }
