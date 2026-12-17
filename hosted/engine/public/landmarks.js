// All dimensions are local to the footprint. A facade's outward normal is +Z.
import * as THREE from 'three';
import { surfaced, batchFacings } from './shops.js';

const pi = Math.PI;
const sides = [-1, 1];
const cube = new THREE.BoxGeometry();
const materials = new Map();
const trim = 0xdbcdb1, honey = 0xb09d80, stone = 0x9b8b76, shade = 0x6a5e50;
const iron = 0x302a1e, gold = 0xddac46, oak = 0x53311c, pitch = 0x261d17;
const brick = 0x84472d, darkBrick = 0x632e1c, tile = 0x754836;

function part(parent, geometry, color, x, y, z) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({color}));
  const mesh = new THREE.Mesh(geometry, materials.get(color));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function group(parent, x, y, z, yaw = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;
  parent.add(g);
  return g;
}

function box(g, c, x, y, z, w, h, d) {
  const mesh = part(g, cube, c, x, y, z);
  mesh.scale.set(w, h, d);
  return mesh;
}

function drum(g, c, x, y, z, base, top, height, n = 8) {
  const geometry = new THREE.CylinderGeometry(top, base, height, n);
  // Give even the spire and iron finials discrete facets.
  const geo = geometry.toNonIndexed();
  geo.computeVertexNormals();
  return part(g, geo, c, x, y, z);
}

function disk(g, c, x, y, z, r, depth, n = 12) {
  const d = drum(g, c, x, y, z, r, r, depth, n);
  d.rotation.x = pi / 2;
  return d;
}

function beam(g, c, a, b, w, depth = w) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b);
  const m = p.clone().lerp(q, .5);
  const mesh = box(g, c, m.x, m.y, m.z, w, p.distanceTo(q) + .008, depth);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize());
  return mesh;
}

function profile(g, color, vertices, z, depth) {
  const contour = vertices.map(([x,y])=>new THREE.Vector2(x,y));
  if (THREE.ShapeUtils.isClockWise(contour)) contour.reverse();
  const caps = THREE.ShapeUtils.triangulateShape(contour,[]);
  const geo = new THREE.BufferGeometry(), points=[], n=contour.length;
  // Flat extrusion with two triangles per edge, no rounded bevels.
  function point(i,t) { points.push(contour[i].x,contour[i].y,t); }
  for(const [a,b,c] of caps) {
    point(c,0);point(b,0);point(a,0);
    point(a,depth);point(b,depth);point(c,depth);
  }
  for(let i=0;i<n;i++) {
    const j=(i+1)%n;
    point(i,0);point(j,0);point(j,depth);
    point(i,0);point(j,depth);point(i,depth);
  }
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.computeVertexNormals();
  return part(g, geo, color, 0, 0, z - depth/2);
}

// Elliptical masonry arches. The same template cuts the bridge opening
// and shapes the voussoirs around the school's much flatter gateway.
function arc(width, rise, spring, count = 14) {
  return Array.from({length:count + 1}, (_, i) =>
    [-width * .5 * Math.cos(pi*i/count), spring + rise * Math.sin(pi*i/count)]);
}

function archRim(g, width, rise, spring, z, band, colors) {
  const inner = arc(width, rise, spring), outer = arc(width + 2*band, rise + band, spring);
  for (let i=0; i<inner.length-1; i++) {
    profile(g, colors[i % colors.length], [inner[i], inner[i+1], outer[i+1], outer[i]], z, .13);
  }
  const y = rise + spring;
  profile(g, colors[0], [[-.13,y-.07],[.13,y-.07],[.21,y+band+.08],[-.21,y+band+.08]], z+.045, .18);
}

// A pitched roof with a Z-axis ridge. Rotate the complete gable for a cross wing.
function roof(parent, x, y, z, width, run, rise, wall, edge, yaw = 0, color = tile) {
  const g = group(parent, x, y, z, yaw);
  const w = width/2;
  surfaced(profile(g, wall, [[-w,0],[0,rise],[w,0]], 0, run),'flint');
  const angle = Math.atan2(rise, w), slope = Math.hypot(w, rise);
  for (const sign of sides) {
    const side = group(g, sign*w/2, rise/2, 0);
    side.rotation.z = -sign * angle;
    const cover=group(side,0,0,0,sign*pi/2);
    surfaced(box(cover,color,0,0,0,run+.27,.15,slope+.23),'shingle',edge===brick?0xf9dfd4:0xd9bfaf);
    for (const end of sides) {
      box(side, edge, 0, 0, end*(run/2+.11), slope+.29, .21, .14);
    }
    box(g, pitch, sign*w, -.095, 0, .15, .16, run+.2);
  }
  box(g, 0x794329, 0, rise+.047, 0, .19, .145, run+.36);
}

