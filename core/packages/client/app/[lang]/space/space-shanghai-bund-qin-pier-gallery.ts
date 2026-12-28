import { CylinderGeometry } from 'three';

import { localFace, panel, type Face, type Point } from './space-shanghai-block';
import { exhibit as x, hall, sides, type Finish, type Pier } from './space-shanghai-bund-qin-pier-kit';
import { roofLevel } from './space-shanghai-bund-qin-pier-roof';
import type { Vec3 } from './space-state';

const entry = -5.88, exit = 7.31, top = 3.62, platform = hall+.184;

// The hall contains a second, smaller wharf. Its upper boarding deck runs
// between two gates, with a lower strip in front of the historical panels.
function portals(k: Pier) {
  const {g,m,box,post,print,signLetter} = k;
  for (const side of sides) {
    const z=side<0?entry:exit, f=localFace(x,z,side<0?Math.PI:0);
    for (const s of sides) {
      box(m.ash,x+2.049*s,(hall+top)/2,z,1.919,top-hall,.221);
      box(m.plaster,x+1.194*s,1.566,z+side*.156,.259,2.551,.377);
      post(m.black,x+s*2.093,z+side*.449,hall,hall+.074,.214);
      post(m.black,x+s*2.093,z+side*.449,hall+.066,hall+.544,.131);
      post(m.frame,x+s*2.093,z+side*.449,hall+.527,hall+.636,.259,.241,12);
    }
    box(m.ash,x,3.216,z,2.231,.807,.224);
    box(m.plaster,x,3.134,z+.094*side,2.772,.782,.235);
    box(m.ash,x,2.762,z+side*.209,3.201,.107,.508);
    box(m.plaster,x,2.809,z+side*.199,3.273,.096,.481);
    box(m.plaster,x,3.517,z+.184*side,3.105,.11,.445);
    box(m.warm,x,3.451,z+.344*side,2.897,.034,.067);
    box(m.warm,x,3.153,z+.219*side,1.927,.573,.025);
    print(f,m.walnut,'黄浦码头',[0,3.268,.238],1.149,.232);
    print(f,m.walnut,'S.M.R. Wharf',[0,3.038,.238],1.156,.131);
    // The reverse sign is visible when standing on the inset stage.
    const reverse=localFace(x,z,side<0?0:Math.PI);
    print(reverse,m.walnut,'黄浦码头',[0,3.281,.113],1.213,.226);
    print(reverse,m.walnut,'S.M.R. Wharf',[0,3.034,.113],1.247,.128);
    if (side<0) {
      signLetter(f,m.neon,'初',[-1.965,2.365,.12],.329,.331,.029);
      for (const [u,y,letter] of [[-1.965,1.525,'心'],[1.965,2.365,'启'],[1.965,1.525,'航']] as const) {
        print(f,m.neon,letter,[u,y,.122],.346,.32,.03);
      }
      for (const s of sides) {
        print(f,m.walnut,s>0?'2019':'1919',[s*1.965,1.907,.119],.354,.105);
        panel(g,f,[.476,.024,.02],[s*1.965,2.019,.123],m.oxblood);
      }
    }
  }
  // Three hanging screens and one slim rail suspended below the gable.
  const v=entry-.739, cam=localFace(x,v,Math.PI);
  for (let j=-1;j<=1;j++) {
    const u=j*1.631;
    box(m.black,x-u,4.284,v,1.617,.934,.12);
    box(m.oxblood,x-u,4.286,v-.069,1.542,.859,.029);
    box(m.paper,x-u,4.357,v-.086,1.287,.546,.012);
    box(m.aqua,x-u,4.365,v-.099,.879,.487,.018);
    print(cam,m.walnut,'1919',[u-.54,4.334,.109],.162,.082);
    print(cam,m.oxblood,'2019',[u+.54,4.334,.109],.169,.084);
    print(cam,m.paper,'S.M.R. Wharf',[u,3.969,.087],.596,.093);
    liner(k,cam,u,4.255,.116,.223);
    box(m.black,x-u,5.514,v,.044,1.831,.046);
  }
  box(m.frame,x,5.801,v,5.133,.087,.201);
}

