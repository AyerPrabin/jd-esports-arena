import { service, search } from "./opponents.js?v=2";
import { duel } from "./duel.js?v=2";
import { Chess } from "./chess.js";
const app = document.querySelector("#app"),
  $ = (id) => document.getElementById(id);
const games = [
  ["♟", "Strategy Ludo", "2 or 4 players · Choose your moves", "#ffac74"],
  ["♞", "Chess", "2 players · Strategy", "#b79bff"],
  ["▦", "Memory Grid", "1v1 · Recall the pattern", "#66dfca"],
  ["ϟ", "Reaction Rush", "1v1 · Test your reflexes", "#ffda62"],
  ["∑", "Quick Maths", "1v1 · Beat the clock", "#8dc5ff"],
];
const colors = ["#ff7770", "#64dfa0", "#f9d058", "#73baff"],
  names = ["Red", "Green", "Gold", "Blue"];
let cancelSearch,
  contest,
  timeout,
  channel,
  pulse,
  generation = 0;
function clean() {
  generation++;
  clearTimeout(timeout);
  cancelSearch?.();
  cancelSearch = null;
  contest?.stop();
  contest = null;
  clearInterval(pulse);
  if (channel) {
    channel.send({
      type: "broadcast",
      event: "play",
      payload: { kind: "leave", id: channel.playerId },
    });
    channel.unsubscribe();
  }
  channel = null;
}
function lobby() {
  clean();
  history.replaceState(null, "", location.pathname);
  app.innerHTML =
    '<small>JD ARENA &nbsp; / &nbsp; PLAY</small><h1>Pick a game</h1><p>Find a live opponent or invite friends. All games are free.</p><section class="cards">' +
    games
      .map(
        ([icon, title, desc, c], i) =>
          `<button class="card" style="--accent:${c};--shade:${c}22"><i aria-hidden="true">${icon}</i><b>${title}</b><p>${desc}</p><small>Play multiplayer →</small></button>`,
      )
      .join("") +
    "</section>";
  document
    .querySelectorAll(".card")
    .forEach((b, i) => (b.onclick = () => select(i)));
}
function frame(i) {
  clean();
  app.innerHTML = `<div class="row"><button id="back">‹ All games</button><h2>${games[i][1]}</h2></div><section class="panel" id="panel"></section>`;
  $("back").onclick = () => {
    if (!channel || confirm("Leave this online room?")) lobby();
  };
}
function select(i) {
  frame(i);
  history.replaceState(null, "", location.pathname);
  $("panel").innerHTML =
    `<div class="stack">${i ? "" : '<select aria-label="Players" id="players"><option value="2">1v1 · Two players</option><option value="4">1v1v1v1 · Four players</option></select>'}
 ${i >= 2 ? "<p>Five rounds. The fastest correct response wins each round. Equal times and two misses are ties.</p>" : ""}
 ${i === 0 ? "<p>Choose your move from 1 to 6. Use each number once per set. No dice.</p>" : ""}
 <button class="primary" id="find">Find opponent</button>
 <button id="online">Invite friends online</button>
 ${i < 2 ? '<button id="local">Share one device</button>' : ""}
 <p>Play for fun only. No stakes or prizes. Keep this tab open during the match.</p></div>`;
  if ($("players"))
    $("players").onchange = () =>
      ($("find").textContent =
        $("players").value === "4" ? "Find 3 opponents" : "Find opponent");
  for (const mode of ["online", "local", "find"])
    if ($(mode))
      $(mode).onclick = () => {
        const count = i ? 2 : Number($("players").value);
        if (mode === "find") return find(i, count);
        match(i, count, mode);
      };
}
function find(game, count) {
  frame(game);
  $("panel").innerHTML =
    '<div class="stack"><small>LIVE MATCHMAKING</small><h2 id="status" role="status">Connecting…</h2><p>Waiting for ' +
    (count === 2 ? "another player" : "three other players") +
    '. Stay here to join automatically. No computer opponents.</p><button id="friends">Invite friends instead</button><button id="cancel">Cancel search</button></div>';
  $("friends").onclick = () => match(game, count, "online");
  $("cancel").onclick = () => select(game);
  cancelSearch = search(
    game,
    count,
    (t) => ($("status").textContent = t),
    (pair) => {
      match(
        game,
        count,
        "online",
        pair.id === pair.code ? null : pair.code,
        pair,
      );
    },
  );
}

