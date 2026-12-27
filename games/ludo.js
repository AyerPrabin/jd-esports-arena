// The four routes are rotations of the red player's path.
export const names = ["Red", "Green", "Yellow", "Blue"];
const colors = ["#ef3549", "#0ab974", "#ffbf0f", "#2383f5"];
function rotate(x, y, n) {
  while (n-- > 0) [x, y] = [14 - y, x];
  return y * 15 + x;
}
const quarter = [
  [1, 6],
  [2, 6],
  [3, 6],
  [4, 6],
  [5, 6],
  [6, 5],
  [6, 4],
  [6, 3],
  [6, 2],
  [6, 1],
  [6, 0],
  [7, 0],
  [8, 0],
];
const path = Array.from({ length: 52 }, (_, n) =>
  rotate(...quarter[n % 13], Math.floor(n / 13)),
);
const safe = (d) => [0, 8].includes(d % 13);
function square(c, d, k) {
  if (d < 0) return rotate(1 + 3 * (k % 2), 1 + 3 * Math.floor(k / 2), c);
  if (d <= 50) return path[(13 * c + d) % 52];
  return rotate(d - 50, 7, c);
}
const distances = [1, 2, 3, 4, 5, 6];
export const die = () => 1 + Math.floor(Math.random() * 6);
export function createLudo(count, classic) {
  const seats = count === 2 ? [0, 2] : [0, 1, 2, 3];
  const pieces = seats.map(() => [-1, -1, -1, -1]);
  const hands = seats.map(() => new Set(distances));
  const state = {
    classic,
    seats,
    pieces,
    hands,
    square,
    safe,
    legal,
    available,
    apply,
    turn: 0,
    roll: 0,
    face: 0,
    sixes: 0,
    result: "",
    last: "",
    motion: null,
  };
  function legal(step = state.roll) {
    return pieces[state.turn].map((d) => (d < 0 ? step === 6 : d + step <= 56));
  }
  function available(step) {
    return (
      (classic ? step === state.roll : hands[state.turn].has(step)) &&
      legal(step).some(Boolean)
    );
  }
  function next() {
    state.sixes = 0;
    state.turn = (state.turn + 1) % count;
    if (!classic && !distances.some(available))
      hands[state.turn] = new Set(distances);
  }
  function apply(a) {
    if (state.result || !Number.isInteger(a)) return false;
    const { turn, roll } = state,
      c = seats[turn],
      name = names[c];
    if (!roll) {
      if (a < 1 || a > 6 || (!classic && !available(a))) return false;
      state.roll = state.face = a;
      state.motion = null;
      state.last = name + (classic ? " rolled " : " chose ") + a;
      if (classic) {
        state.sixes = a === 6 ? state.sixes + 1 : 0;
        if (state.sixes === 3 || !legal().some(Boolean)) {
          state.last +=
            state.sixes === 3 ? " · Three sixes, turn lost" : " · No move";
          state.roll = 0;
          next();
        }
      }
      return true;
    }
    if (!legal()[a]) return false;
    const row = pieces[turn],
      from = row[a],
      d = from < 0 ? 0 : from + roll;
    row[a] = d;
    state.motion = { turn, k: a, from, d };
    let capture = false;
    if (d <= 50 && !safe(d)) {
      const pos = square(c, d, a);
      pieces.forEach((other, i) => {
        if (i !== turn)
          other.forEach((v, k) => {
            if (v >= 0 && v <= 50 && square(seats[i], v, k) === pos) {
              other[k] = -1;
              capture = true;
            }
          });
      });
    }
    state.last =
      name +
      (capture
        ? " captured a pawn"
        : d === 56
          ? " reached home"
          : from < 0
            ? " entered the board"
            : " moved " + roll);
    state.roll = 0;
    if (row.every((v) => v === 56)) state.result = name + " wins!";
    else if (classic && (roll === 6 || capture || d === 56))
      state.last += " · Roll again";
    else {
      if (!classic) hands[turn].delete(roll);
      next();
    }
    return true;
  }
  return state;
}

// Each quadrant includes its yard, track, star, home lane and centre wedge.
const star =
  '<path d="M0 -15 4 -5 15 -4 7 4 9 15 0 9 -9 15 -7 4 -15 -4 -4 -5Z" stroke-width="1.5"/>';
