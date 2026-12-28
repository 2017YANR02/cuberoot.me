import { localFace, type Face } from './space-shanghai-block';
import { both, pi, seq, type Gallery } from './space-shanghai-north-shipping-gallery-kit';

// The blue gantries, white sheds, paired truck lanes and transparent guard
// are based on the January 2026 shipping-media visit. All handling equipment
// stays within the model, with no geometry added to the actual riverfront.
export function logistics(room: Gallery) {
  const { m, box, light, text } = room;
  const f = localFace(1.408,8.681,0);
  const half=2.767, depth=1.267;
  box(m.ink,[0,.071,0],[5.157,.142,2.134],f);
  box(m.alloy,[0,.423,0],[5.246,.582,2.208],f);
  box(m.abyss,[0,.429,0],[5.263,.452,2.224],f);
  box(m.line,[0,.149,0],[5.249,.024,2.227],f);
  box(m.ink,[0,.762,0],[5.572,.102,2.584],f);
  box(m.gun,[0,.829,-.342],[5.523,.037,1.833],f);
  box(m.cyan,[0,.827,.908],[5.523,.028,.665],f);
  box(m.cloud,[0,.855,.572],[5.501,.036,.029],f);
  for (const s of both) {
    const long=localFace(1.408,8.681+s*depth,s>0?0:pi);
    const short=localFace(1.408+s*half,8.681,s>0?-pi/2:pi/2);
    for (const [wall,r] of [[long,half],[short,depth]] as const) {
      m.glass.quad(wall(r,.81),wall(r,1.379),wall(-r,1.379),wall(-r,.81));
      box(m.blue,[0,1.379,0],[2*r+.012,.041,.041],wall);
      box(m.alloy,[0,.832,0],[2*r+.024,.041,.032],wall);
      for (const x of [-r+.093,r-.093]) box(m.gun,[x,.846,0],[.057,.119,.052],wall);
    }
    box(m.white,[0,.682,s*1.118],[4.996,.021,.018],f);
    text(m.cloud,long,'COSCO SHIPPING',[0,.436,-.146],1.869,.147);
    light(long(0,.435,.226),.149);
  }
  for (const z of [.466,.054]) {
    box(m.alloy,[0,.856,z],[5.37,.017,.019],f);
    for(const dx of [-.019,.019]) box(m.gold,[0,.854,z+dx],[5.326,.006,.007],f);
  }
  for (const z of [-1.062,-.699,-.253,-.119,.256]) {
    for (const i of seq(19)) box(m.cloud,[(i-9)*.282,.851,z],[.144,.005,.008],f);
  }
  for (const [i,x] of [-2.128,-1.097,.004,1.107,2.154].entries()) {
    quay(room,f,x,i);
    for (const j of [-1,1]) {
      const a=x+j*.271;
      box(m.cloud,[a,.853,-.521],[.008,.006,.337],f);
      for(const z of [-.579,-.457]) {
        const tall=(i+3*j)%2===0||z>-.5;
        stack(room,f,a+.121*j,z,tall?3:2,i+4+j);
      }
    }
  }
  for (const [j,x] of [-1.538,-.492,.492,1.544].entries()) {
    carrier(room,f,x);
    truck(room,f,x,-.524,j);
  }
  for (const [j,x] of [-2.091,-.915,.558,1.586,2.501].entries()) {
    truck(room,f,x,-.183,j+2);
    truck(room,f,x-.198,-1.124,j);
  }
  for (const [i,x] of [-2.225,-1.021,.16,1.348,2.25].entries()) {
    const blue=i%3===0;
    const width=i===4?.561:.788;
    box(blue?m.blue:m.cloud,[x,.927,-.876],[width,.162,.291],f);
    box(blue?m.teal:m.pale,[x,1.019,-.876],[width+.019,.026,.321],f);
    for (const z of [-.724,-1.028]) {
      for(const level of [.946,.976]) box(m.ink,[x,level,z],[width-.083,.015,.012],f);
      for (const j of seq(5)) box(m.gun,[x+(j-2)*width*.163,.891,z],[.066,.071,.019],f);
    }
    for(const j of [-1,1])box(m.alloy,[x+.161*j,1.044,-.887],[.092,.034,.067],f);
  }
  feeder(room,f);

  // The angled, split control panel just outside the guard.
  const info = localFace(-1.982,9.099,pi/2);
  box(m.ink,[0,.055,0],[1.148,.107,.449],info);
  box(m.pale,[0,.491,0],[.68,.847,.292],info);
  box(m.blue,[0,.526,.142],[.536,.653,.035],info);
  for(const s of both) {
    const flap = localFace(-1.972,9.099+s*.329,pi/2+s*.153);
    const slant: Face=(x,y,z=0)=>flap(x,.989+.396*y+.918*z,.397*z-.918*y);
    box(m.cloud,[0,0,-.061],[.678,.463,.128],slant);
    box(m.ink,[0,0,.008],[.667,.422,.019],slant);
    box(m.abyss,[0,.004,.023],[.604,.351,.012],slant);
    for (const j of seq(6)) {
      const w=.241+.253*(.5+.5*Math.cos(j*2.04+s));
      box(j===0?m.line:m.dawn,[-.251+w/2,.117-j*.046,.031],[w,.009,.008],slant);
    }
  }
}

