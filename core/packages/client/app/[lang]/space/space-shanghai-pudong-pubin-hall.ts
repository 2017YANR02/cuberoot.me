import { localFace, type Face, type Plan } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import { arc, both, door, floor, frontZ, level, mainRoof, pi, pill, seq, storey, well, type Pubin } from './space-shanghai-pudong-pubin-kit';

const x0=-7.39,x1=15.39,z0=-6.981,z1=frontZ-3.26;
const lintel=level(1)-.34;

// Each landing connects the returns on both sides of the atrium.
// The parts beyond the observed public hall are closed, not fitted out.
function shell(k:Pubin) {
  const {m,box,plate}=k;
  const ring:Plan=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  const ground:Plan=[[x0,z0],[x1,z0],[x1,z1],[8.761,z1],[8.761,23.357],[-.761,23.357],[-.761,z1],[x0,z1]];
  plate(m.path,ground,.135,floor-.081);
  const [u,w]=[(x0+x1)/2,x1-x0];
  // The floor grid receives the fixed contact weights at furniture bases.
  for(const [left,right,back,front,across,down] of [[x0,x1,z0,z1,27,36],[-.761,8.761,z1,23.357,10,4]]) {
    for(const i of seq(across))for (const j of seq(down)) {
      const a=left+(right-left)*i/across,b=left+(right-left)*(i+1)/across;
      const p=back+(front-back)*j/down,q=back+(front-back)*(j+1)/down;
      m.marble.quad([a,floor,q],[b,floor,q],[b,floor,p],[a,floor,p]);
    }
  }
  for(const i of [1,2,3])plate(m.white,ring,level(i)-.33,level(i),[well]);
  plate(m.white,ring,mainRoof-.801,mainRoof-.554,[well]);
  for(const x of [x0,x1]){
    box(m.white,x,floor+8.11,6.709,.268,16.67,z1-z0+.145);
    box(m.zinc,x+(x<0?.143:-.143),floor+.082,6.709,.065,.172,z1-z0);
  }
  box(m.light,u,8.536,z0,w,16.808,.245);
  for(const i of [0,1,2,3]) {
    const y=level(i);
    if(i===0) {
      for(const [a,b] of [[x0,-.73],[8.73,x1]]){
        box(m.white,(a+b)/2,y+1.864,z1,(b-a),3.736,.216);
        box(m.wood,(a+b)/2,y+.418,z1-.124,(b-a),.835,.102);
      }
    } else {
      box(m.white,u,y+1.91,z1,w,3.879,.232);
      box(m.maple,u,y+.546,z1-.146,w,1.08,.123);
    }
    for (const a of [x0,x1]) {
      const sign=a<0?-1:1;
      const f=localFace(a-sign*.137,0,sign*pi/2);
      for(const z of [4.479,14.798]) {
        const c=sign*z;
        box(m.maple,c,y+1.309,.068,2.372,2.617,.139,f);
        for(const d of both) {
          const v=c+d*.523;
          box(m.white,v,y+1.21,.154,1.031,2.42,.069,f);
          box(m.shadow,v,y+1.556,.191,.459,.808,.051,f);
          k.pane(m.glass,f,v-.199,v+.199,y+1.183,y+1.915,.231);
          box(m.zinc,c+.146*d,y+1.007,.216,.044,.346,.091,f);
          box(m.zinc,v,y+.134,.204,1.017,.206,.023,f);
        }
      }
      for(const [p,q] of [[.4,3.081],[5.78,13.48],[16.09,19.824]]) {
        const t=sign*(p+q)/2;
        box(m.maple,t,y+.813,.113,q-p,.115,.113,f);
        box(m.zinc,t,y+.69,.058,q-p,.022,.076,f);
      }
    }
    // Freestanding columns align on all floors. Above the atrium edge
    // the thin horizontal seams break the maple cladding into courses.
    for (const x of [-3.183,11.183])for(const z of [-3.92,8.363]) {
      const corner=z<0;
      k.drum(corner?m.white:m.wood,x,z,y-.103,y+storey-(i===3?.014:.21),.421,.421,16,true);
      for(const t of [.115,1.15,2.28,3.413]) k.drum(m.zinc,x,z,y+t-.036,y+t,.433,.433,16,true);
      if(i===0)k.contact(x,z,.445);
    }
  }
  // Split inner doorway lintel and join the automatic door header.
  box(m.light,4,4.152,20.39,9.41,.168,.094);
  for(const x of [-.681,8.681])box(m.zinc,x,2.356,20.251,.127,3.652,.243);
}

