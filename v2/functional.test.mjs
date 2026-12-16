import {drill} from './recovery-drill.mjs'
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
 const mixed=[{team:'Mixed A',name:'First',jersey:1},{team:'Unknown',name:'Missing',jersey:2}]
 const validTeam={name:'Mixed A'}
 assert.equal((await call(p+'/import',{kind:'teams',rows:[validTeam,validTeam]},root)).status,409)
 assert.equal((await ok(p+'/teams',undefined,root)).length,1)
 mixed[0].team='Dummy Team'
 assert.equal((await call(p+'/import',{kind:'players',rows:mixed},manager)).status,400)
 assert.equal((await ok(p+'/players',undefined,manager)).length,1000)
 console.log('PASS mixed import rollback, no partial or duplicate team')
 const self={username:'coach',password:'private-test-only-123'};
 await ok('/admin/accounts',{...self,role:'team_manager',tournament_id:a},root);
 const coach=(await ok('/admin/login',self)).token;
 assert.equal((await ok(p+'/teams',undefined,coach)).length,0);
 await ok(p+'/teams',{name:'Self Registration'},coach);
 assert.equal((await ok(p+'/teams',undefined,coach)).length,1);
 assert.equal((await call(p+'/teams',{name:'Second team'},coach)).status,403);
 assert.equal((await call(p+'/team_update',{team_id:team,name:'Other team'},coach)).status,403);
 const stored=await db.prepare("SELECT salt,password_hash FROM accounts WHERE username='coach'").first();
 assert.equal(stored.password_hash.length,64);assert.notEqual(stored.password_hash,self.password);
 console.log('PASS manager first team, second team denial, scope, hashed credential');
 const team2=(await ok(p+'/teams',{name:'Rivals'},root)).id;
 for(const team_id of [team,team2])await ok(p+'/approval',{team_id,status:'approved'},root);
 const credentials={username:'official',password:'dummy-passphrase-01'};
 const refId=(await ok('/admin/accounts',{...credentials,role:'referee',tournament_id:a},root)).id;
 const ref=(await ok('/admin/login',credentials)).token;
 let version=0;
 const write=async(action,fields={},who=root)=>{const data=await ok(p+'/ops',{version,action,...fields},who);version=data.version};
 await write('settings',{status:'open',name:'Test',category:'U12',published:true,fee:10000});
 const config={status:'open',name:'Test',category:'U12',published:false,fee:10000}
 await write('settings',{...config,deadline:'2001-01-01'})
 assert.equal((await call(p+'/players',{team_id:team,name:'Closed',jersey:9},manager)).status,403)
 await write('settings',{...config,status:'archived'})
 assert.equal((await call(p+'/approval',{team_id:team,status:'rejected'},root)).status,403)
 await write('settings',config)
 const org={username:'lead',password:'dummy-lead-123456789'}
 await ok('/admin/accounts',{...org,role:'organizer',tournament_id:a},root)
 const staff=(await ok('/admin/login',org)).token
 assert.equal((await call(p+'/licence',{paused:true},staff)).status,403)
 assert.equal((await call('/admin/tournaments/'+b+'/ops',undefined,staff)).status,403)
 assert.equal((await call('/admin/accounts',undefined,staff)).status,403)
 assert.equal((await call(p+'/ops',{action:'restore',version},staff)).status,403)
 assert.deepEqual((await ok(p+'/ops',undefined,staff)).audit,[])
 await write('settings',{...config,venue:'Test field'},staff)
 console.log('PASS deadline, archive, named organizer controls, private audit and recovery')
 await write('generate',{format:'league',duration:10,rest:5,pitches:1,win:3,draw:1,start:'2027-01-01'});
 assert.equal((await call(p+'/ops',{action:'result',version,i:0},ref)).status,403);
 assert.equal((await call(p+'/ops',undefined,manager)).status,403);
 await write('assign',{i:0,ref:refId});
 assert.equal((await ok(p+'/ops',undefined,ref)).matches.length,1);
 const player=(await ok(p+'/players',undefined,root))[0].id;
 await write('profile',{player,eligible:true,present:true});
 await write('event',{player,i:0,type:'goal',minute:4});
 assert.equal((await call('/public/'+a)).status,404)
 await write('settings',{...config,published:true},staff)
 await write('result',{i:0,x:1,y:0,status:'first'},ref)
 assert.equal((await ok('/public/'+a)).matches[0].x,1)
 await write('result',{i:0,x:1,y:0,status:'submitted'},ref);
 assert.equal((await ok('/public/'+a)).matches[0].x,undefined)
 await write('result',{i:0,x:1,y:0,status:'approved'});
 assert.equal((await ok('/public/'+a)).matches[0].x,1)
 console.log('PASS private, live, submitted and approved public score boundaries')
 await write('payment',{kind:'fee',amount:1500,team,note:'Private note'});
 await write('backup');
 await write('payment',{kind:'expense',amount:1200,note:'Temporary isolated entry'})
 assert.equal((await ok(p+'/ops',undefined,root)).ledger.length,2)
 await write('restore');
 const recovered=await ok(p+'/ops',undefined,root)
 assert.equal(recovered.ledger.length,1)
 assert.equal(recovered.ledger[0].amount,1500)
 assert.equal(recovered.schedule.matches[0].status,'approved')
 console.log('PASS restored ledger and result after intervening expense')
 assert.equal((await call('/public/'+a)).status,404);
 await write('settings',{status:'open',name:'Test',category:'U12',published:true,fee:10000});
 const fan=await ok('/public/'+a);
 assert.equal(fan.tables[0][0].pts,3);
 assert.equal(fan.leaders[0].goals,1);
 assert.ok(!JSON.stringify(fan).includes(player)&&!fan.ledger&&!fan.matches[0].ref);
 assert.equal((await call(p+'/ops',{version:0,action:'award'},root)).status,409);
 await ok('/admin/accounts/status',{id:refId,disabled:true},root);
 assert.equal((await call(p+'/ops',undefined,ref)).status,401);
 console.log('PASS approval, schedule, referee, live result, events, snapshot, publication boundaries, suspension');
 await ok(p+'/licence',{expires_at:'2000-01-01',revoked:false},root);
 assert.equal((await call(p+'/players',{team_id:team,name:'Expired',jersey:1},manager)).status,403);
 assert.equal((await call(p+'/ops',{action:'award',version,title:'Closed',recipient:'Test'},root)).status,403);
 assert.ok((await ok(p+'/ops',undefined,root)).ledger.length);
 await ok(p+'/licence',{expires_at:'2099-01-01',revoked:false},root);
 await write('award',{title:'Renewed',recipient:'Test'});
 console.log('PASS expired read only, licence renewal');
 await ok(p+'/licence',{paused:true},root)
 assert.equal((await call(p+'/ops',{action:'award',version,title:'Held',recipient:'Test'},root)).status,403)
 await write('unpublish')
 assert.equal((await call('/public/'+a)).status,404)
 await ok(p+'/licence',{paused:false},root)
 await write('award',{title:'Resumed',recipient:'Test'})
 await write('reverse',{entry:0,reason:'Reconciliation'},staff)
 const ledger=(await ok(p+'/ops',undefined,staff)).ledger
 assert.equal(ledger.length,2)
 assert.equal(ledger[0].amount+ledger[1].amount,0)
 assert.equal((await call(p+'/ops',{action:'reverse',entry:0,reason:'Duplicate',version},staff)).status,400)
 assert.equal((await call(p+'/ops',{action:'reverse',entry:1,reason:'Reverse reversal',version},staff)).status,400)
 console.log('PASS signed correction and duplicate reversal protection')
 const race=await Promise.all(['one','two'].map(title=>call(p+'/ops',{action:'award',version,title,recipient:'Test'},root)))
 assert.equal(race.filter(x=>x.status===200).length,1)
 console.log('PASS suspension, unpublish, resume and concurrent write protection')
 const cup='/admin/tournaments/'+b
 await ok(cup+'/licence',{expires_at:'2099-01-01',revoked:false},root)
 await ok(cup+'/import',{kind:'teams',rows:Array.from({length:16},(_,i)=>({name:'Junior '+i,manager:'Private manager'}))},root)
 for(const team of await ok(cup+'/teams',undefined,root))await ok(cup+'/approval',{team_id:team.id,status:'approved'},root)
 let rev=0
 const cupWrite=async obj=>{rev=(await ok(cup+'/ops',{...obj,version:rev},root)).version}
 await cupWrite({...config,name:'Junior Finals',published:true,action:'settings'})
 await cupWrite({action:'generate',format:'ranked_cups',count:4,pitches:4,duration:20,rest:5,start:'2027-04-12',third:true,win:3,draw:1})
 for(let i=0;i<40;i++)await cupWrite({action:'result',i,status:'approved',x:2,y:1})
 const board=await ok('/public/'+b)
 assert.equal(board.matches.length,40)
 assert.equal(new Set(Object.values(board.winners)).size,4)
 assert.equal(board.champion,board.winners.Cup)
 assert.ok(!board.usage&&!JSON.stringify(board).includes('Private manager'))
 const metrics=(await ok(cup+'/ops',undefined,root)).usage
 assert.ok(metrics.chars>0&&metrics.chars<metrics.limit)
 assert.equal((await ok(p+'/ops',undefined,staff)).usage,undefined)
 console.log('PASS end-to-end four cups, 40 fixtures, private admin metrics',metrics)
 await drill(db,{path:p,secret,previous:manager,other:b,referee:credentials})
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
