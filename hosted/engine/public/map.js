import { actors, houses, props, fences, graves, maze, seeded } from './world.js'
import {northShore,southShore,wild} from './frontier.js'
import {streets,circles,northAngle} from './streets.js'
import {laneTracks,yard,parked,pitches,orchard} from './lanes.js'
import {landings,quayX,buoyX,midway} from './river.js'
import {atlas,chartHeight,paintSurvey,survey,fromPage} from './atlas.js'
import {stalls,standingStones,cinders,snags,brink} from './expansion.js'

// The map is drawn in world coordinates with one cached painted ground layer.
// Live symbols stay separate so the roads and roofs need painting only once.
const paper = {w:1750,h:1720,x:875,y:753,scale:4}
const local = { w: 1780, h: 1780, x: 890, y: 840, scale: 4 }
const backgrounds = new Map(), views = new WeakMap()
const tau = Math.PI*2
const pen = '#39281b', cream = '#fff0bd'
const palette = { you:'#fff8e0', friends:'#70f3ff', quest:'#ffcc28' }
const threats=new Set(actors.filter(a=>a.damage&&!['goblin','warden','knight'].includes(a.kind)).map(a=>a.id))
const bank = houses.find(h=>h.kind==='bank')
const riches=props.filter(p=>p.frontier&&(p.resource==='starore'||p.resource==='elder'||p.item==='rune'))

function paint(c,fill,stroke,width) {
  if (fill) { c.fillStyle=fill; c.fill() }
  if (stroke) { c.lineWidth=width; c.strokeStyle=stroke; c.stroke() }
}
function oval(c,x,y,rx,ry,col,edge,w=.3) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,tau)
  paint(c,col,edge,w)
}
function path(c,p,col,edge,w=.3) {
  c.beginPath()
  c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  if(col)c.closePath()
  paint(c,col,edge,w)
}
function line(c,p,col,w=.3) { path(c,p,null,col,w) }
function box(c,x,y,w,h,col,edge,b=.3) {
  c.beginPath(); c.rect(x-w/2,y-h/2,w,h)
  paint(c,col,edge,b)
}

function oak(c,x,y,r,dark) {
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  oval(c,.23,.49,1.08,.77,'#263b2566')
  const green=dark?'#436135':'#53752b'
  oval(c,0,0,1,.97,green,'#304627',.153)
  oval(c,-.34,.16,.61,.535,dark?'#658341':'#91ac41')
  oval(c,.344,-.21,.56,.619,dark?'#5c7939':'#789c33')
  oval(c,-.204,-.39,.607,.534,dark?'#7b964e':'#a2bb4d')
  line(c,[-.65,-.42,-.456,-.66,-.21,-.716],dark?'#a1af64':'#d7d76c',.119)
  c.restore()
}

// The High Street spine, its two branches at the Obelisk and the
// turn into Pound Lane. Show the alley to the park on the atlas only.
const mainRoads=streets.filter(([width],i)=>width>=6||i===6).map(([w,p])=>[w,p.flat()])
function roadwork(c,big) {
  const roads=big?[...mainRoads,[1.9,laneTracks[0][1].flat()]]:mainRoads
  const road=big?'#dfc384':'#796958', path=big?'#e1cb8c':'#8e7646'
  if(big)for(const [extra,col] of [[1.87,'#856d49'],[1.2,'#efe0a0']]){
    for(const [w,p] of roads)if(w>=4)line(c,p,col,w+extra)
    for(const [x,z,r] of circles)oval(c,x,z,r+extra/2,r+extra/2,col)
  }
  for(const [w,p] of roads)if(w<4)line(c,p,path,w)
  for(const [w,p] of roads)if(w>=4)line(c,p,road,w)
  for(const [x,z,r] of circles)oval(c,x,z,r,r,road)
  const rnd=seeded(572)
  for(const [w,p] of roads)for(let i=2;i<p.length;i+=2){
    const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],len=Math.hypot(dx,dz)
    for(let n=0;n<len*w*.31;n++){
      const t=rnd(),h=(rnd()-.5)*(w-.72)/len
      const x=p[i-2]+dx*t+dz*h,z=p[i-1]+dz*t-dx*h
      line(c,[x,z,x+.52,z-.07],big?(rnd()<.5?'#f9e8ba86':'#b28e6142'):(rnd()<.5?'#a6998938':'#45372428'),.24)
    }
  }
  for(const [x,z,r,core] of circles){
    const market=r>6
    for(const t of market?[4.07,5.46]:[3.17])oval(c,x,z,t,t,null,big?'#bb9454':'#675648',.19)
    oval(c,x,z,core+.61,core+.61,big?'#e0c596':'#a39580',big?'#927044':'#4d453c',.28)
    oval(c,x,z,core,core,market?'#626927':big?'#f2dfbe':'#c3ab8d',big?'#907043':'#4f432e',.26)
  }
}

