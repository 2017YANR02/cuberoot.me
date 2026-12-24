import { panel, type Face } from './space-shanghai-block';
import { sides, type House } from './space-bund-broadway-wall';

// Only the landing faces are visible, so the paving, gutters and sheet-metal
// flashing can be drawn as one shallow strip each instead of solid blocks.
function strip(h: House,f: Face,m: House['pavers'],half: number,y: number,out: number,back: number) {
  h.quads.add(m,f(-half,y,out),f(half,y,out),f(half,y,back),f(-half,y,back));
}

export function projector(h: House, f: Face, u: number, y: number, z: number) {
  const {g,bronze,steel,copper,lamp}=h;
  const part=(w:number,t:number,d:number,x:number,b:number,a:number,m:typeof bronze) =>
    panel(g,f,[w,t,d],[u+x,y+b,z+a],m);
  part(.401,.058,.257,0,.047,0,bronze);
  part(.288,.081,.134,0,.107,0,copper);
  part(.459,.161,.213,0,.213,0,bronze);
  part(.386,.103,.027,0,.224,-.108,lamp);
  for (const s of sides) part(.022,.107,.219,s*.238,.198,.003,steel);
  for (const a of [-.058,0,.058]) part(.388,.027,.021,0,.301,a,copper);
}

// The lower three steps on each wing are shallow maintenance ledges.
// End returns close off the two sides of each parapet, leaving the narrow
// cable tray inside the coping and the projector aimed at the next pier.
export function landing(h: House,f: Face,width: number,y: number,depth: number) {
  const {g,pavers,bronze,brick,ledge,copper}=h;
  const half=width/2;
  strip(h,f,pavers,half-.194,y+.012,-.231,-depth+.091);
  strip(h,f,copper,half-.183,y+.021,-depth+.128,-depth-.012);
  for (const s of sides) {
    const length=depth-.225;
    const centre=-(depth+.225)/2;
    panel(g,f,[.218,.607,length],[s*(half-.11),y+.3,centre],brick);
    panel(g,f,[.271,.062,length-.041],[s*(half-.111),y+.631,centre-.023],ledge);
    panel(g,f,[.032,.056,length-.096],[s*(half-.225),y+.501,centre-.025],copper);
    const u=1.477*s;
    projector(h,f,u,y,-.752);
    panel(g,f,[.047,.036,.384],[u,y+.036,-.466],bronze);
  }
  panel(g,f,[width-.486,.056,.068],[0,y+.076,-.291],bronze);
  panel(g,f,[width-.581,.039,.098],[0,y+.036,-depth+.197],bronze);
}

// The narrow glass windbreaks on the shoulders break up the dark line
// between the triangular roof terraces and the central block.
export function shoulderRail(h: House,f: Face,width: number,y: number) {
  const {g,bronze,steel,glass}=h;
  const span=width-.378;
  const count=5, pitch=span/count;
  panel(g,f,[span+.061,.046,.077],[0,y+1.212,-.149],bronze);
  panel(g,f,[span,.037,.093],[0,y+.724,-.145],steel);
  for (let i=0;i<=count;i++) {
    const x=i*pitch-span*.5;
    panel(g,f,[.05,.526,.052],[x,y+.958,-.145],bronze);
    if (i===count) continue;
    const a=x+.026,b=x+pitch-.026;
    h.quads.add(glass,f(a,y+.734,-.14),f(b,y+.734,-.14),f(b,y+1.198,-.14),f(a,y+1.198,-.14));
  }
}
