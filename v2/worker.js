import {draw as makeSchedule,move,result,standings,check,integer} from './engine.mjs'
const origin="https://shafandi84-arch.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Cache-Control":"no-store"};
const reply=(data,status=200)=>Response.json(data,{status,headers});
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const clean=(v,max=120)=>{if(typeof v!=="string"||!v.trim()||v.trim().length>max)fail(400,"Invalid text");return v.trim();};
async function digest(s){return new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));}
async function admin(req,env){if(!env.ADMIN_TOKEN||env.ADMIN_TOKEN.length<32)fail(503,"Admin authentication not configured");const a=await digest(req.headers.get("Authorization")||"");const b=await digest("Bearer "+env.ADMIN_TOKEN);if(!crypto.subtle.timingSafeEqual(a,b))fail(401,"Unauthorized");}
async function active(db,id){const row=await db.prepare("SELECT tournament_id FROM tournament_licences WHERE tournament_id=? AND revoked=0 AND tournament_id NOT IN (SELECT id FROM licence_holds) AND expires_at> ?").bind(id,new Date().toISOString()).first();if(!row)fail(403,"Licence expired or inactive");}
export default {async fetch(req,env){
try{
const path=new URL(req.url).pathname;
if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
if(req.method==='GET'&&path.startsWith('/app/')){
 const asset=await env.ASSETS.fetch(req)
 const response=new Response(asset.body,asset)
 response.headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; img-src https: data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
 response.headers.set('Referrer-Policy','no-referrer')
 response.headers.set('X-Content-Type-Options','nosniff')
 return response
}
if(req.method==="GET"&&["/qrcode.js","/xlsx.full.min.js","/SheetJS-LICENSE.txt"].includes(path))return env.ASSETS.fetch(req);
if(path==="/"&&req.method==="GET"){await env.DB.prepare("SELECT 1 AS ok").first();return reply({status:"online",application:"Football Tournament Pro",version:"3.0",release:"1.0",commit:env.RELEASE,database:"connected"});}
const db=env.DB;
const pub=path.match(/^\/public\/([a-zA-Z0-9-]+)$/)
if(pub&&req.method==='GET'){
 try{return await operations(pub[1],true)}
 catch(e){if(/no such table: operations/.test(e.message))fail(404,'Private tournament');throw e}
}
await db.batch([
db.prepare("CREATE TABLE IF NOT EXISTS operations(id TEXT PRIMARY KEY REFERENCES tournaments(id),version INTEGER NOT NULL CHECK(version>0),data TEXT NOT NULL)"),
db.prepare("CREATE TABLE IF NOT EXISTS snapshots(id TEXT PRIMARY KEY REFERENCES tournaments(id),version INTEGER NOT NULL,data TEXT NOT NULL)"),
db.prepare("CREATE TABLE IF NOT EXISTS licence_holds(id TEXT PRIMARY KEY REFERENCES tournaments(id))"),
db.prepare("CREATE TABLE IF NOT EXISTS suspended(id TEXT PRIMARY KEY)"),
db.prepare("CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL, tournament_id TEXT REFERENCES tournaments(id), team_id TEXT REFERENCES teams(id))"),
db.prepare("CREATE TABLE IF NOT EXISTS login_limits (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, until_ms INTEGER NOT NULL)"),
db.prepare("CREATE TABLE IF NOT EXISTS account_sessions (token_hash TEXT PRIMARY KEY, account_id TEXT, expires_at TEXT NOT NULL)")]);
const hex=a=>Array.from(a,x=>x.toString(16).padStart(2,"0")).join("");
const hash=async s=>hex(await digest(s));
async function passwordHash(password,salt){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);return hex(new Uint8Array(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:new TextEncoder().encode(salt),iterations:100000},key,256)));}
async function body(){const raw=await req.text();if(raw.length>65536)fail(413,"Request too large");try{const b=JSON.parse(raw);if(!b||typeof b!=="object"||Array.isArray(b))throw Error();return b}catch{fail(400,"Invalid JSON");}}
async function operations(id,publicOnly=false){
 if(!publicOnly)scope(id)
 const reads=await db.batch([
  db.prepare('SELECT name,category FROM tournaments WHERE id=?').bind(id),
  db.prepare('SELECT version,data FROM operations WHERE id=?').bind(id),
  db.prepare("SELECT id,name FROM teams WHERE tournament_id=? AND status='approved' ORDER BY name").bind(id)
 ])
 const row=reads[0].results[0],record=reads[1].results[0]
 if(!row)fail(404,publicOnly?'Private tournament':'Unknown tournament')
 const version=record?.version||0
 let data=record?JSON.parse(record.data):{settings:{status:'draft',fee:0},ledger:[],profiles:{},awards:[]}
 const teams=reads[2].results
 const s=data.schedule,settings=data.settings
 if(publicOnly){
  if(!settings.published)fail(404,'Private tournament')
  const games=(s?.matches||[]).map(({a,b,g,round,cup,third,time,pitch,status,x,y,pa,pb,walk,since})=>({a,b,g,round,cup,third,time,pitch,status,...(['first','half','second','approved'].includes(status)?{x,y,pa,pb,walk,since}:{})}))
  const {venue,rules,news,sponsor,primary,secondary,logo,banner,partner,contact,organizer}=settings
  const leaders={}
  for(const m of s?.matches||[])if(m.status==='approved')for(const e of m.events)if(e.type==='goal'){
   const k=e.team+' #'+e.jersey
   leaders[k]??={team:e.team,jersey:e.jersey,goals:0};leaders[k].goals++
  }
  return reply({name:row.name,category:row.category,teams,settings:{venue,rules,news,sponsor,primary,secondary,logo,banner,partner,contact,organizer},matches:games,tables:s?standings(s):[],champion:s?.champion,winners:s?.winners,byes:s?.byes,leaders:Object.values(leaders).sort((a,b)=>b.goals-a.goals)})
 }
 const ref=role==='referee'
 if(!ref&&!superAdmin&&role!=='organizer')fail(403,'Staff only')
 if(req.method==='GET'){
  if(ref)return reply({version,teams:teams.filter(t=>s?.matches.some(m=>m.ref===session.account_id&&[m.a,m.b].includes(t.id))),matches:(s?.matches||[]).map((m,i)=>({...m,i})).filter(m=>m.ref===session.account_id)})
  const refs=(await db.prepare("SELECT id,username FROM accounts WHERE role='referee' AND tournament_id=?").bind(id).all()).results
  const usage=superAdmin?{chars:record?.data.length||0,limit:350000,rows:reads.every(r=>Number.isFinite(r.meta?.rows_read))?reads.reduce((n,r)=>n+r.meta.rows_read,0):null}:undefined
  return reply({version,...data,usage,refs,tables:s?standings(s):[],audit:superAdmin?(await db.prepare('SELECT * FROM audit_log WHERE tournament_id=? ORDER BY id DESC LIMIT 100').bind(id).all()).results:[]})
 }
 if(req.method!=='POST')fail(405,'POST required')
 const b=await body()
 if(b.action!=='unpublish')await active(db,id)
 const a=b.action,m=integer(b.i,0,999)?s?.matches[b.i]:null
 if(version!==b.version)fail(409,'Changed by another user. Refresh first.')
 if(ref&&(!m||m.ref!==session.account_id||!['result','event'].includes(a)))fail(403,'Unassigned match')
 if(settings.status==='archived'&&!['settings','backup','unpublish'].includes(a))fail(403,'Archived')
 const batch=[]
 if(a==='unpublish'){
 settings.published=false
 }else if(a==='settings'){
  check(['draft','open','live','closed','archived'].includes(b.status)&&integer(b.fee,0,100000000))
  check(!b.deadline||Number.isFinite(Date.parse(b.deadline)))
  for(const k of ['venue','rules','news','sponsor','primary','secondary','logo','banner','partner','contact','organizer'])settings[k]=b[k]?clean(b[k],500):''
  for(const k of ['logo','banner','partner','organizer'])check(!settings[k]||/^https:\/\//.test(settings[k]),'HTTPS images only')
  Object.assign(settings,{status:b.status,fee:b.fee,published:b.published===true,deadline:b.deadline?new Date(b.deadline).toISOString():null})
  batch.push(db.prepare('UPDATE tournaments SET name=?,category=? WHERE id=?').bind(clean(b.name),clean(b.category),id))
 }else if(a==='generate'){
  check(!s||b.confirm===true&&s.matches.every(x=>x.status==='scheduled'&&!x.events.length),'Schedule locked')
  check(['ranked_cups','group_knockout','groups','league','knockout','Cup','Plate','Bowl','Shield'].includes(b.format)&&integer(b.win)&&integer(b.draw))
  let ids=teams.map(t=>t.id)
  if(b.seeds?.length){check(Array.isArray(b.seeds)&&b.seeds.length===ids.length&&b.seeds.every(t=>ids.includes(t)));ids=b.seeds}
  const {duration,rest,pitches,count,win,draw,format}=b
  data.schedule=makeSchedule(ids,{duration,rest,pitches,count,win,draw,format,start:new Date(Date.parse(b.start)||0).toISOString(),tie:b.tie==='wins'?'wins':'gd',random:b.random===true,third:b.third===true})
  check(Date.parse(b.start)>0)
  batch.push(db.prepare('UPDATE tournaments SET format=?,win_points=?,draw_points=? WHERE id=?').bind(format,win,draw,id))
 }else if(a==='result')result(s,m,b,ref)
 else if(a==='assign'){
  check(m&&await db.prepare("SELECT id FROM accounts WHERE id=? AND tournament_id=? AND role='referee'").bind(clean(b.ref),id).first())
  m.ref=b.ref
 }else if(a==='move')move(s,m,Date.parse(b.time),b.pitch)
 else if(a==='profile'||a==='event'){
  const player=ref?await db.prepare("SELECT id,team_id,jersey FROM players WHERE team_id=? AND jersey=?").bind(clean(b.team),b.jersey).first():await db.prepare('SELECT p.id,p.team_id,p.jersey FROM players p JOIN teams t ON p.team_id=t.id WHERE p.id=? AND t.tournament_id=?').bind(clean(b.player),id).first()
  check(player,'Player not found')
  if(a==='profile')data.profiles[player.id]={eligible:b.eligible===true,present:b.present===true,suspended:b.suspended===true}
  else{
   check(m&&[m.a,m.b].includes(player.team_id)&&!['approved','submitted','cancelled'].includes(m.status)&&['goal','assist','yellow','red','lineup'].includes(b.type)&&integer(b.minute,0,240))
   const p=data.profiles[player.id]
   check(p?.eligible&&p.present&&!p.suspended,'Player unavailable')
   if(b.type==='lineup')check(!m.events.some(e=>e.player===player.id&&e.type==='lineup'),'Already on team sheet')
   m.events.push({player:player.id,jersey:player.jersey,team:player.team_id,type:b.type,minute:b.minute})
  }
 }else if(a==='payment'){
  check(['fee','expense','sponsorship','income'].includes(b.kind)&&integer(b.amount,1,100000000)&& (b.kind!=='fee'||teams.some(t=>t.id===b.team)))
  data.ledger.push({kind:b.kind,team:b.kind==='fee'?b.team:null,amount:b.amount,note:clean(b.note),date:new Date().toISOString()})
 }else if(a==='reverse'){
  check(integer(b.entry,0,data.ledger.length-1),'Invalid transaction')
  const item=data.ledger[b.entry]
  check(item.amount>0&&!data.ledger.some(r=>r.reverses===b.entry),'Transaction already reversed')
  data.ledger.push({kind:item.kind,team:item.team,amount:-item.amount,reverses:b.entry,note:clean(b.reason),date:new Date().toISOString()})
 }else if(a==='award')data.awards.push({title:clean(b.title),recipient:clean(b.recipient)})
 else if(a==='backup'||a==='restore'){
  if(!superAdmin)fail(403,'Super Admin only')
  if(a==='backup')batch.push(db.prepare('INSERT INTO snapshots(id,version,data) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET version=excluded.version,data=excluded.data').bind(id,version,JSON.stringify(data)))
  else{
   const snap=await db.prepare('SELECT data FROM snapshots WHERE id=?').bind(id).first()
   check(snap,'No snapshot')
   data=JSON.parse(snap.data);data.settings.published=false
  }
 }else fail(400,'Unknown operation')
 const raw=JSON.stringify(data)
 check(raw.length<350000,'Tournament operations storage cap')
 batch.unshift(db.prepare('INSERT INTO operations(id,version,data) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET version=CASE WHEN version=? THEN excluded.version ELSE -1 END,data=excluded.data').bind(id,version+1,raw,version))
 batch.push(db.prepare('INSERT INTO audit_log(tournament_id,actor,action) VALUES (?,?,?)').bind(id,session.account_id||'super_admin',a+(a==='reverse'?' entry '+(b.entry+1):m?' #'+b.i:'')+(a==='result'?' '+m.status+' '+m.x+'-'+m.y:'')))
 await db.batch(batch)
 return reply({version:version+1})
}


if(path==="/admin/login"&&req.method==="POST"){
let account=null;
const ipkey=await hash("login:"+ (req.headers.get("CF-Connecting-IP")||"unknown"));const now=Date.now();
const limit=await db.prepare("INSERT INTO login_limits VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN until_ms<=? THEN 1 ELSE attempts+1 END, until_ms=CASE WHEN until_ms<=? THEN excluded.until_ms ELSE until_ms END RETURNING attempts").bind(ipkey,now+900000,now,now).first();if(limit.attempts>10)fail(429,"Too many login attempts; retry in 15 minutes");
if(req.headers.get("Authorization"))await admin(req,env);
else{const b=await body();if(typeof b.password!=="string"||b.password.length>128)fail(401,"Invalid credentials");const username=clean(b.username,80).toLowerCase();const accountKey=await hash("account:"+username);const accountLimit=await db.prepare("INSERT INTO login_limits VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN until_ms<=? THEN 1 ELSE attempts+1 END, until_ms=CASE WHEN until_ms<=? THEN excluded.until_ms ELSE until_ms END RETURNING attempts").bind(accountKey,now+900000,now,now).first();if(accountLimit.attempts>10)fail(429,"Too many account login attempts");account=await db.prepare("SELECT * FROM accounts WHERE username=? AND id NOT IN (SELECT id FROM suspended)").bind(username).first();const computed=await passwordHash(b.password,account?.salt||"dummy-salt-for-invalid-user");if(!account||!crypto.subtle.timingSafeEqual(await digest(computed),await digest(account.password_hash)))fail(401,"Invalid credentials");await db.prepare("DELETE FROM login_limits WHERE key=?").bind(accountKey).run();}
await db.prepare("DELETE FROM login_limits WHERE key=?").bind(ipkey).run();
const token=crypto.randomUUID()+crypto.randomUUID();
await db.batch([db.prepare("DELETE FROM account_sessions WHERE expires_at<=?").bind(new Date().toISOString()),db.prepare("INSERT INTO account_sessions VALUES (?,?,?)").bind(await hash(token),account?.id||null,new Date(Date.now()+3600000).toISOString())]);
return reply({token,expires_in:3600,role:account?.role||"super_admin"});
}
const token=(req.headers.get("Authorization")||"").replace(/^Bearer /,"");
const session=token.length===72&&await db.prepare("SELECT s.account_id,a.role,a.tournament_id,a.team_id FROM account_sessions s LEFT JOIN accounts a ON a.id=s.account_id WHERE (s.account_id IS NULL OR s.account_id NOT IN (SELECT id FROM suspended)) AND s.token_hash=? AND s.expires_at>?").bind(await hash(token),new Date().toISOString()).first();
if(!session||(session.account_id&&!session.role))fail(401,"Login required");
const role=session.role||"super_admin",superAdmin=role==="super_admin";
const scope=id=>{if(!superAdmin&&session.tournament_id!==id)fail(403,"Tournament access denied");};
if(path==="/admin/logout"&&req.method==="POST"){await db.prepare("DELETE FROM account_sessions WHERE token_hash=?").bind(await hash(token)).run();return reply({ok:true});}
if(path==="/admin/accounts"&&req.method==="GET"){if(!superAdmin)fail(403,"Super Admin only");return reply((await db.prepare("SELECT id,username,role,tournament_id,team_id,id IN (SELECT id FROM suspended) AS disabled FROM accounts ORDER BY username").all()).results);}
if(path==='/admin/accounts/status'&&req.method==='POST'){
 if(!superAdmin)fail(403,'Super Admin only')
 const b=await body()
 check(typeof b.disabled==='boolean'&&clean(b.id)!==session.account_id&&await db.prepare("SELECT id FROM accounts WHERE id=? AND role!='super_admin'").bind(b.id).first())
 await db.batch([db.prepare(b.disabled?'INSERT OR IGNORE INTO suspended VALUES (?)':'DELETE FROM suspended WHERE id=?').bind(b.id),db.prepare('DELETE FROM account_sessions WHERE account_id=?').bind(b.id)])
 return reply({ok:true})
}
if(path==="/admin/accounts/revoke"&&req.method==="POST"){if(!superAdmin)fail(403,"Super Admin only");const b=await body();if(clean(b.id)===session.account_id)fail(400,'Cannot revoke your current account');await db.batch([db.prepare("DELETE FROM account_sessions WHERE account_id=?").bind(clean(b.id)),db.prepare("DELETE FROM accounts WHERE id=?").bind(b.id)]);return reply({ok:true});}
if(path==="/admin/accounts"&&req.method==="POST"){
if(!superAdmin)fail(403,"Super Admin only");const b=await body();
if(!["organizer","team_manager","referee","super_admin"].includes(b.role)||typeof b.password!=="string"||b.password.length<14||b.password.length>128)fail(400,"Invalid role or password (14–128 characters)");
const tid=b.role==="super_admin"?null:clean(b.tournament_id);let team=null;
if(tid&&!await db.prepare("SELECT id FROM tournaments WHERE id=?").bind(tid).first())fail(404,"Tournament not found");
if(b.role==="team_manager"&&b.team_id){team=clean(b.team_id);if(!await db.prepare("SELECT id FROM teams WHERE id=? AND tournament_id=?").bind(team,tid).first())fail(400,"Invalid team");}
const id=crypto.randomUUID(),salt=crypto.randomUUID();
await db.prepare("INSERT INTO accounts VALUES (?,?,?,?,?,?,?)").bind(id,clean(b.username,80).toLowerCase(),salt,await passwordHash(b.password,salt),b.role,tid,team).run();return reply({id},201);
}
await db.prepare("CREATE TABLE IF NOT EXISTS tournament_licences (tournament_id TEXT PRIMARY KEY REFERENCES tournaments(id), expires_at TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0 CHECK(revoked IN (0,1)))").run();
const op=path.match(/^\/admin\/tournaments\/([a-zA-Z0-9-]+)\/ops$/)
if(op)return await operations(op[1])
const method=req.method;
if(method==="GET"&&path==="/admin/tournaments"){const sql="SELECT t.*,l.expires_at,l.revoked,t.id IN (SELECT id FROM licence_holds) AS paused FROM tournaments t LEFT JOIN tournament_licences l ON l.tournament_id=t.id";return reply((await (superAdmin?db.prepare(sql+" ORDER BY t.name"):db.prepare(sql+" WHERE t.id=?").bind(session.tournament_id)).all()).results);}
if(method==="POST"){
if(!req.headers.get("Content-Type")?.includes("application/json"))fail(415,"JSON required");
const raw=await req.text();if(raw.length>65536)fail(413,"Request too large");
let b;try{b=JSON.parse(raw);}catch{fail(400,"Invalid JSON");}if(!b||typeof b!=="object"||Array.isArray(b))fail(400,"Invalid body");
const audit=(id,action)=>db.prepare("INSERT INTO audit_log(tournament_id,actor,action) VALUES (?,?,?)").bind(id,session.account_id||'super_admin',action);
if(path==="/admin/tournaments"){if(!superAdmin)fail(403,"Super Admin only");const id=crypto.randomUUID();const format=b.format||"group_knockout";if(!["league","knockout","group_knockout"].includes(format))fail(400,"Invalid format");await db.batch([db.prepare("INSERT INTO tournaments(id,name,category,format) VALUES (?,?,?,?)").bind(id,clean(b.name),clean(b.category),format),audit(id,"tournament_created")]);return reply({id},201);}
const m=path.match(/^\/admin\/tournaments\/([a-zA-Z0-9-]+)\/(licence|teams|players|import|approval|team_update|player_update|player_delete)$/);
if(!m)fail(404,"Not found");const [,id,action]=m;scope(id);if(!superAdmin&&role!=="organizer"&&!(role==="team_manager"&&((action==="teams"&&!session.team_id)||["players","import","team_update","player_update","player_delete"].includes(action))))fail(403,"Registration write denied");
if(!await db.prepare("SELECT id FROM tournaments WHERE id=?").bind(id).first())fail(404,"Tournament not found");
if(action==="licence"){if(!superAdmin)fail(403,"Super Admin only");if(b.paused!==undefined){
 check(typeof b.paused==='boolean')
 const licence=await db.prepare("SELECT revoked FROM tournament_licences WHERE tournament_id=?").bind(id).first()
 check(licence&&!licence.revoked,'Activate a licence first')
 await db.batch([db.prepare(b.paused?'INSERT OR IGNORE INTO licence_holds VALUES (?)':'DELETE FROM licence_holds WHERE id=?').bind(id),audit(id,b.paused?'licence_suspended':'licence_resumed')])
 return reply({ok:true})
}
const expiry=new Date(b.expires_at);if(!Number.isFinite(expiry.getTime())||typeof b.revoked!=="boolean")fail(400,"Invalid licence");await db.batch([db.prepare("INSERT INTO tournament_licences(tournament_id,expires_at,revoked) VALUES (?,?,?) ON CONFLICT(tournament_id) DO UPDATE SET expires_at=excluded.expires_at,revoked=excluded.revoked").bind(id,expiry.toISOString(),Number(b.revoked)),db.prepare("DELETE FROM licence_holds WHERE id=?").bind(id),audit(id,b.revoked?"licence_revoked":"licence_activated_until_"+expiry.toISOString())]);return reply({ok:true});}
await active(db,id);
const config=await db.prepare('SELECT data FROM operations WHERE id=?').bind(id).first()
if(config){
 const {settings,schedule}=JSON.parse(config.data)
 if(settings.status==='archived'||action!=='approval'&&(settings.status==='closed'||Date.parse(settings.deadline)<=Date.now()))fail(403,'Registration closed')
 if(schedule&&(action==='approval'||action==='team_update'||action==='player_delete'||action==='player_update'))fail(409,'Roster locked by schedule')
}
if(action==="team_update"){const tid=clean(b.team_id);if(role==="team_manager"&&tid!==session.team_id)fail(403,"Team access denied");const result=await db.batch([db.prepare("UPDATE teams SET name=?,manager=?,status=CASE WHEN ?='team_manager' THEN 'pending' ELSE status END WHERE id=? AND tournament_id=?").bind(clean(b.name),b.manager?clean(b.manager):null,role,tid,id),audit(id,"team_updated")]);return reply({updated:result[0].meta.changes});}
if(action==="player_update"||action==="player_delete"){const p=await db.prepare("SELECT p.id,p.team_id FROM players p JOIN teams t ON t.id=p.team_id WHERE p.id=? AND t.tournament_id=?").bind(clean(b.id),id).first();if(!p)fail(404,"Player not found");if(role==="team_manager"&&p.team_id!==session.team_id)fail(403,"Team access denied");let stmt;if(action==="player_delete")stmt=db.prepare("DELETE FROM players WHERE id=?").bind(p.id);else{if(!Number.isInteger(b.jersey)||b.jersey<0||b.jersey>999)fail(400,"Invalid jersey");stmt=db.prepare("UPDATE players SET name=?,jersey=?,position=? WHERE id=?").bind(clean(b.name),b.jersey,b.position?clean(b.position):null,p.id);}await db.batch([stmt,audit(id,action)]);return reply({ok:true});}
if(action==="approval"){if(!["approved","pending","rejected"].includes(b.status))fail(400,"Invalid status");const result=await db.batch([db.prepare("UPDATE teams SET status=? WHERE id=? AND tournament_id=?").bind(b.status,b.team_id,id),audit(id,"team_status_updated")]);return reply({updated:result[0].meta.changes});}
if(action==="import"){
if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>50)fail(400,"Import requires 1–50 rows");
const statements=[];
const names=b.kind==='players'?[...new Set(b.rows.map(r=>clean(r?.team)))]:[];
const teamMap=new Map();
if(names.length){
 const sql='SELECT id,name FROM teams WHERE tournament_id=? AND name IN ('+names.map(()=>'?').join(',')+')';
 for(const t of (await db.prepare(sql).bind(id,...names).all()).results)teamMap.set(t.name,t)
}
for(const [index,row] of b.rows.entries()){
if(!row||typeof row!=="object")fail(400,"Invalid row");
if(b.kind==="teams"){if(role==="team_manager")fail(403,"Team creation denied");statements.push(db.prepare("INSERT INTO teams(id,tournament_id,name,manager) VALUES (?,?,?,?)").bind(crypto.randomUUID(),id,clean(row.name),row.manager?clean(row.manager):null));}
else if(b.kind==="players"){const team=teamMap.get(clean(row.team));if(!team)fail(400,"Unknown team at batch row "+(index+1));if(role==="team_manager"&&team.id!==session.team_id)fail(403,"Team access denied");const jersey=Number(row.jersey);if(row.jersey===""||row.jersey==null||!Number.isInteger(jersey)||jersey<0||jersey>999)fail(400,"Invalid jersey");statements.push(db.prepare("INSERT INTO players(id,team_id,name,jersey,position) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(),team.id,clean(row.name),jersey,row.position?clean(row.position):null));}
else fail(400,"Invalid import kind");
}
await db.batch([...statements,audit(id,"registration_import")]);return reply({imported:b.rows.length},201);
}
const newId=crypto.randomUUID();
if(action==="teams"&&role==="team_manager"){
 const created=await db.batch([
 db.prepare("INSERT INTO teams(id,tournament_id,name,manager) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM accounts WHERE id=? AND tournament_id=? AND team_id IS NULL)").bind(newId,id,clean(b.name),b.manager?clean(b.manager):null,session.account_id,id),
 db.prepare("UPDATE accounts SET team_id=? WHERE id=? AND team_id IS NULL").bind(newId,session.account_id),audit(id,"manager_team_registration")])
 if(!created[0].meta.changes)fail(409,"Team already assigned")
 return reply({id:newId},201)
}
if(action==="teams"){await db.batch([db.prepare("INSERT INTO teams(id,tournament_id,name,manager) VALUES (?,?,?,?)").bind(newId,id,clean(b.name),b.manager?clean(b.manager):null),audit(id,"team_created")]);}
else{if(!Number.isInteger(b.jersey)||b.jersey<0||b.jersey>999)fail(400,"Invalid jersey");const team=await db.prepare("SELECT id FROM teams WHERE id=? AND tournament_id=?").bind(b.team_id,id).first();if(!team)fail(404,"Team not found");if(role==="team_manager"&&team.id!==session.team_id)fail(403,"Team access denied");await db.batch([db.prepare("INSERT INTO players(id,team_id,name,jersey,position) VALUES (?,?,?,?,?)").bind(newId,team.id,clean(b.name),b.jersey,b.position?clean(b.position):null),audit(id,"player_created")]);}
return reply({id:newId},201);
}
const m=path.match(/^\/admin\/tournaments\/([a-zA-Z0-9-]+)\/(teams|players)$/);
if(method==="GET"&&m){scope(m[1]);if(role==="referee")fail(403,"Registration access denied");if(role==="team_manager"&&!session.team_id)return reply([]);if(role==="team_manager"){const sql=m[2]==="teams"?"SELECT * FROM teams WHERE tournament_id=? AND id=?":"SELECT p.* FROM players p JOIN teams t ON t.id=p.team_id WHERE t.tournament_id=? AND t.id=?";return reply((await db.prepare(sql).bind(m[1],session.team_id).all()).results);}const sql=m[2]==="teams"?"SELECT * FROM teams WHERE tournament_id=? ORDER BY name":"SELECT p.* FROM players p JOIN teams t ON t.id=p.team_id WHERE t.tournament_id=? ORDER BY p.name";return reply((await db.prepare(sql).bind(m[1]).all()).results);}
return reply({error:"Not found"},404);
}catch(e){if(/CHECK constraint failed: version/i.test(e.message))return reply({error:'Another edit was saved first. Refresh before retrying.'},409);return reply({error:e.status?e.message:/UNIQUE constraint/i.test(e.message)?"Duplicate registration":"Request failed"},e.status||(/UNIQUE constraint/i.test(e.message)?409:500));}
}};
