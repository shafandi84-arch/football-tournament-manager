
const $=id=>document.getElementById(id),base="https://football-tournament-api.shafandi84.workers.dev";let role="",token="",tournaments=[],teams=[],players=[];
const msg=s=>$("message").textContent=tr(s);
async function api(path,body,credential=token){if(demoMode)throw Error(tr('Read-only demo'));const res=await fetch(base+path,{method:body===undefined?"GET":"POST",headers:{...(credential?{Authorization:"Bearer "+credential}:{}),"Content-Type":"application/json"},...(body===undefined?{}:{body:JSON.stringify(body)})});const data=await res.json();if(!res.ok){if(res.status===401&&token){token='';location.reload()}throw Object.assign(Error(data.error||res.status),{status:res.status})}return data}
let busy=false
const run=fn=>async e=>{
 e?.preventDefault()
 if(busy)return
 busy=true
 $('app').inert=true
 try{msg(ms?'Sedang dimuatkan…':'Loading…');await fn(e);msg(ms?'Berjaya':'Success')}
 catch(err){msg(err.message)}
 finally{busy=false;$('app').inert=false}
};
const form=e=>Object.fromEntries(new FormData(e.target));const path=()=>"/admin/tournaments/"+encodeURIComponent($("tournament").value);
function options(el,rows,label){el.replaceChildren(...rows.map(r=>new Option(r[label],r.id)))}
function table(el,rows,cols,approval=false){el.replaceChildren();const head=el.insertRow();for(const c of cols){const th=document.createElement("th");th.textContent=c;head.append(th)}if(approval)head.insertCell().textContent="Approval";for(const r of rows){const row=el.insertRow();for(const c of cols){const cell=row.insertCell();cell.textContent=r[c]??"";if(["role","status"].includes(c))cell.dataset.term=r[c]};if(approval){const cell=row.insertCell();if(role==="team_manager"||role==="organizer"||role==="super_admin"){const edit=document.createElement("button");edit.textContent="Edit";edit.onclick=run(async()=>{const name=prompt(tr("Team name"),r.name);if(name===null)return;const manager=prompt(tr("Manager"),r.manager||"");if(manager===null)return;await api(path()+"/team_update",{team_id:r.id,name,manager});await refresh()});cell.append(edit)}if(role==="team_manager")continue;for(const status of ["approved","rejected"]){const b=document.createElement("button");b.textContent=status;b.onclick=run(async()=>{await api(path()+"/approval",{team_id:r.id,status});await refresh()});cell.append(b)}}}}
async function refresh(){
 const old=$("tournament").value;desk.replaceChildren();$('tabs').replaceChildren();sections.forEach(s=>s.hidden=true);ops={};teams=[];players=[];tournaments=await api("/admin/tournaments");options($("tournament"),tournaments,"name");if(tournaments.some(t=>t.id===old))$("tournament").value=old;const t=tournaments.find(t=>t.id===$("tournament").value);$("licence").textContent=t?"Expiry: "+(t.expires_at||"Not activated")+(t.revoked?" — revoked":t.paused?" — suspended":Date.parse(t.expires_at)<=Date.now()?" — expired":""):"No tournament"; $("hold").textContent=t?.paused?"Resume":"Suspend";teams=t&&role!=="referee"?await api(path()+"/teams"):[];players=t&&role!=="referee"?await api(path()+"/players"):[];options($("teamSelect"),teams,"name");options($("accountTeam"),[{id:"",name:"Manager registers own team"},...teams],"name");$("teamForm").hidden=role==="referee"||role==="team_manager"&&teams.length>0;table($("teams"),teams,["name","manager","status"],true);table($("players"),players.map(p=>({...p,team:teams.find(t=>t.id===p.team_id)?.name})),["team","name","jersey","position"]);for(let i=0;i<players.length;i++){const p=players[i],cell=$("players").rows[i+1].insertCell();for(const action of ["player_update","player_delete"]){const b=document.createElement("button");b.textContent=action==="player_update"?"Edit":"Delete";b.onclick=run(async()=>{if(action==="player_delete"){if(!confirm(tr("Delete player?")))return;await api(path()+"/"+action,{id:p.id})}else{const name=prompt(tr("Name"),p.name),jersey=prompt(tr("Jersey"),p.jersey),position=prompt(tr("Position"),p.position||"");if(name===null||jersey===null||position===null)return;await api(path()+"/"+action,{id:p.id,name,jersey:Number(jersey),position})}await refresh()});cell.append(b)}}await sync()}
