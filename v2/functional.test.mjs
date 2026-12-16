import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Miniflare} from 'miniflare';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const XLSX=require('./vendor/xlsx.full.min.js');
test('isolated Phase 1 integration',async()=>{
 const secret='dummy-only-secret-12345678901234567890';
 const mf=new Miniflare({modules:true,scriptPath:'worker.js',compatibilityDate:'2025-01-01',d1Databases:['DB'],bindings:{ADMIN_TOKEN:secret}});
 try{
 const db=await mf.getD1Database('DB');
 for(const sql of (await readFile('schema.sql','utf8')).split(';').map(s=>s.trim()).filter(s=>s&&!s.startsWith('PRAGMA')))await db.prepare(sql).run();
 async function call(path,body,token='',ip='192.0.2.1'){const response=await mf.dispatchFetch('http://localhost'+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json','CF-Connecting-IP':ip,...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});return {status:response.status,data:await response.json()}}
 const ok=async(...args)=>{const r=await call(...args);assert.ok(r.status<300,JSON.stringify(r));return r.data};
 assert.equal((await call('/admin/tournaments')).status,401);
 const root=(await ok('/admin/login',{},secret)).token;
 const a=(await ok('/admin/tournaments',{name:'Dummy A',category:'Test'},root)).id;
 const b=(await ok('/admin/tournaments',{name:'Dummy B',category:'Test'},root)).id;
 const p='/admin/tournaments/'+a;
 await ok(p+'/licence',{expires_at:'2099-01-01T00:00:00Z',revoked:false},root);
 const team=(await ok(p+'/teams',{name:'Dummy Team'},root)).id;
 await ok('/admin/accounts',{username:'dummy',password:'dummy-password-123456',role:'team_manager',tournament_id:a,team_id:team},root);
 const manager=(await ok('/admin/login',{username:'dummy',password:'dummy-password-123456'})).token;
 assert.equal((await call('/admin/tournaments/'+b+'/players',undefined,manager)).status,403);
 assert.equal((await call(p+'/licence',{expires_at:'2099-01-01',revoked:false},manager)).status,403);
 const rows=Array.from({length:1000},(_,i)=>({team:'Dummy Team',name:'Dummy '+i,jersey:i,position:'Test'}));
 const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.json_to_sheet(rows),'Registration');
 const decoded=XLSX.utils.sheet_to_json(XLSX.read(XLSX.write(book,{type:'buffer',bookType:'xlsx'}),{type:'buffer'}).Sheets.Registration);
 assert.deepEqual(decoded,rows);
 for(let i=0;i<1000;i+=50)await ok(p+'/import',{kind:'players',rows:decoded.slice(i,i+50)},manager);
 assert.equal((await ok(p+'/players',undefined,manager)).length,1000);
 assert.equal((await call(p+'/import',{kind:'players',rows:[rows[0]]},manager)).status,409);
 await ok(p+'/licence',{expires_at:'2000-01-01',revoked:false},root);
 assert.equal((await call(p+'/players',{team_id:team,name:'Expired',jersey:1},manager)).status,403);
 const attempts=await Promise.all(Array.from({length:15},()=>call('/admin/login',{},'wrong','192.0.2.99')));
 assert.equal(attempts.filter(x=>x.status===401).length,10);
 assert.equal(attempts.filter(x=>x.status===429).length,5);
 for(let i=1;i<=3;i++)assert.equal((await call('/admin/login',{},'wrong','198.51.100.'+i)).status,401);
 console.log('PASS session, role, isolation, XLSX round trip, 1000 imports, duplicate, expiry, concurrent IP cap');
 for(const [sameIP,sameName] of [[false,true],[true,false]]){
 const results=await Promise.all(Array.from({length:12},(_,i)=>call('/admin/login',{username:'dummy'+(sameName?'':i),password:'invalid'},'',sameIP?'203.0.113.50':'203.0.113.'+(i+1))));
 assert.equal(results.filter(x=>x.status===429).length,2,JSON.stringify(results));
 assert.equal(results.filter(x=>x.status===401).length,10);
 console.log('PASS',sameIP?'one IP across accounts':'one account across IPs');
 }
 await ok('/admin/logout',{},manager);
 assert.equal((await call(p+'/players',undefined,manager)).status,401);
 }finally{await mf.dispose()}
});
