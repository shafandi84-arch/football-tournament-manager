import {draw,result,standings} from './engine.mjs'

// Two points on one fictional matchday. No persisted identifiers or API calls.
export function demo(ms=false,final=false){
 const names='Kestrel,Ember,Harbour,Orchid,Thunder,Maple,Falcon,Quartz,Island,Cobalt,Atlas,Brook,Comet,Beacon,Pine,Summit'.split(',')
 const last='Nuri Aruna Lian Suria Dev Sen Rafi Lee Zaki Jaya Teo Ravi Noor Idris Lim Arya'.split(' ')
 const first='Ari Dani Ilham Theo Zayn Ezra Akil Kian Rayyan Iman Jun Luqman Sam Nabil Mika'.split(' ')
 const teams=names.map((name,i)=>({id:'t'+i,name:name+' Juniors',manager:(ms?'Jurulatih ':'Coach ')+last[i],status:'approved'}))
 const players=teams.flatMap((t,i)=>first.map((n,j)=>({id:t.id+'p'+j,team_id:t.id,name:n+' '+last[(i+j)%16],jersey:j+1,position:j===0?'GK':j<6?'DF':j<11?'MF':'FW'})))
 const profiles=Object.fromEntries(players.map(p=>[p.id,{eligible:true,present:true,suspended:false}]))
 const schedule=draw(teams.map(t=>t.id),{format:'ranked_cups',third:true,count:4,win:3,draw:1,duration:18,rest:12,pitches:4,start:'2027-04-10T00:00:00Z'})
 const refs=['Lina Bayu','Riz Neo','Kai Aman','Devi Nur'].map((username,i)=>({id:'r'+(i+1),username}))
 const matches=schedule.matches
 for(let i=0;i<matches.length;i++){
  if(i===32){
   // Bronze matches on four pitches, then the four finals.
   const start=Math.max(...matches.slice(24,32).map(m=>m.time))+30*60000
   matches.push(...matches.splice(32).sort((a,b)=>Number(!!b.third)-Number(!!a.third)))
   matches.slice(32).forEach((m,j)=>Object.assign(m,{time:start+Math.floor(j/4)*30*60000,pitch:j%4+1}))
  }
  const m=matches[i]
  m.ref='r'+m.pitch
  if(m.cup)m.demoStage=m.round===1?'Semi-final':'Final'
  if(!final&&i>=36)continue
  const high=2+(i%3===1?1:0),low=i%2
  const [x,y]=+m.a.slice(1)<+m.b.slice(1)?[high,low]:[low,high]
  result(schedule,m,{x,y,status:!final&&i>=32?'second':'approved'})
  m.since=m.time+(m.status==='second'?9:18)*60000
  function event(team,jersey,type,minute){
   const player=team+'p'+(jersey-1)
   m.events.push({team,player,jersey,type,minute})
   if(type==='red')Object.assign(profiles[player],{suspended:true,eligible:false})
  }
  for(const team of [m.a,m.b])for(let j=1;j<=11;j++)event(team,j,'lineup',0)
  for(let k=0;k<x+y;k++){
   const team=k<x?m.a:m.b
   event(team,k===0||k===x||team==='t0'&&k===1?9:10+k%2,'goal',2+3*k)
   event(team,6+k%2,'assist',2+3*k)
  }
  if(i%3===0)event(m.b,2+i%4,'yellow',12)
  if(i===32||i===35)event(m.a,4,'red',13)
 }
 const settings={demoCrest:true,venue:'Meridian Sports Park',sponsor:'Northfield Sports',contact:ms?'Kaunter urus setia · Pintu A':'Event desk · Gate A',
 news:final?(ms?'Semua keputusan disahkan. Penyampaian hadiah di Padang 1.':'All results confirmed. Awards at Pitch 1.'):(ms?'Aksi tempat ketiga sedang berlangsung. Pasukan finalis diminta berkumpul di Pintu A.':'Bronze matches in progress. Finalists, please report to Gate A.'),
 rules:ms?'18 minit • 3 mata untuk kemenangan • Kedudukan 1 hingga 4 menentukan laluan Cup, Plate, Bowl dan Shield.':'18 minutes • 3 points per win • Group positions 1–4 qualify for Cup, Plate, Bowl and Shield respectively.',
 primary:'#baff55',secondary:'#13263b',fee:18000,status:final?'closed':'live',deadline:'2027-04-03T10:00:00Z',published:true}
 const ledger=teams.slice(0,14).map((t,i)=>({team:t.id,kind:'fee',amount:18000,date:'2027-03-'+(10+i),note:ms?'Yuran pendaftaran':'Registration fee'})).concat([
 {kind:'sponsorship',amount:50000,note:settings.sponsor,date:'2027-04-01'},
 {kind:'expense',amount:60000,note:ms?'Sewa padang':'Pitch hire',date:'2027-04-02'},
 {kind:'expense',amount:20000,note:ms?'Pingat dan trofi':'Medals and trophies',date:'2027-04-06'}])
 const name=id=>teams.find(t=>t.id===id).name
 const awards=final?Object.entries(schedule.winners).map(([cup,id])=>({title:(ms?'Juara ':'Champion · ')+cup,recipient:name(id)})):standings(schedule).map((rows,i)=>({title:(ms?'Juara Kumpulan ':'Group winner · ')+String.fromCharCode(65+i),recipient:name(rows[0].id)}))
 const leaders=[]
 for(const e of matches.flatMap(m=>m.events).filter(e=>e.type==='goal')){
  let r=leaders.find(r=>r.player===e.player)
  if(!r)leaders.push(r={player:e.player,team:e.team,jersey:e.jersey,goals:0})
  r.goals++
 }
 leaders.sort((a,b)=>b.goals-a.goals)
 return {name:'Grassroots Football Cup 2027',category:ms?'Bawah 12 tahun':'Under 12',teams,players,schedule,settings,ledger,refs,profiles,awards,leaders,tables:standings(schedule),matches,champion:schedule.champion,winners:schedule.winners,focus:final?36:32}
}
