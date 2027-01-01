import { avenue, park, stations } from './space-shanghai-banks31-nanmatou-gardens';
import { shiboAxis, shiboCourtWay, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export function parkEdge(p: Plot, axis = shiboAxis) {
  const plants = park(p);
  const {point,slab,box,angle} = stations(p,axis);
  function line(k: string,path: Plan,y: number,w: number,d: number,loop=false) {
    p.line(k,path.map(q=>point(...q)),y,w,d,loop);
  }
  function lamp(u:number,v:number,heading:number,h=4.52) {
    const [x,z] = point(u,v);
    const a = heading+angle, c=Math.cos(a), s=Math.sin(a);
    p.taper('ink',[x,-.692,z],[x,h,z],.145,.059,6);
    p.taper('ink',[x,-.694,z],[x,.103,z],.211,.164,6);
    p.beam('ink',[x,h-.227,z],[x+c*.887,h+.054,z+s*.887],.095,6);
    p.box('ink',x+c*1.184,h+.079,z+s*1.184,.83,.135,.324,a);
    p.box('honey',x+c*1.184,h+.013,z+s*1.184,.68,.062,.274,a);
  }
  function bed(polygon: Plan) {
    slab('verge',polygon,-.514);
    line('curb',polygon,-.509,.168,.199,true);
  }
  function bedEdge(points: Plan,width:number,tall=false) {
    for (let j=1; j<points.length; j++) {
      const a=points[j-1],b=points[j];
      const n=Math.ceil(length(a,b)/.74);
      for (let i=0; i<n; i++) {
        const [x,z] = point(...between(a,b,(i+.48)/n));
        const h=(tall?.603:.317)+p.random()*(tall?.63:.244);
        const tile=i%3?leaf.privet:tall?leaf.spiraea:leaf.silver;
        plants.tuft(tile,x,-.549,z,width,h,4,.094);
      }
    }
  }
  function tree(u:number,v:number,h:number,r:number) {
    const at=point(u,v);
    avenue(p,plants,at,-.521,h+p.random()*1.531,r,6);
    for (let j=0; j<8; j++) {
      const a=j*2.451,d=.747+p.random()*.749;
      const [x,z]=point(u+Math.cos(a)*d,v+Math.sin(a)*d);
      plants.tuft(j%3?leaf.privet:leaf.spiraea,x,-.559,z,1.21,.441+p.random()*.531,4,.176);
    }
  }
  // Keep a station pair intact until it can be placed on the plot.
  // Botany takes world XYZ while planting plans use local (u,v) pairs.
  function floralBed(at:Point,y:number,w:number,h:number,accent=false) {
    const [x,z]=point(...at);
    plants.layeredBed(x,y,z,w,h,accent);
  }
  return {point,slab,box,line,lamp,bed,bedEdge,tree,plants,floralBed,angle};
}

// The rib of park between the service drive and the return ramp appears
// at the end of the walk. The triangle opens enough for shade trees only
// at the southwest end. All stems and lamp foundations stand clear of
// both high lines and of the road from the riverside to Shibo Avenue.
export const nanpuLandingSite: ShanghaiSite = {
  key:'nanmatouNanpuLanding', ways:[],requires:[shiboCourtWay],
  build(_lots,material,font) {
    const p = new Plot(material,font,...siteAxis(shiboAxis)(48,-11),'Nanpu park return');
    const {slab,box,line,lamp,bed,bedEdge,tree,plants} = parkEdge(p);
    const entry: Plan = [
      [-18.311,-13.661],[-1.633,-26.03],[16.392,-39.481],[9.37,-31.565],
      [15.17,-11.548],[16.35,-10.138],[-13.283,-10.371],
    ];
    const taper: Plan = [
      [21.218,-10.23],[48.627,-10.38],[62.916,-10.094],[76.86,-9.693],
      [99.291,-9.157],[113.715,-10.398],[118.56,-10.82],[117.332,-11.71],
      [94.69,-11.012],[61.942,-11.214],[23.4,-10.758],
    ];
    slab('flags',entry,-.608);
    line('curb',entry.slice(0,3),-.576,.176,.149);
    bed([
      [-15.113,-13.489],[0.934,-25.537],[10.47,-32.873],[7.341,-27.473],
      [10.913,-16.821],[3.628,-19.214],[-2.481,-18.695],
    ]);
    bed([
      [-10.51,-12.128],[-2.313,-16.448],[3.572,-17.108],[12.352,-13.621],
      [13.31,-11.448],[-5.141,-11.378],
    ]);
    for (const [x,v,r] of [[-7.33,-18.315,2.412],[-1.88,-21.647,2.71],[5.417,-27.41,2.41],
      [7.42,-22.511,2.728],[-4.538,-13.283,1.72],[1.14,-14.644,2.147],
      [7.71,-14.072,1.819],[10.726,-13.419,1.611]]) tree(x,v,8.616,r);
    lamp(-12.22,-15.172,.365);
    lamp(12.827,-14.803,-1.811);
    lamp(6.316,-29.115,-2.369);
    // Recessed grates by the narrow path. They sit outside the through lane.
    for (const [x,v] of [[-9.713,-15.485],[.383,-18.161],[9.015,-16.498]]) {
      box('ink',x,v,-.587,.966,.374,.061);
      for (let j=-4; j<=4; j++) box('curb',x+j*.095,v,-.532,.046,.345,.047);
    }
    // A low strip of silver grass conceals the foot of the retaining wall,
    // without covering the rail, the crossing or the planted bridge piers.
    bed(taper);
    bedEdge([[26.229,-10.568],[48.726,-10.696],[62.918,-10.66],[79.11,-10.48],
      [99.32,-10.123],[114.28,-11.071]],.761);
    bedEdge([[73.719,-10.738],[93.314,-10.748],[112.82,-11.266]],1.067,true);
    for (let i=0; i<6; i++) {
      const u=82.364+i*5.202,v=-10.381-.014*(i-3)*(i-3);
      box('ink',u,v,-.098,.174,.173,.913);
      box('honey',u,v,.298,.189,.188,.104);
      box('ink',u,v,.387,.203,.201,.098);
    }

    const outer: Plan = [
      [2.932,2.213],[92.626,2.317],[100.962,2.408],[99.95,9.61],
      [96.337,10.041],[96.382,3.394],[3.248,3.381],
    ];
    slab('flags',outer,-.611);
    line('curb',outer.slice(0,3),-.554,.153,.152);
    for (let i=0;i<32;i++) {
      const u=4.34+2.968*i;
      box('seam',u,2.869,-.591,.024,.943,.048);
      if (i%5!==0) continue;
      box('ink',u+.684,2.767,-.598,.693,.298,.044);
      for (let j=-3;j<=3;j++) box('curb',u+.684+j*.079,2.767,-.558,.039,.278,.042);
    }
    for (const u of [13.78,34.427,54.725,74.452,94.621]) lamp(u,2.971,-Math.PI/2,5.426);
    plants.flush();
    return p.finish();
  },
};

export const nanpuBendSite: ShanghaiSite = {
  key:'nanmatouNanpuBend', ways:[],requires:[shiboCourtWay],
  build(_lots,material,font) {
    const p = new Plot(material,font,...siteAxis(shiboAxis)(153,-13),'Nanpu inner bend');
    const {point,slab,box,line,lamp,bed,bedEdge,tree,plants} = parkEdge(p);
    // The angled brick-red path wraps the green tongue. It turns away
    // before the existing roads meet, preserving the open junction.
    p.surface('path','terracotta',0x95614d,.046,.731,.044);
    const bend: Plan = [
      [107.02,-2.321],[123.236,-0.119],[148.913,3.312],[188.066,-23.788],
      [165.37,-48.103],[163.661,-39.179],[161.689,-32.175],[156.07,-22.465],
      [149.132,-15.282],[141.213,-8.503],[132.871,-5.071],[129.13,-3.621],
      [118.655,-3.582],
    ];
    slab('path',bend,-.628);
    line('curb',bend.slice(0,5),-.582,.192,.144);
    line('curb',bend.slice(4),-.585,.174,.141);
    const tongue: Plan = [
      [127.116,-1.857],[134.538,-0.751],[148.655,0.062],[156.267,-5.249],
      [159.482,-13.593],[157.923,-18.232],[152.773,-12.821],[144.87,-7.324],
      [137.34,-3.838],
    ];
    bed(tongue);
    bed([
      [164.782,-34.665],[168.019,-39.762],[183.712,-23.442],[166.437,-11.232],
      [160.112,-17.958],
    ]);
    for (const [u,v,h,r] of [[138.267,-1.841,6.844,1.891],[146.193,-3.069,7.687,2.193],
      [153.661,-8.147,7.501,2.565],[156.813,-13.414,7.861,1.983],
      [165.032,-20.926,7.772,2.482],[170.785,-19.628,8.463,2.346],[176.943,-23.428,8.382,2.811],
      [172.485,-29.682,8.14,2.497],[167.056,-33.781,7.032,1.758],[166.424,-25.316,8.079,2.50]])
      tree(u,v,h,r);
    bedEdge([[133.214,-2.153],[145.162,-1.062],[148.251,-1.184],[154.786,-5.821],
      [158.274,-13.47]],1.262,true);
    bedEdge([[163.169,-17.64],[172.751,-18.361],[179.172,-23.069]],1.012);
    bedEdge([[163.184,-25.481],[166.242,-34.863]],1.043,true);
    // Thin dark timber slats on low supports flank the planted bend.
    for (const [a,b] of [
      [[136.323,.517],[147.273,1.926]],
      [[149.177,1.027],[157.413,-4.338]],
      [[165.317,-10.791],[174.725,-17.163]],
    ] as [Point,Point][]) {
      const frame=stations(p,[point(...a),point(...b)]), w=length(a,b);
      const n=Math.floor(w/3.334);
      for (let j=0; j<n; j++) {
        const u=(j+.5)*w/n;
        frame.box('curb',u,0,-.531,3.217,.588,.257);
        for (let i=-2; i<=2; i++)
          frame.box('plank',u,i*.136,-.375,3.333,.111,.094);
      }
    }
    for (const [u,v,a] of [[119.571,-1.286,.84],[135.714,-.083,.771],
      [149.728,2.117,.672],[159.571,-6.043,.932],[181.931,-21.628,1.992],
      [165.932,-41.864,.241],[155.826,-18.869,1.012]]) lamp(u,v,a,4.893);

    // Paving returns at the foot of the cafe-coloured roof, alongside
    // the two end points of the inclined paths from the avenue.
    const south: Plan = [[103.242,91.39],[120.361,93.121],[151.787,94.369],
      [178.649,93.142],[182.871,95.84],[111.472,94.335],[103.045,93.611]];
    slab('flags',south,-.611);
    line('curb',south.slice(4),-.538,.161,.151);
    for (const u of [109.831,131.761,165.475,178.523]) {
      const v=92.596+(u-104)*.043;
      box('ink',u,v,-.543,.848,.31,.124);
      lamp(u-.896,v-.117,Math.PI/2,5.263);
    }
    plants.flush();
    return p.finish();
  },
};
