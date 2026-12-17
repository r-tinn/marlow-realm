import {commission} from './deeds.js'
import {row} from './rowing.js'
import {harvest,interactAnimal,cookingInput} from './skills.js'
import {locked,food,armour} from './public/skills.js'
import {work} from './life.js'
import {actors, props, spawn, taverns, activeNPC, seeded, wild, inBrawl} from './public/world.js'
import {market,gifts,farmItems,skills,supplies,values,level,colours,names,styles,items} from './public/items.js'
import {route,clear} from './nav.js'
const randomUUID=()=>crypto.randomUUID()

const beasts=new Set(['dragon','demon','giant','darkmage'])
function territory(t){
 if(t.brawler)return inBrawl
 if(beasts.has(t.kind)||t.frontier&&t.kind==='loot')return wild
}
function allowed(t,p){
 const zone=territory(t)
 return !zone||zone(p.x,p.z)
}
// Detection radii in world tiles. Goblins on High Street and the quest
// bosses wait to be challenged. The pub crew guard their whole yard.
const sight={highwayman:7.5,skeleton:3.5,ghoul:5,giant:6.5,darkmage:7,dragon:8,demon:7}
const leash=14,chaseSteps=20
// Wilderness dens are at least 14 tiles apart. Keep idle patrols inside
// separate circles so the large models have room even as they pass.
const patrolRadius=4.25
function denial(p,t){
 return locked(p,t)||(t.kind==='knight'&&!p.knight?'First take the King’s commission beyond Borlase. See The Drowned Knight in your journal.':'')
}
const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
// Sample the same walkable grid used by navigation. A wall breaks both
// sight and attacks, so a pursuer has to run around it before striking.
function visible(a,b){
 const zone=territory(a)||territory(b)
 const steps=Math.ceil(distance(a,b)*4)
 for(let i=1;i<steps;i++){
  const x=a.x+(b.x-a.x)*i/steps,z=a.z+(b.z-a.z)*i/steps
  if(!clear(x,z)||zone&&!zone(x,z))return false
 }
 return true
}
function retreat(t){
 t.victim=undefined
 t.path=route(t,t.start.x,t.start.z,0,chaseSteps,territory(t))
}
const randint=n=>Math.floor(Math.random()*n)
const validColor=v=>typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v)
const face=(p,target)=>p.face=Math.atan2(target.x-p.x,target.z-p.z)
const clean=(v,n)=>typeof v==='string'?v.replace(/[<>\x00-\x1f]/g,'').trim().slice(0,n):''
const output=(p,msg)=>p.send({type:'log',msg})
const show=(p,t)=>p.send({type:'talk',id:t.id})
const maxHP=p=>30+2*(level(p.xp.combat)-1)+p.tier*5+(p.knight===3?8:0)
const maxMP=p=>20+(p.regatta===3?6:0)+(p.giants?8:0)+2*(level(p.xp.magic)-1)
const add=(p,k,n=1)=>{p.bag[k]=(p.bag[k]||0)+n;if(!p.bag[k])delete p.bag[k]}
const healed=(p,h=1000,m=1000)=>{p.hp=Math.min(maxHP(p),p.hp+h);p.mp=Math.min(maxMP(p),p.mp+m)}
function gain(p,k,n){
 const before=level(p.xp[k]);p.xp[k]+=n
 p.send({type:'xp',k,n})
 if(level(p.xp[k])>before){
  output(p,skills[k][0]+' reached level '+level(p.xp[k])+'!')
  p.send({type:'effect',id:p.id,fx:'level'})
 }
}
function stop(p){p.hunt=false;p.ingredient=null;p.path=[];p.target=null;p.action='';p.left=0;p.dir=null}
function animate(p,action,ticks){p.action=action;p.left=ticks;p.length=ticks}
function publicActor(p){
 const {id,x,z,face,name,color,appearance,hp,action,tier,kind}=p
 return {id,x:+x.toFixed(2),z:+z.toFixed(2),face:+(face||0).toFixed(2),action,progress:p.left?1-p.left/p.length:0,
  ...(kind==='player'?{kind,name,color,appearance,hp,tier,jerkin:!!p.bag.jerkin,max:maxHP(p),level:level(p.xp.combat)}:{hp})}
}
export function profile(p){
 const {name,color,appearance,xp,bag,tier,quest,buried,angler,school,visits,coins,mode,ward,fury,feast,giants,bank,bounty,regatta,knight,tavern,inn,charm,missing,trail}=p
 return {name,color,appearance,xp,bag,tier,quest,buried,angler,school,visits,coins,mode,ward,fury,feast,giants,bank,bounty,regatta,knight,tavern,inn,charm,missing,trail}
}
export class Game {
 constructor(){
  this.time=0;this.localRandom=seeded(1818);this.townsfolk=[];this.players=new Map();this.targets=new Map();this.fires=[]
  for(const data of [...actors,...props]){
   const c={...data,start:data,hp:data.max,hitters:new Set(),path:[],left:0,face:data.face??((data.x*23)%6)/2}
   this.targets.set(c.id,c)
   if(activeNPC(c))this.townsfolk.push(c)
  }
  this.thieves=[...this.targets.values()].filter(t=>t.job==='cutpurse')
 }
 broadcast(msg){for(const p of this.players.values())p.send(msg)}
 effect(p,fx,n,src){this.broadcast({type:'effect',id:p.id,fx,n,src:src?.id})}
 join(save,send){
  const defaults={regatta:0,knight:0,tavern:0,inn:'',charm:false,missing:0,trail:save?.visits?.length===6,bank:0,bounty:0,ward:0,fury:0,feast:false,giants:false,name:names[this.players.size%names.length],color:colours[this.players.size%colours.length],appearance:{style:'short',skin:'#d7986e',hair:'#51311c'},xp:Object.fromEntries(Object.keys(skills).map(k=>[k,0])),bag:{sword:1,axe:1,pick:1,rod:1,bread:3,potion:2},tier:0,quest:0,buried:0,angler:false,school:false,visits:[],coins:25,mode:'attack'}
  const p={...defaults,...save,xp:{...defaults.xp,...save?.xp},id:randomUUID().slice(0,8),kind:'player',send,...spawn,face:-.32,hit:0,cast:0}
  const taken=new Set([...this.players.values()].map(q=>q.name.toLowerCase()))
  const preferred=p.name
  for(let n=2;taken.has(p.name.toLowerCase());n++)p.name=preferred.slice(0,13)+' '+n
  for(let i=0;i<36&&[...this.players.values()].some(q=>distance(p,q)<.97);i++){p.x=(i%7)-3;p.z=spawn.z+Math.floor(i/7)-2}
  p.hp=maxHP(p);p.mp=maxMP(p);stop(p)
  this.players.set(p.id,p);p.send({type:'hello',id:p.id})
  this.broadcast({type:'log',msg:p.name+' arrived on High Street.'})
  return p
 }
 leave(p){
  this.players.delete(p.id)
  this.disengage(p)
  this.broadcast({type:'log',msg:p.name+' left Marlow.'})
 }
 disengage(p){
  for(const t of this.targets.values())if(t.max){
   t.hitters.delete(p.id)
   if(t.victim===p.id)retreat(t)
  }
 }
 find(id){return this.targets.get(id)||this.players.get(id)}
 command(p,b){
  if(!b||typeof b!=='object')return
  const {type,id,item}=b, t=this.find(id)
  if((p.voyage&&type!=='chat')||t?.voyage)return
  if(type==='chat'){
   const msg=clean(b.msg,150)
   if(msg && (!p.talked||Date.now()-p.talked>400)){p.talked=Date.now();this.broadcast({type:'chat',name:p.name,id:p.id,msg})}
  }else if(type==='edit'){
   const name=clean(b.name,16)
   if(!name)return output(p,'Choose a name first.')
   if([...this.players.values()].some(q=>q!==p&&q.name.toLowerCase()===name.toLowerCase()))return output(p,'That name is already in use.')
   if(validColor(b.color)&&validColor(b.skin)&&validColor(b.hair)&&styles.includes(b.style)){
    if(name!==p.name)this.broadcast({type:'log',msg:p.name+' is now called '+name+'.'})
    p.name=name;p.color=b.color;p.appearance={skin:b.skin,hair:b.hair,style:b.style}
    output(p,'Your adventurer has been updated.')
   }
  }else if(type==='walk'&&Number.isFinite(b.x)&&Number.isFinite(b.z)){
   stop(p);p.path=route(p,Math.round(b.x),Math.round(b.z))
  }else if(type==='move'&&Number.isFinite(b.x)&&Number.isFinite(b.z)){
   stop(p);if(b.x||b.z)p.dir={x:b.x,z:b.z,expires:this.time+7}
  }else if(type==='act'&&t&&t!==p){
   stop(p)
   if(t.down)return output(p,'Give that a moment to return.')
   const why=denial(p,t)
   if(why)return output(p,why)
   p.hunt=!!t.farm&&b.mode==='attack'
   if(t.kind==='fire'&&['meat','raw'].includes(item))p.ingredient=item
   p.target=t.id
   if(b.mode==='cast'||b.mode==='attack')p.mode=b.mode
   p.path=route(p,t.x,t.z,this.range(p,t))
  }else if(type==='stop')stop(p)
  else if(type==='mode' && ['cast','attack'].includes(b.mode)){p.mode=b.mode;output(p,p.mode==='cast'?'River bolt selected. Click a foe to cast.':'Melee selected. Click a foe to attack.')}
  else if(type==='emote'&&['dance','wave'].includes(b.emote)){stop(p);animate(p,b.emote,b.emote==='dance'?28:14)}
  else if(type==='spell')this.spell(p,b.spell)
  else if(type==='use'&&Object.hasOwn(items,item)&&p.bag[item])this.use(p,item)
  else if(type==='deal'&&t){
   if(t.down||distance(p,t)>4)return output(p,'Move closer first.')
   this.deal(p,t,b.choice,item)
  }
 }
 spell(p,k){
  if(this.time<p.cast)return output(p,'Your spell is still recharging.')
  if(k!=='home'&&k!=='heal'&&k!=='burst')return
  const cost=k==='home'?0:k==='heal'?6:9
  if(k==='burst'&&!p.school)return output(p,'Learn Tidal Wave at Borlase School.')
  if(p.mp<cost)return output(p,'You need more mana.')
  if(k==='heal'&&p.hp===maxHP(p))return output(p,'Already at full health.')
  const enemies=[...this.targets.values()].filter(t=>t.max&&!t.down&&allowed(t,p)&&!denial(p,t)&&distance(t,p)<7&&visible(p,t))
  if(k==='burst'&&!enemies.length)return output(p,'No enemies nearby.')
  if(k==='home'){stop(p);this.disengage(p);Object.assign(p,spawn);this.effect(p,'home');output(p,'You recall to High Street.')}
  if(k==='heal'){healed(p,16,0);this.effect(p,'heal');gain(p,'magic',10)}
  if(k==='burst'){
   for(const t of enemies)this.hurt(p,t,14+level(p.xp.magic),'cast')
   this.effect(p,'burst');gain(p,'magic',18)
  }
  p.mp-=cost;p.cast=this.time+20;animate(p,'cast',7)
 }
 use(p,k){
  const hp=food[k]
  if(k==='rune'){
   if(p.fury)return output(p,'Your flint rune is still active.')
   add(p,k,-1);p.fury=10;this.effect(p,'burst');return output(p,'Flint power! Your next ten hits deal 4 extra damage.')
  }
  if(k==='sword'){p.mode='attack';return output(p,'Melee selected.')}
  if(hp||k==='potion'){
   if(hp?p.hp===maxHP(p):p.mp===maxMP(p))return output(p,hp?'Already at full health.':'Mana is full.')
   healed(p,hp||0,hp?0:20);this.effect(p,hp?'heal':'mana');if(!p.action)animate(p,'eat',6)
  }else if(k==='bones'){
   stop(p);animate(p,'bury',10);gain(p,'spirit',22);p.buried++
   this.effect(p,'spirit');output(p,'You bury the bones. The earth falls quiet.')
   if(p.quest===1&&p.buried>=3){p.quest=2;output(p,'Return to Brother Ash at All Saints’ Church.')}
  }else if(k==='logs'){
   if(p.z>74&&p.z<121||this.fires.some(f=>distance(f,p)<2))return output(p,'Find a clear spot for your fire.')
   // Set the fire beside the cook. Check the intervening ground as well as
   // the destination so it cannot land through a wall or over the river.
   const at=[0,1,-1,2,-2,3,-3,4].map(i=>{
    const a=p.face+i*Math.PI/4
    return {x:p.x+1.55*Math.sin(a),z:p.z+1.55*Math.cos(a)}
   }).find(v=>clear(v.x,v.z)&&clear((v.x+p.x)/2,(v.z+p.z)/2)&&(v.z<=74||v.z>=121)&&
    !this.fires.some(f=>distance(f,v)<2)&&![...this.players.values()].some(q=>distance(q,v)<.9)&&
    ![...this.targets.values()].some(t=>!t.down&&distance(t,v)<1.1))
   if(!at)return output(p,'Find a clear spot for your fire.')
   stop(p);face(p,at);animate(p,'fire',8)
   const f={id:'f'+randomUUID().slice(0,8),...at,kind:'fire',verb:'Cook at',name:p.name+'’s fire',end:this.time+600}
   this.fires.push(f);this.targets.set(f.id,f);gain(p,'cooking',6);output(p,'Your fire will burn for one minute.')
  }else if(k==='raw'||k==='meat'){
   const f=[...this.targets.values()].filter(t=>t.kind==='fire'&&distance(p,t)<4).sort((a,b)=>distance(p,a)-distance(p,b))[0]
   if(f)return this.command(p,{type:'act',id:f.id,item:k})
   return output(p,'Click a campfire or light a log first.')
  }else return output(p,items[k][1])
  add(p,k,-1)
 }
 deal(p,t,k,item){
  const job=t.job||t.kind
  const pay=n=>{if(p.coins<n){output(p,'Not enough gold.');return false}p.coins-=n;return true}
  if(job==='cutpurse'&&k==='recover'&&p.missing){
   const sum=p.missing;p.coins+=sum;p.missing=0;p.grace=this.time+600
   output(p,'You recover '+sum+' gold. The thief gives you a sheepish grin.')
  }else if(job==='market'&&t.tanner&&k==='tan'){
   const count=item==='all'?(p.bag.hide||0):1
   if(!p.bag.hide)return output(p,'Bring a hide from a cow or sheep.')
   if(!pay(count))return
   add(p,'hide',-count);add(p,'leather',count)
   this.effect(p,'level')
   output(p,t.name+' tans '+count+' × hide into leather for '+count+' gold.')
  }else if(job==='market'&&t.tanner&&k==='stitch'){
   if(!(p.bag.leather>=3))return output(p,'You need three pieces of leather for a jerkin.')
   add(p,'leather',-3);add(p,'jerkin')
   this.effect(p,'level')
   output(p,'Your leather jerkin is ready. Carry one to reduce damage by 1.')
  }else if(job==='bank'&&['deposit','withdraw'].includes(k)){
   const from=k==='deposit'?'coins':'bank', to=from==='coins'?'bank':'coins'
   if(!['10','100','all'].includes(item))return
   const amount=item==='all'?p[from]:Number(item)
   if(!amount||p[from]<amount)return output(p,'Not enough gold for that transfer.')
   p[from]-=amount;p[to]+=amount
   return output(p,(k==='deposit'?'Deposited ':'Withdrew ')+amount+' gold. Bank balance '+p.bank+'.')
  }else if(job==='bank'&&k==='bounty'&&p.bounty===3){
   p.bounty=4;p.coins+=180;add(p,'rune',3);this.effect(p,'level')
   return output(p,'Bounty collected! 180 gold and three flint runes.')
  }else if(job==='player'&&p!==t&&k==='give'&&gifts.includes(item)){
   if(item==='coins'){if(!pay(5))return;t.coins+=5}
   else{if(!p.bag[item])return;add(p,item,-1);add(t,item)}
   const gift=item==='coins'?'5 gold':items[item][0]
   output(p,'Gave '+gift+' to '+t.name+'.');output(t,p.name+' gave you '+gift+'.');this.effect(t,'level')
  }else if(job==='baker'&&k==='feast'&&!p.feast){
   if(level(p.xp.farming)<2)return output(p,'You need Farming level 2. Try harvesting grain and tending animals.')
   if(!p.bag.loaf||!p.bag.egg||!p.bag.milk)return output(p,'Bring Betty a mill loaf, an egg and some milk.')
   for(const k of ['loaf','egg','milk'])add(p,k,-1)
   p.coins+=45;p.feast=true;add(p,'pie',3);gain(p,'cooking',64);this.effect(p,'level')
   output(p,'Quest complete • The Regatta Feast! 45 gold, 3 pies and double baking.')
  }else if(job==='school'&&k==='giants'&&!p.giants){
   if(!(p.bag.shard>=3))return output(p,'Bring Master Alder three river shards.')
   add(p,'shard',-3);p.giants=true;add(p,'rune',3);gain(p,'magic',85);healed(p,0)
   this.effect(p,'level');output(p,'Quest complete • The River Stones! +8 maximum mana and 3 flint runes.')
  }else if(job==='captain'&&k==='quest'&&p.quest===0){
   p.quest=p.buried>=3?2:1;output(p,'Quest started • The Restless Bell')
  }else if(job==='church'&&k==='quest'&&p.quest===2){
   p.quest=3;healed(p);add(p,'pie',3);output(p,'Brother Ash gives you three pies. Seek the Bell Thief across the bridge.')
  }else if(job==='captain'&&k==='quest'&&p.quest===4){
   p.quest=5;p.tier=2;add(p,'bell',-1);p.coins+=125;healed(p);this.effect(p,'level')
   this.broadcast({type:'log',msg:p.name+' restored the bell of All Saints’!'})
   output(p,'Quest complete • Gilded armour and 125 gold received.')
  }else if(job==='angler'&&k==='offer'&&!p.angler){
   if(level(p.xp.fishing)<2)return output(p,'You need Fishing level 2. Try fishing on the Thames by Higginson Park.')
   if(!(p.bag.raw>=2))return output(p,'Catch two raw trout for Nell.')
   add(p,'raw',-2);p.angler=true;p.coins+=30;gain(p,'fishing',50);this.effect(p,'level');output(p,'Nell pays 30 gold. You can now catch two trout at once.')
  }else if(['school','altar'].includes(job)&&k==='offer'&&!p.school){
   if(level(p.xp.wood)<2||level(p.xp.mining)<2)return output(p,'You need level 2 in Woodcutting and Mining.')
   if(!p.bag.logs||!p.bag.ore)return output(p,'Bring one log and one ore to Borlase.')
   add(p,'logs',-1);add(p,'ore',-1);p.school=true;gain(p,'magic',60);this.effect(p,'level');output(p,'Spell learned • Tidal Wave')
  }else if(['smith','anvil'].includes(job)&&k==='forge'&&p.tier<2){
   if(!(p.bag.logs>=2&&p.bag.ore>=3))return output(p,'You need 2 logs and 3 ore.')
   if(!pay(10))return
   add(p,'logs',-2);add(p,'ore',-3);gain(p,'smithing',70);p.tier++;healed(p);animate(p,'hammer',10);this.effect(p,'level');output(p,'You forge and equip a new blade and armour.')
  }else if(k==='rest'&&['church','ivy','keys',...taverns].includes(job)){
   if(job!=='church'&&job!==p.inn&&!pay(2))return
   healed(p);this.effect(p,'heal');output(p,'You feel refreshed. Health and mana restored.')
  }else if(k==='buy'&&((job==='market'&&Object.hasOwn(market,item))||(job==='sainsburys'&&Object.hasOwn(supplies,item))||([...taverns,'ivy','keys'].includes(job)&&item==='pie'))){
   if(!pay(market[item]))return
   add(p,item);output(p,'Bought '+items[item][0]+'.')
  }else if(k==='sell'&&['sainsburys','market'].includes(job)&&Object.hasOwn(values,item)&&p.bag[item]){
   p.coins+=values[item];add(p,item,-1);output(p,'Sold '+items[item][0]+' for '+values[item]+' gold.')
  }else commission(this,p,t,k,{add,output,stop,gain,healed})
 }
 range(p,t){
  // Approach through the entrance before casting. Players on the safe
  // road and beasts behind the boundary cannot damage each other.
  if(!allowed(t,p))return 0
  if(t.kind==='duck')return 9
  if(!t.farm&&['cow','sheep'].includes(t.kind))return 13
  if(t.max){
   const reach=p.mode==='cast'?8:2.25
   return distance(p,t)<=reach+.01&&!visible(p,t)?0:reach
  }
  return t.kind==='spot'?3:2.25
 }
 interact(p,t){
  if(t.max){
   if(this.time<p.hit)return
   if(p.mode==='cast'&&p.mp<2){p.mode='attack';output(p,'Out of mana. Switching to melee.');return}
   const spell=p.mode==='cast'
   if(spell){p.mp-=2;gain(p,'magic',7)}
   const dmg=(p.fury?4:0)+(spell?7:4)+p.tier*3+level(p.xp[spell?'magic':'combat'])+randint(4)
   if(p.fury)p.fury--
   animate(p,p.mode,7);p.hit=this.time+10;this.hurt(p,t,dmg,p.mode)
   return
  }
  if(t.kind==='prayer'){
   stop(p)
   const capacity=5+level(p.xp.spirit)
   if(p.ward>=capacity&&p.mp===maxMP(p))return output(p,'Your blessing and mana are full.')
   animate(p,'pray',17);p.ward=capacity;healed(p,0)
   this.effect(p,'spirit');return output(p,'You kneel in prayer. Mana restored. '+capacity+' blows will be softened.')
  }
  if(p.hunt&&t.farm)return interactAnimal(this,p,t,{add,gain,stop,animate})
  if(t.farm){
   t.pause=this.time+20
   stop(p)
   const k=farmItems[t.kind]
   p.tended??={}
   if(p.tended[t.id]>this.time)return output(p,'Give this animal a little time.')
   p.tended[t.id]=this.time+160;animate(p,'harvest',11)
   add(p,k);gain(p,'farming',12);output(p,'You collect '+items[k][0]+'.');return
  }
  const action={wheat:'harvest',mill:'harvest',oven:'bake',tree:'chop',rock:'mine',spot:'fish',fire:'cook'}[t.kind]
  if(action){
   if(t.kind==='mill'&&!p.bag.wheat){output(p,'Harvest some wheat in the field east of the mill.');return stop(p)}
   if(t.kind==='oven'&&!p.bag.flour){output(p,'First grind your wheat at the windmill.');return stop(p)}
   if(t.kind==='fire'){
    p.ingredient=cookingInput(p)
    if(!p.ingredient){output(p,'Bring raw meat or trout to cook.');return stop(p)}
   }
   animate(p,action,t.kind==='spot'?24:16)
   return
  }
  stop(p)
  if(t.kind==='loot'){
   const n=t.item==='coins'?(inBrawl(t.x,t.z)?20:5):1
   if(t.item==='coins')p.coins+=n
   else add(p,t.item)
   t.down=this.time+450;animate(p,'harvest',6)
   return output(p,'You pick up '+(n>1?n+' × ':'')+items[t.item][0]+'.')
  }
  if(t.kind==='bones'){add(p,'bones');t.down=this.time+300;output(p,'You pick up bones. Bury them from your pack.');return}
  if(['cow','sheep','duck'].includes(t.kind)){animate(p,'wave',12);output(p,{cow:'Mooo! A soft nose nudges your hand.',sheep:'Baa! A tuft of wool sticks to your glove.',duck:'The duck snaps up a few crumbs.'}[t.kind]);return}
  if(taverns.includes(t.job)&&!p.visits.includes(t.job)){
   p.visits.push(t.job);output(p,'Tavern trail • '+p.visits.length+' of 6 stamps')
  }
  if(taverns.includes(t.job)&&p.visits.length===6&&!p.trail){
   if(level(p.xp.cooking)<2)output(p,'All stamps collected. Train Cooking to level 2, then revisit any trail pub.')
   else{p.trail=true;p.coins+=75;add(p,'pie',4);this.effect(p,'level');output(p,'Tavern trail complete! 75 gold and 4 pies.')}
  }
  if(t.duties&&t.duties.length>1){t.pause=this.time+38;t.action='';t.left=0;face(t,p)}
  show(p,t)
 }
 harvest(p,t){
  harvest(this,p,t,{add,gain,stop})
 }
 hurt(p,t,n,attack){
  if(t.down||!allowed(t,p)||denial(p,t))return
  t.hp-=n;t.hitters.add(p.id)
  this.effect(t,attack,n,p);gain(p,'combat',5)
  if(t.hp>0){
   if(t.kind==='knight'&&t.hp<=t.max/2&&t.hp+n>t.max/2){
    this.effect(t,'burst')
    for(const id of t.hitters){const v=this.players.get(id);if(v)output(v,'The knight calls the flood! Brace for stronger magic.')}
   }
   return
  }
  t.down=this.time+(t.kind==='warden'?300:150)
  // Roll once per kill so everyone who earned credit shares the same drop.
  const flint=t.frontier&&randint(3)===0
  for(const id of t.hitters){
   const q=this.players.get(id)
   if(!q||q.voyage||!allowed(t,q)||distance(q,t)>18)continue
   q.coins+=t.reward;add(q,'bones');gain(q,'combat',t.reward*2)
   output(q,t.name+' defeated. +'+t.reward+' gold and bones.')
   if(!t.frontier&&['dragon','demon'].includes(t.kind)&&q.bounty<4){
    q.bounty|=t.kind==='dragon'?1:2
    output(q,q.bounty===3?'Both beasts defeated. Collect your bounty at Marlow Bank!':'Bounty mark earned. Check your journal for the other beast.')
   }
   if(beasts.has(t.kind)){add(q,'shard');output(q,'A river shard glints in the dust. You pocket it.')}
   if(flint){add(q,'rune');output(q,'You find a flint rune among the spoils.')}
   if(t.kind==='knight'&&q.knight===1){
    q.knight=2;add(q,'crest');output(q,'Quest updated • Return the crest to Sergeant Hart beyond Borlase.')
   }
   if(t.kind==='warden'&&q.quest===3){q.quest=4;add(q,'bell');output(q,'You recovered the bell! Take it to Captain Wren.')}
   if(q.target===t.id)stop(q)
  }
  t.hitters.clear();t.victim=undefined
 }
 enemy(t){
  if(t.left>0&&!--t.left)t.action=''
  // Aggression never grants kill credit. Only damaging an enemy adds
  // someone to hitters. Keep chasing a fleeing target beyond sight range,
  // but break off at the leash, the water or the edge of a guarded area.
  const radius=t.frontier?9:sight[t.kind]||0
  let victim,nearest=Infinity
  for(const q of this.players.values()){
   if(!t.brawler&&(Math.abs(t.x-q.x)>11||Math.abs(t.z-q.z)>11))continue
   if(q.voyage||!allowed(t,q))continue
   const d=distance(t,q)
   if(d>=nearest)continue
   if(!t.brawler){
    if(d>11||distance(t.start,q)>leash)continue
    const engaged=t.victim===q.id||t.hitters.has(q.id)
    if(!engaged&&(!radius||d>radius||!visible(t,q)))continue
   }
   victim=q;nearest=d
  }
  if(victim&&t.victim!==victim.id){
   t.victim=victim.id;t.path=[]
   if(radius&&!t.hitters.has(victim.id)&&!(victim.warned>this.time)){
    output(victim,t.kind==='highwayman'?'Stand and deliver! A highwayman is after you.':t.name+' is after you!')
    victim.warned=this.time+40
   }
  }
  if(victim){
   face(t,victim)
   const drake=t.kind==='dragon',magic=t.kind==='darkmage'||t.kind==='knight'&&t.hp<=t.max/2
   if(nearest>(drake?8:magic?7:2.35)||!visible(t,victim)){
    if(!t.path.length||this.time%6===0)t.path=route(t,victim.x,victim.z,.75,chaseSteps,territory(t))
    if(!t.brawler&&t.path.length&&distance(t.start,t.path[0])>leash)return retreat(t)
    this.advance(t,t.kind==='highwayman'? .45 : .32)
   }else if(!t.hit||this.time>=t.hit){
    const style=drake?'flame':magic?'cast':'attack';t.path=[];animate(t,drake?'cast':style,drake?13:8);t.hit=this.time+(drake?21:16)
    const n=Math.max(1,t.damage+(magic&&t.kind==='knight'?3:0)-randint(3)-armour(victim)-(victim.ward?3:0))
    if(victim.ward&&!--victim.ward)output(victim,'Your blessing fades.')
    victim.hp-=n;this.effect(victim,style,n,t)
    if(victim.hp<=0){
     stop(victim);this.disengage(victim);victim.brawl=false;Object.assign(victim,spawn);healed(victim)
     this.effect(victim,'home');output(victim,'You wake on High Street. '+t.name+' defeated you. All your items are safe.')
    }
   }
  }else{
   if(t.victim)retreat(t)
   if(this.time%20===0){
    t.hp=Math.min(t.max,t.hp+2)
    if(t.hp===t.max)t.hitters.clear()
   }
   if(beasts.has(t.kind))return this.patrol(t)
   if(distance(t,t.start)>(t.brawler?2:4)&&!t.path.length)retreat(t)
   if(!t.path.length&&randint(95)===0){
    const x=t.start.x+randint(7)-3,z=t.start.z+randint(7)-3
    if(clear(x,z)){const r=route(t,x,z,0,5,territory(t));if(r.at(-1)?.x===x&&r.at(-1).z===z)t.path=r}
   }
   this.advance(t,.11)
  }
 }
 patrol(t){
  if(!t.path.length){
   if(distance(t,t.start)>patrolRadius)retreat(t)
   else{
    t.pause??=this.time+randint(35)
    if(this.time<t.pause)return
    for(let i=0;i<10;i++){
     const x=t.start.x+randint(9)-4,z=t.start.z+randint(9)-4
     if(!wild(x,z)||distance(t,{x,z})<2||distance(t.start,{x,z})>patrolRadius)continue
     if(!clear(x,z)||!clear(x-1,z)||!clear(x+1,z)||!clear(x,z-1)||!clear(x,z+1))continue
     // Never flood the surrounding map for a short idle walk.
     const path=route(t,x,z,0,9,wild)
     if(path.at(-1)?.x!==x||path.at(-1).z!==z||path.some(v=>distance(t.start,v)>patrolRadius))continue
     t.path=path
     break
    }
   }
  }
  this.advance(t,.14)
  if(!t.path.length)t.pause=this.time+20+randint(40)
 }
 advance(p,speed){
  const step=p.path[0]
  if(!step)return
  if(!allowed(p,step)){p.path=[];return}
  const d=distance(p,step)
  face(p,step)
  if(d<=speed){p.x=step.x;p.z=step.z;p.path.shift()}
  else {p.x+=speed*(step.x-p.x)/d;p.z+=speed*(step.z-p.z)/d}
 }
 tickPlayer(p){
  if(p.voyage){
   const result=row(p)
   if(result==='regatta'&&p.regatta===1){
    p.regatta=2;add(p,'pennant');this.effect(p,'level')
    output(p,'Quest updated • You won the pennant! Deliver it to Captain Wren.')
   }else if(result)output(p,'You tie up at the opposite landing.')
   return
  }
  const brawl=inBrawl(p.x,p.z)
  if(brawl&&!p.brawl)output(p,'Brawl! Run west over the red line to escape the Oarsman crew.')
  if(!brawl&&p.brawl){
   if(this.find(p.target)?.brawler)stop(p)
   output(p,'The brawlers turn back. You’re safe.')
  }
  p.brawl=brawl
  if(p.x>-44&&p.x<-21&&p.z>=-30&&p.z<0&&!p.missing&&p.coins&&!(p.grace>this.time)){
   const thief=this.thieves.find(t=>distance(p,t)<2.4)
   if(thief){
    p.missing=Math.min(p.coins,3);p.coins-=p.missing;p.grace=this.time+600
    face(thief,p);this.effect(p,'wood')
    output(p,thief.name+' pinched '+p.missing+' gold! Talk to either pickpocket to recover it.')
   }
  }
  if(this.time%20===0)healed(p,0,1)
  if(this.time%60===0&&!p.target)healed(p,1,0)
  if(p.dir){
   const {x,z,expires}=p.dir,a=Math.atan2(x,z)
   p.face=a
   const X=p.x+.63*Math.sin(a),Z=p.z+.63*Math.cos(a)
   if(clear(X,p.z))p.x=X
   if(clear(p.x,Z))p.z=Z
   if(this.time>=expires)p.dir=null
   return
  }
  const t=this.find(p.target)
  if(p.target&&(!t||t.down||t.voyage)){stop(p);return}
  if(p.left){
   p.left--
   if(!p.left){
    if(t&&['harvest','bake','chop','mine','fish','cook'].includes(p.action))this.harvest(p,t)
    p.action=''
   }
   return
  }
  if(t&&distance(p,t)<=this.range(p,t)+.01){
   p.path=[];face(p,t);this.interact(p,t)
  }else{
   // Faraway patrols stay close to their dens. Replan on the final
   // approach instead of searching across the map on every patrol step.
   const track=t&&this.time%7===0&&(!t.frontier||p.path.length<=16)
   if(t&&(!p.path.length||track&&distance(p.path.at(-1),t)>this.range(p,t)+.2)){
    p.path=route(p,t.x,t.z,this.range(p,t))
    if(!p.path.length){output(p,'You cannot reach that from here.');return stop(p)}
   }
   this.advance(p,.68)
  }
 }
 tick(){
  this.time++
  for(const f of this.fires)if(f.end<=this.time)this.targets.delete(f.id)
  this.fires=this.fires.filter(f=>f.end>this.time)
  for(const t of this.targets.values()){
   if(t.down&&t.down<=this.time){t.down=0;t.hp=t.max;t.x=t.start.x;t.z=t.start.z;t.path=[];t.left=0;t.action=''}
   if(!t.down&&t.max)this.enemy(t)
  }
  for(const t of this.townsfolk)if(!t.down){
   if(t.farm&&t.hp&&t.pause<=this.time)t.hp=undefined
   work(this,t)
  }
  for(const p of this.players.values())this.tickPlayer(p)
 }
 publish(){
  const moving=[...this.targets.values()].filter(t=>t.max&&!t.down).map(publicActor)
  const locals=this.townsfolk.filter(t=>!t.down).map(publicActor)
  const players=[...this.players.values()].map(publicActor)
  const down=[...this.targets.values()].filter(t=>t.down).map(t=>t.id)
  for(const p of this.players.values()){
   const me={...profile(p),mp:p.mp,maxMP:maxMP(p),target:p.target,goal:p.path.at(-1)}
   p.send({type:'state',time:this.time,players,moving,locals,down,me,fires:this.fires})
  }
 }
}
