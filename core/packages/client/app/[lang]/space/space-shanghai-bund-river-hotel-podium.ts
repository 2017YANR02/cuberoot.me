import * as THREE from 'three';
import { front, offsetPoint, onFace, sides, type Face, type Plan } from './space-shanghai-block';
import { base, north, pair, pi, street, type RiverHotel } from './space-shanghai-bund-river-hotel-kit';
import { maxx, streetName } from './space-shanghai-bund-river-hotel-signs';
import { moulding } from './space-shanghai-bund-river-hotel-shaft';
import { foyer, restaurantDoor } from './space-shanghai-bund-river-hotel-doors';

const opening=7.724;
const outer=11.934;
const louvre=14.712;

function paving(k: RiverHotel) {
  const {g,m,podium}=k;
  const streetLine=podium.slice(0,4);
  const edge=(d:number):Plan=>streetLine.map((_,i)=>offsetPoint(streetLine,i,-d));
  const strip=(a:number,b:number,y:number,h:number,mat:THREE.Material)=>
    g.extrude({points:[...edge(a),...edge(b).reverse()]},y,h,mat);
  strip(-.074,3.957,0,street,m.paver);
  strip(3.952,4.218,0,street+.019,m.zinc);
  strip(1.821,1.89,street-.013,.023,m.zinc);
  strip(3.715,3.792,street-.021,.022,m.iron);
  const rim=edge(3.749);
  for (let j=0;j<3;j++) {
    const a=rim[j],b=rim[j+1],f=front(a,b);
    const span=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.floor(span/1.255);
    for(let i=0;i<n;i++) k.box(f,[.039,.022,.115],[(i-(n-1)/2)*span/n,street-.004,0],m.zinc);
  }
  // The adjacent ground and the adjoining building at number 15 are
  // outside this paving strip. The western plant deck is on the low wing.
  for(const u of [-15.42,-12.317,-9.224]) {
    k.box(north,[2.577,.386,3.226],[-u,15.067,-27.539],m.rust);
    k.box(north,[2.306,.881,2.951],[-u,15.655,-27.528],m.zinc);
    for(let j=0;j<6;j++) k.box(north,[2.224,.035,.067],[-u,15.365+j*.117,-26.025],m.iron);
    for(const d of pair) {
      k.disc([u,16.113,27.528+d*.686],.571,.057,m.iron,12);
      k.disc([u,16.151,27.528+d*.686],.169,.038,m.zinc,9);
    }
  }
}

function keyStone(k: RiverHotel, f: Face,x: number,y: number,size: number,reach: number) {
  const wedge=new THREE.BoxGeometry(.493*size,.841*size,.216*size);
  const p=wedge.attributes.position;
  for(let i=0;i<p.count;i++) if (p.getY(i)<0) p.setX(i,.586*p.getX(i));
  onFace(k.g,f,wedge.translate(x,y,reach),k.m.trim);
  k.lip(f,.518*size,.094*size,.261*size,[x,y+.393*size,reach+.157*size],k.m.pier);
}

// A round oculus between two slit windows marks the restaurant entrance
// on the east frontage. The hotel lobby is around the corner.
function oculus(k: RiverHotel,f: Face) {
  const {g,lip,m}=k;
  lip(f,2.568,3.256,.454,[0,10.238,.046],m.stone);
  onFace(g,f,new THREE.CircleGeometry(.593,24).translate(0,10.297,.085),m.night);
  for(const [r,d,t] of [[.797,.137,.097],[.604,.093,.193],[.526,.024,.224]]) {
    onFace(g,f,new THREE.TorusGeometry(r,d,6,24).translate(0,10.297,t),r>.6?m.trim:m.iron);
  }
  for (let i=0;i<12;i++) {
    const a=i*pi/6;
    onFace(g,f,new THREE.BoxGeometry(.048,.266,.163).translate(0,.691,.147).rotateZ(a).translate(0,10.297,0),m.rust);
  }
  keyStone(k,f,0,11.111,.589,.277);
}

