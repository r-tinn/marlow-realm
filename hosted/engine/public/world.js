import {addFrontier,wild,frontierRegion} from './frontier.js'
import {addRiver} from './river.js'
import {addLanes,laneRegion,folds} from './lanes.js'
export {inBrawl} from './lanes.js'
import {addExpansion,expansionRegion,pens} from './expansion.js'
// The grid follows High Street. The atlas and compass use geographic north. Distances are compressed, especially between the High Street and West Street.
export const spawn = {x:0,z:1}
export const maze={x:-33,z:63,r:3.4}
// A diagonal approach from the Causeway forks towards Court Garden and
// the landing. The Thames Path hugs the river all the way to the meadow.
export const parkPaths=[
 [2.4,[[-6,39],[-13,48],[-18,55],[-20,63],[-19,72]]],
 [2.1,[[-18,55],[-24,56],[-34,56],[-43,56],[-43,62],[-60,62]]],
 [2.2,[[-34,31],[-34,40],[-34,44]]],
 [1.9,[[-34,40],[-43,44],[-43,56],[-42,65],[-39,72]]],
 [2.1,[[-24,56],[-26,62],[-24,72]]],
 [2.8,[[0,72],[-54,73],[-65,69],[-71,68]]]
]
export const houses = [], props=[], actors=[], fences=[], graves=[], obstacles=[]
export const buildings = {keys:'The Oarsman',bank:'Marlow Bank',hall:'Old Town Hall',sainsburys:"Sainsbury’s",chequers:'The Chequers',churchill:'Churchill Tap',ivy:'The Ivy Marlow Garden',george:'George & Dragon',coach:'The Coach',brewery:'The Old Brewery',duke:'The Duke of Clarence',church:'All Saints’ Church',school:'Sir William Borlase’s',obelisk:'The Obelisk'}
export const taverns=['coach','duke','chequers','churchill','brewery','george']
export const pubs = {
  coach:'The cook has a rule about eels. If they can whistle, throw them back.',
  duke:'The bell used to call the ferryman through the fog. Now it calls up bones.',
  chequers:'Those beams came from a ship. On a windy night the whole place creaks like a hull.',
  churchill:'I saw a man in a black cloak walk south over the bridge. He left no footprints.',
  brewery:'The malt’s gone missing again. Goblins have quite a nose for barley.',
  george:'See the spire? That’s the bell they stole. The keeper stands by the west door.'
}
function block(x,z,w,d) {obstacles.push({x,z,w,d})}
function house(kind,x,z,w,d,dir=0,title) {
  const indoor=taverns.includes(kind)||['ivy','sainsburys','bank','keys'].includes(kind)
  houses.push({kind,x,z,w,d,dir,title,id:'h'+houses.length,indoor})
  if(indoor){
   const a=dir*Math.PI/2
   function wall(u,v,W,D){
    const X=x+Math.sin(a)*v+Math.cos(a)*u,Z=z+Math.cos(a)*v-Math.sin(a)*u
    block(X,Z,...(Math.abs(dir)===1?[D,W]:[W,D]))
   }
   for(const side of [-1,1]){
    wall(side*(w/2-.16),0,1.18,d+1)
    wall(side*(w/4+.55),d/2,w/2-.8,1.16)
    wall(side*(w/2-1.7),1.45,2.4,3.0)
   }
   wall(0,-d/2,w,1.4)
   wall(0,-d/2+2.9,w,1.47)
   return
  }
  block(x,z,...(Math.abs(dir)===1?[d+.55,w+.48]:[w+.48,d+.55]))
}
house('hall',0,-65,15,9)
house('terrace',-12,-65,9,9,0,'The Crown')
house('terrace',12,-74,9,8,0,'The Assembly Rooms')
house('obelisk',0,-52,3.3,3.3)
house('school',-56,-60,24,10,0)
house('church',16,65,17,9)
house('sainsburys',-30,-63,15,10)
house('coach',-24,-39,9,10,2)
house('terrace',-33,-39,9,10,2,'The Stables')
house('terrace',-41,-60,6,9)
house('terrace',-52,-39,15,9,2)
house('terrace',-64,-40,9,10,2)
for (const side of [-1,1]) {
  let z=-44
  const row=side<0?
    [['terrace',9],['terrace',10,'Marlow Books'],['bank',9],['duke',13],['ivy',12],[null,7],['brewery',12]]:
    [['terrace',8],['terrace',9],['sainsburys',10],['churchill',8],['chequers',11],[null,8],['terrace',8],['terrace',8],[null,8],['george',10]]
  for (const [k,w,title] of row) {
    if(k) house(k,side*14,z+w/2,w,10,-side,title)
    z+=w
  }
}
for(const x of [24,33,42]) {
  house('terrace',x,-4,9,9,0)
  if(x<42) house('terrace',x,13,9,9,2)
}
// The rear of the east shop row encloses Liston Court. Leave an escape
// towards the market and an opening to the east by the cut-through.
for(const z of [-32,-23,-14])house('terrace',22.5,z,9,7,1)
house('terrace',42,-28,10,8,-1)
house('terrace',42,-13,8,8,-1)
house('terrace',-24,4,9,9)
house('terrace',-42,4,9,9)
house('compleat',16,131,20,10,2,'The Compleat Angler')
house('court',-34,49,14,8,0,'Court Garden House')
function prop(kind,x,z,name,verb,radius=0,extra={}) {
  const p={id:'p'+props.length,kind,x,z,name,verb,...extra}
  props.push(p)
  if(radius) block(x,z,2*radius,2*radius)
  return p
}
function actor(kind,x,z,name,verb,extra={}) {
  actors.push({id:'c'+actors.length,kind,x,z,name,verb,...extra})
}
export const foes={
 goblin:['Barley goblin',2,14,3,7],skeleton:['Skeleton',4,22,5,11],ghoul:['Churchyard ghoul',6,32,7,17],
 highwayman:['Highwayman',8,44,8,22],warden:['The Bell Thief',15,120,11,60]
}
actor('guard',5.75,-3,'Captain Wren','Talk to',{job:'captain',face:-.92})
actor('wizard',-54,-52,'Master Alder','Talk to',{job:'school'})
actor('priest',6,62,'Brother Ash','Talk to',{job:'church'})
actor('angler',-24,72,'Nell the Angler','Talk to',{job:'angler'})
actor('guard',-7.8,-46.7,'Town crier','Talk to',{job:'obelisk'})
actor('merchant',-6,13,'Tess the Smith','Talk to',{job:'smith'})
actor('guard',-3,73,'Bridge watch','Talk to',{job:'bridge'})
function addVendor(h){
 const {kind,x,z,d,dir}=h, sign=dir===2?-1:1
 const X=x+Math.sin(dir*Math.PI/2)*(1.9-d/2),Z=z+Math.cos(dir*Math.PI/2)*(1.9-d/2)
 if(h.indoor){
   actor(kind==='bank'?'banker':kind==='sainsburys'?'merchant':'innkeeper',Math.round(X*2)/2,Math.round(Z*2)/2,buildings[kind],kind==='bank'?'Bank at':kind==='sainsburys'?'Shop at':'Visit',{job:kind,face:dir*Math.PI/2,house:h.id})
 }
}
houses.forEach(addVendor)
for(const [kind,x,z] of [['goblin',-13,42],['goblin',-4,6.6],['goblin',-29,29],['goblin',-55,58],['goblin',-48,20],['goblin',-63,-20],['skeleton',15,52],['skeleton',29,58],['ghoul',35,48],['ghoul',36,66],['highwayman',29,-24],['highwayman',-57,-29],['highwayman',-17,142],['warden',16,141]]) {
 const [name,level,max,damage,reward]=foes[kind]
 actor(kind,x,z,name,'Attack',{level,max,damage,reward})
}
for(const [x,z] of [[-41,77],[-38,78],[-31,79],[-26,78],[-8,78],[24,77]])actor('duck',x,z,'Mallard','Feed')
for(const [x,z] of [[49,9],[56,12],[50,15],[3,149],[-4,148]])actor('cow',x,z,'Cow','Milk',{farm:true})
for(const [x,z] of [[48,22],[52,24],[56,22]])actor('sheep',x,z,'Sheep','Shear',{farm:true})
for(const [x,z] of [[-5,-35],[5,-26],[-5,-18],[5,-10],[-5,-7],[5,10],[-5,19],[5,28],[-5,35],[-9,48],[-8,60],[-14,68],[-22,60],[-39,63],[-54,70],[-62,62],[-58,44],[-50,35],[-58,23],[-36,24],[-26,39],[-20,27],[-49,49],[-63,-1],[-25,-31],[-44,-15],[-29,-10],[28,42],[41,55],[29,68],[40,36],[23,24],[-40,-54],[31,-41],[-6,129],[-12,127],[-37,126],[-38,138],[-24,132],[-13,138],[29,139]]) {
 const mature=Math.abs(x)>8&&z>12&&(x+z)%2===0
 prop('tree',x,z,mature?'Old oak':Math.abs(x)>8?'Beech tree':'Lime tree','Chop down',.78,mature?{resource:'oak'}:{})
}
for (const [x,z] of [[-43,-21],[-50,-17],[-56,-22],[-54,-11],[-59,-12],[-59,33],[-54,37],[-63,39],[35,-37],[37,-32],[-27,141]])prop('rock',x,z,'Copper outcrop','Mine',1.25)
for (const [x,z] of [[-24,74],[-34,74],[-61,74],[-12,74],[9,74],[-46,74],[-15,121]])prop('spot',x,z,'Fishing spot','Fish')
for (const [x,z] of [[-27,70],[-45,66],[-9,132],[-24,-12]])prop('fire',x,z,'Campfire','Cook at',.8)
prop('anvil',-6,11,'Smith’s anvil','Forge',.8)
prop('altar',-57,-53,'Borlase lectern','Study',.65)
prop('shrine',0,-52,'The Obelisk','Read')
prop('board',-5,.75,'Town noticeboard','Read',.68)
prop('cross',-5,43,'The Causeway','Read memorial',1.25)
for(let x=12;x<=38;x+=5) for(let z=47;z<=67;z+=5) {
 if((z>=60&&x<26)||(z===52&&x<26)||(z===57&&x===27))continue
 graves.push([x,z]);block(x,z,1.15,.84)
}
for(const [x,z] of [[9,49],[19,55],[29,51],[30,64],[-16,46],[-29,33]])prop('bones',x,z,'Lost bones','Take')
function fence(x,z,X,Z,style='fence'){
 fences.push({x,z,X,Z,style})
 block((x+X)/2,(z+Z)/2,Math.abs(x-X)+.65,Math.abs(z-Z)+.65)
}
for(const segment of [[-27,17,-20,17],[-38,17,-34,17]])fence(...segment)
for(const segment of [[7,45,7,50],[7,54,7,59],[7,45,41,45],[41,45,41,71],[41,71,26,71]])fence(...segment,'wall')
export const places=[
 ['The Obelisk',0,-49],['Marlow Bank',-14,-20],['Pound Lane',-16,36],['Station Road',16,32],['Institute Road',17,5],['Spittal Street',21,-68],['West Street',-35,-47],['Borlase School',-53,-52],['Sainsbury’s',6,-22],['The Chequers',14,-4],['High Street',0,1],['The Old Brewery',-7,22],['Higginson Park',-19,49],['Court Garden House',-34,56],['Copper quarry',-51,-21],['All Saints’',5,64],['Churchyard',19,52],['Marlow Bridge',0,86],['South bank',0,125]
]
addExpansion({prop,actor,fence,block,foes,places})
actor('wizard',-3.74,-4.75,'Silas the Apprentice','Talk to',{job:'apprentice',face:2.22})
actor('guard',3.65,4.6,'Harbour watch','Talk to',{job:'watch',face:-2.2})
actor('farmer',.1,-11,'Pip Greenacre','Talk to',{job:'porter',face:.3})
actor('guard',-6,-30,'West Street watch','Talk to',{job:'watch',face:1.55})
actor('angler',-7,45,'River guide','Talk to',{job:'guide',face:1.24})
// [standing tile, point of interest, animation, repetitions]. Work is ambient
// and never depletes a player's tree or ore deposit.
const duties={
 bank:[[ -17,-20,-14,-20,'count',3 ]],
 smith:[[-6,13,-6,11,'hammer',3]],
 angler:[[-24,72,-24,74,'fish',2]]
}
function citizen(kind,job,name,stops){
 const [x,z]=stops[0]
 actor(kind,x,z,name,'Talk to',{job})
 duties[job]=stops
}
citizen('miner','prospector','Kit Copperhand',[
 [-50,-15,-50,-17,'mine',5],[-54,-13,-54,-11,'mine',4],[-57,-20,-56,-22,'mine',3]])
