import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { localFace, onFace, panel, planPoint, type Face } from './space-shanghai-block';
import { broadwayCladding } from './space-bund-broadway-cladding';
import { plant } from './space-bund-broadway-gallery';
import { sides, storey, type House } from './space-bund-broadway-wall';

const deck = storey(16)+.043;
const tea = localFace(24.184,5.818,-1.211);

function guardrail(h: House, f: Face, w: number) {
  const {g,bronze,steel,glass,quads}=h;
  const n=Math.max(2,Math.round(w/1.34)), pitch=(w-.337)/n;
  const left=-w/2+.169;
  for (let i=0;i<=n;i++) {
    const u=left+i*pitch;
    panel(g,f,[.049,1.066,.051],[u,deck+.604,-.209],steel);
    panel(g,f,[.143,.057,.136],[u,deck+.203,-.227],bronze);
    for (const y of [.438,.966]) {
      panel(g,f,[.193,.038,.062],[u,deck+y,-.276],bronze);
      for (const d of sides) {
        g.add(new THREE.CylinderGeometry(.013,.013,.036,8).rotateX(Math.PI/2),steel,f(u+d*.071,deck+y,-.301));
      }
    }
    if (i===n) continue;
    const a=u+.03,b=u+pitch-.03;
    quads.add(glass,f(a,deck+.231,-.258),f(b,deck+.231,-.258),f(b,deck+1.091,-.258),f(a,deck+1.091,-.258));
  }
  for (const [y,d] of [[.364,.026],[.594,.027],[.831,.027],[1.08,.034],[1.157,.065]]) {
    g.beam(f(-w/2,deck+y,-.183),f(w/2,deck+y,-.183),d,bronze,d,true);
  }
}

function chairs(h: House) {
  const {g,rattan,linen,steel}=h;
  const cushion=(x:number,y:number,z:number,w:number,t:number,l:number,side:number) => {
    const part=new RoundedBoxGeometry(w,t,l,2,.058);
    part.rotateZ(side*.117).translate(x,deck+y,z);
    onFace(g,tea,part,linen);
  };
  for (const dir of sides) {
    const x=dir*1.211;
    panel(g,tea,[.784,.28,1.457],[x,deck+.237,0],rattan);
    panel(g,tea,[.162,.646,1.474],[x+dir*.317,deck+.484,0],rattan);
    for (const d of sides) {
      panel(g,tea,[.781,.559,.111],[x,deck+.409,.686*d],rattan);
      for (const e of sides) panel(g,tea,[.077,.125,.077],[x+e*.291,deck+.069,d*.625],steel);
      cushion(x-.077*dir,.446,.315*d,.617,.149,.621,0);
      cushion(x+.123*dir,.681,.315*d,.174,.378,.621,dir);
    }
    for (const d of sides) {
      panel(g,tea,[.061,.508,.065],[.52*dir,deck+.259,.527*d],rattan);
      panel(g,tea,[.06,.035,.062],[.52*dir,deck+.026,.527*d],steel);
    }
    panel(g,tea,[1.153,.088,.076],[0,deck+.483,dir*.563],rattan);
    panel(g,tea,[.076,.087,1.102],[dir*.548,deck+.483,0],rattan);
  }
  panel(g,tea,[1.06,.046,1.096],[0,deck+.163,0],rattan);
  panel(g,tea,[1.119,.009,1.111],[0,deck+.532,0],h.lacquer);
  for (const side of sides) {
    panel(g,tea,[1.162,.011,.013],[0,deck+.536,side*.602],steel);
    panel(g,tea,[.013,.011,1.184],[side*.584,deck+.536,0],steel);
  }
  panel(g,tea,[1.19,.017,1.236],[0,deck+.546,0],h.glass);
}