// Marlow suspension bridge. The land spans are straight, while the central
// double chains hang in a parabola under the weight of the timber roadway.
export function bridge() {
  const g = new THREE.Group();
  const white = 0xe9dfca, shadow = 0x9a9993, span = 14;
  box(g, 0x514139, 0, -.22, 0, 7.18, .42, 46);
  surfaced(box(g,0x705038,0,0,0,5.09,.06,46),'boards',0xe8c5a5,1.28);
  for(let i=0;i<24;i++)for(const s of sides){
    box(g,0x453222,s*2.293,.035,-22.295+i*1.927,.091,.022,.088);
  }
  for (const s of sides) {
    box(g, shadow, s*3.58, -.21, 0, .16, .44, 46);
    box(g, white, s*3.62, -.065, 0, .15, .11, 46);
    box(g, 0xb29b7b, s*3.04, .027, 0, .98, .075, 46);
    box(g, 0x68513d, s*2.52, .039, 0, .095, .09, 46);
    for (let i=0; i<23; i++) {
      const z = i*2 - 22;
      box(g, shadow, s*3.55, -.25, z, .43, .46, .18);
      for (const t of sides) {
        beam(g, white, [s*3.46,.17,z-t],[s*3.46,1.08,z+t], .062);
      }
    }
    for (let i=0; i<=23; i++) {
      const z = i*2-23;
      box(g, white, s*3.46,.61,z, .105,1.16,.11);
      box(g, white, s*3.46,1.17,z, .23,.10,.23);
      drum(g, white, s*3.46,1.265,z, .165,.025,.11,4).rotation.y = pi/4;
    }
    for (const h of [.16,.62,1.095]) box(g, white, s*3.46,h,0, .105,.08,46);
    const x = s*3.24;
    for (const end of sides) {
      const z = end*span;
      // Short return chains from the top of each pier to the abutments.
      for (const h of [0,.33]) {
        beam(g, white, [x,6.42+h,z],[x,1+h,22.58*end], .145);
      }
      box(g, stone, x, .58, end*22.48, .68, 1.15, .7);
      box(g, trim, x, 1.22, end*22.48, .78, .17, .85);
      for (let k=1; k<6; k++) {
        const z0 = end * (span + 8.58*k/6);
        const y = 6.42 - 5.42*k/6;
        box(g, white, x,y/2,z0, .066,y,.066);
      }
    }
    const chain = z => 1.81 + 4.61 * (z/span)**2;
    const count = 20;
    for (let i=0; i<count; i++) {
      const a = -span + (2*span/count)*i, b = a + 2*span/count;
      const y = chain(a);
      for (const h of [0,.33]) {
        beam(g, white, [x,y+h,a],[x,chain(b)+h,b], .14);
      }
      if (i===0) continue;
      box(g, white, x,(y+.26)/2,a, .075,y+.26,.075);
      box(g, shadow, x,y+.165,a, .176,.46,.115);
      box(g, white, x,y,a, .21,.19,.16);
      box(g, iron, x+s*.113,y,a, .04,.087,.083);
    }
  }
  for (const sign of sides) {
    const p = group(g, 0, 0, sign*span);
    box(p, shade, 0,-.96,0, 10.02,1.08,2.52);
    const spring = 3.78, rise = 2.98, width = 6.4;
    surfaced(profile(p, honey, [...arc(width,rise,spring),[4.9,spring],[4.9,7.7],[-4.9,7.7],[-4.9,spring]], 0, 1.86),'ashlar',0xf3eddd);
    for (const s of sides) {
      const x = s*4.05;
      box(p, stone, x,.13,0, 1.92,.88,2.36);
      box(p, trim, x,.615,0, 1.94,.17,2.21);
      for (let i=0; i<6; i++) {
        box(p, i%2 ? honey : 0xc3ac88, x,.96+i*.52,0, 1.7,.519,i%2 ? 1.86 : 1.92);
      }
      box(p, trim, x,spring,0, 1.84,.18,2.05);
      box(p, trim, s*3.37,2.24,0, .29,2.94,1.967);
      for (const t of sides) {
        box(p, shade, x,2.12,t*.97, 1.05,.82,.055);
        box(p, iron, x,2.12,t*1.003, .89,.65,.045);
        for (let k=0; k<4; k++) box(p, 0xcdad75, x,2.29-k*.11,t*1.028,.55-(k%2)*.13,.027,.02);
        const height = t === sign ? 6.42-5.42/8.58 : 1.81+4.61*((span-1)/span)**2;
        box(p, shade, s*3.24,height+.16,t*.964,.516,.796,.111);
        box(p, white, s*3.24,height+.16,t*1.015,.412,.631,.13);
      }
      archRim(p, width, rise, spring, s*.965, .33, [trim, 0xdbc8a7, 0xd4be9b]);
    }
    box(p, trim, 0,7.115,0, 9.94,.14,1.95);
    box(p, shade, 0,7.63,0, 10.04,.2,2.12);
    box(p, trim, 0,7.795,0, 10.32,.19,2.47);
    box(p, honey, 0,8.045,0, 9.66,.33,1.96);
    box(p, 0xd6c6a9, 0,8.246,0, 9.77,.09,2.05);
    for(const s of sides) {
      const seal=group(p,0,7.311,s*.971,s===1?0:pi);
      disk(seal,0x594b39,0,0,.03,.454,.136,8);
      disk(seal,0xb9975e,0,0,.11,.374,.071,8);
      profile(seal,0x6e2b20,[[-.228,.191],[.228,.191],[.228,-.087],[0,-.263],[-.228,-.087]],.163,.041)
      box(seal,gold,0,0,.187,.219,.219,.027).rotation.z=pi/4;
      brazier(p,s*4.039,8.293,0)
    }
    batchFacings(p)
  }
  return batchFacings(g);
}

