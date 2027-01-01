import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { hotelKit } from './space-shanghai-banks31-nanmatou-hotel-kit';
import type { RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import { residenceRidge, residenceTop } from './space-shanghai-banks31-nanmatou-lanyue-plan';
import { panel, type Face, type Plan } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

const first=4.657,step=3.693;

export function residenceFronts(k:RiverLot,font:Font,north:boolean) {
  const {m,g,frame,band}=k;
  const kit=hotelKit(k,font,north?0xd3c7ba:0xbe997d);
  const {stone,bay,roundHead,railing}=kit;
  function row(f:Face,w:number,n:number,arc:boolean,recessed:boolean,storeys=6) {
    const pitch=w/n;
    const box=(mat:Members,u:number,h:number,d:number,span:number,rise:number,depth:number)=>
      panel(g,f,[span,rise,depth],[u,h,d],mat.material);
    for (let i=0;i<n;i++) {
      const u=pitch*(i+.5-n/2),tw=Math.min(2.583,pitch*.614);
      const slim=!arc&&pitch<4.112;
      if (arc) {
        const r=tw*.517;
        bay(f,u,.369,tw,2.557);
        roundHead(f,u,2.914,r);
        if (i%2===0) {
          box(m.accent,u+pitch*.434,2.345,.163,.214,.531,.215);
          box(m.glow,u+pitch*.434,2.312,.271,.16,.373,.111);
        }
      } else bay(f,u,.679,tw,2.721,0,slim?2:3);
      for (let j=1;j<storeys;j++) {
        const y=first+(j-1)*step;
        const open=recessed&&(i%4===1||i%4===2);
        const ww=open?tw:tw*.894;
        if (open) {
          sheet(m.shade,f,y+.241,y+3.373,u-ww*.617,u+ww*.617,.085);
          bay(f,u,y+.334,ww,2.84,.126,3);
          railing(f,u,y+.266,ww+.426,.711,10);
        } else {
          bay(f,u,y+.632,ww,2.349,0,ww>1.77?3:2);
          if (arc) {
            const q=ww+.217;
            sheet(stone,f,y+.037,y+.444,u-q/2,u+q/2,.136);
            for (let t=-2;t<=2;t++) {
              const a=u+t*q*.193;
              const a0=f(a,y+.066,.149),a1=f(a+q*.063,y+.237,.149);
              m.trim.quad(a0,a1,f(a,y+.404,.149),f(a-q*.063,y+.237,.149));
            }
          }
        }
        // Only a few apartment lights are on. Fit them inside the upper
        // pane and leave both the transom and balcony rail unobscured.
        if ((5*i+j*3+(north?1:n)+Math.floor(pitch))%7===0) {
          const h=y+(open?3.068:2.861);
          sheet(m.glow,f,h-.127,h+.048,u-ww*.41,u+ww*.404,open?.268:.142);
        }
        if (j===storeys-1&&i%3===0)
          box(m.fascia,u,y+3.167,.207,ww+.518,.152,.326);
      }
    }
    const cap=first+(storeys-1)*step;
    // Composite pilasters share bases and caps at corners. Intermediate
    // floor joints follow the windows around the west-facing projections.
    for (let j=0;j<=n;j++) {
      const u=(j-n/2)*pitch;
      const edge=j===0||j===n,thick=edge||j%3===1;
      const width=thick?.602:.323;
      box(stone,u,2.347,.149,width+.113,4.572,.414);
      box(m.fascia,u,(cap+first)/2,.146,width,cap-first+.261,.361);
      for (const h of [first+.106,cap-.032]) {
        box(stone,u,h,.212,width+.254,.369,.51);
        box(m.fascia,u,h+.206,.271,width+.317,.112,.591);
      }
      if (!thick) continue;
      for (let j=1;j<storeys-1;j++)
        box(stone,u,first+j*step,.154,width+.113,.164,.466);
    }
  }

  function trim(ring:Plan,height=residenceTop) {
    band(stone,ring,.174,.672,.091);
    band(stone,ring,first-.438,.463,.263);
    band(m.fascia,ring,first-.028,.151,.393);
    const floors=height>21?5:3;
    for (let j=1;j<floors;j++) band(stone,ring,first+j*step-.127,.151,.073);
    band(stone,ring,height-.723,.517,.213);
    band(m.fascia,ring,height-.273,.194,.48);
    band(stone,ring,height-.119,.172,.37);
  }

  function roofPlant(x:number,v:number,n:number) {
    for (let i=0;i<n;i++) {
      const u=x+i*3.107;
      k.box(m.trim,u,v,residenceRidge+.476,2.473,1.875,1.009);
      k.box(m.grille,u,v-.973,residenceRidge+.517,2.144,.097,.678);
      k.box(m.grille,u,v+.973,residenceRidge+.517,2.136,.097,.674);
      for (let j=-2;j<=2;j++) k.box(m.accent,u,v+.311*j,residenceRidge+.99,2.137,.141,.04);
    }
  }

  function sign() {
    // Viewed from the garden, reading toward the south end of No. 10.
    const f:Face=(u,y,v=0)=>frame(28.177-v,y,49.403+u);
    const red=k.finish('Soyoung roof sign',0xac3b31,.255,.447,.638);
    for (const u of [-6.73,-4.496,-1.82,.47,3.416,6.53]) {
      const post=f(u,residenceTop+1.573,-.291);
      m.accent.strut(f(u,residenceTop,-.402),post,.087);
      m.accent.strut(post,f(u,residenceTop+.056,-3.284),.092);
      m.accent.strut(f(u,residenceTop+.066,-.402),f(u,residenceTop+.071,-3.247),.081);
    }
    m.trim.strut(f(-7.756,residenceTop+.172,-.289),f(7.73,residenceTop+.172,-.289),.141);
    printSign(g,f,font,'SOYOUNG',[-1.881,residenceTop+1.112,.012],11.439,1.69,red);
    printSign(g,f,font,'申养',[5.996,residenceTop+1.164,-.041],3.605,1.661,m.accent.material);
    printSign(g,f,font,'申养',[5.971,residenceTop+1.187,.006],3.561,1.621,m.fascia.material);
  }
  return {...kit,row,trim,roofPlant,sign};
}
