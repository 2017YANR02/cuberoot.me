import * as THREE from 'three';
import { localFace, panel } from './space-shanghai-block';
import { pianoGallery, plant } from './space-bund-broadway-gallery';
import { cladding, sides, type House } from './space-bund-broadway-wall';

function pendant(h: House, x:number, z:number, y:number) {
  const {g,brass,lamp,steel}=h;
  const round=(top:number,base:number,height:number,centre:number,m:THREE.Material) =>
    g.add(new THREE.CylinderGeometry(top,base,height,16),m,[x,centre,z]);
  round(.142,.107,.091,y-.045,brass);
  round(.024,.024,.286,y-.191,brass);
  round(.262,.181,.208,y-.425,lamp);
  round(.274,.271,.032,y-.318,brass);
  round(.408,.224,.441,y-.744,lamp);
  round(.418,.425,.032,y-.521,brass);
  round(.251,.238,.034,y-.962,brass);
  round(.225,.069,.104,y-1.036,lamp);
  round(.036,.009,.081,y-1.117,brass);
  for (let i=0;i<16;i++) {
    const a=i*Math.PI/8;
    const u=Math.cos(a),v=Math.sin(a);
    g.beam([x+.421*u,y-.531,z+.421*v],[x+.229*u,y-.965,z+.229*v],.012,steel);
    g.beam([x+.269*u,y-.307,z+.269*v],[x+.192*u,y-.516,z+.192*v],.011,brass);
    const crystal=new THREE.OctahedronGeometry(.056).scale(.57,1.67,.57);
    g.add(crystal,lamp,[x+.408*u,y-.499,z+.408*v]);
  }
}

function ceiling(h: House) {
  const {g,ivory,lamp}=h;
  g.box([21.86,.196,19.9],[0,5.02,5.75],ivory);
  for (const [x,z,width,depth] of [[0,3.074,4.71,13.61],[-7.25,5.1,6.07,9.81],
    [7.25,5.81,6.07,6.71],[0,13.17,7.84,3.942]]) {
    for (const d of sides) {
      for (let j=0;j<3;j++) {
        const y=4.506+j*.071, w=width-j*.097, l=depth-j*.097;
        g.box([w+.29,.076,.234],[x,y,z+d*l/2],ivory);
        g.box([.234,.076,l],[x+d*w/2,y,z],ivory);
      }
      g.box([width,.067,.088],[x,4.714,z+d*(depth/2-.156)],lamp);
      g.box([.088,.067,depth-.195],[x+d*(width/2-.156),4.713,z],lamp);
      const n=Math.floor(depth/1.7);
      for (let i=0;i<n;i++) {
        const p: [number,number,number]=[x+d*(width/2-.588),4.911,z+((i+.5)/n-.5)*depth];
        g.add(new THREE.CylinderGeometry(.086,.086,.044,12),lamp,p);
      }
    }
  }
  for (const z of [-2.11,2.901,7.91]) pendant(h,0,z,4.952);
  for (const s of sides) pendant(h,s*7.338,5.465,4.942);
}

function elevator(h: House) {
  const {g,wood,lacquer,steel,brass,lamp}=h;
  const f=localFace(0,-3.816,0);
  panel(g,f,[6.897,3.784,.176],[0,2.931,-.076],wood);
  for (const side of sides) {
    const u=side*1.95;
    panel(g,f,[1.494,2.64,.147],[u,2.349,.086],lacquer);
    for (const d of sides) {
      panel(g,f,[.636,2.544,.049],[u+d*.323,2.314,.179],steel);
      panel(g,f,[.077,2.717,.229],[u+d*.721,2.362,.152],brass);
      if (side<0) continue;
      panel(g,f,[.716,2.618,.162],[d*.362,2.346,.094],lacquer);
      panel(g,f,[.399,1.589,.032],[d*.371,2.425,.193],h.glass);
      panel(g,f,[.061,1.336,.069],[d*.215,2.339,.253],brass);
    }
    panel(g,f,[1.535,.093,.191],[u,3.712,.158],brass);
    panel(g,f,[.651,.322,.104],[u,4.031,.163],lacquer);
    panel(g,f,[.203,.056,.054],[u,4.031,.238],lamp);
    panel(g,f,[.123,.332,.094],[side*.981,2.22,.216],steel);
    for (const dir of sides) {
      g.add(new THREE.CylinderGeometry(.025,.025,.029,10).rotateX(Math.PI/2),lamp,f(side*.981,2.218+dir*.066,.272));
    }
    plant(h,side*3.211,1.035,-3.072,1.41,true);
  }
}