function lancet(g, color, width, height, z, depth, offset=0) {
  const w = width/2;
  const spring = height - width*.65;
  profile(g, color, [
    [-w,offset],[w,offset],[w,spring],[w*.84,spring+width*.28],
    [w*.5,spring+width*.49],[0,height],[-w*.5,spring+width*.49],
    [-w*.84,spring+width*.28],[-w,spring]
  ], z, depth);
}

function gothicWindow(g, x, y, w, h, belfry = false) {
  const f = group(g, x, y, 0);
  lancet(f, trim, w, h, .035, .12);
  lancet(f, 0x4a4140, w*.83, h-.18, .105, .055, .095);
  lancet(f, belfry ? 0x292831 : 0x32424f, w*.73, h-.28, .137, .035, .155);
  const top = h-w*.63, bar = top*.61;
  for (const sign of sides) {
    const side = sign*w*.125;
    box(f, honey, side, top*.5+.07,.159,.052,top-.10,.057);
    beam(f, honey,[side,top,.158],[0,top+.137*w,.158],.052);
    beam(f, honey,[side,top,.158],[side*2.7,top+.111*w,.158],.052);
  }
  box(f, honey, 0,bar,.158,w*.74,.07,.07);
  if (belfry) {
    for (let i=0; i<10; i++) box(f, 0x655852, 0,.26+i*(top-.3)/10,.151,w*.73,.058,.02);
  } else {
    for (const sign of sides) {
      box(f, 0x597686, sign*w*.24,bar*.54,.155,w*.158,bar-.24,.009);
      box(f, 0xb5774a, sign*w*.24,bar+(top-bar)*.5,.155,w*.12,(top-bar)*.62,.009);
    }
    box(f, 0xdb8042, 0,bar*.61,.167,w*.131,bar*.48,.016);
    for(const s of sides) {
      box(f, s>0?0xaf3925:0x2d6877,s*w*.194,bar*.68,.168,w*.148,w*.148,.02).rotation.z=pi/4;
      box(f, 0xd7b059,s*w*.172,bar+(top-bar)*.487,.17,w*.138,w*.138,.021).rotation.z=pi/4;
    }
  }
  disk(f, honey, 0,top+.19*w,.16,w*.103,.04,8);
  disk(f, belfry ? iron : gold, 0,top+.19*w,.183,w*.061,.021,8);
  box(f, stone, 0, .04,.098,w+.15,.15,.23);
}

function churchDoor(g, x, w, h) {
  const p = group(g, x, 0, 0);
  lancet(p, trim, w+.35, h+.2, .05,.13);
  lancet(p, shade, w+.13, h+.05, .122,.07);
  lancet(p, pitch, w, h, .17,.064);
  lancet(p, oak, w-.16, h-.13, .206,.035);
  box(p, pitch, 0,h*.48,.228,.039,h*.93,.023);
  for (const s of sides) {
    for (const y of [.34, 1.45]) box(p, iron, s*w*.25,y,.238,w*.34,.072,.036);
    disk(p, gold, s*.12,.97,.257,.056,.055,7);
  }
  box(p, stone, 0,.053,.233,w+.19,.106,.5);
}

function clockFace(g) {
  box(g, shade, 0,0,.033,1.58,1.52,.092);
  box(g, honey, 0,0,.082,1.44,1.39,.06);
  disk(g, trim, 0,0,.131,.675,.082,16);
  disk(g, 0x26242a, 0,0,.172,.606,.088,20);
  for (let i=0; i<12; i++) {
    const a = i*pi/6;
    const mark = box(g, gold, Math.sin(a)*.5,Math.cos(a)*.5,.221,.042,i%3 ? .087 : .15,.024);
    mark.rotation.z = -a;
  }
  beam(g, gold,[0,0,.241],[-.25,.148,.241],.052,.035);
  beam(g, gold,[0,0,.241],[.365,.218,.241],.042,.035);
  disk(g, gold, 0,0,.247,.067,.027,7);
}