function liner(k:Pier, f:Face, u:number, h:number, d:number, scale:number) {
  const {m,parts,rod} = k;
  const p=(a:number,b:number,v=0) => f(u+scale*a,h+scale*b,d+scale*v);
  const patch=(mat:Finish,l:number,b:number,r:number,t:number,v:number) =>
    parts(mat).quad(p(l,b,v),p(r,b,v),p(r,t,v),p(l,t,v));
  parts(m.frame).quad(p(-1.29,0),p(1.31,0),p(1.63,.39),p(-1.47,.39));
  patch(m.oxblood,-1.301,.04,1.343,.09,.011);
  patch(m.plaster,-1.145,.39,1.151,.668,.01);
  patch(m.paper,-.935,.66,.862,.779,.012);
  for (let j=-7;j<=7;j++) {
    const x=j*.143;
    patch(m.frame,x-.043,.499,x+.043,.592,.021);
  }
  for (const x of [-.548,.042,.631]) {
    patch(m.oxblood,x-.094,.769,x+.094,1.132,.02);
    patch(m.frame,x-.094,1.131,x+.094,1.211,.021);
  }
  for (const s of sides) {
    const x=s*1.037;
    rod(m.walnut,p(x,.65,.024),p(x,1.394,.024),.024*scale);
    rod(m.walnut,p(x,1.329,.029),p(x*1.419,.419,.029),.014*scale);
    rod(m.frame,p(x,1.216,.026),p(x*.72,.779,.026),.011*scale);
  }
  rod(m.frame,p(-1.032,1.285,.019),p(1.032,1.285,.019),.012*scale);
}

