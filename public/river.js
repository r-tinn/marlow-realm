// North is negative Z. Both landing tiles are on the normal walking grid.
export const quayX=-19, berth=4.8, buoyX=-57, midway=97.5
export const landings=[
 {job:'ferry',name:'Higginson Landing',z:74,sign:1},
 {job:'ferrysouth',name:'Angler’s Landing',z:121,sign:-1}
]
export function addRiver({actor,places}){
 for(const {job,name,z,sign} of landings){
  actor('farmer',quayX,z,name,'Board at',{job,face:sign>0?Math.PI-.33:.33})
  places.push([name,quayX,z-sign])
 }
}

// The same sculling stroke drives the oarlocks, arms, shoulders and wake.
// Each rower faces the stern. Positive pull moves each blade towards it.
export function stroke(time){
 const t=time*4.8
 return {reach:Math.sin(t),height:Math.cos(t)}
}
export const pinX=.82,pinY=.643,pinZ=.412,gripX=.254
export function grip({reach,height}){
 return {z:.408+.218*reach,y:.824-.068*height}
}