function lightBand(k:Pubin,x:number,z:number,r:number,a:number,b:number,base:number,width:number) {
  const {m,pie}=k;
  pie(m.wood,x,z,r,r+width,a,b,base-.108,base+.067,24);
  pie(m.glow,x,z,r+.035,r+width-.035,a,b,base-.138,base-.095,24);
  for(const i of seq(7)) {
    const t=a+(b-a)*(i+.5)/7;
    k.lights.push([x+(r+width*.5)*Math.cos(t),base-.158,z+(r+width*.5)*Math.sin(t)]);
  }
}

function bench(k:Pubin,x:number,z:number,r:number,a:number,b:number) {
  const {m,pie}=k;
  const cylinder=(finish:Members,start:number,end:number,lo:number,hi:number)=>
    pie(finish,x,z,start,end,a,b,floor+lo,floor+hi,16);
  cylinder(m.shadow,r-.334,r+.22,.095,.311);
  cylinder(m.plum,r-.389,r+.416,.172,.429);
  cylinder(m.plum,r-.357,r+.396,.423,.469);
  cylinder(m.leaf,r-.397,r-.209,.446,.957);
  cylinder(m.leaf,r-.371,r-.22,.946,1.016);
  for(const j of seq(6)) {
    const t=a+(b-a)*(j+.24)/5.48, u=x+(r+.264)*Math.cos(t),v=z+(r+.264)*Math.sin(t);
    k.drum(m.zinc,u,v,floor-.003,floor+.2,.032,.032,7);
    k.contact(u,v,.205);
  }
}

function waiting(k:Pubin,x:number,z:number,id:number) {
  const {m,drum,pie,box}=k;
  const y=lintel;
  drum(m.maple,x,z,floor-.03,y,.479,.479,24,true);
  for(const h of [.061,1.243,2.387,3.451])drum(m.grey,x,z,floor+h,floor+h+.019,.489,.489,24,true);
  const edge=1.83;
  drum(id?m.lime:m.wood,x,z,y-.087,y+.021,edge,edge,36);
  drum(m.gold,x,z,y-.126,y-.079,edge-.131,edge-.131,36);
  drum(id?m.leaf:m.maple,x,z,y-.15,y-.109,edge-.219,edge-.219,36);
  for(const i of seq(5))k.lamp(x+1.06*Math.cos(i*2*pi/5),y-.154,z+1.06*Math.sin(i*2*pi/5),.081);
  // Low split backs and deep curved seats leave an opening into the bay.
  bench(k,x,z,1.169,-.032,pi*.875);
  bench(k,x,z,1.169,pi*1.001,pi*1.806);
  drum(m.lime,x,z,floor,floor+.384,.823,.822,16);
  k.contact(x,z,1.468);
  pie(id?m.pool:m.leaf,x,z,1.804,2.034,.041,pi*1.938,floor+.002,floor+.008,32);
  if(!id){
    const f=localFace(x,z,pi*.305);
    box(m.shadow,0,3.366,.55,1.071,.613,.108,f);
    k.pane(m.pool,f,-.489,.489,3.102,3.63,.614);
    for(const j of seq(3))box(m.light,-.155,3.512-j*.074,.624,.467-j*.077,.021,.017,f);
    box(m.lime,.008,3.159,.626,.939,.086,.006,f);
    drum(m.zinc,x,z,3.48,3.72,.14,.09,12);
  }
}