function registers(k: RiverHotel, f: Face, side: number,w: number) {
  const {m,flat,lip}=k;
  const count=side===0?9:side===1?2:side===2?4:Math.max(1,Math.floor(w/3.46));
  const pitch=side===0?3.54:w/count;
  const decorated=side<3;
  const band=outer-opening;
  let from=-w/2;
  for(let i=0;i<count;i++) {
    const x=(i-(count-1)/2)*pitch, mid=side===2 && (i===1||i===2);
    const window=mid?.961:1.762;
    const center=mid?x*.813:x;
    const left=center-window/2,right=center+window/2;
    const sill=9.011,head=11.081;
    lip(f,left-from,band,.46,[(left+from)/2,(opening+outer)/2,0],m.rust,'pier');
    lip(f,window,sill-opening,.413,[center,(opening+sill)/2,0],m.rust,'sill');
    lip(f,window,outer-head,.44,[center,(head+outer)/2,0],m.rust,'sill');
    flat(f,window+.014,head-sill+.008,[center,(head+sill)/2,-.261],i%3===1?m.lit:m.night);
    flat(f,window,.076,[center,sill+.287,-.211],m.iron);
    for(const d of pair) flat(f,.071,head-sill,[center+d*(window-.063)/2,(sill+head)/2,-.223],m.iron);
    lip(f,window+.407,.153,.433,[center,sill-.038,.189],m.trim);
    if(decorated) {
      lip(f,window+.308,.132,.313,[center,sill-.173,.117],m.pier);
      for(const d of pair) lip(f,.128,head-sill+.217,.173,[center+d*(window+.118)/2,(sill+head)/2+.037,.124],m.stone);
      lip(f,window+.25,.151,.204,[center,head+.083,.157],m.stone);
      keyStone(k,f,center,head+.074,.559,.243);
    }
    from=right;
    const l=outer+.33, h=louvre-.266, width=side===2?1.694:1.553;
    lip(f,width+.164,h-l+.121,.189,[x,(l+h)/2,-.048],m.iron);
    for (let j=0;j<10;j++) flat(f,width,.047,[x,l+.074+(j/10)*(h-l),-.021],m.zinc);
    for (const d of pair) lip(f,.121,h-l+.167,.24,[x+d*(width+.1)/2,(l+h)/2,.103],m.trim);
  }
  lip(f,w/2-from,band,.41,[(w/2+from)/2,(outer+opening)/2,0],m.rust,'pier');
  if(side===2) oculus(k,f);
  // The screen projects from a recessed dark backing.
  lip(f,w,louvre-outer,.241,[0,(outer+louvre)/2,-.24],m.rust,'pier');
  for(let j=0;j<=count;j++) {
    const x=(j-count/2)*pitch, edge=j===0||j===count;
    const u=side===0?x:x+(edge?(j===0?.413:-.413):0);
    const breadth=edge && side!==0?.848:1.818;
    lip(f,breadth,2.52,.327,[u,13.339,.056],m.rust,'pier');
    if(!decorated) continue;
    lip(f,.678,2.381,.17,[u,13.315,.188],m.pier,'pier');
    lip(f,.798,.16,.224,[u,12.36,.221],m.trim);
    lip(f,.807,.657,.246,[u,14.14,.258],m.trim);
    for(const d of pair) lip(f,.042,1.433,.041,[u+d*.221,13.107,.218],m.trim,'pier');
    onFace(k.g,f,new THREE.TorusGeometry(.162,.042,3,10).translate(u,14.147,.281),m.rust);
    lip(f,.183,.183,.132,[u,14.147,.323],m.pier);
  }
  if(side===0) streetName(k,f,13.331);
  if(side===1) {
    for(const y of [13.046,13.719]) lip(f,3.759,.05,.174,[0,y,.376],m.iron);
    maxx(k,f,[0,13.559,.372],3.452,m.sign,true);
  }
}

function post(k: RiverHotel, f: Face,l: number,r: number,lit: boolean) {
  const {m,g,lip}=k, x=(l+r)/2,w=r-l;
  if(!lit || w<.67) {
    lip(f,w,opening,.498,[x,opening/2,.011],m.rust,'pier');
    return;
  }
  // Signed metre coordinates around 256 drive the existing two-way
  // sconce wash. The stone seams remain continuous in object space.
  const fixture=5.149;
  const pier=new THREE.BoxGeometry(w,opening,.487);
  const p=pier.attributes.position, uv=pier.attributes.uv;
  for(let i=0;i<p.count;i++) uv.setXY(i,256+p.getX(i),256+p.getY(i)+opening/2-fixture);
  onFace(g,f,pier.translate(x,opening/2,-.233),m.rust);
  lip(f,w+.082,1.189,.21,[x,.666,.114],m.zinc);
  lip(f,w+.107,.141,.274,[x,1.342,.187],m.trim);
  lip(f,w+.063,.129,.206,[x,1.468,.145],m.pier);
  for(let i=0;i<7;i++) lip(f,w-.033,.041,.055,[x,1.916+i*.819,.034],m.zinc,'sill');
  lip(f,.231,.703,.147,[x,fixture-.038,.14],m.iron);
  const lamp=new THREE.BoxGeometry(.382,.581,.293);
  const points=lamp.attributes.position;
  for(let i=0;i<points.count;i++) if(points.getY(i)<0) points.setX(i,points.getX(i)*.564);
  onFace(g,f,lamp.translate(x,fixture,.284),m.iron);
  for (const d of pair) lip(f,d<0?.172:.321,.042,.163,[x,fixture+d*.305,.377],m.edge);
  if(w>1.94) keyStone(k,f,x,8.217,1.39,.18);
}