function wilderness(c,big) {
  // The burned ground is a patch around the drake. The rest is open heath.
  path(c,[35,122,81,122,81,146,35,146],big?'#917e4461':'#635737')
  path(c,[57,138,63,128,72,131,79,127,81,143,69,146,64,142],big?'#87523b':'#593b2b')
  line(c,[brink.x,121.5,brink.x,146],big?'#a44728':'#a54528',.41)
  for(const [x,z,r] of cinders){
    oval(c,x,z,r*.58,r*.49,'#402925')
    for(const s of [-1,1])line(c,[x,z,x+s*.73,z-.61*s,x+s*1.52,z-.42*s,x+s*1.86,z-1.11*s],'#cf541e',.24)
    oval(c,x,z,.59,.46,'#f99328')
  }
  for(const [x,z] of snags){
    line(c,[x,z+.62,x-.22,z-1.91,x+.56,z-3.32],'#2d201d',.54)
    line(c,[x-1.44,z-2.67,x,z-1.35,x+1.41,z-2.49],'#2d201d',.34)
  }
}

function town(c,color){
  for(const shore of [northShore,southShore])path(c,shore,color)
}
function landscape(c,rnd) {
  box(c,0,30,450,460,'#54744d')
  // Chalk hills behind the fringe of woodland.
  for(let i=0;i<860;i++){
    const x=rnd()*430-215,z=rnd()*410-180,s=3+rnd()*14
    oval(c,x,z,s*1.35,s,rnd()>.5?'#b0c17419':'#163c3111')
  }
  for(let i=0;i<4700;i++){
    const x=rnd()*380-193,z=rnd()*365-168
    if(wild(x,z))line(c,[x,z,x+.35,z-.55,x+.53,z+.17,x+1,z-.34],rnd()>.5?'#bdcc874a':'#294c3349',.23)
  }
  town(c,'#a6b75d')
  for(let i=0;i<190;i++){
    const x=rnd()*117-70,z=rnd()*130-57
    oval(c,x,z,2+rnd()*7,2+rnd()*6,rnd()>.5?'#efe2872d':'#5d893123')
  }
  for(let i=0;i<4500;i++){
    const x=rnd()*218-114,z=rnd()*253-81
    if(z>74&&z<121)continue
    line(c,[x,z,x+.2,z-.54,x+.56,z,x+.88,z-.34],rnd()<.5?'#f7f49a52':'#3e672437',.17)
  }
  // Clumps of low-contrast foliage leave the open land between them legible.
  const woods=[]
  for(let i=0;i<860;i++){
    const x=rnd()*380-193,z=rnd()*365-168
    if(!wild(x,z))continue
    for(let n=0;n<3;n++)woods.push([x+rnd()*6,z+rnd()*5,1.05+rnd()*1.38,true])
  }
  for(const p of props)if(!p.frontier&&p.kind==='tree'&&Math.abs(p.x)>10)
    woods.push([p.x,p.z,1.8,p.resource==='yew'])
  oval(c,-53,-17,12,8,'#96805d77')
  oval(c,-51,-18,9,6,'#a8926d84')
  box(c,24,58,34,26,'#697c5388')
  roadwork(c,true)
  wilderness(c,true)
  for(const {x,z,X,Z,style} of fences) {
    line(c,[x+.22,z+.44,X+.22,Z+.44],'#40542c88',1.04)
    line(c,[x,z,X,Z],style==='wall'?'#514c43':'#725438',style==='wall'?1.23:.73)
    const n=Math.ceil(Math.hypot(X-x,Z-z)/3)
    for(let i=0;i<=n;i++)box(c,x+(X-x)*i/n,z+(Z-z)*i/n,.69,.69,style==='wall'?'#c3c0a3':'#d9b36f')
  }
  for(const [x,z] of graves){
    box(c,x+.35,z+.38,1.84,1.09,'#3b4636')
    box(c,x,z,1.59,1.16,'#c6c3a9','#555345')
  }
  return woods
}

