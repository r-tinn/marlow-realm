// The wilderness creatures use the same rigidly weighted bones as the people.
// Forward is local +Z, with the origin between the feet.
const both=[-1,1]
const horn=0xd4b886, hornRoot=0x9f8052, ivory=0xe6d5aa
const eye=0xf9be2e, coal=0x23151b, soot=0x3e2d31
const scale=0x9f2d1f, crimson=0x76251e, crest=0xc64829, throat=0xb77843
const oxblood=0x721e29, hide=0x91323b, wine=0x561e2a, brass=0xb7823c
const dragonTail=[-.43,-.221,.294,.237,.267]
const demonTail=[-.52,.234,.449,.19,.27]

function tail(g,r,length,dragon){
  const skin=dragon?scale:oxblood
  const root=dragon?.341:.093
  let parent=r.hip
  r.tail=[]
  for(let i=0;i<5;i++){
    const b=g.joint(parent,0,i?0:dragon?.055:.08,i?-length:dragon?-.788:-.14)
    const w=root*(1-.171*i)
    g.rod(skin,[0,0,.033],[0,0,-length-.04],w,w-root*.16,6)
    if(dragon)g.rod(hornRoot,[0,w*.71,-.044],[0,w*1.67,-length*.63],w*.39,.006,4)
    if(i===4){
      const c=dragon?horn:coal
      g.rod(c,[0,0,-length*.64],[0,0,-length-.34],.113,.006,4)
      for(const s of both)g.rod(c,[0,0,-length],[s*.19,0,-length+.14],.079,.004,4)
    }
    r.tail.push(b)
    parent=b
  }
}

function dragonWing(g,r,s){
  const shoulder=g.joint(r.hip,s*.36,.39,.324)
  const point=([x,y,z])=>[s*x,y,z]
  const joint=point([.927,.957,-.08])
  const tip=point([2.31,.633,.25])
  const ribs=[
    point([3.55,.09,-.21]),
    point([3.18,-.291,-1.47]),
    point([2.36,-.57,-2.14]),
    point([1.37,-.76,-2.29]),
    point([.23,-.546,-1.44])
  ]
  const base=point([0,0,0])
  g.rod(crimson,base,joint,.146,.094,6)
  g.rod(scale,joint,tip,.11,.08,6)
  g.rod(crest,tip,ribs[0],.088,.043)
  g.rod(horn,tip,point([2.45,.896,.479]),.098,.004)
  // Each panel has an indented edge between the fingers.
  for(let i=0;i<4;i++){
    const a=ribs[i],b=ribs[i+1]
    const root=i===3?joint:tip
    const notch=[(a[0]+b[0]+root[0]*.59)/2.59,(a[1]+b[1])*.5+.17,(a[2]+b[2]+root[2]*.59)/2.59]
    g.membrane(i%2?0xa03424:0xad3f2a,root,a,notch)
    g.membrane(i%2?0x922b20:0x9f3522,root,notch,b)
    g.rod(crimson,root,a,.067,.022,5)
    g.rod(hornRoot,a,[a[0]+s*.054,a[1]-.093,a[2]-.086],.037,.003,4)
  }
  g.membrane(0x922b20,joint,tip,ribs[3])
  g.membrane(0x87251c,base,joint,ribs[4])
  g.rod(crimson,joint,ribs[4],.079,.019,5)
  r.wings.push({s,shoulder})
}

function dragonLeg(g,r,s,d){
  const rear=d<0
  const leg=g.joint(r.hip,s*(rear?.403:.362),rear?-.023:-.041,d*.594)
  const upper=rear?.294:.19
  g.lathe(scale,[[-.59,.134,.15,0,d*(-.09)],[-.154,upper,upper*1.17],[.201,upper*.76,upper*.83]],6)
  const knee=g.joint(leg,0,-.55,d*(-.09))
  g.rod(crimson,[0,0,0],[0,-.472,d*.191],.167,.106,6)
  g.rod(hornRoot,[0,.02,0],[0,-.055,-.33],.103,.006)
  const foot=g.joint(knee,0,-.476,d*.191)
  g.lathe(scale,[[-.274,.173,.244,0,.106],[-.103,.149,.171,0,.054],[.053,.107,.116]],6)
  for(const j of [-1,0,1])g.rod(ivory,[j*.116,-.198,.214],[j*.167,-.271,.485-.09*Math.abs(j)],.076,.007,4)
  r.limbs.push({s,d,leg,knee,foot})
}

