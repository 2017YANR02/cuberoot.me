import { SphereGeometry } from 'three';
import { planPoint, type Plan } from './space-shanghai-block';
import { axis, lobby, orient, pair, seq, type Hotel } from './space-shanghai-bund-hyatt-kit';
import { courtEnd, recess } from './space-shanghai-bund-hyatt-podium';

const roof=(x:number)=>11.71+3.149*(1-(x/16)**2);
const bridgeTop=6.448+1.211/2;
const stairAxis=7.193, stairDepth=-26.248;

function skylight(s: Hotel) {
  const { g,m,quad,box,over }=s;
  const p=(x:number,t:number,dh=0) => axis(x,roof(x)+dh,-35+(35+recess(x))*t);
  for (const k of seq(17)) {
    const x=-16+2*k;
    g.beam(p(x,0),p(x,1),.14,m.pale,.221);
    if (k===16) break;
    const q=x+2;
    for (const j of seq(13)) {
      const a=j/13,b=(j+1)/13;
      quad(m.clear,p(x,b),p(q,b),p(q,a),p(x,a));
    }
    for(const t of seq(14)) {
      const truss=t===13 || t===6;
      const width=truss?.1195:.052;
      const end=(x:number,side:number,dy:number)=>axis(x,roof(x)+dy,-35+(35+recess(x))*t/13+side*width);
      const a=end(x,-1,-.161),b=end(q,-1,-.161),c=end(q,1,-.161),d=end(x,1,-.161);
      const u=end(x,-1,-.043),v=end(q,-1,-.043),w=end(q,1,-.043),r=end(x,1,-.043);
      quad(m.pale,a,b,c,d);
      quad(m.pale,r,w,v,u);
      quad(m.pale,a,u,v,b);
      quad(m.pale,c,w,r,d);
      if(truss) {
        g.beam(p(x,t/13,-.971),p(q,t/13,-.971),.153,m.pale,.157);
        g.beam(p(x,t/13,k%2?-.971:-.142),p(q,t/13,k%2?-.142:-.971),.107,m.pale,.116);
      }
    }
    quad(m.clear,axis(x,10.99,recess(x)),axis(q,10.99,recess(q)),p(q,1),p(x,1));
    quad(m.clear,axis(q,11.88,-35),axis(x,11.88,-35),p(x,0),p(q,0));
  }
  for (const x of [-10,-5,0,5,10]) for (const z of [-14.484,-8.437,-2.82]) {
    const h=roof(x)-2.545;
    for (const d of pair) box(axis,x,(roof(x)+h)/2,z+d*1.08,.019,2.545,.019,m.pale);
    box(axis,x,h,z,.147,.093,2.791,m.bronze);
    for (const j of seq(11)) over(axis,x,h-.052,z+(j-5)*.239,.129,-.177,m.glow);
  }
}

function bridge(s: Hotel) {
  const { m,box,face,drum }=s;
  box(axis,0,6.448,-19.714,32.09,1.211,4.146,m.sill);
  box(axis,0,5.823,-19.714,31.974,.07,4.197,m.gold);
  for (const sign of pair) {
    if(sign>0) box(axis,0,8.511,-19.714+sign*2.009,31.988,.074,.085,m.pale);
    else {
      box(axis,-6.195,8.511,-21.723,19.47,.074,.085,m.pale);
      box(axis,10.62,8.511,-21.723,10.62,.074,.085,m.pale);
    }
    for (const i of seq(18)) {
      if (sign<0 && i===11) continue;
      const x=(i-8.5)*1.77;
      face(axis,x,7.061,8.49,1.754,-19.714+sign*2.009,m.clear);
      box(axis,x+.871,7.785,-19.714+sign*2.009,.034,1.41,.03,m.pale);
    }
    const x=sign*11.945;
    box(axis,x,3.137,-20.025,8.321,5.646,4.852,m.sill);
    box(axis,x,8.973,-20.172,3.708,3.827,3.125,m.shell);
    for (const k of seq(2)) {
      const screen=orient(axis,sign*(9.386+2.798*k),-17.312);
      box(screen,0,3.16,-.084,2.65,5.517,.511,m.iron);
      box(screen,0,3.161,.188,2.404,5.243,.068,m.bronze);
      for (const i of seq(13)) {
        const a=i*2.399+.42, r=.298+i*.043;
        const px=.64*Math.sin(a)*r;
        const y=3.297+Math.cos(a*.46)*r*1.95;
        s.oval(screen,px,y,.254,.029+.024*Math.cos(a)**2,.071,.033,m.opal);
      }
    }
    // The concertina timber wall catches pools from the lamps.
    for (const j of seq(7)) {
      const f=orient(axis,sign*(2.479+.822*j),-20.951,sign*.243);
      box(f,0,3.051,0,.885,5.558,.157,m.wood);
      box(f,-.413,3.056,.084,.047,5.51,.026,m.bronze);
      box(f,0,5.766,.143,.517,.034,.082,m.glow);
      s.lamp(f(0,5.481,.377),.121);
    }
    const desk=orient(axis,sign*4.913,-18.822);
    box(desk,0,.414,0,5.446,.278,.937,m.bronze);
    box(desk,0,.883,0,5.652,.767,1.069,m.marble);
    box(desk,0,1.284,0,5.775,.062,1.125,m.ivory);
    box(desk,0,1.207,.54,5.675,.037,.034,m.gold);
    for (const i of seq(3)) {
      const u=(i-1)*1.732;
      box(desk,u,1.507,-.282,.543,.332,.091,m.iron);
      box(desk,u,1.407,-.3,.114,.31,.184,m.bronze);
      drum(desk,u,3.957,-.623,.021,3.79,m.bronze);
      drum(desk,u,2.132,-.623,.179,.412,m.opal,.122,12);
      s.lamp(desk(u,2.015,-.625),.489);
      s.lamp(desk(u,1.417,1.178),.268);
      drum(desk,u,2.284,-.623,.161,.117,m.gold);
      drum(desk,u,1.393,.339,.112,.143,m.bronze,.087);
    }
  }
}

