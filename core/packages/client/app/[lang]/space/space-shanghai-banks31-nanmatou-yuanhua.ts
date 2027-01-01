import { printSign } from './space-bund-chen-square-inscriptions';
import {
  dongsanAxis, yuanhuaBend, yuanhuaKey, yuanhuaRadius, yuanhuaRound, yuanhuaTop, yuanhuaWall,
} from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { dongsanWindows } from './space-shanghai-banks31-nanmatou-dongsan-windows';
import { rect, riverLot } from './space-shanghai-banks31-nanmatou-kit';
import { plinthBottom, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { xisanWays } from './space-shanghai-banks31-nanmatou-xisan-plan';
import { length, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// The rounded corner and the row above the supermarket read as one piece
// from East Sanliqiao Road. Its four upper storeys have flat, openable
// windows on the curve and enclosed balconies along both straight wings.
export const yuanhuaSite: ShanghaiSite = {
  key:yuanhuaKey, ways:[], requires:xisanWays,
  build(lots,material,font) {
    const at = siteAxis(dongsanAxis), h = yuanhuaTop, base = 6.291;
    const anchor = at(-28,-34), perimeter = rect(0,0,32,55).map(p=>at(...p));
    const k = riverLot('East Sanliqiao Lane 79',lots,material,{anchor,perimeter},0,0x647278,0xf1ebd7,0x2e6d5a);
    const {m,box,face,slab,frame,g,finish,band} = k;
    const ink = new Members(g,finish('Yuanhua blue',0x284588,.179,.417,.227));
    const red = new Members(g,finish('Shop return',0xa3474b,.16,.471,.214));
    const tiles = new Members(g,finish('Blue-grey tiles',0x637683,.158,.615,.047));
    const window = dongsanWindows(k,m.fascia);
    slab(m.stone,yuanhuaWall,plinthBottom,base);
    slab(m.fascia,yuanhuaWall,base-.026,h);
    band(m.trim,yuanhuaWall,base-.071,.197,.267);
    band(m.fascia,yuanhuaWall,h-.241,.286,.393);
    band(m.trim,yuanhuaWall,h+.025,.119,.452);
    const t = (h-base)/4;
    const back = (a: number,b: number) => face(...yuanhuaWall[a],...yuanhuaWall[b]);
    for (let i=0; i<yuanhuaWall.length; i++) {
      if (i>=2 && i<14) continue;
      const j = (i+1)%yuanhuaWall.length;
      const f = back(i,j), w = length(yuanhuaWall[i],yuanhuaWall[j]);
      const outer = i===1 || i===14, n = Math.round(w/(outer ? 3.54 : 3.968)), pitch = (w-.525)/n;
      const landing = i===18 || i===19 || i===21;
      for (let c=0; c<n; c++) {
        const u = pitch*(c+.5-n/2);
        const proj = outer && (c===0 || c===n-1 || c%3!==1);
        const d = pitch*.788;
        if (outer) {
          sheet(c%3===0 ? m.grille : m.skin,f,.202,2.68,u-d*.539,u+d*.539,.087,c*2,0,c*2+2,1);
          sheet(c%3===0 ? m.shade : m.clear,f,2.727,3.32,u-d*.537,u+d*.537,.14);
          sheet(m.skin,f,4.456,5.964,u-d*.538,u+d*.538,.114,0,1,3,2);
          window.screen(f,u,4.487,d*1.08,1.465,.277);
          if (c%4===1) window.ac(f,u+.547,3.788);
        } else {
          for (let r=0; r<2; r++) {
            if (!r && landing && c===Math.floor(n/2)) {
              sheet(m.shade,f,.127,2.8,u-1.134,u+1.134,.083);
              sheet(m.clear,f,.179,2.65,u-.941,u+.941,.136,0,0,2,1);
              window.box(f,m.accent,u,2.874,.523,2.431,.162,1.113);
              window.box(f,m.glow,u,2.773,.867,.932,.041,.057);
            } else window.sash(f,u,.863+r*t,d*.719,.054,c,true);
          }
        }
        for (let r=0; r<4; r++) {
          const y = base+r*t;
          if (proj) window.bay(f,u,y+.091,pitch*.931,r,(r+c)%4!==1,!r && c%3===0);
          else window.sash(f,u,y+.738,d*(outer ? .615 : .764),.071,r,(r+c)%3===0);
          if ((r*3+c+i)%5===1) window.ac(f,u-pitch*.316,y+.821,proj ? .739 : 0);
        }
        if (!proj && c%3===1) {
          const x = u+pitch*.417;
          m.trim.strut(f(x,.133,.181),f(x,h-.177,.181),.111,5);
        }
      }
    }

    // Curved first-floor glazing and a lower ribbon of illuminated signs.
    const point = (s: number,y: number,z: number) => {
      const [u,v] = yuanhuaRound(s,z);
      return frame(u,y,v);
    };
    function ribbon(mat: Members, a: number,b: number,lo: number,hi: number,z: number,n=12) {
      for (let i=0; i<n; i++) {
        const u = a+(b-a)*i/n, v = u+(b-a)/n;
        mat.quad(point(u,lo,z),point(u,hi,z),point(v,hi,z),point(v,lo,z),i,0,i+1,1);
      }
    }
    ribbon(m.grille,.016,.258,.184,3.018,.098,4);
    ribbon(m.shade,.261,.828,.138,3.146,.133,7);
    ribbon(m.clear,.268,.81,.164,3.039,.227,6);
    ribbon(m.skin,.846,.985,.196,2.887,.148,3);
    ribbon(m.skin,.012,.987,4.394,5.969,.141,18);
    for (let i=0; i<=18; i++) {
      const u = .012+.975*i/18;
      m.trim.strut(point(u,4.392,.186),point(u,5.982,.186),.046);
      if (i>=5 && i<=15 && i%2===1)
        m.trim.strut(point(u,.163,.268),point(u,3.076,.268),.096);
    }
    // Centre door with deep jambs, a fanlight and two recessed reveals.
    ribbon(m.shade,.367,.633,.096,2.995,.292,5);
    ribbon(m.clear,.379,.621,.212,2.681,.359,4);
    ribbon(m.trim,.373,.627,2.686,2.761,.421,6);
    ribbon(m.trim,.341,.659,.129,.199,.559,4);
    ribbon(m.glow,.363,.637,2.967,3.024,.477,5);
    for (const s of [.369,.501,.63]) m.trim.strut(point(s,.163,.446),point(s,2.738,.446),.092);
    for (const s of [.492,.51]) m.trim.strut(point(s,1.037,.568),point(s,1.949,.568),.046,6);
    for (const s of [.345,.653]) m.fascia.strut(point(s,.109,.281),point(s,3.044,.281),.496);
    for (const s of [.285,.729]) {
      ribbon(m.trim,s,s+.051,.136,.936,.282,2);
      ribbon(ink,s,s+.051,.863,1.017,.308,2);
      ribbon(m.stone,s,s+.051,1.195,1.836,.3,2);
    }
    for (let i=0; i<4; i++) {
      const f = face(...yuanhuaBend[3*i],...yuanhuaBend[3*i+3]);
      for (let j=0; j<4; j++) {
        const y = base+.915+j*t;
        window.sash(f,0,y,1.769,.243,j,false);
        window.box(f,m.accent,0,y+1.578,.565,2.297,.123,.841);
        if ((i+j)%3===1) window.ac(f,1.245,y);
      }
    }
    for (const s of [.252,.747]) m.trim.strut(point(s,6.332,.143),point(s,h-.17,.143),.078,5);

    ribbon(m.fascia,.079,.914,3.049,4.316,.499);
    ribbon(m.shade,.079,.914,3.018,3.087,.506);
    // The two end panels turn back in opposite directions.
    for (let j=0; j<5; j++) {
      const a = .079+.013*j, b = a+.013;
      const y = (v: number)=>4.291-1.208*Math.sin(v*Math.PI/10);
      ink.quad(point(a,3.069,.531),point(a,y(j),.531),point(b,y(j+1),.531),point(b,3.069,.531));
      red.quad(point(a+.77,7.35-y(j+1),.531),point(a+.77,4.303,.531),
        point(b+.77,4.303,.531),point(b+.77,7.35-y(j),.531));
    }
    const run = Math.PI*yuanhuaRadius/2;
    function tangent(u: number): Face {
      const s = .5-u/run;
      return face(...yuanhuaRound(s-.002),...yuanhuaRound(s+.002));
    }
    for (const [label,y,height,width] of [['YUAN HUA',3.826,.266,4.038],['SUPERMARKET',3.431,.178,4.026]] as const) {
      const slot = width/label.length;
      for (let i=0; i<label.length; i++) {
        if (label[i]!==' ') {
          const x = -3.424+slot*(i+.5-label.length/2);
          printSign(g,tangent(x),font,label[i],[0,y,.55],slot*.815,height,ink.material);
        }
      }
    }
    for (const [i,char] of [...'元华超市'].entries()) {
      const f = tangent(.214+1.377*i);
      if (char!=='超') {
        printSign(g,f,font,char,[0,3.691,.556],.864,.839,ink.material);
        continue;
      }
      // The city font has the other three characters. Draw the missing
      // sign face with the strokes for 走 and 召 on its own tangent.
      const strokes: Plan[] = [
        [[-.411,.258],[-.069,.258]],[[-.247,.432],[-.247,.087]],
        [[-.46,.094],[-.03,.094]],[[-.22,.071],[-.22,-.284]],
        [[-.22,-.061],[-.029,-.061]],[[-.361,-.005],[-.425,-.38]],
        [[-.389,-.199],[-.172,-.358],[.453,-.358]],
        [[-.01,.372],[.359,.372],[.323,.122],[.214,.122]],
        [[.119,.358],[.076,.205],[-.03,.09]],
        [[.019,-.218],[.019,.013],[.371,.013],[.371,-.218],[.019,-.218]],
      ];
      for (const path of strokes) ink.chain(path.map(([u,v])=>f(u,3.688+v,.566)),.062);
    }
    // Silver roll at the rim, blue grey pitched roof over each wing,
    // and the flat strip against the arc visible in the aerial.
    const roof: Plan = [[-28.81,-62.47],[-14.04,-62.47],...yuanhuaBend.map((_,i)=>yuanhuaRound(i/12,-.434)),
      [-39.84,-6.65],[-39.84,-15.11],[-28.33,-15.11],[-28.33,-31.91],
      [-46.42,-31.91],[-46.42,-45.39],[-28.81,-45.39]];
    slab(tiles,roof,h-.037,h+.268);
    for (const [a,b,x,z] of [[-28.76,-62.43,-14.087,-16.548],[-46.34,-45.31,-28.77,-32.03]]) {
      const long = z-b>x-a, mid = (a+x)/2, axis = (b+z)/2;
      const y = h+.287, ridge = h+1.641;
      const [q,r,s,u] = rect(a,b,x,z).map(([v,w])=>frame(v,y,w));
      const front = long ? [q,r,s,u] : [r,s,u,q];
      const left = long ? frame(mid,ridge,b+4.311) : frame(x-3.12,ridge,axis);
      const right = long ? frame(mid,ridge,z-4.273) : frame(a+3.12,ridge,axis);
      tiles.triangle(front[0],left,front[1]);
      tiles.triangle(front[2],right,front[3]);
      tiles.quad(front[0],front[3],right,left);
      tiles.quad(front[1],left,right,front[2]);
      for (const q of [front[0],front[1]]) m.trim.strut(q,left,.107);
      for (const q of [front[2],front[3]]) m.trim.strut(q,right,.107);
      if (long) for (let j=0; j<26; j++) {
        const v = b+4.826+1.386*j;
        for (const u of [a,x]) m.trim.strut(frame(mid,ridge,v),frame(u,y,v),.034);
      }
      m.trim.strut(left,right,.131);
      if (long) for (let i=0; i<5; i++) {
        box(m.stone,mid-3.621,b+6.238+7.523*i,h+1.247,.61,.921,1.144);
        box(m.trim,mid-3.621,b+6.238+7.523*i,h+1.846,.823,1.116,.144);
      }
    }
    tiles.flush();
    red.flush();
    ink.flush();
    return k.group();
  },
};
