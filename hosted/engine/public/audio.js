// Original 6/8 tune, "The Ferryman's Round". D Dorian, with a second
// strain in the relative major. Capitals are the octave above lower case,
// digits are eighth notes, and dots are rests.
const chords = {
  D: [38,50,53,57,62,65], C: [36,48,52,55,60,64],
  G: [43,50,55,59,62,67], A: [40,52,57,60,64,69],
  F: [41,48,53,57,60,65], E: [40,52,55,59,64,67],
};
const arrival = [
  ['D','.6'], ['C','.6'], ['G','.4 a b'], ['D','D3 .2 a'],
];
const river = [
  ['D','D2 E F2 A'], ['C','G2 E C2 E'], ['G','D2 b a b D'], ['A','E4 . a'],
  ['D','D2 E F A G'], ['F','F2 C a2 C'], ['G','b2 D E D b'], ['D','D5 .'],
];
const market = [
  ['F','A2 G F2 C'], ['C','E2 G A G E'], ['E','G2 E D2 b'], ['G','D3 . b D'],
  ['F','C2 F A2 G'], ['C','E G E C2 a'], ['G','b D E D2 b'], ['A','a4 . a'],
];
const evening = [
  ['D','D3 A3'], ['C','G4 E2'], ['G','D3 b2 a'], ['A','C5 .'],
  ['F','a2 C F3'], ['C','E3 C3'], ['G','b D E G2 E'], ['D','D5 .'],
];
const score = [
  ...arrival, ...river, ...market, ...evening, ...market, ...river,
  ['G','.6'], ['F','.6'], ['C','.6'], ['D','.6']
];
const pitch = {c:60,d:62,e:64,f:65,g:67,a:69,b:71};
// Four original 6/8 scores. A change of area takes effect on a bar line.
const chimes=[
 ['D','a D2 F2 E'],['C','E2 C b c e'],['G','g2 b D2 G'],['D','F4 E D'],
 ['F','C a C F2 G'],['C','E2 G E D C'],['G','b3 g2 a'],['A','a4 .2'],
 ['D','a D E F A2'],['C','G E C G3'],['G','b D G b D G'],['D','A3 F2 D'],
 ['F','C2 F A G F'],['C','E C2 g c e'],['G','d2 g b D E'],['D','D4 .2']
]
const stalls=[
 ['C','e g c E2 C'],['G','b g a b2 D'],['C','C2 e g2 C'],['F','a2 c f2 a'],
 ['C','g e g C D E'],['E','b2 g e2 g'],['F','a F E D2 C'],['G','b3 g3'],
 ['C','E2 G C2 E'],['G','D2 G b2 D'],['F','F A G F2 C'],['C','E C2 g2 e'],
 ['D','a2 f D2 a'],['G','g b g D2 E'],['F','F E D a2 b'],['C','C4 .2']
]
const ash=[
 ['D','d4 . a'],['D','f e2 d3'],['F','f3 c3'],['E','e2 . b2 .'],
 ['D','a3 a2 g'],['A','e3 .3'],['F','f2 a c2 f'],['E','e4 .2'],
 ['D','D3 a3'],['F','C2 a f3'],['E','g2 b e2 g'],['A','a3 .3'],
 ['D','a2 f d2 a'],['C','g2 c e g c'],['E','e3 b3'],['D','d5 .']
]
export const titles=['The Market Bell','The Ferryman’s Round','Three for a Farthing','Embers of the Reach']
const scores=[[...chimes,...evening,...chimes,...river],score,[...stalls,...market,...stalls,...evening],[...ash,...evening,...ash]]
let area=0,selection=-1,track=0,beat=20/78,volume=.58
let localFile,localURL
const desired=()=>selection<0?area:selection
const tau = Math.PI*2;
const rate = 24000;
const hz = note => 440 * 2 ** ((note-69)/12);
const sin = Math.sin, exp = Math.exp;
let seed = 1822;
function noise() {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
  return seed / 2147483648 - 1;
}

let ctx, musicBus, soundBus, timer, nextBar, barIndex = 0;
let music = false, sound = true;
const samples = new Map(), lastPlayed = new Map();
const playing = new Set();

function panNode(pan, output) {
  if (!ctx.createStereoPanner || !pan) return output;
  const node = ctx.createStereoPanner();
  node.pan.value = pan;
  node.connect(output);
  return node;
}

