// Original 32 × 32 sprites. Pixel polygons and integer strokes avoid
// antialiasing at source size. The PNG cache is shared by every interface.
const cache=new Map()
const ramp=str=>str.split(' ').map(s=>parseInt(s,16))
const ink=0x100c08
const wood=ramp('2b180e 4b2d16 68431e 895b28 a9773a c59757')
const leather=ramp('2a1308 45200e 673516 8b4618 a96023 c8813d')
const steel=ramp('222222 383634 505050 707071 989992 c7c6bb')
const gold=ramp('583301 896000 b78a02 d8af04 efcd13 f7df46')
const cold=ramp('161f30 253148 3d536c 607791 809aae abc0c6')
const blue=ramp('11164d 19288a 2643bb 4066dc 7293ec a1c5ff')
const red=ramp('420d07 741610 97241c be3021 dd4b36 ea7457')
const green=ramp('1a2b11 324a22 456331 648348 80a35a aabf71')
const paper=ramp('4d3e2d 786348 968461 b8a47a d1c192 e6d8b6')
const skin=ramp('4c2b16 794522 a76332 c9864f e8ad72 f5ca8a')
const ice=ramp('344343 5d777e 87a5a3 b3cfcc dbebdb fcfff8')
const azure=ramp('142734 1d5560 2c757b 49a4a8 75cdd0 b8eeec')
const ends=[-1,1]
const pixels=new Uint32Array(32*32)
function dot(c,x,y){
  if(x>=0&&x<=31&&y>=0&&y<=31)pixels[32*y+x]=c
}
function line(c,...p){
  let x=p[0],y=p[1]
  for(let n=2;n<p.length;n+=2){
    const u=p[n],v=p[n+1],dx=Math.abs(u-x),dy=-Math.abs(v-y),sx=Math.sign(u-x),sy=Math.sign(v-y)
    let e=dx+dy
    for(;;){
      dot(c,x,y)
      if(x===u&&y===v)break
      const twice=e*2
      if(twice>=dy){e+=dy;x+=sx}
      if(twice<=dx){e+=dx;y+=sy}
    }
  }
}
function poly(c,...p){
  for(let y=1;y<31;y++){
    const xs=[]
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      if((p[i+1]>y)!==(p[j+1]>y))xs.push(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1]))
    }
    xs.sort((a,b)=>a-b)
    for(let k=1;k<xs.length;k+=2)for(let x=Math.ceil(xs[k-1]);x<xs[k];x++)dot(c,x,y)
  }
  line(c,...p,p[0],p[1])
}
function oval(c,x,y,w,h=w){
  for(let j=-h;j<=h;j++){
    const r=Math.round(w*Math.sqrt(1-j*j/(h*h)))
    for(let i=-r;i<=r;i++)dot(c,x+i,y+j)
  }
}
function bar(c,x,y,w,h){
  for(let i=0;i<w;i++)for(let j=0;j<h;j++)dot(c,x+i,y+j)
}
function ball(c,x,y,w,h=w){
  for(let j=-h;j<=h;j++)for(let i=-w;i<=w;i++){
    const a=i/w,b=j/h,t=1-a*a-b*b
    if(t<-.035)continue
    const l=2+2.25*Math.sqrt(Math.max(0,t))-1.4*a-1.09*b
    dot(c[Math.min(5,Math.max(0,l|0))],x+i,y+j)
  }
}
function shaft(x0,y0,x1,y1,w=4,c=wood){
  for(let i=w-1;i>=0;i--)line(c[[1,4,3,2,1][i]],x0+i,y0,x1+i,y1)
}
function blade(flip=false){
  const mirrored=p=>p.map((v,i)=>i%2||!flip?v:31-v)
  const p=(c,...a)=>poly(c,...mirrored(a)),l=(c,...a)=>line(c,...mirrored(a))
  p(steel[0],7,19,23,4,29,2,27,9,13,24)
  p(steel[2],8,20,24,5,28,3,26,9,12,23)
  p(steel[4],8,19,23,5,28,3,10,21)
  l(steel[5],9,19,23,5,28,3)
  l(steel[3],12,22,26,8)
  p(wood[0],3,25,9,19,12,22,6,28)
  l(wood[4],4,25,10,19)
  l(wood[2],5,26,11,20)
  p(gold[1],5,16,7,15,16,24,15,26,12,25,6,19)
  l(gold[4],6,16,15,25)
  p(gold[3],2,26,4,24,7,27,5,29,2,29)
  l(gold[5],2,27,4,25)
}
function log(x,y,bark=wood){
  poly(bark[0],x-3,y-3,x+12,y-8,x+16,y-7,x+18,y-3,x+17,y,x+2,y+5)
  poly(bark[2],x-2,y-3,x+12,y-7,x+15,y-6,x+17,y-3,x+16,y-1,x+2,y+4)
  poly(bark[3],x,y-3,x+12,y-7,x+15,y-6,x+16,y-5,x+4,y)
  line(bark[4],x+1,y-2,x+12,y-6)
  line(bark[1],x+4,y+2,x+16,y-2)
  oval(bark[0],x,y,4,5);oval(bark[4],x,y,3,4)
  oval(bark[3],x,y,2,3);oval(bark[5],x,y,1,2)
}
const redBark=ramp('2b0d0a 44150e 642216 833118 ac4b2d df7d40')
const elderBark=ramp('1c0d19 2b1624 44283d 704255 a36a61 d59870')
const starStone=ramp('171125 2c1f46 43306b 65488e 9986c8 75cdd0')
function stick(x,y,c){
  line(c[1],x,y,x+8,y-7)
  poly(c[3],x+4,y-4,x+2,y-8,x+4,y-10,x+6,y-9,x+6,y-5)
  poly(c[4],x+6,y-5,x+9,y-9,x+12,y-8,x+11,y-5)
  line(c[2],x+1,y-2,x+10,y-7)
}
function joint(c,cooked){
  bone(7,24)
  poly(c[0],6,16,10,9,16,4,22,3,28,7,30,13,28,20,20,25,14,24,8,21)
  poly(c[2],7,16,13,7,19,4,26,6,29,12,27,19,20,24,14,23,10,20)
  poly(c[4],8,15,12,9,19,5,24,6,20,12,19,16,12,19)
  line(c[5],9,15,13,9,19,6,22,6)
  oval(c[1],22,14,6,7)
  oval(c[3],22,13,5,6)
  oval(c[4],21,12,4,4)
  if(cooked){
    for(let i=0;i<3;i++)line(c[1],12+i*4,11-i,15+i*4,16-i)
    line(wood[4],11,20,14,22,18,22)
  }else{
    oval(paper[4],23,13,3,4)
    oval(red[2],23,13,1,2)
    line(paper[4],9,17,14,19,14,14,17,10,16,8)
  }
}
function lode(c){
  poly(c[0],2,18,8,9,14,8,18,4,26,7,30,19,23,27,13,28,5,24)
  poly(c[2],3,18,9,10,15,9,24,12,29,19,21,26,12,26,6,23)
  poly(c[1],7,22,15,22,23,16,28,19,21,26,12,26)
  poly(c[3],4,17,9,11,15,10,22,13,16,19,9,20)
  poly(c[4],8,13,10,10,15,10,11,15)
  poly(c[4],14,9,19,5,25,8,21,12)
  poly(c[3],16,22,22,17,27,18,19,24)
  line(c[5],5,18,9,16,13,17,14,14,20,10)
  line(c[5],17,22,22,18,25,18)
}
function coin(x,y,n){
  for(let i=0;i<n;i++,y-=3){
    oval(gold[0],x,y,6,3);bar(gold[2],x-5,y-2,11,4)
    line(gold[4],x-4,y,x-4,y+1)
    oval(gold[1],x,y-2,6,2);oval(gold[4],x,y-3,5,2)
    line(gold[5],x-4,y-4,x+2,y-5)
  }
}
function fish(c){
  poly(c[1],3,25,4,18,8,11,14,9,15,5,20,9,23,8,24,4,27,2,27,6,30,9,24,10,19,15,18,21,14,19,10,23)
  poly(c[3],4,23,5,17,10,12,16,10,22,9,17,15,10,19)
  poly(c[4],5,22,6,17,11,12,18,10,10,15)
  line(paper[4],4,24,10,21,18,16,22,11)
  line(c[0],11,21,9,16,7,15)
  bar(ink,6,19,2,2)
  line(c[4],24,9,26,4)
  for(const [x,y] of [[11,15],[15,13],[13,17],[16,14]])dot(c[1],x,y)
}
function bone(x,y){
  for(let i=-2;i<=2;i++)line(paper[[2,4,5,4,2][i+2]],x,y+i,x+14,y-11+i)
  for(const [u,v] of [[x,y],[x+14,y-11]]){
    ball(paper,u-1,v-1,2);ball(paper,u+1,v+2,2)
  }
}
function bread(){
  poly(wood[1],2,22,4,15,10,10,18,5,24,4,28,7,29,11,27,17,19,24,11,28,5,27)
  poly(wood[3],3,20,6,14,17,7,23,5,27,8,28,12,24,17,14,24,8,26,4,25)
  poly(wood[4],4,20,8,13,18,7,24,6,25,10,18,17,10,23,6,24)
  poly(wood[5],5,20,8,14,19,7,23,7,14,13,8,21)
  for(const [x,y] of [[8,16],[13,12],[18,9]]){
    line(wood[2],x,y,x+3,y+1,x+5,y+5)
    line(wood[4],x,y+1,x+3,y+3,x+4,y+5)
  }
}
function star(c){
  poly(c[1],15,1,20,11,30,15,20,20,15,30,11,20,1,15,11,11)
  poly(c[3],15,2,18,13,28,15,18,18,15,28,13,18,3,15,13,12)
  poly(c[4],15,3,16,14,25,15,16,17,15,25,14,17,5,15,14,14)
  poly(c[5],15,7,15,15,8,15,13,13)
}
function head(x,y,c){
  ball(c,x,y,5,7)
  poly(c[1],x-4,y+5,x+3,y+5,x+5,y+8,x+8,y+9,x+9,y+13,x-9,y+13,x-8,y+9,x-5,y+8)
  poly(c[3],x-3,y+5,x+2,y+5,x+4,y+8,x+7,y+9,x+4,y+12,x-8,y+12,x-7,y+10,x-3,y+8)
  line(c[4],x-7,y+10,x-3,y+8,x+1,y+8)
}
const icons={
  sword:()=>blade(),
  combat(){blade(true);blade()},
  axe(){
    shaft(4,28,15,4)
    poly(steel[0],11,6,16,3,22,6,28,6,29,10,27,15,24,18,20,13,11,9)
    poly(steel[2],12,6,16,4,21,7,27,7,27,12,24,16,21,12,12,8)
    poly(steel[3],13,6,16,4,23,7,26,7,24,11,20,10)
    line(steel[4],16,4,22,7,27,7)
    line(steel[4],28,7,28,11,26,15,24,17)
    line(steel[1],18,6,16,10)
  },
  pick(){
    shaft(6,29,15,2)
    poly(steel[0],2,8,6,5,11,4,18,5,25,10,29,17,23,13,17,10,10,8)
    poly(steel[2],3,7,8,5,14,5,20,7,26,12,28,16,24,12,17,9,11,7)
    line(steel[4],3,7,9,5,15,5,21,8,26,12)
    poly(steel[1],14,4,19,5,18,10,13,9)
    line(steel[3],15,5,14,8)
    line(steel[5],16,5,15,8)
  },
  rod(){
    line(steel[4],7,25,26,4,26,21)
    shaft(3,28,8,20)
    line(wood[5],8,20,17,7,22,4,27,3)
    line(wood[3],8,21,18,7,22,5,27,4)
    oval(ink,10,23,3);ball(gold,10,23,2)
    line(steel[3],26,21,26,27,23,28,22,25)
    bar(red[3],25,17,3,4)
    bar(paper[5],25,17,3,2)
  },
  bread,loaf:bread,
  pie(){
    oval(steel[1],16,21,11,6)
    poly(steel[2],2,16,7,24,15,26,24,24,29,16)
    oval(steel[4],16,16,14,7)
    oval(wood[2],16,15,13,7)
    oval(wood[4],15,13,12,6)
    oval(wood[5],15,12,10,4)
    for(let x=10;x<21;x+=5)line(wood[1],x,11,x+1,13,x,15)
    for(let x=5;x<27;x+=3)line(wood[2],x,17-(x-16)**2/45|0,x,19-(x-16)**2/45|0)
  },
  raw:()=>fish(cold),trout:()=>fish(leather),
  meat:()=>joint(red,false),
  roast:()=>joint(leather,true),
  hide(){
    poly(leather[0],4,3,12,7,17,6,20,7,27,3,30,7,25,12,24,18,29,24,26,29,20,25,16,28,12,25,5,29,2,24,7,18,6,13,1,7)
    poly(leather[3],5,5,12,9,17,7,20,9,27,5,28,7,23,12,22,18,27,24,26,27,20,23,16,26,12,23,5,27,4,24,9,18,8,13,3,7)
    poly(leather[4],5,7,12,11,19,10,14,15,13,21,6,25,10,19,9,12)
    line(leather[1],15,9,16,15,15,21,16,25)
    line(leather[2],19,21,20,16,20,11,25,8)
    line(leather[5],8,23,12,18,11,13,8,10)
  },
  leather(){
    poly(leather[1],3,16,19,4,26,6,28,12,27,17,30,21,24,24,20,24,15,28,10,27)
    poly(leather[3],8,20,26,11,26,17,29,20,22,22,13,26)
    line(wood[5],16,24,21,21,27,20)
    poly(leather[2],4,15,19,4,24,5,27,9,26,15,13,24)
    poly(leather[4],4,15,19,4,24,5,26,8,12,19)
    line(wood[5],7,15,20,5,23,6)
    oval(leather[1],9,21,6,7);oval(wood[5],9,21,5,6)
    line(leather[2],7,25,5,21,7,17,10,17,12,20,11,24,9,24,8,21,9,20)
    poly(wood[1],10,10,13,8,18,9,22,14,22,18,19,20,18,15,15,11)
    line(wood[3],12,10,16,10,19,13)
    bar(gold[4],16,12,4,3);bar(wood[2],17,13,2,1)
  },
  jerkin(){
    poly(leather[1],4,5,11,2,21,2,28,5,25,13,26,16,24,22,26,27,18,29,16,26,14,29,6,27,8,22,6,16,7,13)
    poly(leather[3],5,6,10,3,16,10,21,3,26,6,24,14,23,22,24,26,18,27,16,24,14,27,8,26,9,21,8,13)
    poly(leather[4],6,6,10,4,14,10,14,20,10,20,9,13)
    poly(leather[2],22,5,25,6,23,13,22,20,18,20,18,16,21,14)
    poly(ink,11,3,21,3,16,10)
    line(wood[5],6,5,10,3,14,8)
    line(wood[5],18,8,22,3,26,5)
    bar(leather[1],14,10,5,10)
    for(let y=10;y<=16;y+=3){
      line(wood[4],14,y,18,y+2);line(wood[5],14,y+2,18,y)
    }
    bar(ink,8,20,17,4);bar(wood[2],9,21,15,2)
    bar(gold[4],13,20,6,4);bar(leather[1],14,21,4,2);bar(gold[5],16,21,3,1)
    for(const x of [9,11,21,23])dot(wood[5],x,21)
  },
  potion(){
    poly(steel[4],11,6,20,6,20,12,26,22,25,26,21,28,10,28,6,26,5,22,11,12)
    poly(cold[5],13,7,18,7,18,12,22,18,9,18,13,12)
    poly(blue[1],9,17,22,17,25,23,23,26,10,27,7,24)
    oval(blue[3],15,21,7,4);oval(blue[4],15,18,6,2)
    line(ice[5],12,14,9,19,8,22)
    bar(steel[5],10,5,12,3);bar(wood[2],12,2,8,4);bar(wood[4],12,2,6,2)
  },
  logs(){log(6,18);log(12,23);log(7,13)},
  oak(){log(10,22,leather);log(6,16,leather);stick(9,12,green)},
  yew(){
    log(8,21,redBark);log(7,16,redBark)
    stick(8,13,green)
    ball(red,16,8,2);ball(red,12,10,2)
  },
  elder(){
    for(const [x,y] of [[11,24],[7,17]]){
      log(x,y,elderBark)
      oval(gold[4],x,y,3,4);oval(wood[3],x,y,2,3);oval(gold[5],x,y,1,2)
      line(gold[5],x-2,y-2,x,y-4)
    }
    stick(6,12,azure)
    line(azure[5],9,4,10,7,13,5,16,4)
    ball(gold,15,9,2);ball(gold,19,7,1)
  },
  iron:()=>lode(steel),
  silver(){
    lode(ice)
    line(ice[5],23,2,23,10)
    line(ice[5],19,6,27,6)
    oval(ice[5],23,6,1)
  },
  starore(){
    lode(starStone)
    poly(azure[1],9,17,7,8,10,5,14,9,12,17)
    poly(azure[4],7,8,10,5,11,10,10,16)
    line(ice[5],8,8,10,6)
    poly(azure[2],13,17,15,6,19,2,22,8,16,18)
    poly(azure[4],13,17,15,6,19,2,18,8)
    line(ice[5],14,13,16,6,19,3)
    line(azure[5],16,22,22,18,25,18)
    poly(gold[4],24,3,25,9,30,10,25,11,24,17,23,11,18,10,23,9)
    oval(ice[5],24,10,1,2)
    dot(gold[5],10,23);dot(ice[5],21,23);dot(gold[5],5,13)
  },
  ore(){
    poly(wood[1],2,23,7,12,13,10,17,5,23,7,24,13,29,18,28,25,20,27,10,26)
    poly(wood[3],3,22,8,13,12,14,15,21,11,25)
    poly(wood[4],6,16,9,12,14,12,12,15)
    poly(leather[3],14,12,17,6,22,7,22,14,17,19)
    poly(wood[5],14,12,18,6,21,8,18,12)
    poly(wood[2],17,24,22,17,28,20,27,25)
    poly(leather[4],17,21,23,15,27,18)
  },
  bones(){bone(6,19);bone(12,24);bone(6,25)},
  bell(){
    oval(gold[1],16,7,4,5);oval(ink,16,7,2,3)
    poly(gold[2],5,22,9,17,10,10,14,7,19,7,22,11,23,17,27,22)
    poly(gold[4],8,20,11,12,14,8,17,8,15,19)
    line(gold[5],10,18,13,10,16,8)
    oval(gold[4],16,23,12,4);oval(wood[1],16,24,10,3);ball(gold,16,26,3)
  },
  coins(){coin(9,21,3);coin(22,20,5);coin(16,26,2)},
  bolt(){
    poly(gold[1],19,2,27,2,19,12,26,12,6,29,12,18,5,18)
    poly(gold[4],20,3,25,3,17,13,23,13,9,25,14,17,7,17)
    line(gold[5],20,4,9,16,17,16,11,23)
  },
  anvil(){
    poly(steel[1],7,25,10,19,11,13,23,13,22,19,27,24,27,27,6,27)
    poly(steel[2],8,23,14,18,19,18,24,23)
    poly(steel[2],2,8,11,9,12,6,28,6,28,13,22,16,12,16,6,13)
    poly(steel[4],2,8,11,9,12,6,28,6,26,10,10,11)
    line(steel[4],7,24,26,24)
  },
  fire(){
    log(8,24)
    poly(red[2],6,20,4,11,11,15,16,2,20,12,25,9,26,19,21,24,12,25)
    poly(leather[5],7,18,12,19,16,7,20,17,24,14,22,22,16,24,11,23)
    poly(gold[4],12,21,15,13,17,19,20,18,17,23)
  },
  book(){
    poly(leather[1],3,9,20,3,28,21,27,25,11,30,7,28)
    poly(paper[3],8,25,26,20,26,24,11,28)
    poly(leather[2],3,7,20,2,28,19,10,25,8,24)
    poly(leather[3],6,7,20,3,26,18,12,23)
    line(leather[4],5,8,10,24);line(gold[3],8,8,19,4,24,17,13,21,8,8)
    poly(gold[4],15,8,17,11,21,11,18,13,18,17,15,14,12,15,14,12)
  },
  bag(){
    oval(leather[1],15,8,6,6);oval(ink,15,8,4,4)
    poly(leather[1],5,12,8,7,19,5,25,9,27,24,24,28,10,29,5,26)
    poly(leather[2],7,13,22,10,24,25,10,28,7,24)
    poly(leather[3],8,14,21,12,21,23,11,25,8,24)
    poly(leather[0],6,10,22,10,22,16,16,20,10,19,6,16)
    poly(leather[3],6,10,10,7,19,6,22,9,21,15,15,18,8,16)
    line(leather[4],7,10,12,7,19,6,21,8)
    line(leather[2],24,11,26,24)
    bar(wood[1],13,16,4,8);bar(gold[3],13,17,4,4);bar(leather[0],14,18,2,2)
  },
  skills(){
    for(const [x,h,c] of [[4,17,red],[13,25,green],[22,12,blue]]){
      bar(ink,x-1,27-h,8,h+1);bar(c[1],x,28-h,6,h-1)
      bar(c[3],x,28-h,4,h-2);bar(c[4],x,28-h,1,h-2);bar(c[5],x,28-h,4,1)
    }
  },
  quests(){
    ball(steel,16,16,14);ball(blue,16,16,12)
    poly(ice[3],20,5,19,14,26,19,18,19,12,26,13,18,6,12,15,13)
    poly(ice[5],20,5,16,16,8,13,15,14)
    poly(ice[1],16,16,26,19,18,18,12,26)
    oval(gold[3],16,16,2)
  },
  friends(){head(10,12,red);head(21,12,green)},
  settings(){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      bar(steel[2],14+Math.round(11*Math.cos(a)),14+Math.round(11*Math.sin(a)),5,5)
    }
    ball(steel,16,16,11);oval(ink,16,16,6);oval(steel[1],16,17,5)
    line(steel[5],10,10,14,7,18,7)
  },
  shield(){
    poly(gold[2],3,8,15,3,28,8,26,19,16,29,6,20)
    poly(red[1],5,9,15,5,26,9,24,18,16,26,8,19)
    poly(red[3],5,9,15,5,16,26,8,19)
    line(gold[4],4,8,15,4,27,8)
    ball(gold,16,15,4)
  },
  home(){
    bar(wood[1],6,13,20,15);bar(paper[3],8,14,15,13)
    poly(wood[1],2,16,16,3,29,16,26,17,16,9,5,17)
    line(leather[4],3,15,16,4,28,15)
    bar(wood[2],13,18,6,10);bar(wood[4],13,18,2,9)
    line(wood[2],7,16,24,16)
  },
  heart(){
    poly(red[1],3,15,3,9,8,5,13,6,16,10,20,6,24,5,29,10,28,16,16,28)
    poly(red[3],4,14,5,9,9,6,14,8,16,12,21,7,25,7,27,12,24,17,15,25)
    poly(red[4],5,13,7,8,12,8,17,14,10,19)
    line(red[5],6,13,8,9,11,9)
  },
  mana(){
    poly(blue[2],15,2,26,18,26,24,20,29,11,29,5,24,5,18)
    ball(blue,15,20,10,9);poly(blue[4],15,5,10,15,17,12)
    line(ice[4],7,21,10,15)
  },
  map(){
    poly(paper[2],2,8,11,5,19,9,29,4,29,22,20,27,11,23,2,27)
    poly(paper[4],2,8,11,5,11,23,2,27)
    poly(paper[4],20,9,29,5,29,22,20,27)
    line(blue[3],4,19,8,17,13,18,17,15,21,16,27,13)
    line(red[2],21,11,26,7);line(red[2],21,7,26,11)
    line(wood[2],6,12,8,9,10,13)
    for(let x=6;x<21;x+=2)dot(ink,x,23-Math.floor((x-6)*.8))
  },
  heal(){
    for(let i=0;i<3;i++){
      bar(green[i+1],11+i,3+i,10-i*2,26-i*2)
      bar(green[i+1],3+i,11+i,26-i*2,10-i*2)
    }
    line(green[5],4,12,12,12,12,4,19,4)
  },
  burst:()=>star(azure),
  prayer:()=>star(ice),
  equipment(){
    ball(steel,16,6,4,5)
    poly(steel[3],9,10,22,10,25,14,24,23,21,23,20,16,19,19,21,27,22,29,17,29,16,21,14,29,9,29,10,26,12,19,10,15,10,23,7,23,6,14)
    poly(steel[4],10,10,20,10,18,17,14,17,12,12)
    line(steel[5],8,19,8,14,10,11,18,11);line(steel[5],12,27,14,20)
    line(steel[2],13,18,19,18);line(steel[2],22,13,23,21)
  },
  emotes(){
    ball(gold,16,16,13)
    oval(ink,11,12,1,3);oval(ink,20,12,1,3)
    line(ink,8,18,11,22,16,23,21,21,24,17);line(ink,8,17,11,21,16,22,21,20,24,17)
  },
  music(){
    poly(wood[1],9,6,26,2,26,21,23,22,23,9,12,12,12,25,9,26)
    poly(gold[3],9,6,25,3,25,7,9,10)
    line(gold[4],10,6,10,24);line(gold[4],24,6,24,20)
    ball(gold,7,25,5,4);ball(gold,21,21,5,4)
  },
  edit(){
    poly(green[2],3,28,4,24,11,20,20,19,27,24,29,29,3,29)
    ball(skin,16,15,8,10)
    poly(wood[1],7,16,6,9,9,4,15,2,22,4,25,7,24,17,21,10,13,9,10,11,9,17)
    line(wood[2],8,10,11,5,16,4,21,6)
    bar(ink,12,14,2,3);bar(ink,19,14,2,3)
    line(wood[1],11,21,14,23,18,23,21,20,20,24,17,26,13,25,11,21)
    bar(wood[1],14,20,5,2)
  },
  help(){
    ball(red,16,16,13)
    poly(paper[5],9,11,11,7,16,6,21,8,22,13,17,18,17,21,14,21,14,17,18,12,18,9,13,9,12,12)
    bar(paper[5],14,23,4,3)
  },
  wheat(){
    for(const a of [-1,0,1]){
      const x=16+a*10,y=a?7:3
      line(wood[4],16,27,16+a*3,19,x,y)
      for(let j=0;j<4;j++){
        const X=x-j*a,Y=y+2*j
        poly(gold[3],X,Y+2,X-3,Y-2,X-2,Y+2,X,Y+4)
        poly(gold[2],X,Y+2,X+3,Y-2,X+2,Y+2,X,Y+4)
      }
      line(gold[4],x,y-2,x-a*4,y+9)
    }
    line(green[2],16,24,8,18,4,17)
    line(wood[1],11,20,20,19,19,21,11,22)
  },
  flour(){
    poly(leather[2],5,9,26,9,23,19,23,25,20,28,10,28,8,25,8,18)
    poly(leather[4],6,12,18,11,16,26,11,27,9,22)
    oval(wood[1],16,10,12,5);oval(paper[4],16,9,10,4)
    poly(paper[5],7,9,16,3,23,9,12,10)
    line(wood[4],8,15,15,16,24,14)
  },
  egg(){ball(paper,15,16,9,13);oval(paper[5],13,11,5,7)},
  wool(){
    for(const [x,y] of [[9,14],[18,10],[24,18],[15,23],[9,21],[15,16]])ball(paper,x,y,6,6)
    line(paper[5],10,18,12,13,17,12)
  },
  milk(){
    poly(steel[2],4,11,27,11,24,26,18,29,11,28,7,25)
    poly(steel[3],5,13,16,13,15,28,9,26)
    line(steel[5],8,14,11,26)
    oval(steel[4],16,11,12,5);oval(steel[1],16,11,11,4);oval(ice[5],16,12,10,3)
    line(steel[2],5,13,7,6,12,2,20,2,25,6,27,13)
  },
  shard(){
    poly(azure[2],4,19,12,5,23,2,28,13,24,23,11,29)
    poly(azure[3],5,19,12,5,19,9,11,27)
    poly(azure[5],12,5,23,2,19,9)
    poly(azure[1],11,28,24,22,28,13,18,18)
    line(ice[5],6,17,13,5,21,3)
  },
  rune(){
    ball(steel,16,16,13,11)
    oval(steel[4],14,14,10,8)
    line(blue[1],11,21,17,10,21,20,14,20,17,16)
    line(blue[2],10,21,17,9,22,20,15,21)
  },
  pennant(){
    shaft(8,29,4,4,3)
    ball(gold,5,4,2)
    poly(gold[1],7,5,15,3,22,5,30,4,22,12,15,14,8,19)
    poly(gold[3],7,6,15,4,23,6,28,5,22,10,15,12,8,17)
    poly(gold[5],7,6,15,4,13,12,8,16)
    line(gold[5],17,5,22,7,26,6)
    poly(red[3],9,10,13,7,17,8,13,11,10,14)
    line(azure[2],3,26,5,25,9,26,13,24,18,26,22,24,26,25)
    line(azure[4],3,25,5,24,9,25,13,23,18,25,22,23,26,24)
  },
  crest(){
    poly(cold[0],3,6,15,2,28,6,26,21,16,30,5,21)
    poly(gold[4],4,7,15,3,27,7,25,20,16,28,6,20)
    poly(azure[1],6,8,15,5,25,8,23,19,16,26,8,19)
    poly(azure[2],6,8,15,5,16,25,8,19)
    poly(gold[2],9,10,13,12,16,8,19,12,22,10,20,16,11,16)
    line(gold[5],10,11,13,14,16,9,19,14,22,11)
    line(ice[4],10,19,13,18,16,19,19,18,22,19)
    line(ice[3],13,22,16,21,19,22)
  },
  charter(){
    poly(paper[2],4,4,23,4,28,23,26,28,6,28,8,22)
    poly(paper[5],5,5,21,5,25,22,9,22)
    bar(paper[3],4,3,20,4)
    line(paper[5],4,4,23,4)
    for(let i=0;i<3;i++)line(wood[2],8+i,9+4*i,19+i,9+4*i)
    bar(paper[4],6,23,21,4)
    line(paper[5],6,24,25,24)
    oval(paper[2],26,25,2,3)
    poly(red[2],18,21,23,21,26,30,21,27,17,30)
    ball(red,21,20,5);oval(gold[3],21,20,2)
  },
  market(){
    bar(gold[2],15,5,3,21)
    bar(gold[3],3,7,26,2)
    for(const x of [7,24]){
      line(steel[2],x-5,18,x,8,x+5,18)
      oval(gold[2],x,18,5,3);oval(gold[4],x,17,5,1)
    }
    ball(gold,16,5,3);bar(gold[1],8,26,17,3);bar(gold[4],11,25,11,2)
  }
}

function raster(key){
  pixels.fill(0)
  icons[key]()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=32
  const ctx=canvas.getContext('2d')
  const im=ctx.createImageData(32,32)
  for(let i=0;i<1024;i++){
    let c=pixels[i]
    if(!c){
      // A single, unsoftened outline on the four cardinal neighbours.
      if(!(pixels[i-32]||pixels[i+32]||i%32&&pixels[i-1]||i%32!==31&&pixels[i+1]))continue
      c=0x070604
    }
    const j=i*4
    im.data[j]=c>>16
    im.data[j+1]=(c>>8)&255
    im.data[j+2]=c&255
    im.data[j+3]=255
  }
  ctx.putImageData(im,0,0)
  return canvas.toDataURL()
}
export function icon(key){
  if(!Object.hasOwn(icons,key))return ''
  if(!cache.has(key))cache.set(key,raster(key))
  return '<img class="icon" alt="" draggable="false" width="32" height="32" src="'+cache.get(key)+'">'
}