function reception(h: House) {
  const {g,wood,brass,ivory,lamp,lacquer}=h;
  const desk=localFace(-7.23,.942,0);
  panel(g,desk,[6.382,3.921,.197],[0,2.962,-1.942],wood);
  panel(g,desk,[6.107,.868,.126],[0,2.937,-1.798],brass);
  for (let i=-5;i<=5;i++) {
    const x=i*.535;
    panel(g,desk,[.492,.732,.085],[x,2.942,-1.672],wood);
    panel(g,desk,[.23,.028,.344],[x,3.286,-1.527],lamp);
    const plate=new THREE.CylinderGeometry(.179,.124,.052,12).rotateX(Math.PI/2);
    g.add(plate,ivory,desk(x,2.889,-1.498));
    g.add(new THREE.CylinderGeometry(.108,.101,.024,12).rotateX(Math.PI/2),h.copper,desk(x,2.889,-1.454));
  }
  panel(g,desk,[5.714,1.02,.684],[0,1.557,-.112],wood);
  for (const y of [1.117,1.909,2.004]) panel(g,desk,[5.751,.038,.051],[0,y,.251],brass);
  panel(g,desk,[5.927,.137,.891],[0,2.129,-.102],lacquer);
  for (const u of [-2.244,-.439,1.749]) {
    panel(g,desk,[.506,.334,.089],[u,2.493,-.064],lacquer);
    panel(g,desk,[.062,.268,.051],[u,2.313,-.046],h.steel);
    panel(g,desk,[.283,.026,.171],[u,2.208,-.023],brass);
  }
  for (const u of [-1.49,1.49]) {
    panel(g,desk,[.062,.597,.071],[u,2.502,.058],brass);
    g.add(new THREE.CylinderGeometry(.181,.247,.277,12),lamp,desk(u,2.886,.058));
  }
  // Two rope barriers between turned brass stanchions.
  for (const u of [-2.206,0,2.206]) {
    for (const [r,height,y] of [[.163,.06,1.067],[.027,.841,1.517],[.067,.047,1.959]]) {
      g.add(new THREE.CylinderGeometry(r,r,height,12),brass,desk(u,y,1.253));
    }
    g.add(new THREE.IcosahedronGeometry(.069,1),brass,desk(u,2.031,1.253));
  }
  for (const d of sides) {
    const points=[0,.5,1].map(t=>new THREE.Vector3(...desk(d*t*2.206,1.922-1.434*t*(1-t),1.253)));
    g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),14,.029,6,false),wood);
  }
  plant(h,-3.775,1.035,1.081,1.508,true);
}

export function lobby(h: House) {
  const {g,ivory,floor,lacquer,steel}=h;
  g.box([21.624,.313,14.838],[0,.8785,3.168],floor);
  g.box([9.873,.156,5.086],[0,.499,13.127],floor);
  for (let i=0;i<3;i++) {
    const y=1.035-.153*i;
    g.box([5.114,.164,.347],[0,y-.082,10.755+i*.335],h.copper);
    g.box([5.146,.039,.353],[0,y-.013,10.759+i*.335],ivory);
    g.box([5.008,.009,.03],[0,y+.011,10.877+i*.335],steel);
  }
  for (const s of sides) {
    g.box([.219,4.301,14.802],[s*10.811,2.967,3.173],ivory);
    g.box([.177,4.25,5.085],[s*4.97,2.714,13.112],ivory);
    g.box([8.249,4.288,.168],[s*6.684,2.918,10.51],ivory);
    g.box([.913,.746,1.43],[s*3.067,.931,11.269],lacquer);
    plant(h,s*3.074,1.307,11.312,1.067,true);
    for (const z of [-1.905,3.742,9.579]) {
      g.box([1.079,3.89,.921],[s*3.166,2.978,z],ivory);
      g.box([1.107,.141,.949],[s*3.166,1.089,z],lacquer);
      g.box([1.179,.197,1.039],[s*3.166,4.631,z],ivory);
      g.box([1.122,.039,.963],[s*3.166,4.523,z],h.brass);
    }
    g.beam([s*2.471,1.932,10.437],[s*2.471,1.492,11.721],.049,steel,.049,true);
    g.beam([s*2.471,1.492,11.721],[s*2.471,.587,11.721],.051,steel,.051,true);
    g.beam([s*2.471,1.936,10.437],[s*2.471,1.031,10.437],.051,steel,.051,true);
    const niche=localFace(s*4.843,13.479,s*Math.PI/2);
    panel(g,niche,[2.617,3.22,.161],[0,2.233,-.028],h.wood);
    for (let i=-1;i<=1;i++) {
      panel(g,niche,[.701,2.73,.079],[i*.786,2.209,.063],h.bronze);
      cladding(h,niche,h.glass,i*.786-.317,i*.786+.317,1.072,3.346,.134);
      for (let j=0;j<3;j++) {
        const rosette=new THREE.TorusGeometry(.268,.023,5,14).rotateY(Math.PI/2);
        g.add(rosette,h.brass,niche(i*.786,1.446+j*.744,.179));
      }
    }
  }
  g.box([21.652,4.21,.209],[0,2.963,-4.101],ivory);
  ceiling(h);
  elevator(h);
  reception(h);
  pianoGallery(h);
}
