import {inside} from './atlas.js'
export {inside}

// These outlines are also painted on the atlas. The intervening channel
// stays navigable by boat and the bridge itself is always safe.
export const northShore=[-78,-70,6,-70,25,-96,55,-96,55,-60,48,-60,48,-34,81,-34,81,74.5,-101,74.5,-101,-34,-78,-34]
export const southShore=[-43,120.5,35,120.5,35,146,10,146,10,154,-11,154,-11,146,-43,146]
export function wild(x,z){
 if(z>=74.5&&z<=120.5)return false
 if(z>120.5)return x>=35||x< -43||z>146&&(x< -11||x>=10||z>154)
 if(z>=-34)return x< -101||x>81
 if(z>=-60)return x< -78||x>48
 if(z>=-70)return x< -78||x>55
 return z< -96||x<6+(-70-z)*19/26||x>55
}
export function isFrontier(x,z){
 return wild(x,z)&&!(x>=35&&x<=81&&z>120.5&&z<=146)&&inside(x,z)
}
export function frontierRegion(x,z){
 if(z>120.5)return x>=35&&z<=146?'Giant’s Reach':'Ashwater Reach'
 return x>0?'Black Pines':'Thornwild'
}

// Hand-set lairs leave gaps for a careful traveller to slip between patrols.
// The rare nodes sit in pairs near a guard. Rune caches are shared loot.
export const dens=[
 [-39,-147,'dragon'],[-14,-128,'darkmage'],[12,-116,'giant'],[-48,-118,'demon'],
 [-14,-95,'giant'],[-66,-99,'darkmage'],[-90,-76,'demon'],[-93,-49,'giant'],
 [-117,-40,'darkmage'],[-125,-17,'giant'],[-147,8,'demon'],[-165,32,'dragon'],
 [-132,39,'giant'],[-114,13,'darkmage'],[-113,60,'demon'],
 [70,-76,'demon'],[98,-62,'darkmage'],[121,-47,'giant'],[150,-28,'dragon'],
 [110,-27,'demon'],[73,-47,'giant'],[143,-6,'darkmage'],[97,-4,'giant'],
 [119,18,'demon'],[95,30,'darkmage'],[99,58,'giant'],
 [-69,130,'darkmage'],[-31,157,'demon'],[2,169,'giant'],[25,179,'dragon'],
 [57,174,'darkmage'],[73,158,'demon']
].map(([x,z,kind])=>({x,z,kind}))

export function addFrontier({prop,actor,foes,seeded}){
 const names={dragon:'Briar drake',giant:'Moss giant',darkmage:'Thorn warlock',demon:'Hollow fiend'}
 const rand=seeded(405)
 for(const [i,{x,z,kind}] of dens.entries()){
  const [,level,max,damage,reward]=foes[kind]
  actor(kind,x,z,names[kind],'Attack',{level,max,damage,reward,frontier:true})
  const side=i%2?1:-1
  if(i%3!==1)prop('rock',x+side*4,z-2,'Star ore vein','Mine',1.25,{resource:'starore',frontier:true})
  if(i%3!==0)prop('tree',x-side*4,z+2,'Elder tree','Chop down',.78,{resource:'elder',frontier:true})
  if(i%3!==2)prop('loot',x+side,z+2,'Flint rune cache','Take',0,{item:'rune',frontier:true})
 }
 // A sparse second canopy. Keep each trunk away from the lairs and
 // leave a corridor along both banks and the perimeter of town.
 for(let x=-182;x<175;x+=13)for(let z=-164;z<194;z+=13){
  const u=x+Math.floor(rand()*7),v=z+Math.floor(rand()*7)
  if(!isFrontier(u,v)||dens.some(p=>Math.hypot(u-p.x,v-p.z)<8))continue
  if([[4,0],[-4,0],[0,4],[0,-4]].some(([dx,dz])=>!isFrontier(u+dx,v+dz)))continue
  const roll=rand()
  if(roll<.2)prop('rock',u,v,'Silver seam','Mine',1.25,{resource:'silver',frontier:true})
  else if(roll<.56)prop('tree',u,v,'Ancient yew','Chop down',.78,{resource:'yew',frontier:true})
  else prop('tree',u,v,'Old oak','Chop down',.78,{resource:'oak',frontier:true})
 }
}
