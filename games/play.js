import {
  createLudo,
  showLudo,
  animateLudo,
  names,
  die,
  boardArt,
  diceArt,
} from "./ludo.js?v=5";
let classic = true,
  playerCount = 2;
import { illustration } from "./art.js?v=3";
import { chessReply, ludoReply } from "./practice.js?v=4";
import { service, search } from "./opponents.js?v=2";
import { duel } from "./duel.js?v=3";
import { Chess } from "./chess.js";
const app = document.querySelector("#app"),
  $ = (id) => document.getElementById(id);
const games = [
  [
    "2 or 4 players",
    "Ludo",
    "Bring your pawns home.",
    "#ffac74",
    "Play against 1 or 3 computers",
  ],
  [
    "1v1",
    "Chess",
    "Outplay your opponent.",
    "#c5a6ff",
    "Play against the computer",
  ],
  [
    "1v1",
    "Memory Grid",
    "Recall the pattern.",
    "#66dfca",
    "Remember five patterns",
  ],
  [
    "1v1",
    "Reaction Rush",
    "Tap on gold.",
    "#ffda62",
    "Test your reaction time",
  ],
  [
    "1v1",
    "Quick Maths",
    "Solve against the clock.",
    "#8dc5ff",
    "Solve five quick sums",
  ],
];

function connection() {
  $("network").textContent = navigator.onLine ? "Online" : "Offline";
  document.body.classList.toggle("offline", !navigator.onLine);
  for (const id of ["find", "online"])
    if ($(id)) $(id).disabled = !navigator.onLine;
}
for (const event of ["online", "offline"]) addEventListener(event, connection);
let cancelSearch,
  contest,
  timeout,
  channel,
  pulse,
  generation = 0;