const face = colors
  .map(
    (color, c) => `<g transform="rotate(${90 * c} 300 300)">
 <rect width="240" height="240" fill="${color}"/>
 <rect x="24" y="24" width="192" height="192" rx="24" fill="#fffdf6"/>
 ${[60, 180].flatMap((x) => [60, 180].map((y) => `<circle cx="${x}" cy="${y}" r="27" fill="${color}" fill-opacity=".22" stroke="${color}" stroke-width="3"/>`)).join("")}
 ${Array.from({ length: 18 }, (_, i) => {
   const x = i % 6,
     y = Math.floor(i / 6),
     start = x === 1 && y === 0,
     lane = x > 0 && y === 1;
   return `<g transform="translate(${x * 40} ${240 + y * 40})"><rect width="40" height="40" fill="${start || lane ? color : "#fffdf8"}" stroke="#333849" stroke-width="1.6"/>
   ${start || i === 14 ? `<g transform="translate(20 20)" fill="${start ? "white" : "#c6cad6"}" stroke="${start ? "white" : "#626a80"}">${star}</g>` : i === 6 ? `<path fill="${color}" d="M6 16H19V7L34 20 19 33V24H6Z"/>` : ""}</g>`;
 }).join("")}
 <path d="M240 240V360L300 300Z" fill="${color}" stroke="#323748" stroke-width="2"/>
</g>`,
  )
  .join("");
export const boardArt = `<svg class="track" viewBox="0 0 600 600" aria-hidden="true">${face}<circle cx="300" cy="300" r="15" fill="#fff" stroke="#333849" stroke-width="2"/><g transform="translate(300 300) scale(.72)" fill="#242b43">${star}</g></svg>`;
const dots = [
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];
export function diceArt(n) {
  return `<span class="cube" aria-hidden="true">${dots[(n || 5) - 1].map((k) => `<i style="grid-area:${1 + Math.floor(k / 3)}/${(k % 3) + 1}"></i>`).join("")}</span>`;
}
function point(c, d, k) {
  const p = square(c, d, k);
  return [
    (((p % 15) + 0.5) * 100) / 15,
    ((Math.floor(p / 15) + 0.5) * 100) / 15,
  ];
}
const pawn =
  '<span class="foot"></span><span class="stem"></span><span class="head"></span>';
export function showLudo(el, state, mine, who, act, mode, seat) {
  const {
    classic,
    turn,
    seats,
    pieces,
    roll,
    result,
    last,
    face,
    hands,
    legal,
    available,
  } = state;
  const color = colors[seats[turn]];
  const caption =
    result ||
    (mine
      ? roll
        ? "Tap a highlighted pawn"
        : classic
          ? "Roll dice"
          : "Choose a move"
      : who + "’s turn");

  const status =
    last ||
    (classic
      ? "Roll a six to bring a pawn out"
      : "Use a six to bring a pawn out");
  el.style.setProperty("--active", color);
  el.innerHTML = `<div class="players">${seats
    .map((c, i) => {
      const label =
        mode === "local"
          ? names[c]
          : seat === i
            ? "You"
            : mode === "practice"
              ? "CPU " + i
              : names[c];
      return `<div class="${i === turn ? "current" : ""}" style="--side:${colors[c]}"><i></i>${label}<b>${pieces[i].filter((d) => d === 56).length}/4</b></div>`;
    })
    .join("")}</div>
 <section class="ludo" aria-label="Ludo board">${boardArt}</section>
 <div id="controls">
 ${classic ? `<button id="roll" ${!mine || roll || result ? "disabled" : ""}>${diceArt(face)}<span>${caption}</span></button>` : `<div class="steps">${distances.map((d) => `<button data-step="${d}" class="${hands[turn].has(d) ? "primary" : "spent"}" ${!mine || roll || !available(d) ? "disabled" : ""}>${d}</button>`).join("")}</div>`}
 </div>
 <p id="last" role="status">${classic || result ? status : caption}</p>
 <details><summary>How to play</summary>${classic ? "Roll a six to enter. A six, a capture or reaching home earns another roll. A third consecutive six ends your turn." : "Choose a number, then a pawn. Use 6 to enter. Numbers refresh when none of the remaining moves are possible."} Stars are safe. Land on an opponent elsewhere to send them back. Reach the centre with an exact move for all four pawns to win.</details>`;
  const board = el.querySelector(".ludo");
  if (classic) el.querySelector("#roll").onclick = () => act("roll");
  else
    el.querySelectorAll("[data-step]").forEach(
      (b) => (b.onclick = () => act(Number(b.dataset.step))),
    );
  const groups = new Map();
  pieces.forEach((row, i) =>
    row.forEach((d, k) => {
      const key = square(seats[i], d, k);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ i, k, d });
    }),
  );
  for (const group of groups.values()) {
    group.forEach(({ i, k, d }, j) => {
      const c = seats[i],
        b = document.createElement("button");
      const playable = mine && roll && i === turn && legal()[k];
      const [x, y] = point(c, d, k);
      const stacked = group.length > 1,
        angle = (j * 2 * Math.PI) / group.length;
      const offset = stacked ? (group.length > 4 ? 2.15 : 1.55) : 0;
      const left = x + offset * Math.cos(angle),
        top = y + offset * Math.sin(angle);
      b.style.cssText = `--side:${colors[c]};left:${left}%;top:${top}%;--size:${d < 0 ? 10 : stacked ? 4.1 : 6.4}cqw`;
      b.className = "pawn" + (playable ? " legal" : "");
      b.disabled = !playable;
      b.setAttribute("aria-label", names[c] + " pawn " + (k + 1));
      b.innerHTML = pawn;
      if (playable) b.onclick = () => act(k);
      b.dataset.pawn = i + "-" + k;
      board.append(b);
    });
  }
}

