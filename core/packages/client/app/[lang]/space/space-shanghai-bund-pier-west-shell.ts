import { between, front, length, panel, planPoint, type Plan, type Point } from './space-shanghai-block';
import { at, boarding, lawn, lobby, pairs, park, rect, type West } from './space-shanghai-bund-pier-west-kit';

// Both the carpet and soffit stop at the real cut-outs. The hole over
// the escalators starts partway up, where the treads enter the gallery.
export const escalatorVoid = rect(4.89,12.38,-2.72,1.5);
export const terraceVoid = rect(-14.24,-9.02,-4.32,-2.02);

function apron(k: West) {
  const {ring, entrance} = k.hull, {g,m,slab,screen,lightbox,strut} = k;
  const a = ring[entrance], b = ring[entrance+1];
  const face = front(a,b);
  const [u,v] = k.local(-571.7,547.8);
  const end = Math.hypot(u-(a[0]+b[0])*.5,v-(a[1]+b[1])*.5);
  const toe = (n: number, out: number) => planPoint(face,n,out);
  const paving: Plan = [toe(-2.44,-.5),toe(2.44,-.5),toe(3.05,1.64),toe(2.15,end-.84),
    toe(1.45,end+.24),toe(-1.45,end+.24),toe(-2.15,end-.84),toe(-3.05,1.64)];
  slab(paving,park+.018,.228,m.paving);
  panel(g,face,[3.5,.031,1.37],[0,park+.03,.49],m.machinery);
  for (let i=0;i<16;i++) panel(g,face,[3.39,.01,.029],[0,park+.047,.086+i*.067],m.nickel);

  // Two sliding leaves park over the fixed sidelights. The middle
  // 2.4 m stays clear right up to the head track and the door sensor.
  const top=lobby+2.92;
  for (const sign of pairs) {
    const u = sign*1.61;
    screen(toe(1.27*sign,.03),toe(1.98*sign,.03),lobby,top);
    for (const x of [u-.361,u+.361]) panel(g,face,[.074,2.89,.11],[x,lobby+1.445,.098],m.satin);
    for (const y of [lobby+.062,top-.062,lobby+1.11]) {
      panel(g,face,[.69,.058,.069],[u,y,.092],m.nickel);
    }
    panel(g,face,[.052,.87,.056],[sign*1.357,lobby+1.16,.16],m.navy);
    panel(g,face,[.52,.045,.023],[u,lobby+1.34,.057],m.amber);
    panel(g,face,[.127,3.43,.15],[1.985*sign,lobby+1.71,.057],m.panels);
    for (const x of [1.225,2.04]) {
      strut(face(sign*x,5.134,-.072),face(sign*x,4.488,2.39),.04,m.satin);
      panel(g,face,[.09,.134,2.85],[sign*x,4.462,1.31],m.nickel);
    }
    const post = face(2.26*sign,park,2.28);
    k.disk([post[0],park+.36,post[2]],.131,.72,m.machinery,12);
    k.disk([post[0],park+.702,post[2]],.134,.065,m.lamp,12);
    k.disk([post[0],park+.766,post[2]],.141,.063,m.satin,12);
  }
  panel(g,face,[4.09,.29,.216],[0,top+.12,.052],m.satin);
  panel(g,face,[.37,.09,.076],[0,top+.134,.186],m.navy);
  panel(g,face,[4.01,.88,.24],[0,top+.73,.026],m.navy);
  panel(g,face,[4.27,.145,2.68],[0,4.572,1.37],m.pale);
  panel(g,face,[4.38,.151,.103],[0,4.561,2.696],m.satin);
  panel(g,face,[3.73,.024,.078],[0,4.491,2.57],m.led);
  lightbox(face,m.led,[-1.54,top+.729,.154],'1',.47,.657);
  lightbox(face,m.led,[.382,top+.825,.154],'上海港',1.368,.317);
  lightbox(face,m.led,[.382,top+.535,.154],'CRUISE TERMINAL',2.26,.122);
  const exit=front(b,a);
  panel(g,exit,[1.226,.354,.106],[0,top+.647,.172],m.jade);
  lightbox(exit,m.led,[0,top+.648,.232],'出口  EXIT',.953,.159);
}

