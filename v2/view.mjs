import {tr} from './language.mjs'
const malay=()=>globalThis.document?.documentElement.lang==='ms'
export const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
export const grid=(heads,rows)=>rows.length?'<div class="scroll"><table><thead><tr>'+heads.map(h=>'<th>'+esc(tr(h))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>'+tr(heads.includes('Goals')?'No goals recorded':heads.includes('Stage')?'No matches in this view':heads.includes('Event')?'No events recorded':heads.includes('Jersey')?'Select a team or register players':heads.includes('Amount')?'No transactions recorded':heads.includes('Actor')?'No activity recorded':heads.includes('Tournament')?'No tournaments registered':'No teams approved')+'</p>'
export const nameOf=(teams,id)=>teams.find(t=>t.id===id)?.name||'—'
export const when=t=>new Date(t).toLocaleString(malay()?'ms-MY':'en-MY',{timeZone:'Asia/Kuala_Lumpur',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false})
export const stage=m=>(m.cup?m.cup+' · ':'')+(m.third?tr('3rd'):m.cup&&m.demoStage?tr(m.demoStage):m.round?'KO '+m.round:String.fromCharCode(65+m.g))
export const score=m=>m.x==null?(malay()?'lwn':'vs'):m.x+' – '+m.y+(m.walk?' WO':m.x===m.y&&m.round&&m.pa!==m.pb?' ('+m.pa+'–'+m.pb+')':'')
export const fixtureRows=(matches,teams)=>matches.map(m=>[stage(m),when(m.time),m.pitch,nameOf(teams,m.a),score(m),nameOf(teams,m.b),tr(m.status)])
export const fixtures=(matches,teams)=>grid(['Stage','MYT','Pitch','Home','Score','Away','Status'],fixtureRows(matches,teams))
export const ranking=(tables,teams)=>'<div class="grid">'+tables.map((rows,i)=>'<article><b>'+tr('GROUP')+' '+String.fromCharCode(65+i)+'</b>'+grid(['Team','P','W','D','L','GF','GA','GD','Pts'],rows.map(r=>[nameOf(teams,r.id),r.p,r.w,r.d,r.l,r.gf,r.ga,r.gd,r.pts]))+'</article>').join('')+'</div>'
function light(hex){
 if(!/^#[0-9a-f]{6}$/i.test(hex))return NaN
 return hex.slice(1).match(/../g).reduce((sum,part,i)=>{
  const x=parseInt(part,16)/255
  return sum+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
 },0)
}
export function palette(s){
 const panel=light(s.secondary)<=.085?s.secondary:'#14273a'
 const accent=(light(s.primary)+.05)/(Math.max(.045,light(panel))+.05)>=4.5?s.primary:'#baff55'
 return {panel,accent}
}
export function brand(s){
 const {panel,accent}=palette(s)
 for(const [k,v] of [['--accent',accent],['--panel',panel]])document.documentElement.style.setProperty(k,/^#[0-9a-f]{6}$/i.test(v)?v:'')
 if(s.demoCrest)return '<span class="crest" aria-hidden="true">★<br>GFC</span>'
 return [s.logo,s.organizer,s.banner,s.partner].filter(v=>/^https:\/\//.test(v)).map(v=>'<img referrerpolicy="no-referrer" class="event-logo" alt="'+esc(tr('Event branding'))+'" src="'+esc(v)+'">').join('')
}
export function finance(ledger,teams,fee){
 let income=0,expenses=0
 const paid=new Map()
 for(const e of ledger){
  if(e.kind==='expense')expenses+=e.amount
  else income+=e.amount
  if(e.kind==='fee')paid.set(e.team,(paid.get(e.team)||0)+e.amount)
 }
 return {income,expenses,net:income-expenses,balances:teams.map(t=>[t.name,paid.get(t.id)||0,Math.max(0,fee-(paid.get(t.id)||0))])}
}
if(typeof document!=='undefined')document.addEventListener('error',event=>{
 if(event.target?.classList?.contains('event-logo'))event.target.hidden=true
},true)

export function honors(s,teams,ms){
 if(s?.winners?.Cup)return grid([ms?'Piala':'Bracket',ms?'Juara':'Champion'],Object.entries(s.winners).map(([k,t])=>[k,nameOf(teams,t)]))
 if(s?.byes?.length)return '<p><b>'+(ms?'Layak terus ke pusingan kedua':'First-round byes')+'</b> · '+s.byes.map(t=>esc(nameOf(teams,t))).join(' · ')+'</p>'
 return ''
}
