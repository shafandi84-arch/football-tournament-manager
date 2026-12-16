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
 const d=demo()
 assert.equal(d.players.length,144)
 assert.equal(d.matches.length,31)
 assert.ok(d.champion)
 const f=finance(d.ledger,d.teams,d.settings.fee)
 assert.equal(f.net,222000)
 assert.equal(f.balances.reduce((v,t)=>v+t[2],0),36000)
})