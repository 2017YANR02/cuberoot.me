import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { MaterialFactory } from './space-shanghai-geometry';
import { front, length, offsetPoint, type Face, type Lot, type Plan } from './space-shanghai-block';
import { jardineKit, level8, seq, shifted, signs, type Kit, type Mat } from './space-bund-jardine-kit';
import { arcade } from './space-bund-jardine-arcade';
import { colonnade, flank, mullionOrder, pediment } from './space-bund-jardine-order';
import { terraces } from './space-bund-jardine-terrace';

// Bund 27, formerly the Ewo Building. The east elevation has nine axes
// below a five-bay colonnade. The diagonal doorway belongs to the junction
// with Beijing Road, outside those nine axes. Elevations are photo estimates
// relative to the original footprint in huangpu.json, not surveyed heights.
type Light = 'triple'|'paired'|'wide'|'single';
const openings:Record<Light,number[][]>={
  triple:[[-1.402,.736],[0,1.461],[1.402,.736]],
  paired:[[-.926,1.313],[.926,1.313]],
  wide:[[0,2.449]],
  single:[[0,1.661]],
};

function storey(k:Kit,f:Face,w:number,z:number,lo:number,hi:number,b:number,t:number,
                kind:Light,seed:number,plain=false,clear=false) {
  const {m,rect,lip}=k;
  const y=(b+t)*.5,h=t-b;
  const stone=lo>23&&kind!=='single'?m.edge:m.stone;
  rect(f,0,(lo+b)*.5,z,w,b-lo,stone);
  rect(f,0,(t+hi)*.5,z,w,hi-t,stone);
  let start=-w/2;
  const jamb=(end:number)=>rect(f,(start+end)/2,y,z,end-start,h,stone);
  const glass=m.window[(seed*seed+13*seed+19)%53<14?2:seed%2];
  for(const [x,width] of openings[kind]){
    jamb(x-width/2);
    start=x+width/2;
    lip(f,x,y,z-.217,width,h,-.217,m.shadow);
    if(!clear)rect(f,x,y,z-.217,width,h,glass);
    const rail=t-h*.261;
    lip(f,x,rail,z-.141,width,.064,.083,m.iron,'rail');
    const count=width>2?4:width>1.29?2:1;
    for(let i=1;i<count;i++){
      const u=x+width*(i/count-.5),top=count===4&&i!==2?t:rail;
      lip(f,u,(b+top)/2,z-.151,.052,top-b,.077,m.iron,'post');
    }
    if(!plain)lip(f,x,b-.043,z+.073,width+.179,.095,.255,m.edge);
  }
  jamb(w/2);
}

function quoins(k:Kit,f:Face,w:number,z:number,base:number,top:number,bands:number) {
  const {m,lip}=k;
  const step=(top-base)/bands;
  for(const s of signs)for(const j of seq(bands)){
    const width=w/2-1.596;
    lip(f,s*(w/2-width/2),base+(j+.5)*step,z+.074,width,step-.032,.221,j%4===2?m.warm:m.stone,'rail');
  }
}