function afternoonTea(h: House) {
  const {g,lacquer,brass,ivory,wood,steel,glass}=h;
  const fruit=broadwayCladding(h.finish('glazed fruit',0xbf2721,.052,.19,.173),'food');
  const teaLeaf=broadwayCladding(h.finish('amber tea',0xd6802f,.044,.21,.178),'food');
  const porcelain=broadwayCladding(h.finish('cream glaze',0xf6e9d3,.073,.27,.123),'food');
  const table=deck+.556;
  const box=(x:number,y:number,z:number,w:number,t:number,l:number,m:THREE.Material) =>
    panel(g,tea,[w,t,l],[x,table+y,z],m);
  const round=(x:number,y:number,z:number,a:number,b:number,t:number,m:THREE.Material) =>
    g.add(new THREE.CylinderGeometry(a,b,t,16),m,tea(x,table+y,z));
  const profile=(x:number,z:number,points:[number,number][],m:THREE.Material)=>{
    const lathe=new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),20);
    g.add(lathe,m,tea(x,table,z));
  };
  const rim=(x:number,y:number,z:number,r:number,t:number,m:THREE.Material) =>
    g.add(new THREE.TorusGeometry(r,t,5,16).rotateX(Math.PI/2),m,tea(x,table+y,z));
  const pastry=(x:number,y:number,z:number,size:number,kind:number) => {
    const r=.034*size;
    round(x,y+.006*size,z,r*.936,r*.879,.012*size,wood);
    round(x,y+.015*size,z,r,r*.9,.009*size,teaLeaf);
    if (kind===0) {
      const sweet=new THREE.SphereGeometry(r*.857,12,6).scale(1,.936,1);
      g.add(sweet,fruit,tea(x,table+y+.044*size,z));
      g.beam(tea(x,table+y+.068*size,z),tea(x-.006*size,table+y+.084*size,z+.003),.004*size,wood);
      g.add(new THREE.OctahedronGeometry(.013*size).scale(1,.273,.472),h.leaves,
        tea(x+.008*size,table+y+.074*size,z));
    } else if (kind===1) {
      round(x,y+.032*size,z,r*.83,r*.88,.026*size,porcelain);
      round(x,y+.048*size,z,r*.819,r*.872,.008*size,fruit);
      const top=new THREE.SphereGeometry(r*.846,10,6,0,Math.PI*2,0,Math.PI/2);
      g.add(top,teaLeaf,tea(x,table+y+.051*size,z));
      g.add(new THREE.IcosahedronGeometry(.006*size),brass,tea(x,table+y+.082*size,z));
    } else {
      const points=Array.from({length:37},(_,j)=>{
        const t=j/36,a=t*7.55*Math.PI,b=r*(.663-.603*t);
        return new THREE.Vector3(...tea(x+b*Math.cos(a),table+y+(.022+.058*t)*size,z+b*Math.sin(a)));
      });
      g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),43,.009*size,5,false),porcelain);
      round(x,y+.041*size,z,r*.174,r*.68,.055*size,teaLeaf);
    }
  };

  // The lacquer boxes turn independently. Each tray has a brass reveal,
  // a porcelain insert and a pair of petits fours facing the guests.
  const ux=-.187, uz=.277;
  round(ux,.236,uz,.01,.009,.46,steel);
  round(ux,.464,uz,.024,.024,.014,steel);
  round(ux,.006,uz,.141,.151,.012,lacquer);
  for (let tier=0;tier<3;tier++) {
    const y=.017+tier*.118, a=-1.211+(tier%2?.447:-.169);
    const f=localFace(...planPoint(tea,ux,uz),a);
    panel(g,f,[.338,.009,.291],[0,table+y,0],lacquer);
    for (const d of sides) {
      panel(g,f,[.009,.109,.284],[d*.165,table+y+.057,0],lacquer);
      panel(g,f,[.119,.011,.105],[d*.087,table+y+.013,-.086],porcelain);
      const t=a+1.211;
      pastry(ux+d*.081*Math.cos(t)+.081*Math.sin(t),y+.019,
        uz+d*.081*Math.sin(t)-.081*Math.cos(t),.838,(tier+d+3)%3);
      panel(g,f,[.008,.009,.289],[d*.17,table+y+.003,0],brass);
    }
    panel(g,f,[.338,.011,.291],[0,table+y+.111,0],lacquer);
    panel(g,f,[.079,.097,.006],[0,table+y+.058,-.144],ivory);
    panel(g,f,[.048,.012,.009],[0,table+y+.053,-.149],brass);
    panel(g,f,[.338,.006,.009],[0,table+y+.111,-.145],brass);
    panel(g,f,[.079,.009,.291],[0,table+y+.115,0],ivory);
  }
  for (const d of sides) {
    const x=d*.184,z=-.231+d*.055;
    box(x,.017,z,.318,.027,.173,lacquer);
    for (const side of sides) box(x,.029,z+side*.081,.318,.009,.007,wood);
    for (const offset of [-.076,.069]) {
      const u=x+offset;
      round(u,.039,z,.06,.044,.012,porcelain);
      rim(u,.045,z,.056,.002,brass);
      profile(u,z,[[.014,.046],[.032,.048],[.036,.057],[.052,.119],[.058,.131],[.059,.134]],glass);
      round(u,.079,z,.046,.032,.064,offset<0?teaLeaf:porcelain);
      rim(u,.133,z,.057,.002,steel);
      if (offset<0) {
        profile(u,z,[[.064,.135],[.059,.142],[.048,.146],[.024,.151],[.015,.159]],glass);
        round(u,.162,z,.013,.012,.014,steel);
        round(u,.173,z,.019,.017,.007,brass);
      } else {
        for (let i=0;i<14;i++) {
          const a=i*Math.PI/7, r=Math.cos(a),t=Math.sin(a);
          g.beam(tea(u+.034*r,table+.056,z+.034*t),tea(u+.056*r,table+.13,z+.056*t),.0028,glass);
        }
      }
    }
  }
  for (let i=0;i<3;i++) {
    const x=.111+i*.132, rise=.106+i*.026;
    box(x,rise/2,.163,.114,rise,.127,i===1?ivory:lacquer);
    box(x,rise,.163,.114,.006,.127,brass);
    pastry(x,rise+.003,.163,1,i===2?0:i===1?1:2);
  }
  round(.319,.017,-.031,.119,.084,.025,porcelain);
  rim(.319,.032,-.031,.116,.005,porcelain);
  for (let i=0;i<4;i++) {
    const a=i*1.57;
    pastry(.319+.056*Math.cos(a),.031,-.031+.056*Math.sin(a),.884,i%3);
  }
  box(.404,.014,-.369,.218,.021,.106,wood);
  for (const d of sides) box(.404,.043,-.369+d*.044,.215,.049,.009,lacquer);
  for (const x of [.3,.367,.435,.512]) box(x,.044,-.37,.008,.051,.089,lacquer);
  for (const x of [.333,.401,.473]) round(x,.043,-.369,.026,.024,.023,x<.38?fruit:porcelain);
}

export function terrace(h: House, end: Face, span: number, river: Face, street: Face, width: number) {
  const {g}=h;
  g.extrude({points:[[20.301,2.951],[20.301,8.74],[21.89,10.33],[30.24,1.98],
    [28.65,.39],[23.34,.39],[23.337,1.342],[21.666,2.951]]},deck-.042,.042,h.pavers);
  guardrail(h,end,span);
  guardrail(h,river,width);
  guardrail(h,street,width);
  const flank=localFace(25.991,.396,Math.PI);
  guardrail(h,flank,5.304);
  for (const [x,z,size] of [[21.13,8.449,1.249],[21.686,8.954,.818],
    [21.649,3.624,1.036],[27.639,1.015,.964],[28.443,1.261,1.118]]) plant(h,x,deck,z,size,true);
  chairs(h);
  afternoonTea(h);
}