function water(c,rnd) {
  const river=c.createLinearGradient(0,74.5,0,120.5)
  for(const [stop,color] of [[0,'#81c4b8'],[.11,'#519bab'],[.53,'#377b9d'],[.87,'#529faf'],[1,'#85c4ae']])river.addColorStop(stop,color)
  for(const [z,col] of [[50,'#75623b'],[48.6,'#d7c685'],[46,river]])box(c,0,97.5,440,z,col)
  for(const [dz,h] of [[74.9,1],[120.1,-1]]) {
    for(let k=0;k<200;k++){
      const x=rnd()*262-136,z=dz+rnd()*3*h
      line(c,[x,z,x+.99,z-.17*h,x+2.6,z], '#cceace8e',.26)
    }
  }
  for(let i=0;i<330;i++){
    const x=rnd()*251-133,y=77+rnd()*41
    line(c,[x,y,x+1,y+.22,x+1.9+rnd()*2,y],rnd()>.5?'#e4ffdf60':'#194a694f',.23)
  }
  for(let i=1;i<=6;i++){
    const r=maze.r*i/6
    oval(c,maze.x,maze.z,r,r,null,'#ac5636',.27)
  }
  // Suspended span, stone piers and chain anchors.
  box(c,1.36,97.5,9.12,45.4,'#143c506b')
  box(c,0,97.5,7.19,46.6,'#b0a78e','#433b32',.61)
  box(c,0,97.5,4.59,46.5,'#786d64')
  for(let z=75;z<121;z+=1.13)line(c,[-2.2,z,2.2,z],'#cec29c59',.193)
  for(const s of [-1,1]){
    line(c,[s*2.88,74.6,s*2.88,120.4],'#463a2e',.56)
    for(let z=77;z<120;z+=2.68)box(c,s*3.1,z,.88,.69,'#e8e2c6','#675544',.18)
    for(const z of [84,111]){
      box(c,s*3.69,z,3.8,5.25,'#665547',pen)
      box(c,s*3.35,z-.55,3.16,4.04,'#cdbc96',pen)
      box(c,s*3.35,z-.73,2.21,2.83,'#f2dfb6')
      box(c,0,z-1.91,7,1.51,'#cbb794',pen)
    }
  }
}

function roof(c,{x,z,w,d,dir,kind}) {
  c.save()
  c.translate(x,z)
  if(kind==='obelisk') {
    box(c,0,0,3.3,3.3,'#86715a',pen)
    path(c,[-1.32,1,0,-5,1.32,1,0,1.31],'#f7e8c9',pen,.37)
    path(c,[0,1.31,0,-5,1.32,1],'#968673')
    c.restore()
    return
  }
  c.rotate(-dir*Math.PI/2)
  const slate=['school','church','hall','churchill','bank'].includes(kind)||(kind==='terrace'&&(x+z)%3===0)
  const sun=slate?'#839698':kind==='sainsburys'?'#ed9f4d':'#ce7041'
  const dark=slate?'#4a5860':kind==='sainsburys'?'#ab5929':'#963f2b'
  const ridge=slate?'#c5c6b3':'#f1ab68'
  box(c,0,.68,w-.08,d+.08,'#59422b8a')
  box(c,0,0,w-.21,d-.14,'#f9d895','#563327',.48)
  const a=w/2-.48,b=d/2-.61
  path(c,[-a,-b,a,-b,a,b,-a,b],sun,pen,.24)
  path(c,[-a,0,a,0,a,b,-a,b],dark)
  for(let i=-a+.88;i<a;i+=1.24)line(c,[i,-b,i,b],'#38292430',.14)
  line(c,[-a,.02,a,.02],ridge,.6)
  box(c,-a*.61,-b*.61,1.37,1.39,'#73462b','#f2ca8b',.22)
  if(kind==='school'||kind==='hall'){
    for(const i of [-1,0,1]) {
      box(c,i*w*.30,0,w*.217,d-.27,dark,pen,.33)
      path(c,[i*w*.30-w*.1,-b,i*w*.30+w*.1,-b,i*w*.30,b],sun)
    }
    oval(c,0,0,1.73,1.73,cream,pen,.29)
    line(c,[0,-1.2,0,0,.91,.39],pen,.4)
  }
  if(kind==='church'){
    box(c,0,0,4.73,d+2.6,'#a59368',pen,.51)
    box(c,-5.11,0,5.76,5.81,'#d3c7a6',pen,.61)
    path(c,[-7.76,.94,-5.1,-9.6,-2.61,.94,-5.1,2.4],'#5b6263',pen,.47)
    path(c,[-7.76,.94,-5.1,-9.6,-5.1,2.4],'#93a6a6')
    line(c,[-5.1,-9.4,-5.1,-11.86],'#4c3522',.57)
    line(c,[-6.3,-10.78,-3.9,-10.78],'#4c3522',.5)
  }
  c.restore()
}