export function dragon(g,r){
  const hip=r.hip=g.joint(null,0,1.339,0)
  g.lathe(scale,[[-.479,.247,.628],[-.256,.476,.984],[.218,.524,1.022],[.466,.301,.71]],8)
  g.lathe(throat,[[-.514,.24,.566,0,.038],[-.376,.397,.821,0,.029],[-.27,.361,.981,0,.052]])
  for(let i=0;i<5;i++)g.rod(hornRoot,[0,.369,.432-i*.298],[0,.801-i*.035,.156-i*.298],.137,.005,4)
  tail(g,r,.52,true)
  r.wings=[]
  for(const s of both){
    dragonWing(g,r,s)
    for(const d of both)dragonLeg(g,r,s,d)
  }
  const neck=r.neck=g.joint(hip,0,.093,.704)
  g.rod(scale,[0,0,-.13],[0,.978,.815],.38,.238,8)
  g.rod(throat,[0,-.19,.151],[0,.848,.956],.224,.168,6)
  for(let i=0;i<3;i++){
    const y=.386+i*.238,z=.036+i*.237
    g.rod(horn,[0,y,z],[0,y+.38,z-.284],.122,.009,4)
    g.rod(0x935633,[-.17,y-.383,z+.37],[.17,y-.383,z+.37],.028,.028,4)
  }
  const head=r.head=g.joint(neck,0,.936,.797)
  g.lathe(scale,[[-.147,.31,.267,0,.041],[.024,.374,.381,0,.065],[.253,.284,.353,0,.014],[.323,.126,.177]],8)
  g.lathe(crest,[[-.101,.206,.31,0,.471],[.071,.223,.326,0,.484],[.162,.124,.23,0,.448]],6)
  g.box(coal,0,-.106,.478,.344,.045,.597)
  for(const s of both){
    g.rod(hornRoot,[s*.18,.218,-.05],[s*.372,.444,-.382],.148,.09,6)
    g.rod(horn,[s*.372,.444,-.382],[s*.418,.598,-.79],.098,.005,5)
    g.rod(hornRoot,[s*.204,-.061,.022],[s*.522,.011,-.352],.134,.006)
    g.rod(crimson,[s*.194,.186,.34],[s*.399,.301,.036],.08,.056)
    g.bead(coal,s*.274,.128,.293,.081,.068,.091)
    g.bead(eye,s*.283,.134,.317,.083,.045,.084)
    g.bead(coal,s*.128,.113,.688,.046,.026,.067,4)
    for(let i=0;i<3;i++){
      const z=.716-i*.146
      g.rod(ivory,[s*.175,-.051,z],[s*.154,i?-.201:-.261,z-.045],.051,.004,4)
    }
  }
  r.jaw=g.joint(head,0,-.112,.083)
  g.lathe(crimson,[[-.135,.136,.286,0,.289],[-.063,.192,.351,0,.317],[.005,.168,.316,0,.318]],6)
  for(const s of both)g.rod(ivory,[s*.13,-.049,.596],[s*.149,.084,.631],.047,.005,4)
}

// All sparks and tongues of flame are in the same emissive mesh. It attaches
// at the open mouth so the stream follows both the neck and the head.
export function flame(g){
  g.rod(0xffcc34,[0,0,0],[0,0,1.185],.068,.217,6)
  g.rod(0xff9120,[0,0,.928],[0,0,2.411],.251,.006,6)
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9,x=Math.cos(a),y=Math.sin(a)
    const h=1.5+(i*7%5)*.212
    const base=[x*.2,y*.2,.878]
    g.rod(i%2?0xff9123:0xffde37,[x*.05,y*.05,.17],base,.041,.117,4)
    g.rod(i%2?0xee3d0a:0xfe6913,base,[x*.54,y*.54,h],.158,.006,4)
    g.rod(0xffce36,[x*.38,y*.38,h],[x*.398,y*.398,h+.22],.049,.004,4)
  }
  return g.geometry()
}