function prepare() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch { return false; }
    const master = ctx.createDynamicsCompressor();
    master.threshold.value = -13;
    master.knee.value = 6;
    master.ratio.value = 4;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0;
    musicBus.connect(master);
    soundBus = ctx.createGain();
    soundBus.gain.value = sound ? 1 : 0;
    soundBus.connect(master);
    // Two short, softly damped reflections put the instruments in a room.
    for (const [delay,pan] of [[.096,-.68],[.147,.68]]) {
      const room = ctx.createDelay(.2), filter = ctx.createBiquadFilter(), mix = ctx.createGain();
      room.delayTime.value = delay;
      filter.frequency.value = 3600;
      mix.gain.value = .155;
      musicBus.connect(room);
      room.connect(filter);
      filter.connect(mix);
      mix.connect(panNode(pan,master));
      mix.connect(room);
    }
  }
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(()=>{});
  return true;
}

function trigger(buffer, bus, at, volume, pan = 0, speed = 1) {
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = speed;
  gain.gain.value = volume;
  source.connect(gain);
  gain.connect(panNode(pan,bus));
  if (bus===musicBus) {
    playing.add(source);
    source.onended=()=>playing.delete(source);
  }
  source.start(at);
}

// Synthesis happens once for each distinct sample. No DSP on the render loop.
function sample(key, length, render) {
  if (samples.has(key)) return samples.get(key);
  const buffer = ctx.createBuffer(1,Math.ceil(length*rate),rate);
  const data = buffer.getChannelData(0);
  render(data);
  for (let i=1; i<=300; i++) data[data.length-i] *= i/300;
  samples.set(key,buffer);
  return buffer;
}

function instrument(voice, note, beats) {
  const f = hz(note);
  const hold = ['flute','reed','viola'].includes(voice)?beat*beats-.045:0;
  const length = {lute:1.55, flute:hold+.21,reed:hold+.18,viola:hold+.4, bass:2, drum:.27, harp:2.2}[voice];
  return sample([voice,note,hold].join('/'),length,data=>{
    let breath = 0;
    for (let i=0; i<data.length; i++) {
      const t=i/rate, a=t*f*tau;
      if (voice==='lute') {
        // Paired strings with a slight tuning difference. Short-lived upper
        // partials and a plectrum transient leave the body of the note warm.
        const body = (.42*sin(a)+.33*sin(a*1.003))*exp(-3.48*t);
        const edge = (.262*sin(2.001*a)+.154*sin(3.005*a))*exp(-6*t);
        const pick = .112*sin(5.017*a)*exp(-11*t)+.079*sin(7.041*a)*exp(-17*t)+.193*noise()*exp(-112*t);
        data[i] = Math.min(1,t*380)*(body+edge+pick);
      } else if (voice==='flute') {
        breath = breath*.64 + noise()*.36;
        const p = a + .17*sin(t*31)*Math.min(t*3,1) + .62*exp(-40*t);
        const env = Math.min(1,t/.052) * exp(-Math.max(0,t-hold)*20);
        data[i] = env*(.88+.055*sin(28*t)) *
          (.775*sin(p)+.138*sin(2*p)+.071*sin(3*p)+breath*(.046+.28*exp(-31*t)));
      } else if(voice==='reed'){
        const v=a+.095*sin(t*34)+.18*exp(-52*t)
        const env=Math.min(1,t*42)*exp(-Math.max(0,t-hold)*26)
        data[i]=env*(.53*sin(v)+.23*sin(3*v)+.095*sin(5*v)+.026*sin(7*v)+.034*sin(v*2))
      } else if(voice==='viola'){
        const v=a+.096*sin(32*t)
        const env=Math.min(1,t*7)*exp(-Math.max(0,t-hold)*10)
        data[i]=env*(.31*sin(v)+.25*sin(v*1.003)+.168*sin(v*2)+.087*sin(v*3)+.043*sin(v*4)+.011*noise())
      } else if (voice==='bass') {
        data[i] = Math.min(t*61,1)*exp(-1.85*t)*(.61*sin(a)+.24*sin(a*2)+.09*sin(a*3));
      } else if (voice==='drum') {
        data[i] = .68*sin(a+7*(1-exp(-44*t)))*exp(-21*t)+.18*noise()*exp(-80*t);
      } else {
        data[i] = Math.min(t*130,1)*(.68*sin(a)*exp(-2.87*t)+.228*sin(2.012*a)*exp(-5*t));
      }
    }
  });
}