function steeple(g) {
  surfaced(box(g, 0x867969, 0,7.23,0,3.54,6.38,3.54),'flint',0xf3efe7);
  box(g, trim, 0,4.59,0,3.89,.23,3.89);
  box(g, honey, 0,6.51,0,3.8,.18,3.8);
  box(g, trim, 0,9.94,0,3.86,.18,3.86);
  box(g, shade, 0,10.16,0,3.93,.26,3.93);
  box(g, trim, 0,10.35,0,4.02,.16,4.02);
  for (let i=0; i<4; i++) {
    const side = group(g, 0,0,0, i*pi/2);
    if (i!==1) clockFace(group(side, 0,5.56,1.77));
    gothicWindow(group(side, 0,0,1.77), 0,6.635,1.67,3.13,true);
    // Alternating flint and limestone checks, and pierced stone parapet.
    for (let j=0; j<12; j++) {
      for (const s of sides) {
        box(side, honey, s*(j%2 ? 1.194 : .982),6.82+j*.247,1.79,.179,.172,.048).rotation.z = pi/4;
      }
    }
    for (let j=-4; j<=4; j++) box(side, trim, j*.346,10.638,1.814,.071,.466,.142).rotation.z = pi/4;
    box(side, honey, 0,10.857,1.82,3.65,.14,.192);
    box(side, honey, 1.632,7.311,1.632,.57,5.66,.57);
    box(side, trim, 1.632,9.96,1.632,.66,.23,.66);
    box(side, trim, 1.632,10.85,1.632,.5,1.2,.5);
    box(side, stone, 1.632,11.44,1.632,.57,.13,.57);
    drum(side, trim, 1.632,12.24,1.632,.355,.029,1.49,4).rotation.y = pi/4;
    beam(side, honey, [1.632,11.52,1.632],[.91,12.62,.91],.129);
    const slit = group(side, 0,10.76,1.37);
    lancet(slit, trim, .54,1.34,.04,.17);
    lancet(slit, iron, .26,.973,.128,.03,.165);
  }
  // Octagonal ashlar spire with ribs and crockets along the arrises.
  surfaced(drum(g, stone, 0,14.55,0,1.702,.042,8.35,8),'ashlar',0xddd4c6).rotation.y=pi/8;
  for (let i=0; i<8; i++) {
    const edge = group(g, 0,0,0,(i+.5)*pi/4);
    beam(edge, 0xd7c6a9,[0,10.44,1.7],[0,18.75,.042],.074);
    for (let k=0; k<6; k++) {
      box(edge, trim, 0,12.05+k*1.091,1.414-k*.219,.124,.147,.162);
    }
  }
  drum(g, iron, 0,18.94,0,.055,.04,.88);
  drum(g, gold, 0,18.71,0,.153,.106,.24);
  box(g, iron, 0,19.18,0,.44,.066,.059);
}

export function church() {
  const g = new THREE.Group();
  const buff = 0xd0b893;
  // Nave, east chancel and the shorter, flat-topped west narthex.
  surfaced(box(g, buff, -.69,2.127,0,11.68,4.254,8.22),'flint');
  roof(g, .04,4.25,0,8.37,10.29,3.53,buff,trim,pi/2);
  surfaced(box(g, 0xada08a, 6.68,1.98,0,3.26,3.96,6.43),'flint');
  roof(g, 6.68,3.96,0,6.72,3.36,3.08,buff,trim,pi/2);
  surfaced(box(g, honey, -6.68,2.19,0,3.28,4.38,8.37),'ashlar',0xe4ddca);
  box(g, trim, -6.68,4.392,0,3.48,.21,8.57);
  box(g, honey, -6.68,4.543,0,3.32,.109,8.38);
  steeple(group(g,-6.21,0,0));
  const west = group(g,-8.32,0,0,-pi/2);
  for (let i=-1; i<=1; i++) {
    churchDoor(west,i*1.91,i===0 ? 1.52 : 1.27, i===0 ? 3.65 : 3.17);
    if (i!==0) gothicWindow(west, i*3.39,.61,1.041,2.99);
  }
  for (let i=-2; i<2; i++) {
    box(west, stone, (i+.5)*1.91,2.025,.067,.32,4.05,.226);
    box(west, trim,(i+.5)*1.91,3.95,.067,.36,.19,.261);
  }
  for (let i=-7; i<=7; i++) disk(west, shade,i*.53,4.041,.039,.127,.097,6);
  const east = group(g,8.31,0,0,pi/2);
  gothicWindow(east,0,.64,2.38,4.76);
  for (const sign of sides) {
    // The pair of long facades have stepped buttresses between lancet bays.
    const side = group(g,0,0,0,sign===1 ? 0 : pi);
    const wall = group(side,0,0,4.112);
    box(wall, stone,-.69*sign,.211,0,11.66,.42,.224);
    box(wall, trim,-.69*sign,4.051,0,11.66,.124,.172);
    gothicWindow(group(side,-6.87*sign,0,4.19),0,.86,1.45,3.146);
    for (let i=0; i<=5; i++) {
      const x = sign*(i*2-4);
      if (i<5) {
        if (sign===1 && i===2) churchDoor(wall, x,1.32,3.116);
        else gothicWindow(wall,x,.762,1.33,3.078);
      }
      const butt = group(wall,x-sign,0,0);
      box(butt, honey,0,2.032,.094,.36,4.064,.392);
      box(butt, stone,0,.528,.116,.475,1.056,.501);
      box(butt, trim,0,1.067,.116,.5,.136,.51);
      box(butt, trim,0,3.82,.094,.415,.194,.451);
    }
    for (const sx of sides) gothicWindow(group(side,6.662*sign,0,3.221),sx*.747,.89,1.094,2.78);
    box(side, trim,6.68*sign,.35,3.234,3.36,.196,.137);
    box(side, honey,8.085*sign,1.702,3.109,.39,3.404,.4);
    box(side, trim,8.085*sign,3.4,3.109,.473,.187,.496);
  }
  for(const sign of sides) {
    const f=group(west,sign*3.794,0,.013);
    brazier(f,0,.198,.278);
  }
  for(const [x,y] of [[5.208,7.613],[8.46,6.911]]){
    drum(g,iron,x,y+.31,0,.053,.041,.957);
    box(g,gold,x,y+.475,0,.069,.061,.581);
  }
  return batchFacings(g);
}

