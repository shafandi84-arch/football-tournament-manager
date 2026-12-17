import {PDFDocument} from 'pdf-lib'
import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import {Miniflare} from 'miniflare'
test('mobile dashboard, language, downloads and isolated staff login',async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const mf=new Miniflare({modules:true,scriptPath:'worker.js',compatibilityDate:'2025-01-01',d1Databases:['DB'],bindings:{ADMIN_TOKEN:'isolated-test-only-1234567890123456789'}})
 try{
 const db=await mf.getD1Database('DB')
 for(const sql of (await readFile('schema.sql','utf8')).split(';').map(s=>s.trim()).filter(s=>s&&!s.startsWith('PRAGMA')))await db.prepare(sql).run()
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.setDefaultTimeout(5000)
 const host='https://football-tournament-api.shafandi84.workers.dev/app/'
 const isolate=async route=>{
 const req=route.request(),url=new URL(req.url()),file=url.pathname.split('/').pop()
 if(url.hostname==='football-tournament-api.shafandi84.workers.dev'&&url.pathname.startsWith('/admin/')){
 const response=await mf.dispatchFetch('http://localhost'+url.pathname,{method:req.method(),headers:req.headers(),body:req.postData()??undefined})
 return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()})
 }
 if(!/^[a-zA-Z.]+\.(html|mjs|css|js)$/.test(file))return route.abort()
 return route.fulfill({path:(file.endsWith('.js')?'vendor/':'')+file,contentType:file.endsWith('html')?'text/html':file.endsWith('css')?'text/css':'text/javascript'})
 }
 await p.route('**/*',isolate)
 const traffic=[]
 const watch=r=>{if(/\/(admin|public)\//.test(r.url())||r.method()!=='GET')traffic.push(r.method())}
 p.on('request',watch)
 for(const width of [360,820,1366]){
  await p.setViewportSize({width,height:850})
  for(const path of ['registration.html?demo','fan.html?demo&id=ignored']){
   await p.goto(host+path)
   await p.waitForSelector('#demoPhase')
   const staff=path.startsWith('registration')
   assert.equal(await p.locator('nav button').count(),staff?13:6)
   assert.equal(await p.locator('.notices a').count(),2)
   for(const lang of ['en','ms']){
    if(lang==='ms')await p.click('#lang')
    for(let i=0;i<(staff?13:6);i++){
     await p.locator('nav button').nth(i).click()
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),[width,path,lang,i].join(' '))
     const visible=await p.locator('body').innerText()
     assert.doesNotMatch(visible,/Nothing here yet|Belum ada rekod|Log keluar \/|Sign in \/|Akaun \/|Teams \/|Players \//)
     if(staff&&i===0)assert.match(visible,/240/)
     if(lang==='ms')assert.doesNotMatch(visible,/\b(?:Announcement|Expenses|Ranked cups|Fixtures|Referee|Sponsor|Live|Finalists|Upcoming|Players|Match centre|Team statistics|Approval|Approved|Teams|Accounts|Show final results|Top scorers|Red cards|Yellow cards|Open Source Licences)\b/)
     if(staff&&i===9)for(const amount of ['2520.00','360.00','500.00','3020.00','800.00','2220.00'])assert.ok(visible.includes('RM '+amount))
     if(!staff&&i===2)assert.equal(await p.locator('.bracket').count(),4)
    }
   }
  }
 }
 p.off('request',watch)
 assert.deepEqual(traffic,[])
 console.log('PASS fictional demo only, 13 modules and six fan tabs in both languages at 360, 820 and 1366px, no API requests')
 await p.setViewportSize({width:390,height:844})
 await p.goto(host+'registration.html?demo&phase=final')
 await p.locator('#desk strong').filter({hasText:/^Kestrel Juniors$/}).waitFor()
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.click('#lang')
 await p.getByText('Ringkasan',{exact:true}).first().waitFor()
 await p.click('#lang')
 for(const i of [1,2,3,4,5,6,7,8,9,10]){
 await p.click('[data-page="'+i+'"]')
 if(i===6)await p.waitForSelector('#qr img')
 if(i===8){
 const hashes=new Set()
 for(const kind of ['Announcement','Fixtures','Results','Standings','Knockout','Awards','Champion','Sponsor']){
  await p.selectOption('[name=graphic]',kind)
  const download=p.waitForEvent('download')
  await p.click('#poster')
  const file=await download
  assert.equal(file.suggestedFilename(),kind+'.png')
  const png=await readFile(await file.path())
  assert.equal(png.readUInt32BE(16),1200)
  assert.equal(png.readUInt32BE(20),1200)
  assert.ok(png.equals(Buffer.from(await p.locator('#preview').evaluate(c=>c.toDataURL().split(',')[1]),'base64')))
  hashes.add((await import('node:crypto')).createHash('sha256').update(png).digest('hex'))
 }
 assert.equal(hashes.size,8)
 console.log('PASS eight distinct 1200px PNG downloads matching preview')
 }
 if(i===9){
 const download=p.waitForEvent('download')
 await p.click(i===8?'#poster':'#cash')
 assert.equal(await (await download).failure(),null)
 }
 }
 await p.waitForSelector('.cert')
 await p.emulateMedia({media:'print'})
 assert.ok((await p.pdf()).length>1000)
 await p.emulateMedia({media:'screen'})
 await p.click('#bulk')
 assert.equal(await p.locator('.cert').count(),16)
 await p.emulateMedia({media:'print'})
 const certificates=await p.pdf({format:'A4',printBackground:true})
 assert.equal((await PDFDocument.load(certificates)).getPageCount(),16)
 await p.emulateMedia({media:'screen'})
 console.log('PASS 16 individual A4 participation pages')
 await p.setViewportSize({width:1280,height:900})
 await p.click('[data-page="0"]')
 assert.equal(await p.locator('#desk .grid article strong').count(),4)
 assert.equal(await p.locator('#desk article strong').evaluateAll(nodes=>new Set(nodes.map(n=>n.getBoundingClientRect().top)).size),1)
 await p.goto(host+'registration.html')
 await p.fill('#key','isolated-test-only-1234567890123456789')
 await p.click('#loginForm button')
 await p.click('[data-page="1"]')
 await p.fill('#create [name=name]','Browser Cup')
 await p.fill('#create [name=category]','U12')
 await p.click('#create button')
 await p.waitForSelector('#brand h2:text("Browser Cup")')
 await p.click('[data-page="12"]')
 await p.waitForSelector('#backup')
 await p.waitForSelector('#desk progress')
 if(await p.locator('#displays').count()){
  await p.fill('#displays','50')
  assert.match(await p.locator('#forecast').textContent(),/16,?000/)
 }
 await p.fill('#renew [name=expiry]','2099-01-01T12:00')
 await p.click('#renew button:first-of-type')
 await p.locator('#licence').filter({hasText:'2099'}).waitFor()
 await p.click('[data-page="2"]')
 for(const name of ['A Team','B Team']){
 await p.fill('#teamForm [name=name]',name)
 await p.click('#teamForm button')
 await p.locator('#teams tr').filter({hasText:name}).getByRole('button',{name:'approved'}).click()
 await p.locator('#teams tr').filter({hasText:name}).locator('td:nth-child(3)').filter({hasText:'approved'}).waitFor()
 }
 await p.selectOption('#kind','players')
 await p.setInputFiles('#file',{name:'players.csv',mimeType:'text/csv',buffer:Buffer.from('team,name,jersey,position\\nA Team,"Test, Player",12,GK\\n'.replaceAll('\\n','\n'))})
 await p.click('#import')
 await p.locator('#players').getByText('Test, Player',{exact:true}).waitFor()
 for(const selector of ['#export','#xlsxExport','#template','#xlsxTemplate']){
 const download=p.waitForEvent('download')
 await p.click(selector)
 const file=await download
 assert.equal(await file.failure(),null)
 if(selector==='#export')assert.match((await readFile(await file.path(),'utf8')),/"Test, Player"/)
 }
 console.log('PASS quoted CSV import, CSV and Excel exports and registration templates')
 await p.click('[data-page="3"]')
 await p.selectOption('[name=format]:visible','league')
 await p.click('form[data-action=generate] button')
 await p.waitForSelector('#desk tbody tr')
 await p.click('[data-page="4"]')
 await p.fill('[name=x]','2')
 await p.selectOption('[name=status]','approved')
 p.once('dialog',d=>d.accept())
 await p.click('form[data-action=result] button')
 await p.locator('#desk article b').filter({hasText:'approved'}).waitFor()
 await p.click('[data-page="9"]')
 await p.fill('[name=note]','Dummy fee')
 await p.fill('[name=amount]','5000')
 await p.click('form[data-action=payment] button')
 await p.locator('#desk strong').first().filter({hasText:'50.00'}).waitFor()
 p.once('dialog',d=>d.accept())
 await p.fill('[name=reason]','Duplicate receipt')
 await p.click('form[data-action=reverse] button')
 await p.locator('#desk strong').first().filter({hasText:'RM 0.00'}).waitFor()
 const csv=p.waitForEvent('download')
 await p.click('#cashcsv')
 const data=await readFile(await (await csv).path(),'utf8')
 assert.match(data,/,-5000,Duplicate receipt,1/)
 assert.match(data,/A Team,0,0/)
 console.log('PASS financial reversal reconciles dashboard and CSV')
 console.log('PASS browser licence, team approvals, schedule, score approval and fee')
 await p.click('[data-page="12"]')
 await p.fill('#accountForm [name=username]','test-official')
 await p.fill('#accountForm [name=password]','isolated-only-123456')
 await p.selectOption('#accountForm [name=role]','referee')
 await p.click('#accountForm button')
 await p.locator('#accountList').getByText('test-official').waitFor()
 await p.click('[data-page="4"]')
 await p.click('form[data-action=assign] button')
 await p.locator('#app:not([inert]) #logout').click()
 await p.fill('#username','test-official')
 await p.fill('#key','isolated-only-123456')
 await p.click('#loginForm button')
 await p.locator('#desk h2').filter({hasText:'A Team'}).waitFor()
 assert.equal(await p.locator('#tabs button').count(),1)
 assert.equal(await p.locator('#desk [name=team] option').count(),2)
 console.log('PASS named referee sees assigned team labels and match-only navigation')
 // Two independent officials plus a stale second session on the same fixture.
 const seed=async(path,body,key)=>{
  const r=await mf.dispatchFetch('http://localhost'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify(body)})
  assert.ok(r.ok,'fixture setup failed at '+path+' '+r.status)
  return r.json()
 }
 const admin=(await seed('/admin/login',{},'isolated-test-only-1234567890123456789')).token
 const id=(await seed('/admin/tournaments',{name:'Two pitches',category:'U12'},admin)).id
 const url='/admin/tournaments/'+id
 await seed(url+'/licence',{expires_at:'2099-01-01',revoked:false},admin)
 for(const name of ['One','Two','Three','Four']){
  const t=await seed(url+'/teams',{name},admin)
  await seed(url+'/approval',{team_id:t.id,status:'approved'},admin)
 }
 await seed(url+'/ops',{action:'generate',version:0,format:'league',start:'2027-05-01',duration:10,rest:5,pitches:2,win:3,draw:1},admin)
 for(let i=0;i<2;i++){
  const official=await seed('/admin/accounts',{username:'official'+i,password:'dummy-referee-1234',role:'referee',tournament_id:id},admin)
  await seed(url+'/ops',{action:'assign',version:i+1,i,ref:official.id},admin)
 }
 const clients=await Promise.all([0,1,0].map(async i=>{
  const client=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
  client.setDefaultTimeout(8000)
  await client.route('**/*',isolate)
  await client.goto(host+'registration.html')
  await client.fill('#username','official'+i)
  await client.fill('#key','dummy-referee-1234')
  await client.click('#loginForm button')
  await client.fill('[name=x]',String(i+1))
  await client.selectOption('[name=status]','first')
  return client
 }))
 await Promise.all(clients.slice(0,2).map(async client=>{
  await client.click('form[data-action=result] button')
  await client.locator('#desk article b').filter({hasText:'first'}).waitFor()
 }))
 await clients[2].fill('[name=x]','9')
 await clients[2].click('form[data-action=result] button')
 await clients[2].locator('#message').filter({hasText:'Match changed'}).waitFor()
 const state=JSON.parse((await db.prepare('SELECT data FROM operations WHERE id=?').bind(id).first()).data)
 assert.deepEqual(state.schedule.matches.slice(0,2).map(m=>m.x),[1,2])
 await Promise.all(clients.map(c=>c.close()))
 console.log('PASS three isolated Chrome sessions, two simultaneous pitches, stale same-match update rejected')
 await p.goto(host+'fan.html?demo')
 await p.getByText('Knockout',{exact:true}).click()
 assert.equal(await p.locator('tbody tr').count(),16)
 await p.getByRole('button',{name:'Teams',exact:true}).click()
 await p.selectOption('#filter','t0')
 assert.equal(await p.locator('article tbody tr').count(),1)
 await p.click('#lang')
 await p.getByRole('button',{name:'Kedudukan',exact:true}).click()
 assert.equal(await p.locator('article tbody tr').count(),16)
 assert.equal(await p.locator('footer a').getAttribute('href'),'https://football-tournament-api.shafandi84.workers.dev/app/?lang=ms')
 console.log('PASS Malay fan standings and staff route')
 await p.setViewportSize({width:820,height:1180})
 await p.goto(host+'registration.html?demo')
 await p.waitForSelector('#desk strong')
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.setViewportSize({width:1366,height:768})
 await p.clock.install({time:new Date('2027-04-10T00:00:00Z')})
 await p.clock.pauseAt(new Date('2027-04-10T00:00:02Z'))
 let reads=0
 await p.route('**/public/test',route=>{
  reads++
  return route.fulfill({json:{name:'Test Cup',teams:[],category:'U12',settings:{primary:'#ffffff',secondary:'#ffffff',logo:'https://brand.invalid/test.png',partner:'https://brand.invalid/missing.png'},matches:[],tables:[]}})
 })
 await p.route('https://brand.invalid/**',route=>route.request().url().includes('missing')?route.abort():route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="blue"/></svg>'}))
 await p.goto(host+'fan.html?id=test&tv=1')
 await p.waitForSelector('.event-logo[hidden]',{state:'attached'})
 assert.equal(await p.locator('.event-logo:visible').count(),1)
 assert.equal(await p.locator('html').evaluate(el=>el.style.getPropertyValue('--panel')),'#14273a')
 for(const label of ['Standings','Knockout','Scorers','Teams','Information','Matchday']){
  await p.clock.runFor(15000)
  assert.equal(await p.locator('nav .active').textContent(),label)
 }
 await p.waitForFunction(()=>document.querySelector('h1')?.textContent==='Test Cup')
 assert.equal(reads,2)
 console.log('PASS tablet width, HTTPS logo fixture, missing image fallback, contrast and six TV transitions with one refresh')
 assert.deepEqual(errors,[])
 }finally{await browser.close();await mf.dispose()}
})