export function demon(g,r){
  const hip=r.hip=g.joint(null,0,1.36,0)
  const body=r.body=g.joint(hip)
  g.lathe(oxblood,[[-.117,.274,.197],[.285,.224,.193],[.684,.451,.262],[.918,.407,.222],[1.041,.168,.162]])
  g.rod(wine,[0,.844,.017],[0,1.225,.154],.19,.182)
  for(const s of both){
    g.bead(hide,s*.23,.739,.17,.236,.181,.126,6)
    g.rod(wine,[s*.388,.648,.089],[s*.226,.24,.075],.091,.055)
    for(let i=0;i<3;i++)g.bead(hide,s*.094,.551-i*.128,.189,.095,.073,.064,4)
  }
  g.lathe(soot,[[-.169,.303,.238],[.108,.244,.207]],6)
  g.lathe(0x3d241b,[[.071,.282,.235],[.191,.255,.221]])
  g.box(brass,0,.139,.223,.175,.139,.05)
  for(let i=-1;i<=1;i++)g.rod(wine,[i*.13,.09,.204],[i*.183,-.39+.114*Math.abs(i),.231],.104,.013,4)
  tail(g,r,.357,false)
  const head=r.head=g.joint(body,0,1.036,.143)
  g.lathe(hide,[[-.057,.115,.132,0,.089],[.098,.222,.193,0,.04],[.316,.234,.193],[.477,.134,.136]],6)
  g.rod(coal,[0,.051,.157],[0,-.203,.32],.113,.003,5)
  g.box(coal,0,.081,.235,.29,.066,.038)
  g.rod(wine,[0,.318,.183],[0,.147,.283],.047,.06,4)
  for(const s of both){
    g.rod(wine,[s*.026,.282,.193],[s*.216,.372,.162],.047,.083,4)
    g.rod(eye,[s*.059,.235,.21],[s*.173,.274,.2],.032,.021,4)
    g.rod(ivory,[s*.113,.058,.249],[s*.117,.147,.264],.04,.002,4)
    g.rod(oxblood,[s*.16,.23,-.025],[s*.437,.393,-.128],.084,.005)
    // Swept horns curl upward and in again at the tips.
    g.rod(soot,[s*.134,.397,.014],[s*.414,.491,-.068],.135,.112,6)
    g.rod(hornRoot,[s*.414,.491,-.068],[s*.496,.697,-.109],.118,.077,6)
    g.rod(horn,[s*.496,.697,-.109],[s*.374,.946,.015],.083,.004,6)
    const leg=g.joint(hip,s*.195,0,0)
    g.lathe(oxblood,[[-.584,.136,.139,0,.154],[-.239,.192,.186,0,.092],[-.062,.193,.196],[.072,.141,.129]],6)
    const knee=g.joint(leg,0,-.566,.138)
    g.rod(wine,[0,.01,0],[0,-.429,-.282],.154,.093,6)
    g.rod(oxblood,[0,-.404,-.28],[0,-.705,-.112],.105,.097,6)
    g.rod(soot,[0,-.374,-.262],[0,-.387,-.523],.097,.006)
    const foot=g.joint(knee,0,-.66,-.106)
    for(const j of both)g.lathe(coal,[[-.136,.081,.183,j*.091,.108],[-.014,.078,.147,j*.071,.081],[.072,.046,.071,j*.047,0]],6)
    const arm=g.joint(body,s*.496,.795,0)
    g.bead(oxblood,0,-.021,0,.215,.225,.249,6)
    g.bead(hide,0,-.306,.026,.174,.262,.188,6)
    g.lathe(soot,[[-.095,.233,.267],[.099,.206,.231],[.176,.126,.151]],6)
    g.lathe(brass,[[-.112,.239,.271],[-.071,.233,.268]],6)
    for(let j=0;j<2;j++)g.rod(hornRoot,[s*(.035+j*.118),.122-j*.061,0],[s*(.086+j*.331),.423-j*.162,-.14],.094,.005)
    const elbow=g.joint(arm,0,-.515,0)
    g.lathe(oxblood,[[-.456,.09,.098],[-.2,.165,.16],[-.061,.157,.171],[.065,.104,.125]],6)
    g.lathe(soot,[[-.423,.121,.129],[-.301,.144,.143]],6)
    g.bead(hide,0,-.524,.027,.134,.154,.126)
    for(let j=-1;j<2;j++)g.rod(horn,[j*.089,-.571,.068],[j*.142,-.812,.204],.059,.004,4)
    r.limbs.push({s,leg,knee,foot,arm,elbow})
  }
}