// Small, original lettering drawn for close inspection.
function tablet(g, lines, x, y, z, w, h) {
  if(typeof document==='undefined')return;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = Math.round(256*h/w);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e6d9bb';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = '#453435';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const height = canvas.height/(lines.length+.7);
  ctx.font = 'bold ' + Math.floor(height*.71) + 'px Georgia, serif';
  lines.forEach((line,i) => ctx.fillText(line,128,(i+.85)*height,232));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter=THREE.NearestFilter;
  map.minFilter=THREE.NearestMipmapLinearFilter;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map}));
  face.position.set(x,y,z);
  g.add(face);
}

function casement(g, x, y, w, h, count = 4) {
  const frame = 0xffefd7;
  box(g, brick,x,y,.018,w+.31,h+.286,.14);
  box(g, darkBrick,x,y+h*.5+.118,.068,w+.431,.115,.196);
  box(g, frame,x,y,.079,w+.113,h+.124,.158);
  box(g, 0x30414d,x,y,.151,w-.063,h-.084,.056);
  box(g, 0x59707a,x,y+h*.357,.18,w-.128,h*.184,.019);
  box(g, 0xd8b38f,x,y-h*.5-.093,.105,w+.295,.123,.241);
  for (let k=1; k<count; k++) {
    box(g, frame,x+(k/count-.5)*w,y,.188,.064,h,.054);
  }
  box(g, frame,x,y+h*.215,.187,w,.078,.057);
  box(g, trim,x,y-h*.178,.185,w,.034,.037);
}

function schoolGable(g, x, z, w, height, pitchHeight, length, flint, building = false) {
  const f = group(g, x,0,z);
  const y = building ? 0 : 4.68;
  surfaced(box(f, flint,0,(height+y)/2,-length/2,w,height-y,length),'flint');
  roof(f,0,height,-length/2,w,length,pitchHeight,flint,brick);
  for (const sign of sides) {
    box(f, brick,sign*(w/2-.117),(height+y)/2,.022,.232,height-y,.144);
  }
  return f;
}

function chimney(g, x, z, y) {
  box(g, brick,x,y-.26,z,1.752,.72,.95);
  box(g, darkBrick,x,y+.094,z,1.907,.136,1.047);
  for (let j=-1; j<=1; j++) {
    const stack = group(g,x+j*.594,y,z,j===0 ? 0 : pi/4);
    box(stack, brick,0,.584,0,.372,1.021,.372);
    box(stack, darkBrick,0,1.047,0,.433,.12,.433);
    box(stack, brick,0,1.165,0,.514,.116,.514);
    box(stack, pitch,0,1.231,0,.325,.025,.325);
  }
}

function gateway(g) {
  const w = 2.836, spring = 2.386, rise = .655;
  profile(g,0x211c23,[[-w/2,0],[w/2,0],...arc(w,rise,spring).reverse()],.041,.09);
  for (let i=-7; i<=7; i++) {
    const h = spring + rise*Math.sqrt(1-(i/7.5)**2);
    box(g, 0x432d29,i*.185,h/2,.095,.154,h-.107,.063);
    for (const y of [.48,1.86]) box(g,0xd3984f,i*.185,y,.147,.05,.05,.045);
  }
  box(g, iron,0,1.415,.138,.074,2.833,.041);
  for (const s of sides) {
    const x = s*(w/2+.198);
    disk(g,gold,s*.16,1.126,.157,.075,.05,8);
    box(g, brick,x,1.182,.063,.409,2.364,.216);
    box(g, darkBrick,x,2.348,.083,.564,.174,.322);
    box(g, 0xd99570,x,2.446,.073,.615,.076,.326);
    box(g, darkBrick,x,.172,.075,.514,.344,.25);
  }
  archRim(g,w,rise,spring,.092,.331,[brick,0xb26241,0x99533a]);
  box(g,honey,0,3.376,.209,.361,.336,.062);
  box(g,0x963c30,0,3.38,.244,.22,.21,.022).rotation.z = pi/4;
}

