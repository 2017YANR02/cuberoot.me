import { CylinderGeometry, IcosahedronGeometry } from 'three';
import { type Face, wordmark } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { foldedScreen } from './space-shanghai-retail';
import { box, cap, lining, shift, signs, stoneCuts, threshold, type Bfc } from './space-shanghai-bund-bfc-kit';
import { palm } from './space-shanghai-bund-bfc-fittings';

function showcase(k: Bfc, f: Face, w: number, top: number, seed: number) {
  const {m,g} = k;
  const h = top-threshold;
  const floor = threshold+.165;
  sheet(m.clear,f,floor,top,-w/2,w/2,-.198);
  box(f,m.marble,0,threshold+.075,-.916,w,.18,1.734);
  box(f,m.led,0,floor+.026,-1.433,w,.069,.094);
  box(f,m.shade,0,floor+h/2,-1.804,w,h,.132);
  // Lit, recessed display panels are set behind the actual plinths.
  for (let i=-1;i<=1;i++) {
    const x=i*w*.238;
    const span = w*(i===0?.104:.086);
    const hi = (i===0?.769:.633)*top;
    sheet(m.bronze,f,floor,hi,x-span,x+span,-1.726);
    sheet(m.pearl,f,hi-.095,hi-.037,x-span,x+span,-1.715);
    for (const s of signs)
      sheet(m.led,f,floor,hi,x+span*s-.021,x+span*s+.021,-1.713);
  }
  box(f,m.bronze,0,top-.18,-.969,w,.41,1.673);
  box(f,m.pearl,0,top-.407,-.995,w-.164,.069,.092);
  for (const side of signs) {
    box(f,m.copper,side*(w/2-.056),floor+h/2,-.953,.131,h,1.695);
    for (let j=0;j<4;j++)
      box(f,m.gold,side*w*.375,1.453+j*1.101,-1.497,w*.211,.081,.397);
  }
  for (let j=-1;j<=1;j++) {
    const h = 1.066+.248*((j+seed)%3);
    const point = shift(f,j*w*.238,-.931);
    g.add(new CylinderGeometry(.384,.398,h,8,1,true),m.coping.material,point(0,floor+h/2));
    g.add(new CylinderGeometry(.407,.409,.069,8),m.gold.material,point(0,floor+h+.029));
    g.add(new IcosahedronGeometry(.354,0).scale(.807,1.458,1),
      (j===0?m.burgundy:m.gold).material,point(0,floor+h+.516));
  }
}

// Graphic bronze panels and bronze-bordered glass alternate above each
// display. Vary their subdivision rather than printing one shop image.
function shopFront(k: Bfc, f: Face, width: number, height: number, seed: number, showcaseBay: boolean) {
  const {m,g} = k;
  const jamb = Math.min(.685,width*.099);
  const w = width-2*jamb;
  const floors = height>19.8 ? 3 : height>11 ? 2 : 1;
  const head = floors===1 ? height-1.036 : floors===2 ? height*(seed%3===1?.503:.562) : 9.163;
  const bays = Math.ceil(w/2.145);
  for(const s of signs) {
    box(f,m.granite,s*(width-jamb)/2,height/2,-.321,jamb,height,.642);
    cap(f,m.gold,s*(w/2+.175),height/2,-.024,.094,height,.122);
    box(f,m.led,s*(w/2+.263),.492,.036,.243,.093,.104);
  }
  box(f,m.granite,0,height-.422,-.337,w,.844,.671);
  box(f,m.shade,0,threshold-.064,-.292,w,.153,.611);
  if (showcaseBay && w>5) showcase(k,f,w,head,seed);
  else sheet(m.display,f,threshold,head,-w/2,w/2,-.252,seed,0,seed+bays,1);
  lining(f,m.copper,0,threshold,head,w,-.253,.293,.056);
  for (let i=1;i<bays;i++) cap(f,m.frame,w*(i/bays-.5),(head+threshold)/2,-.185,.079,head-threshold,.165);
  if (head>6.7) box(f,m.gold,0,4.561,-.123,w,.081,.119);
  for(let j=1;j<floors;j++) {
    const pitch=(height-head-.79)/(floors-1);
    const lo = head+pitch*(j-1), hi=lo+pitch;
    const a = lo+1.023, b=hi-.344;
    box(f,m.bronze,0,lo+.427,-.252,w,.936,.516);
    box(f,m.bronze,0,b+.159,-.228,w,.339,.508);
    if((seed+j)%4===0) {
      foldedScreen(g,f,w-.074,a-.072,b+.07,.627,-.298,m.bronze.material,m.gold.material);
      const rails = Math.round((b-a)/.693);
      for (let i=1;i<rails;i++) {
        const h=a+(b-a)*i/rails;
        box(f,m.copper,0,h,-.063,w,.098,.127);
        sheet(m.led,f,h+.018,h+.047,-w/2+.11,w/2-.11,.003);
      }
      if (b-a>2.6) box(f,m.led,0,b-.292,-.036,w-.162,.071,.126);
    } else {
      sheet(m.display,f,a-.12,b+.07,-w/2,w/2,-.219,seed,j,seed+bays,j+1);
      for (let i=1;i<bays;i++) cap(f,m.copper,w*(i/bays-.5),(a+b)/2,-.11,.092,b-a+.26,.228);
    }
    lining(f,m.gold,0,a,b,w-.083,-.235,.282,.055);
    box(f,m.copper,0,a-.089,.011,w,.222,.129);
    sheet(m.led,f,a-.042,a+.022,-w/2+.112,w/2-.112,.079);
  }
}

