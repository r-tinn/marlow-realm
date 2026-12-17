import * as T from './vendor/three.module.min.js'
import {Sculpt} from './characters.js'

// A broken river seal, exposed at low tide west of the south landing.
// Keep the surface low enough for a clear view of the fight from all sides.
export function riverSeal(scene){
 const g=new Sculpt()
 const stone=[0x69716a,0x64645b,0x736d59,0x595c5c]
 const brass=0xb08d40,indigo=0x20363d,aqua=0x67cbc0
 const point=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r]
 const n=24,step=2*Math.PI/n
 g.lathe(0x45473c,[[-.093,4.1,4.1],[-.046,4.1,4.1]],n)
 g.lathe(indigo,[[-.044,2.52,2.52],[-.013,2.41,2.41]],n)
 for(let i=0;i<n;i++){
  const a=i*step,b=a+step-.013,r=3.55+.45*Math.sin(i*i+1)
  const ring=y=>[point(a,2.54,y),point(a,r,y),point(b,r,y),point(b,2.54,y)]
  g.loft(stone[i%4],[ring(-.044),ring(-.006)])
  if(i===7||i===15||i===21)continue
  g.rod(i%4===0?aqua:brass,point(a,2.31,.003),point(b,2.31,.003),.028,.028,5)
  if(i%3===0){
   const f=a+step/2
   g.rod(indigo,point(f,2.92,.005),point(f,3.39,.005),.052,.052,4)
   g.rod(indigo,point(f-.067,3.04,.005),point(f+.067,3.04,.005),.049,.049,4)
  }
 }
 for(const s of [-1,1]){
  g.rod(aqua,[0,.005,-1.7],[s*1.35,.005,.55],.055,.052)
  g.rod(brass,[s*1.35,.005,.55],[0,.005,1.64],.055,.052)
  g.rod(brass,[s*.88,.005,.78],[s*.88,.005,-.59],.046)
  // Two remnants of an old jetty flank the sunken standard.
  for(let i=0;i<3;i++){
   const x=s*(2.5+.4*i),z=-8.55-i*.58,h=.9-i*.34
   g.rod(0x4c3824,[x,-1.3,z],[x+.08,h,z],.17,.155,6)
   g.rod(0x99713e,[x+.08,h-.23,z],[x+.08,h-.075,z],.177,.177,6)
  }
 }
 g.rod(0x543728,[0,-1.1,-9],[-.8,3.4,-9],.106,.084,6)
 g.bead(brass,-.8,3.43,-9,.143,.26,.143)
 for(let i=0;i<6;i++){
  const edge=(j,t)=>[-.75+j*.39,3-j*.04+.13*Math.sin(j*1.16)-t*(1.16-.09*j),-9+Math.sin(j)*.25]
  g.membrane(i===2?brass:0x155f6a,edge(i,0),edge(i,1),edge(i+1,1),edge(i+1,0))
  g.membrane(aqua,edge(i,.1),edge(i,.17),edge(i+1,.17),edge(i+1,.1))
 }
 const m=new T.Mesh(g.geometry(),new T.MeshLambertMaterial({vertexColors:true,flatShading:true}))
 m.position.set(-32,0,127.2)
 scene.add(m)
}
