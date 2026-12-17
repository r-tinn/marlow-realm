// North-up sheet. Locally the grid is square, but the river bends around
// the town, and the long playable rowing course takes less room on paper.
// Survey points describe both the painted ground and clicks on the map.
export const atlas={w:780,h:880,x:378,y:359,scale:3.06}
const cols=[-235,-92,-62,0,14,26,38,50,62,81,235]
const rows=[-200,-35,7,36,55,74.5,120.5,240]
function point(x,z){
 const v=z-.47*Math.max(0,Math.min(46,z-74.5))
 const east=Math.max(0,Math.min(81,x))
 const bend=(.0064*east*east+.91*Math.max(0,x-81))*Math.max(0,Math.min(1,(z+35)/109.5))
 const west=.24*Math.max(0,-62-x)
 return {x,z,u:x-.24*Math.max(0,v-36)-.44*bend,v:v+west+bend}
}
// Affine patches share all their edge points. The same transform is used
// in both directions so the markers and click targets cannot drift apart.
const patches=[]
function triangle(p,q,r){
 const X=q.x-p.x,Z=q.z-p.z,R=r.x-p.x,S=r.z-p.z
 const U=q.u-p.u,V=q.v-p.v,Y=r.u-p.u,T=r.v-p.v
 const det=X*S-R*Z
 const a=(U*S-Y*Z)/det,b=(V*S-T*Z)/det,c=(X*Y-R*U)/det,d=(X*T-R*V)/det
 patches.push({p,q,r,a,b,c,d,det:a*d-b*c,side:Math.sign(det)})
}
for(let j=1;j<rows.length;j++)for(let i=1;i<cols.length;i++){
 const x=cols[i-1],z=rows[j-1],X=cols[i],Z=rows[j]
 const a=point(x,z),b=point(X,z),c=point(x,Z),d=point(X,Z)
 triangle(a,b,c);triangle(d,c,b)
}
function contains({p,q,r,side},x,z){
 const edge=(a,b)=>side*((b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x))>=-1e-6
 return edge(p,q)&&edge(q,r)&&edge(r,p)
}
export function survey(x,z){
 for(const patch of patches){
  if(!contains(patch,x,z))continue
  const {p,a,b,c,d}=patch
  return [p.u+(x-p.x)*a+(z-p.z)*c,p.v+(x-p.x)*b+(z-p.z)*d]
 }
 return [x,z]
}
export function tile(u,v){
 for(const patch of patches){
  const {p,a,b,c,d,det}=patch
  const x=p.x+(d*(u-p.u)-c*(v-p.v))/det,z=p.z+(a*(v-p.v)-b*(u-p.u))/det
  if(contains(patch,x,z))return {x,z}
 }
 return null
}
export function paintSurvey(c,draw){
 for(const {p,q,r,a,b,c:s,d} of patches){
  c.save()
  c.translate(p.u,p.v)
  c.transform(a,b,s,d,0,0)
  c.translate(-p.x,-p.z)
  const X=(p.x+q.x+r.x)/3,Z=(p.z+q.z+r.z)/3
  // Extend the clips by a fraction of a tile to avoid pale hairline seams.
  c.beginPath()
  for(const t of [p,q,r]){
   const overlap=1+1.6/Math.min(Math.abs(q.x-p.x),Math.abs(r.z-p.z))
   c.lineTo(X+(t.x-X)*overlap,Z+(t.z-Z)*overlap)
  }
  c.closePath();c.clip()
  draw()
  c.restore()
 }
}

export const northAngle=-Math.atan2(164,258)
const cos=Math.cos(northAngle),sin=Math.sin(northAngle)
export const chartHeight=821
export function page(x,z){
 const [u,v]=survey(x,z)
 return [atlas.x+atlas.scale*(cos*u-sin*v),atlas.y+atlas.scale*(sin*u+cos*v)]
}
// The four edges of the north-up chart are the actual world limits.
// Leave just enough space at the neatline for rounding to a walkable tile.
export function inside(x,z){
 const [u,v]=page(x,z)
 return u>=2&&u<=atlas.w-2&&v>=2&&v<=chartHeight-2
}
export function fromPage(x,y){
 const dx=(x-atlas.x)/atlas.scale,dy=(y-atlas.y)/atlas.scale
 return tile(dx*cos+dy*sin,dy*cos-dx*sin)
}
