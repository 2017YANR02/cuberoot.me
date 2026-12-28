import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { pi, room, sequence, signs, type Dining } from './space-shanghai-bund05-kit';

function couch(k:Dining,f:Face) {
  const {m,g,box,attach,shadow}=k;
  shadow(f(0,0,.418),.51,1.702);
  box(f,m.black,[0,.071,.442],[3.512,.123,.726]);
  box(f,m.brass,[0,.113,.472],[3.525,.028,.716]);
  box(f,m.leather,[0,.23,.464],[3.589,.235,.805],.067);
  box(f,m.leather,[0,.364,.482],[3.31,.137,.783],.054);
  for (const i of sequence(18)) {
    const x=(i-8.5)*.183;
    box(f,m.leather,[x,.635,.203],[.186,.606,.201],.057,-.124);
    g.beam(f(x-.09,.478,.324),f(x-.09,.887,.271),.007,m.black);
  }
  for (const s of signs)
    box(f,m.leather,[s*1.726,.493,.421],[.185,.81,.806],.076,-.054);
  const bolster=(len:number,r:number,u:number,mat:THREE.Material)=>{
    const geo=new THREE.CylinderGeometry(r,r,len,24).rotateZ(pi/2);
    attach(f,geo,[u,.54,.433],mat);
  };
  bolster(2.61,.116,0,m.linen);
  for (const s of signs) {
    bolster(.076,.12,s*1.207,m.tan);
    bolster(.011,.121,s*1.155,m.brass);
    bolster(.029,.105,s*1.311,m.drape);
    bolster(.012,.036,s*1.331,m.brass);
  }
}

function artwork(k:Dining,f:Face) {
  const {m,box,attach,ellipse,tube}=k;
  // A small relief in a round, gilt cartouche. The reference records
  // the frame shape and colour, not enough detail to trace the painting.
  for (const [x,h,w] of [[-.113,1.721,1.12],[-1.392,1.659,.494],[1.217,1.672,.532]]) {
    box(f,m.black,[x,h,.044],[w,w*.86,.069]);
    box(f,m.blue,[x,h,.087],[w*.932,w*.795,.024]);
    for (const s of signs) {
      box(f,m.brass,[x+s*w*.463,h,.086],[.041,w*.851,.056],.008);
      box(f,m.brass,[x,h+s*w*.393,.087],[w*.946,.047,.058],.01);
      box(f,m.walnut,[x+s*w*.431,h,.097],[.014,w*.717,.026]);
      box(f,m.walnut,[x,h+s*w*.356,.097],[w*.852,.016,.027]);
    }
    const r=w*.309;
    attach(f,new THREE.TorusGeometry(r,.017,6,36),[x,h,.114],m.brass);
    attach(f,new THREE.TorusGeometry(r+.026,.008,5,36),[x,h,.115],m.walnut);
    ellipse(m.brass,f(x+r*.368,h+r*.37,.111),[.101*r,.101*r,.016],1,pi/2);
    for (const i of sequence(4)) {
      const points=sequence(12).map(j=>{
        const a=(j/11-.5)*1.56;
        return f(x+a*r,h+r*(-.342+i*.102+.076*Math.sin(j*.941+i*.93)),.121);
      });
      tube(i%2 ? m.celadon : m.brass,points,r*.017,16,4);
    }
    for (const side of signs) {
      const u=x-r*.24;
      tube(m.linen,[f(u,h+.226*r,.13),f(u+.102*r*side,h+.34*r,.13),
        f(u+.257*r*side,h+.369*r,.13)],.009,6,4);
    }
  }
}

function coffee(k:Dining,f:Face) {
  const {m,g,attach,box,disc,shadow,turn}=k;
  shadow(f(0,0,1.244),.35,.677);
  function oval(r:number,h:number,y:number,mat:THREE.Material) {
    attach(f,new THREE.CylinderGeometry(r,r,h,42).scale(1,1,.453),[0,y,1.244],mat);
  }
  oval(.724,.014,.471,m.brass);
  oval(.731,.023,.488,m.rose);
  for (const s of signs) {
    g.beam(f(s*.477,.129,1.093),f(s*.477,.129,1.412),.022,m.brass);
    g.beam(f(-.488,.125,1.244+s*.151),f(.488,.125,1.244+s*.151),.018,m.brass);
    for (const d of signs) {
      g.beam(f(s*.499,.014,1.244+d*.17),f(s*.421,.463,1.244+d*.129),.021,m.brass);
      disc(m.black,f(s*.499,.012,1.244+d*.17),.016,.019,8);
    }
  }
  box(f,m.walnut,[.216,.512,1.25],[.335,.02,.219]);
  box(f,m.linen,[.207,.525,1.248],[.297,.009,.19]);
  box(f,m.blue,[.224,.531,1.25],[.294,.006,.206]);
  box(f,m.brass,[.193,.536,1.235],[.094,.003,.039]);
  const plant=f(-.29,.4995,1.274);
  disc(m.brass,[plant[0],.557,plant[2]],.059,.115,20,.075);
  turn(m.black,plant,[[.073,.107],[.079,.114],[.079,.13],[.016,.125]],22);
  for (const i of sequence(16)) {
    const a=i*2.4, r=.015*Math.sqrt(i);
    const p=f(-.29+r*Math.sin(a),.656+(16-i)*.004,1.274+r*Math.cos(a));
    g.beam(plant,p,.004,m.green);
    k.ellipse(i%3 ? m.green : m.celadon,p,[.018,.009,.045],0,a,.699);
  }
}

