import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { belt, localFace, panel, ribbon, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { riverWindows } from './space-bund-broadway-salon';
import { lobby } from './space-bund-broadway-lobby';
import { marquee } from './space-bund-broadway-marquee';
import { cladding, frontZ, mirrored, opening, sides, storey, storeys, type Bay, type House } from './space-bund-broadway-wall';

function pavement(h: House) {
  const {g,steel,copper}=h;
  const stones=h.pavers;
  const points: Plan=[[-28.19,-18.04],[28.19,-18.04],[38.01,-8.22],[38.01,8.22],
    [28.19,18.04],[-28.19,18.04],[-38.01,8.22],[-38.01,-8.22]];
  g.extrude({points},-.163,.301,stones);
  belt(g,points,.063,.175,.2,h.ledge,-.03);
  for (const s of sides) {
    for (let i=-30;i<=30;i++) {
      const x=i*.91;
      if (Math.abs(x)<5 && s>0) continue;
      g.box([.012,.022,2.332],[x,.132,16.765*s],copper);
    }
    for (const x of [-20.44,-5.37,6.805,20.44]) {
      g.box([.684,.026,.406],[x,.141,s*17.549],h.bronze);
      for (let i=-4;i<=4;i++) g.box([.033,.022,.369],[x+i*.069,.161,s*17.549],steel);
    }
  }
}

function steps(h: House) {
  const {g,granite,steel,bronze}=h;
  const f=localFace(0,frontZ,0);
  for (let i=0;i<3;i++) {
    const depth=2.121-i*.327, height=.142*(i+1);
    panel(g,f,[8.824,height+.008,depth],[0,.132+height/2,depth/2-.12],granite);
    panel(g,f,[8.857,.028,depth+.033],[0,.138+height,depth/2-.106],h.copper);
    panel(g,f,[8.634,.013,.03],[0,.157+height,depth-.168],steel);
  }
  const slope=(u:number) => [f(u,.579,-.05),f(u,.579,.27),f(u,.147,2.044)];
  ribbon(g,slope(5.463),slope(4.432),granite);
  for (const x of [4.432,5.463]) {
    const edge=slope(x);
    const foot=edge.map(([a,,z]): [number,number,number] => [a,.133,z]);
    if (x>5) ribbon(g,foot,edge,granite);
    else ribbon(g,edge,foot,granite);
    g.beam(edge[1],edge[2],.033,steel);
  }
  for (let i=0;i<9;i++) {
    const d=.36+i*.186;
    panel(g,f,[.947,.011,.018],[4.948,.586-.243*(d-.27),d],bronze);
  }
}

function doors(h: House) {
  const {g,bronze,steel,glass,granite,quads}=h;
  const z=frontZ-.642, y=.578, top=3.164;
  const f=localFace(0,frontZ,0);
  for (const s of sides) {
    panel(g,f,[.574,3.648,.372],[s*2.798,2.254,.035],granite);
    panel(g,f,[.095,2.743,.711],[s*2.519,1.948,-.284],bronze);
    panel(g,f,[.092,2.661,.152],[s*1.444,1.891,-.626],steel);
    const left=s===1 ? 1.48 : -2.481;
    cladding(h,f,glass,left,left+1.001,y,top,-.633);
    panel(g,f,[1.01,.175,.142],[s*1.983,.675,-.626],bronze);
    panel(g,f,[1.012,.095,.142],[s*1.986,3.126,-.626],steel);
    panel(g,f,[.039,.78,.063],[s*1.607,1.656,-.537],steel);
    for (const end of [-.362,.362]) panel(g,f,[.051,.048,.174],[s*1.607,1.656+end,-.553],steel);
  }
  panel(g,f,[5.061,.156,1.029],[0,3.266,-.277],bronze);
  panel(g,f,[5.206,.702,.538],[0,3.654,-.155],h.stone);
  // Curved side screens enclose the revolving leaves. Keep two clear
  // entry sectors so the lobby can be seen through the drum.
  for (const s of sides) {
    const arc=(i: number,b:number): [number,number,number] => {
      const a=(i/12-.5)*1.796;
      return [s*1.393*Math.cos(a),b,z+1.393*Math.sin(a)];
    };
    for (let i=0;i<12;i++) {
      quads.add(glass,arc(i,y),arc(i,top),arc(i+1,top),arc(i+1,y));
      g.beam(arc(i,y+.048),arc(i+1,y+.048),.089,bronze);
    }
    for (const i of [0,6,12]) g.beam(arc(i,y),arc(i,top),.073,steel);
  }
  for (const [level,radius,thick] of [[3.243,1.457,.241],[3.391,1.524,.063],[3.115,1.472,.055]]) {
    g.add(new THREE.CylinderGeometry(radius,radius,thick,32),level>3.3 ? steel : bronze,[0,level,z]);
  }
  // Concentric brass bands on the canopy and beneath the door drum.
  for (const [r,b] of [[1.466,3.155],[1.464,3.32],[1.399,.588],[1.288,3.075]]) {
    g.add(new THREE.TorusGeometry(r,.016,5,32).rotateX(Math.PI/2),h.brass,[0,b,z]);
  }
  for (let i=0;i<8;i++) {
    const a=i*Math.PI/4+.191;
    const at: Vec3=[1.064*Math.cos(a),3.066,z+1.064*Math.sin(a)];
    g.add(new THREE.CylinderGeometry(.086,.086,.047,12),h.brass,at);
    g.add(new THREE.CylinderGeometry(.059,.066,.024,12),h.lamp,[at[0],at[1]-.027,at[2]]);
  }
  g.add(new THREE.CylinderGeometry(.088,.088,2.61,12),steel,[0,1.863,z]);
  for (let i=0;i<3;i++) {
    const f=localFace(0,z,.39+2*Math.PI*i/3);
    cladding(h,f,glass,.08,1.355,y,3.113);
    panel(g,f,[.061,2.546,.072],[1.345,1.857,0],bronze);
    panel(g,f,[1.286,.104,.059],[.701,y+.064,0],steel);
    panel(g,f,[.573,.036,.098],[.945,1.66,.054],steel);
    for (const u of [.674,1.213]) {
      panel(g,f,[.061,.092,.029],[u,1.66,.018],h.brass);
    }
    for (const b of [1.421,1.482]) {
      cladding(h,f,h.brass,.088,1.329,b,b+.013,.008);
    }
  }
}

function flowers(h: House, x: number, width: number) {
  const {g,stone,leaves,flower,quads}=h;
  const n=Math.floor(width/.553);
  const pitch=width/n;
  g.box([width+.032,.069,.357],[x,.55,frontZ+.104],h.copper);
  for (let i=0;i<n;i++) {
    const u=x+(i-(n-1)/2)*pitch, z=frontZ+.122;
    g.box([pitch-.038,.184,.29],[u,.675,z],stone);
    g.box([pitch-.064,.03,.275],[u,.778,z],h.reveal);
    g.box([pitch-.018,.029,.038],[u,.774,z+.14],h.ivory);
    for (let j=-1;j<=1;j++) {
      const seed=i*2.16+j*4.41+x, at=u+j*.154, rise=1.083+.091*Math.sin(seed);
      // A narrow, bending leaf and two tiers of blooms per stem. Only the
      // petals and leaves face outwards, leaving gaps through to the salon.
      for (let k=0;k<5;k++) {
        const a=k*1.257+seed;
        const blade=(r:number,v:number,w:number): Vec3 => [
          at+r*Math.cos(a)-w*Math.sin(a),v,z+r*Math.sin(a)+w*Math.cos(a),
        ];
        const mid=.932+.048*Math.sin(3*a);
        const l=blade(.071,mid,-.031),r=blade(.071,mid,.031);
        quads.add(leaves,blade(0,.773,-.01),blade(0,.773,.01),r,l);
        quads.add(leaves,l,r,blade(.162,mid-.029,.004),blade(.162,mid-.029,-.004));
      }
      const lean=.051*Math.sin(seed*1.5);
      quads.add(leaves,[at-.006,.787,z],[at+.006,.787,z],[at+lean+.006,rise,z],[at+lean-.006,rise,z]);
      for (const side of sides) {
        const x0=at+lean*side*.72, y0=rise+(side-1)*.037, z0=z+.052+.041*Math.cos(seed+side);
        const start=at+lean*(y0-.032-.787)/(rise-.787);
        quads.add(leaves,[start-.004,y0-.032,z],[start+.004,y0-.032,z],
          [x0+.005,y0,z0-.006],[x0-.005,y0,z0-.006]);
        const petal=(a:number,r:number,d:number): Vec3 => [x0+r*Math.cos(a),y0+r*Math.sin(a),z0+d];
        for (let k=0;k<5;k++) {
          const a=1.257*k+seed;
          quads.add(flower,petal(a,.001,-.017),petal(a-.67,.036,.009),
            petal(a,.061,.014),petal(a+.67,.036,.009));
        }
        quads.add(h.ivory,[x0-.009,y0,z0],[x0,y0-.016,z0+.014],
          [x0+.009,y0,z0],[x0,y0+.008,z0+.007]);
      }
    }
  }
}

// Each diagonal pier continues through the plinth. Its two display windows
// have full-height cut stone surrounds and a narrow central door.
export function plinth(h: House, f: Face, w: number) {
  const {g,stone,granite,bronze}=h;
  cladding(h,f,stone,-w/2,w/2,.112,storey(1));
  for (const s of sides) {
    const x=s*3.83;
    panel(g,f,[2.519,3.595,.072],[x,1.941,.035],h.reveal);
    for (const d of sides) panel(g,f,[.155,3.563,.215],[x+d*1.197,1.931,.113],stone);
    panel(g,f,[2.207,3.451,.097],[x,1.911,.126],bronze);
    for (const side of sides) {
      const u=x+side*.512;
      panel(g,f,[.987,2.793,.061],[u,1.707,.179],h.lacquer);
      cladding(h,f,h.glass,u-.443,u+.443,.387,2.811,.223);
      for (const d of sides) panel(g,f,[.028,2.441,.026],[u+.451*d,1.602,.223],h.frame);
      for (const b of [.384,2.811]) panel(g,f,[.892,.028,.03],[u,b,.22],h.frame);
      for (const b of [1.074,1.645]) panel(g,f,[.113,.043,.063],[x+.079*side,b,.239],h.brass);
      panel(g,f,[.032,.464,.12],[x+.073*side,1.353,.245],h.brass);
      panel(g,f,[1.018,.081,.097],[u,.241,.204],h.frame);
      panel(g,f,[1.021,.074,.086],[u,3.095,.19],h.frame);
      g.beam(f(x+.234*side,2.931,.223),f(x+.068*side,2.988,.223),.032,h.brass);
      g.beam(f(x+.249*side,2.868,.223),f(x+.082*side,2.943,.223),.029,h.brass);
    }
    panel(g,f,[2.182,.143,.139],[x,3.546,.174],stone);
    panel(g,f,[1.163,3.62,.266],[s*1.439,1.946,.088],granite);
    panel(g,f,[.237,1.025,.139],[s*1.437,2.795,.248],h.lamp);
    for (const a of sides) {
      panel(g,f,[.301,.056,.194],[s*1.437,2.795+a*.523,.257],bronze);
      panel(g,f,[.039,1.055,.176],[s*1.437+a*.129,2.795,.243],h.frame);
    }
    panel(g,f,[1.477,1.572,.184],[s*1.441,4.391,.071],stone);
    for (const t of [0,.172]) {
      panel(g,f,[.191,1.623,.216],[s*(1.032+t),4.386,.166-t*.42],stone);
    }
  }
  panel(g,f,[1.796,3.219,.126],[0,1.722,.061],bronze);
  panel(g,f,[1.509,2.982,.047],[0,1.721,.148],h.lacquer);
  cladding(h,f,h.glass,-.727,.727,.309,3.061,.179);
  panel(g,f,[.04,2.926,.074],[0,1.715,.194],h.frame);
  panel(g,f,[1.648,.113,.069],[0,.281,.192],h.frame);
  panel(g,f,[1.74,.097,.147],[0,3.072,.194],h.frame);
  panel(g,f,[1.822,.12,.152],[0,3.254,.128],stone);
  for (const s of sides) panel(g,f,[.036,.446,.062],[s*.149,1.242,.197],h.brass);
}

function windows(h: House, f: Face, w: number, east: boolean, south: boolean) {
  const {g,granite,bronze,stone,ledge}=h;
  const bays: Bay[]=east ? mirrored([[4.637,3.634,2]]) :
    mirrored([[8.42,5.83,3],[15.68,5.74,3],[22.856,5.988,3]]);
  let left=-w/2;
  for (const [x,width,count] of bays) {
    const a=x-width/2,b=x+width/2;
    if (x>0 && left<0) {
      cladding(h,f,granite,left,-2.58,.108,3.524);
      left=2.58;
    }
    cladding(h,f,granite,left,a,.108,3.524);
    cladding(h,f,granite,a,b,.108,.578);
    opening(h,f,[x,width,count],.578,3.524,1,south?'door':'shop');
    if (south) flowers(h,x,width-.073);
    left=b;
  }
  cladding(h,f,granite,left,w/2,.108,3.524);
  if (!south) {
    opening(h,f,[0,5.16,4],.12,3.524,1,'shop');
    panel(g,f,[6.218,.42,1.593],[0,3.862,.696],bronze);
    panel(g,f,[5.832,.059,1.355],[0,3.64,.703],h.lamp);
  }
  const fascia=south ? 2.59 : 0;
  for (const s of sides) {
    const span=w/2-fascia;
    panel(g,f,[span,1.676,.166],[s*(fascia+span/2),4.362,.023],stone);
    for (const x of east ? [2.721,6.953] : [12.094,19.199,26.47]) {
      panel(g,f,[.368,1.288,.149],[x*s,2.866,.11],bronze);
      panel(g,f,[.289,1.254,.201],[x*s,2.871,.179],h.lamp);
    }
  }
  if (south) cladding(h,f,stone,-2.59,2.59,3.925,storey(1));
  const ribbons=east ? mirrored([[3.494,5.51,3]]) :
    mirrored([[8.422,6.165,3],[14.746,4.881,2],[21.832,7.351,3]]);
  storeys(h,f,w,2,3,ribbons,'hall');
  panel(g,f,[w,.269,.184],[0,5.167,.122],ledge);
  panel(g,f,[w,.056,.216],[0,5.001,.127],bronze);
  panel(g,f,[w,.126,.321],[0,12.1,-.038],stone);
  for (const n of [2,3]) panel(g,f,[w,.066,.115],[0,storey(n)-.794,.049],bronze);
  if (south) {
    for (const s of sides) {
      for (let i=0;i<31;i++) {
        const x=s*(i+.5)*.538;
        panel(g,f,[.052,.267,.08],[x,5.167,.228],stone);
        const rosette=new THREE.CylinderGeometry(.101,.101,.063,8).rotateX(Math.PI/2);
        g.add(rosette,stone,f(x+s*.181,5.167,.227));
      }
    }
  }
}

export function podium(h: House, font: Font) {
  pavement(h);
  for (const s of sides) {
    const main=localFace(0,s*frontZ,s===1?0:Math.PI);
    windows(h,main,54.46,false,s===1);
    windows(h,localFace(s*35.58,0,-s*Math.PI/2),14.64,true,false);
  }
  const front=localFace(0,frontZ,0);
  steps(h);
  doors(h);
  marquee(h,front,font);
  riverWindows(h);
  lobby(h);
}
