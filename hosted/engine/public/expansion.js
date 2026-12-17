// The same footprints drive the server's movement grid and the client models.
export const stalls = [
  {x: 17,z:-57,goods:'fish',dye:0x385d67},
  {x: 24,z:-57,goods:'herbs',dye:0x7d3432},
  {x: 31,z:-57,goods:'pottery',dye:0x57623a},
  {x: 38,z:-57,goods:'runes',dye:0x47385f},
  {x: 24,z:-47,goods:'fruit',dye:0x7b652f},
  {x: 31,z:-47,goods:'bread',dye:0x733231},
  {x: 38,z:-47,goods:'cloth',dye:0x3a516c},
]
// The river walk passes the hotel before the skull post. The old shrine
// is on the safe side so the party can assemble and pray before entering.
export const brink = {x:35,z:126}, altar = {x:31,z:133}
export {wild} from './frontier.js'
export const standingStones = [[35,130,2.9],[34,136,3.7],[57,124,3.1]]
export const cinders = [[65,132,2.6],[78,143,3.3]]
export const snags = [[44,135],[55,143],[62,123],[77,135]]
export const pens = [
  [-70,11,-63,16], [-70,16,-59,22], [-70,22,-59,28],
  [-70,45,-60,53], [-70,53,-60,60], [-51,54,-45,60]
]

export function expansionRegion(x,z){
  if (x>=13&&z<=-44) return 'St Swithun’s Market'
  if (x<-46&&z>=-5&&z<=28) return 'Pound Mill Farm'
  if (x>=5&&x<=27&&z>=121&&z<=137) return 'The Compleat Angler'
  return null
}

export function addExpansion({prop,actor,fence,block,foes,places}){
  const thing=(kind,x,z,name,verb,r=0)=>prop(kind,x,z,name,verb,r,{countryside:true})
  const talk=(kind,job,x,z,name,face=0,verb='Talk to')=>actor(kind,x,z,name,verb,{job,face})

  // The door is the interaction point. The tower occupies the square behind it.
  block(-62,5,6.65,6.65)
  thing('mill',-62,8,'Pound windmill','Grind at')
  thing('oven',-53,15,'Stone bread oven','Bake at',1.22)
  block(-49,15,2.4,1.8)
  for(const z of [1,5])for(const x of [-54,-51.5,-49])thing('wheat',x,z,'Golden wheat','Harvest')
  for(const s of [[-56,-1,-47,-1],[-56,-1,-56,2],[-56,4,-56,7],[-56,7,-53,7],[-50,7,-47,7]])fence(...s)
  talk('farmer','farmer',-55,9,'Old Barley',.8)
  talk('baker','baker',-51,16.5,'Betty the Baker',-.62)
  // Both farms have a lane between their open gates. Omit the lower rail
  // when the next pen in a row already supplies it.
  for(const [i,[x,z,X,Z]] of pens.entries()){
    const gate=i===5?x:X, back=gate===x?X:x
    fence(x,z,X,z)
    if(pens[i+1]?.[1]!==Z)fence(x,Z,X,Z)
    fence(back,z,back,Z)
    const len=Math.max(1.5,(Z-z-3)/2)
    fence(gate,z,gate,z+len)
    fence(gate,Z-len,gate,Z)
  }
  block(-68,13,2.5,1.55)
  block(-68,17,3.3,1.36)
  block(-68,26,2,2)
  // Higginson's smaller holding borders the paths west of Court Garden.
  block(-55,49,6.12,4.35)
  block(-68,46,3.38,1.3)
  block(-68,58,2.2,2)
  block(-47,55,2.6,1.6)
  block(-57,57,1.82,3.11)
  for(const z of [65,69])for(const x of [-50,-47.5])thing('wheat',x,z,'Meadow wheat','Harvest')
  for(const s of [[-52,64,-52,71],[-52,71,-46,71],[-46,71,-46,64]])fence(...s)
  for(const [kind,x,z,face] of [
    ['hen',-65,13,.4],['hen',-66,15,1.8],['hen',-68,15,1],
    ['cow',-65,18,1.9],['cow',-62,20,1],['cow',-68,20,2.6],
    ['sheep',-64,26,-.5],['sheep',-62,24,1.65],['sheep',-67,24,.9],
    ['cow',-63,47,-.25],['cow',-67,49,1.88],['cow',-64,51,.74],
    ['sheep',-68,55,-1.7],['sheep',-65,57,.95],['sheep',-62,55,.38],['sheep',-62,58,2.41],
    ['hen',-49,56,.63],['hen',-48,58,.92],['hen',-46,57,-1.3]
  ]){
    const verb={hen:'Collect egg from',cow:'Milk',sheep:'Shear'}[kind]
    actor(kind,x,z,kind==='hen'?'Hen':kind==='cow'?'Cow':'Sheep',verb,{face,farm:true})
  }

  for(const s of stalls)block(s.x,s.z,5.1,3.38)
  block(44,-52,4.75,6.4)
  talk('merchant','market',25,-54,'Mara the Factor',-.1,'Trade with')
  talk('merchant','market',31,-51,'Edwin Fairprice',3.3,'Trade with')
  actor('merchant',40,-52,'Jory of Spittal','Tan hides with',{job:'market',face:-1.57,tanner:true})

  thing('prayer',10,58,'All Saints’ altar','Pray at',1.04)
  thing('prayer',altar.x,altar.z,'Thames shrine','Pray at',1.14)
  for(const [x,z] of standingStones)block(x,z,1.8,1.8)
  for(const [x,z] of cinders)block(x,z,2.21,2.21)
  for(const [x,z] of snags)block(x,z,1.33,1.33)
  block(brink.x,brink.z,1.23,1.18)
  for(const [x,z] of [[42,127],[70,130]])prop('bones',x,z,'Scorched bones','Take')
  foes.giant=['Flint giant',11,67,9,34]
  foes.darkmage=['River warlock',9,46,8,26]
  foes.dragon=['Cinder drake',21,165,14,106]
  foes.demon=['Ash demon',16,104,12,65]
  for(const [kind,x,z] of [['giant',45,124],['giant',40,142],['darkmage',54,136],
    ['dragon',68,141],['demon',75,125],['goblin',25,50],['goblin',-27,67]]){
    const [name,level,max,damage,reward]=foes[kind]
    actor(kind,x,z,name,'Attack',{level,max,damage,reward})
  }
  places.push(['Pound Mill Farm',-58,10],['Wheat field',-54,3],['Bread oven',-54,17],
    ['St Swithun’s Market',25,-52],['Giant’s Reach',37,130],['The Compleat Angler',16,124],['Higginson Meadow',-55,55])
}