// Rusticated end bays project in front of the main wall. The three central
// floors are set back behind the columns, with a continuous stone balcony.
function facade(k:Kit,f:Face,width:number,pitch:number,n:number,edge:number) {
  const {m,lip,box,rect,ring,quad}=k;
  const radius=(n-1)/2,corner=edge===11,carved=edge===10||corner;
  const inner=corner?2.988:(radius-1.5)*pitch;
  const flankWidth=pitch+.382;
  const bound=inner+flankWidth;
  function returnWall(x:number,z:number,d:number,a:number,b:number){
    quad(f,m.rock,[x,a,z],[x,a,d],[x,b,d],[x,b,z]);
  }
  for(const i of seq(n)){
    const bay=i-radius,u=Math.abs(bay),side=Math.sign(bay);
    const center=corner||u<radius-1,risalit=!corner&&u===radius-1;
    const x=center?bay*pitch:side*(risalit?inner+flankWidth/2:(width/2+bound)/2);
    const w=corner?inner*2:center?pitch:risalit?flankWidth:width/2-bound;
    const z=center?-1.392:risalit?.226:0;
    const kind:Light=corner?'single':center?'triple':risalit?'wide':'paired';
    const axis=shifted(f,x);
    const seed=edge*11+17*i;
    // bund27Gallery supplies clear panes behind the existing third-floor sashes.
    storey(k,axis,w,z,8.903,13.674,9.624,12.284,kind,seed,!carved,edge===10&&center);
    storey(k,axis,w,z,13.674,17.872,14.011,17.074,kind,seed+1,!carved);
    storey(k,axis,w,z,17.872,21.451,18.262,20.552,kind,seed+3,!carved);
    if(center) {
      lip(axis,0,13.797,z+.169,w,.198,.259,m.edge,'rail');
      lip(axis,0,18.086,z+.224,w,.179,.283,m.edge,'rail');
      if(!corner) {
        pediment(k,axis,z,carved);
        mullionOrder(k,axis,z,carved);
      }else{
        for (const y of [13.124,17.571]){
          lip(axis,0,y,z+.072,2.023,.933,.118,m.rock);
          lip(axis,0,y,z+.128,1.554,.589,.071,m.edge);
          lip(axis,0,y,z+.142,1.36,.468,.019,m.warm);
        }
      }
    }else if(risalit) {
      quoins(k,axis,w,z,9.109,21.394,19);
      flank(k,axis,z,w,carved);
    }else {
      const outer=side*(w*.5-.324);
      lip(axis,outer,15.218,.128,.557,12.384,.216,m.stone);
      if(carved){
        ring(axis,outer,20.259,.171,.254,.078,m.edge,.316,14);
        for(const t of signs)lip(axis,outer+t*.154,19.551,.204,.089,.861,.092,m.warm);
        lip(axis,outer,19.477,.229,.202,.359,.132,m.edge);
      }
    }
    const topZ=risalit?.14:-.133;
    storey(k,axis,w,topZ,23.155,26.738,23.964,26.043,kind,seed+5,true);
    storey(k,axis,w,topZ,26.738,30.912,27.547,29.686,kind,seed+7,true);
    lip(axis,0,26.781,topZ+.195,w,.187,.229,m.stone,'rail');
    lip(axis,0,30.858,topZ+.203,w,.193,.342,m.edge,'rail');
    if(risalit){
      quoins(k,axis,w,topZ,23.518,30.729,13);
      box(axis,0,31.007,-.059,w+.192,.272,1.051,m.stone);
      k.section(axis,[[-w/2,31.129],[0,31.483],[w/2,31.129]],-.607,.978,m.edge);
    }else if(center&&!corner){
      for(const s of signs)lip(axis,s*(w/2-.203),27.09,-.017,.338,7.407,.157,m.stone);
    }
  }
  for(const s of signs){
    returnWall(s*inner,s<0?(corner?0:.226):-1.392,s<0?-1.392:(corner?0:.226),8.913,21.451);
    if(corner){
      const span=width/2-inner;
      rect(f,s*(inner+span/2),15.18,0,span,12.542,m.stone);
      const jamb=s*(inner+.239);
      lip(f,jamb,15.18,.103,.472,12.516,.188,m.stone,'post');
      lip(f,jamb,9.326,.187,.543,.459,.208,m.warm);
      lip(f,jamb,9.607,.172,.509,.128,.191,m.edge);
      lip(f,jamb,20.918,.151,.482,.541,.178,m.warm);
      lip(f,jamb,21.189,.183,.564,.128,.237,m.edge);
      ring(f,jamb,20.937,.175,.154,.039,m.edge,.206,10);
      for(const t of signs)lip(f,jamb+t*.118,20.238,.137,.084,.766,.089,m.warm);
      rect(f,s*(inner+span/2),27.093,-.133,span,7.681,m.stone);
      lip(f,s*(inner+span/2),26.781,.062,span,.187,.229,m.stone,'rail');
      lip(f,s*(inner+span/2),30.858,.07,span,.193,.342,m.edge,'rail');
    }else{
      returnWall(s*bound,s<0?0:.226,s<0?.226:0,8.913,21.451);
      returnWall(s*inner,s<0?.14:-.133,s<0?-.133:.14,23.161,30.927);
      returnWall(s*bound,s<0?-.133:.14,s<0?.14:-.133,23.161,30.927);
    }
  }
  colonnade(k,f,corner?1:n-4,pitch,corner,carved);
  const modillions=Math.round(width/1.024);
  for(let j=0;j<modillions;j++){
    const x=width*((j+.5)/modillions-.5);
    box(f,x,22.993,.686,.341,.377,.701,m.edge);
    if(carved)lip(f,x,22.824,.953,.241,.11,.478,m.warm);
  }
  for(const j of seq(modillions*3))
    lip(f,width*((j+.5)/(modillions*3)-.5),22.276,.374,.154,.207,.251,m.warm);
}

