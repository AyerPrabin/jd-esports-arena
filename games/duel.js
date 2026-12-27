// Casual five-round contests. Times are measured on the player's own device
// so a slower network does not add to their response time.
const $ = (id) => document.getElementById(id);
const rounds = 5,
  limit = 8000,
  miss = limit + 1;
const random = (n) => Math.floor(Math.random() * n);
function challenge(game, n) {
  if (game === 2) {
    const tiles = new Set();
    while (tiles.size < n + 3) tiles.add(random(16));
    return [...tiles];
  }
  return game === 3 ? 1400 + random(2600) : [1 + random(30), 1 + random(19)];
}
const time = (t) => (t === miss ? "Miss" : t + " ms");
export function duel(game, host, send, complete, practice = false) {
  let state = { results: [], task: null },
    seen = -1,
    answer = null,
    other = null,
    playing = false,
    done = false;
  let phase, deadline, advance, watchdog, retry, feedback;
  const me = host ? 0 : 1;
  function stop() {
    clearTimeout(phase);
    clearTimeout(deadline);
    clearTimeout(advance);
    clearTimeout(watchdog);
    clearInterval(retry);
    playing = false;
  }
  function publish() {
    if (!practice) send({ kind: "duel", state });
  }
  function start() {
    if (seen >= 0 || !host) return;
    state.task = challenge(game, 0);
    publish();
    render();
  }
  function receive(m) {
    if (done) return;
    if (host) {
      if (
        m.kind === "score" &&
        playing &&
        m.n === seen &&
        Number.isInteger(m.value) &&
        m.value >= 0 &&
        m.value <= miss &&
        other === null
      ) {
        other = m.value;
        resolve();
      }
    } else if (m.kind === "duel" && Array.isArray(m.state?.results)) {
      const s = m.state,
        n = s.results.length;
      if (
        n > rounds ||
        n < seen ||
        !s.results.every(
          (pair) =>
            Array.isArray(pair) &&
            pair.length === 2 &&
            pair.every((t) => Number.isInteger(t) && t >= 0 && t <= miss),
        )
      )
        return;
      if (
        n < rounds &&
        !(game === 3
          ? Number.isInteger(s.task) && s.task >= 1400 && s.task < 4000
          : Array.isArray(s.task) &&
            s.task.length === (game === 2 ? n + 3 : 2) &&
            s.task.every(
              (v) =>
                Number.isInteger(v) && v >= 0 && v <= (game === 2 ? 15 : 30),
            ))
      )
        return;
      state = s;
      if (n !== seen) render();
    }
  }
  function resolve() {
    if (!playing || answer === null || other === null) return;
    playing = false;
    clearTimeout(watchdog);
    state.results.push([answer, other]);
    state.task = seen + 1 < rounds ? challenge(game, seen + 1) : null;
    publish();
    render();
  }
  function finish(value, message) {
    if (!playing || answer !== null) return;
    clearTimeout(phase);
    clearTimeout(deadline);
    answer = value;
    if (practice) {
      feedback = message;
      other = miss;
      resolve();
      return;
    }
    $("field").textContent = message + " · Waiting for opponent…";
    if (host) resolve();
    else {
      const submit = () => send({ kind: "score", n: seen, value });
      submit();
      retry = setInterval(submit, 1500);
    }
  }
  function render() {
    stop();
    seen = state.results.length;
    answer = other = null;
    const wins = [0, 0];
    for (const [a, b] of state.results) if (a !== b) wins[a < b ? 0 : 1]++;
    $("play").innerHTML =
      `<div class="scores"><div>You <b>${wins[me]}</b></div><small>VS</small><div>Opponent <b>${wins[1 - me]}</b></div></div>
     <p id="previous"></p><div id="field"></div>`;
    if (seen) {
      const last = state.results[seen - 1];
      $("previous").textContent =
        "Round " +
        seen +
        " · You " +
        time(last[me]) +
        " / Opponent " +
        time(last[1 - me]);
    }
    if (practice) {
      const times = state.results.map(([v]) => v).filter((v) => v !== miss);
      const best = times.length ? time(Math.min(...times)) : "—";
      $("play").querySelector(".scores").innerHTML =
        `<div>Correct<b>${times.length}/5</b></div><small>·</small><div>Fastest<b>${best}</b></div>`;
      $("previous").textContent = seen
        ? "Round " + seen + " · " + feedback
        : "";
      if (seen === rounds) {
        done = true;
        $("status").textContent = "Practice complete";
        $("field").innerHTML =
          '<div class="rounds">' +
          state.results
            .map(
              ([v], i) =>
                `<div><small>R${i + 1}</small><b>${time(v)}</b></div>`,
            )
            .join("") +
          "</div>";
        complete();
        return;
      }
    }
    if (seen === rounds) {
      done = true;
      $("status").textContent =
        wins[0] === wins[1]
          ? "Draw"
          : wins[me] > wins[1 - me]
            ? "You win!"
            : "Opponent wins";
      complete();
      return;
    }
    $("status").textContent =
      "Round " + (seen + 1) + " of " + rounds + " · Get ready";
    $("field").textContent = [
      "",
      "",
      "Remember the gold tiles. One wrong tile ends your turn.",
      "Tap only when the button turns gold.",
      "Solve the sum. You have one attempt.",
    ][game];
    playing = true;
    advance = setTimeout(begin, seen ? 1550 : 2350);
    if (host && !practice)
      watchdog = setTimeout(() => {
        if (other === null) other = miss;
        resolve();
      }, 19000);
  }
  function begin() {
    const field = $("field"),
      task = state.task;
    let started;
    const bar = document.createElement("div");
    bar.className = "timebar";
    const go = () => {
      started = performance.now();
      field.append(bar);
      deadline = setTimeout(() => finish(miss, "Time up"), limit);
    };
    const hit = () => {
      const ms = Math.round(performance.now() - started);
      if (ms > limit) return finish(miss, "Time up");
      finish(ms, time(ms));
    };
    $("status").textContent =
      "Round " +
      (seen + 1) +
      " of " +
      rounds +
      " · " +
      (game === 2
        ? "Memorise"
        : game === 3
          ? "Wait for gold"
          : "Solve in 8 seconds");
    if (game === 2) {
      const tiles = new Set(task);
      field.innerHTML =
        '<div class="grid">' +
        Array.from(
          { length: 16 },
          (_, i) =>
            `<button aria-label="Tile ${i + 1}" class="${tiles.has(i) ? "lit" : ""}"></button>`,
        ).join("") +
        "</div>";
      phase = setTimeout(() => {
        $("status").textContent = "Find " + tiles.size + " tiles in 8 seconds";
        field.querySelectorAll("button").forEach((b, i) => {
          b.className = "";
          b.onclick = () => {
            if (!tiles.delete(i)) return finish(miss, "Wrong tile");
            b.onclick = null;
            b.className = "lit";
            if (!tiles.size) hit();
          };
        });
        go();
      }, 1800);
    } else if (game === 3) {
      field.innerHTML = '<button id="signal">Wait…</button>';
      const b = $("signal");
      b.onclick = () =>
        started === undefined ? finish(miss, "Too soon") : hit();
      phase = setTimeout(() => {
        b.className = "lit";
        b.textContent = "Tap!";
        go();
      }, task);
    } else {
      field.innerHTML =
        '<form class="stack"><h2 id="question"></h2><input type="number" inputmode="numeric" aria-label="Answer" required><button class="primary">Submit</button></form>';
      $("question").textContent = task.join(" + ") + " = ?";
      const input = field.querySelector("input");
      field.firstChild.onsubmit = (e) => {
        e.preventDefault();
        if (Number(input.value) === task[0] + task[1]) hit();
        else finish(miss, "Incorrect");
      };
      input.focus();
      go();
    }
  }
  return { start, receive, stop, publish };
}
