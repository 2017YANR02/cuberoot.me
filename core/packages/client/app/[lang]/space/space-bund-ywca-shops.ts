import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import inscriptions from './space-shanghai-inscriptions.json';
import { bayWidth, bayX, head, shoulder, sill } from './space-bund-ywca-bays';
import { signs, type Ywca } from './space-bund-ywca-kit';
import { lotusBase } from './space-bund-ywca-portal';

function awning(k: Ywca,f: Face,x: number,width: number,coffee: boolean) {
  const {g,quad,box,m,paint}=k;
  const w=width+.25, hi=3.577, lo=3.282, d=.83;
  for (const s of signs) {
    const u=x+s*(w/2-.064);
    g.beam(f(u,hi-.662,.018),f(u,lo-.071,d-.018),.024,m.pipe);
    g.beam(f(u,hi-.027,.015),f(u,lo-.038,d-.017),.027,m.frame);
  }
  const a=x-w/2, b=x+w/2;
  quad(m.canvas,f(a,lo,d),f(b,lo,d),f(b,hi,-.033),f(a,hi,-.033));
  quad(m.canvas,f(a,hi-.03,-.033),f(b,hi-.03,-.033),f(b,lo-.026,d),f(a,lo-.026,d));
  quad(m.canvas,f(a,lo,d),f(a,hi,-.033),f(a,hi-.03,-.033),f(a,lo-.026,d));
  quad(m.canvas,f(b,lo-.026,d),f(b,hi-.03,-.033),f(b,hi,-.033),f(b,lo,d));
  box(f,x,lo-.093,d+.015,w,.196,.063,m.canvas);
  if (coffee) paint(f,'HORIGUCHI COFFEE',x,lo-.092,d+.022,1.019,.079,m.ivory);
  else paint(f,'Luneurs',x,lo-.089,d+.022,.441,.102,m.ivory,.33);
}

function coffeeMark(k: Ywca,f: Face,x: number,y: number,z: number,w: number) {
  const {m,strip,paint,g}=k;
  for (const s of signs) {
    const points:Plan=[[.131,.182],[.474,.182],[.474,.148],[.421,.125],[.377,.039],[.377,-.039],
      [.421,-.125],[.474,-.148],[.474,-.182],[.131,-.182],[.131,-.146],[.208,-.101],
      [.232,-.033],[.232,.033],[.208,.101],[.131,.146]];
    const shape=new THREE.Shape(points.map(([u,v])=>new THREE.Vector2(x+u*s*w,y+v*w)));
    onFace(g,f,new THREE.ShapeGeometry(shape).translate(0,0,z),m.ivory);
  }
  strip(f,x,y,z+.002,.519*w,.04*w,0,m.ivory);
  paint(f,'HORIGUCHI COFFEE',x,y-.348*w,z,1.704*w,.132*w,m.ivory);
}

// Only the northern coffee shop still uses a shallow display. South
// windows look directly into the furnished Luneurs dining room.
function coffeeDisplay(k: Ywca,f: Face,x: number,w: number) {
  const {g,box,strip,m}=k;
  const wide=w>3;
  box(f,x,2.206,-2.853,w+.326,2.692,.123,m.display);
  for (const s of signs) {
    box(f,x+s*(w/2+.022),2.198,-.181,.148,2.756,2.936,m.ashlar);
    box(f,x+s*(w/2-.127),2.354,-1.356,.205,2.542,.202,m.wood);
  }
  box(f,x,1.059,-.161,w,.098,2.891,m.bronze);
  box(f,x,3.282,-.146,w,.116,2.916,m.frame);
  box(f,x,1.312,-.431,w-.153,.523,.582,m.wood);
  box(f,x,1.587,-.398,w-.102,.044,.648,m.bronze);
  box(f,x,1.559,-2.278,w-.104,.714,.633,m.wood);
  box(f,x,1.936,-2.206,w-.056,.051,.712,m.brass);
  for (const v of [2.276,2.674,3.021]) box(f,x,v,-2.504,w,.049,.397,m.brass);
  if (wide) {
    box(f,x,2.637,-2.411,1.243,.86,.177,m.brass);
    box(f,x,2.637,-2.389,1.192,.815,.036,m.canvas);
    coffeeMark(k,f,x,2.704,-2.383,.475);
  }
  for (const s of signs) {
    const base=x+s*(wide ? .953 : .431);
    for (let i=0;i<3;i++) {
      const u=base+s*(i*.174-.1), y=2.343+((i===1)===(s===1) ? .403 : 0);
      g.add(new THREE.CylinderGeometry(.062,.041,.084,8,1,true),m.ivory,f(u,y,-2.635));
      g.add(new THREE.CircleGeometry(.061,8).rotateX(-Math.PI/2),m.shade,f(u,y+.041,-2.635));
    }
    box(f,base,2.076,-2.331,.337,.246,.314,m.pipe);
    strip(f,base,2.098,-2.321,.308,.108,.055,m.frame);
    strip(f,base,2.154,-2.317,.311,.017,0,m.brass);
  }
  if (!wide) {
    box(f,x,2.332,-1.299,.234,1.84,.221,m.ashlar);
    box(f,x,2.58,-1.221,.086,.327,.121,m.lamp);
  }
}

