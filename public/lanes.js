// Local grid aligned with High Street. The pub faces Spittal Street to
// its north. The fence encloses the yard on three sides.
export const yard={line:40,north:-95,south:-71,east:54}
export const inBrawl=(x,z)=>x>=yard.line&&x<yard.east&&z>yard.north&&z<yard.south
export const nearBrawl=(x,z)=>x>=yard.line-6&&x<yard.east&&z>yard.north&&z<yard.south
export const laneTracks=[
 [2.8,[[-41,-47],[-41,-32],[-36,-28],[-35,-23],[-33,-18],[-33,12],[-32,31.5]]],
 [2.3,[[-33,12],[-44,13],[-53,11],[-57,10],[-57,-8]]],
 [2.2,[[9,-53],[21,-52],[41,-52]]],
 [2.1,[[20,-67],[21,-60],[21,-52]]]
]
export const parked=[[-38,-21,0],[-41,-21,0],[-30,-17,Math.PI],[-27,-17,Math.PI]]
export const pitches=[[-31,-26,0x9c4331],[-25,-26,0x346170],[-40,-7,0x606428],[-26,-7,0x7f3b56]]
export const orchard=[]
for(const x of [51,55,67,72,77])for(const z of [40,45,50])orchard.push([x,z])
export const folds=[[47,6,60,19],[47,19,60,26],[-10,145,9,153]]
export function laneRegion(x,z){
 if(inBrawl(x,z))return 'Brawlers’ End'
 if(x>=26&&x<=41&&z>=-71&&z< -60)return 'The Oarsman'
 if(x>=6&&z< -59)return 'Spittal Street'
 if(x>=47&&z>=32&&z<54)return 'Cider Orchard'
 if(x>47&&z>=54)return 'Rowing Meadow'
 if(x>45&&z>=4&&z<28)return 'Shepherd’s Fold'
 if(x>=48&&z>= -34&&z<4)return 'Flint Hollow'
 if(x< -68&&z< -34)return 'King’s Guard'
 if(x< -72)return z< -6?'Silver Pit':z<43?'Yew Wood':'Heron Bank'
 if(x>= -42&&x<= -22&&z> -31&&z<0)return 'Horse Fair'
 if(x>= -43&&x<= -38&&z>= -45&&z<= -31||x>= -37&&x<= -29&&z>=0&&z<=8)return 'Portlands Alley'
 if(x< -29&&x> -36&&z>=18&&z<=28)return 'Pound Footpath'
 return null
}
export function addLanes({prop,actor,house,fence,block,places}){
 const talk=(kind,job,x,z,name,face=0,extra={})=>actor(kind,x,z,name,'Talk to',{job,face,...extra})
 places.push(['King’s Guard',-74,-52],['Portlands Alley',-41,-40],['Horse Fair',-33,-18],
  ['The Oarsman',34,-73],['Silver Pit',-86,-18],['Yew Wood',-88,23],['Cider Orchard',58,37],
  ['Shepherd’s Fold',49,13],['Heron Bank',-85,69],['Rowing Meadow',56,60])
 // Wall the rear of the brawl yard, keeping an exit to the pub and a safe
 // path south. The red line spans its only opening.
 for(const s of [[-78,-59,-78,-34],[-78,-34,-43,-34],[-39,-34,-20,-34],
  [-47,9,-47,0],[-46,0,-36,0],[-30,0,-20,0],[-72,-34,-72,-15],[-72,-9,-72,-2],
  [-72,4,-72,35],[-72,41,-72,65],[-72,71,-72,74],
  [47,-32,47,-22],[47,-16,47,0],[47,34,47,60],
  [47,34,57,34],[63,34,81,34],[47,53,58,53],[64,53,81,53],[47,65,47,74],
  [-78,-59,-71,-59],[-39,-59,-38,-59],[25,-59,48,-59],[40,-71,54,-71],[54,-95,54,-71],[26,-95,54,-95],
  [47,6,47,11],[47,15,47,26],[47,6,60,6],[47,19,60,19],[47,26,60,26],[60,6,60,21],[60,24,60,26],
  [-10,145,-3,145],[2,145,9,145],[-10,153,9,153],[-10,145,-10,153],[9,145,9,153]])fence(...s)
 house('keys',34,-66,14,10,2)
 house('terrace',47,-65,11,10,2,'The Maltings')
 house('terrace',46,-90,12,9,0,'Cooperage')
 house('terrace',-86,58,10,8,2,'The Boat House')
 house('terrace',73,2,12,8,2,'The Wool Store')
 house('terrace',72,58,12,8,2,'The Cider House')
 talk('guard','sentry',-76,-52,'Sergeant Hart',1.57)
 talk('guard','sentry',-76,-48,'Corporal Vale',1.9)
 talk('guard','sentry',-75,-56,'Watchman Reed',1.1)
 talk('farmer','orchard',60,37,'Cecily Presswell',-1.6)
 for(const [x,z,name] of [[43,-76,'Red Jack'],[44,-80,'Ned Knuckles'],[47,-74,'Bess the Bold'],[48,-79,'Bill the Barrel']]){
  actor('brawler',x,z,name,'Attack',{brawler:true,level:6,max:36,damage:6,reward:13,face:-1.6})
 }
 talk('highwayman','cutpurse',-34,-21,'Silk Tom',1.3)
 talk('highwayman','cutpurse',-32,-12,'Lightfoot Liz',-1.9)
 talk('merchant','market',-28,-24,'Ada Oats',-.49)
 actor('merchant',-39,-10,'The Ragman','Tan hides with',{job:'market',face:2.52,tanner:true})
 for(const [x,z,r] of parked)block(x,z-Math.cos(r)*.5,2.1,5.25)
 for(const [x,z] of pitches)block(x,z,5.2,3.54)
 for(const [x,z] of orchard)block(x,z,1.52,1.52)
 for(const [x,z,w,d] of [[56,17,4.2,1.8],[50,20,4.2,1.8],[69,66,1.5,7.3],[72,66,1.5,7.3],[75,66,1.5,7.3],[0,150,4.2,1.8],[63,38,3.91,2.4],[52,37,2.6,2.54],[-93,-23,7,3],[-38,-15,4.2,1.68],
   [36,-86,3.7,2.35],[31,-86,3.7,2.35],[48,-83,3.7,2.35],[-72,-42,5,4],[26,-73,2,2],[50,-93,2,2]])block(x,z,w,d)
 for(const [x,z,item,name] of [
  [-37,-12,'coins','Scattered gold'],[-31,-22,'bread','Baker’s loaf'],[-24,-16,'wool','Dropped fleece'],
  [-41,-38,'logs','Bundle of logs'],[-33,6,'egg','Wild egg'],[-69,-54,'bread','Marching ration'],
  [-84,-21,'ore','Dropped copper'],[-82,34,'logs','Fallen timber'],[28,-75,'coins','Loose change'],
  [50,-78,'coins','Brawler’s purse'],[58,43,'egg','Nest egg'],[63,19,'wool','Loose fleece'],
  [-14,56,'bread','Picnic loaf'],[4,-14,'coins','Spilled gold'],[64,-17,'ore','Copper nugget']
 ])prop('loot',x,z,name,'Take',0,{item})
 const resources={
  iron:[[-74,-23],[-78,-17],[-93,-9],[-89,-5],[53,-15],[56,-8],[66,-31],[71,-26]],
  silver:[[-83,-26],[-89,-28],[-95,-19],[-89,-13],[-81,-7],[69,-21],[74,-16],[65,-12]],
  oak:[[-92,2],[-84,9],[-94,16],[-76,18],[-94,36],[-90,43],[-77,57],[-94,68],[58,-1],[51,-7],[72,-8],[70,10],[70,19],[76,30],[52,58],[65,69],[74,72]],
  yew:[[-95,9],[-90,14],[-81,16],[-96,24],[-92,30],[-81,26],[-77,8],[-82,43],[-96,53],[-78,50],[-95,61],[77,-30],[77,15],[54,63],[78,64]]
 }
 for(const [resource,coords] of Object.entries(resources))for(const [x,z] of coords){
  const tree=resource==='oak'||resource==='yew'
  prop(tree?'tree':'rock',x,z,{oak:'Old oak',yew:'Ancient yew',silver:'Silver seam',iron:'Iron outcrop'}[resource],tree?'Chop down':'Mine',tree?.79:1.26,{resource})
 }
 for(const x of [-92,-77,61,75])prop('spot',x,74,'Fishing spot','Fish')
 for(const [x,z] of [[-81,66],[61,66],[-87,-1]])prop('fire',x,z,'Campfire','Cook',.8)
}
