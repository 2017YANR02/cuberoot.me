import { CatmullRomCurve3, Vector3 } from 'three';
import { between, length, type Plan, type Point } from './space-shanghai-block';
import { flowers } from './space-bund-waitanyuan-flowers';
import { tree } from './space-shanghai-planting';
import { base, pair, type Estate, type Mat } from './space-bund-waitanyuan-kit';

// The grass, drive and riverside border use the same coordinates as the
// steps. South Suzhou Road and the towpath remain separate city objects.
export function garden(h:Estate) {
  const {g,m,place,plane,box,ellipsoid}=h;
  const origin=plane(0,0);
  function ground(p:Plan,y:number,mat:Mat) {
    g.extrude({points:p.map(([x,z])=>[-x,-z])},base-.086,y+.086,mat);
  }
  const curve=(p:Plan)=>new CatmullRomCurve3(p.map(([x,z])=>new Vector3(x,0,z)));
  function walkway(p:Plan,w:number,y:number,mat:Mat) {
    const c=curve(p), n=Math.ceil(c.getLength()/1.43);
    const line=c.getSpacedPoints(n), left:Plan=[], right:Plan=[];
    for(let i=0;i<=n;i++){
      const {x,z}=line[i], t=c.getTangentAt(i/n);
      left.push([x-t.z*w/2,z+t.x*w/2]);
      right.push([x+t.z*w/2,z-t.x*w/2]);
    }
    ground([...left,...right.reverse()],y,mat);
  }
  function steppers(p:Plan,w:number) {
    const c=curve(p), n=Math.ceil(c.getLength()/.637);
    for(let i=0;i<n;i++){
      const {x,z}=c.getPointAt((i+.5)/n), t=c.getTangentAt((i+.5)/n);
      box(plane(x,z,Math.atan2(t.z,t.x)),0,.026,0,.478,.071,w,m.granite);
    }
  }
  function grove(p:number[][]) {
    for(const [x,z,height,radius] of p)tree(g,place(x,-.05,z),height,radius,m.bark,m.leaf);
  }
  function border(p:Plan,width:number,height:number) {
    const c=curve(p), n=Math.ceil(c.getLength()/(width*.54));
    for(let i=0;i<=n;i++) {
      const {x,z}=c.getPointAt(i/n);
      const a=height*(.86+.14*Math.sin(i*2.48));
      const r=width*(.54+.076*Math.sin(i*7.88));
      ellipsoid(origin,x,a*.347,z,r,a*.684,r*(.9+.15*Math.cos(i)),i%4?m.hedge:m.young,0);
    }
  }
  // White stone piers carry the iron leaves. A continuous view through
  // the bars preserves the sightline up to the terrace from the bridge.
  function railing(p:Plan) {
    for(let i=0;i<p.length-1;i++){
      const a=p[i], b=p[i+1], l=length(a,b), n=Math.round(l/3.67);
      const f=plane(...a,Math.atan2(b[1]-a[1],b[0]-a[0]));
      box(f,l/2,.179,0,l,.496,.422,m.brick);
      box(f,l/2,.461,0,l,.087,.498,m.granite);
      for(const y of [.615,1.683,1.812])box(f,l/2,y,0,l,.043,.056,m.gate);
      for(let j=0;j<n;j++){
        const pitch=l/n, count=Math.floor(pitch/.188);
        for(let k=1;k<count;k++)box(f,(j+k/count)*pitch,1.22,0,.031,1.426,.031,m.gate);
        if(j) {
          box(f,pitch*j,1.25,0,.088,1.51,.088,m.gate);
          box(f,pitch*j,1.916,0,.134,.076,.134,m.gate);
          h.lathe(f,pitch*j,2.001,0,[[.063,-.048],[.077,.017],[.043,.075],[.012,.11]],m.gate,6);
        }
      }
    }
    for(const [x,z] of p) {
      box(origin,x,.99,z,.575,2.07,.575,m.brick);
      box(origin,x,1.948,z,.631,.092,.631,m.carved);
      box(origin,x,2.048,z,.734,.115,.734,m.granite);
      box(origin,x,2.139,z,.568,.086,.568,m.rail);
    }
  }
  // The two inward-folded gate leaves leave room for the existing
  // service drive. Their rails rise gently towards the meeting stiles.
  function gate() {
    for(const s of pair) {
      const x=s<0?-58.54:-50.8, z=s<0?59.52:58.58;
      const f=plane(x,z,-Math.PI/2-s*.164);
      box(f,1.841,.272,0,3.631,.114,.093,m.gate);
      box(f,1.841,.681,0,3.631,.086,.093,m.gate);
      const profile=(i:number)=>2.013+.364*Math.sin(i*Math.PI/38);
      for(let j=0;j<=19;j++) {
        const u=.055+j*.188, y=profile(j);
        box(f,u,(y+.293)/2,0,j%19?.038:.11,y-.101,.055,m.gate);
        if(j===19)continue;
        for(const v of [0,-.168])h.rod(f,[u,y+v,0],[u+.188,profile(j+1)+v,0],.052,m.gate);
      }
      for(const u of [.111,3.607])box(f,u,1.176,.012,.083,2.074,.101,m.gate);
      box(origin,x,2.254,z,.326,.208,.317,m.gate);
      ellipsoid(origin,x,2.554,z,.247,.243,.244,m.lamp,1);
      h.lathe(origin,x,2.772,z,[[.224,-.074],[.247,-.008],[.057,.099],[.018,.144]],m.gate,10);
    }
  }
  function bollard([x,z]:Point) {
    box(origin,x,.341,z,.124,.7,.124,m.gate);
    box(origin,x,.758,z,.144,.154,.144,m.lamp);
    box(origin,x,.863,z,.171,.077,.171,m.gate);
  }
  const edge:Plan=[[-50.8,58.58],[-36.2,56.94],[-7.2,49.682],[22,41.87],[48.3,32.64],[60,27.02],[77.45,16.18]];
  ground([[-51,14],[-37,6],[-26,-7],[24,-13],[76.43,-7],...edge.slice().reverse()],.026,m.turf);
  const drive:Plan=[[-54.76,60.45],[-54.76,36],[-54.5,13.1],[-58.9,-46.7]];
  walkway(drive,5.62,.049,m.path);
  walkway([[-54.5,13.1],[-48.2,14.6],[-38.6,9.4],[-33.8,4.1],[-29.6,-11.7],[-27.5,-47.6],
    [-18.1,-53.1],[-7.3,-54],[-1.8,-55.8],[-.7,-59.3]],4.45,.047,m.path);
  walkway([[-58.9,-46.7],[-50,-47],[-27.5,-47.6]],4.36,.045,m.path);
  ground([[-22,-5],[-22,.21],[22,.21],[22,-5]],.043,m.path);
  ground([[17,-5],[25,-8],[75,-8],[75,13],[68,17.35],[50,15.25],[42,5.74],[23,1.24]],.046,m.path);
  steppers([[-12.468,.617],[-19.346,1.428],[-26,1.41],[-30.8,11.3],[-30.8,19.7],[-34.66,27.6],[-30,32.1],
    [-18.6,37.6],[-8.44,42.37],[1.31,43.23],[15,39.48],[22.41,34.31],[23.5,27],
    [22.73,20.62],[19.2,14],[20,8],[16.35,3.4],[11.226,.596]],1.046);
  steppers([[-31,19.9],[-41.43,20.49],[-52.3,18.42]],1.139);
  ground([[-16.18,-51.4],[-11.98,-56.32],[-4.828,-57.947],[2.1,-56.707],[10.34,-51.7],
    [7.811,-49.84],[-9.16,-49.84]],.054,m.path);
  railing(edge);
  gate();
  railing([[-58.54,59.52],[-71.6,60.52],[-84.8,61.29]]);
  grove([
    [-24.1,-9.62,9.5,3.11],[-24,-30,11.3,3.58],[-25.16,4.98,10.6,4.13],[-23.3,11,8.3,3.16],
    [-25,19,13.9,5.77],[-33,10.2,11.1,4.92],[-34.1,22.88,7.6,3.16],[-45.6,24.7,15.3,6.38],
    [-42,32.1,9.4,4.49],[-38,42.4,16.64,7.73],[-46,50,12.5,4.86],[-33,49.37,11.86,4.37],
    [-24.34,45.64,14.5,5.677],[-18.6,43.8,6.78,3.32],[31.62,32.15,11.4,4.373],[35,26,14,6.02],
    [29,20.6,9.46,3.79],[26,10.8,11.5,4.09],[37.7,8.4,8,3.58],[46.7,18.62,11.5,3.71],
    [50.7,25.81,10.83,3.89],[71.1,16.11,7.58,1.97],[39.12,-22.61,13.83,6.79],
    [-38.85,-9.1,12.77,5.18],[-44.41,-14.23,9.68,4.89],[-50.01,-28.83,13.52,5.73],
    [-38.27,-33.81,11.322,5.232],[-32.8,-42.78,8.81,3.52],[-51.837,-40.88,10.684,4.342],
    [-24.698,-57.21,13.39,5.081],[13.262,-56.253,10.541,4.24],[36.636,-49.835,11.883,5.217],
    [33,-33.1,10.34,5.11],[25.8,-41.6,12,4.91],[29,-53.4,14.67,6.81],
  ]);
  for(const s of pair) {
    border([[-.69+s*13.9,-3.39],[-.69+s*20.3,-3.39]],1.07,1.086);
    border([[-.69+s*13.88,-2.7],[-.69+s*20.28,-2.7]],.64,.437);
  }
  border([[-18.91,-50.22],[-13.447,-50.21],[-7.243,-50.41]],1.424,.796);
  border([[7.044,-50.71],[14,-50.62],[18.22,-50.26]],1.293,.762);
  border([[-53,-39],[-45,-38.2],[-40.1,-36.24],[-39.32,-31.9]],2.53,1.354);
  border([[-50,-29.2],[-42.66,-22.407],[-40.9,-16.58],[-33.74,-10.3]],2.81,1.468);
  border([[-47.3,37],[-36.7,36],[-26,39],[-19.67,46]],3.4,1.86);
  border([[26,15],[29,21],[29.6,26.54],[36.7,32.6],[46.4,29.5]],3.14,1.64);
  border([[-27.3,9],[-23.74,13.6],[-23.9,18],[-29,21.4]],2.21,1.48);
  border([[48,21],[55,23.6],[64,22.6]],1.684,1.29);
  border([[-48.18,54.85],[-38.113,52.46],[-23.418,48.686],[-12.8,47.386]],1.66,1.233);
  border([[21.12,38.722],[37.554,34.078],[55.622,25.273]],1.264,1.041);
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1], b=edge[i], count=Math.ceil(length(a,b)/7.7);
    for(let j=0;j<count;j++){
      const [x,z]=between(a,b,j/count);bollard([x,z-.97]);
    }
  }
  // The triangular green on the opposite side of the road stops four
  // metres short of the quayside path. Its boundary follows way/744512990.
  ground([[-4,82],[1,74],[13,67],[50,56],[63,53],[85,38],[93,44],[72,66],[60,79],
    [45,86],[29,88],[17,99],[8,98],[0,92]],.022,m.turf);
  const riverside:Plan=[[0,92],[7,85],[12,80],[29,74],[44,73],[56,71],[62,63],[74,53],[88,41]];
  walkway(riverside,2.324,.052,m.path);
  grove([[2.3,79.74,6.872,2.793],[27.19,66.88,7.1,3.54],[31.4,80.8,10.46,3.518],
    [42,79.78,8.7,3.19],[46,64.35,9.562,4.477],[55.31,57.79,7.37,3.3],
    [54.08,76.48,10.6,3.42],[65.66,66.43,8.43,3.7],[71.19,49.51,9.89,4.25],[82,48.1,9.4,3.16]]);
  flowers(h);
}
