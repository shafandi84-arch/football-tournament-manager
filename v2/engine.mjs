export function check(ok,message='Invalid input'){
 if(!ok) throw Object.assign(Error(message),{status:400})
}
export const integer=(v,min=0,max=99)=>Number.isInteger(v)&&v>=min&&v<=max
export function draw(ids,c){
 check(ids.length>=2&&ids.length<=32&&new Set(ids).size===ids.length,'Approve 2–32 teams')
 check(integer(c.duration,1,180)&&integer(c.rest,0,240)&&integer(c.pitches,1,16)&&Number.isFinite(Date.parse(c.start)),'Check pitch and time settings')
 const teams=[...ids], groups=[], matches=[]
 if(c.random)for(let i=teams.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[teams[i],teams[j]]=[teams[j],teams[i]]
 }
 if(!['league','groups','group_knockout','ranked_cups'].includes(c.format)){
  check(['knockout','Cup','Plate','Bowl','Shield'].includes(c.format),'Invalid format')
 }else{
  const n=c.format==='league'?1:c.count
  check(integer(n,1,16)&&2*n<=teams.length&&(c.format!=='group_knockout'||Number.isInteger(Math.log2(n))),'Check group count')
  if(c.format==='ranked_cups')check([2,4,8].includes(n)&&teams.length===4*n,'Use 2, 4 or 8 groups of exactly four teams')
  for(let i=0;i<n;i++)groups.push([])
  teams.forEach((id,i)=>groups[Math.floor(i/n)%2?n-1-i%n:i%n].push(id))
  const rings=groups.map(g=>g.length%2?[...g,null]:[...g])
  for(let r=0;r<Math.max(...rings.map(g=>g.length))-1;r++)rings.forEach((ring,g)=>{
   if(r>=ring.length-1)return
   for(let j=0;j<ring.length/2;j++){
    const a=ring[j],b=ring[ring.length-1-j]
    if(a&&b)matches.push({a,b,g,round:0})
   }
   ring.splice(1,0,ring.pop())
  })
 }
 const s={teams,groups,matches,c}
 place(s,0)
 advance(s)
 return s
}
function place(s,from){
 const {matches,c}=s,free=Array(c.pitches).fill(Date.parse(c.start)),ready=new Map()
 matches.forEach((m,i)=>{
  if(i>=from){
   const time=Math.max(Math.min(...free),ready.get(m.a)||0,ready.get(m.b)||0,ready.get('round'+m.round)||0)
   m.pitch=free.findIndex(x=>x<=time)+1;m.time=time;m.status='scheduled';m.events=[]
  }
  const end=m.time+c.duration*60000, next=end+c.rest*60000
  free[m.pitch-1]=Math.max(free[m.pitch-1],end)
  for(const k of [m.a,m.b,'round'+(m.round+1)])ready.set(k,Math.max(ready.get(k)||0,next))
 })
}
export function move(s,m,time,pitch){
 check(s.matches.includes(m)&&['scheduled','postponed'].includes(m.status)&&Number.isFinite(time)&&integer(pitch,1,s.c.pitches))
 for(const x of s.matches)if(x!==m&&x.status!=='cancelled'){
  const delta=(time-x.time)/60000
  if(x.pitch===pitch)check(Math.abs(delta)>=s.c.duration,'Pitch conflict')
  if([x.a,x.b].some(t=>t===m.a||t===m.b))check(Math.abs(delta)>=s.c.duration+s.c.rest,'Team conflict')
  if(x.round!==m.round)check(Math.sign(m.round-x.round)*delta>=s.c.duration+s.c.rest,'Round conflict')
 }
 Object.assign(m,{time,pitch,status:'scheduled'})
}
export function standings(s){
 return s.groups.map((group,g)=>{
  const rows=group.map(id=>({id,p:0,w:0,d:0,l:0,gf:0,ga:0,gd:0,pts:0}))
  for(const m of s.matches)if(m.g===g&&m.status==='approved'){
   for(const [id,f,a] of [[m.a,m.x,m.y],[m.b,m.y,m.x]]){
    const r=rows.find(t=>t.id===id)
    r.p++;r.gf+=f;r.ga+=a;r.gd+=f-a;r[f>a?'w':f<a?'l':'d']++
    r.pts+=f>a?s.c.win:f===a?s.c.draw:0
   }
  }
  return rows.sort((a,b)=>b.pts-a.pts||(s.c.tie==='wins'?b.w-a.w:0)||b.gd-a.gd||b.gf-a.gf)
 })
}
export const winner=m=>m.status==='approved'?((m.x===m.y?m.pa>m.pb:m.x>m.y)?m.a:m.b):null
export function advance(s){
 const {matches,c}=s
 delete s.champion
 delete s.winners
 if(matches.some(m=>m.status!=='approved'&&!(m.status==='cancelled'&&!m.round)))return
 const round=matches.at(-1)?.round||0
 if(c.format==='ranked_cups'){
  const cups=['Cup','Plate','Bowl','Shield'],tables=standings(s),n=matches.length
  s.winners={}
  for(const [rank,cup] of cups.entries()){
   const prev=matches.filter(m=>m.cup===cup&&m.round===round&&!m.third)
   if(round&&prev.length===1){s.winners[cup]=winner(prev[0]);continue}
   const entrants=round?prev.map(winner):tables.map(t=>t[rank].id)
   for(let i=0;i<entrants.length;i+=2)matches.push({a:entrants[i],b:entrants[i+1],cup,round:round+1})
   if(c.third&&prev.length===2){
    const [a,b]=prev.map(m=>winner(m)===m.a?m.b:m.a)
    matches.push({a,b,cup,round:round+1,third:true})
   }
  }
  if(s.winners.Cup)s.champion=s.winners.Cup
  else place(s,n)
  return
 }
 let pool=s.teams,third
 if(round){
  const prev=matches.filter(m=>m.round===round&&!m.third)
  if(round===1&&s.byes?.length){
   pool=[...s.byes,...prev.map(winner).reverse()]
   const slots=[]
   for(let i=0;i<pool.length/2;i++)slots.push(pool[i],pool[pool.length-1-i])
   pool=slots
  }else{
   if(prev.length===1){s.champion=winner(prev[0]);return}
   pool=prev.map(winner)
  }
  if(c.third&&prev.length===2&&pool.length===2)third=prev.map(m=>winner(m)===m.a?m.b:m.a)
 }else if(s.groups.length){
  const tables=standings(s)
  if(c.format==='league'){s.champion=tables[0][0].id;return}
  if(c.format==='groups')return
  pool=tables.flatMap((t,i)=>[t[0].id,tables[tables.length===1?0:i^1][1].id])
 }
 if(!round&&!s.groups.length){
  const count=2**Math.ceil(Math.log2(pool.length))-pool.length
  s.byes=pool.slice(0,count)
  if(count){
   const entrants=pool.slice(count)
   pool=[]
   for(let i=0;i<entrants.length/2;i++)pool.push(entrants[i],entrants[entrants.length-1-i])
  }
 }
 const n=matches.length
 for(let i=0;i<pool.length;i+=2)matches.push({a:pool[i],b:pool[i+1],round:round+1})
 if(third)matches.push({a:third[0],b:third[1],round:round+1,third:true})
 place(s,n)
}
export function result(s,m,b,ref=false){
 check(m&&integer(b.x)&&integer(b.y)&&['scheduled','first','half','second','submitted','approved','postponed','cancelled'].includes(b.status))
 check(!ref&&m.status!=='approved'||ref&&!['submitted','approved'].includes(m.status)&&!['approved','cancelled','scheduled'].includes(b.status)||!ref&&m.status==='approved'&&b.status==='approved','Result locked')
 if(m.status==='approved'||m.status==='cancelled'){
  check(!s.matches.some(x=>x.round>m.round&&(x.status!=='scheduled'||x.events.length)),'Later round already started')
  s.matches=s.matches.filter(x=>x.round<=m.round)
 }
 if(b.walk==='A'||b.walk==='B'){b.x=b.walk==='A'?3:0;b.y=3-b.x}
 if(m.round&&b.x===b.y&&['approved','submitted'].includes(b.status))check(integer(b.pa)&&integer(b.pb)&&b.pa!==b.pb,'Shootout required')
 if(m.status!==b.status)m.since=Date.now()
 Object.assign(m,{x:b.x,y:b.y,status:b.status,pa:integer(b.pa)?b.pa:0,pb:integer(b.pb)?b.pb:0,walk:['A','B'].includes(b.walk)?b.walk:''})
 advance(s)
}