$("loginForm").onsubmit=run(async()=>{const key=$("key").value;$("key").value="";const username=$("username").value.trim();const login=await api("/admin/login",username?{username,password:key}:{},username?"":key);token=login.token;role=login.role;await refresh();$("accounts").hidden=role!=="super_admin";$("create").hidden=$("renew").hidden=role!=="super_admin";$("playerForm").hidden=role==="referee";if(role==="super_admin")await loadAccounts();$("login").hidden=true;$("app").hidden=false});
async function loadAccounts(){const rows=await api("/admin/accounts");table($("accountList"),rows,["username","role","tournament_id"]);for(let i=0;i<rows.length;i++){const b=document.createElement("button");if(rows[i].role!=='super_admin'){
 const toggle=document.createElement('button');toggle.textContent=rows[i].disabled?'Activate':'Suspend'
 toggle.onclick=run(async()=>{await api('/admin/accounts/status',{id:rows[i].id,disabled:!rows[i].disabled});await loadAccounts()})
 $('accountList').rows[i+1].insertCell().append(toggle)
}
b.textContent="Revoke";b.onclick=run(async()=>{if(!confirm(tr("Revoke account?")))return;await api("/admin/accounts/revoke",{id:rows[i].id});await loadAccounts();await sync()});$("accountList").rows[i+1].insertCell().append(b)}translateForms()}
$("accountForm").onsubmit=run(async e=>{const b=form(e);b.tournament_id=$("tournament").value;await api("/admin/accounts",b);e.target.reset();await loadAccounts();await sync()});
$("logout").onclick=run(async()=>{try{await api("/admin/logout",{})}finally{location.reload();token="";teams=[];players=[];$("app").hidden=true;$("login").hidden=false;$("teams").replaceChildren();$("players").replaceChildren()}});
$("tournament").onchange=run(refresh);$("create").onsubmit=run(async e=>{await api("/admin/tournaments",form(e));await refresh()});
$("renew").onsubmit=run(async e=>{await api(path()+"/licence",{expires_at:new Date(form(e).expiry).toISOString(),revoked:false});await refresh()});
$("hold").onclick=run(async()=>{const t=currentTournament();if(t&&confirm(tr("Change licence suspension?"))){await api(path()+"/licence",{paused:!t.paused});await refresh()}});
$("revoke").onclick=run(async()=>{if(!confirm(tr("Revoke this licence?")))return;await api(path()+"/licence",{expires_at:new Date().toISOString(),revoked:true});await refresh()});
$("teamForm").onsubmit=run(async e=>{await api(path()+"/teams",form(e));e.target.reset();await refresh()});
$("playerForm").onsubmit=run(async e=>{const b=form(e);b.jersey=Number(b.jersey);await api(path()+"/players",b);e.target.reset();await refresh()});
const columns=()=> $("kind").value==="teams"?["name","manager"]:["team","name","jersey","position"];
function parse(s){s=s.replace(/^\uFEFF/,"");let rows=[],row=[],v="",quoted=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){v+='"';i++}else quoted=!quoted}else if(!quoted&&c===","){row.push(v);v=""}else if(!quoted&&(c==="\n"||c==="\r")){if(c==="\r"&&s[i+1]==="\n")i++;row.push(v);if(row.some(Boolean))rows.push(row);row=[];v=""}else v+=c}if(quoted)throw Error("Unclosed CSV quote");row.push(v);if(row.some(Boolean))rows.push(row);const h=rows.shift()||[];if(!columns().every(c=>h.includes(c)))throw Error("Use the template headers");return rows.map(r=>Object.fromEntries(h.map((c,i)=>[c,r[i]??""])))}
function download(rows,name){const esc=v=>{let s=String(v??"");if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};const cols=columns();const csv=[cols.join(","),...rows.map(r=>cols.map(c=>esc(r[c])).join(","))].join("\r\n");const u=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=u;a.download=name+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
$("template").onclick=()=>download([],$("kind").value+"-template");$("export").onclick=()=>download($("kind").value==="teams"?teams:players.map(p=>({...p,team:teams.find(t=>t.id===p.team_id)?.name})),$("kind").value);
function excel(rows,name){if(!globalThis.XLSX)throw Error("Excel library unavailable");const cols=columns();const sheet=XLSX.utils.aoa_to_sheet([cols,...rows.map(r=>cols.map(c=>r[c]??""))]);const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,sheet,"Registration");XLSX.writeFile(book,name+".xlsx")}
$("xlsxTemplate").onclick=run(()=>excel([],$("kind").value+"-template"));
$("xlsxExport").onclick=run(()=>excel($("kind").value==="teams"?teams:players.map(p=>({...p,team:teams.find(t=>t.id===p.team_id)?.name})),$("kind").value));
$("import").onclick=run(async()=>{const f=$("file").files[0];if(!f||f.size>1000000)throw Error("Select a file under 1 MB");let rows;if(f.name.toLowerCase().endsWith(".xlsx")){if(!globalThis.XLSX)throw Error("Excel library unavailable");const book=XLSX.read(await f.arrayBuffer(),{type:"array",sheetRows:1002});rows=XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{defval:""});if(!rows.every(r=>columns().every(c=>Object.hasOwn(r,c))))throw Error("Use template headers")}else if(f.name.toLowerCase().endsWith(".csv"))rows=parse(await f.text());else throw Error("Select CSV or XLSX");if(!rows.length||rows.length>1000)throw Error("Select 1–1000 rows");const target=path(),kind=$("kind").value;let saved=0;try{for(let i=0;i<rows.length;i+=50){await api(target+"/import",{kind,rows:rows.slice(i,i+50)});saved+=Math.min(50,rows.length-i);msg((ms?"Diimport ":"Imported ")+saved+"/"+rows.length)}}catch(e){throw Error(saved+(ms?" baris disimpan. Import dihentikan. ":" rows saved; stopped: ")+tr(e.message))}finally{await refresh()}});

