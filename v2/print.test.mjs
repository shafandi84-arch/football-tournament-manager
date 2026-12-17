import test from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'

const root='https://football-tournament-api.shafandi84.workers.dev/app/'
const parse=pdf=>JSON.parse(execFileSync('python',['-c',`
import sys,io,json
from pypdf import PdfReader
print(json.dumps([''.join((page.extract_text() or '').split()) for page in PdfReader(io.BytesIO(sys.stdin.buffer.read())).pages]))
`],{input:pdf,maxBuffer:4000000}))

test('Print acceptance in BM and EN with maximum-length fictional names',async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
 page.setDefaultTimeout(6500)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const fixture=await readFile('demo.mjs','utf8')
 await page.route('**/*',route=>{
  const file=new URL(route.request().url()).pathname.split('/').pop()
  if(file==='demo.mjs')return route.fulfill({contentType:'text/javascript',body:fixture.replace('export function demo','function seed')+`
export function demo(ms){
 const d=seed(ms,true);d.focus=0
 const name=(mark,len=120)=>'Akademi Sukan Élite '+ 'W'.repeat(len-mark.length-20)+mark
 d.name=name('TOURLAST')
 d.category=name('AGELAST')
 d.teams.forEach((t,i)=>t.name=name('TEAMLAST'+String(i).padStart(2,'0')))
 d.players[0].name=name('PLAYERLAST')
 d.settings.sponsor=name('SPONSORLAST',500)
 d.settings.news=name('NEWSLAST',500)
 d.ledger[0].note=name('NOTELAST')
 d.matches[0].events.push({type:'lineup',team:d.teams[0].id,player:d.players[0].id,jersey:1})
 d.awards=[{title:name('AWARDLAST'),recipient:name('WINNERLAST')}]
 return d
}`})
  if(!/^[a-zA-Z.]+\.(html|mjs|css|js)$/.test(file))return route.abort()
  return route.fulfill({path:(file.endsWith('.js')?'vendor/':'')+file,contentType:file.endsWith('html')?'text/html':file.endsWith('css')?'text/css':'text/javascript'})
 })
 async function check(label,marks=[],pages){
  await page.emulateMedia({media:'print'})
  const pdf=await page.pdf({format:'A4',preferCSSPageSize:true,printBackground:true})
  await page.emulateMedia({media:'screen'})
  const results=parse(pdf)
  console.log('Print',label,results.length)
  if(pages)assert.equal(results.length,pages,label)
  assert.ok(results.length>0)
  const content=results.join('')
  for(const m of marks)assert.ok(content.includes(m),label+' missing '+m)
  return results
 }
 for(const lang of ['en','ms']){
  await page.goto(root+'registration.html?demo&lang='+lang)
  await page.waitForSelector('#desk strong')
  for(const i of [0,1,2,3,4,5,6,7,8,9,10,11,12]){
   await page.click('nav [data-page="'+i+'"]')
   const width=await page.evaluate(()=>document.documentElement.scrollWidth)
   assert.ok(width<=390,'mobile overflow '+lang+' '+i+' width '+width)
   if(lang==='ms'){
    const labels=await page.locator('#desk').innerText()
    assert.doesNotMatch(labels,/Download PNG|Add certificate|Record event|Print team sheets|Team statistics|Refresh|Save as|First half|Fixtures XLSX|Team sheet|Income|Expenses|Third place|Assign referee|Announcement|Contact information/)
   }
   if(i===0)await check('overview',['TEAMLAST00','TEAMLAST15'])
   if(i===2)await check('registration',['TEAMLAST15','PLAYERLAST'])
   if(i===3)await check('schedule',['TEAMLAST00','TEAMLAST15'])
   if(i===4)await check('match',['TEAMLAST00','PLAYERLAST'])
   if(i===5)await check('sheets',['PLAYERLAST','TEAMLAST15'])
   if(i===8){
    for(const kind of ['Announcement','Fixtures','Results','Standings','Knockout','Awards','Champion','Sponsor']){
     await page.selectOption('[name=graphic]',kind)
     assert.ok(await page.locator('#preview').isVisible(),kind)
     await check(kind,[],1)
    }
   }
   if(i===9)await check('finance',['NOTELAST','TEAMLAST15'])
   if(i===10){
    await check('award',['TOURLAST','AWARDLAST','WINNERLAST','AGELAST','SPONSORLAST'],1)
    await page.click('#bulk')
    const result=await check('participation',[],16)
    result.forEach((s,i)=>assert.ok(s.includes('TEAMLAST'+String(i).padStart(2,'0'))&&s.includes('SPONSORLAST'),'bulk page '+i))
   }
  }
  await page.goto(root+'fan.html?demo&lang='+lang)
  await page.waitForSelector('#hero h1')
  for(let i=0;i<6;i++){
   await page.locator('nav button').nth(i).click()
   await check('fan '+i,i<5?['TEAMLAST']:['TOURLAST'])
  }
 }
 assert.deepEqual(errors,[])
 console.log('PASS BM and EN print outputs, 16 unique certificates each, mobile module widths')
 }finally{await browser.close()}
})