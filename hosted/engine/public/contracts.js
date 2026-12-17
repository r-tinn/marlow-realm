import {items,skills,level} from './items.js'
import {taverns} from './world.js'

// The journal, dialogue and server use the same checklists. Totals are
// evaluated again at hand-in so trading in another window can't duplicate goods.
export const stories={
 regatta:{
  title:'Against the Current',icon:'pennant',
  reward:'90 gold and 6 extra mana',
  steps:[
   {job:'ferry',title:'Repair the racing skiff',text:'By the park landing, the ferryman has a broken oar and a hungry crew. Cut oak for the blades and cook a trout for supper.',
    skills:{fishing:3,wood:3},goods:{oak:2,trout:1},verb:'Outfit the skiff'},
   {job:'ferry',title:'Row the long course',text:'Take the long course from either landing. Round the upstream buoy and bring its gold pennant ashore.',verb:'Row for the pennant'},
   {job:'captain',title:'Claim the regatta purse',text:'Take the pennant to Captain Wren outside The Chequers.',goods:{pennant:1},verb:'Deliver the pennant'}
  ]
 },
 knight:{
  title:'The Drowned Knight',icon:'crest',
  reward:'150 gold and 8 extra health',
  steps:[
   {job:'sentry',title:'Win the King’s commission',text:'The guard beyond Borlase needs iron and a hide for the watch. Train in the churchyard, bury bones and take the supplies west.',skills:{combat:5,spirit:3},goods:{iron:2,hide:1},verb:'Supply the watch'},
   {job:'knight',title:'Break the river curse',text:'On the south bank, west of the landing, a drowned knight guards his crest. Bring food and a blessing. His magic grows stronger at half health.',verb:'Challenge the knight'},
   {job:'sentry',title:'Report to the guard',text:'Take the crest to the West Street barricade for your reward.',goods:{crest:1},verb:'Return the crest'}
  ]
 },
 tavern:{
  title:'Keys to the House',icon:'charter',
  reward:'A tavern, free rests and a supper trade',
  steps:[
   {job:'keys',title:'Pass the publican’s trial',text:'Get six stamps on the Tavern Trail. Bring supper for the guild to The Oarsman on Spittal Street. Stay west of the brawl line.',skills:{cooking:3,farming:2},goods:{roast:2,loaf:2,milk:1},stamps:6,verb:'Serve the guild supper'},
   {job:'orchard',title:'Secure the cider contract',text:'Cecily needs oak and iron for the cider press in the eastern orchard. She’ll supply your future house.',skills:{mining:3},goods:{oak:2,iron:2},verb:'Repair the press'},
   {job:'inn',title:'Choose your tavern',text:'Buy a deed from any of the six innkeepers on the trail. Your choice is permanent for this adventurer.',gold:200,verb:'Buy this tavern'}
  ]
 }
}
export const charm={skills:{smithing:2},goods:{silver:2,yew:1},gold:50}
export const serve={goods:{roast:1,loaf:1,egg:1}}
export function checklist(p,step){
 const list=[]
 const check=(name,current,target)=>list.push({name,current,target,met:current>=target})
 for(const [k,n] of Object.entries(step.skills||{}))check(skills[k][0],level(p.xp[k]),n)
 if(step.stamps)check('Pub stamps',p.visits.length,step.stamps)
 for(const [k,n] of Object.entries(step.goods||{}))check(items[k][0],p.bag[k]||0,n)
 if(step.gold)check('Gold',p.coins,step.gold)
 return list
}
export function accepts(job,step){
 return step&&(step.job===job||step.job==='inn'&&taverns.includes(job)||step.job==='ferry'&&job==='ferrysouth')
}
