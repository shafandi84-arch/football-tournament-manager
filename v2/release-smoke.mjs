import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'

// Read only static demo assets. No account, submission, database or customer routes.
const host='https://football-tournament-api.shafandi84.workers.dev'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1280,height:900},serviceWorkers:'block'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.name))
 page.setDefaultTimeout(12000)
 await page.route('**/*',route=>{
  const r=route.request(),u=new URL(r.url())
  const allowed=u.origin===host&&(u.pathname.startsWith('/app/')||['/xlsx.full.min.js','/qrcode.js','/SheetJS-LICENSE.txt'].includes(u.pathname))
  return r.method()==='GET'&&allowed?route.continue():route.abort()
 })
 await page.goto(host+'/app/')
 await page.waitForSelector('#loginForm button')
 await page.goto(host+'/app/?demo')
 await page.locator('#desk strong').filter({hasText:'240'}).waitFor()
 assert.equal(await page.locator('nav [data-page]').count(),13)
 assert.deepEqual(await page.evaluate(async()=>Promise.all([...document.querySelectorAll('.notices a')].map(async a=>{
  const response=await fetch(a.href)
  return response.ok&&/license|licence/i.test(await response.text())
 }))),[true,true])
 await page.click('#demoPhase')
 await page.locator('#desk strong').filter({hasText:'Kestrel Juniors'}).waitFor()
 await page.click('[data-page="8"]')
 await page.waitForSelector('canvas#preview')
 await page.goto(host+'/app/fan?demo')
 await page.getByRole('button',{name:'Standings',exact:true}).click()
 assert.equal(await page.locator('article tbody tr').count(),16)
 await page.goto(host+'/app/fan?demo&tv=1&lang=ms')
 await page.getByRole('button',{name:'Hari perlawanan',exact:true}).waitFor()
 await page.waitForSelector('.stadium tbody tr')
 assert.deepEqual(errors,[])
 console.log('PASS hosted static shell, staff login form, organizer demo, graphic preview, 16 public teams and Malay stadium')
}finally{await browser.close()}
