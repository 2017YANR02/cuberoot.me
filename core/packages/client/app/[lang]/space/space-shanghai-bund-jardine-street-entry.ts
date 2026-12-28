import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { at, foot, origin, run, side, type Site } from './space-shanghai-bund-jardine-street-kit';

export function vestibule(site: Site) {
  const { m, box, sheet, cyl } = site;
  // s=+1 is the southern pair seen on the right when entering. The
  // position and the two flanking jambs come from the existing west face.
  const middle=2.134*.966, w=1.067*.966;
  for(const s of side) {
    const hinge=middle+s*(w-.065);
    const f: Face = (u,y,d=0)=>[u*.9903-.127+s*.139*d,y,hinge-s*u*.139+d*.9903];
    sheet(f,.471,1.785,0,.934,2.952,m.glass);
    for(const u of [.023,.923])box(f,u,1.784,.002,.054,3.027,.079,m.bronze);
    for(const y of [.334,3.259])box(f,.471,y,0,.921,.086,.084,m.bronze);
    for(const d of [-.011,.011]) {
      const face=at(f,0,d);
      for(const y of [1.391,1.464]) sheet(face,.476,y,0,.867,.022,m.brass);
    }
    for(const d of [-.121,.121]) {
      box(f,.761,1.571,d,.047,.929,.048,m.brass);
      for(const y of [1.168,1.963])box(f,.761,y,d*.588,.041,.043,.095,m.bronze);
    }
  }
  // Extend the floor over the last 5.9 m of the former display block.
  box(origin,6.291,.142,0,5.941,.199,12.015,m.marble);
  box(origin,6.206,3.572,0,5.79,.109,12.094,m.plaster);
  box(origin,9.209,3.829,3.075,.322,.521,6.023,m.trim);
  for(const z of [-5.986,5.986])box(origin,6.128,1.889,z,5.926,3.444,.093,m.plaster);
  const shop=localFace(8.998,-2.945,Math.PI/2);
  box(shop,0,1.874,-.034,6.181,3.343,.085,m.bronze);
  for(const j of run(4)){
    const f=at(shop,(j-1.5)*1.446);
    box(f,0,1.721,.053,1.362,2.741,.064,j===1?m.oak:m.liner);
    sheet(f,0,1.697,.626,1.393,2.698,m.glass);
    box(f,0,.793,.326,1.369,.879,.478,m.boards);
    box(f,0,1.226,.348,1.393,.051,.489,m.trim);
    for(const s of side) box(f,s*.701,1.733,.615,.036,2.851,.08,m.brass);
    box(f,0,3.177,.385,1.421,.087,.479,m.bronze);
    box(f,0,3.119,.478,1.274,.044,.057,m.lamp);
    const p=f(.057,1.438,.344);
    cyl(p,.207,.369,j%2?m.marble:m.silk,10,.251);
    cyl([p[0],1.635,p[2]],.126,.044,m.brass);
  }
  for(const s of side) {
    for(const x of [3.84,6.138,8.101]) {
      const z=s*2.046;
      cyl([x,3.501,z],.161,.047,m.brass);
      cyl([x,3.474,z],.114,.017,m.lamp);
    }
    box(origin,6.21,.245,s*3.286,5.718,.01,.067,m.bronze);
    box(origin,6.21,3.486,s*3.427,5.632,.072,.128,m.trim);
    box(origin,6.21,3.438,s*3.422,5.54,.024,.052,m.ice);
  }
}

