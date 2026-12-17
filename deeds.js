import {accepts,stories,checklist,charm,serve} from './public/contracts.js'
import {buildings} from './public/world.js'
import {embark} from './rowing.js'

export function commission(game,p,t,k,{add,output,stop,gain,healed}){
 const job=t.job||t.kind
 if((k==='crossing'||k==='regatta'&&p.regatta===1)&&['ferry','ferrysouth'].includes(job)){
  const side=job==='ferry'?0:1
  if([...game.players.values()].some(q=>q.voyage?.side===side&&q.voyage.tick<28)){
   return output(p,'The next skiff will be ready in a moment.')
  }
 }
 const take=step=>{
  const missing=checklist(p,step).find(r=>!r.met)
  if(missing){
   output(p,'You need '+missing.name+' '+missing.target+' (currently '+missing.current+').')
   return false
  }
  for(const [item,n] of Object.entries(step.goods||{}))add(p,item,-n)
  p.coins-=step.gold||0
  return true
 }
 if(k==='charm'&&['anvil','smith'].includes(job)&&!p.charm){
  if(!take(charm))return
  p.charm=true;gain(p,'smithing',140);game.effect(p,'level')
  return output(p,'You equip the silver yew brooch. It absorbs one damage per hit.')
 }
 if(k==='serve'&&p.inn===job){
  if(!take(serve))return
  p.coins+=45;gain(p,'cooking',42)
  return output(p,'Supper sold out! You collect 45 gold from the till.')
 }
 if(k==='crossing'&&['ferry','ferrysouth'].includes(job)){
  stop(p);embark(p,t,'cross')
  return output(p,'You push away from the landing. The crossing is free.')
 }
 if(!Object.hasOwn(stories,k))return
 const {title,steps,reward}=stories[k],stage=p[k],step=steps[stage]
 if(!accepts(job,step)||job==='knight'||!take(step))return
 if(k==='regatta'&&stage===1){
  stop(p);embark(p,t,'regatta')
  return output(p,'You head upstream for the golden pennant.')
 }
 p[k]++
 game.effect(p,'level')
 if(p[k]<steps.length)return output(p,'Quest updated • '+steps[p[k]].title+'. See your journal (J).')
 if(k==='regatta')p.coins+=90
 if(k==='knight')p.coins+=150
 if(k==='tavern'){
  add(p,'charter');p.inn=job
  game.broadcast({type:'log',msg:p.name+' now keeps the keys to '+buildings[job]+'!'})
 }
 healed(p)
 output(p,'Quest complete • '+title+'! '+reward+'.')
}
