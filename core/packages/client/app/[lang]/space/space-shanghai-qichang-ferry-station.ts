import {localFace,panel,type Face,type Plan} from './space-shanghai-block';
import {gallery,half,length,rect,roof,sides,street,type Terminal} from './space-shanghai-qichang-ferry-kit';
import type {Vec3} from './space-state';
import {crown,portSign} from './space-shanghai-qichang-ferry-signs';

/** Recessed bronze-green glass stacks on the Dongfang Road elevation.
 * The dark spandrel is continuous across the floor edge. */
function glazed(k:Terminal,f:Face,x:number,w:number,rows:number[],count:number,casements=false) {
  const {g,m,batch,bar}=k;
  const bottom=rows[0],top=rows[rows.length-1],h=top-bottom;
  const dx=w/count;
  panel(g,f,[w+.115,h+.095,.171],[x,bottom+h/2,-.153],m.dark);
  for(let i=0;i<=count;i++) {
    const a=x-w/2+dx*i;
    panel(g,f,[i===0||i===count?.067:.041,h+.075,.131],[a,bottom+h/2,-.022],m.iron);
    if(i===count)continue;
    for(let j=0;j<rows.length-1;j++){
      const lo=rows[j],hi=rows[j+1],dh=hi-lo,mid=a+dx/2;
      const block=rows.length===6&&j===2;
      const tip=casements&&!block&&j===0&&i%3===1;
      const q=tip?.144:0;
      panel(g,f,[dx-.022,dh-.013,.023],[mid,(lo+hi)/2,-.059],block?m.dark:(i+j)%4===2?m.iron:m.teal);
      if(block)continue;
      batch(m.sheen).quad(f(a+.017,lo+.018,q),f(a+dx-.017,lo+.018,q),f(a+dx-.017,hi-.018),f(a+.017,hi-.018));
      if(tip){
        for(const t of [a+.018,a+dx-.018])bar(m.dark,f(t,lo,q),f(t,hi),.029);
        bar(m.dark,f(a+.017,lo,q),f(a+dx-.017,lo,q),.035);
      }
      if(j===3&&count>4&&(i===2||i===count-3)){
        for(const t of [-.31,0,.31])panel(g,f,[.212,dh-.072,.018],[mid+t*dx,(lo+hi)/2,-.03],m.wall);
      }
    }
  }
  for(const y of rows)panel(g,f,[w+.053,.052,.139],[x,y,-.016],m.dark);
  panel(g,f,[w+.202,.071,.262],[x,bottom-.055,-.036],m.steel);
  panel(g,f,[w+.163,.058,.21],[x,top+.051,-.044],m.zinc);
}

function roundedWing(x0:number,x1:number,z0:number,z1:number,r:number,left:boolean,right:boolean):Plan{
  const plan:Plan=[[x0,z0],[x1,z0]];
  if(right){
    for(let i=0;i<=9;i++)plan.push([x1-r+r*Math.cos(i*Math.PI/18),z1-r+r*Math.sin(i*Math.PI/18)]);
  }else plan.push([x1,z1]);
  if(left){
    for(let i=0;i<=9;i++)plan.push([x0+r-r*Math.sin(i*Math.PI/18),z1-r+r*Math.cos(i*Math.PI/18)]);
  }else plan.push([x0,z1]);
  return plan;
}

