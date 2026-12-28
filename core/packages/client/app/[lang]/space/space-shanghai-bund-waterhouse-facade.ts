import { type Members } from './space-shanghai-tower-members';
import {
  across, corner, cx, east, end, fourth, front, grade, pair, pi,
  radius, round, second, southRoof, terrace, third, turn, type Face, type Hotel, type Opening, type Plan,
} from './space-shanghai-bund-waterhouse-kit';

// The south and east elevations have different storey heights. The common
// dark return at the door and the pale, projecting balcony stitch them together.
function street(k:Hotel) {
  const {m,wall,box,pane,drum,scar,sign}=k;
  const cuts:Opening[]=[
    [.66,3.58,grade+.21,3.04,m.clear,2],[4.33,5.68,2.02,2.96,m.clear],
    [7.2,16.24,grade+.16,3.08,m.clear,4],[16.74,19.22,grade,3.09],
    [20.24,21.36,1.13,2.69,m.clear],
  ];
  [2.12,5.38,8.61,11.93,15.16,18.41,20.89].forEach((x,i)=>{
    const w=i===6?.46:.647;
    cuts.push([x-w,x+w,5.58,7.13,i===2||i===5?m.room:m.shadow]);
  });
  wall(front,0,22.35,grade,southRoof,.33,m.render,cuts,m.lime);
  wall(front,22.35,30.62,grade,fourth,.33,m.render,[
    [23.18,23.78,2.96,3.53,m.shadow],[25.49,28.57,grade,3.12],
    [29.16,30.06,1.85,2.68,m.walnut],[25.56,28.59,7.96,8.8,m.clear,6],
  ],m.lime);
  for(let i=0;i<4;i++){
    const x=8.33+i*2.26;
    box(m.iron,x,2.84,-.18,2.24,.029,.061);
    box(m.soot,x,.335,.046,2.235,.095,.163);
  }
  // Two folded screens leave an unobstructed restaurant entrance.
  for(const s of pair) {
    const f=across(17.98+1.19*s,0,s*1.417);
    box(m.iron,.55*s,1.65,0,1.1,2.82,.067,f);
    for(let j=0;j<9;j++) box(m.walnut,(.072+.12*j)*s,1.65,.044,.111,2.77,.032,f);
    box(m.bronze,.957*s,1.39,.088,.024,.441,.043,f);
  }
  box(m.soot,11.16,8.232,.024,22.27,.167,.18);
  box(m.lime,10.7,7.691,.033,20.98,.055,.092);
  pane(m.soot,front,1.02,19.35,4.39,4.465,.008);
  pane(m.lime,front,2.1,13.86,4.47,4.522,.008);
  // Door cladding is a folded U of weathered steel below the narrow clerestory.
  for(const x of [25.244,28.812]) box(m.rust,x,2.873,.043,.51,5.266,.179);
  for(let j=0;j<6;j++) {
    const x=24.996+(j+.5)*.681;
    box(j%3===1?m.oxide:m.rust,x,4.316,.044,.672,2.403,.18);
    for(let i=0;i<2;i++) pane(m.seam,front,x-.231+.411*i,x-.211+.411*i,4.51-i*.64,5.497,.143);
  }
  box(m.seam,27.035,5.64,1.106,4.115,.29,2.32);
  box(m.rust,27.035,5.64,2.288,4.115,.259,.043);
  for(const x of [25.69,27.035,28.38]){
    drum(m.iron,x,5.473,1.28,.137,.057);
    drum(m.lamp,x,5.437,1.28,.082,.019);
  }
  // The leaf slides to the right behind the jamb as seen from the lane.
  box(m.seam,28.64,1.644,-.186,2.776,2.824,.088);
  for(let j=0;j<9;j++) box(m.walnut,27.408+.308*j,1.65,-.115,.295,2.79,.057);
  box(m.bronze,27.364,1.41,-.034,.036,.765,.065);
  for(const x of [25.51,28.55]) box(m.iron,x,1.672,-.137,.08,2.875,.312);
  box(m.iron,27.03,3.117,-.061,3.2,.104,.407);
  box(m.seam,29.6,2.214,.036,1.02,.751,.084);
  sign(m.bronze,front,'THE WATERHOUSE',[29.6,2.351,.081],.884,.062);
  // A restrained set of brass strips recalls the house stationery.
  for(let j=0;j<18;j++) box(m.bronze,29.207+.046*j,2.129,.083,.006+.005*(j%3),.21+(j%4)*.019,.01);
  box(m.soot,23.66,.522,.38,2.255,.172,.584);
  for(const x of [22.72,24.61]) box(m.iron,x,.346,.38,.116,.255,.447);
  for(let i=0;i<36;i++) {
    const x=.29+29.98*((i*.613)%1), y=3.26+(i%4)*.229;
    if (x>24.84 && x<29.31) continue;
    scar(i%3?m.soot:m.lime,front,x,y,.012+.002*(i%5),.18+.148*(i%6),.071+.21*(i%3),10);
  }
  for(const [x,y,w,h] of [[.3,2.03,.38,1.87],[3.93,.81,.53,.75],[6.51,1.71,.72,2.73],
    [10.5,5.89,1.12,1.08],[19.1,4.8,2.31,.53],[24.64,1.41,.61,2.14],
    [23.24,5.75,1.33,.88],[24.22,8.48,1.74,.68],[28.2,6.67,2.21,1.21]]) {
    scar(m.lime,front,x,y,.013,w,h,19);
    scar(m.soot,front,x+.058,y-.083,.016,w*.54,h*.6,11);
  }
  for(const x of [.28,21.96,30.27]) {
    box(m.iron,x,4.25,.094,.071,7.97,.084);
    for(let j=0;j<4;j++) box(m.soot,x,.923+2.24*j,.093,.157,.064,.188);
  }
}

