import {draw,result,standings} from './engine.mjs'
export function demo(ms=false){
 const teams='Kestrel,Ember,Harbour,Orchid,Thunder,Maple,Falcon,Quartz,Island,Cobalt,Atlas,Brook,Comet,Beacon,Pine,Summit'.split(',').map((name,i)=>({id:'t'+i,name:name+' Juniors',manager:(ms?'Jurulatih ':'Coach ')+(i+1),status:'approved'}))
 const players=teams.flatMap((t,i)=>Array.from({length:9},(_,j)=>({id:t.id+'p'+j,team_id:t.id,name:(ms?'Akademi ':'Academy ')+(i+1)+(ms?' · Pemain ':' · Player ')+(j+1),jersey:j+1,position:j===0?'GK':j<4?'DF':j<7?'MF':'FW'})))
 const schedule=draw(teams.map(t=>t.id),{format:'group_knockout',count:4,win:3,draw:1,duration:18,rest:12,pitches:4,start:'2027-04-10T00:00:00Z'})
 const refs=[1,2,3,4].map(n=>({id:'r'+n,username:(ms?'Pengadil ':'Official ')+n}))
 for(let i=0;i<31;i++){
  const m=schedule.matches[i];m.ref='r'+m.pitch
  const x=i%3+1,y=i%2
  result(schedule,m,{x,y,pa:4,pb:2,status:'approved'})
  for(let k=0;k<x+y;k++){
   const team=k<x?m.a:m.b
   m.events.push({team,player:team+'p'+(k+1),jersey:k+2,type:'goal',minute:2+3*k})
  }
 }
 const settings={venue:'Meridian Sports Park',sponsor:'Northfield Sports • DEMO',news:ms?'Keputusan akhir • Penyampaian hadiah di Padang 1':'Final results • Presentation at Pitch 1',rules:ms?'18 minit • 3 mata bagi kemenangan • Dua pasukan teratas layak':'18 minutes • 3 points for a win • Top two qualify',primary:'#baff55',secondary:'#13263b',fee:18000,status:'closed'}
 const ledger=teams.slice(0,14).map(t=>({team:t.id,kind:'fee',amount:18000,note:ms?'Pendaftaran demo':'Demo registration'})).concat([{kind:'expense',amount:80000,note:ms?'Sewa padang':'Pitch hire'},{kind:'sponsorship',amount:50000,note:ms?'Penaja demo':'Demo sponsor'}])
 return {name:'Grassroots Football Cup 2027',category:ms?'Bawah 12 tahun':'Under 12',teams,players,schedule,settings,ledger,refs,profiles:{},awards:[{title:'Champion',recipient:teams.find(t=>t.id===schedule.champion).name}],tables:standings(schedule),matches:schedule.matches,champion:schedule.champion}
}