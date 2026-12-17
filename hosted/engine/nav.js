import {obstacles, inBox} from './public/world.js'
import {inside} from './public/atlas.js'

// One tile of unused space around the chart keeps all eight offsets safe.
const offset=201,W=2*offset+1,idx=(x,z)=> (z+offset)*W+x+offset
const cells=new Uint8Array(W*W)
for(let z=-200;z<=200;z++)for(let x=-200;x<=200;x++){
 if(z>=75&&z<=120&&Math.abs(x)>2)continue
 if(inside(x,z))cells[idx(x,z)]=1
}
for(const b of obstacles){
 for(let z=Math.ceil(b.z-b.d/2);z<=b.z+b.d/2;z++){
  for(let x=Math.ceil(b.x-b.w/2);x<=b.x+b.w/2;x++){
   if(inBox(x,z,b))cells[idx(x,z)]=0
  }
 }
}
export function clear(x,z){
 return Math.abs(x)<offset&&Math.abs(z)<offset&&cells[idx(Math.round(x),Math.round(z))]===1
}
const east=[1,-1,W,-W,W+1,W-1,-W+1,-W-1],west=[-1,1,W,-W,W-1,W+1,-W-1,-W+1]
// Reuse buffers. A search stamp makes a short patrol cost only the tiles
// visited, even when many monsters make decisions in the same game tick.
const queue=new Uint32Array(cells.length),parent=new Uint32Array(cells.length),seen=new Uint32Array(cells.length)
let stamp=0
export function route(p,x,z,range=0,maxSteps=Infinity,allowed){
 const sx=Math.round(p.x),sz=Math.round(p.z),start=idx(sx,sz)
 if(Math.abs(sx)>=offset||Math.abs(sz)>=offset)return []
 const directions=x>=sx?east:west
 if(++stamp>0xffffffff){seen.fill(0);stamp=1}
 let head=0,tail=1,best=Infinity,end=start,depth=0,nextLayer=1
 seen[start]=stamp;queue[0]=start
 while(head<tail){
  if(head===nextLayer){depth++;nextLayer=tail}
  const k=queue[head++], X=k%W-offset,Z=(k/W|0)-offset
  const dist=(x-X)**2+(z-Z)**2
  if(dist<best){best=dist;end=k}
  if(best<=range**2 || dist<=.25)break
  if(depth>=maxSteps)continue
  for(const d of directions){
   const n=k+d
   if(seen[n]===stamp || !cells[n])continue
   if(Math.abs(d)!==W&&Math.abs(d)!==1 && (!cells[k+Math.sign(d)*W]||!cells[n-Math.sign(d)*W]))continue
   if(allowed){
    const u=n%W-offset,v=(n/W|0)-offset
    if(!allowed(u,v)||u!==X&&v!==Z&&(!allowed(X,v)||!allowed(u,Z)))continue
   }
   seen[n]=stamp;parent[n]=k;queue[tail++]=n
  }
 }
 if(end===start&&(p.x!==sx||p.z!==sz)&&best<=range**2&&Math.hypot(p.x-x,p.z-z)>range)return [{x:sx,z:sz}]
 const path=[]
 while(end!==start){
  path.push({x:end%W-offset,z:(end/W|0)-offset})
  end=parent[end]
 }
 return path.reverse()
}