export function retailRow(k: Bfc, f: Face, width: number, height: number, seed: number,
  showcaseBay = false, bays = Math.max(1,Math.round(width/14))) {
  const span = width/bays;
  for (let i=0;i<bays;i++) {
    const bay = shift(f,(i+.5-bays/2)*span,0);
    shopFront(k,bay,span,height,seed+i,showcaseBay && i===Math.floor(bays/2));
  }
}

export function mallEntry(k: Bfc, f: Face, w: number, height: number) {
  const {g,m,font} = k;
  const y = threshold;
  // Large stepped portal facing the art centre, set back through five
  // successive reveals. The marble walk continues to the inner arcade.
  const h = 12.19;
  for(let i=0;i<5;i++){
    const depth = -.831*i;
    const span = w-1.196*i;
    const top = h-i*.568;
    const finish = i===0 ? m.granite : i%2 ? m.copper : m.bronze;
    for (const s of signs) {
      box(f,finish,s*(span-.617)/2,(top+y)/2,depth-.43,.62,top-y,.938);
      if (!i) stoneCuts(f,m.granite,s*(span-.617)/2,depth+.039,2);
      cap(f,m.gold,s*(span-1.166)/2,(top+y)/2,depth+.031,.085,top-y,.071);
      box(f,m.led,s*(span-1.259)/2,(top+y)/2,depth-.178,.043,top-y-.361,.131);
    }
    box(f,finish,0,top-.311,depth-.43,span-1.213,.622,.937);
    box(f,m.gold,0,top-.579,depth+.049,span-1.182,.087,.058);
    box(f,m.led,0,top-.623,depth-.218,span-1.284,.048,.086);
  }
  const inner=w-5.983;
  box(f,m.marble,0,.151,-8.684,w,.236,18.527);
  box(f,m.bronze,0,14.35,-.498,w,4.41,1.015);
  box(f,m.granite,0,16.821,-.361,w,.565,.764);
  box(f,m.copper,0,17.045,.047,w,.072,.125);
  sheet(m.display,f,17.103,height-.817,-w/2,w/2,-.22,96,0,104,1);
  for (let i=-4;i<=4;i++) box(f,m.gold,i*w/8,(17.06+height)/2,-.161,.098,height-17.06,.159);
  box(f,m.granite,0,height-.44,-.427,w,.901,.88);
  wordmark(g,f,font,'BFC',[0,14.362,.134],5.261,1.873,m.pearl.material,
    {weight:0,depth:.187,spacing:.048,curveSegments:2});
  const behind = shift(f,0,-4.117);
  box(behind,m.copper,0,4.677,0,inner,.404,.344);
  sheet(m.clear,behind,4.869,9.426,-inner/2,inner/2,0);
  for (const side of signs) {
    const edge = side*inner/2;
    box(behind,m.marble,edge,4.842,-6.724,.311,9.278,13.619);
    box(behind,m.frame,side*1.661,2.405,0,.132,4.321,.14);
    box(behind,m.gold,side*1.816,1.514,.089,.071,1.738,.062);
    sheet(m.clear,behind,y,4.559,Math.min(edge,side*1.66),Math.max(edge,side*1.66),0);
    palm(k,behind,edge*.748,y,-8.95,1.56);
    for (let j=0;j<4;j++) box(behind,m.copper,edge*.945,4.854,-2.453-3.199*j,.325,9.227,.326);
  }
  box(behind,m.ivory,0,9.426,-6.799,inner,.312,13.851);
  for (let j=-2;j<=2;j++) box(behind,m.pearl,j*inner*.175,9.243,-6.68,.062,.084,13.119);
  sheet(m.display,behind,y,9.42,-inner/2,inner/2,-13.43,111,0,117,2);
  box(behind,m.marble,0,y+.789,-11.481,inner*.564,1.578,1.458);
  box(behind,m.gold,0,y+1.607,-11.481,inner*.566,.067,1.487);
  g.add(new IcosahedronGeometry(.93,1).scale(.865,1.412,.754),m.copper.material,behind(0,y+2.854,-11.481));
}
