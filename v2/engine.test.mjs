import {test} from 'node:test'
import assert from 'node:assert/strict'
import {draw,move,standings,result} from './engine.mjs'
const c={format:'group_knockout',count:4,win:3,draw:1,duration:20,rest:10,pitches:4,start:'2027-04-01T00:00:00Z'}
const ids=Array.from({length:16},(_,i)=>'team'+i)
const approve=(s,m,x=1,y=0)=>result(s,m,{x,y,status:'approved'})
test('draw, rest, conflict, qualification and champion',()=>{
 const s=draw(ids,c)
 assert.equal(s.matches.length,24)
 assert.equal(new Set(s.matches.map(m=>[m.a,m.b].sort().join('/'))).size,24)
 for(const m of s.matches)move(s,m,m.time,m.pitch)
 assert.throws(()=>move(s,s.matches[0],s.matches[1].time,s.matches[1].pitch))
 for(const m of s.matches.slice())approve(s,m)
 assert.equal(s.matches.length,28)
 assert.equal(standings(s)[0].reduce((n,r)=>n+r.pts,0),18)
 assert.throws(()=>approve(s,s.matches[24],1,1))
 result(s,s.matches[24],{x:1,y:1,pa:4,pb:3,status:'approved'})
 assert.throws(()=>approve(s,s.matches[0],0,1))
 for(let i=25;i<s.matches.length;i++)approve(s,s.matches[i])
 assert.equal(s.matches.length,31)
 assert.equal(s.champion,s.matches[24].a)
})
test('walkover, correction, third place and referee restrictions',()=>{
 const s=draw(ids.slice(0,4),{...c,format:'Cup',third:true})
 assert.throws(()=>result(s,s.matches[0],{x:1,y:0,status:'approved'},true))
 result(s,s.matches[0],{x:0,y:0,status:'approved',walk:'B'})
 assert.equal(s.matches[0].y,3)
 approve(s,s.matches[1])
 assert.equal(s.matches[2].a,ids[1])
 approve(s,s.matches[0])
 assert.equal(s.matches[2].a,ids[0])
 assert.equal(s.matches[3].third,true)
})
import {demo} from './demo.mjs'
import {finance} from './view.mjs'
test('fictional cup and RM ledger',()=>{
 const d=demo(),end=demo(true,true)
 assert.equal(d.players.length,240)
 assert.equal(new Set(d.players.map(p=>p.name)).size,240)
 assert.equal(d.matches.length,40)
 assert.equal(d.tables.length,4)
 assert.equal(d.matches.filter(m=>m.status==='approved').length,32)
 assert.equal(d.matches.filter(m=>m.status==='scheduled').length,4)
 assert.equal(new Set(d.matches.filter(m=>m.status==='second'&&m.third).map(m=>m.pitch)).size,4)
 assert.ok(!d.champion)
 assert.deepEqual(Object.keys(end.winners),['Cup','Plate','Bowl','Shield'])
 assert.equal(end.champion,'t0')
 for(const snapshot of [d,end]){
  assert.ok(snapshot.tables.flat().every(r=>r.p===3))
  assert.ok(snapshot.teams.every(t=>snapshot.players.filter(p=>p.team_id===t.id).length===15))
  for(const [i,m] of snapshot.matches.entries()){
   assert.equal(m.ref,'r'+m.pitch)
   assert.ok(snapshot.refs.some(r=>r.id===m.ref))
   for(const e of m.events)assert.ok(snapshot.players.some(p=>p.id===e.player&&p.jersey===e.jersey&&p.team_id===e.team))
   for(const [team,n] of [[m.a,m.x],[m.b,m.y]])assert.equal(m.events.filter(e=>e.team===team&&e.type==='goal').length,n??0)
   if(i<36)assert.deepEqual(m.events,d.matches[i].events)
  }
  for(const k of ['yellow','red','assist'])assert.ok(snapshot.matches.some(m=>m.events.some(e=>e.type===k)))
  assert.equal(snapshot.leaders.reduce((n,r)=>n+r.goals,0),snapshot.matches.reduce((n,m)=>n+(m.x||0)+(m.y||0),0))
 }
 const f=finance(d.ledger,d.teams,d.settings.fee)
 assert.equal(f.net,222000)
 assert.equal(f.balances.reduce((v,t)=>v+t[2],0),36000)
})
test('392 synthetic tournaments, 32500 fixtures with pitch and rest constraints',()=>{
 let draws=0,fixtures=0
 for(let n=2;n<=32;n++)for(const pitches of [1,2,4,8])for(const format of ['league','groups','group_knockout','knockout']){
  if(format==='knockout'&&!Number.isInteger(Math.log2(n)))continue
  const config={...c,format,count:Math.min(4,2**Math.floor(Math.log2(n/2))),duration:15,rest:8,pitches,random:true,third:true}
  const s=draw(Array.from({length:n},(_,i)=>'t'+i),config)
  const team=new Map(),pitch=new Map()
  for(let i=0;i<s.matches.length;i++){
   const m=s.matches[i]
   for(const t of [m.a,m.b]){
    assert.ok((team.get(t)||0)<=m.time)
    team.set(t,m.time+23*60000)
   }
   assert.ok((pitch.get(m.pitch)||0)<=m.time)
   pitch.set(m.pitch,m.time+15*60000)
   approve(s,m)
  }
  if(format!=='groups')assert.ok(s.champion)
  draws++;fixtures+=s.matches.length
 }
 assert.equal(draws,392)
 assert.equal(fixtures,32500)
})

test('direct byes and four ranked cups never invent a team or award a phantom win',()=>{
 for(let n=2;n<=32;n++){
  const roster=Array.from({length:n},(_,i)=>'T'+i)
  const s=draw(roster,{...c,format:'knockout'})
  assert.deepEqual(s.byes,roster.slice(0,2**Math.ceil(Math.log2(n))-n))
  for(const m of s.matches){
   assert.ok(roster.includes(m.a)&&roster.includes(m.b)&&m.a!==m.b)
   assert.ok(!s.matches.some(x=>x!==m&&x.round===m.round&&[x.a,x.b].some(id=>id===m.a||id===m.b)))
   approve(s,m)
  }
  assert.equal(s.matches.length,n-1)
  assert.equal(s.champion,roster[0])
 }
 for(const count of [2,4,8]){
  const roster=Array.from({length:count*4},(_,i)=>'T'+i)
  const s=draw(roster,{...c,count,format:'ranked_cups',third:true})
  for(const m of s.matches)approve(s,m)
  assert.equal(new Set(Object.values(s.winners)).size,4)
  assert.equal(s.champion,s.winners.Cup)
  for(const [i,key] of ['Cup','Plate','Bowl','Shield'].entries()){
   const eligible=standings(s).map(t=>t[i].id)
   assert.ok(eligible.includes(s.winners[key]))
   assert.equal(s.matches.filter(m=>m.cup===key&&m.third).length,count>=4?1:0)
  }
  const final=s.matches.findLast(m=>m.cup==='Plate'&&!m.third)
  approve(s,final,0,2)
  assert.equal(s.winners.Plate,final.b)
 }
})
