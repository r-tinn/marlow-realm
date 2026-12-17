import './stone.js'
import {nearBrawl} from './lanes.js'
import {northAngle} from './streets.js'
import {stories,accepts,checklist,charm,serve} from './contracts.js'
import {food,armour,locked,requirement,resourceKey,resources} from './skills.js'
import {makeView} from './view.js'
import {drawMap,mapPoint} from './map.js'
import {icon} from './icons.js'
import {audio,titles} from './audio.js'
import {cartAt,freight} from './traffic.js'
import {actors,props,taverns,pubs,region,buildings,wild,inBrawl} from './world.js'
import {market,gifts,items,skills,level,need,gear,quests,supplies,values,styles,colours} from './items.js'
const $=id=>document.getElementById(id)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const attr=(key,value)=>' data-'+key+'="'+esc(value)+'"'
const isSmall=()=>matchMedia('(max-width:620px),(max-height:465px)').matches
const panels={combat:'Combat',skills:'Skills',quests:'Quests',bag:'Backpack',equipment:'Equipment',prayer:'Prayer',book:'Magic',edit:'Adventurer',friends:'Friends',market:'Market',map:'World map',settings:'Settings',emotes:'Emotes',music:'Music'}
const spells={bolt:['River bolt','2 mana per cast. Select, then click an enemy.'],heal:['Mend','Restore 16 health for 6 mana.'],burst:['Tidal Wave','Hit nearby enemies for 9 mana. Learn at Borlase.'],home:['Recall','Return to High Street for free.']}
const pref=k=>localStorage.getItem('marlow-'+k)
const remember=(k,v)=>localStorage.setItem('marlow-'+k,v)
let view,ws,id,data,player,me,qtarget,lan=[],menuTarget,dialogue,editing,toastTimer,prev='',filter='all',log=[],selected='bag'
let quality=pref('quality')!=='false',showNames=pref('names')==='true'
const keys=new Set()
function send(type,extra={}){
 if(ws?.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type,...extra}))
 else toast('Reconnecting to Marlow…')
}
const tell=(id,mode)=>send('act',{id,mode})
const walk=pos=>{if(pos){send('walk',{x:pos.x,z:pos.z});audio.play('walk')}}
const jobTarget=job=>actors.find(t=>t.job===job||t.kind===job)
function find(id){return data.players.find(t=>t.id===id)||actors.find(t=>t.id===id)||props.find(t=>t.id===id)||data.fires.find(t=>t.id===id)}
function questTarget(){
 if(me.quest===5)return null
 if(me.quest===1){
  const bone=props.find(t=>t.kind==='bones'&&t.x>0&&!data.down.includes(t.id))
  return bone||{x:16,z:53}
 }
 const q=jobTarget(quests[me.quest][3])
 return data.moving.find(t=>t.id===q.id)||q
}
function toast(msg){
 $('notice').textContent=msg;clearTimeout(toastTimer)
 toastTimer=setTimeout(()=>$('notice').textContent='',2900)
}
function history(){
 $('history').innerHTML=log.filter(m=>filter==='all'||filter===m.channel).map(m=>m.html).join('')
 $('history').scrollTop=$('history').scrollHeight
}
function line(msg,name,style){
 log.push({channel:name?'chat':'game',html:'<div class="'+(style||(name?'playerText':'info'))+'">'+(name?'<b>'+esc(name)+':</b>  ':'')+esc(msg)+'</div>'})
 if(log.length>120)log.shift()
 history()
}
function gain(k,n){
 const el=document.createElement('div')
 el.innerHTML=icon(skills[k][1])+'+'+n+' '+skills[k][0]+' XP'
 $('xp').replaceChildren(el);setTimeout(()=>el.remove(),2400)
}
function connect(){
 ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play')
 ws.onopen=()=>send('join',{key:sessionStorage.getItem('adventurer')||pref('key'),world:new URLSearchParams(location.hash.slice(1)).get('invite')})
 ws.onclose=e=>{
  if(e.code===4003){$('loading').hidden=false;$('status').textContent='This world requires a private invite link from its host.';return}
  $('online').textContent='Offline'
  if(!data)$('status').textContent='Waiting for the Marlow game server…'
  else toast('Connection lost. Rejoining…')
  keys.clear();setTimeout(connect,2500)
 }
 ws.onmessage=e=>{
  const m=JSON.parse(e.data)
  if(m.type==='key'){
   lan=m.lan;sessionStorage.setItem('adventurer',m.key)
   if(!pref('key'))remember('key',m.key)
  }
  if(m.type==='hello'){lastHoof=-10;if(id){dismiss();prev='';$('menu').textContent=''}id=m.id}
  if(m.type==='state'){
   data=m;me=m.me;player=m.players.find(t=>t.id===id);qtarget=questTarget()
   view.sync(m,id,qtarget)
   refresh()
   $('loading').hidden=true
  }
  if(m.type==='log'){
   line(m.msg)
   if(m.msg.includes('Quest')||m.msg.includes('restored the bell'))audio.play(m.msg.includes('bell')?'bell':'quest')
   if(/^(Deposited|Withdrew)/.test(m.msg)||m.msg.startsWith('Bought')||m.msg.startsWith('Sold'))audio.play('coins')
   if(/^(Brawl!|You wake)|after you/.test(m.msg)){dismiss();document.body.classList.remove('drawer')}
   if(m.msg.includes('arrived on High Street')||m.msg.includes('left Marlow'))return
   if(!$('modal').hidden||filter==='chat'||/already|enough|need|requires|commission|pinched|after you|brawl|safe|skiff|clear spot|pennant|stronger magic|defeated|received|reached|quest|bury|learn|out of|cannot|recovered/i.test(m.msg))toast(m.msg)
  }
  if(m.type==='chat'){
   line(m.msg,m.name);view.bubble(m.id,m.msg)
   if(m.id!==id)audio.play('chat')
  }
  if(m.type==='xp')gain(m.k,m.n)
  if(m.type==='effect'){
   view.effect(m)
   if(m.id===id||m.src===id||data?.me.target===m.id){
    const sounds={flame:'fireball',attack:m.id===id?'hurt':'attack',cast:'spell',wood:'chop',mining:'mine',fishing:'fish',cooking:'cook',spirit:'bury',level:'level'}
    audio.play(sounds[m.fx]||'spell')
   }
  }
  if(m.type==='talk'){audio.play('talk');talk(m.id)}
 }
}
function mapState(){return {player,players:data.players,down:data.down,angle:view.angle,goal:me.goal,enemies:data.moving,quest:me.quest?qtarget:null}}
function maps(){
 if(!player)return
 drawMap($('mini'),mapState())
 $('needle').style.transform='rotate('+(view.angle-northAngle)+'rad)'
 if($('world'))drawMap($('world'),mapState(),true)
}
const tabs=Object.entries(panels).map(([k,v])=>'<button'+attr('do',k)+attr('tip',v)+' aria-label="'+v+'">'+icon(k)+'</button>')
$('primary').innerHTML=tabs.slice(0,7).join('')
$('secondary').innerHTML=tabs.slice(7).join('')
let lastHoof=-10
function refresh(){
 const {x,z}=player
 const locationName=region(x,z)
 const score=wild(x,z)||z>121||z>44&&z<72&&x>7?3:z>=35||x< -44&&z>0?1:z< -43||taverns.some(k=>buildings[k]===locationName)?2:0
 audio.setArea(score)
 if(data.time-lastHoof>=4&&freight.some(({offset})=>{
  const cart=cartAt(data.time*.1,offset)
  return Math.hypot(x-cart.x,z-cart.z)<8
 })){lastHoof=data.time;audio.play('hoof')}
 const trouble=inBrawl(x,z)
 const danger=wild(x,z)
 if(danger&&$('wild').hidden)line('Wilderness! Monsters attack on sight. Press 5 to recall.')
 $('wild').textContent=trouble?'⚠ Brawl · Run west':nearBrawl(x,z)?'Brawl east of red line':'☠ Wilderness'
 $('wild').hidden=!danger&&!trouble&&!nearBrawl(x,z)
 $('area').textContent=locationName
 $('online').textContent=data.players.length+' online'
 $('name').textContent=player.name
 $('hpText').textContent=player.hp
 $('hpText').style.color=player.hp<player.max*.35?'#ff6439':'#92fb5c'
 $('mpText').textContent=me.mp
 $('health').title=player.hp+' / '+player.max+' health • Eat (4)'
 $('mana').title=me.mp+' / '+me.maxMP+' mana • Spells'
 let action={board:'At the landing',row:'Rowing the Thames',pray:'Praying',bake:'Baking',harvest:'Gathering',hammer:'Smithing',attack:'Fighting',cast:'Casting',mine:'Mining',chop:'Chopping',fish:'Fishing',cook:'Cooking',fire:'Lighting a fire',bury:'Burying bones',dance:'Dancing',wave:'Waving',eat:'Eating'}[player.action]
 let target=find(me.target)
 if(!action&&target)action=(target.damage&&!me.goal?'Fighting ':'Approaching ')+target.name
 $('doing').textContent=action||''
 $('task').textContent=me.quest===5?'Done':me.quest===1?Math.min(3,me.buried)+'/3 bones':'Track'
 $('objective').title=quests[me.quest][1]
 maps()
 const signature=JSON.stringify([selected==='music'?audio.title:'',me.bag,me.quest,me.coins,me.bank,me.regatta,me.tavern,me.knight,me.charm,me.inn,me.trail,me.missing,me.bounty,me.mode,me.xp,me.visits,me.angler,me.school,me.tier,me.ward,me.fury,me.feast,me.giants,player.name,selected==='combat'?player.hp:0,data.players.map(p=>[p.id,p.name,p.level])])
 if(prev!==signature){
  prev=signature;renderPanel()
  if(dialogue)talk(dialogue,true)
 }
}
function header(title,k,close='dismiss'){
 return '<div class="header">'+(k?icon(k):'')+'<h2>'+esc(title)+'</h2><button class="close" data-do="'+close+'" aria-label="Close">×</button></div>'
}
function button(key,text,img,detail='',type=''){
 return '<button class="action '+type+'"'+attr('do',key)+'>'+(img?icon(img):'')+'<span>'+esc(text)+'</span>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</button>'
}
function slot(k,action,n,key,chosen=false){
 if(!k)return '<button class="slot" disabled></button>'
 const [name,desc]=spells[k]||items[k]
 const title=k==='sword'?gear[me.tier]:name
 return '<button class="slot'+(chosen?' on':'')+'"'+attr('do',action)+attr('tip',title)+attr('hint',desc)+attr('aria',title)+' aria-label="'+esc(title)+'">'+icon(k)+(key?'<kbd>'+key+'</kbd>':'')+(n?'<small>'+n+'</small>':'')+'</button>'
}
function inventory(){
 const pack=['coins','axe','pick','rod','bread','sword','potion',...Object.keys(me.bag).filter(k=>!['axe','pick','rod','bread','sword','potion'].includes(k))].filter(k=>k==='coins'||me.bag[k])
 return '<div class="slots" style="--rows:'+Math.max(7,Math.ceil(pack.length/4))+'">'+Array.from({length:Math.max(28,pack.length)},(_,i)=>slot(pack[i],'use-'+pack[i],i===0?String(me.coins):me.bag[pack[i]]>1?me.bag[pack[i]]:null)).join('')+'</div>'
}
function combat(){
 return '<h3>Combat level '+player.level+'</h3><p>Health '+player.hp+' / '+player.max+'<br>Fury charges '+me.fury+' · Blessing '+me.ward+'</p>'+button('hot-0',gear[me.tier],'sword',me.mode==='attack'?'Selected':'1')+button('hot-1','River bolt','bolt',me.mode==='cast'?'Selected':'2')+button('hot-2','Mend','heal','3')+button('hot-3','Eat food','bread','4')+button('hot-4','Recall home','home','5')+button('stop','Stop')
}
function equipment(){
 return '<p>Equipped</p>'+button('hot-0',gear[me.tier],'sword')+button('go-smith',['Cloth tunic','Copper armour','Gilded armour'][me.tier],'equipment')+(me.bag.jerkin?button('tanner','Leather jerkin','jerkin','Equipped'):'')+'<p>Armour prevents '+armour(me)+' damage per hit. '+(me.charm?'Silver yew brooch equipped. ':'')+'Tools equip automatically.</p>'+button('tanner','Visit a tanner','leather')+button('go-smith','Find the smith','anvil')+button('quarry','Visit the quarry','pick')
}
function prayer(){
 return '<h3>Prayer level '+level(me.xp.spirit)+'</h3><p>Your blessing absorbs 3 damage on each of the next '+me.ward+' hits.</p><p>Pray to restore mana and renew your blessing. Bury bones to improve it.</p>'+button('use-bones','Bury bones','bones','× '+(me.bag.bones||0))+button('node-prayer','Pray at All Saints’','prayer')+button('node-prayer-1','Pray across the river','prayer')
}
function trading(){
 return button('go-bank','Marlow Bank','coins',me.bank+' gp')+'<p>At St Swithun’s, traders sell flint runes, food and raw materials. Sell your own wares for gold.</p>'+button('tanner','Visit a tanner','leather','1 gp per hide')+button('go-market','Go to the market','coins')+button('townshop','Find Sainsbury’s','bag')+button('go-chequers','Visit The Chequers','pie')+button('go-baker','Visit the bakery','loaf')
}
function emotes(){return button('wave','Wave','emotes')+button('dance','Dance','music')}
function songs(){
 const title=esc(audio.title)
 return '<h3>'+title+'</h3>'+button('tune','Background music','music',audio.music?'On':'Off')+
 '<label for="volume">Music volume</label><input id="volume" type="range" min="0" max="100" step="1" value="'+Math.round(audio.volume*100)+'">'+
 button('song-auto','Follow the area','map',audio.selection===-1?'✓':'')+
 titles.map((name,i)=>button('song-'+i,name,null,audio.selection===i?'✓':'')).join('')+
 '<hr>'+button('localtrack','Choose local music','music')+'<input id="trackfile" type="file" accept="audio/*" hidden><p>Play your own audio file on this device for this session.</p>'+button('sound','Sound effects','bell',audio.sound?'On':'Off')
}
function skillList(){
 return Object.entries(skills).map(([k,[title,img]])=>{
  const xp=me.xp[k],lv=level(xp),low=need(lv-1)
  return '<div class="skill">'+icon(img)+'<div>'+title+'<i><span style="width:'+((xp-low)/(need(lv)-low)*100)+'%"></span></i><small>'+xp+' / '+need(lv)+' XP</small></div><b>'+lv+'</b></div>'
 }).join('')+'<p>Highwaymen, ghouls and Wilderness monsters hunt you on sight, even at level 1. Fight back or run for cover. The Bell Thief requires Combat 3 and the Drowned Knight requires Combat 5.</p><h3>Training routes</h3><p>☠ Guarded Wilderness resources</p>'+
 Object.entries(resources).map(([k,r])=>button('gather-'+k,(r.lv===5?'☠ ':'')+items[k][0],k,skills[r.skill][0]+' '+r.lv,level(me.xp[r.skill])>=r.lv?'':'locked')).join('')+button('go-smith','Find the smith','anvil')
}
function bounty(){
 if(me.bounty===4)return '<b>Bounty claimed</b>'
 if(me.bounty===3)return '<b>Both beasts defeated. Collect your reward at Marlow Bank.</b>'
 return '<p>Danger • Beyond the bridge, turn east at the skull sign. Defeat both beasts for 180 gold and three runes.</p><p>'+(me.bounty&1?'✓ ':'')+'Cinder drake · Level 21<br>'+(me.bounty&2?'✓ ':'')+'Ash demon · Level 16</p>'
}
function requirements(step){
 return checklist(me,step).map(({name,current,target,met})=>'<div class="check'+(met?' met':'')+'">'+
  '<span>'+(met?'✓ ':'· ')+name+'</span><span>'+current+' / '+target+'</span></div>').join('')
}
function stamps(){
 return taverns.map(k=>button('go-'+k,buildings[k],null,me.inn===k?'Yours':me.visits.includes(k)?'✓':'Visit')).join('')
}
function lead(job){
 if(job==='inn')return stamps()
 if(job==='ferry'&&player.z>120)job='ferrysouth'
 const target=jobTarget(job)
 return button('go-'+job,job==='knight'?'Challenge the knight':target.name,job==='knight'?'sword':'map','Go')
}
let openStory=''
function story(key,at=''){
 const {title,icon:pic,steps,reward}=stories[key]
 const n=me[key],step=steps[n]
 const detail=step?(n+1)+' / '+steps.length:'✓'
 const intro=at?'<h3>'+title+'</h3>':button('story-'+key,title,pic,detail,openStory===key?'primary':'')
 if(!at&&openStory!==key)return intro
 if(!step)return intro+'<p class="met">Complete • '+reward+'</p>'+(key==='tavern'?button('go-'+me.inn,buildings[me.inn],'charter','Visit'):'')
 let action=at?deal(key,step.verb,pic,step.gold?'200 gp':''):lead(step.job)
 if(!at){
  if(key==='regatta'&&!n)action+=button('node-spot','Fish the Thames','rod')+(level(me.xp.wood)<2?button('gather-logs','Train Woodcutting','logs'):button('gather-oak','Find an oak','oak'))
  if(key==='knight'&&!n)action+=(level(me.xp.mining)<2?button('gather-ore','Train Mining','ore'):button('gather-iron','Find iron','iron'))+button('go-goblin','Train on a goblin','sword')
  if(key==='tavern'&&!n)action+=stamps()
 }
 return intro+'<div class="stage"><b>'+step.title+'</b><p>'+step.text+'</p>'+requirements(step)+action+
  (!at?'<p class="prize">'+reward+'</p>':'')+'</div>'
}
function business(job){
 let section=''
 for(const [key,{steps}] of Object.entries(stories)){
  const step=steps[me[key]]
  if(accepts(job,step)&&job!=='knight')section+='<hr>'+story(key,job)
 }
 if(job===me.inn)section+='<hr><h3>Your taproom</h3><p>Serve the house supper for 45 gold. You always rest here for free.</p>'+requirements(serve)+deal('serve','Serve supper','roast','45 gp')
 return section
}
function questList(){
 const q=quests[me.quest]
 return Object.keys(stories).map(k=>story(k)).join('')+'<hr><h3>'+q[0]+'</h3><b>'+q[1]+'</b><p>'+q[2]+'</p>'+(me.quest<5?button('track',me.quest===1?'Find the bones':'Go to objective','map','','primary'):'')+
 '<hr><h3>The Regatta Feast</h3>'+(me.feast?'<b>Complete • Double loaves</b>':'<p>Farming 2 • Betty needs a mill loaf, milk and an egg. Harvest wheat, grind it and bake.</p>'+button('go-baker','Find Betty','loaf')+button('node-wheat','Gather wheat','wheat')+button('node-mill','Grind wheat','flour')+button('node-oven','Bake a loaf','loaf')+button('farm-cow','Milk a cow','milk')+button('farm-hen','Gather an egg','egg'))+
 '<hr><h3>The Ash Bounty</h3>'+bounty()+(me.bounty===4?'':button('go-bank','Visit Marlow Bank','coins')+button('reach','Enter the Wilderness','fire'))+
 '<hr><h3>The River Stones</h3>'+(me.giants?'<b>Complete • +8 mana</b>':'<p>Danger • Hunt the flint giants and warlock beyond the bridge. Return 3 shards to Master Alder.</p>'+button('reach','Explore Giant’s Reach','shard')+button('go-school','Find Master Alder','book'))+
 '<hr><h3>The river scholar</h3>'+(me.school?'<b>Complete • Tidal Wave learned</b>':'<p>Woodcutting 2 and Mining 2 • Take one log and one copper ore to Master Alder at Borlase.</p>'+button('go-school','Find Master Alder','book')+button('quarry','Walk to the quarry','ore'))+
 '<hr><h3>Nell’s catch</h3>'+(me.angler?'<b>Complete • Double catches</b>':'<p>Fishing 2 • Bring Nell two raw trout from the Thames.</p>'+button('go-angler','Meet Nell','rod'))+
 '<hr><h3>Tavern trail</h3><p>'+(me.trail?'Complete • All six stamps.':'Visit six pubs and reach Cooking 2. Visit any of the six with all the stamps to earn 75 gold and four pies.')+'</p>'+stamps()
}
function magic(){
 return '<p>Choose River bolt, then click a foe. Mana recovers while you explore.</p>'+Object.entries(spells).map(([k,[name,desc]])=>button('spell-'+k,name,k,k==='burst'&&!me.school?'Locked':({bolt:'2 MP',heal:'6 MP',burst:'9 MP',home:'Free'})[k])+'<p>'+desc+'</p>').join('')
}
function friends(){
 return button('invite','Invite friends','friends','','primary')+'<h3>In Marlow</h3>'+data.players.map(p=>button(p.id===id?'edit':'visit-'+p.id,p.name,p.id===id?'shield':'friends',p.id===id?'You':'Lv. '+p.level)).join('')+'<p>Walk to a friend to give them supplies or gold. Attack the same monster to share the reward.</p>'+button('wave','Wave')+button('dance','Dance')
}
function settings(){
 return button('edit','Edit adventurer','shield')+button('map','World map','map','M')+button('controls','How to play','quests')+'<hr>'+button('sound','Sound effects',null,audio.sound?'On':'Off')+button('tune','Music',null,audio.music?'On':'Off')+button('graphics','Graphics',null,quality?'High':'Low')+button('names','Name labels',null,showNames?'On':'Off')+button('fullscreen',document.fullscreenElement?'Exit full screen':'Full screen')+'<p>Your adventurer saves automatically on this server. Use the same browser to return.</p>'
}
function renderPanel(){
 const el=$('panel')
 const y=el.dataset.tab===selected?el.querySelector('.content')?.scrollTop||0:0
 for(const b of document.querySelectorAll('nav button'))b.classList.toggle('on',b.dataset.do===selected)
 el.dataset.tab=selected;el.className=selected
 if(selected==='bag'){el.innerHTML=inventory();return}
 const render={combat,skills:skillList,quests:questList,equipment,prayer,book:magic,friends,settings,market:trading,emotes,music:songs}[selected]
 el.innerHTML=header(panels[selected],selected,'closePanel')+'<div class="content">'+render()+'</div>'
 el.querySelector('.content').scrollTop=y
}
function popup(title,k,content,cl='',preserve=false){
 const el=$('dialog'),y=preserve?el.querySelector('.content')?.scrollTop:0
 $('modal').hidden=false;el.className='frame '+cl;el.innerHTML=header(title,k)+'<div class="content">'+content+'</div>'
 el.querySelector('.content').scrollTop=y||0
 $('tooltip').textContent='';$('menu').textContent='';keys.clear()
}
function dismiss(){
 $('modal').hidden=true;$('dialog').innerHTML='';dialogue=editing=null
}
function go(k){
 dismiss();document.body.classList.remove('drawer')
 if(k==='goblin'||k==='skeleton'){
  const dist=t=>Math.hypot(player.x-t.x,player.z-t.z)
  const foe=data.moving.filter(t=>find(t.id)?.kind===k).sort((a,b)=>dist(a)-dist(b))[0]
  return foe?tell(foe.id):toast('Wait for a '+k+' to return.')
 }
 const t=jobTarget(k)
 if(t)tell(t.id)
}
function deal(k,txt,img,detail='',item=''){return button('deal-'+k+'-'+item,txt,img,detail)}
function talk(id,refreshing=false){
 const t=find(id)
 if(!t){dismiss();return}
 dialogue=id
 const job=t.job||t.kind
 const q=me.quest
 let title=t.name,body='',img='quests'
 if(job==='player'){
  img='friends';body='<p>Give '+esc(t.name)+' something from your pack.</p>'+deal('give','Give 5 gold','coins',me.coins+' gp','coins')+gifts.filter(k=>me.bag[k]).map(k=>deal('give','Give '+items[k][0],k,'× '+me.bag[k],k)).join('')
 }else if(job==='sentry'){
  img='crest';body='<p>By order of the King, this road is closed. East for Borlase, then turn down Portlands Alley for the fair and Higginson Park.</p>'
  if(me.knight===1)body+='<p>Look west of the south landing for the knight.</p>'+lead('knight')
  if(me.knight===3)body+='<p>The Knight’s curse has lifted. The town owes you a debt.</p>'
  body+=button('go-cutpurse','Find the horse fair','map')
 }else if(job==='cutpurse'){
  img='coins';body=me.missing?'<p>“Your purse? Blimey. Must have fallen into my pocket.”</p>'+deal('recover','Recover stolen coins','coins',me.missing+' gp'):'<p>Some folk come for the horses. I come for the loose change. Best keep your gold at the bank.</p>'+button('go-bank','Marlow Bank','coins')
 }else if(job==='orchard'){
  img='oak';body='<p>'+(me.tavern>=2?'The press is running sweetly. There’ll always be cider for your house.':'Every autumn the publicans bring their barrels. Every autumn that old press breaks.'+(me.tavern?' Glad the guild sent you!':' Bring me a contract from the guild at The Oarsman.'))+'</p>'
  if(!me.tavern)body+=button('go-keys','Meet the guild','charter')
 }else if(job==='keys'){
  img='charter';body='<p>We run the publicans’ guild. Our regulars run the yard. Cross the red line and all four will come running. Step back west to end the brawl.</p>'+deal('rest','Rest and recover','heal','2 gp')+deal('buy','Buy a hot pie','pie','7 gp','pie')
 }else if(job==='ferry'||job==='ferrysouth'){
  img='pennant';body='<p>The short crossing is free. Take the long course to earn the regatta pennant.</p>'+deal('crossing',job==='ferry'?'Row to the south bank':'Row to Higginson Park','map','Free')
 }else if(job==='bank'){
  img='coins'
  const transfer=(key,title)=>'<h3>'+title+'</h3><div class="money">'+['10','100','all'].map(amount=>deal(key,amount==='all'?'All':amount+' gp',null,'',amount)).join('')+'</div>'
  body='<p>Purse <b>'+me.coins+' gp</b> &nbsp; Vault <b>'+me.bank+' gp</b></p>'+transfer('deposit','Deposit')+transfer('withdraw','Withdraw')+'<hr><h3>The Ash Bounty</h3>'+bounty()+(me.bounty===3?deal('bounty','Claim reward','coins','180 gp'):me.bounty===4?'':button('reach','Follow the trail south','fire'))
 }else if(job==='shrine'||job==='obelisk'){
  img='map';title='The Marlow milestone'
  body='<p>Worn lettering runs down each face of the obelisk. West Street leads to Borlase, Spittal Street to The Oarsman. Turn into the market on the way. Follow the hoofprints south down High Street for the bridge.</p>'+button('go-keys','The Oarsman','charter')+button('go-sentry','King’s Guard','crest')+button('go-school','Borlase School','book')+button('go-market','St Swithun’s Market','bag')+button('go-bank','Marlow Bank','coins')+button('go-bridge','Marlow Bridge','map')
 }else if(job==='prospector'||job==='stonecutter'){
  img='pick';body='<p>I keep moving between the seams. You’ll want three pieces of copper and two logs for Tess. She’ll fit you with armour.</p>'+button('node-rock','Mine some copper','ore')+button('go-smith','Find Tess','anvil')
 }else if(job==='coppicer'||job==='forester'){
  img='axe';body='<p>One more log and I’m off for a pie. Mind you, I said that an hour ago.</p>'+button('node-tree','Chop a tree','axe')+button('go-chequers','Visit The Chequers','pie')
 }else if(['courier','hawker','factor'].includes(job)){
  img='coins'
  body='<p>'+(job==='courier'?'Every last penny counted. I’ll pop back to the bank before I lose my place.':job==='factor'?'I’ve got a buyer for every fleece in the county. Bring your wool to market.':'From the inns to the bank and back again. That’s my round.')+'</p>'+button('go-bank','Go to the bank','coins')+button('go-market','Find the market','bag')
 }else if(job==='captain'){
  body=['The bell’s gone from All Saints’. Now the dead are walking and the night watch won’t leave The Chequers. Lay three sets of bones to rest, then find Brother Ash.','You’ll find bones in the churchyard, just east of the Causeway. Pick them up, then bury them from your backpack.','I hear the churchyard has quietened down. Brother Ash will know what to do next.','The thief has fled over the bridge. Look east of the road on the south bank.','You’ve found our bell! Hand it here. Marlow owes you a great debt.','That sound over the rooftops is all thanks to you, Guardian.'].map(x=>'<p>'+x+'</p>')[q]
  body+=q===0||q===4?deal('quest',q===0?'Accept the quest':'Return the bell',q===0?'quests':'bell',q===0?'The Restless Bell':'125 gp'):q<5?button('track','Go to objective','map'):button('dismiss','Farewell')
 }else if(job==='church'){
  img='bell';body='<p>'+(q===2?'You’ve given the dead their rest. It was a cloaked figure, carrying the bell across Marlow Bridge. Take some food. You’ll need it.':q===0?'Our bell is gone. Captain Wren is looking for help on High Street.':'These old stones hold the names of all who came before us. You’re welcome to rest here.')+'</p>'+(q===2?deal('quest','Seek the Bell Thief','sword','3 pies'):deal('rest','Restore health and mana','heal','Free'))
 }else if(job==='angler'){
  img='rod';body='<p>'+(me.angler?'Angle the line just so. You’ll catch two at once now.':'Reach Fishing 2 and bring me two raw trout and I’ll teach you a trick. See those ripples? Cast your line there.')+'</p>'+(!me.angler?deal('offer','Hand over 2 raw trout','raw','30 gp'):'')
 }else if(job==='apprentice'){
  body='<p>The last time I tried to summon a trout I flooded half of West Street. Master Alder says I need to start with river stones.</p>'+button('go-school','Show me Borlase','book')+button('quarry','Where can I mine copper?','pick')
 }else if(job==='watch'){
  body='<p>Keep an eye on the goblins around here. One stole my pie and now it’s back for the plate.</p>'+button('go-chequers','Visit The Chequers','pie')+button('go-smith','Find the smith','anvil')+button('go-bridge','Head to the bridge','map')
 }else if(job==='porter'){
  body='<p>Got a spare pair of hands? Betty needs provisions for the regatta and the miller’s gone fishing.</p>'+button('go-farmer','Find the farm','wheat')+button('go-market','Take me to St Swithun’s','coins')
 }else if(job==='guide'){
  body='<p>The trout are rising over by the reeds. Look for ripples along the Thames, cast a line and take your catch to Nell.</p>'+button('node-spot','Fish the Thames','rod')+button('go-angler','Meet Nell','raw')+button('go-bridge','Walk to the bridge','map')
 }else if(job==='farmer'){
  img='wheat';body='<p>The regatta starts at noon and Betty’s oven is cold! Gather wheat from my fields. Grind it under the sails, then bake it in the stone oven.</p>'+button('node-wheat','Harvest wheat','wheat')+button('node-mill','Grind wheat','flour')+button('node-oven','Bake bread','loaf')+button('go-baker','Find Betty','bread')
 }else if(job==='baker'){
  img='loaf';body=me.feast?'<p>The rowers are fed. From now on you get two loaves from every sack of flour.</p>':'<h3>The Regatta Feast</h3><p>I need Farming 2, a fresh mill loaf, milk from a cow and an egg from a hen. I’ll teach you my double batch recipe.</p>'+deal('feast','Deliver provisions','pie','45 gp & 3 pies')+button('go-farmer','Find Old Barley','wheat')+button('farm-cow','Milk a cow','milk')+button('farm-hen','Collect an egg','egg')
 }else if(job==='school'||job==='altar'){
  img='book';body='<p>'+(me.school?'Tidal Wave is in your spellbook. Cast it amongst a group of foes.':'Welcome to Borlase. The river hides a powerful spell. Reach Woodcutting 2 and Mining 2. Bring me one log and a piece of copper ore and I can teach it to you.')+'</p>'+(!me.school?deal('offer','Learn Tidal Wave','burst')+button('quarry','Walk to the quarry','pick'):'')
  if(job==='school'&&!me.giants)body+='<hr><h3>The River Stones</h3><p>A warlock and two flint giants guard the south bank. Bring me 3 river shards for three flint runes and a permanent mana boost.</p>'+deal('giants','Offer three shards','shard','+8 mana')+button('reach','Travel to Giant’s Reach','map')
 }else if(job==='smith'||job==='anvil'){
  img='anvil';body='<p>'+(me.tier===2?'Gilded armour. My finest work.':'Bring me 3 copper ore, 2 logs and 10 gold. We’ll forge a better blade and armour for you.')+'</p>'+(me.tier<2?deal('forge','Forge '+gear[me.tier+1],'sword','10 gp')+button('quarry','Walk to the quarry','pick'):'')
  if(!me.charm)body+='<hr><h3>Silver yew brooch</h3><p>Reduces incoming damage by one. Find yew and silver west of the quarry.</p>'+requirements(charm)+deal('charm','Forge and equip','silver','50 gp')
 }else if(job==='market'||job==='sainsburys'){
  if(job==='market')title=t.tanner?t.name:t.x<0?'Horse Fair':'St Swithun’s Market'
  img=t.tanner?'leather':'coins'
  body='<p>Purse <b>'+me.coins+' gp</b></p>'
  if(t.tanner){
   const hides=me.bag.hide||0,leather=me.bag.leather||0
   body+='<h3>'+(t.x<0?'Horse Fair':'St Swithun’s')+' tannery</h3><p>Slaughter cows or sheep for hides. Three pieces of leather make a jerkin that absorbs 1 damage per hit.</p>'+
    deal('tan','Tan a hide','hide',hides+' held · 1 gp')+
    (hides>1?deal('tan','Tan all hides','leather',hides+' gp','all'):'')+
    deal('stitch','Stitch a jerkin','jerkin',leather+' / 3 leather')+
    (!hides&&!leather?button('pasture','Find cattle','map'):'')
  }else body+=button('tanner','Find a tanner','leather','1 gp per hide')
  body+='<hr>'+Object.entries(job==='market'?market:supplies).map(([k,v])=>deal('buy','Buy '+items[k][0],k,v+' gp',k)).join('')+'<hr>'+Object.entries(values).filter(([k])=>me.bag[k]).map(([k,v])=>deal('sell','Sell '+items[k][0]+' ('+(me.bag[k]||0)+')',k,v+' gp',k)).join('')
 }else if(taverns.includes(job)||job==='ivy'){
  img='pie';body='<p>'+(pubs[job]||'Welcome to The Ivy. Stay for supper and watch the High Street go by.')+'</p>'+deal('rest','Rest and recover','heal',me.inn===job?'Free':'2 gp')+deal('buy','Buy a hot pie','pie','7 gp','pie')+'<p>Gold in your purse <b>'+me.coins+' gp</b></p>'+(job!=='ivy'?'<p>Tavern trail • '+me.visits.length+' of 6 pubs visited</p>':'')
 }else if(job==='bridge'){
  body='<p>Highwaymen prowl the far bank. Past the skull sign lies the Wilderness. The bank is paying for the heads of a demon and a drake.</p>'+button('south','Cross the bridge','map')
 }else if(job==='cross'){
  body='<p>In remembrance of the people of Marlow. The town falls quiet here, between Higginson Park and the church.</p>'+button('dismiss','Pay respects')
 }else {
  img='map';body='<p>'+(job==='board'?'Help wanted! Ask Captain Wren about the missing bell. Nell is buying trout in Higginson Park and the smith needs copper ore.':'West leads to Borlase School and the quarry. Follow High Street south for the church, Higginson Park and Marlow Bridge.')+'</p>'+button('go-captain','Find Captain Wren','bell')+button('map','Open world map','map')+button('controls','How to play','quests')
 }
 body+=business(job)
 popup(title,img,body,'',refreshing)
}
function edit(){
 editing={...me.appearance,color:player.color}
 function picker(label,k,a){return '<label>'+label+'</label><div class="swatches">'+a.map(c=>'<button aria-label="'+label+' '+c+'"'+attr('do','colour-'+k+'-'+c)+' class="'+(c===editing[k]?'on':'')+'" style="background:'+c+'"></button>').join('')+'</div>'}
 popup('Adventurer','shield','<label for="rename">Name</label><input id="rename" maxlength="16" class="field" autocomplete="off" value="'+esc(player.name)+'">'+picker('Tunic','color',colours)+picker('Skin','skin',['#ffdfb4','#efbb85','#d7986e','#bc774e','#90533c','#68392b','#492b22'])+picker('Hair','hair',['#292126','#51311c','#a25125','#e6b851','#e9dfc2','#8c8690','#274263'])+'<label for="style">Hair style</label><select class="field" id="style">'+styles.map(s=>'<option value="'+s+'" '+(editing.style===s?'selected':'')+'>'+s[0].toUpperCase()+s.slice(1)+'</option>').join('')+'</select>'+button('save','Save adventurer','shield','','primary'))
}
function controls(){
 popup('How to play','quests','<p><b>Explore</b> · Click the ground or use WASD. Drag the scene or press Q and E to turn. Scroll or press + and − to zoom.</p><p><b>Travel</b> · Click the minimap or press M to use the town map. Click Quest below the chat to walk to your objective.</p><p><b>Wilderness</b> · Dark woodland is dangerous. Red dots mark threats. Follow teal trees for elder logs, blue crystals for star ore and gold dots for rune caches.</p><p><b>Interact</b> · Click a person, tree, ore vein or ripple. Right-click or hold on touch for more actions. Click a farm animal to gather or slaughter. Cows and sheep give hides. Click a hide to walk to a tanner. Use a log to light a fire, then click raw meat or trout to cook it. Your tools equip automatically.</p><p><b>Fight</b> · Open Combat or choose your blade (1) or River bolt (2), then click a foe. Heal (3), eat (4) or recall home (5). Highwaymen and monsters can chase and kill you at any level. Run for town or recall home.</p><p><b>Play together</b> · Invite a friend, press Enter to chat and click their character to give supplies. Shared kills reward nearby contributors.</p><p><b>Shortcuts</b> · B opens your bag, K skills, J quests and Esc closes a window or stops your action.</p>'+button('dismiss','Back to Marlow','home'))
}
function invite(){
 const url=(lan[0]||location.origin)+'/'+location.hash
 const local=lan.length||/^(localhost|127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname)
 popup('Invite friends','friends','<p>'+(local?'Share this address with friends on the same local network. Keep the game server running on the host computer.':'Share this address with friends who can reach this server.')+'</p><input class="field" readonly aria-label="Game link" id="link" value="'+esc(url)+'">'+button('copy','Copy game link','friends','','primary')+'<p>You will all meet on High Street. Up to 24 adventurers can join at once.</p>')
}
function use(k){
 if(k==='coins'){toast('Purse '+me.coins+' gp · Bank '+me.bank+' gp');return}
 if(!me.bag[k]){toast('You have no '+items[k][0].toLowerCase()+'.');return}
 if(k==='hide'||k==='leather')return run('tanner')
 if(k==='charter')return go(me.inn)
 if(k==='pennant')return go('captain')
 if(k==='crest')return go('sentry')
 if(['wheat','flour'].includes(k))return run(k==='wheat'?'node-mill':'node-oven')
 send('use',{item:k});if((food[k]||k==='potion'))audio.play('eat')}