function pennon(g,x,y,z,sign,shade) {
  const b=group(g,x,y,z,sign===1?0:pi);
  drum(b,iron,0,1.116,0,.066,.048,2.214,6);
  drum(b,gold,0,2.243,0,.141,0,.31,6);
  const a=group(b,0,0,0,.27);
  profile(a,shade,[[0,1.2],[1,1.088],[1,1.901],[0,2.031]],0,.043);
  for(const s of sides)box(a,gold,.521,1.559,s*.03,.302,.288,.035).rotation.z=pi/4;
  profile(group(a,1,0,0,-.55),shade,[[0,1.088],[1.055,1.44],[0,1.901]],0,.049);
}

function brazier(g,x,y,z) {
  const a=group(g,x,y,z)
  drum(a,shade,0,.148,0,.294,.206,.296)
  drum(a,iron,0,.672,0,.084,.085,.845,6)
  drum(a,iron,0,1.112,0,.149,.395,.351)
  drum(a,0x68462e,0,1.294,0,.401,.396,.103)
  for(const s of [-1,0,1]){
    const f=drum(a,s?0xe3660b:0xfece24,s*.149,1.529,0,.155,.014,s?.478:.79,4)
    f.rotation.z=-s*.22
  }
}

// Borlase retains the flint walls, mullioned windows and brick gables of the
// West Street building. Its two wings become watchtowers for the river school.
function battlement(g,sign) {
  const a=group(g,sign*9.69,0,2.095)
  surfaced(box(a,stone,0,7.931,0,3.994,3.541,4.039),'flint')
  box(a,brick,0,6.237,0,4.19,.281,4.177)
  box(a,shade,0,9.534,0,4.279,.412,4.303)
  box(a,honey,0,9.815,0,4.463,.179,4.483)
  box(a,0x463222,0,9.891,0,3.829,.055,3.836)
  for(let k=0;k<4;k++){
    const f=group(a,0,0,0,k*pi/2)
    box(f,brick,1.846,7.928,1.878,.403,3.315,.331)
    for(const s of sides){
      const x=s*1.03
      box(f,stone,x,7.959,2.024,.322,1.359,.098)
      box(f,0x221b13,x,7.96,2.09,.171,1.206,.054)
      box(f,0x221b13,x,8.084,2.09,.352,.121,.054)
      box(f,darkBrick,x,7.228,2.026,.447,.116,.195)
    }
    for(let i=0;i<4;i++){
      const x=(i-2)*.984
      box(f,i%2?stone:honey,x,10.238,1.965,.558,.729,.552)
      box(f,trim,x,10.629,1.965,.583,.094,.582)
      box(f,honey,x,9.227,2.03,.333,.531,.222)
    }
    if(k===0){
      const banner=group(f,0,0,2.297)
      box(banner,oak,0,9.295,0,1.391,.11,.105)
      profile(banner,0x842421,[[-.567,9.292],[.567,9.292],[.567,7.156],[0,6.719],[-.567,7.156]],0,.065)
      for(const s of sides)box(banner,0xf2cc72,s*.472,8.262,.04,.067,2.041,.046)
      box(banner,0xe3bc62,0,8.087,.047,.494,.494,.044).rotation.z=pi/4
      box(banner,0x79231d,0,8.087,.088,.207,.206,.045).rotation.z=pi/4
    }
  }
  pennon(a,0,9.923,0,sign,0x992519)
}

