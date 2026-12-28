import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { levels, type Atelier, type Finish } from './space-shanghai-aurora-museum-kit';

const floor=levels[1];

// Southern Dynasties guardian at the gallery entrance. Its preserved height
// is 1.18 m. The two horns, folded wings and beard identify this sculpture.
// https://www.sohu.com/a/396114513_786042
function guardian(k:Atelier) {
  const {m,g,egg,box,beam}=k,x=1.394,z=3.856,y=floor+.563;
  const at=(u:number,h:number,v:number):Vec3=>[x+u,y+h,z+v];
  const part=(u:number,h:number,v:number,size:Vec3,angle=0,n=0,material:Finish=m.loess) =>
    egg(at(u,h,v),size,material,angle,n);
  const carved=(p:Vec3[],r:number,material:Finish=m.loess) => {
    const curve=new THREE.CatmullRomCurve3(p.map(t=>new THREE.Vector3(...at(...t))));
    g.add(new THREE.TubeGeometry(curve,6,r,5,false),material);
  };
  box(x,floor+.058,z,2.382,.102,1.269,m.ink);
  box(x,floor+.3,z,2.269,.419,1.186,m.teal);
  box(x,y-.032,z,2.304,.064,1.227,m.basalt);
  box(x+.7,y-.185,z+.611,.328,.178,.024,m.paper);
  box(x+.614,y-.129,z+.625,.134,.008,.009,m.ink);
  for (const side of [-1,1]){
    const a=x+side*1.44;
    for(const sign of [-1,1]){
      k.post(a,floor+.261,z+.903*sign,.014,.509,m.ink,6);
      k.post(a,floor+.034,z+.903*sign,.067,.058,m.basalt,8);
    }
    beam([a,floor+.493,z-.899],[a,floor+.493,z+.899],.014,m.ink);
    beam([x-1.437,floor+.493,z+side*.903],[x+1.437,floor+.493,z+side*.903],.014,m.ink);
  }
  part(-.034,.509,0,[.631,.263,.234],.07,1);
  part(.318,.638,0,[.249,.404,.242],.202,1);
  part(.424,.928,0,[.249,.193,.203],.289,1);
  part(.588,.992,0,[.162,.097,.146],.264,1);
  part(.571,.888,0,[.167,.049,.138],.222,0,m.basalt);
  part(.556,.847,0,[.153,.058,.14],.121,1);
  part(.501,.693,0,[.089,.163,.101],-.223,1);
  for(let j=-1;j<=1;j++)carved([[.595,.847,j*.039],[.593,.71,j*.044],[.507,.587,j*.051]],.009,m.basalt);
  for(const side of [-1,1]){
    const d=.147*side;
    for(const a of [-1,1]) {
      const shoulder=a*.361,leg=shoulder+.11*side*a;
      part(shoulder,.388,d,[.174,.263,.109],side*.28,1);
      part(leg,.184,d,[.086,.187,.07],-.256*side,1);
      part(leg+.021,.049,d,[.123,.053,.093],0,1);
      for(const v of [-.043,0,.043])part(leg+.09,.043,d+v,[.062,.041,.027]);
    }
    part(.495,1.002,d,[.061,.052,.038],.22);
    part(.512,.997,d*1.145,[.039,.019,.019],.131,1,m.basalt);
    part(.64,.941,d*.777,[.019,.049,.017],.354,1,m.limestone);
    part(.331,1.031,d*1.052,[.104,.04,.039],-.46);
    carved([[.475,1.041,.094*side],[.351,1.127,.125*side],[.236,1.146,.096*side],
      [.158,1.077,.084*side]],.032);
    for(let i=0;i<5;i++){
      const h=.436+.047*i;
      part(.031-i*.047,h,.217*side,[.235,.044,.025],-.421+i*.053);
    }
    carved([[.28,.554,.24*side],[.072,.734,.193*side],[-.183,.708,.159*side]],.026);
  }
  carved([[-.519,.588,0],[-.657,.544,-.021],[-.744,.373,-.065],[-.672,.213,-.121]],.051);
}

