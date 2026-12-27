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