function displays(k:Pier) {
  const {g,m,box,post,print,rod,parts} = k;
  const length=exit-entry, cz=(entry+exit)/2;
  for (const s of sides) {
    const u=x+s*2.956;
    box(m.ash,u,1.956,cz,.13,3.331,length-.22);
    for (let i=0;i<88;i++) {
      const z=entry+.159+i*(length-.319)/87;
      const v=u+s*.143;
      for (const [a,b] of [[.295,.659],[3.209,3.579]]) {
        const face=(t:number,h:number,d=0):Vec3=>[v-s*d,h,z+s*t];
        const p=parts(m.walnut);
        p.quad(face(-.031,a),face(-.031,b),face(.031,b),face(.031,a));
        p.quad(face(-.031,a,.083),face(-.031,b,.083),face(-.031,b),face(-.031,a));
      }
    }
    box(m.plaster,u+s*.153,1.93,cz,.138,2.561,length-1.056);
    box(m.plaster,u-s*.093,1.955,cz,.108,3.207,length-.332);
    box(m.walnut,u-s*.155,.385,cz,.063,.147,length-.418);
    const f=localFace(u-s*.156,cz,s*Math.PI/2);
    // Raised silhouettes stand in for historical photographs and documents.
    for (let j=0;j<3;j++) {
      const du=(j-1)*3.914;
      const accent=j===1?m.aqua:m.ash;
      panel(g,f,[3.775,2.485,.064],[du,1.927,.033],m.paper);
      panel(g,f,[3.43,1.067,.052],[du,1.523,.073],accent);
      panel(g,f,[.067,.412,.032],[du-1.644,2.668,.098],m.oxblood);
      print(f,m.oxblood,['1911','1919','1920'][s===1?2-j:j],[du-1.156,2.636,.115],.662,.264);
      const text = s===1?['MARSEILLE','SHANGHAI','S.M.R. Wharf']:['黄浦码头','WORK-STUDY','FRANCE'];
      print(f,m.frame,text[j],[du+.611,2.635,.115],1.853,.167);
      rod(m.oxblood,f(du-1.693,2.332,.111),f(du+1.696,2.332,.111),.021);
      if (j===1) {
        liner(k,f,du,1.101,.124,.742);
      } else {
        for (let i=0;i<8;i++) {
          const w=du-1.422+.401*i,h=1.305+.12*((i*3+j)%5);
          panel(g,f,[.37,h-1.039,.025],[w,(1.039+h)/2,.113],m.walnut);
          for (const sign of sides) panel(g,f,[.08,.136,.017],[w+sign*.084,h-.169,.135],m.ash);
          parts(m.frame).triangle(f(w-.201,h,.122),f(w+.201,h,.122),f(w,.157+h,.122));
        }
      }
    }
    const v=u-s*.872;
    box(m.paper,v,3.717,cz,.082,.095,length-.739);
    for (let j=-2;j<=2;j++) {
      const z=cz+j*2.526;
      if (j%2===0) rod(m.silver,[v,3.73,z],[v,roofLevel(z)-.234,z],.026);
      const front:Vec3=[v+s*.119,3.415,z];
      g.beam([v,3.709,z],front,.116,m.paper,.116,true);
      g.beam(front,[v+s*.14,3.37,z],.098,m.warm,.098,true);
    }
  }
  // The east side faces the public waiting hall. A diagram of the voyage
  // follows the visitor, with a miniature ship in the same relief language.
  const side=localFace(x+3.186,cz,-Math.PI/2);
  for (const [j,letter] of [...'留法勤工俭学'].entries()) {
    const pos:Vec3=[-4.456+.572*j,2.761,.029];
    if ('留勤俭'.includes(letter)) k.signLetter(side,m.oxblood,letter,pos,.486,.475,.017);
    else print(side,m.oxblood,letter,pos,.464,.471);
  }
  print(side,m.oxblood,'1919   SHANGHAI',[2.498,2.717,.018],3.126,.261);
  print(side,m.frame,'MARSEILLE',[-3.768,1.297,.018],1.81,.185);
  liner(k,side,-1.723,1.638,.061,.607);
  const ports:Point[]=[[-4.54,1.639],[-2.591,1.547],[-1.215,1.23],[.52,1.316],[1.861,1.656],[2.83,2.159],[4.126,2.258]];
  for (let i=0;i<ports.length;i++) {
    const [a,b]=ports[i];
    if (i) rod(m.blue,side(...ports[i-1],.029),side(a,b,.029),.038);
    g.add(new CylinderGeometry(.071,.071,.045,9).rotateZ(Math.PI/2),m.oxblood,side(a,b,.05));
  }
  // Period luggage, strapped trunks and brass latch plates.
  for (const [a,b,h,w] of [[-2.074,4.697,.408,.97],[-1.954,4.016,.444,.829],[1.916,-3.429,.572,.795]]) {
    box(m.walnut,x+a,platform+h/2,b,w,h,.471);
    box(m.oak,x+a,platform+h+.035,b,w+.024,.073,.492);
    for (const s of sides) {
      box(m.brass,x+a+s*w*.327,platform+.572*h,b,.048,h+.118,.502);
      box(m.brass,x+a+s*.086,platform+h-.073,b-.251,.071,.133,.033);
    }
  }
  // Two monochrome student standees. These are anonymous silhouettes
  // cut from the same boards as the other illustrations.
  box(m.plaster,x+2.046,hall+.088,entry+.419,1.235,.176,.37);
  const figures=localFace(x+2.046,entry+.406,0);
  for (const sign of sides) {
    const p=(a:number,b:number,d=0) => figures(sign*(.291+a),hall+.172+b*(sign>0?1.05:.969),d);
    const patch=(a:number,b:number,y:number,c:number,d:number,h:number) => {
      const q=parts(m.frame);
      if(sign>0) q.quad(p(a,y),p(b,y),p(d,h),p(c,h));
      else q.quad(p(b,y),p(a,y),p(c,h),p(d,h));
    };
    for (const i of sides) {
      const u=i*.105;
      patch(u-.062,u+.062,0,u-.073,u+.08,.88);
      patch(u-.096,u+.068,.013,u-.074,u+.062,.117);
      patch(i*.221-.042,i*.221+.042,.791,i*.166-.05,i*.166+.05,1.35);
    }
    patch(-.191,.186,.673,-.151,.151,1.394);
    patch(-.081,.083,1.39,-.122,.111,1.636);
    patch(-.123,.119,1.632,-.072,.069,1.691);
    patch(-.189,.196,1.242,-.079,.076,1.433);
    parts(m.paper).triangle(p(sign*-.064,1.414,.007),p(0,1.221,.007),p(sign*.068,1.414,.007));
    rod(m.ash,p(-.087,1.292,.012),p(.073,1.057,.012),.024);
    rod(m.ash,p(.089,1.286,.012),p(-.018,1.167,.012),.022);
    box(m.walnut,p(.182,.476)[0],p(0,.529)[1],entry+.446,.242,.352,.139);
  }
  // Cast-iron lantern on the narrow side of the quay.
  const u=x+.602, z=entry+1.269;
  post(m.black,u,z,hall,hall+.348,.169,.105);
  post(m.frame,u,z,hall+.31,hall+2.337,.047,.03);
  post(m.frame,u,z,hall+2.301,hall+2.414,.056,.104,5);
  post(m.warm,u,z,hall+2.398,hall+2.698,.088,.142,5);
  post(m.black,u,z,hall+2.679,hall+2.817,.188,.034,5);
  post(m.black,u,z,hall+2.817,hall+2.879,.023);
  const unit=x-6.538, d=entry-.226;
  box(m.black,unit,hall+.827,d,.815,1.654,.64);
  box(m.silver,unit,1.371,d-.333,.653,.718,.039);
  box(m.frame,unit,1.252,d-.369,.545,.424,.041);
  box(m.aqua,unit,1.587,d-.366,.211,.161,.032);
  box(m.frame,unit,1.023,d-.451,.598,.047,.209);
}

