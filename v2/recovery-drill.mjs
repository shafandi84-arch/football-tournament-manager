// Test-only. Both databases are ephemeral Miniflare instances using synthetic records.
import {Miniflare} from 'miniflare'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const tables=['tournaments','teams','players','matches','audit_log','operations','snapshots','licence_holds','suspended','accounts','login_limits','account_sessions','tournament_licences']
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex')
async function snapshot(db){
 const objects=(await db.prepare("SELECT type,name,sql FROM sqlite_master WHERE type IN ('table','index') AND sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND substr(name,1,1)!='_' ORDER BY name").all()).results
 assert.deepEqual(objects.filter(o=>o.type==='table').map(o=>o.name),[...tables].sort())
 const rows={}
 for(const name of tables)rows[name]=(await db.prepare('SELECT * FROM '+name+' ORDER BY rowid').all()).results
 return {objects,rows}
}

export async function drill(source,{path,secret,previous,other,referee}){
 const dump=await snapshot(source)
 const expected=digest(dump)
 const image=JSON.parse(JSON.stringify(dump))
 assert.equal(digest(image),expected)
 assert.ok(image.rows.account_sessions.length>0)
 const copy=new Miniflare({modules:true,scriptPath:'worker.js',compatibilityDate:'2025-01-01',d1Databases:['DB'],bindings:{ADMIN_TOKEN:secret}})
 try{
  const db=await copy.getD1Database('DB')
  for(const name of tables){
   await db.prepare(image.objects.find(o=>o.name===name).sql).run()
   const rows=image.rows[name]
   if(!rows.length)continue
   const columns=Object.keys(rows[0])
   const query='INSERT INTO '+name+' ('+columns.join(',')+') VALUES ('+columns.map(()=>'?').join(',')+')'
   for(let i=0;i<rows.length;i+=40)await db.batch(rows.slice(i,i+40).map(row=>db.prepare(query).bind(...columns.map(k=>row[k]))))
  }
  for(const o of image.objects.filter(o=>o.type==='index'))await db.prepare(o.sql).run()
  assert.equal(digest(await snapshot(db)),expected)
  assert.equal((await db.prepare('PRAGMA foreign_key_check').all()).results.length,0)
  // Reopening a restored image must not revive old browser sessions or publication.
  await db.batch([db.prepare('DELETE FROM account_sessions'),db.prepare("UPDATE operations SET data=json_set(data,'$.settings.published',json('false')),version=version+1")])
  const call=async(url,body,token)=>copy.dispatchFetch('http://localhost'+url,{method:body?'POST':'GET',headers:{'Content-Type':'application/json','CF-Connecting-IP':'192.0.2.203',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined})
  assert.equal((await call(path+'/players',null,previous)).status,401)
  assert.equal((await call('/admin/login',referee)).status,401)
  const login=await call('/admin/login',{username:'dummy',password:'dummy-password-123456'})
  assert.equal(login.status,200)
  const {token}=await login.json()
  assert.equal((await (await call(path+'/players',null,token)).json()).length,1000)
  assert.equal((await call('/admin/tournaments/'+other+'/players',null,token)).status,403)
  const licence=(await (await call('/admin/tournaments',null,token)).json())[0]
  assert.equal(licence.revoked,0)
  assert.equal(licence.expires_at.slice(0,10),'2099-01-01')
  assert.equal(digest(await snapshot(source)),expected)
  console.log('PASS disposable D1 recovery: 13 tables, schema, indexes, all rows, foreign keys, sessions invalidated, suspended account, roster, licence and isolation')
 }finally{await copy.dispose()}
}
