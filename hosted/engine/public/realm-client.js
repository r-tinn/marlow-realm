const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')

// One outstanding request at a time. Retry the same numbered command
// batch on connection loss, never spend coins or deliver a gift twice.
export function joinRealm(receive,status){
 let key=localStorage.getItem('marlow-hero')
 if(!key||!/^[a-f0-9]{64}$/.test(key)){
  key=hex(32)
  localStorage.setItem('marlow-hero',key)
 }
 let session=hex(16),seq=0,ack=0,id,packet,timer,running=false,failures=0,paused=false
 const queue=[]
 function schedule(ms){
  clearTimeout(timer)
  if(!running&&!paused)timer=setTimeout(sync,ms)
 }
 function push(command){
  if(paused)return
  const last=queue.at(-1)
  if(last?.type==='move'&&command.type==='move')queue.pop()
  if(queue.length<32)queue.push(command)
  if(!packet&&!running)schedule(0)
 }
 function batch(){
  let count=0
  for(const cmd of queue){
   if(count===10)break
   // Resolve at most one expensive navigation request per round trip.
   if(count&&['walk','act'].includes(cmd.type))break
   count++
  }
  return queue.splice(0,count)
 }
 async function sync(){
  if(running||paused)return
  running=true
  const start=performance.now()
  if(!packet){
   const commands=id?batch():[]
   if(commands.length)seq++
   packet={key,session,seq,ack,commands,join:!id}
  }
  let wait=160
  try{
   const res=await fetch('/play',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(packet),signal:AbortSignal.timeout(8500),cache:'no-store'})
   if(!res.ok){
    if(res.status===400){packet=null;queue.length=0;seq=0;ack=0;session=hex(16);id=null}
    throw new Error('Connection interrupted')
   }
   const reply=await res.json()
   if(reply.error==='busy'){wait=60+Math.random()*110;return}
   if(reply.error==='full'){status('Marlow is full. Waiting for a place…');wait=4000;return}
   if(reply.error==='expired'){
    status('Returning to High Street…')
    id=null;session=hex(16);seq=0;ack=0;packet=null;queue.length=0;return
   }
   if(reply.error==='rejoin'){
    paused=true;status('This adventurer is open in another tab. Reload here to resume.',true);return
   }
   if(!reply.frame||reply.seq!==seq)throw new Error('Missing turn')
   failures=0;packet=null
   if(reply.id!==id){id=reply.id;receive({type:'hello',id})}
   ack=reply.ack
   receive(reply.frame)
   for(const event of reply.events)receive(event)
   const period=document.hidden?2600:queue.length?65:reply.frame.players.length===1&&!reply.frame.me.goal&&!reply.frame.me.target?220:155
   wait=Math.max(0,period-(performance.now()-start))
  }catch(e){
   failures++
   if(failures===1)status('Reconnecting to Marlow…')
   wait=Math.min(4500,350*failures)
  }finally{running=false;schedule(wait)}
 }
 document.addEventListener('visibilitychange',()=>schedule(0))
 sync()
 return push
}