function extras(c,big){
  for(const [x,z] of orchard){
    oval(c,x,z,1.9,1.8,big?'#61772b':'#3e5b1d',pen,.28)
    oval(c,x+.6,z+.23,.53,.45,'#b23214')
  }
  for(const [x,z,dye] of pitches){
    box(c,x,z,5.5,3.8,'#'+dye.toString(16),pen)
    for(const i of [-1,0,1])box(c,x+i*1.52,z,.76,3.42,cream)
  }
  for(const [x,z] of parked)box(c,x,z,2.1,5.16,'#a8682c',pen)
  line(c,[yard.line,yard.north,yard.line,yard.south],'#bc2612',.81)
  for(const {z,sign} of landings){
    box(c,quayX,z+sign*1.28,3.3,3.2,'#aa7440',pen,.35)
    oval(c,quayX,z+sign*5.22,1.24,2.8,'#ce9b5b',pen,.4)
    line(c,[quayX-3,z+sign*5,quayX+3,z+sign*5],cream,.57)
  }
  if(big){
    c.save()
    c.setLineDash([1.66,1.5])
    c.beginPath()
    c.moveTo(quayX,81)
    c.bezierCurveTo(-23,87,-52,85,buoyX,midway)
    c.bezierCurveTo(-56,108,-23,109,quayX,114)
    c.lineWidth=.6;c.strokeStyle='#ffeca7';c.stroke()
    c.restore()
    line(c,[buoyX,midway,buoyX,midway-4],pen,.5)
    path(c,[buoyX,midway-4,buoyX+4,midway-2.8,buoyX,midway-1.6],'#ffd43b',pen)
  }
}
function atlasDetails(c) {
  extras(c,true)
  // The meadow barn faces the livestock pens. A gold key marks the bank.
  box(c,-55,49,6.45,4.98,'#882f1e',pen,.35)
  box(c,-55,49.94,1.94,2.88,'#3b261e',cream,.21)
  path(c,[-58.93,48.11,-56.83,45.43,-53.17,45.43,-51.07,48.11],'#cc8345',pen,.34)
  line(c,[-56.83,45.46,-53.17,45.46],cream,.36)
  for(let i=0;i<5;i++)line(c,[-51.1+i,64.7,-51.1+i,70.11],i%2?'#eada7c':'#bb8a36',.71)
  if(bank){
    const {x,z}=bank
    for(const [color,w] of [[pen,1.4],['#ffda4e',.74]]){
      line(c,[x,z+.62,x+1.94,z-1.42,x+2.55,z-.8],color,w)
      oval(c,x-.53,z+1.24,.92,.92,null,color,w)
    }
  }
  // Mill in elevation, with the canvas sails raised above the grain.
  c.save()
  c.translate(-62,5)
  oval(c,1,1,4,2,'#48331c66')
  path(c,[-3.4,2,-2.36,-7.2,2.36,-7.2,3.4,2],'#e8c994',pen,.38)
  path(c,[.98,-7.2,2.36,-7.2,3.4,2,1.3,2],'#a38360')
  path(c,[-3.1,-7,0,-10,3.1,-7],'#9c452e',pen,.41)
  box(c,.25,.69,1.47,2.7,'#704125',pen)
  c.translate(0,-5.22)
  c.rotate(.73)
  for(let i=0;i<4;i++){
    c.rotate(tau/4)
    line(c,[0,0,0,-6.8],pen,.53)
    box(c,.75,-4.41,1.64,4.14,'#fff0bd',pen,.27)
    for(const z of [-3.34,-4.41,-5.48])line(c,[0,z,1.46,z],'#82563c',.19)
  }
  oval(c,0,0,.78,.78,'#efca72',pen,.43)
  c.restore()
  box(c,-51.5,3,8.5,7.36,'#dbac4d','#916933')
  for(let i=0;i<8;i++)line(c,[-55+i,-.21,-55+i,6.17],i%2?'#fce397':'#ae733d',.54)
  oval(c,-53,15,2.12,1.96,'#ab4a27',pen,.34)
  box(c,-53,15.59,2.43,1.47,'#462611')
  path(c,[-53.8,16,-53,14.61,-52.25,16],'#ffa63a')
  for(const {x,z,dye} of stalls){
    const color='#'+dye.toString(16).padStart(6,'0')
    box(c,x,z+.42,5.47,3.64,'#3f2a1c88')
    box(c,x,z,5.4,3.66,color,pen,.34)
    for(let i=-1;i<=1;i++)box(c,x+i*1.52,z,.76,3.42,cream)
    line(c,[x-2.53,z+.52,x+2.53,z+.52],'#2d1f1766',.4)
  }
  for(const [x,z,h] of standingStones){
    path(c,[x-1.22,z+.79,x-.76,z-h,x+.74,z-h+.51,x+1.23,z+.79],'#959484',pen,.39)
    line(c,[x-.53,z-h+.55,x-.73,z+.39],'#d6c9a8',.36)
  }
  for(const {x,z,kind} of props)if(kind==='prayer'){
    box(c,x,z,2.82,1.92,cream,pen,.27)
    path(c,[x,z-3.1,x+.49,z-1.61,x+1.79,z-1.16,x+.49,z-.85,x,z+.84,x-.46,z-.83,x-1.71,z-1.16,x-.44,z-1.62],'#e9ffff','#375a64',.29)
  }
}

