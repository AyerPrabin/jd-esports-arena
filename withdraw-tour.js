/* How to withdraw: a short guide for every signed-in player, every 2 weeks, always with Skip.
   Opens by itself on the home page and on Wallet > Withdraw; "How to withdraw" in the wallet replays it.
   It is not a modal: nothing on the page is blocked, and it waits while any other box is open.
   The rules shown are the ones in request_withdrawal() (supabase/world_chat.sql). That function decides.
   shortcut: "last shown" is kept on this phone, so a new phone or cleared data shows it again early. */
(function () {
  'use strict';
  var EVERY = 14 * 864e5, MIN = 100, step = 0, steps = [], box = null, pid = null, busy = false;
  var T = {
    en: {
      skip: 'Skip', back: 'Back', next: 'Next', open: 'Open Withdraw', done: 'Got it',
      t1: 'How much can you withdraw?', rule: 'The minimum is <b>100 points</b>. 1 point = Rs 1, and a 1% fee (at least 1 point) is taken: 100 points sends you <b>Rs 99</b>.',
      can: 'You can withdraw up to <b>{n} points</b> now. That sends <b>Rs {r}</b> to your eSewa.',
      low: 'You have <b>{n} points</b> you can withdraw. You need <b>{m} more</b> to reach 100.',
      gift: '{g} of your points are World Chat gifts. Gift points can be used for events and effects, but not withdrawn.',
      t2: 'Create your wallet PIN', b2: 'You need a <b>6-number PIN</b> to withdraw. The wallet asks you to create it. Never share it: JD staff will never ask for it.',
      t3: 'Ask for your money', b3: 'Open <b>Wallet</b>, tap <b>Withdraw</b>, type the points, your <b>eSewa ID</b> and the <b>name on that eSewa account</b>. Check the number twice, then tap <b>Request withdrawal</b>.',
      t4: 'Money arrives in eSewa', b4: 'The points leave your wallet at once. We send the money by hand, <b>usually within a day</b>. If it can’t be sent, your points come back.<br><br>You can ask up to 3 times an hour. After a PIN reset, withdrawals wait 24 hours.'
    },
    ne: {
      skip: 'छोड्नुहोस्', back: 'पछाडि', next: 'अर्को', open: 'Withdraw खोल्नुहोस्', done: 'बुझेँ',
      t1: 'कति पोइन्ट निकाल्न मिल्छ?', rule: 'कम्तीमा <b>१०० पोइन्ट</b> चाहिन्छ। १ पोइन्ट = रु १। १% शुल्क (कम्तीमा १ पोइन्ट) काटिन्छ: १०० पोइन्टमा <b>रु ९९</b> आउँछ।',
      can: 'अहिले तपाईं <b>{n} पोइन्ट</b> सम्म निकाल्न सक्नुहुन्छ। eSewa मा <b>रु {r}</b> आउँछ।',
      low: 'तपाईंसँग निकाल्न मिल्ने <b>{n} पोइन्ट</b> छ। १०० पुग्न अझै <b>{m}</b> चाहिन्छ।',
      gift: 'तपाईंको {g} पोइन्ट World Chat को gift हो। Gift पोइन्ट event र effect मा चल्छ, तर निकाल्न मिल्दैन।',
      t2: 'वालेट PIN बनाउनुहोस्', b2: 'पैसा निकाल्न <b>६ अंकको PIN</b> चाहिन्छ। वालेटले नै बनाउन भन्छ। कसैलाई नदिनुहोस्: JD ले कहिल्यै माग्दैन।',
      t3: 'पैसा माग्नुहोस्', b3: '<b>Wallet</b> खोल्नुहोस्, <b>Withdraw</b> थिच्नुहोस्, पोइन्ट, <b>eSewa ID</b> र <b>eSewa खाताको नाम</b> लेख्नुहोस्। नम्बर दुई पटक जाँचेर <b>Request withdrawal</b> थिच्नुहोस्।',
      t4: 'पैसा eSewa मा आउँछ', b4: 'पोइन्ट तुरुन्तै वालेटबाट घट्छ। पैसा हातैले पठाइन्छ, <b>प्रायः एक दिनभित्र</b>। पठाउन नसकिए पोइन्ट फिर्ता आउँछ।<br><br>एक घण्टामा ३ पटकसम्म माग्न मिल्छ। PIN reset गरेपछि २४ घण्टा withdraw रोकिन्छ।'
    }
  };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function key() { return 'jd_wd_tour_' + pid; }
  function due() { var n = Number(get(key())), now = Date.now(); return !(n > 0 && n <= now) || now - n >= EVERY; }
  function fill(s, o) { return s.replace(/\{(\w)\}/g, function (_, k) { return Number(o[k]).toLocaleString('en'); }); }
  // Same sums as request_withdrawal(): gifts are not withdrawable, fee = 1% rounded up, at least 1.
  function amountText(w, t) {
    if (!w || w.unlimited || w.staff) return t.rule;
    var bal = Math.max(0, w.balance || 0), gift = Math.min(Math.max(0, w.gift_locked || 0), bal), free = bal - gift;
    var s = free >= MIN ? fill(t.can, { n: free, r: free - Math.max(1, Math.ceil(free / 100)) }) : fill(t.low, { n: free, m: MIN - free });
    return s + '<br><br>' + t.rule + (gift ? '<br><br>' + fill(t.gift, { g: gift }) : '');
  }
  function build() {
    if (box) return;
    var st = document.createElement('style');
    st.textContent = '.wdt{position:fixed;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom));z-index:45;display:none;justify-content:center;padding:0 12px;pointer-events:none}.wdt.open{display:flex}' +
      '@media(max-width:820px){.wdt.wdt-bar{bottom:calc(var(--tabbar-h,62px) + 10px + env(safe-area-inset-bottom))}}' +
      '.wdt-on .dm-fab,.wdt-on .fab,.wdt-on .storage-note{visibility:hidden}' +
      '.wdt-c{pointer-events:auto;box-sizing:border-box;width:min(440px,100%);max-height:70vh;overflow:auto;border-radius:20px;padding:16px 18px 18px;background:#121a2c;border:1px solid #c9a84c;box-shadow:0 18px 50px rgba(0,0,0,.6);color:#f4efe6}' +
      '.wdt-h{display:flex;align-items:center;justify-content:space-between;gap:10px}.wdt-n{font-size:.8rem;color:#aab4cc}' +
      '.wdt button{font:inherit;cursor:pointer;min-height:44px;border-radius:12px}.wdt-skip{border:0;background:none;color:#e2c97e;font-weight:700;padding:0 6px}' +
      '.wdt h3{margin:2px 0 8px;font-size:1.25rem;line-height:1.2}.wdt p{margin:0;font-size:.92rem;line-height:1.5;color:#c3cbdd}.wdt p b{color:#fff}' +
      '.wdt-b{display:flex;gap:8px;margin-top:14px}.wdt-b button{flex:1;border:1px solid #7e6630;background:none;color:#e2c97e;font-weight:700}.wdt-b .go{background:#c9a84c;color:#0a0a12;border-color:#c9a84c}.wdt [hidden]{display:none}';
    document.head.appendChild(st);
    box = document.createElement('div'); box.className = 'wdt'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-labelledby', 'wdt-t');
    box.innerHTML = '<div class="wdt-c"><div class="wdt-h"><span class="wdt-n"></span><button type="button" class="wdt-skip"></button></div><h3 id="wdt-t"></h3><p></p><div class="wdt-b"><button type="button" class="bk"></button><button type="button" class="go"></button></div></div>';
    document.body.appendChild(box);
    box.querySelector('.wdt-skip').onclick = close;
    box.querySelector('.bk').onclick = function () { if (step) { step--; draw(); } };
    box.querySelector('.go').onclick = function () {
      if (step < steps.length - 1) { step++; draw(); return; }
      close();
      if (!onWithdraw()) location.href = '/wallet/#withdraw';
    };
  }
  function onWithdraw() { return /^\/wallet\/?/.test(location.pathname) && location.hash === '#withdraw'; }
  function draw() {
    var t = T[get('jd_lang') === 'ne' ? 'ne' : 'en'], last = step === steps.length - 1;
    box.querySelector('.wdt-n').textContent = (step + 1) + ' / ' + steps.length;
    box.querySelector('.wdt-skip').textContent = t.skip;
    box.querySelector('h3').textContent = steps[step][0]; box.querySelector('p').innerHTML = steps[step][1];
    box.querySelector('.bk').hidden = !step; box.querySelector('.bk').textContent = t.back;
    box.querySelector('.go').textContent = last ? (onWithdraw() ? t.done : t.open) : t.next;
  }
  function close() { if (box) box.classList.remove('open'); document.documentElement.classList.remove('wdt-on'); }
  // never on top of another box, the chat, the PIN screen, or somebody typing
  function blocked() {
    return document.hidden || !!document.querySelector('.app-gate,[id$="-overlay"].open,.ov.open,.pin-ov.open,.fb-panel.open,.dm-panel.open,.tut.open') ||
      /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
  }
  async function player() {
    if (typeof sb === 'undefined' || !sb) return null;
    var r = await sb.auth.getSession(); return r.data && r.data.session ? r.data.session.user.id : null;
  }
  async function show(auto) {
    if (busy) return; busy = true;
    try {
      pid = await player(); if (!pid || (auto && !due())) return;
      var id = pid, r = await sb.from('wallets').select('balance, unlimited, staff, gift_locked').eq('player_id', id).maybeSingle();
      if (await player() !== id || (auto && blocked())) return;
      var t = T[get('jd_lang') === 'ne' ? 'ne' : 'en'];
      steps = [[t.t1, amountText(r.error ? null : (r.data || { balance: 0 }), t)], [t.t2, t.b2], [t.t3, t.b3], [t.t4, t.b4]];
      step = 0; build(); box.classList.toggle('wdt-bar', !!document.querySelector('.tabbar')); draw(); box.classList.add('open'); document.documentElement.classList.add('wdt-on'); put(key(), String(Date.now()));
    } catch (e) { /* no connection: try again on the next visit */ } finally { busy = false; }
  }
  window.jdWithdrawTour = function () { return show(false); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !blocked()) close(); });
  if (typeof sb !== 'undefined' && sb) sb.auth.onAuthStateChange(function (ev, s) { if (!s || (pid && s.user.id !== pid)) close(); });
  // Looks for a quiet moment in the first 2 minutes of a visit. This reads the phone, not the server, until the guide is due.
  var tries = 0, timer = setInterval(async function () {
    if (++tries > 24) { clearInterval(timer); return; }
    if (/^\/wallet\/?/.test(location.pathname) && !onWithdraw()) return;   // somebody loading points is not interrupted
    if (blocked()) return;
    pid = await player(); if (!pid) return;
    if (!due()) { clearInterval(timer); return; }
    await show(true); if (box && box.classList.contains('open')) clearInterval(timer);
  }, 5000);
})();
