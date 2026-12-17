// Low-resolution weathered surfaces. Interpolated value noise supplies the
// mottling, while the final quantisation leaves a deliberately short palette.
import {seeded} from './world.js'
const random=seeded(153)
function paint(name,r,g,b,contrast){
 const canvas=document.createElement('canvas'),s=canvas.width=canvas.height=256
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(s,s)
 const samples=Float32Array.from({length:s*s},()=>random()-.5)
 function noise(x,y,a){
  const n=s/a,i=x/a|0,j=y/a|0,u=x/a-i,v=y/a-j
  const get=(i,j)=>samples[(i%n)+(j%n)*s]
  return (1-v)*((1-u)*get(i,j)+u*get(i+1,j))+v*((1-u)*get(i,j+1)+u*get(i+1,j+1))
 }
 for(let y=0;y<s;y++)for(let x=0;x<s;x++){
  const i=(x+y*s)*4
  let k=(noise(x,y,32)*.75+noise(x,y,8)+noise(x,y,4)*.69+noise(x,y,2)*.46+noise(x,y,1)*.52)
  const d=Math.round((k-.15)*contrast/4)*4
  im.data[i]=r+d;im.data[i+1]=g+d;im.data[i+2]=b+d*.89;im.data[i+3]=255
 }
 ctx.putImageData(im,0,0)
 if(name==='stone'){
  for(let i=0;i<29;i++){
   let x=random()*256,y=random()*256
   const dy=random()*2-1
   for(let j=0;j<random()*13+4;j++){
    ctx.fillStyle='#cec6ad38';ctx.fillRect(x|0,y+1|0,2,1)
    ctx.fillStyle='#251c1391';ctx.fillRect(x|0,y|0,2,1)
    x+=1.46;y+=dy+random()*2-1
   }
  }
 }
 document.documentElement.style.setProperty('--'+name,'url('+canvas.toDataURL()+')')
}
paint('stone',119,108,90,42)
paint('paper',224,204,168,10)
paint('leather',83,70,55,6)