function hot(i){
 if(i<2)send('mode',{mode:i===0?'attack':'cast'})
 else if(i===3){const k=['bread','loaf','trout','roast','pie'].find(k=>me.bag[k]);if(k)use(k);else toast('No food left. Visit a pub or Sainsbury’s.')}
 else send('spell',{spell:i===2?'heal':'home'})
}
function track(){
 dismiss()
 if(me.quest===5){selected='quests';renderPanel();if(isSmall())document.body.classList.add('drawer');return}
 if(me.quest===3&&player.level<3){
  popup('Ready for the Bell Thief?','bell','<p>Reach Combat 3 before crossing the bridge to fight the thief. Find the weakest creatures nearby to train.</p>'+requirements({skills:{combat:3}})+button('go-goblin','Fight a goblin','sword')+button('go-skeleton','Fight a skeleton','bones')+button('go-church','Visit Brother Ash','heal'))
  return
 }
 if(me.quest===1){
  if(me.bag.bones){selected='bag';renderPanel();if(isSmall())document.body.classList.add('drawer');toast('Click the bones in your backpack to bury them.')}
  else if(qtarget.id)tell(qtarget.id)
  else walk(qtarget)
 }else if(qtarget?.id)tell(qtarget.id)
}
async function run(action,el){
 if(!player)return
 const [op,v,item]=action.split('-')
 if(isSmall()&&['track','visit','reach','south','townshop','quarry'].includes(op))document.body.classList.remove('drawer')
 if(action==='drawer'){document.body.classList.toggle('drawer');return}
 if(panels[action]&&!['map','edit'].includes(action)){
  if(isSmall()){
   const open=document.body.classList.contains('drawer')
   document.body.classList.toggle('drawer',!(open&&selected===action))
   selected=action
  }else selected=selected===action?'bag':action
  renderPanel();return
 }
 if(op==='story'){openStory=openStory===v?'':v;renderPanel();$('panel').querySelector('.content').scrollTop=0;return}
 if(op==='gather'){
  dismiss();document.body.classList.remove('drawer')
  const includeWild=resources[v].lv===5||wild(player.x,player.z)
  const near=props.filter(t=>resourceKey(t)===v&&!data.down.includes(t.id)&&(includeWild||!t.frontier))
  const dist=t=>Math.hypot(player.x-t.x,player.z-t.z)
  const target=near.sort((a,b)=>dist(a)-dist(b))[0]
  return target?tell(target.id):toast('Wait for a resource to return.')
 }
 if(op==='farm'||op==='node'){
  dismiss();document.body.classList.remove('drawer')
  const candidates=(op==='farm'?actors:props).filter(t=>t.kind===v&&(op!=='farm'||t.farm)&&!t.resource)
  const dist=t=>Math.hypot(player.x-t.x,player.z-t.z)
  const nearest=['tree','rock','wheat','cow','hen'].includes(v)
  const t=item?candidates[+item]:(nearest?candidates.sort((a,b)=>dist(a)-dist(b)):candidates).find(t=>!data.down.includes(t.id))||candidates[0]
  if(t)tell(t.id)
  return
 }
 if(op==='song'){
  const n=v==='auto'?-1:Number(v)
  audio.select(n);remember('song',n)
  audio.setMusic(true);remember('music',true);renderPanel();return
 }
 if(op==='use'){if(isSmall()&&['bones','sword','logs','raw','meat'].includes(v))document.body.classList.remove('drawer');return use(v)}
 if(op==='hot')return hot(+v)
 if(op==='spell'){if(isSmall())document.body.classList.remove('drawer');if(v==='bolt')hot(1);else send('spell',{spell:v});return}
 if(op==='tanner'){
  dismiss();document.body.classList.remove('drawer')
  const dist=t=>Math.hypot(player.x-t.x,player.z-t.z)
  const t=actors.filter(a=>a.tanner).sort((a,b)=>dist(a)-dist(b))[0]
  return tell(t.id)
 }
 if(op==='go')return go(v)
 if(op==='deal'){
  send('deal',{id:dialogue,choice:v,item})
  const step=stories[v]?.steps[me[v]]
  if(step&&checklist(me,step).some(r=>!r.met))return
  if(!['buy','give','sell','deposit','withdraw','bounty','serve','tan','stitch'].includes(v))dismiss()
  return
 }
 if(op==='visit'){tell(v);return}
 if(op==='colour'){
  editing[v]=item;el.parentElement.querySelector('.on')?.classList.remove('on');el.classList.add('on');return
 }
 switch(action){
 case 'edit':edit();break
 case 'save':send('edit',{...editing,name:$('rename').value,style:$('style').value});dismiss();break
 case 'reach':dismiss();walk({x:37,z:130});break
 case 'townshop':tell(actors.find(a=>a.job==='sainsburys'&&a.x>0).id);break
 case 'quarry':dismiss();walk({x:-51,z:-21});break
 case 'pasture':dismiss();walk({x:-61,z:19});break
 case 'south':dismiss();walk({x:0,z:125});break
 case 'track':track();break
 case 'wave':case 'dance':send('emote',{emote:action});break
 case 'invite':invite();break
 case 'copy':
  $('link').select()
  try{await navigator.clipboard.writeText($('link').value);el.querySelector('span').textContent='Copied!'}
  catch{el.querySelector('span').textContent=document.execCommand('copy')?'Copied!':'Select and copy the link above'}
  break
 case 'graphics':view.quality(quality=!quality);remember('quality',quality);renderPanel();break
 case 'sound':audio.setSound(!audio.sound);remember('sound',audio.sound);renderPanel();break
 case 'tune':audio.setMusic(!audio.music);remember('music',audio.music);renderPanel();break
 case 'localtrack':$('trackfile').click();break
 case 'names':view.names(showNames=!showNames);remember('names',showNames);renderPanel();break
 case 'fullscreen':
  if(document.fullscreenElement)await document.exitFullscreen()
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
  else toast('Use your browser’s full-screen control.')
  renderPanel();break
 case 'controls':dialogue=null;controls();break
 case 'dismiss':dismiss();break
 case 'closePanel':selected='bag';renderPanel();break
 case 'all':case 'game':case 'chat':
  filter=action;for(const b of document.querySelectorAll('.tabs button'))b.classList.toggle('on',b.dataset.do===filter)
  history();break
 case 'north':view.north();break
 case 'mapLabels':{
  const sheet=$('world')
  const hide=sheet.dataset.plain!=='yes'
  sheet.dataset.plain=hide?'yes':'no'
  el.textContent=hide?'Show names':'Hide names'
  maps();break
 }
 case 'map':
  document.body.classList.remove('drawer')
  if($('world')){dismiss();break}
  dialogue=null;popup('Map of Marlow','map','<canvas id="world" width="780" height="880" aria-label="World map"></canvas><div class="map-tools"><span>Click a place to walk there</span><button data-do="mapLabels">Hide names</button></div>','world');maps();break
 case 'melee':case 'cast':case 'interact':tell(menuTarget.id,action==='melee'?'attack':action==='cast'?'cast':undefined);break
 case 'examine':line(locked(me,menuTarget)||(resourceKey(menuTarget)?items[resourceKey(menuTarget)][1]:menuTarget.damage?menuTarget.name+' has '+menuTarget.hp+' / '+menuTarget.max+' health.':({tree:'A good source of wood for the smith or a campfire.',rock:'Copper glimmers between the seams of dark rock.',bones:'Bury them to train Prayer.',spot:'Trout break the surface of the water.',wheat:'Golden wheat, ready for milling.'}[menuTarget.kind]||menuTarget.name+' • '+promptFor(menuTarget))));break
 case 'here':walk(menuTarget);break
 case 'cancel':break
 case 'stop':send('stop');break
 }
}
function position(el,x,y){
 el.style.left=Math.max(6,Math.min(innerWidth-el.offsetWidth-7,x))+'px'
 el.style.top=Math.max(6,Math.min(innerHeight-el.offsetHeight-7,y))+'px'
}
function tooltip(title,hint,e){
 const el=$('tooltip')
 if(!title||!$('modal').hidden||$('menu').textContent){el.textContent='';return}
 el.innerHTML='<b>'+esc(title)+'</b>'+(hint?'<span>'+esc(hint)+'</span>':'')
 position(el,e.clientX+13,e.clientY+18)
}
function promptFor(t){
 return t.kind==='player'?'Greet':t.damage&&me.mode==='cast'?'Cast on':t.verb
}
function onClick(t,d,e){
 $('menu').textContent=''
 if(e.button===2||t?.farm){
  menuTarget=t||d
  const actions=t?t.damage?[['melee','Attack'],['cast','Cast River bolt']]:[['interact',promptFor(t)]]:[['here','Walk here'],['stop','Stop'],['wave','Wave'],['dance','Dance']]
  if(t?.farm)actions.push(['melee','Slaughter '+t.name.toLowerCase()])
  if(t)actions.push(['examine','Examine'],['cancel','Cancel'])
  $('menu').innerHTML='<b>'+esc(t?.name||region(player.x,player.z))+'</b>'+actions.map(([key,name])=>'<button data-do="'+key+'">'+name+'</button>').join('')
  position($('menu'),e.clientX,e.clientY)
 }else if(t)tell(t.id)
 else walk(d)
}
function onHover(t,e){
 const req=t&&requirement(t)
 const hint=req&&req.lv>1?' · '+skills[req.skill][0]+' '+req.lv:t?.farm?' or Slaughter':''
 const title=t?(t.kind==='spot'?'Fish at':t.kind==='fire'?'Cook on':promptFor(t))+' <b>'+esc(t.name)+'</b>'+(t.damage?' <span>(level '+t.level+')</span>':'')+hint+' / '+(t.damage||t.farm?3:2)+' more options':'Walk here'
 if($('verb').innerHTML!==title)$('verb').innerHTML=title
}
document.addEventListener('pointerover',e=>{
 const b=e.target.closest('[data-tip]')
 if(b&&e.pointerType!=='touch')tooltip(b.dataset.tip,b.dataset.hint,e)
})
document.addEventListener('pointerout',e=>{if(e.target.closest('[data-tip]'))tooltip('')})
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#menu'))$('menu').textContent=''
 if(e.target!==$('message'))$('message').blur()
},{capture:true})
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]')
 if(b){audio.play('click');tooltip('');run(b.dataset.do,b);$('menu').textContent='';return}
 if(e.target===$('modal'))dismiss()
 if(e.target===$('mini')||e.target===$('world')){
  const dest=mapPoint(e.target,e)
  if(dest){dismiss();walk(dest)}
 }
})
$('say').onsubmit=e=>{
 e.preventDefault();const msg=$('message').value.trim()
 if(msg){send('chat',{msg});$('message').value=''}
 $('message').blur()
}
function move(){
 const x=Number(keys.has('d'))-Number(keys.has('a')),z=Number(keys.has('s'))-Number(keys.has('w')),a=view.angle
 send('move',{x:x*Math.cos(a)+z*Math.sin(a),z:z*Math.cos(a)-x*Math.sin(a)})
}
function held(){
 if(keys.has('q'))view.turn(-.052)
 if(keys.has('e'))view.turn(.052)
 if([...keys].some(k=>'wasd'.includes(k)))move()
}
addEventListener('keydown',e=>{
 if(!player||e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.key.toLowerCase(),input=['INPUT','SELECT'].includes(document.activeElement?.tagName)&&document.activeElement?.type!=='range'
 if(k==='escape'){
  if(input)document.activeElement.blur()
  else if(!$('modal').hidden)dismiss()
  else if($('menu').textContent)$('menu').textContent=''
  else if(me.target||me.goal)send('stop')
  else {document.body.classList.remove('drawer');selected='bag';renderPanel()}
  return
 }
 if(input||e.repeat)return
 if(k==='m'&&$('world'))return dismiss()
 if(!$('modal').hidden)return
 if(k==='enter'){
  e.preventDefault();$('message').focus()
 }else if(['w','a','s','d','q','e'].includes(k)){keys.add(k);held()}
 else if(['1','2','3','4','5'].includes(k))hot(+k-1)
 else if(['b','k','j','m','?'].includes(k))run(({b:'bag',k:'skills',j:'quests',m:'map','?':'controls'})[k])
 else if(['=','+','-'].includes(k))view.zoom(k==='-'?2:-2)
})
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(keys.delete(k)&&'wasd'.includes(k))move()})
addEventListener('blur',()=>{if(keys.size){keys.clear();move()}})
setInterval(()=>{if(keys.size)held()},70)
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
$('scene').addEventListener('pointerdown',()=>document.body.classList.remove('drawer'))
if(pref('sound')==='false')audio.setSound(false)
if(pref('volume')!==null)audio.setVolume(Number(pref('volume')))
if(pref('song')!==null)audio.select(Number(pref('song')))
function startMusic(){
 if(pref('music')!=='false')audio.setMusic(true)
 audio.resume()
}
for(const event of ['pointerdown','keydown','pointerup'])addEventListener(event,startMusic,{capture:true})
document.addEventListener('input',e=>{
 if(e.target.id!=='volume')return
 audio.setVolume(+e.target.value/100);remember('volume',audio.volume)
})
document.addEventListener('change',e=>{
 if(e.target.id!=='trackfile'||!e.target.files.length)return
 audio.select(-1,e.target.files[0]);audio.setMusic(true);remember('music',true);renderPanel()
})
addEventListener('unplayable',()=>{toast('Couldn’t play that file. Returning to the local score.');renderPanel()})
line('Welcome to Marlow!',null,'welcome')
line('Click to walk. Drag to turn. Press M for the map.')
line('Select Quest for the missing bell, or J for three new adventures.')
try{
 view=makeView($('scene'),$('labels'),onClick,onHover,maps)
 if(!quality)view.quality(false)
 view.names(showNames)
 connect()
}catch(e){
 $('status').textContent='Couldn’t open the 3D world. Use a WebGL 2 browser with graphics acceleration enabled.'
 console.error(e)
}
