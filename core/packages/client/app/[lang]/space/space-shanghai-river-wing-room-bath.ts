import * as THREE from 'three';
import { both, oval, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Plan, Point } from './space-shanghai-block';
import { detail, fabric } from './space-shanghai-river-wing-room-detail';

function pumps(k: Studio, n: number) {
  const { m, box, disc }=k;
  const { bar }=detail(k);
  bar(m.smoke,0,.105,0,.095*n,.152,.027);
  for(let i=0;i<n;++i) {
    const x=.096*(i-(n-1)/2);
    box([m.tea,m.leaf,m.washed][i],x,.095,.05,.084,.185,.075,.015);
    bar(m.gold,x,.073,.088,.069,.004,.003);
    bar(m.piano,x,.057,.088,.064,.016,.003);
    bar(m.silk,x,.125,.088,.024,.003,.003);
    disc(m.piano,x,.193,.05,.022,.022,.022,1,9);
    disc(m.smoke,x,.217,.05,.008,.035,.008,1,8);
    bar(m.piano,x,.235,.066,.022,.01,.066);
  }
}

function jet(k:Studio, scale=1) {
  const { m, add, rod, disc, tube, ball } = k;
  const r=scale;
  tube(m.silver,[[0,0,0],[0,.054*r,.016*r],[0,.093*r,.089*r],[0,.096*r,.13*r],[0,.076*r,.152*r]],.018*r,10);
  disc(m.silver,0,.013*r,0,.034*r,.026*r,.034*r,.75,11);
  for(const s of both) {
    const x=.114*r*s;
    disc(m.silver,x,.028*r,0,.029*r,.057*r,.029*r,.45,12);
    ball(m.silver,x,.067*r,0,.017*r,.017*r,.017*r,7);
    for (const a of [0,pi/2]) {
      add(m.silver,new THREE.CylinderGeometry(.0047*r,.0047*r,.075*r,6).rotateZ(pi/2).rotateY(a),x,.067*r,0);
      for(const t of both)ball(m.silver,x+.038*r*t*Math.cos(a),.067*r,.038*r*t*Math.sin(a),.007*r,.007*r,.007*r,6);
    }
  }
  rod(m.silver,[0,.01*r,-.044*r],[0,.109*r,-.044*r],.006*r);
  ball(m.silver,0,.111*r,-.044*r,.01*r,.01*r,.01*r,6);
}

function towels(k: Studio, x: number, y: number, z: number, count: number) {
  for(let j=0;j<count;j++){
    k.box(k.m.silk,x+.004*(j%2),y+.043+.079*j,z,.349,.086,.286,.033);
    k.box(k.m.linen,x+.003*(j%2),y+.067+.079*j,z+.141,.316,.006,.008);
  }
}