function clean() {
  document.body.classList.remove("at-board");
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

  app.innerHTML = `<section class="lobby">
  <div class="preview" aria-hidden="true"><div class="mini">${boardArt}</div>${classic ? diceArt(5) + diceArt(3) : ""}</div>
  <div class="setup">
  <h1>Ludo</h1>
  <div class="choices" aria-label="Ludo rules">
    <button id="classic" aria-pressed="${classic}">Classic</button><button id="strategy" aria-pressed="${!classic}">Strategy</button>
  </div>
  <p id="variant">${classic ? "Roll the dice. Race all four pawns home." : "Choose your moves without dice."}</p>
  <div class="choices" aria-label="Player count">
    <button id="two" aria-pressed="${playerCount === 2}">2 players</button><button id="four" aria-pressed="${playerCount === 4}">4 players</button>
  </div>
  <div class="gameActions">
   <button class="primary" id="find">Play online</button><button id="online">Invite friends</button>
   <button id="practice">Vs computer</button><button id="local">Pass &amp; play</button>
  </div>
  </div></section>
  <h2 class="more">More games</h2>
  <section class="cards">${games
    .slice(1)
    .map(
      ([players, title, desc, c], i) =>
        `<button class="card" style="--accent:${c};--shade:${c}26">${illustration(i + 1)}<b>${title}</b><p>${desc}</p><span>Play →</span></button>`,
    )
    .join("")}</section>
  <div id="saved" role="status"></div>`;
  $("classic").onclick = () => {
    classic = true;
    lobby();
  };
  $("strategy").onclick = () => {
    classic = false;
    lobby();
  };
  $("two").onclick = () => {
    playerCount = 2;
    lobby();
  };
  $("four").onclick = () => {
    playerCount = 4;
    lobby();
  };
  $("find").onclick = () => find(0, playerCount);
  for (const mode of ["online", "local", "practice"])
    $(mode).onclick = () => match(0, playerCount, mode);
  document
    .querySelectorAll(".card")
    .forEach((b, i) => (b.onclick = () => select(i + 1)));
  connection();
  showSaved();
}
function frame(i) {
  clean();
  window.scrollTo(0, 0);
  app.innerHTML = `<div class="row"><button id="back">‹ All games</button><h2>${i === 0 ? (classic ? "Classic Ludo" : "Strategy Ludo") : games[i][1]}</h2></div><section class="panel" id="panel"></section>`;
  $("back").onclick = () => {
    if (!channel || confirm("Leave this online room?")) lobby();
  };
}
function select(i) {
  if (!i) return lobby();
  frame(i);
  history.replaceState(null, "", location.pathname);
  const info =
    i === 1
      ? "Select a piece, then tap a highlighted square."
      : "Five rounds. Fastest correct response wins each round.";
  $("panel").innerHTML =
    `<div class="modeIntro">${illustration(i)}<p>${info}</p></div>
  <div class="stack">
  <button class="primary" id="find">Play online</button><button id="online">Invite a friend</button>
  <button id="practice">${i === 1 ? "Vs computer" : "Offline practice"}</button>
  ${i === 1 ? '<button id="local">Pass &amp; play</button>' : ""}</div>`;
  connection();
  $("find").onclick = () => find(i, 2);
  for (const mode of ["online", "local", "practice"])
    if ($(mode)) $(mode).onclick = () => match(i, 2, mode);
}
function roomType(game) {
  return game === 0 && classic ? 5 : game;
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
    roomType(game),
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

function match(game, count, mode, invite, pair) {
  frame(game);
  const epoch = generation,
    online = mode === "online",
    host = online && !invite;
  const ludo = game === 0 ? createLudo(count, classic) : null;
  // Room messages still go out immediately. Replay each action locally so
  // an incoming move never cuts off a roll or a pawn in flight.
  const playback = ludo && createLudo(count, classic);
  let shown = 0,
    animating = false;
  const label = (i) => (ludo ? names[ludo.seats[i]] : ["White", "Black"][i]);
  const log = [],
    chess = new Chess();
  let turn = 0,
    result = "",
    last = "",
    selected = "",
    ready = !online,
    seat = invite ? -1 : 0;
  const panel = $("panel");
  panel.innerHTML =
    '<div id="room"></div><div id="status" role="status"></div><div id="play"></div>';
  const practice = mode === "practice";
  if (practice) {
    $("room").innerHTML =
      "<small>OFFLINE PRACTICE" +
      (game < 2 ? " · VS COMPUTER" : "") +
      "</small>";
    if (game >= 2) {
      contest = duel(
        game,
        true,
        () => {},
        () => {
          $("play").insertAdjacentHTML(
            "beforeend",
            '<button class="primary" id="retry">Practise again</button>',
          );
          $("retry").onclick = () => match(game, count, mode);
        },
        true,
      );
      contest.start();
      return;
    }
  } else if (!online) $("room").innerHTML = "<small>SHARED DEVICE</small>";
  const mine = () => !result && ready && (mode === "local" || seat === turn);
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
      if (!ludo.apply(a)) return false;
      turn = ludo.turn;
      result = ludo.result;
    }
    log.push(a);
    return true;
  }

  let promotion = "q";
  function act(a) {
    if (!mine() || animating) return;
    if (online && !host) return send({ kind: "move", id, at: log.length, a });
    if (apply(a === "roll" ? die() : a)) {
      draw();
      if (host) sync();
    }
  }
  function draw() {
    if (!ready || animating || epoch !== generation) return;
    if (playback) {
      const el = $("play");
      // On reconnect, skip a long backlog instead of replaying old turns.
      const skip = !el.querySelector(".ludo") || log.length - shown > 3;
      while (shown < log.length) {
        const actor = playback.turn;
        playback.apply(log[shown++]);
        if (skip) continue;
        const delay = animateLudo(el, playback, actor);
        if (delay) {
          animating = true;
          timeout = setTimeout(() => {
            if (epoch !== generation) return;
            animating = false;
            if (shown < log.length)
              showLudo(
                el,
                playback,
                false,
                label(playback.turn),
                act,
                mode,
                seat,
              );
            draw();
          }, delay);
          return;
        }
      }
    }
    $("status").textContent =
      result ||
      label(turn) +
        (game && chess.inCheck() ? " in check" : "") +
        (practice && turn
          ? " · Computer thinking…"
          : mode === "local"
            ? " to move"
            : mine()
              ? " · Your turn"
              : " to move") +
        (online ? " · You are " + label(seat) : "");
    const el = $("play");
    if (ludo) {
      document.body.classList.add("at-board");
      const who = practice && turn ? "CPU " + turn : label(turn);
      const tag =
        mode === "local" ? "Pass & play" : practice ? "Practice" : "Online";
      $("room").textContent =
        tag +
        " · " +
        count +
        " players" +
        (mode !== "local" ? " · You are " + label(seat) : "");
      $("status").textContent = result || who + " to move";
      showLudo(el, ludo, mine(), who, act, mode, seat);
      if (result) {
        if (online) clearInterval(pulse);
        $("controls").innerHTML =
          '<button id="replay" class="primary">Play again</button>';
        $("last").textContent = result;
        $("replay").onclick = () =>
          online ? lobby() : match(game, count, mode);
      } else if (practice && turn) {
        clearTimeout(timeout);
        timeout = setTimeout(
          () => {
            if (epoch !== generation || result) return;
            if (classic && !ludo.roll) apply(die());
            else {
              const [step, token] = ludoReply(ludo);
              if (!classic) apply(step);
              apply(token);
            }
            draw();
          },
          ludo.roll ? 900 : 1000,
        );
      }
      return;
    }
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
        const prev = log.at(-1);
        if (prev && (prev.slice(0, 2) === sq || prev.slice(2, 4) === sq))
          b.classList.add("recent");
        if (n % 8 === 0) b.dataset.rank = sq[1];
        if (n >= 56) b.dataset.file = sq[0];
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
    }
    if (practice && turn && !result) {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (epoch !== generation || result) return;
        apply(chessReply(chess));
        draw();
      }, 580);
    }
    if (result) {
      if (online) clearInterval(pulse);
      controls.innerHTML = '<button id="replay">New game</button>';
      controls.classList.remove("steps");
      $("replay").onclick = () =>
        practice ? match(game, count, mode) : select(game);
    }
  }

  if (!online) return draw();
  const id = pair?.id || crypto.randomUUID(),
    members = [id];
  const code = pair?.code || invite || crypto.randomUUID();
  const url =
    location.origin +
    location.pathname +
    "#room=" +
    roomType(game) +
    count +
    "-" +
    code;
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
          (ludo && classic && !ludo.roll
            ? m.a === "roll" && apply(die())
            : apply(m.a))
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
      channel = client.channel(
        (ludo && classic ? "arena-classic-v1-" : "arena-free-v2-") + code,
        {
          config: { broadcast: { self: false } },
        },
      );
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
let cacheStatus = "Preparing offline practice…";
function showSaved() {
  if ($("saved")) $("saved").textContent = cacheStatus;
}
async function savePractice() {
  try {
    if (!("serviceWorker" in navigator)) throw Error();
    const registration = navigator.onLine
      ? await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        })
      : await navigator.serviceWorker.getRegistration();
    if (!registration) throw Error();
    const worker = registration.installing || registration.waiting;
    if (
      worker &&
      worker.state !== "activated" &&
      worker.state !== "redundant"
    ) {
      await new Promise((resolve) => {
        worker.addEventListener("statechange", () => {
          if (worker.state === "activated" || worker.state === "redundant")
            resolve();
        });
      });
    }
    const reg = await navigator.serviceWorker.ready;
    const port = new MessageChannel();
    const saved = new Promise((resolve, reject) => {
      const timer = setTimeout(reject, 12000);
      port.port1.onmessage = (e) => {
        clearTimeout(timer);
        resolve(e.data);
      };
    });
    reg.active.postMessage({ type: "save-games-v5" }, [port.port2]);
    if (!(await saved)) throw Error();
    cacheStatus = "✓ Offline practice is saved on this device";
  } catch {
    cacheStatus =
      "Practice works in this tab. Reopen online to save it for offline use.";
  }
  showSaved();
}
connection();
savePractice();
const invite = location.hash.match(
  /^#room=(02|04|12|22|32|42|52|54)-([a-f0-9-]{36})$/,
);
if (invite && navigator.onLine) {
  const type = Number(invite[1][0]);
  classic = type !== 0;
  playerCount = Number(invite[1][1]);
  match(type === 5 ? 0 : type, playerCount, "online", invite[2]);
} else lobby();
