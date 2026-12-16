const origin="https://shafandi84-arch.github.io";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"Authorization, Content-Type","Access-Control-Allow-Methods":"GET, POST, OPTIONS","Cache-Control":"no-store"};
const reply=(data,status=200)=>Response.json(data,{status,headers});
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const clean=(v,max=120)=>{if(typeof v!=="string"||!v.trim()||v.trim().length>max)fail(400,"Invalid text");return v.trim();};
async function digest(s){return new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));}
async function admin(req,env){if(!env.ADMIN_TOKEN||env.ADMIN_TOKEN.length<32)fail(503,"Admin authentication not configured");const a=await digest(req.headers.get("Authorization")||"");const b=await digest("Bearer "+env.ADMIN_TOKEN);if(!crypto.subtle.timingSafeEqual(a,b))fail(401,"Unauthorized");}
async function active(db,id){const row=await db.prepare("SELECT tournament_id FROM tournament_licences WHERE tournament_id=? AND revoked=0 AND expires_at> ?").bind(id,new Date().toISOString()).first();if(!row)fail(403,"Licence expired or inactive");}
export default {async fetch(req,env){
try{
const path=new URL(req.url).pathname;
if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
if(path==="/"&&req.method==="GET"){await env.DB.prepare("SELECT 1 AS ok").first();return reply({status:"online",application:"Football Tournament Pro",version:"2.2",database:"connected"});}
const db=env.DB;
await db.prepare("CREATE TABLE IF NOT EXISTS admin_sessions (token_hash TEXT PRIMARY KEY, expires_at TEXT NOT NULL)").run();
const hash=async s=>Array.from(await digest(s),x=>x.toString(16).padStart(2,"0")).join("");
if(path==="/admin/login"&&req.method==="POST"){
await admin(req,env);
const token=crypto.randomUUID()+crypto.randomUUID();
await db.batch([db.prepare("DELETE FROM admin_sessions WHERE expires_at<=?").bind(new Date().toISOString()),db.prepare("INSERT INTO admin_sessions VALUES (?,?)").bind(await hash(token),new Date(Date.now()+3600000).toISOString())]);
return reply({token,expires_in:3600});
}
const token=(req.headers.get("Authorization")||"").replace(/^Bearer /,"");
const session=token.length===72&&await db.prepare("SELECT token_hash FROM admin_sessions WHERE token_hash=? AND expires_at>?").bind(await hash(token),new Date().toISOString()).first();
if(!session)fail(401,"Login required");
if(path==="/admin/logout"&&req.method==="POST"){await db.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await hash(token)).run();return reply({ok:true});}

await db.prepare("CREATE TABLE IF NOT EXISTS tournament_licences (tournament_id TEXT PRIMARY KEY REFERENCES tournaments(id), expires_at TEXT NOT NULL, revoked INTEGER NOT NULL DEFAULT 0 CHECK(revoked IN (0,1)))").run();
const method=req.method;
if(method==="GET"&&path==="/admin/tournaments")return reply((await db.prepare("SELECT t.*,l.expires_at,l.revoked FROM tournaments t LEFT JOIN tournament_licences l ON l.tournament_id=t.id ORDER BY t.name").all()).results);
if(method==="POST"){
if(!req.headers.get("Content-Type")?.includes("application/json"))fail(415,"JSON required");
const raw=await req.text();if(raw.length>65536)fail(413,"Request too large");
let b;try{b=JSON.parse(raw);}catch{fail(400,"Invalid JSON");}if(!b||typeof b!=="object"||Array.isArray(b))fail(400,"Invalid body");
const audit=(id,action)=>db.prepare("INSERT INTO audit_log(tournament_id,actor,action) VALUES (?,'admin',?)").bind(id,action);
if(path==="/admin/tournaments"){const id=crypto.randomUUID();const format=b.format||"group_knockout";if(!["league","knockout","group_knockout"].includes(format))fail(400,"Invalid format");await db.batch([db.prepare("INSERT INTO tournaments(id,name,category,format) VALUES (?,?,?,?)").bind(id,clean(b.name),clean(b.category),format),audit(id,"tournament_created")]);return reply({id},201);}
const m=path.match(/^\/admin\/tournaments\/([a-zA-Z0-9-]+)\/(licence|teams|players|import|approval)$/);
if(!m)fail(404,"Not found");const [,id,action]=m;
if(!await db.prepare("SELECT id FROM tournaments WHERE id=?").bind(id).first())fail(404,"Tournament not found");
if(action==="licence"){const expiry=new Date(b.expires_at);if(!Number.isFinite(expiry.getTime())||typeof b.revoked!=="boolean")fail(400,"Invalid licence");await db.batch([db.prepare("INSERT INTO tournament_licences(tournament_id,expires_at,revoked) VALUES (?,?,?) ON CONFLICT(tournament_id) DO UPDATE SET expires_at=excluded.expires_at,revoked=excluded.revoked").bind(id,expiry.toISOString(),Number(b.revoked)),audit(id,"licence_updated")]);return reply({ok:true});}
await active(db,id);
if(action==="approval"){if(!["approved","pending","rejected"].includes(b.status))fail(400,"Invalid status");const result=await db.batch([db.prepare("UPDATE teams SET status=? WHERE id=? AND tournament_id=?").bind(b.status,b.team_id,id),audit(id,"team_status_updated")]);return reply({updated:result[0].meta.changes});}
if(action==="import"){
if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>50)fail(400,"Import requires 1–50 rows");
const statements=[];
for(const row of b.rows){
if(!row||typeof row!=="object")fail(400,"Invalid row");
if(b.kind==="teams"){statements.push(db.prepare("INSERT INTO teams(id,tournament_id,name,manager) VALUES (?,?,?,?)").bind(crypto.randomUUID(),id,clean(row.name),row.manager?clean(row.manager):null));}
else if(b.kind==="players"){const team=await db.prepare("SELECT id FROM teams WHERE tournament_id=? AND name=?").bind(id,clean(row.team)).first();if(!team)fail(400,"Unknown team");const jersey=Number(row.jersey);if(row.jersey===""||row.jersey==null||!Number.isInteger(jersey)||jersey<0||jersey>999)fail(400,"Invalid jersey");statements.push(db.prepare("INSERT INTO players(id,team_id,name,jersey,position) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(),team.id,clean(row.name),jersey,row.position?clean(row.position):null));}
else fail(400,"Invalid import kind");
}
await db.batch([...statements,audit(id,"registration_import")]);return reply({imported:b.rows.length},201);
}
const newId=crypto.randomUUID();
if(action==="teams"){await db.batch([db.prepare("INSERT INTO teams(id,tournament_id,name,manager) VALUES (?,?,?,?)").bind(newId,id,clean(b.name),b.manager?clean(b.manager):null),audit(id,"team_created")]);}
else{if(!Number.isInteger(b.jersey)||b.jersey<0||b.jersey>999)fail(400,"Invalid jersey");const team=await db.prepare("SELECT id FROM teams WHERE id=? AND tournament_id=?").bind(b.team_id,id).first();if(!team)fail(404,"Team not found");await db.batch([db.prepare("INSERT INTO players(id,team_id,name,jersey,position) VALUES (?,?,?,?,?)").bind(newId,team.id,clean(b.name),b.jersey,b.position?clean(b.position):null),audit(id,"player_created")]);}
return reply({id:newId},201);
}
const m=path.match(/^\/admin\/tournaments\/([a-zA-Z0-9-]+)\/(teams|players)$/);
if(method==="GET"&&m){const sql=m[2]==="teams"?"SELECT * FROM teams WHERE tournament_id=? ORDER BY name":"SELECT p.* FROM players p JOIN teams t ON t.id=p.team_id WHERE t.tournament_id=? ORDER BY p.name";return reply((await db.prepare(sql).bind(m[1]).all()).results);}
return reply({error:"Not found"},404);
}catch(e){return reply({error:e.status?e.message:/UNIQUE constraint/i.test(e.message)?"Duplicate registration":"Request failed"},e.status||(/UNIQUE constraint/i.test(e.message)?409:500));}
}};