// Two wheels, axle, independent shafts and a standing driver describe the
// Eastern Han cart. The proportions are taken from the museum workshop.
// https://www.auroramuseum.cn/zh/events/1060
function cart(k:Atelier) {
  const {m,g,egg,beam,box,panel,profile}=k, x=-4.76,z=3.727,y=floor+.902;
  box(x-.37,floor+.426,z,3.627,.844,1.721,m.teal);
  box(x-.37,y-.041,z,3.694,.082,1.805,m.paper);
  box(x-.37,y+1.704,z,3.694,.129,1.805,m.ink);
  box(x-.37,y+1.626,z,3.448,.022,1.616,m.track);
  for(const s of [-1,1]) {
    panel([x-.37,y+.823,z+s*.884],3.653,1.648,0,m.pane);
    panel([x-.37+1.827*s,y+.823,z],1.769,1.648,Math.PI/2,m.pane);
    for(const b of [-1,1])box(x-.37+1.827*s,y+.816,z+b*.884,.021,1.654,.021,m.bronze);
  }
  const at=(u:number,h:number,v=0):Vec3=>[x+u,y+h,z+v];
  egg(at(.279,.541),[.401,.16,.127],m.clay,.027,1);
  egg(at(.561,.762),[.124,.275,.103],m.clay,.339,1);
  egg(at(.722,.929),[.169,.096,.087],m.clay,-.381,1);
  egg(at(.824,.866),[.095,.069,.083],m.loess,-.361,1);
  egg(at(.499,.84),[.049,.218,.062],m.walnut,.426,1);
  egg(at(-.122,.433),[.046,.237,.039],m.walnut,-.284,1);
  for (const s of [-1,1]){
    egg(at(.622,1.038,s*.046),[.027,.079,.019],m.clay,.243);
    egg(at(.71,.972,s*.063),[.021,.014,.012],m.ink);
    for(const a of [-1,1]){
      const u=.294+a*.246;
      egg(at(u,.407,s*.074),[.089,.169,.068],m.clay,.13*s,1);
      beam(at(u,.339,s*.076),at(u-.038*s,.051,s*.09),.055,m.clay,.046);
      egg(at(u-.033*s,.037,s*.09),[.066,.042,.049],m.walnut);
    }
    beam(at(-1.359,.387,s*.266),at(.457,.506,s*.19),.029,m.walnut);
    const wheel=at(-1.063,.294,s*.377);
    g.add(new THREE.TorusGeometry(.271,.022,5,22),m.clay,wheel);
    for(let j=0;j<7;j++){
      const a=j*Math.PI/7;
      const p=(r:number):Vec3=>[wheel[0]+r*Math.cos(a),wheel[1]+r*Math.sin(a),wheel[2]];
      beam(p(-.265),p(.265),.016,m.clay);
    }
    egg(wheel,[.063,.063,.061],m.walnut);
    box(x-1.039,y+.522,z+s*.291,.646,.238,.036,m.clay);
    beam(at(-.91,.869,s*.104),at(.805,.89,s*.075),.009,m.basalt);
  }
  box(x-1.057,y+.304,z,.069,.063,.91,m.clay);
  box(x-1.045,y+.385,z,.661,.098,.642,m.clay);
  box(x-1.354,y+.483,z,.041,.198,.565,m.clay);
  beam(at(.463,.526,-.229),at(.463,.526,.229),.052,m.loess);
  profile(x-1.046,y+.427,z,[[.168,0],[.094,.23],[.118,.367],[.049,.406]],m.clay,10);
  egg(at(-1.046,.943),[.088,.116,.087],m.loess,0,1);
  egg(at(-1.07,1.041),[.091,.048,.099],m.walnut);
  for(const s of [-1,1])egg(at(-.985,.81,.101*s),[.137,.058,.052],m.clay,.367,1);
}

function ensemble(k:Atelier){
  const {m,g,box,panel,beam,egg,profile}=k,y=floor+.989;
  // Court musicians occupy the end of the gallery. The carved instruments
  // are static pieces, paired by posture.
  for(const index of [0,1]){
    const x=-9.784+index*6.512;
    box(x,y-.5,-5.231,6.153,.974,1.257,m.basalt);
    box(x,y-.039,-5.231,6.17,.078,1.279,m.limestone);
    box(x,y+.763,-5.849,6.16,1.571,.039,m.vermilion);
    box(x,y+2.199,-5.231,6.151,1.318,1.251,m.teal);
    box(x,y+1.529,-5.206,6.012,.029,1.01,m.track);
    panel([x,y+.756,-4.621],6.143,1.545,0,m.pane);
    for(let i=0;i<4;i++){
      const u=x+(i-1.5)*1.337,z=-5.181+.077*(i%2);
      const cloth=(i+index)%2?m.clay:m.loess;
      profile(u,y,z,[[.192,0],[.179,.064],[.108,.351],[.128,.497],[.064,.54]],cloth,8);
      egg([u,y+.632,z],[.091,.12,.088],m.paper,.073*i-.134,1);
      egg([u,y+.706,z-.017],[.112,.081,.097],m.walnut,0,1);
      egg([u-.048,y+.777,z-.011],[.071,.067,.074],m.walnut);
      for(const t of [-1,1])egg([u+t*.116,y+.434,z+.07],[.061,.109,.076],cloth,t*.708);
      if((i+index)%2){
        egg([u-.041,y+.347,z+.161],[.091,.127,.044],m.vermilion,-.518,1);
        beam([u-.062,y+.311,z+.163],[u+.149,y+.627,z+.175],.031,m.walnut);
      } else {
        beam([u-.168,y+.593,z+.132],[u+.204,y+.565,z+.137],.022,m.walnut);
      }
      box(u,y+.039,z+.429,.238,.067,.019,m.bronze);
    }
  }
  // Vertical planted light well, contained behind a low stone curb.
  box(-14.453,floor+1.83,4.17,.159,3.646,7.94,m.serpent);
  box(-14.125,floor+.186,4.17,.614,.36,8.117,m.slate);
  box(-14.173,floor+3.621,4.17,.563,.097,8.12,m.cove);
  for(let j=0;j<8;j++)for(let i=0;i<14;i++){
    const u=-14.337+.072*Math.sin(i+j),h=floor+.547+.386*j+.074*Math.cos(i*4+j),z=.515+.558*i+.115*(j%2);
    const leaf=new THREE.PlaneGeometry(.567,.268).rotateZ(.681*Math.sin(j+i)).rotateY(Math.PI/2-.24*Math.cos(i+j));
    g.add(leaf,(i*3+j)%5?m.jade:m.serpent,[u,h,z]);
  }
}

export function pottery(k:Atelier) {
  guardian(k);
  cart(k);
  ensemble(k);
}