function shopWindow(k: Ywca,f: Face,x: number,w: number,coffee: boolean) {
  const {g,m,box,strip}=k, top=head[0], bottom=sill[0], h=top-bottom, y=(top+bottom)/2;
  const center=w*.527, side=(w-center)/2;
  if (coffee) coffeeDisplay(k,f,x,w);
  if (!coffee || w<=3) strip(f,x,2.007,-.106,w*.537,1.85,0,m.clear);
  box(f,x,bottom+.021,-.07,w,.078,.787,m.wood);
  box(f,x,top-.034,-.079,w,.09,.761,m.wood);
  box(f,x,2.929,-.059,w,.109,.738,m.wood);
  strip(f,x,2.978,-.041,w,.026,.047,m.bronze);
  for (const s of signs) {
    const u=x+s*(center+side)/2;
    box(f,x+s*(w/2-.047),y,-.086,.109,h,.777,m.wood);
    box(f,x+s*(center/2+.041),y,-.065,.101,h,.312,m.wood);
    strip(f,u,y,-.204,side,h-.105,0,coffee?m.glass[1]:m.clear);
    strip(f,u,y,-.134,.037,h,.109,m.wood);
    for (let j=1;j<=6;j++) {
      const v=bottom+j*.301;
      strip(f,u,v,j===3 ? -.092 : -.137,side-.155,j===3 ? .097 : .033,.122,m.wood);
    }
    strip(f,u,3.24,-.135,side-.137,.033,.085,m.wood);
    if (!coffee) {
      if (s===1 && Math.abs(x+bayX[2])<.01) continue;
      const px=x+center*s*.229, radius=w>3 ? .256 : .204, py=2.497+.088*Math.sin(x+s);
      const pz=-1.167+.159*s;
      g.add(new THREE.SphereGeometry(radius,12,7).scale(1,.966,1),m.lamp,f(px,py,pz));
      g.beam(f(px,py+radius-.018,pz),f(px,3.872,pz),.013,m.pipe);
      g.add(new THREE.CylinderGeometry(.038,.039,.047,8),m.bronze,f(px,py+radius-.012,pz));
    } else {
      box(f,x+s*.305,2.802,-.459,.324,.046,.097,m.lamp);
      box(f,x+s*.305,2.835,-.44,.37,.043,.135,m.brass);
    }
  }
  strip(f,x,3.228,-.193,center,.527,0,coffee?m.glass[0]:m.clear);
  for (let i=-3;i<=3;i++) strip(f,x+i*center/8,3.244,-.124,.024,.555,.111,m.wood);
  for (const v of [3.145,3.347]) strip(f,x,v,-.114,center-.057,.025,.097,m.wood);
  awning(k,f,x,w,coffee);
}

export function planter(k: Ywca,f: Face,x: number,z: number,h: number,phase: number) {
  const {g,m,quad}=k, r=.191*h;
  g.add(new THREE.CylinderGeometry(r,r*.813,.485*h,12),m.canvas,f(x,.242*h,z));
  g.add(new THREE.CylinderGeometry(r+.013,r+.01,.033,12),m.pipe,f(x,.47*h,z));
  g.add(new THREE.CylinderGeometry(r*.879,r*.855,.036,12),m.bronze,f(x,.474*h,z));
  const broad=h>1;
  for (let i=0;i<17;i++) {
    const a=i*2.4+phase, c=Math.cos(a), s=Math.sin(a), spread=.108+.219*(i%8)/7;
    const height=.828+.12*Math.sin(i*3.76+phase)-spread*.975;
    const leaf=(t:number,width=0)=>{
      const along=spread*(.42*t+.58*t*t);
      const curl=.093*(1+Math.cos(phase+i*1.324))*Math.pow(t,5);
      return f(x+h*(c*along-s*width),
        h*(.486+height*(1.46*t-.49*t*t)-curl-Math.abs(width)*.57),z+h*(s*along+c*width));
    };
    for (const v of signs) {
      const w=v*((broad ? .051 : .035)+.018*(i%4)/3);
      const mat=(i+(v===1?0:1))%4===0?m.shoot:m.leaf;
      quad(mat,leaf(.014),leaf(.113,.077*w),leaf(.39,w*.71),leaf(.39));
      quad(mat,leaf(.39),leaf(.39,w*.71),leaf(.667,w),leaf(.667));
      quad(mat,leaf(.667),leaf(.667,w),leaf(.864,w*.79),leaf(.864));
      quad(mat,leaf(.864),leaf(.864,w*.79),leaf(.983,w*.144),leaf(1));
    }
  }
}