function flowerTable(s: Hotel) {
  const { m,drum,oval,box }=s;
  const f=orient(axis,0,-8.012);
  drum(f,0,lobby+.005,0,4.293,.021,m.gold,4.293,52);
  drum(f,0,lobby+.016,0,4.248,.019,m.marble,4.248,52);
  drum(f,0,.38,0,.608,.158,m.charcoal,.608,24);
  drum(f,0,.868,0,.132,.892,m.bronze,.283);
  for(const d of pair) box(f,d*.526,.817,0,.116,.943,.178,m.iron);
  drum(f,0,1.293,0,1.297,.108,m.wood,1.297,32);
  drum(f,0,1.351,0,1.263,.019,m.charcoal,1.263,32);
  drum(f,0,1.418,0,.892,.152,m.bronze,.94,24);
  // A seasonal dome of flowers. Equal-area bands keep the buds
  // evenly spaced all the way up to the pole.
  s.g.add(new SphereGeometry(.995,24,8,0,Math.PI*2,0,Math.PI/2), m.crimson, f(0,1.463,0));
  for(const i of seq(7)) s.lamp(f(1.584*Math.cos(i*2*Math.PI/7),2.682,1.584*Math.sin(i*2*Math.PI/7)),.17);
  for(const k of seq(114)) {
    const t=(k+.4)/115, angle=2.399963*k;
    const ring=.992*Math.sqrt(1-t*t);
    const x=ring*Math.cos(angle), z=ring*Math.sin(angle);
    const r=.118+.024*Math.cos(k*1.91);
    oval(f,x,1.485+.987*t,z,r,r*.85,r,Math.cos(k*37.24)>.966?m.rose:m.crimson);
  }
}

