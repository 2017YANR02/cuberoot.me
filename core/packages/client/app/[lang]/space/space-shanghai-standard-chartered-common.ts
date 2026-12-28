import { localFace } from './space-shanghai-block';
import { pair, pi, south, type Kit } from './space-shanghai-standard-chartered-kit';
import { cluster } from './space-shanghai-standard-chartered-garden';

// Four opposing pairs in the two ground-floor banks share the axial
// passage in the photographs. Only the high bank opens on the top floor.
export function lifts(k: Kit, y: number, high: boolean) {
  const {m,box,panel,print}=k;
  const h=high?2.83:3.746, end=6.21;
  for (const s of pair) {
    const face=localFace(s*1.97,0,s*pi/2);
    box(high?m.paint:m.mullion,s*4.513,y+h*.5,0,5.112,h,2*end);
    panel(m.amber,face,0,y+.088,.032,12.427,.086,.064);
    for(let j=0;j<4;j++) {
      const z=4.639-j*3.099;
      if (high && j>=2) {
        panel(m.maple,face,z*s,y+1.246,.046,2.332,2.467,.1);
        continue;
      }
      panel(m.alloy,face,z*s,y+1.354,.055,2.288,2.707,.13);
      panel(m.ink,face,z*s,y+1.122,.122,1.679,2.232,.087);
      for(const e of pair)
        panel(m.sill,face,z*s+e*.403,y+1.125,.163,.789,2.199,.064);
      panel(m.ink,face,z*s,y+2.469,.138,.419,.178,.075);
      panel(m.lamp,face,z*s+(high?0:.072),y+2.47,.181,.123,.049,.014);
      panel(m.alloy,face,z*s+.978,y+1.167,.164,.134,.408,.096);
      panel(m.lamp,face,z*s+.977,y+1.197,.221,.043,.051,.017);
    }
    for (const z of high?[1.541]:[-3.064,3.064]) {
      const x=s*1.579;
      box(m.mullion,x,y+.485,z,.417,.968,.458);
      box(m.ink,x,y+.044,z,.456,.081,.479);
      cluster(k,x,y+.955,z,.321,.366,11);
      for(let i=0;i<7;i++) {
        const a=i*2.3986, u=x+Math.sin(a)*.219,v=z+Math.cos(a)*.219,b=y+1.21+.024*i;
        m.herb.strut([x,y+.943,z],[u,b+.047,v],.009);
        const top=b+.081;
        m.red.triangle([u-.06,b+.024,v-.011],[u,top,v+.027],[u+.015,b+.021,v-.041]);
        m.red.triangle([u-.056,b+.02,v],[u+.013,b+.016,v-.042],[u+.013,b-.041,v+.047]);
        m.amber.strut([u,b+.018,v],[u+.027,top,v],.012);
      }
    }
  }
  if (!high) box(m.alloy,0,y+h+.105,0,4.098,.211,12.422);
  for(let i=-2;i<=2;i++) {
    const z=i*2.483;
    box(m.sill,0,y+h-.051,z,3.91,.102,1.397);
    box(m.lamp,0,y+h-.109,z,3.671,.019,1.254);
  }
  if (high) print(m.ink,south,'28',[-4.898,y+1.702,end+.058],.63,.502);
  else {
    // Jointing in the two granite walls and a wayfinding numeral in
    // each lift portal keep the steel doors legible at walking height.
    for(const s of pair) {
      const f=localFace(s*1.947,0,s*pi/2);
      for(const u of [-6.036,-3.074,0,3.074,6.036])
        panel(m.ink,f,u,y+1.898,0,.019,3.644,.024);
      for(const h of [1.209,2.717,3.362])
        panel(m.ink,f,0,y+h,.001,12.326,.018,.021);
      for(let j=0;j<4;j++) {
        const u=(4.639-j*3.099)*s;
        print(m.paint,f,'1',[u-.086,y+2.468,.174],.044,.106);
      }
    }
  }
}

export function partition(k: Kit, x: number, z: number, y: number, h: number, w: number, angle = 0) {
  const { m,sheet,panel }=k, f=localFace(x,z,angle), n=Math.ceil(w/1.957);
  sheet(m.clear,f,0,y+.033,0,w,y+h-.04);
  for (const v of [.061,h-.061]) panel(m.mullion,f,0,y+v,0,w,.113,.068);
  panel(m.paint,f,0,y+1.006,0,w,.047,.025);
  for (let j=0;j<=n;j++) {
    const u=-w/2+j*w/n;
    m.alloy.strut(f(u,y+.112),f(u,y+h-.111),j===0||j===n?.047:.017);
  }
}