// Animate over the previous position, before the active player changes.
function rollDie(el, state, player, reduced) {
  const { face, last } = state;
  const color = state.seats[player],
    name = names[color];
  const tumble = reduced ? 0 : 1450,
    hold = 1250;
  const board = el.querySelector(".ludo");
  const layer = document.createElement("div");
  layer.className = "roll-stage";
  layer.style.setProperty("--tumble", tumble + "ms");
  // Opposite faces add up to seven. The host's actual result faces forward.
  const [side, top] = [1, 2, 3].filter((n) => n !== face && n !== 7 - face);
  layer.innerHTML = `<div class="die-flight"><div class="die-body">${[face, 7 - face, side, 7 - side, top, 7 - top].map(diceArt).join("")}</div></div>
  <strong class="die-label"><i></i><span></span></strong>`;
  board.append(layer);
  const button = el.querySelector("#roll");
  const text = layer.querySelector(".die-label span");
  const hint = el.querySelector("#last");
  button.disabled = true;
  text.textContent = name + " rolling…";
  button.innerHTML =
    '<span class="roll-dots" aria-hidden="true">' +
    distances
      .map((n) => '<i style="animation-delay:' + n * 95 + 'ms"></i>')
      .join("") +
    "</span>";
  hint.textContent = "";
  const reveal = () => {
    if (!layer.isConnected) return;
    text.textContent = name + " rolled " + face;
    button.textContent = state.roll
      ? face === 6
        ? "Six! Extra roll after moving"
        : "Move " + face + (face === 1 ? " space" : " spaces")
      : last.includes("Three sixes")
        ? "Three sixes · Turn lost"
        : state.pieces[player].every((d) => d === -1 || d === 56)
          ? "Need a 6 to enter"
          : "No legal move";
    hint.textContent = state.roll
      ? ""
      : names[state.seats[state.turn]] + " goes next";
  };
  if (reduced) reveal();
  else setTimeout(reveal, tumble);
  return tumble + hold;
}

export function animateLudo(el, state, player) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!state.motion)
    return state.classic ? rollDie(el, state, player, reduced) : 0;
  const { turn, k, from, d } = state.motion;
  const b = el.querySelector('[data-pawn="' + turn + "-" + k + '"]');
  if (!b || reduced) return 0;
  el.querySelectorAll(".legal").forEach((p) => {
    p.classList.remove("legal");
    p.disabled = true;
  });
  const c = state.seats[turn];
  const button = el.querySelector("#roll");
  const action =
    names[c] + (from < 0 ? " entering the board" : " moving " + state.face);
  if (button) button.lastElementChild.textContent = action;
  el.querySelector("#last").textContent = button ? "" : action;
  b.style.zIndex = 8;
  const frames = [
    { left: b.style.left, top: b.style.top, transform: "translate(-50%,-50%)" },
  ];
  for (let step = from + 1; step <= d; step++) {
    const [x, y] = point(c, step, k);
    const prev = frames.at(-1);
    frames.push({
      left: (parseFloat(prev.left) + x) / 2 + "%",
      top: (parseFloat(prev.top) + y) / 2 + "%",
      transform: "translate(-50%,-80%) scale(1.13)",
    });
    frames.push({
      left: x + "%",
      top: y + "%",
      transform: "translate(-50%,-50%)",
    });
  }
  const duration = from < 0 ? 550 : Math.max(350, (d - from) * 205);
  b.animate(frames, { duration, fill: "forwards" });
  return duration + 260;
}