function desktop(k:Pubin,f:Face) {
  const {m,box}=k;
  box(m.zinc,0,1.583,0,.297,.022,.186,f);
  box(m.shadow,0,1.712,0,.053,.267,.066,f);
  box(m.shadow,0,1.872,0,.509,.312,.054,f);
  k.pane(m.glass,f,-.228,.228,1.748,2.004,.032);
  box(m.zinc,0,1.581,-.214,.421,.022,.148,f);
  for(const i of seq(4))box(m.shadow,0,1.599,-.157-i*.035,.391,.016,.017,f);
}

function desk(k:Pubin) {
  const {m,plate,box}=k;
  const cx=-2.371,cz=10.614;
  const a=-.329,b=1.989;
  const countertop=(mat:Members,r:number,s:number,p:number,q:number)=>
    k.pie(mat,cx,cz,s,r,a,b,p,q,28);
  countertop(m.zinc,2.719,2.144,floor,floor+.163);
  countertop(m.wood,2.807,2.126,floor+.117,1.494);
  countertop(m.light,2.867,2.055,1.481,1.569);
  countertop(m.gold,2.814,2.18,1.394,1.428);
  countertop(m.maple,2.856,2.636,1.562,1.682);
  countertop(m.white,2.892,2.581,1.66,1.71);
  for(const i of seq(12)){
    const t=a+(b-a)*(i+.5)/12;
    const x=cx+Math.cos(t)*2.769,z=cz+Math.sin(t)*2.769;
    k.contact(x,z,.259);
    m.maple.strut([x+.036*Math.cos(t),.69,z+.036*Math.sin(t)],[x+.036*Math.cos(t),1.403,z+.036*Math.sin(t)],.018);
  }
  for(const t of [.036,.836,1.639]){
    const x=cx+2.353*Math.cos(t),z=cz+2.353*Math.sin(t);
    desktop(k,localFace(x,z,t-pi*.5));
    const stool=[cx+Math.cos(t)*1.68,cz+Math.sin(t)*1.68];
    k.drum(m.zinc,stool[0],stool[1],floor,floor+.046,.257,.257,12);
    k.drum(m.zinc,stool[0],stool[1],floor+.024,floor+.48,.044,.044,8);
    k.drum(m.plum,stool[0],stool[1],floor+.451,floor+.529,.276,.289,14);
  }
  const backdrop=localFace(-3.506,10.08,-.267*pi);
  box(m.maple,0,2.25,0,3.831,3.498,.252,backdrop);
  box(m.glow,0,2.596,.144,3.477,.836,.073,backdrop);
  box(m.white,0,2.596,.201,3.389,.754,.076,backdrop);
  k.sign(m.blue,backdrop,'Pubin',[0,2.65,.259],1.388,.276);
  k.sign(m.grey,backdrop,"Children's Hospital",[0,2.389,.245],1.738,.11,.016);
  const mat=[m.flag,m.pool,m.lime];
  for(const d of both)for(const j of seq(3)){
    const x=(.956+j*.156)*d;
    box(mat[j],x,2.672,.258,.115,.196+(2-j)*.064,.037,backdrop);
  }
  for(const j of seq(3)){
    const x=-1.893+j*.204;
    plate(j%2?m.pool:m.lime,pill(x,12.966,.181,.153,.024),1.572,1.576);
  }
  lightBand(k,cx,cz,2.139,-.575,2.097,lintel-.21,.658);
  k.pie(m.maple,cx,cz,2.093,2.872,-.602,2.122,lintel-.114,lintel+.038,22);
  k.pie(m.wood,cx,cz,2.896,3.286,-.616,2.13,lintel-.175,lintel+.031,28);
  for(const i of seq(5)){
    const t=-.488+i*.611;
    k.lamp(cx+3.086*Math.cos(t),lintel-.178,cz+3.086*Math.sin(t),.085);
  }
}