function vanity(k:Studio) {
  const { m, place, slab, box, disc, ring, add, turn, rod, strip } = k;
  const { frame, bar, lilies } = detail(k);
  const w=.696;
  const edge=(u:number, d=.596):Point=>[w*(2*u-1),d-.216*(2*u-1)**2];
  const body=(d:number):Plan=>[[-w,0],[w,0],...samples(22,t=>edge(1-t,d))];
  // Curved mahogany apron and open linen cubby follow the stone overhang.
  slab(m.walnut,body(.561),.269,.041);
  for(const x of [-.671,-.29,.29,.671]) {
    const depth=.546-.216*(x/w)**2;
    bar(m.walnut,x,.485,depth*.5+.019,.037,.361,depth);
  }
  bar(m.wenge,0,.479,.016,1.332,.36,.033);
  slab(m.walnut,body(.565),.64,.165,[oval(.242,.15,28,0,.311)]);
  for(const h of [.663,.776])strip(m.gold,22,(u,up)=>{
    const [x,z]=edge(u,.567);
    return [x,h+(up?.006:0),z];
  });
  for(const s of both) {
    const x=s*.484;
    const z=.565-.216*(x/w)**2;
    rod(m.silver,[x,.711,z-.006],[x,.711,z+.069],.021);
    ring(m.silver,x,.633,z+.063,.084,.006,.084,true,20);
    fabric(k,m.duvet,9,8,(u,v)=>[
      x+(u-.5)*(.095+.047*v)+.005*Math.cos(12*u),.559-.361*v+.008*Math.sin(9*u),
      z+.076+.009*Math.sin(18*u+.2*v)+.013*v]);
    bar(m.gold,x,.76,z+.013,.023,.019,.007);
  }
  towels(k,0,.311,.298,3);
  slab(m.shell,body(.6),.805,.047,[oval(.269,.162,28,0,.311)]);
  // Glazed oval inset with a continuous lip, drain, overflow and cross taps.
  turn(m.satin,0,.852,.311,[[.295,-.004],[.291,.012],[.277,.019],[.258,.016],
    [.249,-.007],[.232,-.048],[.207,-.091],[.165,-.124],[.071,-.145],[.022,-.146]],.617,28);
  disc(m.silver,0,.709,.311,.026,.008,.022,1,12);
  disc(m.piano,0,.714,.311,.013,.002,.012,1,10);
  add(m.smoke,new THREE.CircleGeometry(.011,10),0,.819,.169);
  place(0,.852,.115,0,()=>jet(k));
  for(const x of [-.539,-.445]) {
    turn(m.glass,x,.852,.234,[[.035,0],[.036,.004],[.039,.102],[.036,.102],[.032,.008]],1,12);
    disc(m.crystal,x,.862,.234,.035,.015);
    disc(m.satin,x,.956,.234,.042,.004);
  }
  place(.546,.882,.039,0,()=>pumps(k,2));
  lilies(.288,.852,.13,.445);

  // Only this coplanar rectangle uses the active mirror role. The small
  // pivoting magnifier below is polished metal, with no extra reflection.
  frame(m.walnut,0,1.579,.039,1.094,1.219,.061,.077);
  frame(m.gold,0,1.579,.079,1.067,1.19,.038,.011);
  frame(m.bronze,0,1.579,.085,1.014,1.135,.01,.009);
  add(m.spa,new THREE.PlaneGeometry(.978,1.105),0,1.579,.048);
  for (const s of both) for(let i=0;i<2;++i) {
    const n=i?23:20;
    for(let j=0;j<n;++j) {
      const t=(j-(n-1)/2)*.049;
      const x=i?s*.515:t, y=1.579+(i?t:s*.575);
      add(m.bronze,new THREE.CircleGeometry(.0135,6).scale(i?1:1.42,i?1.42:1,1),x,y,.0851);
      add(m.gold,new THREE.CircleGeometry(.009,5).rotateZ(pi*j*.33),x,y,.08575);
    }
  }
  place(.623,1.603,.021,-.25,()=>{
    bar(m.silver,0,0,0,.038,.107,.032);
    rod(m.silver,[0,0,0],[-.065,.005,.141],.012);
    rod(m.silver,[-.065,.005,.141],[.024,.075,.213],.013);
    add(m.silver,new THREE.CylinderGeometry(.087,.087,.014,24).rotateX(pi/2),.022,.092,.221);
    ring(m.silver,.022,.092,.233,.086,.005,.086,true,22);
  });
  bar(m.satin,.639,1.211,.014,.073,.117,.024);
  for(const s of both)bar(m.smoke,.639+s*.009,1.213,.029,.005,.011,.009);
  disc(m.silver,-.585,.124,.608,.089,.242,.089,1.22,15);
  disc(m.smoke,-.585,.246,.608,.101,.004,.101,1,14);
  box(m.washed,-.596,.911,.116,.114,.119,.145,.01);
}

function handSpray(k: Studio, reach: number, fall: number) {
  const { m, rod, add, tube }=k;
  rod(m.silver,[0,0,0],[0,0,.104],.027);
  rod(m.silver,[0,-.086,.104],[0,.085,.142],.023);
  tube(m.silver,[[0,-.086,.104],[.051,-fall*.62,.13],[.023,-fall,.15],
    [-.078,-fall-.04,.145],[-.155,-fall*.78,.128],[-.139,-reach,.038]],.008,18);
  add(m.silver,new THREE.CylinderGeometry(.042,.052,.031,16).rotateX(.942),0,.104,.155);
  add(m.grey,new THREE.CircleGeometry(.039,16).rotateX(.629),0,.095,.174);
  for(let i=0;i<9;++i) {
    const a=i*2*pi/9;
    k.ball(m.smoke,.026*Math.cos(a),.095+.02*Math.sin(a),.175+.015*Math.sin(a),.0027,.003,.003,5);
  }
}