// Rotate the top-left quarter clockwise for each starting colour.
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
const safe = (n) => [0, 8].includes(n % 13);
function square(c, d, k) {
  if (d < 0) return rotate(1 + 3 * (k % 2), 1 + 3 * Math.floor(k / 2), c);
  if (d <= 50) return path[(13 * c + d) % 52];
  return rotate(d - 50, 7, c);
}
function match(game, count, mode, invite, pair) {
  frame(game);
  const epoch = generation,
    online = mode === "online",
    host = online && !invite;
  const seats = count === 2 ? [0, 2] : [0, 1, 2, 3];
  const label = (i) => (game ? ["White", "Black"][i] : names[seats[i]]);
  const log = [],
    chess = new Chess(),
    pieces = seats.map(() => [-1, -1, -1, -1]);
  let turn = 0,
    roll = 0,
    result = "",
    last = "",
    selected = "",
    ready = !online,
    seat = invite ? -1 : 0;
  const panel = $("panel");
  panel.innerHTML =
    '<div id="room"></div><div id="status" role="status"></div><div id="play"></div>';
  const mine = () => !result && ready && (mode === "local" || seat === turn);
  const distances = [1, 2, 3, 4, 5, 6];
  const hands = seats.map(() => new Set(distances));
  function legal(distance = roll) {
    return pieces[turn].map((d) =>
      d < 0 ? distance === 6 : d + distance <= 56,
    );
  }
  function available(distance) {
    return hands[turn].has(distance) && legal(distance).some(Boolean);
  }
  function apply(a) {
    if (result) return false;
    if (game) {
      if (typeof a !== "string" || !/^([a-h][1-8]){2}[qbrn]?$/.test(a))
        return false;
      try {
        const m = chess.move({
          from: a.slice(0, 2),
          to: a.slice(2, 4),
          promotion: a[4],
        });
        last = label(turn) + " played " + m.san;
      } catch {
        return false;
      }
      if (chess.isCheckmate()) result = label(turn) + " wins by checkmate!";
      else if (chess.isDraw()) result = "Draw";
      turn = 1 - turn;
      selected = "";
    } else {
      if (!Number.isInteger(a)) return false;
      if (!roll) {
        if (!available(a)) return false;
        roll = a;
        last = label(turn) + " chose " + a;
      } else {
        if (!legal()[a]) return false;
        const p = pieces[turn],
          d = (p[a] = p[a] < 0 ? 0 : p[a] + roll);
        last = label(turn) + " moved " + roll;
        if (d <= 50 && !safe(d)) {
          const pos = square(seats[turn], d, a);
          pieces.forEach((row, i) => {
            if (i !== turn)
              row.forEach((v, k) => {
                if (v >= 0 && v <= 50 && square(seats[i], v, k) === pos) {
                  row[k] = -1;
                  last += " · Capture";
                }
              });
          });
        }
        if (p.every((v) => v === 56)) result = label(turn) + " wins!";
        hands[turn].delete(roll);
        turn = (turn + 1) % count;
        if (!distances.some(available)) hands[turn] = new Set(distances);
        roll = 0;
      }
    }
    log.push(a);
    return true;
  }

  let promotion = "q";
  function act(a) {
    if (!mine()) return;
    if (online && !host) return send({ kind: "move", id, at: log.length, a });
    if (apply(a)) {
      draw();
      if (host) sync();
    }
  }
  function draw() {
    if (!ready) return;
    $("status").textContent =
      result ||
      label(turn) +
        (game && chess.inCheck() ? " in check" : "") +
        (mine() ? " · Your turn" : " to move") +
        (online ? " · You are " + label(seat) : "");
    const el = $("play");
    el.innerHTML =
      '<div class="board"></div><div id="controls" class="row"></div><p id="last"></p>';
    $("last").textContent = last;
    const board = el.firstChild,
      controls = $("controls");
    if (game) {
      board.style.gridTemplateColumns = "repeat(8,1fr)";
      board.style.gridTemplateRows = "repeat(8,1fr)";
      const moves = selected
        ? chess.moves({ square: selected, verbose: true })
        : [];
      const cells = chess.board().flat();
      if (seat === 1) cells.reverse();
      cells.forEach((piece, n) => {
        const j = seat === 1 ? 63 - n : n,
          sq = "abcdefgh"[j % 8] + (8 - Math.floor(j / 8));
        const b = document.createElement("button");
        const move = moves.find((m) => m.to === sq);
        b.className =
          ((n + Math.floor(n / 8)) % 2 ? "dark" : "light") +
          (sq === selected ? " chosen" : move ? " target" : "");
        b.setAttribute(
          "aria-label",
          sq + (piece ? " " + piece.color + piece.type : ""),
        );
        if (piece) {
          b.textContent = "♚♛♜♝♞♟"["kqrbnp".indexOf(piece.type)];
          b.style.color = piece.color === "w" ? "white" : "#141522";
          if (piece.color === "w")
            b.style.textShadow = "0 1px 3px black,0 0 2px black";
        }
        b.onclick = () => {
          if (!mine()) return;
          if (move)
            act(selected + sq + (move.promotion ? $("promotion").value : ""));
          else {
            selected =
              piece?.color === chess.turn() && selected !== sq ? sq : "";
            draw();
          }
        };
        board.append(b);
      });
      controls.innerHTML =
        '<label>Promote to <select id="promotion"><option value="q">Queen</option><option value="r">Rook</option><option value="b">Bishop</option><option value="n">Knight</option></select></label>';
      $("promotion").value = promotion;
      $("promotion").onchange = (e) => (promotion = e.target.value);
    } else {
      board.classList.add("ludo");
      board.style.gridTemplateColumns = board.style.gridTemplateRows =
        "repeat(15,1fr)";
      const cells = Array.from({ length: 225 }, () =>
        document.createElement("div"),
      );
      path.forEach((p, n) => {
        cells[p].style.background = n % 13 === 0 ? colors[n / 13] : "#eee8dc";
        if (safe(n)) cells[p].textContent = "★";
      });
      for (let c = 0; c < 4; c++) {
        for (let x = 0; x < 6; x++)
          for (let y = 0; y < 6; y++)
            cells[rotate(x, y, c)].style.background = colors[c] + "44";
        for (let d = 51; d <= 56; d++)
          cells[square(c, d, 0)].style.background = colors[c];
      }
      const groups = new Map();
      pieces.forEach((row, i) =>
        row.forEach((d, k) => {
          const pos = square(seats[i], d, k);
          if (!groups.has(pos)) groups.set(pos, []);
          groups.get(pos).push({ i, k });
        }),
      );
      for (const [pos, group] of groups) {
        const pick = group.find((t) => t.i === turn) || group[0];
        const b = document.createElement("button");
        b.className = "token";
        b.style.background = colors[seats[pick.i]];
        const shades = group.map((t) => colors[seats[t.i]]);
        if (new Set(shades).size > 1)
          b.style.background =
            "conic-gradient(" +
            shades
              .map(
                (c, i) =>
                  c +
                  " " +
                  (100 * i) / group.length +
                  "% " +
                  (100 * (i + 1)) / group.length +
                  "%",
              )
              .join(",") +
            ")";
        b.textContent = group.length > 1 ? "×" + group.length : pick.k + 1;
        b.title = group.map((t) => label(t.i) + " " + (t.k + 1)).join(", ");
        if (mine() && roll && pick.i === turn && legal()[pick.k]) {
          b.classList.add("legal");
          b.onclick = () => act(pick.k);
        }
        cells[pos] = b;
      }
      cells[112].textContent = roll || "◆";
      cells[112].style.background = "#fff";
      board.append(...cells);
      if (!roll) {
        controls.classList.add("steps");
        for (const distance of distances) {
          const b = document.createElement("button");
          b.textContent = distance;
          b.setAttribute("aria-label", "Choose " + distance);
          b.disabled = !mine() || !available(distance);
          if (!hands[turn].has(distance)) b.className = "spent";
          if (!b.disabled) b.className = "primary";
          b.onclick = () => act(distance);
          controls.append(b);
        }
        if (mine())
          $("last").textContent = pieces[turn].every(
            (d) => d === -1 || d === 56,
          )
            ? "Choose 6 to enter the board."
            : "Choose a distance, then a token.";
      } else if (mine()) {
        controls.innerHTML =
          "<b>" + (roll === 6 ? "Choose token" : "Move " + roll) + "</b>";
        legal().forEach((ok, k) => {
          if (ok) {
            const b = document.createElement("button");
            b.textContent = "#" + (k + 1);
            b.style.color = colors[seats[turn]];
            b.onclick = () => act(k);
            controls.append(b);
          }
        });
      }
      const info = document.createElement("p");
      info.textContent = pieces
        .map(
          (row, i) =>
            label(i) + " " + row.filter((d) => d === 56).length + "/4",
        )
        .join(" · ");
      el.append(info);
      el.insertAdjacentHTML(
        "beforeend",
        "<details><summary>How to play</summary>Choose a distance, then select a numbered token. Use 6 to enter. Each distance can be used once until no legal choices remain, then the set refills. Players take one turn each. Land on rivals to send them home, except on stars. Bring all four tokens to the centre by exact rolls. Stacks move one token at a time.</details>",
      );
    }
    if (result) {
      if (online) clearInterval(pulse);
      controls.innerHTML = '<button id="replay">New game</button>';
      $("replay").onclick = () => select(game);
    }
  }

  if (!online) return draw();
  const id = pair?.id || crypto.randomUUID(),
    members = [id];
  const code = pair?.code || invite || crypto.randomUUID();
  const url =
    location.origin + location.pathname + "#room=" + game + count + "-" + code;
  const seen = new Map();
  let connected = false,
    lastSync = Date.now(),
    finished = false,
    closed = false;
  function send(payload) {
    if (epoch === generation && !closed)
      channel?.send({ type: "broadcast", event: "play", payload });
  }
  function again() {
    $("play").insertAdjacentHTML(
      "beforeend",
      '<button class="primary" id="again">Find another opponent</button> <button id="modes">Game options</button>',
    );
    $("again").onclick = () => {
      history.replaceState(null, "", location.pathname);
      find(game, count);
    };
    $("modes").onclick = () => select(game);
  }
  function end(message) {
    if (closed || finished || result || epoch !== generation) return;
    closed = true;
    clean();
    $("room").innerHTML = "";
    $("status").textContent = message;
    $("play").innerHTML = "";
    again();
  }
  if (game >= 2)
    contest = duel(
      game,
      host,
      (payload) => send({ ...payload, id }),
      () => {
        finished = true;
        clearInterval(pulse);
        again();
      },
    );
  function start() {
    clearTimeout(timeout);
    $("room").innerHTML = "<small>LIVE · " + count + " PLAYERS</small>";
    if (contest) {
      $("status").textContent = "Both players connected…";
      contest.start();
    } else draw();
  }
  function sync() {
    const was = ready;
    ready = members.length === count;
    send({ kind: "state", members: [...members], log: [...log] });
    if (!ready) waiting();
    else if (!was) start();
  }
  function waiting() {
    $("status").textContent =
      (pair ? "Connecting players" : "Waiting for friends") +
      " · " +
      members.length +
      " / " +
      count;
  }
  $("status").textContent = "Connecting…";
  if (pair)
    timeout = setTimeout(
      () => end("A player disconnected before the match started."),
      18000,
    );
  if (host && !pair) {
    $("room").innerHTML =
      '<p>Send the link to your friends. Keep this tab open.</p><input readonly aria-label="Invite link"><button id="copy">Copy invite link</button>';
    const input = panel.querySelector("input");
    input.value = url;
    $("copy").onclick = async () => {
      input.select();
      try {
        await navigator.clipboard.writeText(url);
        $("copy").textContent = "Copied!";
      } catch {
        $("copy").textContent = "Select and copy the link";
      }
    };
  }
  function receive({ payload: m }) {
    if (epoch !== generation || closed || !m) return;
    if (pair && m.id && !pair.seats.includes(m.id)) return;
    if (
      m.kind === "state" &&
      pair &&
      (!Array.isArray(m.members) ||
        m.members[0] !== pair.code ||
        m.members.some((x) => !pair.seats.includes(x)))
    )
      return;
    if (m.kind === "leave" && members.includes(m.id)) {
      if (ready) return end("A player left the match.");
      if (host) {
        members.splice(members.indexOf(m.id), 1);
        sync();
      } else if (m.id === members[0]) end("Host left the room.");
      return;
    }
    if (host) {
      if (
        m.kind === "join" &&
        typeof m.id === "string" &&
        /^[a-f0-9-]{36}$/.test(m.id)
      ) {
        if (!members.includes(m.id) && members.length < count)
          members.push(m.id);
        if (!members.includes(m.id)) return send({ kind: "full", to: m.id });
        seen.set(m.id, Date.now());
        if (!ready || m.at !== log.length) sync();
        else send({ kind: "alive", at: log.length });
        if (ready && contest) contest.publish();
      } else if (ready && members.includes(m.id) && m.id !== id) {
        seen.set(m.id, Date.now());
        if (contest) return contest.receive(m);
        if (
          m.kind === "move" &&
          turn !== 0 &&
          m.id === members[turn] &&
          m.at === log.length &&
          apply(m.a)
        ) {
          sync();
          draw();
        }
      }
    } else if (m.kind === "full" && m.to === id)
      end("Room full. Try a new match.");
    else if (m.kind === "alive" && ready) lastSync = Date.now();
    else if (m.kind === "duel" && ready && m.id === members[0]) {
      lastSync = Date.now();
      contest?.receive(m);
    } else if (
      m.kind === "state" &&
      Array.isArray(m.members) &&
      m.members.includes(id) &&
      Array.isArray(m.log) &&
      m.members.length <= count &&
      new Set(m.members).size === m.members.length &&
      (!ready ||
        (m.members.every((value, i) => members[i] === value) &&
          m.members.length === count))
    ) {
      lastSync = Date.now();
      seat = m.members.indexOf(id);
      members.splice(0, members.length, ...m.members);
      const before = ready,
        old = log.length;
      ready = members.length === count;
      if (!ready) return waiting();
      if (!contest)
        for (const a of m.log.slice(log.length)) if (!apply(a)) return;
      if (!before) start();
      else if (old !== log.length) draw();
    }
  }
  const join = () => send({ kind: "join", id, at: ready ? log.length : -1 });
  service()
    .then((client) => {
      if (epoch !== generation) return;
      channel = client.channel("arena-free-v2-" + code, {
        config: { broadcast: { self: false } },
      });
      channel.playerId = id;
      channel
        .on("broadcast", { event: "play" }, receive)
        .subscribe((status) => {
          if (epoch !== generation) return;
          connected = status === "SUBSCRIBED";
          if (!connected) return;
          if (host) sync();
          else join();
        });
      pulse = setInterval(() => {
        if (!connected && Date.now() - lastSync > 22000)
          return end("Connection lost.");
        if (host) {
          for (const key of members.slice(1)) {
            if (Date.now() - seen.get(key) > 22000) {
              if (ready) return end("A player disconnected.");
              members.splice(members.indexOf(key), 1);
              sync();
            }
          }
        } else {
          if (Date.now() - lastSync > 22000)
            return end(
              "Host unavailable. Check the invite or try another match.",
            );
          join();
        }
      }, 3000);
    })
    .catch(() => end("Could not connect. Try again."));
}
const invite = location.hash.match(
  /^#room=(02|04|12|22|32|42)-([a-f0-9-]{36})$/,
);
if (invite)
  match(Number(invite[1][0]), Number(invite[1][1]), "online", invite[2]);
else lobby();
