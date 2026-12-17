import test from 'node:test'
import assert from 'node:assert/strict'
import {Miniflare} from 'miniflare'
import {readFile} from 'node:fs/promises'
import {finance} from './view.mjs'
import {chromium} from 'playwright-core'

test('Commercial 1.0 | one full U12 event, five access levels, thirteen modules',async()=>{
 const key='synthetic-only-credential-'.repeat(2)
 const app=new Miniflare({modules:true,scriptPath:'worker.js',compatibilityDate:'2025-01-01',d1Databases:['DB'],bindings:{ADMIN_TOKEN:key}})
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const db=await app.getD1Database('DB')
 for(const sql of (await readFile('schema.sql','utf8')).split(';').map(s=>s.trim()).filter(s=>s&&!s.startsWith('PRAGMA')))await db.prepare(sql).run()
 async function request(path,token,body,expected){
  const r=await app.dispatchFetch('http://localhost'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined})
  const payload=await r.json()
  assert.ok(expected?r.status===expected:r.ok,path+' '+r.status+' '+(payload.error||'unexpected status'))
  return payload
 }
 const root=(await request('/admin/login',key,{})).token
 const name='Grassroots Football Cup 2027',category='Under 12'
 const {id}=await request('/admin/tournaments',root,{name,category})
 const base='/admin/tournaments/'+id,publicURL='/public/'+id
 const grant=expires_at=>request(base+'/licence',root,{expires_at,revoked:false})
 await grant('2099-01-01')
 const create=async(role,username)=>{
  const auth={username,password:'dummy-event-only-2027'}
  const {id:account}=await request('/admin/accounts',root,{role,tournament_id:id,...auth})
  return {token:(await request('/admin/login','',auth)).token,account,auth}
 }
 const org=await create('organizer','test-director'),coach=await create('team_manager','test-manager'),ref=await create('referee','test-official')
 let version=0
 async function write(action,body={},token=org.token){
  const r=await request(base+'/ops',token,{version,action,...body})
  assert.equal(r.version,++version)
 }
 const settings={name,category,fee:18000,status:'open',venue:'Test field',sponsor:'Demo Sport',rules:'Top two qualify',news:'Opening day',primary:'#baff55',secondary:'#13263b'}
 await write('settings',settings)
 await request(publicURL,'',null,404)
 await request(base+'/teams',coach.token,{name:'Junior 01',manager:'PRIVATE manager'})
 const group=Array.from({length:15},(_,i)=>({name:'Junior '+String(i+2).padStart(2,'0')}))
 await request(base+'/import',org.token,{kind:'teams',rows:group})
 const teams=await request(base+'/teams',org.token)
 assert.equal(teams.length,16)
 await request(base+'/approval',coach.token,{team_id:teams[0].id,status:'approved'},403)
 await request(base+'/players',ref.token,null,403)
 await request(base+'/ops','',null,401)
 await request(base+'/licence',org.token,{paused:true},403)
 for(const [i,t] of teams.entries()){
  const rows=Array.from({length:9},(_,j)=>({team:t.name,name:'PRIVATE player '+i+' '+j,jersey:j+1,position:'MF'}))
  await request(base+'/import',i?org.token:coach.token,{kind:'players',rows})
  await request(base+'/approval',org.token,{team_id:t.id,status:'approved'})
  await write('payment',{team:t.id,kind:'fee',amount:18000,note:'PRIVATE receipt'})
 }
 const players=await request(base+'/players',org.token)
 assert.equal(players.length,144)
 assert.equal((await request(base+'/players',coach.token)).length,9)
 for(const p of players.filter(p=>p.jersey===9))await write('profile',{player:p.id,eligible:true,present:true})
 await write('payment',{kind:'sponsorship',amount:50000,note:'PRIVATE sponsor'})
 await write('payment',{kind:'expense',amount:80000,note:'PRIVATE hire'})
 await write('settings',{...settings,status:'live',published:true})
 await write('generate',{format:'group_knockout',duration:18,rest:12,pitches:4,count:4,win:3,draw:1,start:'2027-04-10T00:00:00Z'})
 const board=()=>request(publicURL,'')
 for(let i=0;i<31;i++){
  const view=await board(),m=view.matches[i]
  assert.equal(view.matches.length,i<24?24:i<28?28:i<30?30:31)
  await write('assign',{i,ref:ref.account})
  await write('result',{i,x:0,y:0,status:'first'},ref.token)
  await write('event',{i,team:m.a,jersey:9,type:'lineup',minute:0},ref.token)
  await write('event',{i,team:m.a,jersey:9,type:'goal',minute:4},ref.token)
  if(!i){
   await write('result',{i,x:1,y:0,status:'half'},ref.token)
   await write('result',{i,x:1,y:0,status:'second'},ref.token)
   assert.equal((await board()).matches[i].x,1)
  }
  await write('result',{i,x:1,y:0,status:'submitted'},ref.token)
  if(!i)assert.equal((await board()).matches[i].x,undefined)
  await write('result',{i,x:1,y:0,status:'approved'})
 }
 const end=await board()
 assert.equal(end.champion,end.matches[30].a)
 assert.equal(end.tables.length,4)
 assert.ok(end.tables.flat().every(r=>r.p===3))
 assert.equal(end.leaders.reduce((n,r)=>n+r.goals,0),31)
 assert.ok(!JSON.stringify(end).includes('PRIVATE'))
 assert.ok(!end.matches.some(m=>m.ref||m.events))
 await write('award',{title:'Champion',recipient:teams.find(t=>t.id===end.champion).name})
 await write('settings',{...settings,status:'closed',published:true})
 const ops=await request(base+'/ops',org.token)
 const totals=finance(ops.ledger,teams,settings.fee)
 assert.deepEqual([totals.income,totals.expenses,totals.net],[338000,80000,258000])
 assert.ok(totals.balances.every(r=>r[2]===0))
 assert.equal(ops.awards.length,1)
 await write('backup',{},root)
 console.log('PASS integrated cup: 16 teams, 144 players, 31 official submissions, 31 approvals, four groups, one champion, zero outstanding, RM 2580 net')

 const host='https://football-tournament-api.shafandi84.workers.dev/app/'
 const errors=[]
 for(const [who,pages] of [[null,[0,1,2,3,4,5,6,7,8,9,10,11,12]],[org,[0,1,2,3,4,5,6,7,8,9,10,11]],[coach,[2]],[ref,[4]]]){
  const p=await browser.newPage({viewport:{width:360,height:800},serviceWorkers:'block'})
  p.setDefaultTimeout(10000)
  p.on('pageerror',err=>errors.push(err.message))
  await p.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url()),file=url.pathname.split('/').pop()
   if(url.pathname.startsWith('/admin/')||url.pathname.startsWith('/public/')){
    const response=await app.dispatchFetch('http://localhost'+url.pathname,{method:req.method(),headers:req.headers(),body:req.postData()??undefined})
    return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()})
   }
   if(!/^[a-zA-Z.]+\.(html|mjs|css|js)$/.test(file))return route.abort()
   return route.fulfill({path:(file.endsWith('.js')?'vendor/':'')+file,contentType:file.endsWith('html')?'text/html':file.endsWith('css')?'text/css':'text/javascript'})
  })
  await p.goto(host+'registration.html?lang=ms')
  if(who)await p.fill('#username',who.auth.username)
  await p.fill('#key',who?who.auth.password:key)
  await p.click('#loginForm button')
  await p.waitForSelector('#tabs button')
  assert.deepEqual(await p.locator('#tabs button').evaluateAll(nodes=>nodes.map(n=>+n.dataset.page)),pages)
  for(const page of pages){
   await p.click('nav [data-page="'+page+'"]')
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow on module '+page)
   assert.equal(await p.locator('#desk').getAttribute('data-page'),String(page))
   if(page===2)assert.equal(await p.locator('#players tr').count(),who===coach?10:145)
   if(page===4)assert.equal(await p.locator('select[name=fixture] option').count(),31)
   if(page===5)assert.equal(await p.locator('#roster article').count(),144)
   if(page===6||page===7)await p.waitForSelector('#qr img')
   if(page===8)await p.waitForSelector('#preview')
   if(page===9)assert.match(await p.locator('#desk strong').last().textContent(),/2580\.00/)
   if(page===10)await p.waitForSelector('.cert')
   if(page===11)assert.equal(await p.inputValue('[name=sponsor]'),settings.sponsor)
   if(page===12)await p.waitForSelector('#accountList')
  }
  await p.click('#logout')
  await p.waitForSelector('#loginForm button')
  if(!who){
   for(const tv of ['', '&tv=1']){
    await p.goto(host+'fan.html?id='+id+'&lang=ms'+tv)
    await p.getByText(/Juara · Junior/).first().waitFor()
    assert.ok(!(await p.locator('body').innerText()).includes('PRIVATE'))
   }
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
 await grant('2000-01-01')
 await request(base+'/ops',org.token,{action:'award',version,title:'Closed',recipient:'Test'},403)
 assert.equal((await request(base+'/ops',org.token)).schedule.champion,end.champion)
 const founder=JSON.parse(await readFile('founder.json','utf8'))
 assert.equal(founder.enabled,false)
 assert.equal(founder.expiresAt,null)
 assert.equal(founder.tournamentId,null)
 console.log('PASS 13 staff modules at 360px, role-specific navigation, BM public and stadium views of the same event, expired report access, founder inactive')
 }finally{await browser.close();await app.dispose()}
})
