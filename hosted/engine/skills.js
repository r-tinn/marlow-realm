import {items,level} from './public/items.js'
import {resources,resourceKey,livestock,locked} from './public/skills.js'

const recipes={
 wheat:{item:'wheat',skill:'farming',xp:20,delay:135},
 mill:{item:'flour',skill:'farming',xp:18,input:'wheat'},
 oven:{item:'loaf',skill:'cooking',xp:34,input:'flour'},
 spot:{item:'raw',skill:'fishing',xp:26},
 raw:{item:'trout',skill:'cooking',xp:30,input:'raw'},
 meat:{item:'roast',skill:'cooking',xp:34,input:'meat'}
}

// Use the ingredient selected in the bag. When clicking the fire directly,
// choose one recipe at the start of the animation and keep it throughout.
export function cookingInput(p){
 if(p.ingredient)return ['raw','meat'].includes(p.ingredient)&&p.bag[p.ingredient]?p.ingredient:null
 return p.bag.raw?'raw':p.bag.meat?'meat':null
}

export function harvest(game,p,t,{add,gain,stop}){
 const key=resourceKey(t)
 const recipe=key?{...resources[key],item:key}:recipes[t.kind==='fire'?cookingInput(p):t.kind]
 // A friend may have depleted the node, or the ingredient may have changed
 // hands while waiting for the animation. Check again before spending it.
 if(!recipe||t.down||locked(p,t))return stop(p)
 const {item,skill,xp,delay,input}=recipe
 if(input){
  if(!p.bag[input])return stop(p)
  add(p,input,-1)
 }
 const n=item==='raw'&&p.angler||item==='loaf'&&p.feast?2:1
 add(p,item,n)
 gain(p,skill,xp)
 if(delay)t.down=game.time+delay
 game.effect(t,skill)
 p.send({type:'log',msg:'You receive '+n+' × '+items[item][0]+'.'})
 stop(p)
}

// Only an explicit attack on livestock can start a hunt. Keep animals on
// their usual, fenced paths, outside the hostile AI and area spell routines.
export function interactAnimal(game,p,t,{add,gain,stop,animate}){
 const a=livestock[t.kind]
 if(!p.hunt||!t.farm||!a||t.down)return stop(p)
 if(game.time<p.hit)return
 t.pause=game.time+14
 const damage=4+p.tier*3+level(p.xp.combat)+(p.fury?4:0)
 if(p.fury)p.fury--
 const hp=t.hp??a.hp
 t.hp=Math.max(0,hp-damage)
 p.hit=game.time+10
 game.effect(t,'attack',hp-t.hp,p)
 if(!t.hp){
  t.down=game.time+160
  t.path=[]
  for(const key of a.loot)add(p,key)
  gain(p,'combat',a.xp)
  p.send({type:'log',msg:'You collect '+(a.loot.includes('hide')?'raw meat, hide and bones.':'raw meat and bones.')+(a.loot.includes('hide')?' Click the hide to find a tanner.':' Use a log to light a cooking fire.')})
  stop(p)
 }
 animate(p,'attack',7)
}
