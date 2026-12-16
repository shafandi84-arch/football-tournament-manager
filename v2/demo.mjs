import {draw,result,standings} from './engine.mjs'
export function demo(){
 const teams='Kestrel,Ember,Harbour,Orchid,Thunder,Maple,Falcon,Quartz,Island,Cobalt,Atlas,Brook,Comet,Beacon,Pine,Summit'.split(',').map((name,i)=>({id:'t'+i,name:name+' Juniors',manager:'Coach '+(i+1),status:'approved'}))
 const players=teams.flatMap((t,i)=>Array.from({length:9},(_,j)=>({id:t.id+'p'+j,team_id:t.id,name:'Academy '+(i+1)+' · Player '+(j+1),jersey:j+1,position:j===0?'GK':j<4?'DF':j<7?'MF':'FW'})))
 const schedule=draw(teams.map(t=>t.id),{format:'group_knockout',count:4,win:3,draw:1,duration:18,rest:12,pitches:4,start:'2027-04-10T00:00:00Z'})
 const refs=[1,2,3,4].map(n=>({id:'r'+n,username:'Official '+n}))
 for(let i=0;i<31;i++){
  const m=schedule.matches[i];m.ref='r'+m.pitch
  const x=i%3+1,y=i%2
  result(schedule,m,{x,y,pa:4,pb:2,status:'approved'})
  for(let k=0;k<x+y;k++){
   const team=k<x?m.a:m.b
   m.events.push({team,player:team+'p'+(k+1),jersey:k+2,type:'goal',minute:2+3*k})
  }
 }
 const settings={venue:'Meridian Sports Park',sponsor:'Northfield Sports • DEMO',news:'Final results • Presentation at Pitch 1',rules:'18 minutes • 3 points for a win • Top two qualify',primary:'#baff55',secondary:'#13263b',fee:18000,status:'closed'}
 const ledger=teams.slice(0,14).map(t=>({team:t.id,kind:'fee',amount:18000,note:'Demo registration'})).concat([{kind:'expense',amount:80000,note:'Pitch hire'},{kind:'sponsorship',amount:50000,note:'Demo sponsor'}])
 return {name:'Grassroots Football Cup 2027',category:'Under 12',teams,players,schedule,settings,ledger,refs,profiles:{},awards:[{title:'Champion',recipient:teams.find(t=>t.id===schedule.champion).name}],tables:standings(schedule),matches:schedule.matches,champion:schedule.champion}
}