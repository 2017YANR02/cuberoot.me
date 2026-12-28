import { localFace, wordmark } from './space-shanghai-block';
import { court, pair, type Arcade } from './space-shanghai-jin-mao-base-kit';
import type { Vec3 } from './space-state';

// The listed café is in 2C-08/10, with orders and atrium seating
// separate. Bay position and joinery are estimates, not a shop survey.
const mid=-22.91, top=court+1.004;
function display(k: Arcade,x: number) {
  const { m, box, stock, rod, orb, disc } = k;
  const v=-18.416;
  const f=localFace(x,v,0);
  const section=[[0,.393],[.478,.393],[.709,.198],[.709,-.338]];
  const panel=(j:number,s:number):Vec3=>f(s*1.014,top+section[j][0],section[j][1]);
  for (let j=0;j<section.length-1;j++) {
    stock(m.clear).quad(panel(j,-1),panel(j,1),panel(j+1,1),panel(j+1,-1));
    for (const s of pair) rod(m.inox,panel(j,s),panel(j+1,s),.033);
    rod(m.inox,panel(j,-1),panel(j,1),.029);
  }
  for (const s of pair) {
    const rear=f(s*1.014,top,-.338);
    stock(m.clear).quad(panel(0,s),panel(1,s),panel(2,s),rear);
    stock(m.clear).triangle(panel(2,s),panel(3,s),rear);
    rod(m.inox,panel(3,s),rear,.039);
  }
  box(m.step,x,top+.048,v,2.121,.089,.796);
  box(m.grip,x,top+.374,v-.334,2.087,.691,.056);
  for (let i=0;i<2;i++) {
    const h=top+.113+.27*i;
    box(m.chalk,x,h,v,1.965,.036,.573);
    rod(m.lamp,f(-.958,h+.218,.247),f(.958,h+.218,.247),.022);
    for (let j=0;j<4;j++) {
      const u=x+(j-1.5)*.473;
      box(m.bronze,u,h+.033,v+.027,.423,.027,.434);
      box(m.stone,u,h-.013,v+.293,.21,.072,.01);
      for (const d of pair) {
        const b=u+.104*d;
        if ((i+j)%2===0) {
          orb(m.oak,b,h+.096,v+.089,.096,.067,.132);
          orb(m.oak,b,h+.098,v-.117,.094,.077,.082);
        } else {
          disc(m.walnut,b,h+.099,v+.041,.074,.108,9,.088);
          orb(m.chalk,b,h+.164,v+.041,.089,.053,.081);
          orb(m.port,b,h+.213,v+.041,.032,.024,.031);
        }
      }
    }
  }
}

function espresso(k: Arcade, x: number) {
  const { m, box, rod, disc }=k;
  const z=-18.432;
  box(m.inox,x,top+.053,z,1.436,.106,.641);
  box(m.step,x,top+.294,z+.241,1.403,.39,.168);
  box(m.enamel,x,top+.467,z,1.456,.208,.643);
  box(m.inox,x,top+.579,z,1.437,.044,.673);
  for (const sign of pair) {
    const a=x+.673*sign;
    box(m.silver,a,top+.302,z,.107,.494,.62);
    const b=x+sign*1.035;
    disc(m.grip,b,top+.168,z,.142,.338,10,.11);
    disc(m.bronze,b,top+.396,z,.063,.122,10,.158);
    disc(m.inox,b,top+.471,z,.16,.032,10);
  }
  for (let j=0;j<3;j++) {
    const u=x+(j-1)*.38;
    disc(m.silver,u,top+.324,z-.177,.057,.089,10,.088);
    rod(m.grip,[u,top+.323,z-.181],[u+.106,top+.327,z-.478],.039,6);
    disc(m.chalk,u,top+.147,z-.183,.046,.078,9,.052);
    box(m.opal,u,top+.486,z+.328,.078,.031,.019);
  }
  for (let j=0;j<7;j++) {
    disc(m.chalk,x+(j-3)*.16,top+.645,z,.057,.089,9,.046);
  }
}