// The last short parcel of Beijing Road meets the rounded red-brick
// corner of the Yifeng Building. A shallow square-column porch marks it.
function westernEntry(k:Kit,f:Face,w:number){
  const {box,lip,rect,quad,ring,m}=k;
  rect(f,0,2.041,-.784,w,3.823,m.window[1]);
  lip(f,0,2.041,-.784,2.731,3.823,-.766,m.bronze);
  rect(f,0,6.381,0,w,5.221,m.stone);
  box(f,0,.168,-.244,w,.208,1.381,m.pavement);
  box(f,0,.31,-.351,3.222,.098,.999,m.warm);
  lip(f,0,2.021,-.347,2.496,3.409,.502,m.bronze);
  for(const s of signs) {
    const pier=shifted(f,s*1.528,-.058);
    box(pier,0,1.946,0,.419,3.413,.609,m.column);
    box(pier,0,.496,.058,.601,.51,.806,m.rock);
    for(const [y,w,d,h] of [[.764,.584,.783,.065],[.824,.501,.689,.062],[3.271,.482,.671,.054],
        [3.347,.517,.713,.055],[3.588,.631,.788,.089],[3.671,.699,.832,.084],[3.743,.736,.854,.068]])
      box(pier,0,y,.052,w,h,d,m.edge);
    for(const t of [0,Math.PI/2,-Math.PI/2]){
      const face=shifted(pier,0,.028,t),d=t===0?.293:.221;
      for(const j of [-1,0,1]){
        const u=j*.137;
        quad(face,m.edge,[u-.032,3.374,d],[u,3.374,d],[u,3.557,d+.117],[u-.063,3.544,d+.078]);
        quad(face,m.column,[u,3.374,d],[u+.032,3.374,d],[u+.063,3.544,d+.078],[u,3.557,d+.117]);
      }
    }
    for(const d of signs)ring(pier,d*.233,3.534,.418,.049,.019,m.edge,.066,7);
    lip(f,s*.574,2.003,-.314,1.044,2.82,.06,m.window[1]);
    lip(f,s*.574,3.045,-.283,1.05,.086,.07,m.bronze);
    lip(f,s*.574,.882,-.274,1.06,.137,.087,m.bronze);
    lip(f,s*1.18,2.019,-.251,.097,3.312,.134,m.bronze);
    lip(f,s*.093,1.843,-.251,.043,.676,.134,m.brass);
    rect(f,s*(w/2-.425),2.019,0,.85,3.651,m.rock);
  }
  box(f,0,3.936,-.016,3.81,.393,1.059,m.warm);
  box(f,0,4.171,.022,4.149,.121,1.554,m.edge);
  for(const i of seq(13))lip(f,(i-6)*.277,4.063,.653,.114,.174,.191,m.warm);
  for(const y of [5.921,7.612]){
    lip(f,0,y,.048,2.881,1.314,.129,m.window[0]);
    lip(f,0,y-.703,.162,3.114,.104,.227,m.edge);
    for(const s of signs)lip(f,s*.866,y,.112,.074,1.328,.084,m.iron,'post');
  }
}

