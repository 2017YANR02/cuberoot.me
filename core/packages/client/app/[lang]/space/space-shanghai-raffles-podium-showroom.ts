import { length, localFace, type Face } from './space-shanghai-block';
import { floor, run, second, turn, type Podium } from './space-shanghai-raffles-podium-kit';

// Unit 01-01 faces Haimen Road. The two cars describe the use of the shop,
// not an assertion about the exact models in the current display.
// https://dealer.yiche.com/100261673
function car(k:Podium,f:Face,tall:boolean) {
  const {m,box,mesh}=k;
  const body=tall?m.steel:m.ivory, h=tall?.168:0;
  const base=floor+.096;
  const wheel=mesh(m.graphite),chrome=mesh(m.steel);
  box(f,0,floor+.046,0,3.848,.092,5.942,m.paving);
  box(f,0,floor+.093,0,3.786,.006,5.889,m.travertine);
  for(const s of [-1,1])box(f,s*1.872,floor+.097,0,.027,.009,5.808,m.opal);
  const sections=[
    [-2.35,.736,.73,.88,.698],[-2.186,.884,.853,.954,.713],
    [-1.521,.955,.909,1.177+h,.733],[-.866,.947,.932,1.455+h,.706],
    [-.248,.956,.916,1.509+h,.727],[.549,.943,.897,1.442+h,.718],
    [1.397,.94,.821,.961,.767],[1.994,.933,.746,.838,.713],
    [2.316,.798,.682,.748,.661],[2.388,.717,.592,.639,.624],
  ];
  const profiles=sections.map(([z,w,belt,top,a])=>[
    f(-w*.856,base+.176,z),f(w*.856,base+.176,z),f(w,base+.537,z),
    f(w*.952,base+belt,z),f(a,base+top-.044,z),f(0,base+top,z),
    f(-a,base+top-.044,z),f(-w*.952,base+belt,z),f(-w,base+.537,z),
  ]);
  for(const [i,row] of profiles.entries()) {
    const prev=profiles[i-1],n=row.length;
    for(let j=0;j<n;j++){
      const a=(j+1)%n;
      const centre=f(0,base+.463,sections[i][0]);
      if(!i)mesh(body).triangle(row[a],row[j],centre);
      else {
        const glass=(j===3||j===6)?i>=3&&i<=6:(j===4||j===5)&&i>=2&&i<=6;
        const paint=glass?m.charcoal:j===0?m.graphite:body;
        mesh(paint).quad(prev[j],prev[a],row[a],row[j]);
        if(i===profiles.length-1)mesh(body).triangle(row[j],row[a],centre);
      }
    }
  }
  for(const s of [-1,1]){
    for(const z of [-1.471,1.494]){
      const point=(i:number,r:number,d:number)=>{
        const t=i*Math.PI/7;
        return f(s*d,base+.349+r*Math.cos(t),z+r*Math.sin(t));
      };
      for(let i=0;i<14;i++){
        const a=s>0?i:i+1,b=s>0?i+1:i;
        wheel.quad(point(a,.349,.989),point(b,.349,.989),point(b,.247,.993),point(a,.247,.993));
        wheel.quad(point(a,.349,.812),point(b,.349,.812),point(b,.349,.989),point(a,.349,.989));
        wheel.triangle(point(a,.249,.99),point(b,.249,.99),point(a,0,.99));
        if(i%2===0)chrome.triangle(point(a,.238,.997),point(b,.238,.997),point(a,0,.997));
      }
    }
    box(f,s*.902,base+1.015,.918,.317,.096,.13,body);
    wheel.strut(f(s*.911,base+.918,-.344),f(s*.705,base+1.464+h,-.317),.052);
    for(const z of [-1.071,.157])box(f,s*.912,base+.814,z,.031,.021,.172,m.graphite);
    mesh(m.opal).strut(f(s*.061,base+.588,2.399),f(s*.729,base+.639,2.364),.039);
  }
  box(f,0,base+.376,2.394,1.137,.139,.017,m.graphite);
  box(f,0,base+.301,2.412,.416,.128,.02,m.mint);
  box(f,0,base+.676,-2.359,1.318,.064,.036,m.red);
  // The information lectern stands inside the raised display island.
  box(f,1.394,base+.357,1.872,.123,.722,.153,m.steel);
  box(f,1.394,base+.896,1.872,.451,.359,.119,m.graphite);
  k.face(f,1.192,1.593,base+.755,base+1.03,1.937,m.opal);
  for(let i=0;i<3;i++)k.face(f,1.232,1.541-i*.048,base+.81+i*.066,base+.826+i*.066,1.94,m.pavingDark);
  for(const s of [-1,1]){
    const a=f(s*1.469,4.741,-2.579),b=f(s*1.469,4.741,2.579);
    mesh(m.opal).strut(a,b,.098);
    for(const z of [-2.579,2.579]) {
      chrome.strut(f(s*1.469,4.768,z),f(s*1.469,second-.739,z),.029);
    }
  }
  for(const s of [-1,1])mesh(m.opal).strut(f(-1.471,4.741,s*2.577),f(1.471,4.741,s*2.577),.099);
}

export function showroom(k:Podium) {
  const {m,p,box,face}=k;
  // Keep the inner side open to the Mercury gallery.
  car(k,localFace(108.956,-31.201,-1.214),false);
  car(k,localFace(108.117,-42.771,-2.231),true);
  const f=run(p[26],p[27]);
  box(f,0,5.491,-.036,7.824,1.464,.197,m.graphite);
  k.text(f,'XPENG',0,5.461,.171,4.716,.678,m.opal);
  // The tapering north bay has separate display windows and metal screens.
  for(const i of [32,33,34]){
    const a=p[i],b=p[i+1],w=length(a,b)-4.284;
    const n=Math.max(1,Math.round(w/4.743));
    const frame=run(a,b);
    for(let j=0;j<n;j++){
      const span=w/n-.314,t=turn(frame,((j+.5)/n-.5)*w,-1.893);
      box(t,0,2.231,-.815,span,4.09,.242,m.timber);
      box(t,0,.51,-.136,span+.018,.61,1.219,m.travertine);
      box(t,0,4.13,-.136,span+.054,.228,1.326,m.bronze);
      box(t,0,4.001,.419,span-.06,.061,.139,m.honey);
      for(const s of [-1,1])box(t,s*(span/2-.064),2.149,.394,.109,3.891,.132,m.bronze);
      if((i+j)%2) {
        face(t,-span*.391,span*.391,.872,3.959,-.688,m.poster,1,1,(i%3)*2);
      } else {
        for(let d=-1;d<=1;d++) {
          const x=d*span*.285;
          const high=1.437+d*.429;
          box(t,x,.816+high/2,0,.716,high,.527,m.ivory);
          box(t,x,.885+high,0,.768,.137,.581,m.bronze);
          box(t,x,1.149+high,0,.361,.393,.245,d===0?m.red:m.walnut);
        }
      }
    }
  }
}