function scheduleBar(i, time) {
  const [chord,line] = scores[track][i], notes = chords[chord];
  const quiet = track===1 ? i<4||(i>=20&&i<28)||i>=44 : i>=16&&i<24
  const dark=track===3;
  const play = (voice, note, offset, volume, pan, beats=1) => {
    trigger(instrument(voice,note,beats),musicBus,time+beat*offset,volume,pan);
  };
  play('bass',notes[0],0,.102,.02)
  if(track!==1){
    play('viola',notes[1]-(dark?12:0),0,dark?.081:.046,-.46,6)
    play('viola',notes[3],0,.029,.39,6)
    if(!dark&&i%4===0)play('harp',notes[5]+12,0,.033,.51)
    if(track===2)play('bass',notes[3]-12,3,.093,.02)
  }
  const pattern = i%2 ? [1,3,4,2,3,5] : [1,3,2,4,3,2];
  for (let k=0;k<6;k++) {
    if ((quiet && (k===2 || k===5)) || (i===47 && k>2)) continue;
    if(!dark||k%3===0)play(dark?'harp':'lute',notes[pattern[k]],k+.016*noise(),k%3 ? .073 : .112,-.29);
  }
  if (!quiet) {
    play('drum',35,.01,.095,.17);
    play('drum',41,3.012,.052,.28);
    if (i%2===0) play('harp',notes[4]+12,3,.035,.43);
  }
  let k=0;
  for (const token of line.split(' ')) {
    const letter=token[0], beats=Number(token[1]||1);
    if (letter!=='.') {
      const note = pitch[letter.toLowerCase()] + (letter===letter.toUpperCase() ? 12 : 0);
      const voice=dark?'viola':quiet?'harp':track===2||track===0&&i>=24&&i<40?'reed':'flute'
      play(voice,note-(dark?12:0),k+.015,dark?.117:.079,.23,beats);
    }
    k+=beats;
  }
}

function schedule() {
  // Don't try to catch up missed bars when a background tab comes back.
  if (nextBar<ctx.currentTime) nextBar=ctx.currentTime+.06;
  if (nextBar<ctx.currentTime+.35) {
    if(track!==desired()){
      track=desired();barIndex=0
    }
    beat=20/[78,68,92,56][track]
    scheduleBar(barIndex,nextBar);
    barIndex=(barIndex+1)%scores[track].length;
    nextBar+=beat*6;
  }
}

// Each cue combines shaped noise, damped resonances and/or pitched sweeps.
// The amplitude is capped again after mixing so overlapping cues stay gentle.
const cues = {
  fireball:[1.1,.18], hoof:[.33,.034], click:[.12,.084], walk:[.35,.067], chop:[.48,.142], mine:[.83,.112],
  fish:[.67,.106], cook:[.86,.079], bury:[.96,.122], spell:[1.15,.109],
  attack:[.47,.113], hurt:[.41,.148], level:[1.87,.134], talk:[.26,.072],
  coins:[.68,.083], eat:[.47,.102], quest:[1.62,.121], chat:[.32,.066], bell:[3,.118]
};

function effect(key) {
  return sample(key,cues[key][0],data=>{
    function layer(start, length, fn) {
      const from=Math.round(start*rate), end=Math.min(data.length,from+Math.round(length*rate));
      for (let i=from; i<end; i++) {
        const t=(i-from)/rate;
        data[i]+=fn(t)*Math.min(1,t*1100,(end-i)/128);
      }
    }
    function tone(at, f, duration, volume=1, end=f) {
      layer(at,duration,t=>volume*exp(-4.2*t/duration)*sin(tau*t*(f+(end-f)*t/(2*duration))));
    }
    function dust(at, duration, level, brightness=.4, attack=.005) {
      let n=0;
      layer(at,duration,t=>{
        n+=(noise()-n)*brightness;
        return level*n*Math.min(1,t/attack)*exp(-3.18*t/duration);
      });
    }
    function chime(at, f, length, level) {
      tone(at,f,length,level);
      tone(at,f*2.013,length*.68,level*.34);
      tone(at,f*2.693,length*.42,level*.19);
    }
    switch(key) {
      case 'fireball':
        dust(0,1.08,1.8,.14,.12);tone(.03,111,.8,.71,31);dust(.19,.62,1,.65);break
      case 'hoof':
        for(const t of [0,.101]){tone(t,275,.074,.92,122);tone(t,92,.143,.66,51);dust(t,.124,.74,.5)}
        break
      case 'click':
        tone(0,777,.069,1,351); tone(.008,1268,.046,.33); dust(0,.034,.51); break;
      case 'walk':
        for (const t of [0,.166]) {
          dust(t,.142,.91,.18); dust(t+.032,.086,.34,.52); tone(t,128,.106,.23,66);
        }
        break;
      case 'chop':
        dust(0,.13,.98,.18,.068); dust(.096,.151,1.31,.86);
        tone(.096,192,.236,.84,134); tone(.096,465,.147,.45,324);
        dust(.174,.273,.57); break;
      case 'mine':
        dust(0,.19,1.27,.59); tone(0,178,.157,.63);
        chime(.006,1152,.54,.39); tone(.01,1741,.391,.17); dust(.131,.43,.54,.19); break;
      case 'fish':
        dust(0,.451,1.42,.377,.053);
        for (let i=0; i<7; i++) tone(.06+i*.066,323+87*noise(),.123,.24,780+i*41);
        break;
      case 'cook':
        dust(0,.84,.83,.94,.13);
        for (let i=0; i<24; i++) dust(i*.031,.038,.65+.32*noise(),.96,.001);
        break;
      case 'bury':
        dust(0,.447,1.1,.19,.04); dust(.22,.38,.84,.34,.055);
        tone(.186,108,.27,.54,53); chime(.329,523,.652,.113); break;
      case 'spell':
        dust(.015,.756,.75,.19,.154);
        layer(0,.39,t=>sin(tau*(207*t+845*t*t))*.27*sin(Math.PI*t/.39));
        [62,69,74,77,81].forEach((n,i)=>chime(i*.063,hz(n),.85,.56-i*.066)); break;
      case 'attack':
        dust(0,.284,1.35,.245,.097); dust(.125,.108,1.03,.86);
        tone(.126,188,.168,.56,71); tone(.129,581,.284,.215); break;
      case 'hurt':
        tone(0,148,.33,.74,44); tone(0,208,.26,.38,64); dust(0,.32,1.29,.21); break;
      case 'level':
        [62,66,69,74,78].forEach((n,i)=>chime(i*.113,hz(n),1.2,.72));
        chime(.469,hz(57),1.39,.53); break;
      case 'talk':
        tone(0,351,.113,.85,413); tone(.093,483,.16,.56,438); break;
      case 'coins':
        [1347,1567,1760].forEach((f,i)=>{dust(.063*i,.06,.65); chime(.063*i,f,.47,.49);}); break;
      case 'eat':
        for (const t of [0,.215]) {
          dust(t,.168,1.04,.59); dust(t+.043,.105,.87,.7); tone(t,260,.174,.26,103);
        }
        break;
      case 'quest':
        [57,64,69,72,76].forEach((n,i)=>chime([0,.148,.306,.41,.517][i],hz(n),1.046,.76)); break;
      case 'chat':
        tone(0,662,.196,.62); tone(.073,884,.24,.43); break;
      case 'bell':
        chime(0,293.66,2.88,.75); tone(0,146.83,3,.62);
        tone(0,351.3,1.83,.314); tone(0,589.4,2.42,.374); tone(0,881,.976,.177); break;
    }
    let peak=.001;
    for (const value of data) peak=Math.max(peak,Math.abs(value));
    for (let i=0; i<data.length; i++) data[i]/=peak;
  });
}