function river(k:Hotel) {
  const {m,wall,box,scar,pane}=k;
  wall(front,30.62,cx,grade,fourth,.327,m.render,[
    [31.62,32.56,grade,2.44,m.iron],[33.24,34.71,grade+.42,2.24,m.shadow],
    [31.36,32.32,second+.7,second+2.65,m.shadow],[33.08,34.76,second+.04,second+2.72,m.clear],
    [31.42,32.34,third+.69,third+2.41,m.shadow],[33.36,34.42,third+.82,third+2.31,m.room],
  ],m.plaster);
  const eastCuts:Opening[]=[
    [.62,1.78,.73,2.34,m.shadow],[3.46,9.04,grade+.116,3.11,m.clear,2],
    [14.25,15.36,grade,2.84,m.seam],
  ];
  const bays=[1.135,4.186,7.388,10.645,13.778];
  bays.forEach((x,i)=>{
    const w=i===0?.788:i===4?.841:1.023;
    eastCuts.push([x-w,x+w,second+.056,second+2.64,i<2?m.clear:i===2?m.room:m.shadow,2]);
    eastCuts.push([x-w,x+w,third+.793,third+2.295,i===1||i===4?m.room:m.shadow,2]);
    box(m.soot,x,third+.587,.031,w*2+.113,.092,.139,east);
  });
  wall(east,0,end,grade,fourth,.326,m.render,eastCuts,m.plaster);
  for(const x of [2.58,5.821,9.06,12.285,15.468]){
    box(m.soot,x,6.805,.099,.331,7.024,.25,east);
    box(m.render,x,7.06,.244,.276,6.434,.054,east);
    for(const y of [3.992,6.99,9.85]) box(m.lime,x,y,.255,.327,.132,.093,east);
    scar(m.infill,east,x-.338,6.75,.017,.313,1.294);
  }
  for(let j=0;j<24;j++) {
    const x=.4+(j*5.801)%14.96;
    scar(j%3?m.infill:m.lime,east,x,6.61+(j%4)*.194,.01+.002*(j%5),.38+(j%3)*.227,.364+(j%2)*.114,11);
  }
  // Shallow segmental window bays occupy the actual curve. Each reveal
  // receives a chord instead of projecting a flat pane through the corner.
  const offsets=[0,.112,.329,.437,.558,.719,1.021,1.097,1.196,1.31,1.561,1.66,turn];
  for(let i=1;i<offsets.length;i++){
    const a=offsets[i-1], b=offsets[i], f=across(...round(a),-(a+b)/2);
    const w=radius*2*Math.sin((b-a)/2);
    const apertures:Opening[]=[];
    if([2,6,10].includes(i)){
      apertures.push([.025,w-.025,second+.062,second+2.591,i===10?undefined:m.clear]);
      apertures.push([.027,w-.027,third+.76,third+2.322,i===6?m.shadow:m.room]);
      apertures.push([.042,w-.042,grade+.19,grade+2.111,i===6?m.seam:m.shadow]);
      if(i===10) {
        for(const x of [.02,w-.02]) box(m.iron,x,second+1.314,-.152,.041,2.52,.136,f);
        box(m.iron,w/2,second+2.598,-.151,w,.051,.154,f);
      }
    } else if(w>.43) {
      scar(i%2?m.soot:m.infill,f,w/2,6.65+.039*i,.009,w*(.82-.026*i),.127+.364*(i%4),17);
      if(i%3!==0)scar(i===7?m.lime:m.infill,f,w*.515,1.463+.116*i,.01,w*.87,.918+.332*(i%4),17);
    }
    wall(f,0,w,grade,fourth,.316,m.render,apertures,m.plaster);
  }
  // The curved parapet is a balcony at the second level only. Mitred returns
  // enclose its walkable surface even at the tapered northern end.
  const ring=(d:number):Plan=>{
    const n=east(end+.045,0,d);
    return [[31.25,d],...corner(d),[n[0],n[2]]];
  };
  const band=(a:Members,d:number,w:number,y:number,h:number)=>{
    k.slab(a,[...ring(d),...ring(d-w).reverse()],y,h);
  };
  band(m.lime,1.13,1.182,second+.009,.265);
  band(m.lime,1.132,.162,second+.892,.891);
  band(m.soot,1.153,.207,second+.94,.071);
  band(m.iron,1.049,.04,second+1.097,.041);
  for(const a of [0,.45,.93,1.45,turn]) {
    const [x,z]=round(a,1.026);
    box(m.iron,x,second+1,z,.03,.143,.03);
  }
  for(const x of [2.559,5.821,9.06,12.285,15.48])
    box(m.iron,x,second+1.004,1.022,.035,.155,.035,east);
  box(m.lime,31.321,second+.455,.544,.142,.925,1.103);
  box(m.lime,end-.031,second+.46,.552,.151,.923,1.116,east);
  for(let j=0;j<27;j++) {
    const x=.33+15*((j*.577)%1);
    scar(j%4===0?m.infill:m.render,east,x,second+.161+(j%5)*.129,1.145+(j%4)*.002,.23+(j%3)*.181,.138+(j%2)*.207,15);
  }
  for(let j=0;j<5;j++) {
    const a=.181+j*.336, f=across(...round(a,1.148),-a);
    scar(m.render,f,0,second+.312+.168*(j%3),.006,.43+.159*(j%4),.271+.097*j,19);
  }
  band(m.soot,.174,.233,fourth-.08,.232);
  band(m.lime,.211,.266,fourth-.022,.078);
  box(m.soot,30.948,fourth-.167,.053,.651,.191,.217);
  for(const y of [second-.392,third-.256,third+.38]){
    const c=corner(.018);
    for(let i=1;i<c.length;i++){
      const [x,z]=c[i-1], [u,v]=c[i];
      m.soot.quad([x,y,z],[u,y,v],[u,y+.036,v],[x,y+.036,z]);
    }
    pane(m.soot,east,.02,end-.02,y,y+.036,.013);
  }
}