function courtyard(s: Hotel) {
  const { m,box,over,face,oval }=s;
  const court=orient(axis,0,-9.96);
  box(axis,0,7.15,-courtEnd,32.117,13.901,.251,m.shell);
  over(axis,0,lobby,-39.48375,32,9.0325,m.deck);
  for(const side of pair) {
    box(axis,side*15.986,5.467,-39.4,.161,10.698,9.383,m.shell);
    box(axis,side*14.441,3.092,-28.391,3.241,5.769,12.97,m.oak);
    box(axis,side*14.543,7.91,-28.538,3.142,4.129,12.842,m.sill);
    const flank=orient(axis,side*12.809,-28.442,side*Math.PI/2);
    for (const k of seq(3)) {
      const bay=(k-1)*4.137;
      face(flank,bay,.496,4.795,3.935,.061,m.shops,29+k,1,3,1);
      face(flank,bay,4.703,4.762,3.917,.135,m.glow);
      face(flank,bay,6.269,9.483,3.982,.019,m.shops,27+k,2,3,1);
      for(const x of [-1.928,-.691,.691,1.928]) {
        face(flank,bay+x,.502,4.719,.068,.127,m.bronze);
        face(flank,bay+x,6.246,9.487,.092,.104,m.pale);
      }
    }
    for(const y of [4.909,6.142,9.519]) s.ledge(flank,0,y,.021,12.519,.178,.393,m.sill);
    for(const i of seq(8)) {
      const x=(i+.5)*2*side;
      face(axis,x,i?lobby:3.417,11.89,1.989,-34.804,m.clear);
      box(axis,x+side,6.013,-34.799,.099,11.818,.154,m.pale);
    }
    for(const y of [3.42,6.10,8.97,11.835]) box(axis,side*7.982,y,-34.797,15.964,.116,.137,m.pale);
  }
  box(axis,0,7.686,-34.786,.119,8.467,.217,m.pale);
  box(court,0,2.747,-33.235,13.67,5.413,.551,m.charcoal);
  over(court,0,.528,-29.659,13.76,7.218,m.water);
  box(court,0,.356,-25.998,14.015,.186,.274,m.bronze);
  for(const side of pair) {
    box(court,side*6.941,.483,-29.666,.309,.536,7.447,m.marble);
    box(court,side*8.461,1.198,-31.976,2.74,1.969,5.251,m.shell);
    const trunk=court(side*8.314,2.104,-31.556);
    for(const j of seq(9)) {
      const x=side*(7.769+.673*Math.sin(j)),h=2.214+j*.334,z=-30.435-1.46*Math.cos(j);
      s.g.beam(trunk,court(x,h,z),.11,m.bronze);
      oval(court,x,h,z,1.463,.961,1.019,j%3?m.leaf:m.sage);
      for(const k of seq(2)) oval(court,x+.92*Math.cos(k*1.59),h+.543*Math.sin(k*2.177),
        z+.676*Math.cos(k),.733,.458,.611,(j+k)%3?m.leaf:m.sage);
    }
  }
  box(court,0,5.46,-32.928,13.939,.277,.548,m.bronze);
  face(court,0,.445,5.356,13.589,-32.921,m.water);
  // Small variations across the lip break up the sheet of falling
  // water. The vertical strips return into the same lower catch basin.
  box(court,0,5.312,-32.681,13.504,.052,.042,m.glow);
  for (const i of seq(45)) {
    const x=(i-22)*.292,d=.127+.066*Math.cos(i*2.13);
    const z=-32.735+.068*Math.sin(i*3.79);
    const stream=(v:number,k:number) => court(x+v+d*.09*Math.sin(k*1.32+i),5.291-k*.797,z+.038*k);
    for (const j of seq(6)) {
      s.quad(m.clear,stream(-d,j+1),stream(d,j+1),stream(d,j),stream(-d,j));
      if ((i+2*j)%3) s.quad(m.pale,stream(.018,j+1),stream(.027,j+1),stream(.027,j),stream(.018,j));
    }
    oval(court,x,.528,z+.208-.064*Math.cos(i),.272,.098,.196,m.pale);
  }
}

function galleries(s: Hotel) {
  const { m,box,face,mark,soft,drum }=s;
  for(const side of pair) {
    const wall=orient(axis,side*16,-8.268,side*Math.PI/2);
    face(wall,-side*7.37,lobby,11.893,39.021,-.229,m.shell);
    for(const k of seq(3)) {
      const u=side*(k*6.857-5.937);
      const f=orient(wall,u,0);
      box(f,0,5.171,0,6.86,1.427,.712,m.shell);
      face(f,0,5.893,8.734,6.847,-.192,m.shops,51+k*3,1,3,1);
      box(f,0,8.863,-.015,6.908,.278,.521,m.sill);
      for(const x of [-2.796,0,2.796])box(f,x,7.294,-.038,.061,2.869,.117,m.bronze);
      for(const j of seq(9)) {
        const p=orient(f,(j-4)*.647,.357);
        s.oval(p,0,5.23,0,.091,.092,.028,m.iron);
      }
      box(f,-3.429*side,6.001,.173,.673,11.592,.823,m.shell);
      box(f,-3.429*side,.808,.184,.696,1.109,.852,m.charcoal);
      if (k===1) {
        box(f,0,2.387,.024,6.296,4.27,.382,m.wood);
        for (const sign of pair) {
          box(f,sign*1.62,1.932,.28,2.13,3.318,.178,m.bronze);
          box(f,sign*1.62,1.924,.39,1.938,3.287,.064,m.gold);
          box(f,sign*1.62,1.919,.428,.019,3.282,.022,m.bronze);
          box(f,sign*1.62,3.791,.295,.386,.067,.099,m.glow);
        }
        mark(f,side<0?'WEST':'EAST',4.103,.249,1.229,.267,m.opal);
      } else {
        face(f,0,lobby,4.429,6.676,-.093,m.shops,122+k*5,1,4,1);
        box(f,0,4.386,.018,6.852,.183,.579,m.wood);
        box(f,0,4.25,.213,6.109,.079,.131,m.glow);
        const set=orient(f,0,2.235);
        soft(set,0,.687,0,3.684,.423,1.112,.15,m.linen);
        soft(set,0,1.074,-.435,3.76,.87,.319,.144,m.rose);
        box(set,0,.379,0,3.453,.191,.907,m.wood);
        drum(set,0,.51,1.398,.351,.493,m.bronze,.177);
        drum(set,0,.794,1.398,.739,.091,m.marble,.739,20);
        for(const d of pair) {
          soft(set,d*1.784,.916,0,.281,.646,1.136,.127,m.linen);
          drum(set,d*2.387,1.012,0,.074,1.659,m.gold);
          drum(set,d*2.387,1.778,0,.331,.552,m.opal,.252);
          s.lamp(set(d*2.378,1.673,0),.521);
        }
      }
    }
  }
}