function minimapTerrain(c,rnd) {
  const edge='#191915', turf='#62672a'
  box(c,0,30,490,490,'#334d35')
  town(c,turf)
  // Small changes in grass tone preserve the distinction between the
  // pastures and the wilderness without adding more icons.
  for(let i=0;i<2300;i++){
    const x=rnd()*390-195,z=rnd()*377-175,s=2+rnd()*6
    oval(c,x,z,s*1.6,s,rnd()>.5?'#b1b76012':'#27391912')
  }
  box(c,24,58,34,26,'#495832')
  oval(c,-53,-17,12,8,'#756244')
  oval(c,-51,-18,9,6,'#846c4d')
  roadwork(c,false)
  wilderness(c,false)
  for(const [shade,bank] of [['#8f7e4c',1.14],['#326a73',1.06],['#315976',1]]){
    box(c,0,97.5,480,46*bank,shade)

  }
  for(let i=0;i<400;i++){
    const x=rnd()*193-105,z=rnd()*44+76
    line(c,[x,z,x+2.25,z],'#6482903d',.26)
  }
  box(c,0,97.5,6.54,46.6,'#73675d',edge,.5)
  for(const z of [84,111])for(const s of [-1,1])box(c,s*3.29,z,3.3,4.77,'#8b8576',edge,.4)
  for(const {x,z,X,Z,style} of fences)line(c,[x,z,X,Z],style==='wall'?'#392f23':'#413621bb',style==='wall'?.65:.38)
  for(const {x,z,w,d,dir,indoor,kind} of houses){
    c.save()
    c.translate(x,z)
    c.rotate(-dir*tau/4)
    box(c,0,0,w,d,indoor?'#715d48':'#635f58',edge,.42)
    if(indoor)box(c,0,d*.5,2.53,.71,'#eadfbf')
    if(kind==='obelisk')box(c,0,0,1.5,1.5,'#e1d7b7')
    c.restore()
  }
  line(c,[yard.line,yard.north,yard.line,yard.south],'#bc2612',.81)
  box(c,-55,49,6.12,4.35,'#774630',edge,.36)
  for(const [x,z] of pitches)box(c,x,z,5.2,3.54,'#856541',edge,.3)
  for(const {x,z} of stalls)box(c,x,z,5.1,3.38,'#856541',edge,.3)
  oval(c,-62,5,3.61,3.61,'#766853',edge,.48)
  for(const s of [-1,1])line(c,[-62-2.45,5-2.45*s,-62+2.45,5+2.45*s],'#e4d6b7',.55)
}

function ground(big) {
  if(backgrounds.has(big))return backgrounds.get(big)
  const {w,h,x,y,scale}=big?paper:local
  const buffer=document.createElement('canvas')
  buffer.width=w; buffer.height=h
  const c=buffer.getContext('2d',{willReadFrequently:true})
  c.lineCap=c.lineJoin='round'
  c.translate(x,y); c.scale(scale,scale)
  const rnd=seeded(1671)
  if(big){
    const woods=landscape(c,rnd)
    water(c,rnd)
    for(const house of houses)roof(c,house)
    atlasDetails(c)
    const sheet=document.createElement('canvas')
    sheet.width=atlas.w;sheet.height=atlas.h
    const ink=sheet.getContext('2d',{willReadFrequently:true})
    ink.translate(atlas.x,atlas.y)
    ink.rotate(northAngle)
    ink.scale(atlas.scale,atlas.scale)
    paintSurvey(ink,()=>ink.drawImage(buffer,-x/scale,-y/scale,w/scale,h/scale))
    // Paint the tree crowns after warping the riverbanks to keep them round.
    for(const [x,z,r,dark] of woods){
      if(z>71&&z<124)continue
      const [u,v]=survey(x,z)
      ink.globalAlpha=wild(x,z)?.47:.75
      oak(ink,u,v,r,dark)
    }
    backgrounds.set(big,sheet)
    return sheet
  }else{
    minimapTerrain(c,rnd)
    // Shade the inaccessible area beyond the atlas. Sample each edge
    // because the sheet projection curves at both banks of the river.
    c.beginPath()
    c.rect(-250,-250,500,500)
    for(const [x0,y0,dx,dy] of [[0,0,atlas.w,0],[atlas.w,0,0,chartHeight],[atlas.w,chartHeight,-atlas.w,0],[0,chartHeight,0,-chartHeight]]){
      for(let i=0;i<64;i++){
        const t=fromPage(x0+dx*i/64,y0+dy*i/64)
        if(!x0&&!y0&&!i)c.moveTo(t.x,t.z)
        else c.lineTo(t.x,t.z)
      }
    }
    c.closePath()
    c.fillStyle='#192417bd';c.fill('evenodd')
  }
  backgrounds.set(big,buffer)
  return buffer
}

