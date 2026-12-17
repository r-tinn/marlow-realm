import {profile} from '../engine/game.js'
import {loadWorld,saveWorld} from '../engine/snapshot.js'

const commands=new Set(['chat','edit','walk','move','act','stop','mode','emote','spell','use','deal'])
const validCommand=c=>{
 if(!c||!commands.has(c.type))return false
 for(const [k,v] of Object.entries(c)){
  if(k==='x'||k==='z'){
   if(!Number.isFinite(v)||Math.abs(v)>260)return false
  }else if(typeof v!=='string'||v.length>(k==='msg'?150:40))return false
 }
 return true
}
export function validPacket(p){
 return p&&typeof p.key==='string'&&/^[a-f0-9]{64}$/.test(p.key)&&
   typeof p.session==='string'&&/^[a-f0-9]{32}$/.test(p.session)&&
   Number.isSafeInteger(p.seq)&&p.seq>=0&&Number.isSafeInteger(p.ack)&&p.ack>=0&&
   Array.isArray(p.commands)&&p.commands.length<=10&&p.commands.every(validCommand)&&
   p.commands.filter(c=>c.type==='walk'||c.type==='act').length<=2
}
async function ownerId(key){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(key))
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')
}
function attach(p){
 p.send=m=>{
  if(m.type==='state'||m.type==='hello')return
  // Bound stored messages for people who have closed the game. A
  // response acknowledges only events actually received by this visitor.
  if(p.feed.length===64)p.feed.shift()
  p.feed.push({num:++p.eventNumber,m})
 }
}
function packet(game,p,ack){
 let frame
 p.send=m=>{if(m.type==='state')frame=m}
 game.publish()
 return {id:p.id,seq:p.seq,ack:p.eventNumber,events:p.feed.filter(e=>e.num>ack).map(e=>e.m),frame}
}

// Any request can advance the shared 10 Hz clock. Compare the revision
// before committing so two Workers cannot both award the same drop.
export async function play(db,input,now=Date.now()){
 const owner=await ownerId(input.key)
 for(let attempt=0;attempt<5;attempt++){
  const row=await db.prepare('SELECT revision,updated,world FROM realm WHERE id=1').first()
  const game=loadWorld(row?.world)
  const expired=[]
  let p
  for(const hero of game.players.values()){
   attach(hero)
   if(hero.owner===owner)p=hero
  }
  for(const hero of game.players.values()){
   if(now-hero.seen<=15000)continue
   expired.push(hero)
   game.leave(hero)
  }
  const elapsed=Math.max(0,Math.floor((now-(row?.updated??now))/100))
  const steps=Math.min(10,elapsed)
  const updated=elapsed>10?now:(row?.updated??now)+steps*100
  for(let n=0;n<steps;n++)game.tick()
  let changed=steps>0||expired.length>0
  if(!p||!game.players.has(p.id)){
   if(!input.join&&(!p||p.session!==input.session))return {error:'expired'}
   if(game.players.size>=24)return {error:'full'}
   const saved=p?profile(p):JSON.parse((await db.prepare('SELECT profile FROM heroes WHERE owner=?').bind(owner).first())?.profile??'null')
   const prior=p
   p=game.join(saved,()=>{})
   Object.assign(p,{owner,seen:now,feed:prior?.feed??[],eventNumber:prior?.eventNumber??0,session:prior?.session,seq:prior?.seq??-1})
   attach(p)
   changed=true
  }
  if(p.session!==input.session){
   if(input.seq!==0||input.join!==true)return {error:'rejoin'}
   p.session=input.session;p.seq=-1;p.feed=[];p.eventNumber=0
   changed=true
  }
  if(input.ack>p.eventNumber||input.seq<p.seq)return {error:'rejoin'}
  if(input.seq>p.seq+1)return {error:'rejoin'}
  if(now-p.seen>2000){p.seen=now;changed=true}
  if(input.seq===p.seq+1){
   if(input.commands.length&&p.lastCommand>now-60)return {error:'busy'}
   if(input.commands.length)p.lastCommand=now
   p.feed=p.feed.filter(e=>e.num>input.ack)
   for(const cmd of input.commands)game.command(p,cmd)
   p.seq=input.seq
   changed=true
  }
  if(!changed)return packet(game,p,input.ack)
  const writer=crypto.randomUUID(),world=saveWorld(game)
  const update=row
    ?db.prepare('UPDATE realm SET revision=revision+1,updated=?,writer=?,world=? WHERE id=1 AND revision=?').bind(updated,writer,world,row.revision)
    :db.prepare('INSERT OR IGNORE INTO realm (id,revision,updated,writer,world) VALUES (1,1,?,?,?)').bind(updated,writer,world)
  // Active characters (including both sides of any gift) live in the
  // single atomic snapshot. Move inactive profiles to durable storage
  // only if this exact snapshot wins the concurrent write.
  const statements=[update,...expired.map(hero=>db.prepare(
    'INSERT OR REPLACE INTO heroes (owner,profile) SELECT ?,? FROM realm WHERE id=1 AND writer=?'
  ).bind(hero.owner,JSON.stringify(profile(hero)),writer))]
  const result=await db.batch(statements)
  if(result[0].meta.changes===1)return packet(game,p,input.ack)
 }
 return {error:'busy'}
}
