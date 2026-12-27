// Lightweight local opponents for practice. No network or account required.
const value = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
export function chessReply(chess) {
  let best = -Infinity,
    choice;
  for (const move of chess.moves({ verbose: true })) {
    const { from, to, promotion, piece, captured } = move;
    const center =
      7 -
      Math.abs(3.5 - "abcdefgh".indexOf(to[0])) -
      Math.abs(4.5 - Number(to[1]));
    let score =
      (value[captured] || 0) + (promotion ? value[promotion] - 100 : 0);
    score += center * 3 + (move.san.includes("+") ? 12 : 0);
    if (move.san.includes("#")) return move.lan;
    if (move.isKingsideCastle() || move.isQueensideCastle()) score += 55;
    if ("nb".includes(piece) && from[1] === "8") score += 20;
    chess.move({ from, to, promotion });
    let danger = 0;
    for (const reply of chess.moves({ verbose: true })) {
      if (reply.san.includes("#")) danger = 100000;
      if (reply.captured) danger = Math.max(danger, value[reply.captured]);
    }
    chess.undo();
    score -= danger;
    if (score > best) {
      best = score;
      choice = move.lan;
    }
  }
  return choice;
}
export function ludoReply({
  pieces,
  turn,
  seats,
  square,
  safe,
  available,
  legal,
}) {
  let best = -Infinity,
    choice;
  for (let distance = 1; distance <= 6; distance++) {
    if (!available(distance)) continue;
    legal(distance).forEach((canMove, k) => {
      if (!canMove) return;
      const from = pieces[turn][k],
        to = from < 0 ? 0 : from + distance;
      let score = distance + to / 25;
      // Alternate sprinters and builders so four seats don't mirror each
      // other into an endless capture cycle in Strategy.
      if (from < 0 && turn % 2 === 0) score += 12;
      if (to === 56) score += 38;
      if (to <= 50) {
        if (safe(to)) score += 4;
        else
          pieces.forEach((row, i) => {
            if (i === turn) return;
            for (const d of row) {
              if (d < 0 || d > 50) continue;
              if (square(seats[i], d, 0) === square(seats[turn], to, k))
                score += 30 + d;
            }
          });
      }
      if (score > best) {
        best = score;
        choice = [distance, k];
      }
    });
  }
  return choice;
}