function offices(k:Terminal){
  const {m,slab,box,solid,bar}=k;
  const front=localFace(0,22.847,0);
  const levels=[5.024,5.89,7.164,7.932,10.021,10.899];
  // The front headhouse is higher than the river-side extension. Its two
  // returned end bays flank a wider centre curtain wall with tilted lights.
  solid(m.render,-7.36,7.36,gallery,roof,5.803,22.631);
  for(const [x,w,c] of [[-5.968,2.218,3],[0,5.91,7],[5.968,2.218,3]])glazed(k,front,x,w,levels,c,true);
  for(const x of [-3.911,3.911]){
    box(m.render,x,8.018,22.715,1.786,6.127,.204);
    box(m.zinc,x,8.134,22.825,1.756,.024,.04);
    for(const s of sides)box(m.enamel,x+s*.856,8.081,22.827,.041,5.864,.056);
  }
  for(const s of sides){
    box(m.render,s*7.25,7.881,22.71,.261,6.28,.226);
    box(m.enamel,s*7.35,7.876,22.829,.095,6.28,.058);
    const f=localFace(s*7.498,12.176,-s*Math.PI/2);
    for(let j=0;j<4;j++)glazed(k,f,s*(4.64-2.88*j),1.74,[8.522,9.705,10.372],2);
  }
  for(const [y,w,d,h] of [[11.012,14.807,17.086,.112],[11.193,14.928,17.25,.118],[11.332,15.174,17.405,.113]]){
    box(m.enamel,0,y,14.319,w,h,d);
  }
  box(m.roof,0,roof+.055,14.293,14.468,.081,16.517);
  for(const s of sides){
    box(m.render,s*7.273,roof+.176,14.231,.173,.33,16.944);
    box(m.zinc,s*7.277,roof+.343,14.23,.215,.037,16.99);
    box(m.render,0,roof+.17,14.29+s*8.429,14.468,.321,.19);
    box(m.zinc,0,roof+.342,14.29+s*8.429,14.451,.042,.231);
  }
  // The stair return steps down towards the eastern annex. Retain the
  // rounded western corner and thin paired cornices visible from the street.
  for(const s of sides){
    const west=s<0,top=west?10.82:8.259;
    const outline=(d:number)=>roundedWing(west?-10.642-d:7.36,west?-7.36:10.649+d,5.508-d,21.883+d,1.93+d,west,!west);
    slab(m.render,outline(0),top,top-gallery-.012);
    slab(m.roof,outline(-.102),top+.024,.031);
    for(const y of [7.715,top-.183,top]){
      slab(m.enamel,outline(.089),y,.089);
      slab(m.zinc,outline(.101),y-.109,.021);
    }
    const f=localFace(s*10.799,12.8,-s*Math.PI/2);
    for(const l of west?[5.176,8.307]:[5.176]){
      for(let i=0;i<4;i++)glazed(k,f,s*(5.204-3.272*i),1.896,[l,l+1.332,l+1.821],2,true);
      const end=localFace(0,22.027,0);
      glazed(k,end,s*8.126,1.056,[l,l+1.356,l+1.829],2);
    }
    const drain=s*10.697;
    bar(m.zinc,[drain,.454,18.239],[drain,top,18.239],.119,.119,8);
    for(let i=0;i<5;i++)box(m.iron,drain,1.074+i*1.586,18.239,.158,.044,.155);
  }
  // The old waiting gallery has a third storey projecting over it. Its
  // northern face has one wide window and two lower flanking windows.
  const north=localFace(0,.024,Math.PI);
  solid(m.render,-8.043,8.043,7.496,11.328,.207,5.811);
  box(m.render,0,7.362,.288,15.993,.599,.459);
  box(m.enamel,0,7.084,.27,15.961,.081,.437);
  box(m.roof,0,11.34,2.937,15.897,.05,5.33);
  box(m.enamel,0,11.375,.176,16.201,.158,.33);
  box(m.zinc,0,11.477,.173,16.267,.052,.4);
  glazed(k,north,0,6.087,[8.843,10.298,10.911],8);
  box(m.iron,0,11.112,-.206,9.292,.133,.681);
  for(let i=-17;i<=17;i++)box(m.zinc,i*.258,11.188,-.203,.052,.044,.686);
  for(const s of sides){
    const a=s*6.206;
    glazed(k,north,a,1.887,[8.361,10.27,10.785],3);
    box(m.enamel,a,8.277,.084,2.093,.107,.339);
    box(m.enamel,s*4.74,9.816,.134,.078,3.143,.211);
    box(m.render,s*7.492,(gallery+7.154)/2,.432,.794,7.154-gallery,.727);
    box(m.enamel,s*7.491,gallery+.066,.429,.823,.135,.753);
    const outline=(grow:number)=>roundedWing(s<0?-half-grow:7.964,s<0?-7.964:half+grow,-5.67,-.137+grow,2.315+grow,s<0,s>0).map(([x,z]):[number,number]=>[x,-z]);
    slab(m.render,outline(-.058),10.174,3.115);
    slab(m.roof,outline(.024),10.206,.085);
    for(const h of [7.577,8.401,10.221])slab(m.enamel,outline(.082),h,.119);
    const x=s*9.691;
    for(const z of [.991,3.313])bar(m.iron,[x,9.914,z],[x,10.798,z+.911],.042);
    box(m.zinc,x,10.247,3.54,1.414,.074,2.8);
    bar(m.iron,[s*7.773,7.643,.11],[s*7.773,7.645,-.237],.089);
    box(m.iron,s*7.773,7.689,-.257,.313,.307,.286);
    box(m.ochre,s*7.773,7.673,-.407,.241,.214,.027);
    bar(m.zinc,[s*7.731,gallery+.079,.038],[s*7.731,7.36,.038],.058);
    // East and west picture windows stand beyond the end of the wave lining.
    const y=gallery+1.417;
    box(m.render,s*8.522,y,5.453,4.591,2.883,.23);
    glazed(k,localFace(0,5.188,Math.PI),s*8.533,1.791,[5.359,5.918,7.127],3);
  }
  crown(k);
}

