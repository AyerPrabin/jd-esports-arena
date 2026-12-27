// Only short-lived, random seat IDs go into the public waiting list.
let loading,
  previousQueue = Promise.resolve();
export function service() {
  if (!loading)
    loading = new Promise((resolve, reject) => {
      const sdk = document.createElement("script");
      sdk.src =
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.3/dist/umd/supabase.min.js";
      sdk.onload = () =>
        resolve(
          window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            auth: {
              persistSession: false,
              detectSessionInUrl: false,
              autoRefreshToken: false,
            },
          }),
        );
      sdk.onerror = () => {
        loading = null;
        reject(new Error("Online service unavailable"));
      };
      document.head.append(sdk);
    });
  return loading;
}

export function search(game, count, show, onMatch) {
  let committed = false,
    stopped = false,
    queue,
    settle,
    group = "";
  const id = crypto.randomUUID(),
    entered = Date.now();
  const stop = () => {
    stopped = true;
    clearTimeout(settle);
    if (queue && !committed) previousQueue = queue.unsubscribe();
  };
  service()
    .then(async (client) => {
      await previousQueue;
      if (stopped) return;
      queue = client.channel("jd-free-queue-v1-" + game + "-" + count, {
        config: { presence: { key: id } },
      });
      function update() {
        if (stopped) return;
        const waiting = Object.entries(queue.presenceState())
          .filter(
            ([key, list]) =>
              /^[a-f0-9-]{36}$/.test(key) && Number.isFinite(list[0]?.entered),
          )
          .sort(
            ([a, x], [b, y]) =>
              x[0].entered - y[0].entered || a.localeCompare(b),
          )
          .map(([key]) => key);
        if (!waiting.includes(id)) return;
        const seats = waiting.slice(0, count);
        const eligible = seats.length === count && seats.includes(id);
        show(
          eligible
            ? "Opponent found · Connecting…"
            : "Searching for players · " +
                Math.min(waiting.length, count) +
                " / " +
                count,
        );
        const next = eligible ? seats.join(":") : "";
        if (next === group) return;
        clearTimeout(settle);
        group = next;
        // Wait until every client has had time to see the same first group.
        if (eligible)
          settle = setTimeout(() => {
            if (stopped) return;
            // Keep the selected roster visible until the other seats have switched.
            committed = true;
            stopped = true;
            previousQueue = new Promise((resolve) =>
              setTimeout(() => resolve(queue.unsubscribe()), 2500),
            );
            onMatch({ id, seats, code: seats[0] });
          }, 1100);
      }
      queue
        .on("presence", { event: "sync" }, update)
        .subscribe(async (status) => {
          if (stopped) return;
          if (status !== "SUBSCRIBED") {
            clearTimeout(settle);
            group = "";
            return show("Connection interrupted. Reconnecting…");
          }
          const tracked = await queue.track({ entered });
          if (!stopped && tracked !== "ok")
            show("Could not enter the queue. Please retry.");
        });
    })
    .catch(() => {
      if (!stopped) show("Online service unavailable. Please retry.");
    });
  return stop;
}