function curtain(k: West) {
  const {m, hull:{ring,entrance,gate},screen,strut,bar} = k;
  for (let i=0;i<ring.length;i++) {
    const a = ring[i], b = ring[(i+1)%ring.length];
    const width = length(a,b);
    const joints = i===entrance ? 3 : i===gate ? 2 : 1;
    const outer = front(a,b);
    // A dark neoprene shadow joint under a narrower anodised pressure cap.
    strut(at(a,.13),at(a,lawn-.38),.106,m.seam);
    strut(outer(width/2,.17,.054),outer(width/2,lawn-.321,.054),.058,m.satin);
    for (let j=0; j<joints;j++) {
      const left = between(a,b,j/joints), right = between(a,b,(j+1)/joints);
      if (i!==entrance) screen(left,right,lobby+.19,boarding-.55,m.skin);
      if (i!==gate) screen(left,right,boarding+.087,lawn-.596,m.skin);
      if (j>0 && i===entrance) strut(at(left,boarding-.21),at(left,lawn-.414),.086,m.satin);
      if (j>0 && i===gate) strut(at(left,lobby),at(left,boarding-.32),.086,m.satin);
    }
    bar(a,b,boarding-.404,.714,.136,m.panels);
    bar(a,b,boarding-.172,.255,.154,m.satin);
    bar(a,b,boarding-.122,.049,.038,m.lamp,-.08);
    bar(a,b,lawn-.617,.521,.127,m.panels);
    bar(a,b,lawn-.533,.141,.169,m.satin);
    if (i!==entrance) {
      bar(a,b,.296,.577,.21,m.satin);
      bar(a,b,.485,.127,.038,m.machinery,-.112);
      bar(a,b,.485,.035,.043,m.nickel,-.129);
      strut(at(a,lobby+3.19),at(b,lobby+3.19),.078,m.truss,.062);
      strut(at(a,lobby+.936),at(b,lobby+.936),.041,m.satin,.038);
      strut(outer(-width/2,lobby+.548,-.12),outer(width/2,lobby+.548,-.12),.053,m.nickel,.053,6);
    } else {
      screen(a,b,4.27,boarding-.55,m.skin);
    }
    if (i!==gate) {
      bar(a,b,boarding+.076,.167,.153,m.panels);
      strut(at(a,lawn-1.55),at(b,lawn-1.55),.069,m.satin);
      strut(outer(-width/2,boarding+1.023,-.117),outer(width/2,boarding+1.023,-.117),.053,m.nickel,.053,6);
    }
  }
}

// The silver eyebrow projects over the quay side of the capsule.
// The inboard lip follows the actual glazing, so neither end floats.
function cornice(k: West) {
  const {m, hull: { ring }, lines, strut} = k;
  const outside = ring.map<Point>(([x,z]) => {
    const flare = Math.min(1,Math.max(0,(z+1.77)/5.71));
    return [1.032*x, z*1.087+.93*flare+.38*flare*flare];
  });
  const top = lawn-.153, base = top-.37;
  const tip = (i: number) => at(outside[i],top);
  for (let i=0;i<ring.length;i++) {
    const next=(i+1)%ring.length;
    const a=ring[i], b=ring[next], c=outside[next], d=outside[i];
    const fall = .042, width = length(a,b);
    lines(m.pale).quad(at(a,top+fall),at(b,top+fall),tip(next),tip(i),0,0,width,length(a,d));
    lines(m.ceiling).quad(at(a,base+fall),at(d,base),at(c,base),at(b,base+fall));
    lines(m.satin).quad(at(d,base),tip(i),tip(next),at(c,base));
    strut(at(d,base+.048),at(c,base+.048),.069,m.seam);
    // Set the diffuser in front of the shadow joint so it reads from
    // the water even at a shallow, upward angle.
    const outer=front(d,c), half=length(d,c)/2;
    strut(outer(-half,base+.051,.041),outer(half,base+.051,.041),.042,m.lamp,.086);
    strut(at(a,top+fall+.022),at(d,top+.024),.027,m.nickel);
    const l=between(a,d,.66), r=between(b,c,.66);
    strut(at(l,base-.007),at(r,base-.007),.05,m.satin);
    if (i%3===0 && length(a,d)>.72) {
      strut(at(a,base-.21),at(between(a,d,.779),base-.044),.146,m.satin,.114);
    }
    if (length(a,d)>.9) {
      strut(at(between(l,r,.08),base-.032),at(between(l,r,.92),base-.032),.035,m.lamp);
    }
  }
}

export function westShell(k: West) {
  const {m, hull: {ring}, slab, strut, disk} = k;
  slab(ring,lobby,.29,m.floor);
  slab(ring,boarding-.04,.315,m.ceiling,[escalatorVoid]);
  slab(ring,boarding,.047,m.floor,[escalatorVoid]);
  slab(ring,lawn-.098,.314,m.ceiling,[terraceVoid]);
  slab(ring,lawn,.108,m.grass,[terraceVoid]);
  apron(k);
  curtain(k);
  cornice(k);

  // Tubular supports behind the pressure caps carry the two slab edges.
  for (let i=1;i<ring.length;i+=3) {
    const [x,z] = ring[i];
    if (x>22 || Math.abs(x+3.64)<2.02 && z>1) continue;
    const u=x*.977, v=z*.929;
    strut([u,lobby,v],[u,lawn-.393,v],.193,m.satin,.193,8);
    for (const y of [lobby,boarding]) disk([u,y+.19,v],.128,.377,m.machinery,8);
  }
  for (const [x,z] of [[-10,.16],[.83,4.27],[16.91,-3.58]]) {
    for (const [bottom,top] of [[lobby,boarding-.35],[boarding,lawn-.39]]) {
      const joint=top-1.128;
      disk([x,(bottom+joint)/2,z],.221,joint-bottom,m.jade,14);
      disk([x,bottom+.11,z],.261,.22,m.nickel,14);
      disk([x,joint-.082,z],.241,.164,m.satin,14);
      for (const r of [-1,1]) {
        strut([x,joint-.074,z],[x+r*.944,top,z],.172,m.jade,.172,8);
        disk([x+r*.944,top-.048,z],.161,.119,m.truss,8);
      }
      strut([x-.511,joint+.565,z],[x+.511,joint+.565,z],.086,m.jade,.086,6);
    }
  }
}
