import {northAngle} from './streets.js'
import {riverSeal} from './knight.js'
import * as T from 'three'
import {makeActor,pose} from './characters.js'
import {buildWorld} from './scenery.js'
import {traffic} from './traffic.js'
import {fleet} from './rowing.js'
import {livestock} from './skills.js'
import {actors,spawn,props,activeNPC} from './world.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const V=T.Vector3,plane=new T.Plane(new V(0,1,0),0),ray=new T.Raycaster()
const lookup=new Map([...actors,...props].map(t=>[t.id,t]))
const screen=new V(),sample=new V(),look=new V(spawn.x,1,spawn.z)
const fixed=actors.filter(t=>!t.max&&!t.farm&&!activeNPC(t))
const large=new Set(['knight','giant','demon','dragon'])
const colors={flame:'#ff620e',attack:'#ff8959',cast:'#94f4ff',mana:'#7fbfff',heal:'#7bed94',level:'#ffdf4a',spirit:'#f2f5ff',mining:'#ef8741',wood:'#bdf16b',fishing:'#6bd6ff',cooking:'#ffbc4c',home:'#d597ff',burst:'#d084fd'}
function lighting(scene){
 const sky=new T.HemisphereLight(0xf7eee3,0xbaaf9e,1.49)
 const sun=new T.DirectionalLight(0xfff4e3,1.54)
 sun.position.set(-25,43,20)
 scene.add(sky,sun,sun.target)
 return sun
}
function ring(r,c,opacity=1){
 const m=new T.Mesh(new T.RingGeometry(r*.916,r,48),new T.MeshBasicMaterial({color:c,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}))
 m.rotation.x=-Math.PI/2;return m
}
// Props have no replacement floor plan. When one crosses the sight line
// keep the silhouette and its click target. Never mutate a shared material.
function soften(o,blocked){
 if(!o.layers&&!blocked)return
 if(!o.layers){
  o.layers=[]
  o.g.traverse(m=>{
   if(!m.isMesh||m.material.transparent)return
   const glass=m.material.clone()
   glass.transparent=true
   glass.opacity=o.monument?.56:.35
   glass.side=T.FrontSide
   o.layers.push({m,original:m.material,glass})
  })
 }
 if(o.blocked===blocked)return
 o.blocked=blocked
 for(const {m,original,glass} of o.layers)m.material=blocked?glass:original
}
const baseAngle=-.49
export function makeView(canvas,overlay,onClick,onHover,onRotate){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.32,109)
 scene.background=new T.Color(0x28251e)
 scene.fog=new T.Fog(0x28251e,62,99)
 const gl=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'low-power'})
 const ctx=overlay.getContext('2d')
 lighting(scene)
 const world=buildWorld(scene)
 riverSeal(scene)
 const bounds=new T.Box3()
 // Sector geometry and interiors have separate bounding volumes. Cull before
 // descending into textured meshes or updating their transform matrices.
 const sectors=scene.children.filter(g=>g.isGroup&&!g.userData.target).map(g=>{
  bounds.setFromObject(g)
  return {g,box:bounds.clone()}
 })
 const venues=new Map(world.occluders.filter(o=>o.cutaway).map(o=>[o.inside.userData.shop,o]))
 const frustum=new T.Frustum(),pv=new T.Matrix4()
 // All baked walls, trees and terrain use fixed world transforms. Skip
 // per-frame traversal of the individual window, sign and masonry meshes.
 scene.updateMatrixWorld(true)
 for(const node of scene.children)if(node.isGroup&&!node.userData.target){
  node.traverse(m=>{m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false})
 }
 const coaches=traffic(scene)
 const river=fleet(scene,world,actors)
 let clock=0,received=0,pace=.18
 const floorShadow=new T.CircleGeometry(.46,9)
 const paintShadow=new T.MeshBasicMaterial({color:0x160e05,opacity:.32,transparent:true,depthWrite:false})
 const loose=props.filter(t=>t.kind==='loot'||t.kind==='bones')
 const people=new Map(),notices=[],particles=[],bubbles=new Map()
 const goal=ring(.43,0xf1df38),hover=ring(.68,0xffdc54,.6)
 scene.add(goal,hover)
 const sphere=new T.OctahedronGeometry(.11),particlePaint=new Map()
 let data,me,quest,down=new Set(),last=0,angle=baseAngle,pitch=.63,zoom=25,zoomTo=zoom,drag,point,under,showNames=false,first=true,lastHover=0,quality=true
 let width,height,rect
 function resize(){
  rect=canvas.getBoundingClientRect()
  width=rect.width;height=rect.height
  // Keep the opposite pub visible in a narrow split-screen browser.
  if(first)zoom=zoomTo=25*clamp(1.19*height/width,1,1.39)
  const ratio=Math.min(1,(quality?490:334)/height,(quality?896:600)/width)
  gl.setPixelRatio(1);gl.setSize(Math.round(width*ratio),Math.round(height*ratio),false)
  camera.aspect=width/height;camera.updateProjectionMatrix()
  overlay.width=width;overlay.height=height
 }
 resize();new ResizeObserver(resize).observe(canvas)
 function sync(d,id,q){
  data=d;me=id;quest=q;down=new Set(d.down)
  const now=performance.now()/1000
  if(received)pace=clamp(.65*pace+.35*(now-received),.1,.48)
  received=now
  if(!clock||Math.abs(clock-d.time*.1)>1)clock=d.time*.1
  const list=[...fixed,...[...d.locals,...d.moving].map(c=>({...lookup.get(c.id),...c})),...d.players]
  const ids=new Set(list.map(t=>t.id))
  for(const [id,m] of people)if(!ids.has(id)){scene.remove(m);people.delete(id);bubbles.delete(id);m.userData.dispose?.()}
  for(const p of list){
   let m=people.get(p.id)
   const sig=p.kind==='player'?JSON.stringify([p.appearance,p.color,p.tier,p.name,p.jerkin]):''
   if(!m||m.userData.sig!==sig){
    if(m){scene.remove(m);m.userData.dispose?.()}
    m=makeActor(p.kind,p.color,p.name,p.appearance,p.jerkin)
    m.userData.setTier?.(p.tier??0);m.userData.sig=sig
    const shade=new T.Mesh(floorShadow,paintShadow)
    shade.scale.setScalar(p.kind==='duck'?.55:p.kind==='dragon'?2.65:p.kind==='demon'?1.63:p.kind==='giant'?1.95:1)
    shade.rotation.x=-Math.PI/2;shade.position.y=.045;m.add(shade);m.userData.shade=shade
    m.position.set(p.x,0,p.z);m.rotation.y=p.face??0
    m.userData.motion=0
    scene.add(m);people.set(p.id,m)
   }
   // Interpolate from the displayed position through the measured network interval.
   m.userData.previous=m.userData.target?{...m.userData.target,x:m.position.x,z:m.position.z}:p
   m.userData.target=p
  }
  goal.visible=!!d.me.goal
  if(goal.visible)goal.position.set(d.me.goal.x,.097,d.me.goal.z)
 }
 function getPosition(id){
  const m=people.get(id)||world.objects.get(id)
  return m?.position.clone()
 }
 function effect(msg){
  const {id,fx,n,src}=msg,a=getPosition(id),b=getPosition(src)
  if(!a||look.distanceTo(a)>39)return
  const c=colors[fx]||'#fff3bd',magic=fx==='cast'||fx==='flame'
  if(n)notices.push({a,n,life:1,c})
  if(!particlePaint.has(c))particlePaint.set(c,new T.MeshBasicMaterial({color:c}))
  const power=fx==='burst'?5:fx==='level'?2:.9
  for(let i=0;i<14;i++){
   const m=new T.Mesh(sphere,particlePaint.get(c));scene.add(m)
   const r=i/14*Math.PI*2
   particles.push({m,a,flame:fx==='flame',b:magic?b:null,time:0,dx:Math.sin(r)*power,dz:Math.cos(r)*power,h:Math.random()*1.8+1,delay:i*.013})
  }
 }
 function updateFX(dt){
  for(let i=particles.length-1;i>=0;i--){
   const f=particles[i],t=(f.time+=dt)-f.delay
   if(t>(f.chip?.31:.72)){scene.remove(f.m);particles.splice(i,1);continue}
   f.m.visible=t>=0
   if(f.b&&t<.23){
    f.m.position.lerpVectors(f.b,f.a,t/.23);f.m.position.y+=f.flame?1.32+(1-t/.23)*1.12:1.3;f.m.scale.setScalar(f.flame?2.36:1.65)
   }else{
    f.m.position.set(f.a.x+f.dx*t,f.a.y+.54+t*f.h+Math.sin(t*4)*.52,f.a.z+f.dz*t)
    f.m.scale.setScalar(f.chip?.49:1-t*.99);f.m.rotation.y=t*4
   }
  }
  for(let i=notices.length-1;i>=0;i--){
   const f=notices[i];f.life-=dt
   if(f.life<=0){notices.splice(i,1);continue}
   project(f.a,3.8-f.life*1.35);ctx.globalAlpha=Math.min(1,f.life*4)
   ctx.fillStyle='#991b12';ctx.beginPath();for(let j=0;j<20;j++){const r=j%2?12:19;ctx.lineTo(screen.x+Math.sin(j*.314)*r,screen.y+Math.cos(j*.314)*r)}ctx.fill();text(f.n,screen.x,screen.y+6,'white',21);ctx.globalAlpha=1
  }
 }
 function project(pos,h){
  screen.copy(pos);screen.y+=h;screen.project(camera)
  screen.x=(screen.x+1)*width/2;screen.y=(1-screen.y)*height/2
  return screen.z<1&&screen.z>0&&screen.x>0&&screen.x<width&&screen.y>0&&screen.y<height
 }
 function text(s,x,y,c,size=18){
  ctx.font=(size*Math.min(1.46,Math.max(1,height/500))|0)+'px Jersey,monospace';ctx.textAlign='center'
  ctx.fillStyle='#191308';ctx.fillText(s,x+1,y+1)
  ctx.fillStyle=c;ctx.fillText(s,x,y)
 }
 function labels(time){
  for(const [id,m] of people){
   if(!m.visible)continue
   const p=m.userData.target,dist=look.distanceTo(m.position),isQ=quest?.id===id
   const high=p.kind==='dragon'?4.05:p.kind==='demon'?3.6:p.kind==='giant'?4.2:p.kind==='knight'?3.86:p.kind==='warden'?3.23:['duck','hen'].includes(p.kind)?1:p.action==='row'?1.91:2.37
   if(dist>23||!project(m.position,high))continue
   const x=Math.round(screen.x),y=Math.round(screen.y)
   const foe=!!p.damage,isPlayer=p.kind==='player',bubble=bubbles.get(id)
   const focus=id===data.me.target
   let top=y
   if((focus||dist<13&&showNames&&(foe||isPlayer||p.job&&!p.house)) && id!==me&&!bubble){
    text(p.name+(foe?'  ·  '+p.level:''),x,y,foe?'#ffc38c':isPlayer?'#aaf4ff':'#ffe6a1',17)
    top-=23
   }
   const max=p.farm?livestock[p.kind].hp:p.max
   if((foe||isPlayer||p.farm)&&p.hp<max){
    ctx.fillStyle='#281716';ctx.fillRect(x-25,top-5,50,7);ctx.fillStyle='#972f2e';ctx.fillRect(x-24,top-4,48,5)
    ctx.fillStyle='#71c844';ctx.fillRect(x-24,top-4,48*p.hp/max,5);top-=12
   }
   if(isQ&&!bubble){text('!',x,top+1+Math.sin(time*3)*2,'#ffdb3d',24);top-=30}
   if(bubble&&time<bubble.until)text(bubble.msg.slice(0,70),x,top-2,'#ffff00',20)
   else if(bubble)bubbles.delete(id)
  }
 }
 function frame(now){
  requestAnimationFrame(frame)
  const time=now/1000,dt=Math.min(.12,time-last)
  if(dt<(quality?.019:.031))return
  last=time
  const hero=people.get(me)
  if(!hero||document.hidden)return
  const ease=1-Math.exp(-dt*17)
  const blend=clamp((time-received)/pace,0,1)
  for(const [id,m] of people){
   const p=m.userData.target,prev=m.userData.previous
   const dist=Math.hypot(p.x-prev.x,p.z-prev.z)
   const u=dist>5?1:blend
   m.position.x=prev.x+(p.x-prev.x)*u
   m.position.z=prev.z+(p.z-prev.z)*u
   m.position.y=p.kind==='duck'?(p.z>=74?-.58:-.03)+Math.sin(time*2+p.x)*.04:p.z>74&&p.z<121?.06:.024
   if(p.kind==='duck'){
    m.position.x=p.x+.52*Math.sin(time*.6+p.z)
    m.position.z=p.z+.52*Math.cos(time*.6+p.z)
    p.face=time*.6+p.z+Math.PI/2
   }
   m.visible=id===me||Math.hypot(look.x-p.x,look.z-p.z)<(quality?38:29)
   if(!m.visible)continue
   m.userData.shade.visible=p.action!=='row'
   const a=(p.face??0)-m.rotation.y
   if(p.action==='row'&&!m.userData.aboard)m.rotation.y=p.face
   else m.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*ease
   m.userData.aboard=p.action==='row'
   const walk=dist>.035&&dist<5&&time-received<pace+.09?1:0
   m.userData.motion+=(walk-m.userData.motion)*ease
   const progress=p.action&&p.action===prev.action&&prev.progress<=p.progress?
    prev.progress+(p.progress-prev.progress)*blend:p.progress||0
   pose(m,p.action==='row'?time:time+p.x*.001,m.userData.motion,p.action||'',progress)
   if(p.duties&&quality&&m.position.distanceTo(look)<19){
    // One small burst on impact, independent of the display frame rate.
    const impact=Math.floor(progress*2+.48)
    if(impact && impact!==m.userData.impact&&['chop','mine','hammer'].includes(p.action)){
     const color=p.action==='chop'?'#ca9252':'#ffd765'
     if(!particlePaint.has(color))particlePaint.set(color,new T.MeshBasicMaterial({color}))
     const a=m.position.clone()
     a.x+=Math.sin(p.face)*1.13;a.z+=Math.cos(p.face)*1.13;a.y+=.49
     for(let k=0;k<4;k++){
      const chip=new T.Mesh(sphere,particlePaint.get(color))
      scene.add(chip)
      particles.push({m:chip,a,time:0,dx:Math.sin(k*2),dz:Math.cos(k*2),h:.18,delay:0,chip:true})
     }
    }
    m.userData.impact=impact
   }
  }
  sample.copy(hero.position);sample.y=1.04
  look.lerp(sample,first||look.distanceTo(sample)>8?1:1-Math.exp(-dt*10))
  first=false
  zoom+=(zoomTo-zoom)*ease
  camera.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(zoom).add(look)
  camera.lookAt(look);camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const reach=zoom*1.1+(quality?18:8)
  for(const {g,box} of sectors)g.visible=box.distanceToPoint(look)<reach&&frustum.intersectsBox(box)
  world.update(time,down,data.fires,look)
  clock+=dt
  clock+=(data.time*.1+time-received-clock)*Math.min(1,dt*3)
  coaches(clock,look,reach)
  river(time,people,look,reach,me)
  for(const o of world.occluders){
   if(down.has(o.g.userData.target?.id))continue
   if(o.cutaway){
    const inside=Math.abs(o.x-look.x)<o.w+.24&&Math.abs(o.z-look.z)<o.d+.24
    // Keep a small margin between opening and closing a roof, so a player
    // walking along a doorstep doesn't flicker between the two views.
    const reveal=inside||Math.hypot(o.x-look.x,o.z-look.z)<(o.near?10:9.45)
    o.near=reveal
    o.cutaway.visible=!reveal
    o.inside.visible=reveal
   }
   let hidden=false
   if(Math.hypot(o.x-look.x,o.z-look.z)<zoom+10){
    for(let i=.04;i<1;i+=.026){
     sample.lerpVectors(look,camera.position,i)
     if(sample.y>o.h+.6)break
     if(o.monument){
      if(sample.y>5.28)break
      if(Math.hypot(o.x-sample.x,o.z-sample.z)<(sample.y<2?.98:.74)){hidden=true;break}
      continue
     }
     if(o.arch&&Math.abs(sample.x)<2.9&&sample.y<5.7-.25*sample.x**2)continue
     if(o.r?Math.hypot(o.x-sample.x,o.z-sample.z)<o.r:Math.abs(o.x-sample.x)<o.w+.24&&Math.abs(o.z-sample.z)<o.d+.24){hidden=true;break}
    }
   }
   if(o.cutaway&&hidden){
    o.cutaway.visible=false;o.inside.visible=true
    hidden=false
   }
   if(!o.footprint&&!o.cutaway){
    soften(o,hidden)
    hidden=false
   }
   if(o.footprint)o.footprint.visible=hidden
   o.g.visible=!hidden&&Math.hypot(o.x-look.x,o.z-look.z)<reach+9
  }
  for(const [,m] of people){
   const t=m.userData.target
   if(m.visible&&t.house)m.visible=!!venues.get(t.house)?.inside.visible
  }
  if(point&&!drag&&now-lastHover>100){lastHover=now;updateHover(point)}
  hover.visible=!!under&&under.id!==me&&!down.has(under.id)
  if(hover.visible){
   hover.position.copy(getPosition(under.id)||sample.set(under.x,0,under.z));hover.position.y+=.085
   hover.material.color.set(under.damage?0xf9422a:0xffdd52)
  }
  ctx.clearRect(0,0,width,height)
  labels(time);updateFX(dt)
  gl.render(scene,camera)
 }
 function hit(e){
  const x=e.clientX-rect.left,y=e.clientY-rect.top
  ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},camera)
  const dest=ray.ray.intersectPlane(plane,new V())
  if(!dest)return {}
  let target,min=1
  for(const [id,m] of people){
   const kind=m.userData.target.kind,tall=large.has(kind)
   if(!m.visible||id===me||!project(m.position,tall?1.78:kind==='hen'||kind==='duck'?.4:kind==='sheep'?.68:1))continue
   const d=camera.position.distanceTo(m.position),k=height/d*(tall?1.75:kind==='hen'||kind==='duck'?.68:1)
   const score=Math.hypot((x-screen.x)/(k*.86+3),(y-screen.y)/(k*1.6+6))
   if(score<min){target=m.userData.target;min=score}
  }
  // A character's generous click area can reach a small visible drop.
  // Compare the projected centres so either object can be selected.
  for(const p of loose){
   const m=world.objects.get(p.id)
   if(!m?.visible||down.has(p.id)||!project(m.position,.18))continue
   const radius=height/camera.position.distanceTo(m.position)*.93+4
   const score=Math.hypot(x-screen.x,y-screen.y)/radius
   if(score<min){target=p;min=score}
  }
  if(!target){
   const hits=ray.intersectObjects(world.targets.filter(g=>g.visible&&g.parent.visible&&g.getWorldPosition(sample).distanceTo(look)<55),true)
   if(hits.length){
    let m=hits[0].object
    while(m&&!m.userData.target)m=m.parent
    target=m?.userData.target
   }
  }
  if(!target)for(const m of world.objects.values())if(m.visible&&m.position.distanceTo(dest)<1.17){target=m.userData.target;break}
  return {target,dest}
 }
 function updateHover(e){
  under=e&&data?hit(e).target:null;canvas.style.cursor=under?'pointer':'default'
  onHover(under,e)
 }
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 const touches=new Map()
 let pinch,hold
 const gap=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
 canvas.addEventListener('pointerdown',e=>{
  clearTimeout(hold)
  if(e.pointerType==='touch'){
   touches.set(e.pointerId,e)
   if(touches.size===2)pinch={initial:gap(),zoom:zoomTo}
   else if(touches.size===1&&data){
    // Remember the animal under the initial touch even if it wanders.
    const {target,dest}=hit(e)
    hold=setTimeout(()=>{
     if(!drag||drag.moved||pinch||!dest||!touches.has(e.pointerId))return
     drag.held=true
     onClick(target,dest,{button:2,clientX:e.clientX,clientY:e.clientY})
    },450)
   }
  }
  drag={x:e.clientX,y:e.clientY,a:angle,p:pitch,moved:false};canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
  if(touches.has(e.pointerId))touches.set(e.pointerId,e)
  if(pinch&&touches.size>=2){zoomTo=clamp(pinch.zoom*pinch.initial/gap(),11,47);return}
  if(drag?.held)return
  if(drag){
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(Math.hypot(x,y)>6||drag.moved){
    drag.moved=true;angle=drag.a-x*.008;pitch=clamp(drag.p+y*.005,.42,1.36);onRotate(angle);updateHover(null)
   }
  }else if(e.pointerType==='mouse')point=e
 })
 canvas.addEventListener('pointerleave',()=>{point=null;updateHover(null)})
 canvas.addEventListener('pointercancel',e=>{clearTimeout(hold);touches.delete(e.pointerId);pinch=null;drag=null})
 canvas.addEventListener('pointerup',e=>{
  clearTimeout(hold)
  touches.delete(e.pointerId)
  if(pinch){pinch=null;drag=null;return}
  if(data&&drag&&!drag.moved&&!drag.held){const {target,dest}=hit(e);if(dest)onClick(target,dest,e)}
  drag=null
 })
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoomTo=clamp(zoomTo*Math.exp(clamp(e.deltaY,-125,125)*.0014),11,47)},{passive:false})
 requestAnimationFrame(frame)
 return {sync,effect,get angle(){return angle},north(){angle=northAngle;onRotate(angle)},
  turn(n){angle+=n;onRotate(angle)},zoom(n){zoomTo=clamp(zoomTo+n,11,47)},
  names(v){showNames=v},quality(v){quality=v;resize()},
  bubble(id,msg){bubbles.set(id,{msg,until:performance.now()/1000+5})}}
}