export function arrivalHall(s: Hotel) {
  const { m,over }=s;
  for(const i of seq(4)) {
    const z=-30.585+i*8.767;
    over(axis,0,lobby,z,12.461,8.767,m.charcoal);
    for(const side of pair) {
      over(axis,side*11.175,lobby,z,9.887,8.767,m.marble);
      over(axis,side*6.285,lobby+.007,z,.083,8.767,m.gold);
    }
  }
  over(axis,0,lobby-.01,1.992,32.147,4.042,m.charcoal);
  skylight(s);
  bridge(s);
  flowerTable(s);
  courtyard(s);
  curvedStair(s);
  piano(s);
  palms(s);
  galleries(s);
}

// The spiral in the garden atrium wraps the piano. At the top it
// meets the opening in the north guard of the pedestrian bridge.
function curvedStair(s: Hotel) {
  const { g,m,quad,box }=s;
  const n=40,r=2.768,d=.831,step=(bridgeTop-lobby)/n;
  const a=r-d,b=r+d,arc=(i:number)=>Math.PI*(1.5*i/n-.5);
  const p=(i:number,t:number,h:number) => axis(stairAxis+t*Math.cos(arc(i)),h,stairDepth-t*Math.sin(arc(i)));
  for (const i of seq(n)) {
    const j=i+1,low=lobby+i*step,high=low+step;
    quad(m.sill,p(i,a,high),p(i,b,high),p(j,b,high),p(j,a,high));
    quad(m.bronze,p(i,a,low),p(i,b,low),p(i,b,high),p(i,a,high));
    quad(m.iron,p(i,a,low-.238),p(j,a,high-.238),p(j,b,high-.238),p(i,b,low-.238));
    for (const t of [a,b]) {
      const u=t===a?j:i,v=t===a?i:j;
      const y=lobby+u*step,z=lobby+v*step;
      quad(m.iron,p(u,t,y-.24),p(v,t,z-.24),p(v,t,z+.182),p(u,t,y+.182));
      quad(m.pale,p(u,t,y+.182),p(v,t,z+.182),p(v,t,z+.229),p(u,t,y+.229));
      quad(m.clear,p(u,t,y+.224),p(v,t,z+.224),p(v,t,z+1.103),p(u,t,y+1.103));
      g.beam(p(u,t,y+1.108),p(v,t,z+1.108),.049,m.bronze,.065);
      if(i%5===0) g.beam(p(i,t,low+.167),p(i,t,low+1.108),.039,m.pale);
    }
  }
  const x=stairAxis-r,end=-19.714-4.146/2,dz=end-stairDepth,mid=(stairDepth+end)/2;
  box(axis,x,bridgeTop-.13,mid,d*2,.26,dz,m.sill);
  for(const side of pair) {
    const u=x+d*side;
    box(axis,u,bridgeTop-.013,mid,.072,.465,dz,m.iron);
    box(axis,u,bridgeTop+.671,mid,.021,.902,dz,m.clear);
    box(axis,u,bridgeTop+1.106,mid,.056,.067,dz,m.bronze);
    box(axis,u,bridgeTop+.767,end,.056,1.44,.072,m.bronze);
  }
  const ring=orient(axis,stairAxis,stairDepth);
  for(const i of seq(32)) {
    const pt=(k:number,y:number)=>ring(3.043*Math.cos(k*Math.PI/16),y,3.043*Math.sin(k*Math.PI/16));
    g.beam(pt(i,10.19),pt(i+1,10.19),.086,m.pale,.165);
    g.beam(pt(i+.37,10.104),pt(i+.63,10.104),.039,m.glow,.074);
    if(i%8===0) g.beam(pt(i,10.19),pt(i,roof(stairAxis+3.043*Math.cos(i*Math.PI/16))),.014,m.pale);
  }
}

