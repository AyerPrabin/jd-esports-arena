import {soloReady} from './supabase/functions/_shared/solo.ts';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const week=JSON.parse(fs.readFileSync('solo-week.json'));
assert.equal(week.length,7);
for(const [n,h,ok] of [[19,0,false],[20,0,true],[20,1,false],[21,1,true]]){
 const data=Array.from({length:n},(_,i)=>({player_id:i+1}));
 data.push(data[0]);
 const db={from:table=>({select:()=>({eq:()=>table==='registrations'?{in:()=>({data})}:{data:data.slice(0,h)}})})};
 assert.equal(await soloReady(db,week[0].name),ok);
}
const js=fs.readFileSync('home.js','utf8');
const ctx={lang:'en',tourList:()=>week};
vm.runInNewContext(js.slice(js.indexOf('function soloAnswer'),js.indexOf('function fbChips')),ctx);
assert.match(ctx.soloAnswer('3 kills'),/84 gross · Rs 54/);
const admin=fs.readFileSync('admin/index.html','utf8');
const env={data:{tournaments:[]},renderAll(){},msg(){},Date:class extends Date{static now(){return Date.parse('2026-12-27')}}};
vm.runInNewContext(admin.slice(admin.indexOf('function soloWeek'),admin.indexOf('function addT()'))+'soloWeek();soloWeek()',env);
assert.equal(env.data.tournaments.length,7);
console.log('checks passed')
import {postponeSolo} from './supabase/functions/_shared/auto_events.ts';
const first=structuredClone(week[0]),start=Date.parse(first.start);
assert.equal(postponeSolo(first,week,start-900001),false);
assert.equal(postponeSolo(first,week,start-900000),true);
assert.equal(first.start,'2026-12-29T18:30:00+05:45');
assert.equal(first.name,week[0].name);
assert.equal(postponeSolo(first,week,start),false);
assert.equal(postponeSolo(first,week,Date.parse(first.start)-60000),true);
assert.equal(first.start,'2026-12-30T18:30:00+05:45');
assert.equal(postponeSolo({...week[1],status:'cancelled'},week,start+86400000),false);
for(const f of ['index.html','mod/index.html','admin/index.html']){
 for(const m of fs.readFileSync(f,'utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)){
  if(!/type=|src=/.test(m[1]))new vm.Script(m[2]);
 }
}
console.log('Postponement and inline scripts checked');