// A small non-branded display in the recess documented beside the west
// entrance in 2016. No live tenant or current fit-out is inferred.
export function westShop(site: Site) {
  const {g,m,box,sheet,globe,cyl,tube}=site;
  const east=localFace(8.637,11.517,Math.PI/2);
  const north=localFace(3.837,6.886,0);
  const south=localFace(3.843,16.319,Math.PI);
  box(origin,3.731,foot-.025,11.559,9.632,.061,9.377,m.boards);
  box(origin,3.708,4.651,11.598,10.416,.191,10.021,m.dark);
  for(const f of [north,south,east]) {
    box(f,0,2.377,-.105,f===north?10.661:9.993,4.646,.197,f===east?m.bond:m.boards);
    box(f,0,.385,.041,9.954,.238,.091,m.bronze);
    box(f,0,4.453,.114,10.054,.193,.321,m.dark);
  }
  // Weathered timber along the black steel display case and counter.
  box(east,.381,.713,2.775,5.761,.941,1.078,m.bronze);
  box(east,.381,.77,3.336,5.652,.741,.068,m.oak);
  box(east,.381,.681,3.398,5.541,.32,.079,m.dark);
  box(east,.381,.911,3.371,5.606,.052,.054,m.lamp);
  for(const i of run(24))box(east,-2.313+.235*i,.671,3.455,.036,.352,.048,m.bronze);
  box(east,.381,1.211,2.777,5.896,.092,1.175,m.marble);
  for(const j of run(3)) {
    const f=at(east,-.812+j*1.559,2.814);
    for(const y of [1.293,1.622]) {
      box(f,0,y,.054,1.468,.027,.743,m.trim);
      box(f,0,y-.029,.448,1.476,.062,.036,m.dark);
      box(f,0,y-.01,.475,1.412,.018,.019,m.ice);
      for(const k of run(4)) {
        const x=(k-1.5)*.319;
        const p=f(x,y+.097,.014);
        g.add(new THREE.SphereGeometry(.139,8,4).scale(.937,.598,1.694),
          (k+j)%2?m.silk:m.boards,p);
        for(const n of [-1,0,1])g.beam(f(x-.059,y+.168,n*.079-.013),f(x+.051,y+.169,n*.079+.014),.014,m.ash);
      }
    }
    sheet(f,0,1.611,.481,1.537,.694,m.glass);
    box(f,0,1.963,.103,1.544,.092,.88,m.dark);
    box(f,0,1.907,.388,1.414,.029,.055,m.lamp);
    for(const s of side)box(f,s*.749,1.579,.465,.028,.729,.047,m.bronze);
  }
  for(const y of [1.221,1.828,2.516,3.261]) {
    box(east,.143,y,.296,6.826,.092,.563,m.boards);
    box(east,.143,y-.058,.478,6.725,.022,.041,m.ice);
    if(y<3)for(const j of run(8)) {
      const p=east(-2.502+j*.746,y+.181,.289);
      cyl(p,.133,.272,j%3===0?m.silk:m.marble,8,.147);
      cyl([p[0],p[1]+.148,p[2]],.143,.035,m.bronze,8);
    }
  }
  // The compact bar stools have screw spindles and three bent steel legs.
  function stool(x:number,z:number) {
    cyl([x,.961,z],.186,.073,m.oak,12);
    cyl([x,.898,z],.121,.056,m.bronze,10);
    cyl([x,.758,z],.041,.261,m.bronze,8);
    const p=(i:number,r:number,y:number):[number,number,number]=>
      [x+r*Math.cos(i*2*Math.PI/3),y,z+r*Math.sin(i*2*Math.PI/3)];
    for(const i of run(3)) {
      g.beam(p(i,.035,.827),p(i,.173,.684),.029,m.bronze);
      g.beam(p(i,.173,.684),p(i,.211,.26),.029,m.bronze);
      g.beam(p(i,.19,.473),p(i+1,.19,.473),.022,m.bronze);
    }
  }
  box(south,1.274,1.333,.424,5.735,.077,.794,m.oak);
  for(const j of run(5)) {
    const x=.277+j*1.096;
    stool(x,15.061);
    if(j%2===0)box(origin,x,.777,15.933,.072,1.076,.074,m.dark);
  }
  for(const z of [11.375,13.569]) {
    cyl([.407,1.088,z],.464,.055,m.marble,20);
    cyl([.407,.685,z],.052,.789,m.bronze);
    cyl([.407,.272,z],.276,.061,m.dark,16);
    stool(1.043,z);
    const p:[number,number,number]=[.423,1.135,z];
    cyl(p,.143,.038,m.ash);
    cyl([p[0],1.214,z],.084,.128,m.marble,12,.066);
    cyl([p[0],1.279,z],.071,.006,m.oak);
    g.add(new THREE.TorusGeometry(.044,.009,5,10),m.ash,[p[0]+.079,1.215,z]);
  }
  for(const x of [.512,3.47,5.977]) {
    box(origin,x,4.465,11.481,.067,.211,8.933,m.bronze);
    for(const z of [8.008,10.276,12.547,14.753]) {
      tube([x,4.407,z],[x,4.152,z],.023,m.bronze);
      cyl([x,4.118,z],.101,.195,m.dark,8,.123);
      cyl([x,4.014,z],.088,.024,m.lamp,8);
    }
  }
  for(const z of [11.375,13.569]){
    tube([.407,4.568,z],[.407,2.553,z],.019,m.bronze);
    cyl([.407,2.554,z],.116,.188,m.brass,10,.231);
    globe([.407,2.395,z],.144,.224,m.lamp);
  }
}