function compass(c,x,y) {
  c.save()
  c.translate(x,y)
  c.scale(.55,.55)
  oval(c,0,0,51,51,'#f2d896',pen,2)
  oval(c,0,0,45,45,'#ad8b59',pen,1)
  oval(c,0,0,40,40,'#ecd196',pen,1)
  for(let i=0;i<32;i++){
    c.rotate(tau/32)
    line(c,[0,41,0,45],pen,1.1)
  }
  for(const offset of [1,0])for(let i=0;i<4;i++){
    c.save()
    c.rotate(i*tau/4+offset*tau/8)
    const length=offset?34:55,w=offset?5.5:9
    path(c,[0,-length,w,0,-w,0],offset?'#a58048':i===0?'#ab452a':'#314b50',pen,1.24)
    path(c,[0,-length,0,-5,-w,0],'#fff4c2',pen,.84)
    c.restore()
  }
  oval(c,0,0,6.7,6.7,'#f3bf52',pen,1.9)
  c.font='bold 22px Georgia, serif'
  c.fillStyle=cream
  c.textAlign='center'
  c.strokeStyle=pen; c.lineWidth=3.5
  c.strokeText('N',0,-63)
  c.fillText('N',0,-63)
  c.restore()
}

function skiff(c,x,y,s) {
  c.save()
  c.translate(x,y)
  c.scale(s,Math.abs(s))
  oval(c,1,6,26,6,'#253c4966')
  line(c,[-33,3,-41,6,-57,8],'#f8f3c6a9',1.64)
  line(c,[-35,6,-48,11],'#f8f3c6a9',1.24)
  path(c,[-25,0,28,0,17,9,-14,9],'#9c552a',pen,1.8)
  line(c,[-24,2,24,2],cream,1.5)
  line(c,[0,0,0,-42],pen,2.4)
  path(c,[2,-38,26,-4,2,-5],'#dfc99e',pen,1.61)
  path(c,[-2,-34,-23,-10,-2,-5],cream,pen,1.61)
  path(c,[0,-42,-14,-40,0,-35],'#cc4e2f',pen,1.41)
  c.restore()
}

function danger(c,x,y){
  c.save()
  c.translate(x,y)
  oval(c,0,0,19,19,'#862a17',pen,2.7)
  oval(c,0,0,16.9,16.9,null,'#d58d54',1.2)
  for(const s of [-1,1]){
    line(c,[-11,-10*s,11,10*s],cream,2.77)
    for(const t of [-1,1])oval(c,11*t,10*s*t,2.46,2.46,cream)
  }
  oval(c,0,-1.7,9.81,9.51,cream,pen,1.52)
  box(c,0,7.77,10.48,5.1,cream,pen,1.47)
  for(const s of [-1,1]){
    oval(c,s*4,-1.88,2.94,3.55,pen)
    line(c,[s*1.68,7.83,s*1.68,10.14],pen,1.17)
  }
  c.restore()
}

// Labels occupy a fixed page in the atlas. Pressing a label selects a nearby
// entrance, even when the ink extends over water or the surrounding woods.
function lettering(c,view) {
  function name(title,x,y,where,size=19,style='',angle=0) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.textAlign='center'
    c.textBaseline='middle'
    c.font=style+' bold '+size+'px Georgia, "Times New Roman", serif'
    c.lineWidth=4.8
    c.strokeStyle=style?'#f7e6bd':'#f8e6ae'
    c.fillStyle='#37291b'
    c.strokeText(title,0,0)
    c.fillText(title,0,0)
    if(where) {
      const w=c.measureText(title).width/2+4,h=size*.6
      view.labels.push({x,y,w,h,angle,where})
    }
    c.restore()
  }
  function pointer(x,y,X,Y) {
    line(c,[x,y,X,Y],cream,3.3)
    line(c,[x,y,X,Y],pen,1.6)
    oval(c,X,Y,3.21,3.21,cream,pen,1.6)
  }
  // Keep the shopfronts and junctions visible under the lettering.
  compass(c,734,54)
  skiff(c,655,586,-.66)
  skiff(c,266,785,.72)
  const callout=(label,x,y,a,b,where,size=18)=>{
    c.font='bold '+size+'px Georgia, serif'
    const d=c.measureText(label).width/2
    pointer(x+Math.max(-d,Math.min(d,a-x)),y,a,b)
    name(label,x,y,where,size)
  }
  callout('The Obelisk',195,169,293,225,[0,-49],21)
  callout('The Oarsman',466,111,357,133,[34,-73],21)
  callout('Borlase School',108,262,144,297,[-54,-52],19)
  name('High Street',326,277,[0,-17],17,'italic',1.005)
  callout('Marlow Bank',260,383,309,330,[-14,-20],19)
  oval(c,309,330,11,11,'#44301b','#ffe594',1.8)
  oval(c,306,333,3.2,3.2,null,'#ffde5c',2.4)
  line(c,[308,331,314,325,316,327],'#ffde5c',2.5)
  line(c,[311,328,313,330],'#ffde5c',2.2)
  view.labels.push({x:309,y:330,w:11,h:11,angle:0,where:[-14,-20]})
  name('St Swithun’s Market',475,183,[25,-52],17)
  name('Higginson Park',373,521,[-19,49],20)
  callout('All Saints’',579,507,508,509,[6,62],20)
  name('Marlow Bridge',568,569,[0,101],18,'italic',-.34)
  name('Wilderness',134,92,null,23,'italic')
  callout('The Compleat Angler',538,720,553,651,[16,124],20)
}

