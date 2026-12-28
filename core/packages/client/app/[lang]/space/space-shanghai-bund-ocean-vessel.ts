import { localFace, planPoint, type Plan } from './space-shanghai-block';
import { entry, pi, signs, type Ocean } from './space-shanghai-bund-ocean-kit';

// An unnumbered container carrier in a brass case. The raised stern bridge,
// stepped bays, forecastle and bulb are all part of the lobby exhibit.
export function oceanVessel(k:Ocean) {
  const {m,part,sheet,label,floor} = k;
  const f=localFace(-3.938,-9.76,-pi/2);
  const y=entry+.917;
  part(m.dark,f,0,entry+.102,0,5.685,.203,1.163);
  part(m.walnut,f,0,entry+.51,0,5.782,.676,1.256);
  part(m.brass,f,0,y-.113,0,5.855,.067,1.287);
  part(m.stone,f,0,y-.043,0,5.898,.081,1.31);
  part(m.display,f,0,y+.006,0,5.733,.023,1.141);
  for(const s of signs) {
    for(const t of signs) {
      part(m.brass,f,s*2.919,y+.636,t*.623,.044,1.283,.044);
    }
    const side=localFace(-3.938,-9.76-s*2.919,s===1?pi:0);
    sheet(m.glass,side,1.236,y,y+1.267);
    part(m.brass,f,0,y+1.276,s*.623,5.862,.046,.049);
    part(m.lamp,f,0,y+1.238,s*.563,5.796,.017,.041);
    sheet(m.glass,f,5.784,y+.025,y+1.254,s*.62);
    part(m.brass,f,s*2.913,y+1.275,0,.041,.044,1.211);
  }
  m.glass.quad(f(-2.906,y+1.267,-.613),f(-2.906,y+1.267,.613),f(2.906,y+1.267,.613),f(2.906,y+1.267,-.613));
  const stations=[[-2.57,.219],[-2.419,.32],[-2.042,.367],[1.574,.367],[2.086,.283],[2.448,.138],[2.645,.018]];
  const points:Plan = [...stations.map(([u,d])=>planPoint(f,u,-d)), ...stations.slice().reverse().map(([u,d])=>planPoint(f,u,d))];
  const lower=stations.map(([u,d])=>[(u-.107)*.943,d*.731]);
  const keel:Plan=[...lower.map(([u,d])=>planPoint(f,u,-d)),...lower.slice().reverse().map(([u,d])=>planPoint(f,u,d))];
  for (let i=0;i<points.length;i++) {
    const j=(i+1)%points.length;
    const [a,b]=keel[i], [c,d]=keel[j], [e,g]=points[i], [h,l]=points[j];
    m.red.quad([a,y+.023,b],[e,y+.16,g],[h,y+.16,l],[c,y+.023,d]);
  }
  floor(m.cobalt,points,y+.16,.207);
  floor(m.silver,points,y+.368,.023);
  const deck=y+.391;
  label(m.opal,f,'COSCO',[-.537,y+.265,.369],.825,.116,.008);
  const paints=[m.red,m.cobalt,m.display,m.silver,m.saddle,m.leather];
  for (let j=0;j<11;j++) {
    const x=-1.402+.317*j;
    for (let t=-2;t<=2;t++) {
      const levels=j===10&&Math.abs(t)>1?0:2+Number((j+2*t)%4===0);
      for (let h=0;h<levels;h++) {
        part(paints[(j*3+h+2*t+12)%6],f,x,deck+.061+h*.124,t*.127,.302,.119,.119);
      }
    }
  }
  // White accommodation block aft with a continuous, dark wraparound bridge.
  part(m.porcelain,f,-1.821,deck+.232,0,.439,.466,.613);
  for (let j=0;j<4;j++) {
    const height=deck+.113*j+.067;
    for (const s of signs) part(m.sash,f,-1.827,height,s*.309,.268,.046,.016);
  }
  part(m.silver,f,-1.852,deck+.47,0,.456,.037,.848);
  part(m.dark,f,-1.827,deck+.523,0,.419,.072,.77);
  part(m.porcelain,f,-1.823,deck+.578,0,.474,.054,.863);
  part(m.sash,f,-2.221,deck+.214,0,.241,.437,.357);
  part(m.red,f,-2.219,deck+.416,0,.25,.113,.378);
  part(m.cobalt,f,-2.221,deck+.483,0,.25,.045,.371);
  for(const x of [-1.822,2.244]) {
    const top=x<0?.788:.397;
    part(m.porcelain,f,x,deck+top*.5,0,.027,top,.026);
    for (const h of [.057,.134]) part(m.silver,f,x,deck+top-h,0,.021,.018,.284-h);
  }
  for (const s of signs) {
    for (let j=4;j<7;j++) {
      const [x,d]=stations[j];
      m.silver.strut(f(x,deck,s*d),f(x,deck+.063,s*d),.014);
      m.silver.strut(f(x,deck+.063,s*d),f(stations[j-1][0],deck+.063,s*stations[j-1][1]),.011);
    }
  }
}