function halt(){
  clearInterval(timer)
  if(localFile)localFile.pause()
  if(!ctx)return
  musicBus.gain.setTargetAtTime(0,ctx.currentTime,.028)
  for(const source of playing)source.stop(ctx.currentTime+.11)
  playing.clear()
}
function start(){
  if(!music||!prepare())return
  if(localFile){
    const player=localFile
    player.volume=volume*.42
    player.play().catch(()=>{
      if(localFile!==player||!music)return
      audio.select(-1)
      window.dispatchEvent(new Event('unplayable'))
    })
    return
  }
  musicBus.gain.setTargetAtTime(volume,ctx.currentTime,.12)
  nextBar=ctx.currentTime+.075
  schedule()
  timer=setInterval(schedule,125)
}
export const audio = {
  get music() { return music; },
  get sound() { return sound; },
  get title() { return localFile?localFile.title:titles[desired()] },
  get volume(){return volume},
  get selection(){return localFile?-2:selection},
  setArea(n){area=n},
  setVolume(n){
    volume=Number.isFinite(n)?Math.min(1,Math.max(0,n)):.58
    if(musicBus&&music)musicBus.gain.setTargetAtTime(volume,ctx.currentTime,.06)
    if(localFile)localFile.volume=volume*.42
  },
  select(n,file){
    halt()
    if(localURL)URL.revokeObjectURL(localURL)
    localFile=localURL=null
    if(file){
      localURL=URL.createObjectURL(file)
      localFile=new Audio(localURL)
      localFile.title=file.name
      localFile.loop=true
    }
    selection=titles[n]?n:-1
    barIndex=0
    start()
  },
  setMusic(enabled){
    if(music===!!enabled)return
    music=!!enabled
    if(music)start()
    else halt()
  },
  resume(){if(music&&ctx&&ctx.state!=='running')prepare()},
  setSound(enabled) {
    sound=!!enabled;
    if (sound) prepare();
    if (ctx) soundBus.gain.setTargetAtTime(sound?1:0,ctx.currentTime,.009);
  },
  play(key) {
    if (!sound || !Object.hasOwn(cues,key) || (key==='hoof'&&!ctx) || !prepare()) return;
    const now=ctx.currentTime;
    if (now-(lastPlayed.get(key)??-1)<.066) return;
    lastPlayed.set(key,now);
    const vary=['walk','chop','mine','attack','hurt','eat'].includes(key);
    trigger(effect(key),soundBus,now,cues[key][1],0,vary ? 1+noise()*.054 : 1);
  }
};
