import {skills,level} from './items.js'

// Keep the level hints in the menus and the server's checks in sync. An
// enemy's displayed combat strength is distinct from the level to challenge it.
// Only the two quest bosses require training. Everyone can defend themselves
// against creatures that attack on sight, including with area spells.
export const combatLevels={warden:3,knight:5}
export const resources={
 logs:{skill:'wood',lv:1,xp:30,delay:210},
 oak:{skill:'wood',lv:2,xp:48,delay:260},
 yew:{skill:'wood',lv:4,xp:76,delay:330},
 elder:{skill:'wood',lv:5,xp:130,delay:450},
 ore:{skill:'mining',lv:1,xp:32,delay:190},
 iron:{skill:'mining',lv:2,xp:50,delay:240},
 silver:{skill:'mining',lv:4,xp:80,delay:300},
 starore:{skill:'mining',lv:5,xp:150,delay:480}
}
export const food={bread:12,trout:18,roast:20,loaf:22,pie:24}
export const livestock={
 hen:{hp:5,xp:8,loot:['meat','bones']},
 sheep:{hp:10,xp:14,loot:['meat','hide','bones']},
 cow:{hp:16,xp:19,loot:['meat','hide','bones']}
}
export function resourceKey(t){
 if(t.kind==='tree')return t.resource||'logs'
 if(t.kind==='rock')return t.resource||'ore'
}
export function requirement(t){
 const node=resources[resourceKey(t)]
 if(node)return {skill:node.skill,lv:node.lv}
 if(t.farm||t.damage||combatLevels[t.kind]&&!t.job)return {skill:'combat',lv:t.brawler?1:combatLevels[t.kind]||1}
 return null
}
export function locked(p,t){
 const req=requirement(t)
 if(!req)return ''
 const lv=level(p.xp[req.skill])
 if(lv>=req.lv)return ''
 const how={
  combat:'Train on goblins or skeletons.',
  wood:lv>=4?'Try cutting yew.':lv>=2?'Try cutting oak.':'Try a lime or beech tree.',
  mining:lv>=4?'Try mining silver.':lv>=2?'Try mining iron.':'Try mining copper.'
 }
 return t.name+' requires '+skills[req.skill][0]+' level '+req.lv+' (you have '+lv+'). '+how[req.skill]
}

// A second jerkin is for trading, not an additional layer of protection.
export function armour(p){
 return p.tier*2+Number(!!p.charm)+Number(!!p.bag.jerkin)
}