export function counter(k: Arcade) {
  const { m, g, font, rod, box, disc } = k;
  const w=13.345;
  box(m.walnut,mid,5.836,-21.068,w,3.352,.148);
  box(m.walnut,mid,7.45,-19.437,w,.189,3.427);
  box(m.grip,mid,7.128,-17.805,w+.105,.63,.213);
  box(m.enamel,mid,6.838,-17.661,w+.07,.069,.13);
  wordmark(g,localFace(mid,-17.68,0),font,'STARBUCKS COFFEE',[0,7.16,0],
    6.312,.318,m.opal,{weight:0,depth:.023,curveSegments:2});
  for (const dir of pair) {
    const p=mid+dir*(w/2-.071);
    box(m.walnut,p,5.817,-19.421,.138,3.324,3.422);
    box(m.bronze,p,5.668,-17.706,.244,3.023,.177);
    rod(m.lamp,[p,4.321,-17.6],[p,6.719,-17.6],.047);
  }
  box(m.cocoa,mid,4.624,-20.603,w-.284,.927,.812);
  box(m.stone,mid,5.105,-20.603,w-.222,.08,.851);
  for (let j=0;j<5;j++) {
    const x=mid+1.553*(j-2);
    box(m.bronze,x,6.35,-20.937,1.537,1.037,.14);
    box(m.grip,x,6.352,-20.85,1.429,.931,.052);
    // The menu is distant. Represent only the hierarchy, never prices.
    box(m.opal,x,6.673,-20.818,.508,.042,.016);
    for (let t=0;t<5;t++) {
      const y=6.509-.113*t,a=.667+.087*((j+t)%4);
      rod(m.stone,[x-.589,y,-20.816],[x-.589+a,y,-20.816],.017);
      rod(m.stone,[x+.483,y,-20.816],[x+.596,y,-20.816],.017);
    }
    rod(m.lamp,[x-.689,6.883,-20.667],[x+.689,6.883,-20.667],.043,4,.027);
  }
  for (const side of pair) {
    const x=mid+side*5.138;
    for (let j=0;j<3;j++) {
      const h=5.536+.398*j;
      box(m.oak,x,h,-20.742,2.237,.044,.514);
      rod(m.opal,[x-1.023,h-.043,-20.526],[x+1.023,h-.043,-20.526],.024);
      for (let n=0;n<7;n++) {
        const a=x+(n-3)*.278;
        box((j+n)%3===0?m.enamel:m.walnut,a,h+.147,-20.726,.189,.253,.223);
        box(m.chalk,a,h+.171,-20.607,.132,.073,.016);
      }
    }
  }
  box(m.walnut,mid,4.622,-18.46,11.193,.914,.857);
  box(m.grip,mid,4.296,-18.027,11.261,.197,.113);
  for (let i=0;i<46;i++) {
    box(i%3===1?m.walnut:m.oak,mid+(i-22.5)*.243,4.749,-18.005,.22,.731,.057);
  }
  box(m.stone,mid,top-.046,-18.467,11.374,.092,1.01);
  rod(m.lamp,[mid-5.655,top-.113,-17.964],[mid+5.655,top-.113,-17.964],.025);
  for (let i=0;i<7;i++) {
    const x=mid+(i-3)*1.67,z=-18.396;
    rod(m.bronze,[x,7.359,z],[x,6.784,z],.019,6);
    disc(m.bronze,x,6.698,z,.184,.189,12,.064);
    disc(m.opal,x,6.594,z,.171,.026,12);
  }
  display(k,mid-4.157);
  espresso(k,mid+.333);
  const pos=mid-2.208;
  box(m.step,pos,top+.039,-18.493,.379,.083,.293);
  rod(m.inox,[pos,top+.057,-18.493],[pos,top+.254,-18.493],.068);
  box(m.grip,pos,top+.298,-18.493,.464,.288,.069);
  box(m.enamel,pos,top+.29,-18.451,.389,.224,.018);
  for (let j=0;j<6;j++) {
    const x=mid+3.229+j*.263, h=.221+.063*(j%3);
    disc(m.chalk,x,top+h/2,-18.51,.056,h,10,.077);
    disc(m.enamel,x,top+.095,-18.51,.061,.062,10,.068);
    disc(m.chalk,x,top+h,-18.51,.086,.018,10);
  }
}
