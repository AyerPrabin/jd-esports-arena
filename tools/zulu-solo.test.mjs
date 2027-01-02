// Run with Node 24: node --test tools/zulu-solo.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { soloReply } from '../supabase/functions/_shared/zulu_solo.ts';

const now = Date.parse('2026-12-27T23:30:00+05:45');
const moved = {name:'JD Solo BR 28 · 2026-12-28',start:'2026-12-29T18:30:00+05:45',status:'upcoming',slots:'48',confirmed:18};
const next = {...moved, name:'JD Solo BR 28 · 2026-12-29',start:'2026-12-29T19:00:00+05:45',confirmed:48};
const load = async () => [next, moved];
const ask = (q, prev='', fetch=load) => soloReply(q, prev, 'en', fetch, now);

test('Uses current start, NPT and public counts, not the day in the original slug', async () => {
  const reply = await ask('When is the next Solo BR match?');
  assert.match(reply, /Dec 29.*6:30\s*PM/);
  assert.match(reply, /18\/48 registered · 30 left/);
  assert.doesNotMatch(reply, /7:00|Dec 28/);
  const list = await ask('schedule?', reply);
  assert.match(list, /6:30.*\n.*7:00.*48\/48 registered · 0 left/);
});

test('No inferred room, registration or stale counts on missing schedule data', async () => {
  const variants = [{winner:'First'}, {status:'completed'}, {status:'cancelled'}, {status:'live'},
    {start:'2026-12-26T19:00:00+05:45'}, {host:'partner'}, {mode:'squad'}, {start:'TBA'}];
  const filtered = await ask('Solo BR schedule','', async () => variants.map(p => ({...moved,...p})));
  assert.match(filtered, /No upcoming/);
  const failed = await ask('Solo BR','', async () => { throw new Error('private data'); });
  assert.match(failed, /can’t verify/);
  assert.doesNotMatch(failed, /private|No upcoming/);
  const noCount = await ask('Solo BR slots','',async()=>[{...moved,confirmed:null,room_id:'no-code',password:'secret'}]);
  assert.doesNotMatch(noCount, /secret|no-code|left|registered/);
});

test('Rules, arithmetic and immediate follow-ups do not require a database call', async () => {
  let requests=0;
  const unavailable = async () => { requests++; return null; };
  const rules = await ask('Solo BR rules','', unavailable);
  assert.match(rules,/30.*28.*20.*next day/);
  assert.match(await ask('and 3 kills?',rules,unavailable),/84.*54/);
  assert.match(await ask('solo br 28 kills'), /784.*754/);
  assert.match(await ask('0 kills solo br'), /loss of Rs 30/);
  assert.match(await ask('solo BR 1 kill'), /loss of Rs 2/);
  assert.match(await ask('JD Solo BR 28 47 kills'), /1316.*1286/);
  assert.match(await ask('48 kills solo br'), /0–47/);
  assert.equal(requests,0);
});

test('Language follows the player, including Devanagari digits and romanized Nepali', async () => {
  const roman = await ask('Solo BR entry kati ho?');
  assert.match(roman,/entry Rs 30 huncha/);
  assert.match(await ask('2 kills?',roman),/26 baki/);
  assert.match(await ask('सोलो बीआर ३ किल'), /प्रमाणित.*84.*54/);
  assert.match(await ask('Solo BR कहिले?'), /नेपाली समय/);
  assert.match(await soloReply('Solo BR rules','','ne',load,now), /रु ३०/);
});

test('Unrelated, ambiguous, multi-part, account and dispute requests stay with the main assistant', async () => {
  for(const msg of ['Solo BR my ticket','Solo BR refund', 'solo br entry\nprize missing','solo BR 3.5 kills','solo BR -4 kills',
    'why was I removed?', 'squad entry', 'give room password', 'solo br kaile and map?', 'talk to a person from the JD team']) {
    assert.equal(await ask(msg,'Solo BR 28 · Nepal time'),null,msg);
  }
  assert.equal(await ask('3 kills?','Squad rules...'), null);
});

// Exercise both edge paths offline. Stub Deno and the database, with no
// network, secrets or account reads available in the VM.
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import * as support from '../supabase/functions/_shared/zulu_support.ts';

function routes(name) {
  const source=readFileSync(new URL('../supabase/functions/'+name+'/index.ts',import.meta.url),'utf8');
  const box={...support,soloReply,publicSchedule:async()=>[{...next,start:'2099-01-10T19:00:00+05:45'}],Request,Response,
    Deno:{env:{get:()=>''},serve:fn=>box.serve=fn}};
  vm.runInNewContext(stripTypeScriptTypes(source.replace(/^import .+;\r?$/gm,'')),box);
  return box;
}

test('Public Ask ZULU returns both JSON and streaming replies without private context', async () => {
  const {serve}=routes('zulu-ai-reply');
  for(const stream of [false,true]) {
    const response=await serve(new Request('https://example.test/',{method:'POST',
      body:JSON.stringify({message:'solo br 4 kills',stream,account:'secret balance 10001'})}));
    const body=stream?await response.text():(await response.json()).reply;
    assert.match(body,/112.*82/);
    assert.doesNotMatch(body,/secret|10001/);
  }
});

test('Signed-in support rechecks newest message and never marks a later message read', async () => {
  const {answer}=routes('zulu-auto');
  let latest=2;
  const sent=[],read=[];
  const db={from(table){
    assert.equal(table,'jd_messages');
    return {
      select(){return this},eq(){return this},order(){return this},update(){return this},is(){return this},
      limit(n){if(n===1)return this;return {data:[{id:2,body:'entry?',created_at:new Date().toISOString()},
        {id:1,from_staff:true,staff_email:'zulu-ai',body:'Solo BR 28 · Nepal time',created_at:new Date().toISOString()}]}},
      maybeSingle(){return {data:{id:latest}}},lte(column,id){read.push([column,id]);return this},
      insert(row){sent.push(row);return {error:null}},
    };
  }};
  await answer(db,'demo',new Date(),0,[2]);
  assert.equal(sent.length,1);
  assert.match(sent[0].body,/Rs 30/);
  assert.deepEqual(read,[['id',2]]);
  latest=3;
  await answer(db,'demo',new Date(),0,[2]);
  assert.equal(sent.length,1);
  assert.equal(read.length,1);
});