function tub(k: Studio) {
  const { m, box, place, slab, rod, disc, add }=k;
  const { bar }=detail(k);
  // Sample nested rounded rectangles with matching stations to loft a real
  // sloped basin. The deck opens over the basin instead of capping it.
  const rim=(a:number,b:number,r:number):Plan=>{
    const p:Plan=[];
    for(let side=0;side<4;side++) {
      const cx=side===0||side===3?a-r:r-a, cz=side<2?b-r:r-b;
      for(let j=0;j<=6;j++) {
        const t=(side+j/6)*pi/2;
        p.push([cx+r*Math.cos(t),cz+r*Math.sin(t)]);
      }
    }
    return p;
  };
  const top = rim(.818,.309,.136), foot=rim(.657,.221,.15);
  slab(m.satin,rim(.891,.364,.066),.505,.033,[top]);
  fabric(k,m.satin,top.length,6,(u,v)=>{
    const j=Math.round(u*top.length)%top.length;
    const [x,z]=top[j], [a,b]=foot[j];
    const t=.23*v+.77*v**2;
    return [x+(a-x)*t,.538-v*.431,z+(b-z)*t];
  });
  slab(m.satin,foot,.095,.012);
  box(m.satin,0,.259,-.355,1.791,.518,.049,.017);
  box(m.satin,0,.268,.355,1.794,.531,.044,.016);
  slab(m.shell,[[-1.342,-.397],[1.008,-.397],[1.008,.425],[-1.342,.425]],.465,.055,[rim(.885,.359,.055)]);
  bar(m.shell,-1.112,.243,-.373,.439,.472,.042);
  bar(m.shell,.948,.243,-.373,.121,.472,.042);
  bar(m.shell,-.923,.249,-.009,.064,.497,.733);
  disc(m.silver,.454,.112,0,.035,.009);
  disc(m.smoke,.454,.117,.0,.021,.003);
  add(m.silver,new THREE.CylinderGeometry(.04,.04,.013,18).rotateZ(pi/2),.793,.385,0);
  place(.994,0,0,pi/2,()=>{
    for(const s of both) {
      rod(m.silver,[s*.136,.762,0],[s*.136,.762,.058],.051);
      rod(m.silver,[s*.136,.762,.049],[s*.136,.762,.096],.023);
      rod(m.silver,[s*.101,.762,.101],[s*.171,.762,.101],.013);
      rod(m.silver,[s*.136,.726,.101],[s*.136,.798,.101],.013);
    }
    k.tube(m.silver,[[0,.652,0],[0,.653,.111],[0,.643,.147],[0,.62,.157]],.018,8);
    rod(m.silver,[-.137,.763,.039],[.144,.763,.039],.022);
    place(.208,.914,.014,0,()=>handSpray(k,.163,.45));
  });
  for (const s of both) rod(m.silver,[s*.369,.844+.084*s,.414],[s*.369,.844+.084*s,.313],.035);
  rod(m.silver,[-.369,.76,.313],[.369,.928,.313],.027);
  box(m.satin,0,.669,.378,.312,.124,.069,.016);
  bar(m.grey,0,.67,.341,.267,.083,.006);
  box(m.satin,.019,.633,.308,.117,.028,.058,.012);
  towels(k,-1.12,.52,-.057,2);
  // Small hand cloth hooked over the porcelain apron.
  fabric(k,m.duvet,11,12,(u,v)=>{
    const a=Math.min(1,Math.max(0,6*v-1))*pi/2;
    return [.163+.279*(.5-u),.545-.052*(1-Math.cos(a))-.417*Math.max(0,v-1/3),
      -.287-.08*Math.min(1,6*v)-.057*Math.sin(a)-.005*Math.sin(u*21)];
  });
}

function shower(k: Studio) {
  const { m, box, disc, place, pane, rod, add } = k;
  const { bar } = detail(k);
  // Door folded in against the jamb. The 0.79 m approach from the wash
  // aisle is clear. A fixed return carries the towel rail and safety band.
  box(m.shell,1.576,.023,7.482,1.061,.046,.993);
  bar(m.silver,1.043,.041,7.474,.043,.025,.996);
  for(const x of [1.055,1.574]) {
    disc(m.silver,x,1.089,7.982,.022,2.12);
    for(const y of [.161,2.046])disc(m.silver,x,y,7.982,.027,.049);
  }
  box(m.shell,1.846,1.23,8.014,.531,2.46,.063);
  pane(1.314,1.102,7.985,.497,2.12);
  bar(m.gold,1.314,1.685,7.986,.493,.035,.013);
  bar(m.silver,1.313,2.155,7.983,.547,.031,.035);
  for(const s of both)rod(m.silver,[1.313+s*.188,1.14,7.973],[1.313+s*.188,1.14,8.059],.019);
  rod(m.silver,[1.119,1.14,8.059],[1.507,1.14,8.059],.019);
  fabric(k,m.silk,9,8,(u,v)=>[1.169+u*.292,1.156-.494*v,8.076+.009*Math.sin(24*u+.5*v)]);
  for(const y of [.705,.72])bar(m.linen,1.314,y,8.086,.292,.008,.005);
  disc(m.silver,1.055,1.089,7.049,.024,2.119);
  place(1.055,0,7.049,.035,()=>{
    pane(.38,1.093,0,.754,2.092);
    bar(m.gold,.38,1.685,.001,.754,.035,.009);
    bar(m.silver,.754,1.095,.001,.019,2.09,.025);
    for(const h of [.341,1.722])bar(m.silver,.064,h,.012,.105,.072,.031);
    rod(m.silver,[.62,.941,0],[.62,.941,.056],.021);
    rod(m.silver,[.62,1.224,0],[.62,1.224,.056],.021);
    rod(m.silver,[.62,.941,.056],[.62,1.224,.056],.019);
  });
  place(2.098,0,7.496,pi/2,()=>{
    rod(m.silver,[.092,1.041,.055],[.092,1.962,.055],.024);
    for(const h of [1.041,1.962])rod(m.silver,[.092,h,0],[.092,h,.061],.035);
    place(.098,1.681,.053,0,()=>handSpray(k,.733,1.14));
    add(m.silver,new THREE.CylinderGeometry(.084,.084,.046,16).rotateX(pi/2),-.061,.948,.027);
    rod(m.silver,[-.06,.948,.041],[-.06,.948,.101],.033);
    rod(m.silver,[-.06,.948,.101],[.018,.948,.101],.021);
    place(-.216,1.249,.008,0,()=>pumps(k,3));
  });
  disc(m.silver,1.877,.051,7.72,.067,.01);
  for(let j=-2;j<=2;j++)bar(m.smoke,1.877+j*.017,.057,7.72,.009,.003,.083);
}