function quay({m,box}: Gallery,f: Face,x:number, index:number) {
  // The lattice sits on four rail bogies. The twin booms continue over
  // the vessel, with pendant spreaders at several working heights.
  const trolley=.648+(index%3)*.141;
  for(const s of both) {
    const a=x+s*.113;
    for(const z of [.054,.466]) {
      box(m.gold,[a,.889,z],[.069,.057,.108],f);
      box(m.ink,[a,.86,z],[.047,.021,.077],f);
      m.blue.strut(f(a,.907,z),f(a,1.328,z+.012),.03,4,.041);
      m.blue.strut(f(a,1.025,z),f(a,1.322,.26),.021);
      m.cloud.strut(f(a,1.156,z),f(a,1.064,.26),.01);
      box(m.dawn,[a,1.046,z],[.049,.023,.061],f);
    }
    m.blue.strut(f(a,.998,.054),f(a,.998,.466),.023);
    box(m.blue,[a,1.324,.531],[.041,.044,1.28],f);
    box(m.gold,[a,1.345,.972],[.042,.014,.399],f);
    m.blue.strut(f(a,1.346,.121),f(a,1.566,.361),.025);
    m.blue.strut(f(a,1.346,.46),f(a,1.581,.361),.024);
    m.cloud.strut(f(a,1.567,.361),f(a,1.344,.77),.009,6);
    m.cloud.strut(f(a,1.566,.361),f(a,1.346,1.13),.009,6);
    m.alloy.strut(f(a,1.557,.361),f(a,1.343,-.083),.008,6);
    const drop=1.155+(index%3)*.022;
    m.ink.strut(f(a,1.292,trolley),f(a,drop,trolley),.005);
  }
  for(const z of [.054,.466]) {
    box(m.blue,[x,1.137,z],[.23,.029,.036],f);
    box(m.dawn,[x,.948,z],[.253,.021,.033],f);
  }
  box(m.cloud,[x,1.361,.026],[.295,.071,.172],f);
  box(m.blue,[x,1.563,.361],[.258,.039,.037],f);
  box(m.gold,[x,1.302,trolley],[.281,.024,.085],f);
  box(m.gold,[x,1.153+(index%3)*.022,trolley],[.266,.022,.062],f);
  box(m.pale,[x-.146,1.269,trolley],[.055,.072,.077],f);
  box(m.ink,[x-.147,1.283,trolley+.035],[.044,.031,.017],f);
}

function carrier({m,box}:Gallery,f:Face,x:number) {
  for(const s of both)for(const t of both) {
    const u=x+s*.112, z=-.513+t*.177;
    box(m.ink,[u,.861,z],[.055,.028,.04],f);
    box(m.gold,[u,.889,z],[.068,.029,.046],f);
    box(m.dawn,[u,1.006,z],[.029,.223,.033],f);
  }
  for(const s of both) box(m.blue,[x+s*.112,1.117,-.513],[.048,.043,.468],f);
  box(m.cloud,[x,1.147,-.546],[.298,.043,.093],f);
  box(m.blue,[x,1.093,-.554],[.284,.019,.081],f);
}

function stack({m,box}: Gallery,f:Face,x:number,z:number,n:number,offset:number) {
  for (const j of seq(n)) {
    const paint=[m.blue,m.dawn,m.cloud,m.blue,m.teal][(offset+j*3)%5];
    box(paint,[x,.889+j*.084,z],[.211,.081,.094],f);
    box(m.alloy,[x,.917+j*.084,z+.046],[.165,.006,.007],f);
  }
}

function truck({m,box}:Gallery, f:Face, x:number,z:number,i:number) {
  const sign=i%2===0?1:-1;
  box(m.ink,[x,.866,z],[.317,.024,.071],f);
  box(m.pale,[x+.126*sign,.903,z],[.067,.058,.071],f);
  box(m.gun,[x+.151*sign,.917,z],[.023,.019,.073],f);
  box(i%3?m.blue:m.cloud,[x-.04*sign,.913,z],[.216,.073,.079],f);
}

function feeder({m,box}:Gallery,f:Face) {
  const ring: [number,number][] = [[-1.939,-.075],[-1.843,-.186],[1.507,-.186],
    [1.881,-.105],[2.066,0],[1.881,.105],[1.507,.186],[-1.843,.186],[-1.939,.075]];
  for (const [j,[x,z]] of ring.entries()) {
    const [u,w] = ring[(j+1)%ring.length];
    const p=f(x,.937,.908+z), q=f(u,.937,.908+w);
    m.ink.quad(f(x*.986,.841,.908+z*.92),p,q,f(u*.986,.841,.908+w*.92));
    m.gun.triangle(f(0,.937,.908),q,p);
  }
  box(m.cloud,[-1.66,1.035,.91],[.173,.211,.279],f);
  box(m.ink,[-1.66,1.118,.91],[.187,.026,.304],f);
  box(m.pale,[-1.66,1.139,.91],[.192,.018,.32],f);
  for(const i of seq(12))for(const s of both) {
    const x=(i-5.5)*.248+.023;
    for(const j of seq(i%4===0?1:2)) {
      const paint=[m.red,m.cloud,m.blue,m.teal,m.gold][(i+j*3+s+2)%5];
      box(paint,[x,.976+.082*j,.91+s*.068],[.234,.079,.125],f);
    }
  }
}