function dot(c,x,y,r,color) {
  oval(c,x,y,r,r,color,'#251d15',r*.31)
  oval(c,x-r*.19,y-r*.27,r*.31,r*.21,'#ffffff8e')
}

function marker(c,type,x,y,scale,angle=0) {
  c.save()
  c.translate(x,y); c.scale(scale,scale); c.rotate(angle)
  if(type==='you') {
    path(c,[0,-11,8,8,0,5,-8,8],palette.you,'#201810',2.45)
  }else if(type==='quest') {
    path(c,[0,-11,9,0,0,11,-9,0],palette.quest,'#261907',2.13)
    line(c,[0,-5,0,.81],pen,2.24)
    oval(c,0,4.1,1.33,1.33,pen)
  }else if(type==='danger'){
    c.scale(.57,.57);danger(c,0,0)
  }else if(type==='flag') {
    line(c,[0,0,0,-21],pen,3.7)
    line(c,[0,0,0,-21],cream,1.37)
    path(c,[0,-20,15,-16,0,-11],'#fff4dd',pen,2.12)
    oval(c,0,0,3.82,2.74,cream,pen,1.64)
  }else dot(c,0,0,6.61,palette[type])
  c.restore()
}

function legend(c) {
  box(c,390,851,782,60,'#33291e')
  line(c,[0,821,780,821],pen,3)
  line(c,[0,823,780,823],'#d3a75c',2)
  c.fillStyle=cream
  c.textBaseline='middle'; c.textAlign='left'
  c.font='bold 19px Georgia, serif'
  for(const [x,type,text] of [[44,'you','You'],[159,'friends','Friends'],[305,'quest','Quest'],[440,'flag','Destination'],[613,'danger','Wilderness']]){
    marker(c,type,x,851,1.16)
    c.fillText(text,x+20,852)
  }
}

// Fixed pixel shapes stay upright as the ground rotates under the player.
const stamps=new Map()
function stamp(key,colors,rows){
  const tile=document.createElement('canvas')
  tile.width=rows[0].length;tile.height=rows.length
  const c=tile.getContext('2d')
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;x++){
      const n=Number(row[x])
      if(n){c.fillStyle=colors[n-1];c.fillRect(x,y,1,1)}
    }
  })
  stamps.set(key,tile)
}
function symbols(){
  const ink='#151006',cream='#edeacc'
  const dot=['..111..','.12221.','1222221','1222221','1222221','.12221.','..111..']
  stamp('enemies',[ink,'#ff5539'],dot)
  stamp('rune',[ink,'#ffd965'],dot)
  stamp('friends',[ink,'#54fcff'],dot)
  stamp('you',[ink,'#fff'],['11111111','12222221','12222221','12222221','12222221','12222221','12222221','11111111'])
  stamp('quest',[ink,'#faaf08','#ffe553'],[
    '.....1.....','....131....','...13321...','..1331221..','.133212221.','13322122221','.132222221.','..1221221..','...12221...','....121....','.....1.....'
  ])
  stamp('flag',[ink,'#ee2918','#ae1209',cream],[
    '.111.......','.14111.....','.1422211...','.142222211.','.1422223331','.143333311.','.1433311...','.14111.....','.141.......','.141.......','.141.......','.141.......','.141.......','11111......'
  ])
  stamp('starore',[ink,'#9686ea','#bcfaff'],[
    '....11....','...1331...','..133321..','.13333221.','1333322221','.13322221.','..132221..','...1221...','....11....'
  ])
  stamp('elder',[ink,'#37ae89','#7be3bc'],[
    '....1....','...131...','..13321..','.1333221.','..13221..','.1333221.','132222221','111121111','...121...','...111...'
  ])
  stamp('bank',[ink,'#edc036','#fff074'],[
    '........111..','.......13211.','......132221.','.....1321121.','....13222111.','.111321121...','1322321111...','1311221......','1311221......','122221.......','.1111........'
  ])
}
function radar(c,project,player,players,enemies,missing,goal,quest) {
  if(!stamps.size)symbols()
  function plot(type,p,edge=0,size){
    const stamp=stamps.get(type)
    let [x,y]=project(p)
    const dx=x-114,dy=y-114
    if(edge && dx*dx+dy*dy>edge*edge){
      const k=edge/Math.hypot(dx,dy)
      x=114+dx*k;y=114+dy*k
    }else if(dx*dx+dy*dy>125*125)return
    const w=size||stamp.width,h=size||stamp.height
    const left=type==='flag'?2:w>>1,top=type==='flag'?h:h>>1
    c.drawImage(stamp,Math.round(x)-left,Math.round(y)-top,w,h)
  }
  if(bank)plot('bank',bank,0,17)
  for(const p of riches)if(!missing.has(p.id))plot(p.resource||'rune',p)
  for(const npc of enemies)if(threats.has(npc.id)&&!missing.has(npc.id))plot('enemies',npc,0,9)
  for(const ally of players)if(ally.id!==player.id)plot('friends',ally)
  if(quest)plot('quest',quest,105,13)
  if(goal)plot('flag',goal,97)
  plot('you',player)
}