function stage({m,box,parts,rod,ringBuoy}:Pier) {
  const a=entry+.165, b=exit-.165, edge=x+.872;
  box(m.floor,x-.835,hall+.081,(a+b)/2,3.867,.176,b-a);
  box(m.roof,x-.835,platform-.019,(a+b)/2,3.885,.038,b-a);
  box(m.walnut,edge+.233,hall+.071,(a+b)/2,.066,.115,b-a);
  const y=platform+1.056;
  for (let i=0;i<9;i++) {
    const z=a+.679+i*1.437;
    box(m.paper,edge,y-.528,z,.144,1.056,.144);
    box(m.ash,edge,y,z,.165,.033,.16);
    if (i===0) {
      ringBuoy(edge-.079,platform+.432,z-.129,.391);
      continue;
    }
    if (i!==4&&i!==5) {
      const p=(t:number):Vec3=>[edge,y-.102-.217*4*t*(1-t),z-1.437+1.437*t];
      for (let j=0;j<8;j++) rod(m.silver,p(j/8),p((j+1)/8),.033);
    }
    if (i===7) ringBuoy(edge+.119,platform+.378,z-.245,Math.PI/2);
  }
  for (let j=0;j<7;j++) box(m.walnut,edge+.081,platform+.112+j*.154,.754,.137,.113,2.895);
  for (const s of sides) box(m.walnut,edge+.088,platform+.562,.754+s*1.419,.188,1.14,.189);
  box(m.walnut,edge-.107,platform+.837,.754,.351,.284,2.802);
  box(m.green,edge-.109,platform+.998,.754,.355,.168,2.693);
  for (let i=-9;i<=9;i++) {
    const x=edge-.101+.077*Math.sin(2*i),z=.754+i*.137;
    const y=platform+1.076+.009*Math.cos(i);
    const bud=(j:number):Vec3=>{
      const a=i+j*Math.PI/5,r=j%2 ? .092 : .049;
      return [x+Math.cos(a)*r,y+(j%2 ? .069 : .032),z+Math.sin(a)*r];
    };
    for (let j=0;j<10;j++) parts(m.bloom).triangle([x,y,z],bud(j+1),bud(j));
    parts(m.amber).triangle([x-.022,y+.019,z-.018],[x,y+.026,z+.021],[x+.017,y+.017,z-.014]);
  }
}

export function pierGallery(k:Pier) {
  portals(k);
  displays(k);
  stage(k);
}
