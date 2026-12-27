// Runs every 5 minutes (events_auto.sql). Creates, grows, joins and locks the daily events: rules in _shared/auto_events.ts.
// Guarded by CRON_SECRET. {"dry":true} only returns what it would do.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { type Choices, dayNotice, ownerNotes, plan, postponeSolo, type Regs } from '../_shared/auto_events.ts';
import { soloReady } from '../_shared/solo.ts';
import { sendPush } from '../_shared/push.ts';
import { adminEmails } from '../_shared/admin.ts';

Deno.serve(async (req: Request) => {
  const SECRET = Deno.env.get('CRON_SECRET');
  if (!SECRET || req.headers.get('x-cron-secret') !== SECRET) return new Response('Unauthorized', { status: 401 });
  const dry = (await req.json().catch(() => ({})))?.dry === true;
  const URL_ = Deno.env.get('SUPABASE_URL')!, SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const db = createClient(URL_, SERVICE);
  const must = <T>(r: { data: T; error: any }) => { if (r.error) throw new Error(r.error.message); return r.data; };
  const load = async () => (must(await db.from('site_content').select('content').eq('key', 'tournaments').single()) as any).content;
  const admins = async (): Promise<string[]> => (await Promise.all(adminEmails().map(async (e) =>
    must(await db.from('players').select('id').ilike('email', e.replace(/[\\%_]/g, '\\$&')).limit(1)) as any[]))).flat().map((x) => x.id);
  const tellOwner = async (notes: { event: string | null; title: string; body: string }[]) => {   // each title once
    if (!notes.length) return;
    const ids = await admins();
    if (!ids.length) throw new Error('no admin account found to notify');
    const had = new Set((must(await db.from('notifications').select('player_id, title').in('player_id', ids).in('title', notes.map((n) => n.title))) as any[]).map((x) => x.player_id + x.title));
    const fresh = ids.flatMap((id) => notes.filter((n) => !had.has(id + n.title)).map((n) => ({ player_id: id, tournament_slug: n.event, title: n.title, body: n.body, push: true })));
    if (fresh.length) must(await db.from('notifications').insert(fresh).select('player_id'));
  };
  try {
    const before = await load();
    if (!Array.isArray(before?.tournaments) || !before.tournaments.length) throw new Error('events list is empty, nothing done');
    const names = before.tournaments.filter((t: any) => t.auto && Date.parse(t.start) > Date.now() - 2 * 864e5).map((t: any) => t.name);
    const regs: Regs = new Map();
    if (names.length) for (const r of must(await db.from('registrations').select('tournament_slug, paid_points').in('tournament_slug', names).in('status', ['confirmed', 'approved'])) as any[]) {
      const x = regs.get(r.tournament_slug) || { teams: 0, points: 0 };
      x.teams++; x.points += r.paid_points || 0; regs.set(r.tournament_slug, x);
    }
    const choices: Choices = new Map((must(await db.from('event_choices').select('event, start, choice').gt('start', new Date(Date.now() - 864e5).toISOString())) as any[])
      .map((x) => [`${x.event}|${Date.parse(x.start)}`, x.choice]));
    const p = plan(before, regs, Date.now(), choices);
    for(const t of p.doc.tournaments){
      if(!t.name.startsWith('JD Solo BR 28 · ') || t.status!=='upcoming'||t.winner||Date.parse(t.start)-Date.now()>900000) continue;
      const room=must(await db.from('tournament_room_codes').select('sent_at').eq('tournament_slug',t.name).maybeSingle()) as any;
      if(room?.sent_at || await soloReady(db,t.name)) continue;
      if(postponeSolo(t,p.doc.tournaments,Date.now())){
        p.publish=true;
        p.log.push(t.name+' postponed to '+t.start);
      }
    }
    if (dry) return Response.json({ dry: true, admins: (await admins()).length, notes: ownerNotes(p.doc, regs, Date.now(), choices), notice: dayNotice(p.doc, Date.now()), log: p.log, created: p.doc.tournaments.filter((t: any) => p.created.includes(t.name)) });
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
    } else if (p.prizeOnly) {
      p.doc._published_at = new Date().toISOString();
      const q = db.from('site_content').update({ content: p.doc, updated_at: p.doc._published_at }).eq('key', 'tournaments');
      must(await (stamp === null ? q.is('content->>_published_at', null) : q.eq('content->>_published_at', stamp)).select('key'));
    }
    // too few squads: their entries go into the next event, in one database step (checked every run, so a failed run is repaired by the next)
    for (const t of p.doc.tournaments.filter((x: any) => x.auto && x.merged_into && Date.parse(x.start) > Date.now() - 864e5)) {
      const r = must(await db.rpc('merge_daily_event', { p_from: t.name })) as any;
      if (r?.moved || r?.refunded) p.log.push(`${t.name} -> ${t.merged_into}: ${r.moved} joined, ${r.refunded} refunded`);
    }
    const notice = dayNotice(p.doc, Date.now());
    if (notice && (must(await db.from('tournament_announcements').upsert({ tournament_slug: notice.key }, { onConflict: 'tournament_slug', ignoreDuplicates: true }).select('tournament_slug')) as any[]).length) {
      const { data: all } = await db.from('players').select('id').limit(10000);
      await sendPush(db, (all || []).map((x: any) => x.id), { title: '🏆 Today on JD Arena', url: 'https://jdesport.co.uk/events/', tag: 'jd-daily-events', body: notice.body }).catch((e) => console.error('events-auto push', e));
    }
    await tellOwner(ownerNotes(p.doc, regs, Date.now(), choices));
    if (p.log.length) await db.from('mod_actions').insert({ mod_email: 'events-auto', action: 'events_auto', detail: p.log.join(' | ').slice(0, 500) });
    return Response.json({ ok: true, log: p.log });
  } catch (e) {
    const msg = String((e as Error).message || e);
    console.error('events-auto', msg);
    // one message a day at most, so a long outage doesn't flood the phone
    await tellOwner([{ event: null, title: `⚠️ Daily events problem, ${new Date().toISOString().slice(0, 10)}`, body: msg.slice(0, 250) }]).catch((x) => console.error('events-auto tell', x));
    return Response.json({ ok: false, error: msg }, { status: 500 });
  }
});