function piano(s: Hotel) {
  const { g,m,box,drum,over }=s;
  const f=orient(axis,stairAxis,stairDepth,.832,lobby);
  const plan: Plan=[[-.73,.607],[-.73,-1.074],[-.693,-1.281],[-.584,-1.404],[-.39,-1.489],
    [-.146,-1.516],[.089,-1.491],[.251,-1.414],[.367,-1.296],[.424,-1.122],[.452,-.829],
    [.504,-.531],[.59,-.336],[.697,-.111],[.73,.078],[.73,.607]];
  g.extrude({points:plan.map(([x,z])=>planPoint(f,x,z))},lobby+.626,.333,m.iron);
  box(f,0,.675,.717,1.493,.114,.244,m.charcoal);
  box(f,0,.96,.111,1.369,.052,.251,m.charcoal);
  box(f,0,1.114,.027,.746,.28,.041,m.iron);
  box(f,0,.856,.611,.256,.023,.024,m.gold);
  for (const i of seq(52)) {
    over(f,(i-25.5)*.0263,.748,.729,.0245,.211,m.ivory);
    if(i<51 && ![1,4].includes(i%7)) box(f,(i-25)*.0263,.762,.684,.014,.041,.127,m.iron);
  }
  for(const [x,z] of [[-.634,.478],[.634,.478],[-.127,-1.309]]) {
    drum(f,x,.343,z,.052,.58,m.iron,.078,8);
    drum(f,x,.038,z,.077,.077,m.gold,.068,8);
  }
  box(f,0,.342,-.037,.131,.646,.156,m.iron);
  for(const i of [-1,0,1]) box(f,i*.048,.061,.127,.036,.027,.218,m.gold);
  box(f,0,.443,1.257,.713,.129,.359,m.charcoal);
  for(const a of pair) for(const b of pair) box(f,.311*a,.194,1.257+.124*b,.046,.395,.046,m.iron);
}

function palms(s: Hotel) {
  const { m,drum,quad }=s;
  for(const [x,z] of [[-4.473,-25.954],[-10.681,-26.713],[-7.126,-31.872]]) {
    const f=orient(axis,x,z,0,lobby);
    drum(f,0,1.566,0,1.495,3.132,m.clear,1.495,18,true);
    drum(f,0,3.312,0,1.452,.526,m.ivory,2.008,24);
    drum(f,0,3.59,0,1.946,.043,m.leaf,1.946,22);
    drum(f,.351,3.619,-.146,1.123,.024,m.sage,1.123,16);
    for(const i of seq(17)) {
      const arc=i*.208+.871;
      const panel=orient(f,1.484*Math.sin(arc),1.484*Math.cos(arc),-arc);
      s.face(panel,0,.087,3.103,.136,.012,m.ivory);
    }
    for(const i of seq(4)) {
      const a=i*Math.PI/2;
      drum(f,1.38*Math.cos(a),1.544,1.38*Math.sin(a),.041,3.098,m.bronze,.041,6,true);
    }
  }
  const palm=orient(axis,-7.389,-28.558,0,lobby);
  drum(palm,0,.473,0,1.088,.953,m.ivory,1.495,20);
  drum(palm,0,.954,0,1.418,.034,m.leaf,1.418,18);
  drum(palm,0,4.461,0,.207,7.211,m.bronze,.117,12);
  for(const i of seq(12)) {
    const f=orient(palm,0,0,2.39996*i);
    const reach=2.291+.473*Math.cos(3.692*i),rise=2.594+.781*Math.cos(1.34*i);
    const p=(k:number,w:number)=>f(w,7.978+rise*(k-.964*k*k)-.262*Math.abs(w),reach*k);
    for(const k of seq(7)) {
      const t=k/7,u=t+1/7;
      const edge=.086+.451*Math.sin(Math.PI*(t+.052));
      for(const side of pair) quad(m.leaf,p(t,0),p(u,0),p(u+.116,side*edge*.91),p(t+.147,side*edge));
    }
  }
}