function streetFront(k:Terminal){
  const {m,slab,box,bar,solid}=k;
  const lip=(d:number)=>roundedWing(-10.613-d,7.858+d,21.229,length+d,1.916+d,true,true);
  slab(m.render,lip(.089),4.905,1.537);
  slab(m.enamel,lip(.117),5.069,.174);
  slab(m.zinc,lip(.14),4.835,.04);
  slab(m.enamel,lip(.126),5.191,.072);
  slab(m.roof,lip(-.127),5.135,.056);
  slab(m.enamel,lip(.11),3.385,.078);
  portSign(k);
  solid(m.render,4.391,6.714,street,3.375,17.948,23.767);
  solid(m.render,-6.702,-5.873,street,3.375,18.862,23.744);
  for(const x of [-5.944,4.455])box(m.wall,x,.848,23.752,.121,1.076,.027);
  // Small right-side access under a separate blind. No guessed shop name.
  solid(m.render,6.731,10.669,street,3.827,17.402,22.099);
  for(let i=0;i<16;i++)box(m.zinc,8.871,.438+.158*i,22.108,3.371,.117,.037);
  for(const x of [7.135,10.627])box(m.enamel,x,1.723,22.226,.152,2.907,.246);
  box(m.navy,8.987,3.354,23.184,3.949,.867,2.281);
  box(m.ochre,8.989,2.976,24.334,3.945,.075,.073);
  for(const x of [7.432,10.461]){
    bar(m.iron,[x,2.937,24.126],[x,2.585,22.178],.057);
    box(m.warm,x,2.914,23.847,.981,.03,.066);
  }
  for(const x of [-6.091,4.478]){
    bar(m.iron,[x,4.78,23.984],[x,5.027,24.593],.041);
    box(m.iron,x,5.006,24.646,.435,.059,.224);
    box(m.warm,x,4.973,24.651,.378,.019,.19);
  }
}

