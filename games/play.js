import { Chess } from "./chess.js";
const app = document.querySelector("#app"),
  $ = (id) => document.getElementById(id);
const games = [
  ["⚄", "Ludo", "2 or 4 players · Dice & strategy", "#ffac74"],
  ["♞", "Chess", "2 players · Strategy", "#b79bff"],
  ["▦", "Memory Grid", "Solo · Recall the pattern", "#66dfca"],
  ["ϟ", "Reaction Rush", "Solo · Test your reflexes", "#ffda62"],
  ["∑", "Quick Maths", "Solo · Beat the clock", "#8dc5ff"],
];
const colors = ["#ff7770", "#64dfa0", "#f9d058", "#73baff"],
  names = ["Red", "Green", "Gold", "Blue"];
let timer,
  channel,
  pulse,
  generation = 0;
function clean() {
  generation++;
  clearTimeout(timer);
  clearInterval(pulse);
  if (channel) channel.unsubscribe();
  channel = null;
}
function lobby() {
  clean();
  history.replaceState(null, "", location.pathname);
  app.innerHTML =
    '<small>JD ARENA &nbsp; / &nbsp; PLAY</small><h1>Pick a game</h1><p>Play with friends or take on a solo challenge.</p><section class="cards">' +
    games
      .map(
        ([icon, title, desc, c], i) =>
          `<button class="card" style="--accent:${c};--shade:${c}22"><i aria-hidden="true">${icon}</i><b>${title}</b><p>${desc}</p><small>${i < 2 ? "Choose mode" : "Play now"} →</small></button>`,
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
  if (i >= 2) return solo(i);
  $("panel").innerHTML =
    `<div class="stack">${i ? "" : '<select aria-label="Players" id="players"><option value="2">1v1 · Two players</option><option value="4">1v1v1v1 · Four players</option></select>'}
 <button class="primary" id="online">Invite friends online</button>
 <button id="local">Share one device</button>${i ? "" : '<button id="cpu">Play against computer</button>'}
 <p>Casual rooms use an invite link. Keep the host tab open and active. Refreshing ends your seat.</p></div>`;
  for (const mode of ["online", "local", "cpu"])
    if ($(mode))
      $(mode).onclick = () =>
        match(i, i ? 2 : Number($("players").value), mode);
}
function solo(i) {
  const panel = $("panel");
  panel.innerHTML =
    '<div id="status" role="status"></div><div id="field"></div><button id="again">Restart</button>';
  const field = $("field"),
    say = (t) => ($("status").textContent = t);
  $("again").onclick = () => select(i);
  if (i === 2) {
    let level = 1;
    function round() {
      const pattern = new Set();
      while (pattern.size < Math.min(16, level + 2))
        pattern.add(Math.floor(Math.random() * 16));
      say("Level " + level + " · Remember the gold tiles");
      field.innerHTML =
        '<div class="grid">' +
        Array.from(
          { length: 16 },
          (_, n) =>
            `<button aria-label="Tile ${n + 1}" class="${pattern.has(n) ? "lit" : ""}"></button>`,
        ).join("") +
        "</div>";
      timer = setTimeout(() => {
        say("Find all " + pattern.size + " tiles");
        field.querySelectorAll("button").forEach((b, n) => {
          b.className = "";
          b.onclick = () => {
            if (!pattern.has(n)) {
              field.querySelectorAll("button").forEach((tile, k) => {
                tile.onclick = null;
                if (pattern.has(k)) tile.className = "lit";
              });
              b.style.background = "#c44";
              return say("Game over · " + (level - 1) + " levels cleared");
            }
            b.onclick = null;
            b.className = "lit";
            pattern.delete(n);
            if (!pattern.size) {
              field
                .querySelectorAll("button")
                .forEach((t) => (t.onclick = null));
              if (level === 13) return say("Perfect! All 13 levels cleared.");
              level++;
              timer = setTimeout(round, 450);
            }
          };
        });
      }, 1700);
    }
    round();
  } else if (i === 3) {
    say("Tap only when the panel turns gold.");
    field.innerHTML = '<button id="signal">Wait…</button>';
    let start;
    const b = $("signal");
    timer = setTimeout(
      () => {
        b.className = "lit";
        b.textContent = "Tap!";
        start = performance.now();
      },
      1500 + Math.random() * 3500,
    );
    b.onclick = () => {
      clearTimeout(timer);
      b.onclick = null;
      b.textContent = start
        ? Math.round(performance.now() - start) + " ms"
        : "Too soon!";
      say("Try again to improve your time.");
    };
  } else {
    let score = 0,
      answer;
    const end = Date.now() + 30000;
    field.innerHTML =
      '<form class="stack"><h2 id="question"></h2><input type="number" inputmode="numeric" aria-label="Answer" required><button class="primary">Submit</button><p id="feedback"></p></form>';
    const input = field.querySelector("input");
    function ask() {
      const a = Math.ceil(Math.random() * 20),
        b = Math.ceil(Math.random() * 15);
      $("question").textContent = a + " + " + b + " = ?";
      answer = a + b;
      input.value = "";
      input.focus();
    }
    field.firstChild.onsubmit = (e) => {
      e.preventDefault();
      if (Date.now() >= end) return;
      if (Number(input.value) === answer) {
        score++;
        $("feedback").textContent = "Correct!";
        ask();
      } else {
        $("feedback").textContent = "Try again";
        input.select();
      }
    };
    function tick() {
      const left = Math.ceil((end - Date.now()) / 1000);
      if (left <= 0) {
        field.innerHTML = "";
        return say("Time up · " + score + " correct");
      }
      say(left + "s left · Score " + score);
      timer = setTimeout(tick, 150);
    }
    ask();
    tick();
  }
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
function match(game, count, mode, invite) {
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
  function legal() {
    return pieces[turn].map((d, k) => (d < 0 ? roll === 6 : d + roll <= 56));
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
        if (a < 1 || a > 6) return false;
        roll = a;
        last = label(turn) + " rolled " + a;
        if (!legal().some(Boolean)) {
          last += " · No move";
          roll = 0;
          turn = (turn + 1) % count;
        }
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
        if (roll !== 6) turn = (turn + 1) % count;
        roll = 0;
      }
    }
    log.push(a);
    return true;
  }
  const dice = () => 1 + Math.floor(Math.random() * 6);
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
    clearTimeout(timer);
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
        controls.innerHTML =
          '<button class="primary" id="roll">Roll dice</button>';
        $("roll").disabled = !mine();
        $("roll").onclick = () => act(host || !online ? dice() : null);
      } else if (mine()) {
        controls.innerHTML = "<b>Move " + roll + "</b>";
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
        "<details><summary>How to play</summary>Roll a six to enter or take another turn. Choose a numbered token. Land on rivals to send them home, except on stars. Bring all four tokens to the centre by exact rolls. Stacks move one token at a time.</details>",
      );
      if (mode === "cpu" && turn && !result)
        timer = setTimeout(() => {
          const options = legal().flatMap((ok, k) => (ok ? [k] : []));
          apply(
            roll ? options[Math.floor(Math.random() * options.length)] : dice(),
          );
          draw();
        }, 650);
    }
    if (result) {
      controls.innerHTML = '<button id="replay">New game</button>';
      $("replay").onclick = () => select(game);
    }
  }

  if (!online) return draw();
  const id = crypto.randomUUID(),
    members = [id];
  const code = invite || crypto.randomUUID();
  const url =
    location.origin + location.pathname + "#room=" + game + count + "-" + code;
  let connected = false,
    lastSync = Date.now();
  const send = (payload) =>
    channel?.send({ type: "broadcast", event: "play", payload });
  function sync() {
    ready = members.length === count;
    send({ kind: "state", members, log });
    roomStatus();
  }
  function roomStatus() {
    if (!ready)
      $("status").textContent =
        "Waiting for friends · " + members.length + " / " + count;
    else $("room").innerHTML = "<small>ONLINE · " + count + " PLAYERS</small>";
  }
  $("status").textContent = "Connecting…";
  if (host) {
    $("room").innerHTML =
      '<p>Send this link only to your friends. Keep this tab active.</p><input readonly aria-label="Invite link"><button id="copy">Copy invite link</button>';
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
    if (epoch !== generation || !m) return;
    if (host) {
      if (m.kind === "join" && typeof m.id === "string" && m.id.length === 36) {
        if (ready && members.includes(m.id) && m.at === log.length) {
          send({ kind: "alive", at: log.length });
          return;
        }
        const was = ready;
        if (!members.includes(m.id) && members.length < count)
          members.push(m.id);
        sync();
        if (!was && ready) draw();
      } else if (
        m.kind === "move" &&
        ready &&
        turn !== 0 &&
        m.id === members[turn] &&
        m.at === log.length &&
        apply(!game && !roll ? dice() : m.a)
      ) {
        sync();
        draw();
      }
    } else if (m.kind === "alive" && ready && m.at === log.length) {
      lastSync = Date.now();
      if ($("status").textContent.startsWith("Waiting for host")) draw();
    } else if (
      m.kind === "state" &&
      Array.isArray(m.members) &&
      Array.isArray(m.log) &&
      m.members.length <= count
    ) {
      lastSync = Date.now();
      seat = m.members.indexOf(id);
      if (seat < 0) {
        if (m.members.length === count)
          $("status").textContent = "Room full. Ask for a new invite.";
        return;
      }
      members.splice(0, members.length, ...m.members);
      const before = ready,
        old = log.length;
      ready = members.length === count;
      roomStatus();
      for (const a of m.log.slice(log.length)) if (!apply(a)) return;
      if (
        ready &&
        (!before ||
          old !== log.length ||
          $("status").textContent.startsWith("Waiting for host"))
      )
        draw();
    }
  }
  function failure() {
    if (epoch === generation)
      $("status").textContent = "Connection interrupted. Trying to reconnect…";
  }
  const sdk = document.createElement("script");
  sdk.src =
    "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/dist/umd/supabase.min.js";
  sdk.onerror = () => {
    if (epoch === generation)
      $("status").textContent =
        "Online service unavailable. Try again or play locally.";
  };
  sdk.onload = connect;
  if (window.supabase) connect();
  else document.head.append(sdk);
  function connect() {
    if (epoch !== generation) return;
    const client = window.supabase.createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
      {
        auth: {
          persistSession: false,
          detectSessionInUrl: false,
          autoRefreshToken: false,
        },
      },
    );
    channel = client.channel("arena-board-" + code, {
      config: { broadcast: { self: false } },
    });
    channel.on("broadcast", { event: "play" }, receive).subscribe((status) => {
      if (epoch !== generation) return;
      connected = status === "SUBSCRIBED";
      if (!connected) return failure();
      if (host) {
        sync();
        draw();
      } else send({ kind: "join", id, at: ready ? log.length : -1 });
    });
    pulse = setInterval(() => {
      if (!connected) return failure();
      if (!host) {
        send({ kind: "join", id, at: ready ? log.length : -1 });
        if (Date.now() - lastSync > 15000)
          $("status").textContent =
            "Waiting for host. Check the link and keep the host tab open.";
      }
    }, 5000);
  }
}
const invite = location.hash.match(/^#room=(02|04|12)-([a-f0-9-]{36})$/);
if (invite)
  match(Number(invite[1][0]), Number(invite[1][1]), "online", invite[2]);
else lobby();