type Opening = [x: number, w: number, role: 'shop'|'dining'|'lobby'|'entry'|'service'];
function retail(k: RiverHotel,f: Face,x: number,w: number,role: Opening[2]) {
  const {m,flat,box,lip}=k;
  const door=role==='entry' || role==='dining';
  for(const d of pair) {
    lip(f,.144,opening-.429,.318,[x+d*(w-.141)/2,opening/2+.215,-.104],m.stone,'pier');
    lip(f,.086,opening-.443,.269,[x+d*(w-.346)/2,opening/2+.224,-.207],m.iron,'pier');
    keyStone(k,f,x+d*(w/2-.062),8.174,1.239,.19);
  }
  lip(f,w+.005,.188,.613,[x,opening-.051,.074],m.trim,'sill');
  lip(f,w-.269,.124,.383,[x,opening-.197,-.089],m.iron,'sill');
  for (const d of pair) {
    const mould=new THREE.BoxGeometry(.062,.774,.111).rotateZ(-.27*d);
    onFace(k.g,f,mould.translate(x+d*(w/2-.579),8.146,.092),m.zinc);
  }
  lip(f,w-.855,.062,.112,[x,8.398,.117],m.zinc,'sill');
  lip(f,w-.588,.111,.193,[x,7.886,.146],m.pier,'sill');
  const high=role==='lobby'||role==='entry';
  const middle=4.237;
  flat(f,w-.359,2.763,[x,6.111,-.406],high?m.clear:m.night);
  if (w>3.5) {
    for (const v of pair) box(f,[.054,2.737,.08],[x+v*w*.236,6.099,-.371],m.iron);
  }
  box(f,[w-.23,.811,.198],[x,middle+.143,-.315],m.iron);
  if(door) return;
  const service=role==='service';
  const h=service?3.336:2.679;
  flat(f,w-.359,h,[x,3.984-h/2,-.414],high?m.clear:m.display);
  lip(f,w-.285,service?.651:1.313,.276,[x,service?.357:.732,-.286],service?m.rust:m.iron);
  if(w>3.5) for (const d of pair) box(f,[.061,h,.077],[x+d*w*.237,3.985-h/2,-.371],m.iron);
  if(role==='shop') {
    // Dark muntins and small graphic inlays behind the pavement windows.
    // The displays are symbolic; the shop tenants change independently.
    box(f,[w-.295,.532,.191],[x,4.526,-.286],m.iron);
    for(let j=-3;j<=3;j++) flat(f,.032,.483,[x+j*.193,4.529,-.184],m.zinc);
    const print=x<0?m.teal:m.blue;
    flat(f,w-.473,1.863,[x,2.74,-.368],print);
    if(Math.abs(x)>8) {
      for(let i=0;i<8;i++) {
        const a=i*pi/4;
        const facet=new THREE.CircleGeometry(.19,6).scale(1,.455,1).translate(.206,0,0).rotateZ(a);
        onFace(k.g,f,facet.translate(x,2.853,-.321+.001*i),i%2?m.gold:m.ivory);
      }
      for(let i=0;i<3;i++) flat(f,.683-.097*i,.022,[x,2.376-.072*i,-.312],m.ivory);
    } else if(Math.abs(x)>3) {
      // A small skyline print at either side of the restaurant.
      for(let i=-5;i<=5;i++) {
        const h=.169+.247*(1+Math.sin(12.17*i+x))+Math.abs(i%3)*.046;
        flat(f,.082,h,[x+i*.104,2.397+h/2,-.323],i%3?m.gold:m.wood);
      }
      flat(f,1.179,.022,[x,2.334,-.317],m.ivory);
      flat(f,.022,.913,[x-.198,2.868,-.313],m.ivory);
      for (const h of [2.619,3.077]) {
        onFace(k.g,f,new THREE.CircleGeometry(.091,10).translate(x-.198,h,-.308),m.red);
      }
    } else {
      const ring=new THREE.RingGeometry(.411,.435,16);
      onFace(k.g,f,ring.translate(x,2.803,-.322),m.gold);
      const stalk=new THREE.PlaneGeometry(.042,.375).translate(x,2.679,-.318);
      onFace(k.g,f,stalk,m.ivory);
      flat(f,.237,.031,[x,2.506,-.314],m.ivory);
      const cup=new THREE.CircleGeometry(.206,10,pi,pi);
      onFace(k.g,f,cup.scale(1,1.175,1).translate(x,3.061,-.306),x<0?m.red:m.gold);
    }
    for(const d of pair) flat(f,w-.801,.031,[x,2.793+d*.68,-.314],m.gold);
    flat(f,.791,.082,[x,1.693,-.307],m.wood);
  }
  if (service) {
    box(f,[w+.081,.239,1.003],[x,4.307,.115],m.iron);
    box(f,[w-.435,.043,.513],[x,4.175,.201],m.edge);
    const leaf=(w-.52)/2;
    for(const d of pair) {
      box(f,[leaf-.037,2.692,.063],[x+d*leaf/2,1.976,-.347],m.iron);
      flat(f,leaf-.158,2.25,[x+d*leaf/2,2.053,-.308],m.night);
      box(f,[.054,.633,.063],[x+d*.137,1.751,-.236],m.gold);
      for(const dy of pair) box(f,[.047,.057,.102],[x+d*.137,1.751+dy*.237,-.284],m.gold);
    }
    box(f,[w-.352,.091,.113],[x,3.348,-.331],m.iron);
    box(f,[w-.392,.133,.043],[x,4.303,.637],m.blue);
    for (let j=0;j<3;j++) box(f,[w-.291,.159,.375],[x,street+.147*j+.077,.627-.343*j],m.trim);
  }
}