function coatStand(k:Dining) {
  const {m,tube,g,box,disc}=k;
  const f=localFace(-2.595,1.03,-.56);
  for (const s of signs) {
    box(f,m.brass,[s*.336,.057,0],[.034,.033,.49]);
    for (const d of signs) disc(m.black,f(s*.336,.026,d*.199),.026,.052,8);
    g.beam(f(s*.336,.071,0),f(s*.336,1.806,0),.026,m.brass,.026,true);
  }
  tube(m.brass,[f(-.336,1.79),f(-.336,1.91),f(-.293,1.97),f(-.228,1.981),
    f(.234,1.981),f(.293,1.97),f(.336,1.91),f(.336,1.79)],.014,24);
  g.beam(f(-.336,1.663),f(.336,1.663),.023,m.brass,.023,true);
  g.beam(f(-.336,.246),f(.336,.246),.016,m.brass,.016,true);
  for (const i of sequence(6)) {
    const x=-.233+i*.081;
    const hanger=localFace(...([f(x,0)[0],f(x,0)[2],1.023+(i%2)*.116] as const));
    tube(m.pewter,[hanger(-.016,1.668),hanger(-.009,1.69),hanger(.015,1.695),
      hanger(.028,1.667),hanger(.003,1.612),hanger(.002,1.575)],.004,10,4);
    tube(m.walnut,[hanger(-.193,1.473),hanger(-.205,1.493),hanger(-.132,1.527),
      hanger(0,1.579),hanger(.143,1.525),hanger(.205,1.489),hanger(.181,1.472)],.013,14,5);
    g.beam(hanger(-.189,1.472),hanger(.189,1.472),.009,m.brass,.009,true);
  }
}

function teaService(k:Dining) {
  const {m,g,box,disc,turn,tube,shadow}=k;
  const f=localFace(-1.509,5.902,pi);
  box(f,m.black,[0,.063,0],[1.984,.116,.408]);
  box(f,m.walnut,[0,.483,0],[2.106,.751,.501]);
  box(f,m.rose,[0,.869,0],[2.171,.043,.558],.012);
  shadow(f(0,.003),1.066,.32);
  for (const i of sequence(4)) {
    const x=(i-1.5)*.517;
    box(f,m.walnut,[x,.491,.259],[.498,.687,.025]);
    box(f,m.brass,[x+.191*(i%2 ? -1 : 1),.631,.298],[.019,.172,.029],.007);
    box(f,m.brass,[x,.782,.274],[.462,.005,.01]);
  }
  box(f,m.black,[.23,.91,0],[1.201,.032,.397]);
  for (const s of signs) for (const d of signs) {
    const x=.527+.097*s,z=.087*d;
    const p=f(x,.926,z);
    disc(m.white,f(x,.932,z),.059,.012,12,.076);
    turn(m.celadon,p,[[.027,.012],[.033,.015],[.055,.049],[.057,.078],[.051,.078],[.026,.028]],14);
    disc(m.white,f(x,.954,z),.025,.007,10);
  }
  turn(m.celadon,f(.014,.926),[[.071,.001],[.108,.041],[.119,.112],[.074,.162],
    [.081,.171],[.026,.183],[.016,.19]],20);
  disc(m.brass,f(.014,1.122),.021,.026,14);
  tube(m.celadon,[f(-.075,.981),f(-.137,1.022),f(-.187,1.087),f(-.229,1.104)],.018,12,7);
  tube(m.walnut,[f(.088,.981),f(.156,.974),f(.189,1.021),f(.164,1.083),f(.095,1.057)],.016,18,6);
  const v=f(-.761,.891);
  turn(m.white,v,[[.088,0],[.099,.021],[.114,.186],[.046,.261],[.039,.364],[.043,.387]],20);
  for (const i of sequence(7)) {
    const x=-.758+.246*Math.sin(i*2.41), z=.114*Math.cos(i*2.03), y=1.464+.033*i;
    const p=f(x,y,z);
    g.beam(f(-.756,1.224),p,.006,m.green);
    for (const j of sequence(5)) {
      const a=j*2*pi/5;
      k.ellipse(i%2 ? m.linen : m.vermilion,f(x+.039*Math.cos(a),y,z+.039*Math.sin(a)),[.047,.021,.025],0,a,.648);
    }
    k.ellipse(m.brass,p,[.019,.029,.019]);
  }
}

export function salon(k:Dining) {
  const f=localFace(room.right,3.026,pi/2);
  couch(k,f);
  artwork(k,f);
  coffee(k,f);
  coatStand(k);
  teaService(k);
}