const ramp=(t,a,b)=>{
  const x=Math.max(0,Math.min(1,(t-a)/(b-a)))
  return x*x*(3-2*x)
}

export function poseBeast(r,t,walk,action,p){
  const {hip,body,neck,head}=r
  const {sin,cos}=Math
  const wyrm=r.kind==='dragon'
  const attack=action==='attack'||action==='cast'
  const rise=attack?ramp(p,0,.32)*(1-ramp(p,.33,.61)):0
  const lunge=attack?ramp(p,.31,.56)*(1-ramp(p,.68,1)):0
  const breath=sin(t*2.56),stride=t*(wyrm?5.2:7.1),step=walk*sin(stride)
  hip.position.y=hip.userData.origin[1]+Math.abs(step)*.034+.012*breath
  hip.rotation.z=step*(wyrm?.033:.054)
  for(const [i,b] of r.tail.entries()){
    b.rotation.x=(wyrm?dragonTail:demonTail)[i]+.042*sin(2*t-i*.7)
    b.rotation.y=.183*sin(t*1.92-i*.49)+.128*step
  }
  if(wyrm){
    const puff=attack?ramp(p,.34,.567)*(1-ramp(p,.731,.951)):0
    neck.rotation.set(.041*breath-.42*rise+.336*lunge,.144*sin(t*1.6)*(1-lunge),-.068*step)
    head.rotation.set(.22-.42*neck.rotation.x+.092*lunge+.027*sin(t*2),.092*cos(t*1.7)*(1-lunge),.046*breath)
    r.jaw.rotation.x=.056+.042*breath+.484*rise+.547*lunge
    r.flame.visible=puff>.01
    r.flame.scale.set(puff*(.94+.16*sin(t*34)),puff,puff*(1+.07*sin(t*31)))
    r.flame.rotation.set(-.154+.015*sin(t*36),.022*sin(t*29),t*6)
    for(const {s,shoulder} of r.wings){
      const beat=sin(t*3.1)*.121+sin(t*4.8)*.168*walk
      shoulder.rotation.set(.035*breath,s*(.337-.231*lunge),s*(.239+beat+.224*rise-.288*lunge),'ZYX')
    }
    for(const {s,d,leg,knee,foot} of r.limbs){
      const gait=s*d, lift=walk*Math.max(0,gait*cos(stride))
      leg.rotation.x=-gait*step*.366-.384*lift
      knee.rotation.x=.764*lift
      foot.rotation.x=-leg.rotation.x-knee.rotation.x
    }
  }else{
    body.rotation.set(.119+.027*breath-.186*rise+.293*lunge,.148*step-.562*rise+.602*lunge,.047*breath)
    head.rotation.set(-.084-.636*body.rotation.x+.084*lunge,-body.rotation.y*.789+.105*sin(t),.039*breath)
    for(const {s,leg,knee,foot,arm,elbow} of r.limbs){
      const lift=walk*Math.max(0,s*cos(stride))
      leg.rotation.set(-s*step*.421-.434*lift,0,s*.081)
      knee.rotation.x=.863*lift
      foot.rotation.x=-leg.rotation.x-knee.rotation.x
      arm.rotation.set(-.041+s*step*.43-(s<0?2.36*rise+1.106*lunge:.437*rise+.164*lunge),0,s*(.288+.039*breath+.362*rise))
      elbow.rotation.x=-.412-.293*rise
    }
  }
}