function toilet(k: Studio) {
  const { m, box, disc, turn, place, add, rod }=k;
  const { print, bar }=detail(k);
  place(.347,0,6.98,0,()=>{
    box(m.satin,0,.262,.133,.372,.519,.218,.05);
    box(m.satin,0,.513,.122,.4,.047,.231,.019);
    turn(m.satin,0,0,.356,[[.123,0],[.132,.038],[.109,.163],[.154,.235],[.185,.312],[.182,.391],[.143,.397]],1.504,20);
    disc(m.satin,0,.421,.365,.192,.034,.277,1,23);
    disc(m.silver,0,.54,.115,.027,.009);
    bar(m.shell,0,.794,.069,.884,.04,.148);
    place(0,1.516,.012,0,()=>print(.603,.731,m.ochre));
  });
  place(-.245,.738,7.524,-pi/2,()=>{
    rod(m.silver,[0,0,0],[0,0,.091],.026);
    add(m.silk,new THREE.CylinderGeometry(.054,.054,.103,13).rotateZ(pi/2),.041,0,.096);
    bar(m.duvet,.049,-.067,.148,.085,.134,.003);
    box(m.washed,.008,.56,.021,.104,.247,.041,.017);
    box(m.satin,.008,.563,.064,.049,.244,.048,.02);
    k.tube(m.smoke,samples(29,t=>[.014+.034*t+.008*Math.sin(51*t),.48-.261*Math.sin(pi*t),.046+.012*Math.cos(51*t)]),.004,31);
  });
  for (const z of [9.337,9.867]) rod(m.silver,[-.254,1.435,z],[-.133,1.435,z],.031);
  rod(m.silver,[-.133,1.435,9.327],[-.133,1.435,9.884],.023);
  place(-.108,0,9.613,-pi/2,()=>{
    fabric(k,m.duvet,9,7,(u,v)=>[.305*(u-.5),1.445-.671*v,.012*Math.sin(15*u+.13*v)]);
    bar(m.linen,0,.821,.013,.303,.021,.004);
  });
}

export function marbleBath(k: Studio) {
  const { m, place } = k;
  const { down, bar } = detail(k);
  // The photographed washstand is centred on the long wall. The shower
  // and WC share one end of the room. The recessed tub spans the other.
  place(2.11,0,8.752,pi/2,()=>vanity(k));
  place(1.096,0,9.853,0,()=>tub(k));
  shower(k);
  toilet(k);
  for(const y of [.45,.9,1.35,1.8,2.25]){
    bar(m.grey,2.108,y,8.614,.004,.0028,3.278);
    bar(m.grey,.928,y,6.975,2.354,.0028,.003);
    bar(m.grey,.928,y,10.279,2.354,.0028,.004);
  }
  for(let i=1;i<5;++i)for(const z of [6.975,10.279])bar(m.grey,-.254+i*.472,1.228,z,.0024,2.456,.003);
  for(let i=1;i<7;++i)bar(m.grey,2.108,1.228,6.975+i*.472,.003,2.456,.0025);
  for(const [x,z] of [[.373,7.46],[1.602,7.47],[1.253,8.73],[1.064,9.889]])down(x,z,2.46,.077);
  for(let j=0;j<8;++j)bar(m.grey,.604+.027*j,2.453,8.747,.012,.014,.201);
}