function ceiling(k:Pubin) {
  const {m,box}=k;
  lightBand(k,-1.886,10.947,5.83,-.139,2.412,lintel-.077,.184);
  lightBand(k,10.261,15.651,3.042,.026,2.437,lintel-.075,.171);
  for(const i of seq(8)) {
    const x=-5.891+i*2.818;
    for(const z of [9.635,14.181,18.985]){
      if(x>7&&Math.abs(z-14.181)<.51 || x<1&&z<13.8)continue;
      k.lamp(x,lintel,z,.098);
    }
  }
  for(const x of [4,9.197,-2.4]){
    box(m.zinc,x,lintel-.026,18.116,.832,.055,.43);
    for(const j of seq(5))box(m.shadow,x,lintel-.059,17.964+j*.079,.796,.021,.026);
  }
  for(const i of [0,1,2,3]){
    const y=level(i)+3.471;
    for(const x of [-5.411,13.411])for(const z of [-3.469,1.465,6.008]){
      k.drum(m.zinc,x,z,y+.144,y+(i===3?.572:.26),.17,.18,9,true);
      k.drum(m.glow,x,z,y+.112,y+.149,.14,.14,9);
    }
  }
}

export function hall(k:Pubin) {
  shell(k);
  desk(k);
  waiting(k,10.455,15.672,0);
  waiting(k,10.347,11.378,1);
  ceiling(k);
  const {m,box,plate}=k;
  // Low seat on the south side with two stools and a lacquered low table.
  plate(m.plum,pill(-5.042,17.947,2.591,1.052,.364),floor+.079,floor+.428);
  plate(m.leaf,pill(-5.042,18.238,2.547,.376,.163),floor+.297,floor+1.018);
  for(const d of both){
    k.drum(m.plum,-5.053+d*1.218,16.214,floor,floor+.396,.336,.367,16);
    box(m.grey,-5.042+d, floor+.064,17.939,.103,.138,.873);
  }
  k.drum(m.zinc,-5.052,16.668,floor,1.057,.166,.123,12);
  k.drum(m.white,-5.052,16.668,1.049,1.118,.609,.609,20);
  // The first floor directory is a physical hanging panel. Keep its
  // floor number and neutral pictograms, with no unverified wayfinding.
  const x=7.087,z=9.716;
  for(const d of both)m.zinc.strut([x+d*.981,3.766,z],[x+d*.981,lintel,z],.022);
  box(m.shadow,x,3.538,z,2.521,.55,.113);
  const face=localFace(x,z+.062,0);
  k.sign(m.white,face,'1F',[-.882,3.531,.002],.42,.293);
  for(const i of seq(3))box(m.light,.233,3.683-i*.139,.002,1.332-.143*i,.049,.02,face);
  // Potted palm at the foot of the escalators, away from the main aisle.
  k.drum(m.white,7.296,5.029,floor,1.015,.266,.382,16);
  k.drum(m.shadow,7.296,5.029,1.012,1.029,.341,.341,16);
  for(const j of seq(11)){
    const f=localFace(7.296,5.029,j*2.399);
    const p=f(0,1.022), q=f(0,2.047+.221*Math.sin(j),.52), tip=f(0,1.816+.282*Math.cos(j),1.077);
    m.green.strut(p,q,.033);
    for (const side of both) {
      const v=f(side*.174,1.983+.209*Math.sin(j),.732);
      const mat=j%2?m.green:m.lime;
      mat.triangle(p,q,v);mat.triangle(q,tip,v);
    }
  }
  // Circular floor inlays in the broad arrival lane.
  const trace=arc(door,4.3,12.313,.846,2.222,32);
  for(const [i,p] of trace.slice(1).entries()){
    const q=trace[i];
    m.zinc.strut([p[0],floor+.002,p[1]],[q[0],floor+.002,q[1]],.031,4,.006);
  }
}