function forecourt(k:Terminal) {
  const {m,batch,bar}=k;
  const a=-10.77,b=11.495;
  // Intersect the skewed front of the site with the north kerb of the
  // two 8 m segments meeting at [1513.1,794.6] on way 457547879.
  const edge=(x:number)=>{
    const s=x< -1.81?1.5/9.7:5.6/31.7,t=x/(2*half);
    const dz=37.8+s*(1.95+x)-4*Math.hypot(1,s)+.4*t;
    return (dz+.049)/(1+(.1*t-s*(.35+.1*t))/length);
  };
  // Leave a level pavement along the kerb. A continuous downhill slope
  // all the way to the asphalt would omit a standing area at the junction.
  const landing=.881;
  const top=(x:number,t:number,dy=0):Vec3=>[x,street+(.026-street)*Math.min(1,t/landing)+dy,length+(edge(x)-length)*t];
  const deck=batch(m.roof),line=batch(m.stone);
  const marks=[a,-6.246,-2.492,-1.813,1.739,5.331,8.748,b];
  for(let i=1;i<marks.length;i++){
    const l=marks[i-1],r=marks[i];
    deck.quad(top(l,0),top(l,landing),top(r,landing),top(r,0));
    line.quad(top(l,landing),top(l,1),top(r,1),top(r,landing));
    const p=top(l,1),q=top(r,1);
    line.quad([p[0],-.174,p[2]],[q[0],-.174,q[2]],q,p);
  }
  for(const [x,t] of [[a,1],[b,-1]]) {
    for(const [f,g] of [[0,landing],[landing,1]]){
      const p=top(x,f),q=top(x,g);
      if(t>0)deck.quad(q,p,[x,-.25,p[2]],[x,-.25,q[2]]);
      else deck.quad(p,q,[x,-.25,q[2]],[x,-.25,p[2]]);
    }
    const u=x+t*.257,n=Math.ceil((edge(x)-length)/1.531);
    for(let i=0;i<n;i++){
      const lo=landing*(i+.009)/n,hi=landing*(i+.988)/n;
      bar(m.stone,top(u,lo,.046),top(u,hi,.046),.471,.128);
      bar(m.wall,top(u,hi,.029),top(u,hi+.021*landing/n,.029),.459,.089);
    }
    const v=x+t*.644;
    for(const h of [.337,.801]){
      bar(m.iron,top(v,h-.026,.003),top(v,h+.026,.003),.293,.011);
      for(let j=-4;j<=4;j++){
        const f=h+.0056*j;
        bar(m.zinc,top(v-.126,f,.011),top(v+.126,f,.011),.023,.008);
      }
    }
  }
}

function walls(k:Terminal){
  const {box,solid,slab,m}=k;
  slab(m.floor,rect(-half,half,0,length),street,.621);
  slab(m.render,rect(-half,half,0,length),gallery-.059,.347);
  // Offices set behind the ticket desk and return passage, leaving an
  // uninterrupted waiting room on the axis of the mapped ferry path.
  for(const s of sides){
    const a=s*10.742;
    box(m.render,a,2.185,10.58,.216,3.84,21.155);
    box(m.wall,a-s*.115,.739,9.831,.043,.932,19.642);
    const f=localFace(a+s*.21,9,-s*Math.PI/2);
    for(const u of [-5.726,-2.079,1.524,5.721])glazed(k,f,u,1.956,[1.322,2.522,3.077],3);
  }
  solid(m.render,-10.621,-7.709,street,4.115,4.051,18.894);
  solid(m.render,6.318,10.627,street,4.116,4.124,17.443);
  solid(m.render,4.474,6.641,street,4.115,12.337,18.251);
  solid(m.render,-7.765,-5.881,street,4.113,13.37,19.395);
  for(const [x,z,d] of [[-7.681,8.741,9.416],[-5.866,18.539,10.381],[6.291,8.221,8.181],[4.361,18.031,11.443]]){
    box(m.wall,x,.753,z,.055,.958,d);
    box(m.iron,x,.3,z,.072,.054,d+.017);
  }
  // The river photograph shows a central opening and separate outer
  // lanes beneath the promenade. Keep the original path through the hall.
  for(const s of sides){
    const x=s*7.493;
    box(m.render,x,2.175,.435,.81,3.844,.752);
    box(m.wall,x,.793,.43,.834,1.046,.801);
    box(m.iron,x,.318,.433,.859,.105,.823);
    const a=s*5.814;
    box(m.render,a,2.178,1.188,.686,3.839,2.246);
    box(m.iron,a,.347,1.184,.733,.153,2.277);
    const b=s*3.804;
    box(m.render,b,.827,2.219,3.411,1.126,.196);
    box(m.render,b,3.572,2.218,3.411,1.029,.193);
    box(m.zinc,b,1.39,2.185,3.414,.114,.281);
    k.batch(m.glass).quad([b-1.693,1.397,2.229],[b+1.693,1.397,2.229],[b+1.693,3.09,2.229],[b-1.693,3.09,2.229]);
    for(const u of [-1.666,-.556,.556,1.666])box(m.steel,b+u,2.225,2.23,.062,1.706,.117);
  }
  box(m.render,0,3.755,2.218,4.24,.707,.236);
  box(m.zinc,0,3.396,2.218,4.281,.058,.284);
}

export function station(k:Terminal) {
  walls(k);
  offices(k);
  streetFront(k);
  forecourt(k);
}