function banner(k: Ywca,f: Face,x: number,bright: boolean) {
  const {box,g,m,paint,strip}=k;
  const cloth=bright ? m.ivory : m.canvas, ink=bright ? m.canvas : m.ivory;
  const side=Math.sign(x);
  g.beam(f(x,4.35,.012),f(x+side*.899,6.445,.862),.041,m.frame,.041,true);
  box(f,x,4.369,.037,.224,.249,.089,m.pipe);
  for (const u of signs) for (const v of signs) box(f,x+u*.076,4.369+v*.087,.051,.022,.022,.035,m.frame);
  // A diagonal hem follows the projecting flag iron. Lettering faces
  // pedestrians approaching from either end of Yuanmingyuan Road.
  for (const s of signs) {
    const face:Face=(u,y,z=0)=>f(
      x+side*(.533-.727*s*u)+s*.687*(.007+z),y,.516-.687*s*u-s*side*.727*(.007+z));
    k.quad(cloth,face(-.459,3.719+.054*s),face(.459,3.719-.054*s),
      face(.459,5.592-.777*s),face(-.459,5.592+.777*s));
    for (let i=-4;i<=4;i++) for (let j=0;j<=11;j++) {
      const u=.103*i, v=3.876+j*.222;
      if (v>5.446-1.693*s*u || (Math.abs(i)<4&&j>0&&j<5)) continue;
      strip(face,u,v,.003,.019,.143,0,bright?m.stone:m.pipe);
      strip(face,u+.019,v+.068,.004,.056,.019,0,bright?m.stone:m.pipe);
    }
    if (s===-side) {
      paint(face,'R',-.04,4.469,.009,.367,.531,ink);
      paint(face,'B',.026,4.469,.014,.304,.489,ink);
      paint(face,'ROCK',0,4.087,.008,.221,.063,ink);
      paint(face,'BUND',0,4.001,.008,.22,.063,ink);
    } else {
      paint(face,'ROCK',0,4.643,.006,.534,.237,ink);
      paint(face,'BUND',0,4.368,.006,.549,.237,ink);
      paint(face,inscriptions.bundRockbund,0,4.127,.006,.566,.095,ink);
    }
  }
}

export function shopfronts(k: Ywca,center: Face) {
  const {m,box,street,g}=k;
  for (const s of signs) {
    const coffee=s===1;
    for (let i=1;i<=3;i++) {
      const f=i===3 ? street : center;
      shopWindow(k,f,s*bayX[i],bayWidth[i],coffee);
    }
    const mid=s*(bayX[1]+bayX[2])/2;
    box(center,mid,1.868,.062,.42,.635,.086,m.bronze);
    box(center,mid,1.868,.077,.385,.603,.054,coffee?m.stone:m.ivory);
    if (coffee) {
      k.paint(center,'133',mid,2.096,.081,.096,.035,m.bronze);
      for (let j=-3;j<=3;j++) k.strip(center,mid+j*.036,1.953,.082,.008,j===0 ? .161 : .135,0,m.shade);
      for (let j=0;j<5;j++) k.strip(center,mid,1.819-j*.036,.084,j===0 ? .158 : .256,.009,0,m.bronze);
      box(street,14.232,1.834,.065,.461,.653,.101,m.pipe);
      coffeeMark(k,street,14.232,1.877,.071,.207);
    } else {
      k.paint(center,'Luneurs',mid,1.955,.082,.254,.063,m.bronze,.34);
      k.strip(center,mid,1.842,.083,.282,.021,0,m.red);
      k.strip(center,mid,1.711,.089,.11,.096,0,m.pipe);
    }
    lotusBase(k,center,s<0?-shoulder:1.733,s<0?-1.733:shoulder);
    lotusBase(k,street,s<0?k.plan[1][0]:shoulder,s<0?-shoulder:k.plan[0][0],!coffee);
    banner(k,street,s*11.93,coffee);
    // The rainwater offsets project clear of the carved base.
    const x=s*8.581;
    const pts=[[0,.243],[.879,.243],[1.036,.092],[18.174,.092]] as const;
    for (let j=1;j<pts.length;j++) {
      const [y,z]=pts[j], [py,pz]=pts[j-1];
      g.beam(center(x,py,pz),center(x,y,z),.117,m.pipe,.117,true);
    }
    for (const h of [.832,1.102,4.563,8.06,11.297,14.613,17.787]) {
      g.add(new THREE.CylinderGeometry(.073,.073,.062,10),m.frame,center(x,h,h<1 ? .243 : .092));
    }
    box(center,x,18.14,.158,.203,.328,.191,m.pipe);
  }
  planter(k,center,-2.014,.465,1.25,.21);
  planter(k,center,-2.467,.367,.857,.39);
  planter(k,center,-4.003,.397,1.05,1.16);
  planter(k,center,-8.028,.383,1.03,.63);
  planter(k,street,-9.219,.445,.94,2.15);
}

