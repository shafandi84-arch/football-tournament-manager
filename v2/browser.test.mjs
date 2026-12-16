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
 await p.route('**/*',async route=>{
 const req=route.request(),url=new URL(req.url()),file=url.pathname.split('/').pop()
 if(url.hostname==='football-tournament-api.shafandi84.workers.dev'&&url.pathname.startsWith('/admin/')){
 const response=await mf.dispatchFetch('http://localhost'+url.pathname,{method:req.method(),headers:req.headers(),body:req.postData()??undefined})
 return route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()})
 }
 if(!/^[a-zA-Z.]+\.(html|mjs|css|js)$/.test(file))return route.abort()
 return route.fulfill({path:(file.endsWith('.js')?'vendor/':'')+file,contentType:file.endsWith('html')?'text/html':file.endsWith('css')?'text/css':'text/javascript'})
 })
 await p.goto(host+'registration.html?demo')
 await p.locator('#desk').getByText('Kestrel Juniors',{exact:true}).first().waitFor()
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.click('#lang')
 await p.getByText('Ringkasan',{exact:true}).first().waitFor()
 await p.click('#lang')
 for(const i of [1,2,3,4,5,6,7,8,9,10]){
 await p.click('[data-page="'+i+'"]')
 if(i===6)await p.waitForSelector('#qr img')
 if(i===8||i===9){
 const download=p.waitForEvent('download')
 await p.click(i===8?'#poster':'#cash')
 assert.equal(await (await download).failure(),null)
 }
 }
 await p.waitForSelector('.cert')
 await p.emulateMedia({media:'print'})
 assert.ok((await p.pdf()).length>1000)
 await p.emulateMedia({media:'screen'})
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
 await p.goto(host+'fan.html?demo&tv=1')
 await p.getByText('Knockout',{exact:true}).click()
 assert.equal(await p.locator('tbody tr').count(),7)
 assert.deepEqual(errors,[])
 }finally{await browser.close();await mf.dispose()}
})