citizen('miner','stonecutter','Bess Flint',[
 [-61,39,-63,39,'mine',3],[-56,37,-54,37,'mine',4]])
citizen('woodcutter','forester','Will of the Woods',[
 [-10,48,-9,48,'chop',5],[-10,60,-8,60,'chop',4],[-14,66,-14,68,'chop',4]])
citizen('woodcutter','coppicer','Molly Coppice',[
 [-6,20,-5,19,'chop',4],[-6,33,-5,35,'chop',4],[-20,26,-20,27,'chop',4]])
citizen('banker','courier','Ned the Collector',[
 [-14,-20,-17,-20,'count',2],[6,-22,10,-22,'count',2],[-7,-21,-17,-20,'wave',1]])
citizen('merchant','hawker','Elsie Spender',[
 [6,0,9,-2,'count',2],[-7,-9,-11,-9,'wave',1],[-13,-21,-17,-20,'count',2],[6,-14,9,-13,'count',2]])
citizen('merchant','factor','Jasper the Factor',[
 [8,-57,0,-52,'count',2],[18,-54,17,-57,'count',2],[32,-50,31,-47,'wave',1]])
addLanes({prop,actor,house,fence,block,places})
addVendor(houses.find(h=>h.kind==='keys'))
addRiver({actor,places})
actor('knight',-32,128,'The Drowned Knight','Attack',{level:24,max:195,damage:13,reward:85,face:2.7})
places.push(['Drowned Knight',-29,128])
const pastures=[...pens,...folds]
for(const a of actors){
 if(duties[a.job])a.duties=duties[a.job]
 if(a.farm)a.pasture=pastures.find(([x,z,X,Z])=>a.x>x&&a.z>z&&a.x<X&&a.z<Z)
}
export const activeNPC=a=>!!(a.duties||a.pasture)
addFrontier({actor,prop,foes,seeded})
export {wild}
export function region(x,z){
 if(wild(x,z))return frontierRegion(x,z)
 if(z>74&&z<121&&x< -5)return 'River Thames'
 if(z<=74){
  const lane=laneRegion(x,z)
  if(lane)return lane
 }
 if(x>=-42&&x<=-26&&z>=44&&z<=56)return 'Court Garden House'
 if(Math.hypot(x-maze.x,z-maze.z)<=maze.r)return 'Millennium Maze'
 if(x<-44&&z>=43&&z<72)return 'Higginson Meadow'
 if(x< -4&&x>=-58&&Math.abs(z-Math.max(31,39+x*.22))<3.1)return 'Pound Lane'
 const extra=expansionRegion(x,z)
 if(extra)return extra
 for(const h of houses)if(h.indoor&&inBox(x,z,{...h,w:Math.abs(h.dir)===1?h.d:h.w,d:Math.abs(h.dir)===1?h.w:h.d}))return buildings[h.kind]
 if(z>120&&x<-24)return 'Knight’s Rest'
 if(z>120)return 'South Bank'
 if(z>=74)return 'Marlow Bridge'
 if(z>43 && x>6)return z>=60&&x<27?'All Saints’ Church':'Churchyard'
 if(z>36&&x>-6&&x<7)return 'The Causeway'
 if(z>34&&x<0||x<-19&&z>=17)return 'Higginson Park'
 if(z<-44)return x<-10?(x<-41?'Borlase School':'West Street'):x>10?'Spittal Street':'Market Square'
 if(x>=20&&x<47&&z>=-39&&z<-8)return 'Liston Court'
 if(x<-38&&z<0)return 'Copper Quarry'
 if(x>9&&z>=0&&z<=9)return 'Institute Road'
 if(x>9&&z>25)return 'Station Road'
 if(x<-9&&z>7)return 'Drayman’s Lane'
 return 'High Street'
}
export function inBox(x,z,b){return Math.abs(b.x-x)<b.w/2 && Math.abs(b.z-z)<b.d/2}
export function seeded(seed) {
 let n=seed|0
 return ()=>((n=(Math.imul(n,1664525)+1013904223)|0)>>>0)/4294967296
}