// Rear wings and the open western light court follow the concave OSM
// polygon. Keep the party wall next to Yifeng unfenestrated.
function rear(k:Kit,f:Face,w:number,i:number) {
  const {m,rect,lip}=k;
  const z=i===0?-.041:0;
  const start=i===13?8.919:-.404;
  const end=30.934;
  const n=i===0?0:Math.floor(w/2.921);
  let bottom=start;
  if(n>0)for(const [level,y] of [2.157,6.345,11.037,15.471,19.431,25.09,28.588].entries()){
    if(y<start)continue;
    const width=n===1?1.362:1.557,h=level>4?2.021:2.315;
    const sill=y-h/2;
    // The two tall stair windows in the court share a half-landing.
    // bund27Hall supplies the split band, lower jambs and clear panes.
    const landing=i===4&&level===1;
    if(!landing)rect(f,0,(bottom+sill)/2,z,w,sill-bottom,m.stone);
    let edge=-w/2;
    for(const j of seq(n)){
      const x=w*((j+.5)/n-.5),left=x-width/2;
      rect(f,(left+edge)/2,y,z,left-edge,h,m.stone);
      edge=x+width/2;
      const glass=m.window[(j*5+i+level)%11<2?2:(level+j)%2];
      lip(f,x,y,-.182,width,h,-.182,m.shadow);
      if(!landing||(j!==2&&j!==3))rect(f,x,y,-.182,width,h,glass);
      lip(f,x,sill,.136,width+.171,.081,.338,m.warm,'rail');
      lip(f,x,y,-.129,.054,h,.063,m.iron,'post');
      rect(f,x,y+h*.21,-.113,width,.063,m.iron);
    }
    rect(f,(w/2+edge)/2,y,z,w/2-edge,h,m.stone);
    bottom=y+h/2;
  }
  rect(f,0,(bottom+end)/2,z,w,end-bottom,m.stone);
}

function courses(k:Kit,p:Plan){
  const {m,g}=k;
  const closed=[p[p.length-1],...p,p[0]];
  function band(y:number,height:number,d:number,mat:Mat){
    const points=p.map((_,i)=>offsetPoint(closed,i+1,i===0||i===1?-.048:d));
    g.extrude({points},y,height,mat);
  }
  g.extrude({points:p},-.514,.701,m.rock);
  band(8.597,.184,.16,m.warm);
  band(8.763,.164,.287,m.shadow);
  band(8.913,.198,.493,m.edge);
  band(21.341,.159,.297,m.edge);
  band(21.492,.557,.179,m.stone);
  band(22.032,.163,.286,m.edge);
  band(22.184,.208,.177,m.shadow);
  band(22.367,.128,.431,m.edge);
  band(22.482,.323,.515,m.warm);
  band(22.783,.382,.702,m.shadow);
  band(23.148,.192,1.277,m.edge);
  band(23.322,.097,1.324,m.warm);
  band(23.408,.147,1.41,m.edge);
  band(level8-.368,.248,-.025,m.roof);
}

export function jardineHouse(lots:Lot,material:MaterialFactory,font:Font) {
  const kit=jardineKit(lots,material,font),p=kit.outline(177930855);
  courses(kit,p);
  for(const i of seq(p.length)){
    const a=p[i],b=p[(i+1)%p.length],f=front(b,a),w=length(a,b);
    if(i>=9&&i<=12){
      const n=i===11?1:i===12?7:9;
      const pitch=Math.min(5.08,w/n);
      arcade(kit,f,w,pitch,n,i);
      facade(kit,f,w,pitch,n,i);
    }else{
      if(i===13)westernEntry(kit,f,w);
      rear(kit,f,w,i);
    }
  }
  terraces(kit,front(p[11],p[10]),p);
  return kit.finishHouse();
}