export function school() {
  const g = new THREE.Group(), flint = 0x968a7e, white = 0xf6e9cf;
  surfaced(box(g,flint,0,3.065,-.381,23.65,6.13,8.52),'flint');
  roof(g,0,6.13,-.381,8.68,23.65,3.16,flint,brick,pi/2,0x814333);
  chimney(g,0,-.394,9.43);
  for(const sign of sides)battlement(g,sign);
  const gate = schoolGable(g,0,4.76,4.166,6.437,2.11,4.64,flint,true);
  gateway(gate);
  casement(gate,0,4.998,2.28,1.975);
  disk(gate,darkBrick,0,7.121,.038,.395,.153,12);
  disk(gate,0x3e3336,0,7.121,.121,.281,.087,12);
  for (let i=0; i<4; i++) {
    disk(gate,white,.116*Math.cos(i*pi/2),7.121+.116*Math.sin(i*pi/2),.169,.08,.037,5);
  }
  for (const sign of sides) {
    const front = group(g,0,0,sign===1 ? 3.903 : -4.658,sign===1 ? 0 : pi);
    box(front,brick,0,.433,.023,23.68,.342,.109);
    box(front,stone,0,.63,.03,23.692,.094,.132);
    box(front,darkBrick,0,6.059,.037,23.68,.213,.141);
    for (const s of sides) {
      box(front,brick,11.653*s,3.12,.02,.414,6.24,.185);
      box(front,iron,s*5.854,3.009,.095,.113,6.018,.128);
      for (let j=0; j<7; j++) {
        box(front,0xb06441,11.517*s,.469+j*.842,.041,.556,.262,.153);
      }
      if (sign===1) {
        const wing = schoolGable(g,9.69*s,4.135,3.642,6.18,1.642,3.414,flint,true);
        const dormer = schoolGable(g,4.282*s,4.122,2.77,6.327,1.328,3.554,flint);
        // Gable bricks, white casements and flint patches along West Street.
        for (const part of [wing,dormer]) {
          disk(part,brick,0,6.729,.065,.25,.114,10);
          disk(part,iron,0,6.729,.128,.145,.05,8);
        }
        for (const y of [1.907,4.875]) {
          casement(wing,0,y,2.311,2.029);
          casement(front,6.843*s,y,1.414,1.817,2);
        }
        casement(dormer,0,4.875,2.054,2.066,3);
        casement(front,4.073*s,1.907,2.072,2.021,3);

        box(wing,brick,0,.421,.028,3.62,.341,.125);
      } else {
        for (const x of [1.721,5.63,9.818]) {
          for (const y of [1.883,4.722]) casement(front,x*s,y,2.509,1.878);
        }
      }
    }
    const end = group(g,11.832*sign,0,-.381,sign*pi/2);
    box(end,brick,0,.405,.022,8.527,.338,.151);
    for (const s of sides) {
      box(end,brick,4.106*s,3.083,.028,.335,6.166,.152);
      for (const y of [1.907,4.869]) casement(end,1.94*s,y,2.148,1.986,3);
    }
    casement(end,0,7.105,1.205,1.232,2);
  }
  for(const s of sides) {
    const frame=group(g,s*2.665,0,4.047)
    surfaced(box(frame,brick,0,3.521,.021,.841,7.049,1.082),'brick')
    box(frame,honey,0,7.04,.021,.995,.256,1.121)
    drum(frame,iron,0,7.837,.027,.72,0,1.521,4).rotation.y=pi/4;
    box(frame,pitch,0,5.612,.584,.112,.874,.044);
    box(frame,honey,0,2.445,.59,.924,1.098,.089)
    tablet(frame,s<0?['SIR','WILLIAM','BORLASE']:['FOUNDED','1624'],0,2.448,.647,.806,.964)
    brazier(frame,0,.167,.771)
  }
  return batchFacings(g);
}

export function obelisk() {
  const g = new THREE.Group();
  drum(g,0x948677,0,.076,0,1.5,1.49,.152,16);
  drum(g,0xc0ad95,0,.151,0,1.491,1.468,.051,16);
  drum(g,0xa09282,0,.24,0,1.103,1.103,.155,16);
  drum(g,0xcbbba1,0,.332,0,1.131,1.098,.056,16);
  for (let k=0; k<16; k++) {
    const seam = group(g,0,0,0,k*pi/8);
    box(seam,shade,0,.161,1.287,.017,.024,.369);
    box(seam,shade,0,.35,.934,.017,.021,.329);
  }
  box(g,trim,0,.425,0,1.197,.153,1.197);
  box(g,0xe6d9bb,0,1.041,0,1.042,1.102,1.042);
  box(g,honey,0,1.583,0,1.154,.093,1.154);
  box(g,trim,0,1.677,0,1.354,.12,1.354);
  const inscriptions = [
    ['MAIDENHEAD  5','READING  14','LONDON  32','BATH  80'],
    ['HENLEY  7½','READING  15','OXFORD  30','ABINGDON  28'],
    ['WYCOMBE  5','AYLESBURY  22','OXFORD  25','HATFIELD  56'],
    ['ERECTED','by the Trustees of','READING & HATFIELD','ROAD','September 1822']
  ];
  inscriptions.forEach((lines,i) => tablet(group(g,0,0,0,i*pi/2),lines,0,1.042,.527,.918,.871));
  surfaced(drum(g,0xebddc1,0,3.391,0,.656,.137,3.322,4),'ashlar',0xfff9e6,1.46).rotation.y=pi/4;
  for(let k=0;k<4;k++) {
    const marker=group(g,0,0,0,k*pi/2)
    box(marker,0x695030,0,1.839,.473,.943,.146,.069)
    box(marker,0xb98c42,0,1.837,.519,.165,.165,.035).rotation.z=pi/4
    const plaquette=group(marker,0,2.237,.389);
    plaquette.rotation.x=-.111
    box(plaquette,0x876b41,0,0,.02,.416,.516,.046)
    box(plaquette,0x474231,0,0,.05,.353,.437,.035)
    box(plaquette,gold,0,0,.071,.202,.202,.029).rotation.z=pi/4
  }
  drum(g,0xe0d2b7,0,5.12,0,.137,0,.136,4).rotation.y = pi/4;
  return batchFacings(g);
}