import {demo} from './demo.mjs'
import {esc,grid,finance,fixtures,fixtureRows,ranking,nameOf,score,stage,when,brand,palette,honors} from './view.mjs'
const demoMode=new URLSearchParams(location.search).has('demo')
let finalView=new URLSearchParams(location.search).get('phase')==='final'
const desk=$('desk'),nav=$('tabs'),sections=Array.from($('app').querySelectorAll('section'))
let current=0,ops={},selected=0,ms=new URLSearchParams(location.search).get('lang')==='ms',filter='',matchIndex=0
import {words,tr,auditLabel} from './language.mjs'
const originals=new WeakMap()
function translateForms(){
 for(const el of document.querySelectorAll('[data-term]'))el.textContent=tr(el.dataset.term)
 const elements=document.querySelectorAll('#kind option,#accountTeam option[value=""],#teams tr:first-child td,#app section button,#app section th,#app section label,#app section input[placeholder],#app section select[name=role] option,#app section select[name=format] option')
 for(const el of elements){
  const placeholder=el.hasAttribute('placeholder'),n=el.firstChild
  if(!placeholder&&n?.nodeType!==3)continue
  if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.textContent
  const old=placeholder?el.placeholder:n.nodeValue
  if(!originals.has(el)||el.id==='hold'&&['Resume','Suspend'].includes(old))originals.set(el,old)
  const v=originals.get(el)
  const next=ms&&Object.hasOwn(words,v.trim())?words[v.trim()]:v
  if(placeholder)el.placeholder=next
  else n.nodeValue=next
 }
}
function translateDesk(){
 if(!ms)return
 for(const el of desk.querySelectorAll('label,button,th,small,h3,select[name=status] option,select[name=type] option,select[name=kind] option,select[name=format] option,select[name=walk] option,select[name=graphic] option,select[name=tie] option'))for(const n of el.childNodes)if(n.nodeType===3&&Object.hasOwn(words,n.nodeValue.trim()))n.nodeValue=words[n.nodeValue.trim()]
}
const icons=[
 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 'M7 3h10v7a5 5 0 0 1-10 0z M7 5H3v3q0 4 5 4 M17 5h4v3q0 4-5 4 M12 15v6 M7 21h10',
 'M7 4H4v17h16V4h-3 M8 2h8v5H8z M8 14l3 3 5-6',
 'M3 5h18v16H3z M3 10h18 M8 2v6 M16 2v6 M7 15h3 M14 15h3',
 'M2 4h20v16H2z M12 4v16 M15 12a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
 'M16 8a4 4 0 1 0-8 0 4 4 0 0 0 8 0 M4 21a8 7 0 0 1 16 0',
 'M3 10l18-6v16L3 14z M6 15l2 6h4l-2-5',
 'M2 4h20v13H2z M12 17v4 M7 21h10',
 'M3 3h18v18H3z M4 18l6-7 4 4 3-3 4 4 M16 7h1v1h-1z',
 'M3 5h18v15H3z M3 9h18 M14 12h7v4h-7z',
 'M18 9a6 6 0 1 0-12 0 6 6 0 0 0 12 0 M8 14l-2 8 6-3 6 3-2-8',
 'M3 21l5-1L21 7l-4-4L4 16z M14 6l4 4',
 'M12 2l9 4v6q0 6-9 10-9-4-9-10V6z M8 12l3 3 5-6'
]
const labels=['Overview','Tournament','Registration','Scheduling','Match centre','Players','Fan zone','Stadium','Media','Finance','Awards','Branding','Administration']
const bm=['Ringkasan','Kejohanan','Pendaftaran','Jadual','Perlawanan','Pemain','Zon peminat','Stadium','Media','Kewangan','Anugerah','Penjenamaan','Pentadbiran']
const field=(name,label,v='',type='text',extra='')=>'<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" value="'+esc(v)+'" '+extra+'></label>'
const number=(k,v,label=k)=>field(k,label,v,'number','required min="0"')
const select=(k,rows,v,label=k)=>'<label>'+esc(label)+'<select name="'+k+'">'+rows.map(r=>{const [key,name]=Array.isArray(r)?r:[r,r];return '<option value="'+esc(key)+'" '+(key===v?'selected':'')+'>'+esc(name)+'</option>'}).join('')+'</select></label>'
const tick=(k,v,label=k)=>field(k,label,'yes','checkbox',v?'checked':'')
const button=(id,name)=>'<button id="'+id+'" type="button">'+esc(name)+'</button>'
const panel=(action,body,title=ms?'Simpan':'Save')=>'<form data-action="'+action+'">'+body+'<button>'+esc(title)+'</button></form>'
const money=n=>'RM '+(n/100).toFixed(2)
const local=t=>{const d=new Date(t);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)}
const teamName=id=>nameOf(teams,id)
const approved=()=>teams.filter(t=>t.status==='approved')
const currentTournament=()=>demoMode?ops:tournaments.find(t=>t.id===$('tournament').value)
const games=()=>ops.schedule?.matches||ops.matches||[]
const link=(tv=false)=>new URL('fan.html?'+(demoMode?'demo'+(finalView?'&phase=final':''):'id='+encodeURIComponent($('tournament').value))+(tv?'&tv=1':'')+(ms?'&lang=ms':''),location.href).href
const on=(id,fn)=>{if($(id))$(id).onclick=run(fn)}
async function sync(){
 const target=path()
 desk.replaceChildren()
 if(!demoMode)ops=currentTournament()&&role!=='team_manager'?await api(target+'/ops'):{}
 if(path()===target){
  if(role==='referee')teams=ops.teams||[]
  renderDesk()
 }
}
async function write(action,b){
 if(demoMode)throw Error(tr('Read-only demo'))
 const target=path()
 const original=role==='referee'?ops.matches?.find(m=>m.i===b.i):null
 let version=ops.version
 for(let attempt=0;attempt<3;attempt++){
  try{await api(target+'/ops',{...b,version,action});break}
  catch(error){
   if(!original||error.status!==409||attempt===2||!['event','result'].includes(action))throw error
   const latest=await api(target+'/ops')
   const match=latest.matches.find(m=>m.i===b.i)
   if(!match||JSON.stringify(original)!==JSON.stringify(match)){
    await sync()
    throw Error(ms?'Perlawanan telah berubah. Semak semula sebelum menyimpan.':'Match changed. Review the updated score before saving.')
   }
   version=latest.version
  }
 }
 await refresh()
}
function renderDesk(){
 const ref=role==='referee',manager=role==='team_manager',admin=role==='super_admin'
 const pages=ref?[4]:manager?[2]:[0,1,2,3,4,5,6,7,8,9,10,11,...(admin?[12]:[])]
 if(!pages.includes(current))current=pages[0]
 nav.innerHTML=pages.map(i=>'<button data-page="'+i+'" class="'+(i===current?'active':'')+'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="'+icons[i]+'"/></svg>'+(ms?bm:labels)[i]+'</button>').join('')
 nav.querySelectorAll('button').forEach(b=>b.onclick=()=>{current=+b.dataset.page;msg('');renderDesk()})
 translateForms()
 const t=currentTournament(),s=ops.settings||{},all=games(),ts=approved(),opts=ts.map(x=>[x.id,x.name])
 sections.forEach((el,i)=>el.hidden=!(i===0?current===12:i===1?current===1||current===12:current===2)||demoMode&&i<2)
 $('licence').textContent=t?tr('Expiry')+' · '+(t.expires_at||tr('Not activated'))+(t.revoked?' — '+tr('Revoked'):t.paused?' — '+tr('Suspended'):Date.parse(t.expires_at)<=Date.now()?' — '+tr('Expired'):''):tr('No tournament')
 $('tournament').hidden=demoMode
 $('switcher').replaceChildren(...tournaments.map(x=>new Option(x.name,x.id)))
 $('switcher').value=$('tournament').value
 $('switcher').hidden=demoMode||!admin
 $('brand').innerHTML=brand(s)+'<small>'+(demoMode?(ms?'DEMO • BACA SAHAJA':'DEMO • READ ONLY'):esc(tr(role)))+'</small><h2>'+esc(t?.name||'Football Tournament Pro')+'</h2>'+esc(t?.category)
 if(!t){desk.textContent=ms?'Cipta kejohanan dahulu':'Create a tournament in Tournament';return}
 const stat=(label,value)=>'<article><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></article>'
 const done=all.filter(m=>m.status==='approved').length
 let h='<h2>'+(ms?bm:labels)[current]+'</h2>'
 if(demoMode){
  $('brand').insertAdjacentHTML('beforeend','<div class="phase"><span>10 April 2027 · '+esc(s.venue)+' · '+esc(s.sponsor)+'</span><button id="demoPhase">'+(finalView?(ms?'Lihat hari perlawanan':'Show matchday'):(ms?'Lihat keputusan akhir':'Show final results'))+' →</button></div>')
  $('demoPhase').onclick=()=>{finalView=!finalView;history.replaceState(null,'','?demo'+(finalView?'&phase=final':'')+(ms?'&lang=ms':''));initDemo()}
  if(current===0||current===1||current===11)h+='<article class="spot"><small>'+tr('Announcement')+'</small><h3>'+esc(s.news)+'</h3>'+esc(s.contact)+'</article>'
  if(current===0||current===5){
   const events=all.flatMap(m=>m.events)
   h+='<div class="grid"><article><b>'+tr('Top scorers')+'</b>'+grid(['Player','Team','Goals'],ops.leaders.slice(0,5).map(r=>[players.find(p=>p.id===r.player).name,teamName(r.team),r.goals]))+'</article><article><b>'+tr('Yellow cards')+' · '+events.filter(e=>e.type==='yellow').length+' &nbsp; '+tr('Red cards')+' · '+events.filter(e=>e.type==='red').length+'</b>'+grid(['Team','No.','Event'],events.filter(e=>['yellow','red'].includes(e.type)).reverse().slice(0,5).map(e=>[teamName(e.team),e.jersey,tr(e.type)]))+'</article></div>'
  }
  if(current===12){
   const accounts=[['Meridian',tr('super_admin')],['GFC 2027',tr('organizer')],...ops.refs.map(r=>[r.username,tr('referee')]),...teams.map(t=>[t.manager,tr('team_manager')+' · '+t.name])]
   h+='<div class="grid">'+stat(tr('Tournaments'),1)+stat(tr('Accounts'),accounts.length)+stat(ms?'Lesen contoh':'Sample licence',tr('Active'))+'</div>'+grid(['Tournament','Expiry','State'],[[t.name,'30 Apr 2027',tr('Active')]])+grid(['Username','Role'],accounts)
  }
 }
 if(demoMode&&current===11)h+='<article class="identity">'+brand(s)+'<small>'+tr('Sponsor')+'</small><h2>'+esc(s.sponsor)+'</h2>'+esc(t.name)+' · '+esc(t.category)+'<p>'+esc(s.primary)+' / '+esc(s.secondary)+'</p></article>'
 if(demoMode&&current===1)h+='<div class="grid">'+stat(tr('Venue'),s.venue)+stat(tr('Status'),tr(s.status))+stat(ms?'Yuran':'Entry fee',money(s.fee))+'</div><p>'+esc(s.rules)+'</p>'
 if(demoMode&&current===3)h+='<p>'+esc(s.rules)+'</p><div class="grid">'+stat(ms?'Kumpulan':'Groups',ops.tables.length)+stat(ms?'Padang':'Pitches',ops.schedule.c.pitches)+stat(ms?'Minit rehat':'Rest (min)',ops.schedule.c.rest)+'</div>'
 if(current===0&&ops.schedule){
 const totals=ts.map(t=>{
 const games=all.filter(m=>m.status==='approved'&&[m.a,m.b].includes(t.id)),events=games.flatMap(m=>m.events.filter(e=>e.team===t.id))
 return [t.name,games.length,games.reduce((n,m)=>n+(m.a===t.id?m.x:m.y),0),games.reduce((n,m)=>n+(m.a===t.id?m.y:m.x),0),...['assist','yellow','red'].map(x=>events.filter(e=>e.type===x).length)]
 })
 h+='<details><summary>'+(ms?'Statistik pasukan':'Team statistics')+'</summary>'+grid(['Team','Played','GF','GA','Assists','YC','RC'],totals)+'</details>'
 }
 if(current===0&&!demoMode)h+=button('json','Export private tournament JSON')
 if(current===0)h+='<div class="grid">'+stat(ms?'Pasukan':'Teams',ts.length)+stat(ms?'Pemain':'Players',players.length)+stat(ms?'Keputusan':'Results',done+' / '+all.length)+(demoMode&&!ops.champion?stat(tr('Live'),all.filter(m=>m.status==='second').length):stat(ms?'Juara':'Champion',teamName(ops.schedule?.champion)))+'</div><progress value="'+done+'" max="'+(all.length||1)+'"></progress>'+ranking(ops.tables||[],teams)+(done&&done===all.length?'<p>'+tr('All matches completed')+'</p>':fixtures(all.filter(m=>m.status!=='approved').slice(0,8),teams))
 if(current===0||current===3)h+=honors(ops.schedule,teams,ms)
 if(!demoMode&&(current===1||current===11)){
 const branding=current===11
 h+=panel('settings',branding?['logo','organizer','partner','banner'].map(k=>field(k,k+' HTTPS URL',s[k],'url')).join('')+field('primary','Accent',s.primary||'#baff55','color')+field('secondary','Panel',s.secondary||'#14273a','color')+field('sponsor','Sponsor',s.sponsor)+field('contact','Public contact',s.contact):field('name','Name',t.name)+field('category','Category',t.category)+select('status',['draft','open','live','closed','archived'],s.status)+field('deadline','Registration deadline',s.deadline?local(s.deadline):'','datetime-local')+field('venue','Venue',s.venue)+field('news','Announcement',s.news)+field('rules','Rules',s.rules)+number('fee',s.fee,'Fee (sen)')+tick('published',s.published,'Publish team names, results, jersey rankings and branding'))
 }
 if(current===2&&!demoMode)h+='<p>'+(ms?'Pengurus pasukan boleh mengemas kini senarai pemain sehingga pendaftaran ditutup.':'Team managers can edit their assigned roster until registration closes.')+'</p>'
 if(current===3){
 const c=ops.schedule?.c||{}
 if(!demoMode)h+=panel('generate',select('format',['group_knockout',['ranked_cups',ms?'Empat piala mengikut kedudukan':'Ranked cups · 4 teams per group'],'league','groups','knockout','Cup','Plate','Bowl','Shield'],c.format||t.format)+number('count',c.count||4,'Groups')+number('pitches',c.pitches||2)+number('duration',c.duration||20,'Minutes')+number('rest',c.rest??10,'Rest (min)')+number('win',c.win??3)+number('draw',c.draw??1)+select('tie',['gd','wins'],c.tie)+field('start','Kickoff',local(c.start||Date.now()),'datetime-local','required')+tick('third',c.third,'Third place')+tick('random',false,'Random draw')+field('order','Seed numbers',ts.map((_,i)=>i+1).join(',')),'Generate')+'<p>'+ts.map((t,i)=>(i+1)+' '+esc(t.name)).join(' · ')+'</p>'
 h+=button('print','Print / PDF')+button('fixtureFile','Fixtures XLSX')+fixtures(all,teams)
 }
 if(current===4){
 if(!all[matchIndex])matchIndex=0
 const m=all[matchIndex]
 h+=(demoMode?'':button('reload','Refresh'))+(m?select('fixture',all.map((x,i)=>[i,(i+1)+' · '+stage(x)+' · '+teamName(x.a)+(ms?' lwn ':' v ')+teamName(x.b)]),matchIndex,'Match'):tr('No assigned fixtures'))
 if(m){
 h+='<article><b>'+when(m.time)+' MYT · '+tr('Pitch')+' '+m.pitch+' · '+esc(tr(m.status))+'</b><h2>'+esc(teamName(m.a))+' '+score(m)+' '+esc(teamName(m.b))+'</h2><strong id="timer">'+(demoMode&&m.status==='second'?'14:00':'')+'</strong></article>'
 if(demoMode)h+='<p>'+tr('Referee')+' · '+esc(ops.refs.find(r=>r.id===m.ref)?.username)+'</p>'
 if(!ref&&!demoMode)h+=panel('move',field('time','Reschedule',local(m.time),'datetime-local')+number('pitch',m.pitch),'Move')+panel('assign',select('ref',ops.refs.map(r=>[r.id,r.username]),m.ref,'Referee'),'Assign')
 if(!demoMode)h+=panel('result',number('x',m.x??0,'Home')+number('y',m.y??0,'Away')+number('pa',m.pa??0,'Pens A')+number('pb',m.pb??0,'Pens B')+select('walk',[['','None'],['A','Home'],['B','Away']],m.walk,'Walkover')+select('status',['first','half','second','postponed','submitted',...(ref?[]:['approved','cancelled'])],m.status),'Update score')
 h+=button('print','Print match sheet')+panel('event',(ref?select('team',[[m.a,teamName(m.a)],[m.b,teamName(m.b)]])+number('jersey',1):select('player',players.filter(p=>[m.a,m.b].includes(p.team_id)).map(p=>[p.id,teamName(p.team_id)+' #'+p.jersey+' '+p.name])))+select('type',['lineup','goal','assist','yellow','red'])+number('minute',0),'Record event')+grid(['Minute','Team','No.','Event'],m.events.filter(e=>e.type!=='lineup').map(e=>[e.minute,teamName(e.team),e.jersey,tr(e.type)]))
 }}
 if(current===5){
 h+=button('print','Print team sheets')+field('search','Filter by name, number or team',filter)+'<div id="roster"></div>'
 }
 if(current===6||current===7)h+='<a class="link" target="_blank" rel="noopener" href="'+esc(link(current===7))+'">'+(ms?'Buka '+bm[current]:'Open '+labels[current])+'</a><p style="overflow-wrap:anywhere">'+esc(link(current===7))+'</p><div id="qr"></div>'
 if(current===8)h+=select('graphic',['Announcement','Fixtures','Results','Standings','Knockout','Awards','Champion','Sponsor'])+number('page',1,'Page (10 rows)')+button('poster',ms?'Muat turun PNG':'Download PNG')+'<p id="previewStatus" role="status"></p><canvas id="preview" aria-label="Poster preview" width="1200" height="1200"></canvas>'
 if(current===9){
 const f=finance(ops.ledger,ts,s.fee)
 if(demoMode)h+='<div class="grid">'+stat(ms?'Yuran diterima':'Fees collected',money(f.balances.reduce((a,r)=>a+r[1],0)))+stat(tr('Due'),money(f.balances.reduce((a,r)=>a+r[2],0)))+stat(tr('Sponsor'),money(ops.ledger.filter(e=>e.kind==='sponsorship').reduce((a,e)=>a+e.amount,0)))+'</div>'
 h+='<div class="grid">'+stat('Income',money(f.income))+stat('Expenses',money(f.expenses))+stat('Net',money(f.net))+'</div>'+panel('payment',select('kind',['fee','expense','income','sponsorship'])+select('team',opts)+number('amount',0,'Amount (sen)')+field('note','Description','','text','required'),'Record')+button('cash','XLSX')+button('cashcsv','CSV')+button('print','Print')+grid(['Team','Paid','Due'],f.balances.map(([n,p,d])=>[n,money(p),money(d)]))+grid(['#','Type','Team','Description','Amount','Date'],ops.ledger.map((e,i)=>[i+1,tr(e.kind),teamName(e.team),e.reverses==null?e.note:'↩ #'+(e.reverses+1)+' · '+e.note,money(e.amount),e.date]))
 const reversed=new Set(ops.ledger.map(e=>e.reverses))
 const reversible=ops.ledger.flatMap((e,i)=>e.amount>0&&!reversed.has(i)?[[i,'#'+(i+1)+' '+e.note+' · '+money(e.amount)]]:[])
 if(reversible.length)h+=panel('reverse',select('entry',reversible,null,ms?'Catatan':'Entry')+field('reason',ms?'Sebab':'Reason','','text','required maxlength="120"'),ms?'Balikkan catatan':'Reverse entry')
 }
 if(current===10){
 h+=panel('award',field('title','Award','','text','list="choices" required')+'<datalist id="choices">'+['Champion','Runner-up','Participation','Golden Boot','Best Goalkeeper','Most Valuable Player','Fair Play'].map(x=>'<option>'+tr(x)+'</option>').join('')+'</datalist>'+field('recipient','Recipient','','text','required'),'Add certificate')+button('print','Print / Save PDF')+button('bulk','All participation certificates')
 h+=ops.awards.map(a=>certificate(t,a)).join('')
 }
 if(current===1&&!demoMode&&s.published)h+=button('private','Unpublish now')
 if(current===12&&ops.usage){
 const u=ops.usage
 h+='<article><b>'+(ms?'Penggunaan data operasi':'Operations storage')+'</b><p>'+u.chars.toLocaleString()+' / '+u.limit.toLocaleString()+' '+(ms?'aksara':'characters')+'</p><progress value="'+u.chars+'" max="'+u.limit+'"></progress>'
 if(u.rows!=null)h+='<p>'+(ms?'Baris D1 bagi satu paparan awam':'D1 rows for one public refresh')+' · '+u.rows+'</p><label>'+(ms?'Paparan serentak':'Concurrent displays')+'<input type="number" min="1" max="10000" value="25" id="displays"></label><output id="forecast"></output>'
 h+='</article>'
 }
 if(current===12&&!demoMode)h+='<div class="grid">'+stat('Tournaments',tournaments.length)+stat('Active licences',tournaments.filter(x=>!x.revoked&&!x.paused&&Date.parse(x.expires_at)>Date.now()).length)+stat('Accounts',Math.max(0,$('accountList').rows.length-1))+'</div>'+grid(['Tournament','Expiry','State'],tournaments.map(x=>[x.name,x.expires_at,tr(!x.expires_at?'Pending':x.revoked?'Revoked':x.paused?'Suspended':Date.parse(x.expires_at)<=Date.now()?'Expired':'Active')]))+'<p>'+(ms?'Satu kejohanan bagi setiap akaun penganjur. Kawalan lesen di bawah.':'One tournament per organizer account. Licence controls below.')+'</p>'+button('backup','Snapshot operations')+button('restore','Restore operations')+button('json','Export tournament JSON')+grid(['Date','Actor','Action'],ops.audit.map(r=>[r.created_at,tr(r.actor),auditLabel(r.action)]))
 desk.innerHTML=h
 if(demoMode&&!ops.champion&&current===8)desk.querySelector('option[value=Champion]').textContent=tr('Finalists')
 desk.dataset.page=current
 if($('displays')){
 const forecast=()=>{
 const requests=Math.min(10000,Math.max(1,Math.round(+$('displays').value)||1))*320
 $('forecast').textContent=(ms?'Anggaran 8 jam, sela 90 saat · ':'8h estimate at 90s · ')+requests.toLocaleString()+(ms?' permintaan · ':' requests · ')+(requests*ops.usage.rows).toLocaleString()+(ms?' baris dibaca':' rows read')
 }
 $('displays').oninput=forecast;forecast()
 }
 if(demoMode)desk.querySelectorAll('form button,form input,form select').forEach(b=>b.disabled=true)
 if($('qr')&&globalThis.qrcode){const q=qrcode(0,'M');q.addData(link(current===7));q.make();$('qr').innerHTML=q.createImgTag(5,20);$('qr').firstChild.style.maxHeight='none'}
 if(current===5){
 const search=desk.querySelector('[name=search]')
 const roster=()=>{
 const events=all.flatMap(m=>m.events)
 $('roster').innerHTML=players.filter(p=>(p.name+' '+p.jersey+' '+teamName(p.team_id)).toLowerCase().includes(filter.toLowerCase())).map(p=>{
 const info=ops.profiles[p.id]||{},stats=['goal','assist','yellow','red'].map(k=>tr(k)+' '+events.filter(e=>e.player===p.id&&e.type===k).length).join(' · ')
 return '<article><b>'+esc(teamName(p.team_id))+' / #'+p.jersey+' '+esc(p.name)+'</b> '+esc(p.position)+'<p>'+stats+'</p>'+(demoMode?['eligible','present','suspended'].filter(k=>info[k]).map(tr).join(' · '):panel('profile',field('player','',p.id,'hidden')+tick('eligible',info.eligible)+tick('present',info.present)+tick('suspended',info.suspended)))+'</article>'
 }).join('')||tr('No players');if(demoMode)$('roster').querySelectorAll('form input,form button').forEach(b=>b.disabled=true);translateDesk()
 }
 search.oninput=()=>{filter=search.value;roster()};roster()
 }
 if(current===4&&all[matchIndex]){
 const m=all[matchIndex],lineup=m.events.filter(e=>e.type==='lineup')
 desk.insertAdjacentHTML('beforeend','<h3>Team sheet</h3>'+grid(['Team','Jersey',...(ref?[]:['Player'])],lineup.map(e=>[teamName(e.team),e.jersey,...(ref?[]:[players.find(p=>p.id===e.player)?.name])])))
 }
 translateDesk()
 const picker=desk.querySelector('[name=fixture]')
 if(picker)picker.onchange=()=>{matchIndex=+picker.value;renderDesk()}
 on('print',()=>window.print())
 on('reload',sync)
 on('bulk',()=>{desk.innerHTML=ts.map(t1=>certificate(t,{title:'Participation',recipient:t1.name})).join('')+button('print',tr('Print / PDF'));on('print',()=>window.print())})
 on('private',()=>write('unpublish',{}))
 on('backup',()=>confirm(tr('Replace previous operations snapshot?'))&&write('backup',{}))
 on('restore',()=>confirm(tr('Replace current operations with the last snapshot and unpublish?'))&&write('restore',{}))
 on('json',()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({t,teams,players,ops})],{type:'application/json'}));a.download='private-tournament.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)})
 on('fixtureFile',()=>report([['Stage','MYT','Pitch','Home','Score','Away','Status'],...fixtureRows(all,teams)],'fixtures'))
 for(const k of ['cash','cashcsv'])on(k,()=>report([['Entry','Date','Kind','Team','Sen','Description','Reverses'],...ops.ledger.map((e,i)=>[i+1,e.date,tr(e.kind),teamName(e.team),e.amount,e.note,e.reverses==null?'':e.reverses+1]),[],['Team','Paid (sen)','Due (sen)'],...finance(ops.ledger,ts,s.fee).balances],'finance',k==='cashcsv'?'csv':'xlsx'))
 if(current===8){
 const paint=()=>{
 const kind=desk.querySelector('[name=graphic]').value,start=(+desk.querySelector('[name=page]').value-1)*10
 const rows={Announcement:[s.news],Fixtures:fixtureRows(all,teams).map(r=>r.slice(0,6).join('  ')),Results:all.filter(m=>m.status==='approved').map(m=>teamName(m.a)+'   '+score(m)+'   '+teamName(m.b)),Standings:ops.tables.flatMap((g,i)=>g.map(r=>String.fromCharCode(65+i)+'    '+teamName(r.id)+'    '+r.pts+' '+tr('Pts')+'    '+tr('GD')+' '+r.gd)),Knockout:fixtureRows(all.filter(m=>m.round),teams).map(r=>r.slice(0,6).join('  ')),Awards:ops.awards.map(a=>tr(a.title)+' · '+a.recipient),Champion:ops.schedule?.winners?.Cup?Object.entries(ops.schedule.winners).map(([k,t])=>k+'   '+teamName(t)):ops.schedule?.champion?[teamName(ops.schedule.champion)]:demoMode?all.filter(m=>m.round===2&&!m.third).map(m=>m.cup+'   '+teamName(m.a)+'  '+score(m)+'  '+teamName(m.b)):[],Sponsor:[s.sponsor]}[kind].slice(start,start+10)
 const canvas=$('preview')
 canvas.hidden=!rows[0]||start<0
 $('poster').disabled=canvas.hidden
 $('previewStatus').textContent=canvas.hidden?(ms?'Tiada grafik pada halaman ini. Semak pilihan dan nombor halaman.':'No graphic on this page. Check the graphic and page number.'):''
 if(canvas.hidden)return
 const {panel,accent}=palette(s)
 const ctx=canvas.getContext('2d')
 ctx.fillStyle=panel;ctx.fillRect(0,0,1200,1200)
 const label=(v,x,y,size,color='white',width=1056,weight=650)=>{
  ctx.font=weight+' '+size+'px system-ui'
  ctx.fillStyle=color;ctx.fillText(String(v),x,y,width)
 }
 ctx.save();ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.globalAlpha=.18;ctx.translate(1000,92);ctx.rotate(-.27)
 ctx.strokeRect(-288,-161,576,322);ctx.beginPath();ctx.arc(0,0,69,0,2*Math.PI);ctx.moveTo(0,-161);ctx.lineTo(0,161);ctx.stroke();ctx.restore()
 ctx.fillStyle=accent;ctx.fillRect(68,59,60,8)
 label((demoMode?'DEMO   /   ':'')+t.category,149,75,24,accent)
 label(t.name,68,148,44)
 label((demoMode&&!ops.champion&&kind==='Champion'?tr('Finalists'):tr(kind)).toUpperCase(),64,257,86,accent)
 if(rows.length===1&&['Announcement','Champion','Sponsor'].includes(kind)){
  const tokens=String(rows[0]).trim().split(/\s+/)
  let lines=[],size=85
  do{
   lines=[''];ctx.font='750 '+size+'px system-ui'
   for(const word of tokens){
    let i=lines.length-1
    if(lines[i]&&ctx.measureText(lines[i]+' '+word).width>1050)lines.push(word)
    else lines[i]=(lines[i]+' '+word).trim()
   }
   if(lines.length*size*1.24<=685||size<=24)break
   size-=3
  }while(true)
  lines.forEach((line,i)=>label(line,68,670+(i-(lines.length-1)/2)*size*1.24,size,'white',1060,750))
 }else rows.forEach((r,i)=>{
  const y=308+i*74
  ctx.fillStyle=i%2?'#ffffff08':'#ffffff16';ctx.fillRect(64,y,1072,68)
  label(String(start+i+1).padStart(2,'0'),88,y+44,23,accent,54)
  label(r,156,y+45,32,'white',950,550)
 })
 ctx.fillStyle=accent;ctx.fillRect(68,1080,1064,3)
 label(s.sponsor||t.category,68,1142,31,accent,906)
 label(String(1+start/10).padStart(2,'0'),1060,1142,26)
 }
 desk.querySelector('[name=graphic]').onchange=()=>{desk.querySelector('[name=page]').value=1;paint()}
 desk.querySelector('[name=page]').oninput=paint
 paint()
 on('poster',()=>{
 const kind=desk.querySelector('[name=graphic]').value,canvas=$('preview')
 const a=document.createElement('a');a.download=(demoMode&&!ops.champion&&kind==='Champion'?tr('Finalists'):kind)+'.png';a.href=canvas.toDataURL();a.click()
 })
 }
}
function certificate(t,a){return '<article class="cert">'+brand(t===ops?t.settings:ops.settings)+'<small>'+(demoMode?'DEMO • ':'')+esc(t.name)+'</small><h1>'+esc(tr(a.title))+'</h1><p>'+(ms?'Dianugerahkan kepada':'Awarded to')+'</p><h2>'+esc(a.recipient)+'</h2><p>'+esc(t.category)+' · '+esc(ops.settings.sponsor)+'</p></article>'}
function report(rows,name,ext='xlsx'){
 rows[0]=rows[0].map(tr)
 if(name==='finance'){const ix=rows.findIndex(r=>!r.length);if(ix>0)rows[ix+1]=rows[ix+1].map(tr)}
 const book=XLSX.utils.book_new()
 XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows.map(r=>r.map(v=>ext==='csv'&&typeof v==='string'&&/^\s*[+@=-]/.test(v)?"'"+v:v))),name)
 XLSX.writeFile(book,name+'.'+ext)
}
desk.onsubmit=run(async e=>{
 const action=e.target.dataset.action,b=form(e),t=currentTournament()
 for(const el of e.target.elements){
 if(el.type==='number')b[el.name]=el.valueAsNumber
 if(el.type==='checkbox')b[el.name]=el.checked
 if(el.type==='datetime-local'&&el.value)b[el.name]=new Date(el.value).toISOString()
 }
 if(action==='settings'){
 if(b.published&&!ops.settings.published&&!confirm(tr('Publish approved team names, scores, jersey rankings and public information?')))return
 return write(action,{name:t.name,category:t.category,...ops.settings,...b})
 }
 if(action==='reverse'){
  if(!confirm(ms?'Rekodkan pembalikan tanpa memadam catatan asal?':'Record a reversal and keep the original entry?'))return
  return write('reverse',{entry:Number(b.entry),reason:b.reason})
 }
 if(action==='generate'){
 b.seeds=b.order.split(',').map(n=>approved()[Number(n)-1]?.id)
 if(ops.schedule&&!(b.confirm=confirm(tr('Replace unplayed schedule?'))))return
 }
 const m=games()[matchIndex]
 if(action==='result'&&b.status==='approved'&&!confirm(tr('Approve score? Later unplayed rounds may be regenerated.')))return
 await write(action,{...b,i:m?.i??matchIndex})
})
setInterval(()=>{const m=games()[matchIndex];if(!demoMode&&$('timer')&&m?.since&&['first','second'].includes(m.status)){const seconds=Math.max(0,Math.floor((Date.now()-m.since)/1000));$('timer').textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')}},1000)
function language(){
 document.documentElement.lang=ms?'ms':'en'
 document.title=ms?'Football Tournament Pro · Pengurusan':'Football Tournament Pro · Management'
 $('logout').textContent=ms?'Log keluar':'Sign out'
 for(const el of document.querySelectorAll('[data-en]'))el.textContent=ms?el.dataset.ms:el.dataset.en
 for(const el of document.querySelectorAll('[data-label]'))el.setAttribute('aria-label',tr(el.dataset.label))
 $('kind').setAttribute('aria-label',ms?'Jenis import':'Import type')
 $('file').setAttribute('aria-label',ms?'Fail pendaftaran':'Registration file')
 $('lang').textContent=ms?'English':'Bahasa Melayu'
 for(const a of document.querySelectorAll('#brand a'))a.search=ms?'?demo&lang=ms':'?demo'
 $('loginLang').textContent=ms?'English':'Bahasa Melayu'
 msg('')
}
language()
$('loginLang').onclick=()=>{ms=!ms;language()}
$('lang').onclick=()=>{ms=!ms;language();if(demoMode){const url=new URL(location.href);url.searchParams.set('lang',ms?'ms':'en');history.replaceState(null,'',url);const previous=matchIndex;initDemo(previous)}else renderDesk()}
$('switcher').onchange=run(async()=>{$('tournament').value=$('switcher').value;matchIndex=0;await refresh()})
if(!demoMode){
 if(location.origin!==base)location.replace(base+'/app/')
 else $('login').hidden=false
}
if(demoMode)initDemo()
function initDemo(previous){
 ops=demo(ms,finalView);teams=ops.teams;players=ops.players;role='super_admin'
 matchIndex=previous??ops.focus??0
 document.body.classList.add('sales')
 $('login').hidden=$('logout').hidden=true;$('app').hidden=false
 sections.slice(2).forEach(el=>el.querySelectorAll('button,input,select').forEach(b=>b.disabled=true))
 table($('teams'),teams,['name','manager','status']);table($('players'),players.map(p=>({...p,team:teamName(p.team_id)})),['team','name','jersey','position'])
 renderDesk()
}

window.addEventListener('beforeprint',()=>{
 const certificates=desk.querySelectorAll('.cert')
 if(!certificates.length||$('certificatePrint'))return
 const pages=document.createElement('div')
 pages.id='certificatePrint'
 pages.append(...Array.from(certificates,c=>c.cloneNode(true)))
 document.body.append(pages)
})
window.addEventListener('afterprint',()=>$('certificatePrint')?.remove())