export function drawMap(canvas,{player,players=[],enemies=[],down=[],angle=0,goal,quest},large=false) {
  if(!player)return
  const c=canvas.getContext('2d',{willReadFrequently:true})
  const w=large?atlas.w:228,h=large?atlas.h:228
  const zoom=large?atlas.scale:w/46
  const cx=large?atlas.x:w/2,cy=large?atlas.y:h/2
  const x=large?0:player.x,z=large?0:player.z
  // Follow the camera's right/forward axes. mapPoint applies the inverse.
  const yaw=large?northAngle:angle,cos=Math.cos(yaw),sin=Math.sin(yaw)
  const view={w,h,cx,cy,zoom,cos,sin,x,z,large,labels:[]}
  views.set(canvas,view)
  const project=p=>{
    const [u,v]=large?survey(p.x,p.z):[p.x-x,p.z-z]
    return [cx+zoom*(u*cos-v*sin),cy+zoom*(v*cos+u*sin)]
  }
  const map=local
  const missing=new Set(down)
  c.save()
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
  c.lineJoin=c.lineCap='round'
  c.imageSmoothingEnabled=large
  if(large)c.drawImage(ground(true),0,0)
  c.save()
  c.translate(cx,cy);c.rotate(yaw);c.scale(zoom,zoom);c.translate(-x,-z)
  if(!large)c.drawImage(ground(false),-map.x/map.scale,-map.y/map.scale,map.w/map.scale,map.h/map.scale)
  c.restore()
  if(!large){
    radar(c,project,player,players,enemies,missing,goal,quest)
    c.restore()
    return
  }
  for(const [u,v] of [[134,53],[621,129],[83,688],[675,743]])marker(c,'danger',u,v,1.25)
  if(canvas.dataset.plain==='yes')compass(c,734,54)
  else lettering(c,view)
  for(const ally of players)if(ally.id!==player.id)marker(c,'friends',...project(ally),1)
  if(goal)marker(c,'flag',...project(goal),1)
  if(quest)marker(c,'quest',...project(quest),1.14)
  marker(c,'you',...project(player),1.12,yaw+Math.PI-(player.face||0))
  legend(c)
  c.restore()
}

export function mapPoint(canvas,event) {
  const view=views.get(canvas)
  if(!view)return null
  const {w,h,cx,cy,zoom,cos,sin,x,z,large,labels}=view
  const rect=canvas.getBoundingClientRect()
  const u=(event.clientX-rect.left)*w/rect.width,v=(event.clientY-rect.top)*h/rect.height
  if(large && v>=chartHeight)return null
  for(const label of labels){
    const dx=u-label.x,dy=v-label.y,a=Math.cos(label.angle),b=Math.sin(label.angle)
    if(Math.abs(dx*a+dy*b)<=label.w && Math.abs(dy*a-dx*b)<=label.h){
      return {x:label.where[0],z:label.where[1]}
    }
  }
  if(large)return fromPage(u,v)
  const dx=(u-cx)/zoom,dz=(v-cy)/zoom
  const X=x+dx*cos+dz*sin, Z=z+dz*cos-dx*sin
  return {x:X,z:Z}
}