export function podium(k: RiverHotel) {
  const {m,g,podium,lip,flat}=k;
  paving(k);
  sides(podium,(a,b,side,w)=>{
    const f=front(a,b);
    if(side>2) {
      lip(f,w,base,.527,[0,base/2,0],m.rust,'pier');
      const n=Math.floor(w/3.385);
      for(let i=0;i<n;i++) {
        const x=w*((i+.5)/n-.5);
        for(let j=0;j<4;j++) {
          lip(f,1.651,2.321,.115,[x,2.358+j*3.387,.084],m.iron);
          flat(f,1.477,2.134,[x,2.366+j*3.387,.105],(i+j)%3?m.night:m.lit);
        }
      }
      return;
    }
    const openings: Opening[]= side===0 ? [
      [-12.712,2.412,'shop'],[-6.823,5.516,'lobby'],[0,5.516,'entry'],[6.823,5.516,'lobby'],
      [12.068,2.355,'service'],[15.894,2.441,'shop'],
    ]:side===1 ? [[-1.813,2.329,'shop'],[1.813,2.329,'shop']]:
      [[-4.918,2.047,'shop'],[0,5.681,'dining'],[4.918,2.047,'shop']];
    const face=side===0?north:f;
    let pos=side===0?-b[0]:-w/2;
    for(const [x,width,role] of openings) {
      post(k,face,pos,x-width/2,true);
      retail(k,face,x,width,role);
      pos=x+width/2;
    }
    post(k,face,pos,side===0?-a[0]:w/2,true);
    registers(k,f,side,w);
  });
  moulding(k,podium,[
    [-.204,11.741,m.stone],[.141,11.837,m.rust],[.301,11.982,m.trim],[.396,12.001,m.pier],
    [.401,12.125,m.trim],[.214,12.18,m.edge],[-.253,12.209,m.rust],
  ]);
  moulding(k,podium,[
    [-.312,14.413,m.trim],[.283,14.493,m.pier],[.374,14.564,m.trim],[.382,14.611,m.edge],
    [.508,14.726,m.pier],[.953,14.844,m.trim],[.997,15.008,m.trim],[1.034,15.048,m.zinc],
    [.011,15.083,m.zinc],
  ]);
  g.extrude({points:podium},14.666,.238,m.zinc);
  foyer(k);
  restaurantDoor(k);
}