// The bakery is entered from the short south lane, below the opening
// in the U plan. The street windows retain their sculpted stone plinth.
export function bakery(k: Ywca,f: Face,w: number) {
  const {m,box,g,strip,paint}=k;
  box(f,0,3.593,.026,w,1.142,.667,m.brick);
  box(f,0,4.161,.114,w+.035,.134,.507,m.pipe);
  box(f,0,.026,.422,w,.095,3.178,m.base);
  box(f,0,3.143,.667,w-.431,.147,.859,m.canvas);
  box(f,0,3.069,-.196,w,.157,2.586,m.brick);
  // Seven individual light boxes hang from the shallow continuous blade.
  [...'LUNEURS'].forEach((letter,j)=>{
    const x=(j-3)*.611;
    box(f,x,2.852,.69,.526,.613,.122,m.canvas);
    box(f,x,3.139,.707,.55,.121,.055,m.frame);
    paint(f,letter,x,2.821,.694,letter==='N' ? .301 : .247,.372,m.ivory);
  });
  const pw=.562, width=(w-4*pw)/3;
  for (const s of signs) {
    box(f,s*(w/2-.146),1.559,-.189,.289,3.041,2.629,m.brick);
    box(f,s*(w/2-.159),3.944,.186,.169,.393,.185,m.pipe);
    const x=s*(w/2-.269);
    g.beam(f(x,0,.232),f(x,2.917,.232),.105,m.pipe,.105,true);
    g.beam(f(x,2.91,.232),f(x,3.767,.126),.106,m.pipe,.106,true);
  }
  for (const i of [-1,0,1]) {
    const x=i*(width+pw);
    box(f,x,2.971,.057,width+.166,.131,.388,m.frame);
    for (const s of signs) {
      box(f,x+s*(width/2-.037),1.511,.049,.098,2.977,.396,m.frame);
      box(f,x+s*.485,2.932,-1.129,.246,.048,.176,m.lamp);
    }
    if (i) {
      box(f,x,.246,.251,width,.47,.599,m.brick);
      box(f,x,.478,.301,width+.02,.063,.582,m.stone);
      // Keep the west pane. The east sash slides up for takeaway.
      if (i<0) strip(f,x,1.681,-.05,width-.109,2.511,0,m.clear);
      else strip(f,x,2.565,-.05,width-.109,.743,0,m.clear);
      strip(f,x,.763,-.277,width-.136,.653,0,m.tile);
      for (let j=-5;j<=5;j++) strip(f,x+.175*j,.773,-.249,.032,.627,.043,m.base);
    } else for (const s of signs) {
      // Both leaves stand open, with their original pulls and rails.
      const a=-s*1.404, c=Math.cos(a), t=Math.sin(a), h=width/2-.069;
      const door:Face=(u,y,z=0)=>f(s*h+u*c-z*t,y,-.036+u*t+z*c);
      strip(door,-s*h/2,1.506,.012,h-.034,2.819,0,m.clear);
      box(door,-s*(h-.033),1.501,.071,.068,2.856,.113,m.frame);
      box(door,-s*h/2,.159,.062,h,.145,.105,m.frame);
      box(door,-s*(h-.097),1.337,.131,.052,.644,.131,m.pipe);
    }
  }
  for (let j=0;j<4;j++) box(f,(j-1.5)*(width+pw),1.468,.002,pw,3.143,.677,m.brick);
  for (const s of signs) planter(k,f,s*(w/2-.272),.41,1.063,s*.52);
}