// Folded horizontal plates are darker along the hems. Their return faces
// cast real shadows into the paired skyline openings on the fourth storey.
export function folded(k:Hotel,f:Face,left:number,right:number,b:number,t:number,inside?:Members){
  const {m,box,pane}=k;
  const n=Math.max(1,Math.round((t-b)/.543)), pitch=(t-b)/n;
  for(let i=0;i<n;i++){
    const y=b+pitch*i, q=i===n-1?t:y+pitch;
    pane(i%7===3?m.oxide:m.rust,f,left,right,y,q,.006);
    box(m.seam,(left+right)/2,q-.027,.021,right-left,.029,.059,f);
    if(i%3===0 && right-left>1.1) {
      for(let j=0;j<(right-left)/1.13;j++) {
        const x=left+.14+(right-left-.32)*((j*.674+i*.341)%1);
        m.seam.triangle(f(x-.015,q-.041,.011),f(x+.003,y+.106,.011),f(x+.014,q-.04,.011));
      }
    }
  }
  pane(inside??m.rust,f,right,left,b,t,-.211);
}

function fourthFloor(k:Hotel) {
  const {m,box,pane,wall}=k;
  const lip=terrace+1.162, crown=terrace+2.882;
  folded(k,front,22.35,cx,fourth,lip,m.plaster);
  const frame=across(22.35,-9.28,pi/2);
  folded(k,frame,0,9.28,southRoof,lip,m.plaster);
  // The two window towers run above the parapet. At deck level, clear glass
  // above the low steel sill frames the original line of sight to Pudong.
  const fins:[[number,number],[number,number]]=[[.318,2.709],[3.568,5.978]];
  let u=0;
  for(const [a,b] of fins) {
    folded(k,east,u,a,fourth,lip,m.plaster);
    const center=(a+b)/2;
    box(m.rust,center,fourth+.113,.145,b-a,.233,.52,east);
    for(const x of [a+.121,b-.121]) {
      box(m.seam,x,(fourth+crown)/2,.131,.246,crown-fourth,.681,east);
      box(m.rust,x,(fourth+crown)/2,.488,.221,crown-fourth-.014,.055,east);
    }
    box(m.rust,center,crown-.139,.143,b-a,.278,.803,east);
    box(m.iron,center,crown-.31,.183,b-a-.39,.081,.36,east);
    pane(m.clear,east,a+.211,b-.211,fourth+.197,crown-.305,.136);
    for(const h of [fourth+.222,terrace-.07,terrace+1.04])
      box(m.iron,center,h,.145,b-a-.356,.061,.091,east);
    box(m.rust,center,terrace+.249,.022,b-a-.39,.632,.16,east);
    u=b;
  }
  folded(k,east,u,end,fourth,lip,m.plaster);
  folded(k,east,end-3.24,end,lip,crown,m.rust);
  box(m.rust,end-1.62,crown-.011,-.124,3.314,.051,.342,east);
  for (const x of [end-3.24,end]) box(m.rust,x,(lip+crown)/2,-1.03,.136,crown-lip,2.12,east);
  box(m.seam,end-1.63,crown-.026,-1.079,3.42,.092,2.21,east);
  box(m.rust,end-1.63,lip+.826,-2.03,3.28,1.68,.14,east);
  // Close the curve in concentric courses, all sharing the same seam angles.
  const outer=corner(.008), inner=corner(-.211);
  for(let i=1;i<outer.length;i++){
    const p=outer[i-1],q=outer[i],v=inner[i-1],w=inner[i];
    m.rust.quad([v[0],fourth,v[1]],[v[0],lip,v[1]],[w[0],lip,w[1]],[w[0],fourth,w[1]]);
    m.rust.quad([p[0],lip,p[1]],[q[0],lip,q[1]],[w[0],lip,w[1]],[v[0],lip,v[1]]);
    for(let j=0;j<10;j++) {
      const b=fourth+j*(lip-fourth)/10, t=fourth+(j+1)*(lip-fourth)/10;
      (j%7===3?m.oxide:m.rust).quad([p[0],b,p[1]],[q[0],b,q[1]],[q[0],t,q[1]],[p[0],t,p[1]]);
    }
  }
  for(let j=1;j<=10;j++){
    const y=fourth+j*(lip-fourth)/10-.026;
    m.seam.chain(corner(.032).map(([x,z])=>[x,y,z]),.031);
  }
  box(m.rust,28.732,lip-.018,-.091,12.844,.074,.317);
  box(m.rust,22.443,lip-.018,-4.64,.281,.073,9.282);
  box(m.rust,(end+5.98)*.5,lip-.015,-.091,end-5.926,.073,.331,east);
  // Dark bridge and the original narrow roof-level openings on the street.
  wall(across(0,0,pi/2),-7.16,0,grade,southRoof,.24,m.render,[[ -5.82,-4.53,5.29,6.81,m.shadow ]],m.lime);
  box(m.soot,.107,southRoof+.48,-3.49,.219,.962,6.97);
  box(m.soot,3.092,southRoof+.478,-.089,6.186,.954,.183);
  for(const x of [2.11,5.194]) box(m.shadow,x,southRoof+.451,.008,1.122,.496,.052);
  folded(k,front,6.185,22.35,southRoof,southRoof+1.33,m.rust);
  box(m.rust,14.26,southRoof+1.33,-.09,16.257,.057,.303);
  box(m.seam,22.455,lip-.01,-9.27,.296,.073,.147);
}

export function historicFacade(k:Hotel) {
  street(k); river(k); fourthFloor(k);
}