// Court Garden has two very different fronts. The northern entrance has
// red brick and five attic lights. The two broad stucco bays face the river.
export function court() {
  const g = new THREE.Group(), chalk = 0xfff6df, sash = 0xffefd0;
  const glass = 0x2b4147, slate = 0x46505a, lead = 0x353942, plinth = 0xcbb89d;
  const front = group(g,0,0,2.77), rear = group(g,0,0,-3.9,pi);
  surfaced(box(g,brick,0,2.87,-.58,13.74,5.94,6.6),'brick');
  surfaced(box(front,chalk,0,2.89,-.053,13.82,5.97,.168),'lime');
  for(const [y,h,d,c] of [[.16,.41,.19,plinth],[2.99,.16,.15,trim],[5.66,.15,.19,shade],[5.81,.22,.35,chalk]]) {
    box(g,c,0,y,-.55,13.8+d,h,6.76+d);
  }

  function window(a,x,y,w,h) {
    box(a,sash,x,y,.048,w+.16,h+.16,.102);
    box(a,glass,x,y,.106,w,h,.063);
    box(a,0x59707c,x,y+h*.347,.145,w,.272*h,.023);
    box(a,trim,x,y-h/2-.066,.136,w+.29,.147,.245);
    box(a,sash,x,y,.167,.049,h,.048);
    for(const n of [-1,0,1])box(a,sash,x,y+n*h*.245,.161,w,n?.038:.07,.05);
  }
  function fan(a,x,y,w,rise) {
    const f=group(a,x,y,.09);
    profile(f,glass,arc(w,rise,0),0,.12);
    archRim(f,w,rise,0,.069,.096,[sash]);
    for(let i=1;i<6;i++)beam(f,sash,[0,0,.116],[w/2*Math.cos(i*pi/6),rise*Math.sin(i*pi/6),.116],.037);
  }
  for(const a of [front,rear]){
    box(a,trim,0,1.26,.066,1.86,2.69,.2);
    box(a,oak,0,1.22,.184,1.49,2.52,.092);
    for(const s of sides){
      for(const y of [.67,1.79])box(a,0x794329,.352*s,y,.23,.55,.934,.07);
      disk(a,gold,s*.13,1.25,.285,.062,.086);
    }
    fan(a,0,2.46,1.51,.399);
    window(a,0,4.27,1.24,1.92);
    box(a,plinth,0,.041,.59,2.1,.19,1.09);
    box(a,trim,0,.155,.33,1.93,.129,.582);
  }
  for(const s of sides){
    const x=4.15*s;
    // The angled faces meet the central light of each projecting bay.
    const bay=group(front,x,0,.031);
    const contour=[[-2.08,.12],[-.89,-1.07],[.89,-1.07],[2.08,.12]];
    function bayCourse(color,y,height,scale=1){
      const shape=profile(bay,color,contour,y,height);
      shape.rotation.x=-pi/2;
      shape.position.set(0,y-height/2,0);
      shape.scale.set(scale,scale,1);
    }
    bayCourse(0xe4d9bd,2.99,6.08);
    for(const [y,h,c] of [[.16,.42,plinth],[3,.148,trim],[5.85,.21,chalk],[6.06,.146,plinth]])bayCourse(c,y,h,1.08);
    for(const n of [-1,0,1]){
      const f=group(bay,n*1.485,0,n?.475:1.07,n*pi/4);
      window(f,0,1.58,1.04,2.07);
      window(f,0,4.3,1.04,1.87);
    }
    window(rear,x,4.3,1.22,1.83);
    window(rear,x,1.5,1.19,1.55);
    fan(rear,x,2.343,1.22,.455);
    for(const n of sides)window(rear,x+n*1.212,1.5,.702,1.55);
    const side=group(g,s*6.867,0,-.55,s*pi/2);
    for(const n of [-1,0,1]){
      window(side,1.946*n,1.57,.96,2);
      window(side,1.946*n,4.23,.96,1.89);
    }
    tablet(front,['COURT','GARDEN'],s*1.468,1.79,.059,.84,.586);
  }

  // Mansard slopes are two stacked, hipped courses with a lead drip.
  function pitch(y,h,width,depth,step,color){
    const geometry=new THREE.BoxGeometry(width,h,depth), pos=geometry.attributes.position;
    for(let i=0;i<pos.count;i++)if(pos.getY(i)>0) {
      pos.setX(i,pos.getX(i)*(width-2*step)/width);
      pos.setZ(i,pos.getZ(i)*(depth-2*step)/depth);
    }
    geometry.computeVertexNormals();
    part(g,geometry,color,0,y+h/2,-.55);
  }
  pitch(5.9,1.76,13.99,6.9,.804,slate);
  pitch(7.637,.093,12.524,5.358,.05,lead);
  pitch(7.726,1.01,12.43,5.26,2.53,0x586271);
  for(const s of sides){
    chimney(g,5.334*s,-.55,8.52);
    for(const x of s<0?[-4.45,-2.235,0,2.235,4.45]:[-1.535,1.535]){
      const dormer=group(g,x,6.062,-.55+3.33*s,s<0?pi:0);
      profile(dormer,chalk,[[-.55,0],[.55,0],...arc(1.1,.396,.844).reverse()],-.59,1.18);
      archRim(dormer,1.08,.41,.862,.036,.102,[lead]);
      window(dormer,0,.49,.711,.689);
      fan(dormer,0,.861,.71,.246);
    }
  }
  return batchFacings(g);
}
