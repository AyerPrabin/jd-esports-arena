// Runs every 5 minutes (events_auto.sql). Creates, grows, postpones and locks the daily events: rules in _shared/auto_events.ts.
// Guarded by CRON_SECRET. {"dry":true} only returns what it would do.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { plan, type Regs } from '../_shared/auto_events.ts';
import { sendPush } from '../_shared/push.ts';

Deno.serve(async (req: Request) => {
  const SECRET = Deno.env.get('CRON_SECRET');
  if (!SECRET || req.headers.get('x-cron-secret') !== SECRET) return new Response('Unauthorized', { status: 401 });
  const dry = (await req.json().catch(() => ({})))?.dry === true;
  const URL_ = Deno.env.get('SUPABASE_URL')!, SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const db = createClient(URL_, SERVICE);
  const must = <T>(r: { data: T; error: any }) => { if (r.error) throw new Error(r.error.message); return r.data; };
  const load = async () => (must(await db.from('site_content').select('content').eq('key', 'tournaments').single()) as any).content;
  try {
    const before = await load();
    if (!Array.isArray(before?.tournaments) || !before.tournaments.length) throw new Error('events list is empty, nothing done');
    const names = before.tournaments.filter((t: any) => t.auto).map((t: any) => t.name);
    const regs: Regs = new Map();
    if (names.length) for (const r of must(await db.from('registrations').select('tournament_slug, paid_points').in('tournament_slug', names.slice(-20)).in('status', ['confirmed', 'approved'])) as any[]) {
      const x = regs.get(r.tournament_slug) || { teams: 0, points: 0 };
      x.teams++; x.points += r.paid_points || 0; regs.set(r.tournament_slug, x);
    }
    const p = plan(before, regs, Date.now());
    if (dry) return Response.json({ dry: true, log: p.log, created: p.doc.tournaments.filter((t: any) => p.created.includes(t.name)) });
    const stamp = before._published_at ?? null;
    if (p.publish) {
      // claimed first, so publish-tournaments doesn't push each new event to everyone (one message a day is sent below)
      if (p.created.length) must(await db.from('tournament_announcements').upsert(p.created.map((n) => ({ tournament_slug: n })), { onConflict: 'tournament_slug', ignoreDuplicates: true }).select('tournament_slug'));
      p.doc._published_at = new Date().toISOString();
      const send = (expect: string | null) => fetch(`${URL_}/functions/v1/publish-tournaments`, { method: 'POST', headers: { 'Content-Type': 'application/json',
        'x-admin-secret': Deno.env.get('ADMIN_SECRET')!, Authorization: `Bearer ${SERVICE}`, apikey: SERVICE }, body: JSON.stringify({ content: JSON.stringify(p.doc, null, 2), expect }) });
      let r = await send(stamp);
      if (r.status === 409 && (await load())._published_at !== p.doc._published_at) return Response.json({ ok: true, busy: true });   // someone saved first: next run
      if (!r.ok) r = await send(p.doc._published_at);   // live copy saved but GitHub failed: once more
      if (!r.ok) throw new Error('publish: ' + (await r.text()).slice(0, 200));
      const d20 = p.doc.tournaments.find((t: any) => p.created.includes(t.name) && t.auto === 'd20');
      if (d20) {
        const { data: all } = await db.from('players').select('id').limit(10000);
        await sendPush(db, (all || []).map((x: any) => x.id), { title: '🏆 New daily events are open', url: 'https://jdesport.co.uk/events/', tag: 'jd-daily-events',
          body: `${d20.date}: 50 points at 7:30 PM, 20 points at 9:00 PM. The prize grows with every squad.` }).catch((e) => console.error('events-auto push', e));
      }
    } else if (p.prizeOnly) {
      p.doc._published_at = new Date().toISOString();
      const q = db.from('site_content').update({ content: p.doc, updated_at: p.doc._published_at }).eq('key', 'tournaments');
      must(await (stamp === null ? q.is('content->>_published_at', null) : q.eq('content->>_published_at', stamp)).select('key'));
    }
    // moved events: clear an old room code and tell each squad once (checked every run, so a failed run is repaired by the next)
    for (const t of p.doc.tournaments.filter((x: any) => x.auto && x.postponed && !x.go && Date.parse(x.start) > Date.now())) {
      const title = `⏰ ${t.name} moved to ${t.date}`;
      const told = new Set((must(await db.from('notifications').select('player_id').eq('tournament_slug', t.name).eq('title', title)) as any[]).map((x) => x.player_id));
      if (p.log.some((l) => l.startsWith(t.name + ':') && l.includes('moved'))) must(await db.from('tournament_room_codes').delete().eq('tournament_slug', t.name).select('tournament_slug'));
      const movedAt = Date.parse(t.start) - 864e5 - 2 * 3600e3;   // only squads that joined before the move
      const who = (must(await db.from('registrations').select('player_id, created_at').eq('tournament_slug', t.name).in('status', ['confirmed', 'approved', 'waitlisted'])) as any[])
        .filter((x) => !told.has(x.player_id) && Date.parse(x.created_at) <= movedAt + 10 * 60e3);
      if (who.length) must(await db.from('notifications').insert(who.map((x) => ({ player_id: x.player_id, tournament_slug: t.name, title, push: true,
        body: `Not enough squads joined, so it is now ${t.date}, ${t.time}. You keep your slot. Can't play? Withdraw up to 2 hours before the start and all your points come back.` }))).select('player_id'));
    }
    if (p.log.length) await db.from('mod_actions').insert({ mod_email: 'events-auto', action: 'events_auto', detail: p.log.join(' | ').slice(0, 500) });
    return Response.json({ ok: true, log: p.log });
  } catch (e) {
    const msg = String((e as Error).message || e);
    console.error('events-auto', msg);
    return Response.json({ ok: false, error: msg }, { status: 500 });
  }
});
