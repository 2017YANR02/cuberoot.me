import { localFace } from './space-shanghai-block';
import { bay, core, liftA, liftB, office as y, pi, sides, windowA, windowB, type Tailong } from './space-shanghai-pudong-tailong-kit';
import { lifts } from './space-shanghai-pudong-tailong-lobby';
import { porcelain, seat, taskLamp, teapot } from './space-shanghai-pudong-tailong-furniture';
import { orchids, plant } from './space-shanghai-pudong-tailong-planting';
import type { Vec3 } from './space-state';

const head = 2.794, x = 3.164, table = 16.284, door = 20.325;
const north = windowA+.112, south = windowB-.112;
const lounge = 32.919;

// Partial tenant fit-out. The photograph of the facade fixes the mullion
// grid. The room partitions, furniture and lease boundary are estimates.
function suite(k: Tailong) {
  const { m, box, panel, pane, drum } = k;
  const mid = (windowA+windowB)/2, depth=windowB-windowA;
  box(m.carpet,core/2,y-.105,mid,core,.21,depth+.021);
  box(m.plaster,core/2,y+head+.098,mid,core,.196,depth+.061);
  box(m.plaster,core/2,y+head/2,north,core,head-.008,.194);
  box(m.plaster,core/2,y+head/2,south,core,head-.008,.194);
  for(const [a,b] of [[windowA,liftA],[liftB,windowB]]) {
    box(m.plaster,core+.079,y+head/2,(a+b)/2,.167,head,b-a);
    box(m.wood,core-.013,y+.079,(a+b)/2,.041,.154,b-a-.052);
  }
  // The clear room replaces precisely 18 vision panels. The blind heads
  // stop inside the mullions, with only short sections partially lowered.
  for (let i=0;i<18;i++) {
    const z=windowA+bay*(i+.5);
    box(m.silver,.237,y+2.69,z,.174,.154,bay-.052);
    const drop=[.43,.247,.239,.236,.259,.272,.761,.752,.224,.234,.245,.284,.401,.398,.218,.224,.318,1.078][i];
    box(m.flax,.229,y+2.641-drop*.5,z,.023,drop,bay-.097);
    box(m.bronze,.226,y+2.641-drop,z,.052,.027,bay-.081);
  }
  for (const z of [windowA+bay*5,windowA+bay*10,windowA+bay*15]) {
    drum(m.plaster,.632,y+head/2,z,.326,head,.326,16);
    drum(m.bronze,.632,y+.064,z,.347,.128,.347,16);
  }
  // The transfer aisle and standing positions keep a clear line around
  // the columns to the two glazed bays either side of the landing.
  for(const u of [1.193,5.449]) {
    box(m.ink,u,y+head-.007,mid,.103,.019,depth-.373);
    for(let j=0;j<16;j++) box(m.white,u,y+head-.029,windowA+.886+j*1.655,.057,.024,1.166);
  }
  for(const z of [14.055,18.557,22.405,26.281,30.499,35.167,37.245]) {
    box(m.ink,3.122,y+head-.009,z,2.574,.022,.175);
    for(let j=0;j<3;j++) box(m.silver,3.122,y+head-.029,z+(j-1)*.053,2.501,.024,.021);
  }
  for (const u of [2.321,3.918]) for(const z of [22.521,24.3,26.075,29.12,36.193]) {
    drum(m.bronze,u,y+head-.012,z,.087,.035,.079,10);
    drum(m.white,u,y+head-.036,z,.064,.021,.065,10);
  }
  const bayFace = localFace(0,door,0);
  pane(m.clear,bayFace,.146,4.594,y+.053,y+head-.059,0);
  pane(m.clear,bayFace,5.944,core,y+.053,y+head-.059,0);
  for (const u of [.171,1.628,3.094,4.574,5.974]) {
    panel(m.bronze,bayFace,u,y+head/2,.009,.044,head,.061);
  }
  for(const h of [.043,head-.052]) {
    panel(m.bronze,bayFace,2.361,y+h,0,4.455,.087,.072);
    panel(m.bronze,bayFace,6.15,y+h,0,.392,.087,.072);
  }
  // Sliding leaf parked beside its opening, with rails and pull handle.
  pane(m.clear,bayFace,3.25,4.511,y+.055,y+head-.044,.103);
  panel(m.ink,bayFace,4.588,y+head-.046,.097,2.888,.079,.093);
  panel(m.bronze,bayFace,4.471,y+1.187,.173,.033,.621,.046);
  for(const h of [.952,1.135]) panel(m.flax,bayFace,2.326,y+h,.013,4.273,.022,.018);
  for (const u of [1.172,5.837]) plant(k,u,y,27.418,.758);
  lifts(k,y,true);
}

function presentation(k: Tailong) {
  const { m,box } = k;
  const z = north+.157;
  box(m.wood,x,y+1.36,z,4.994,2.717,.111);
  for(let i=0;i<12;i++) {
    const v=1.008+i*.391;
    box(m.bronze,v,y+1.447,z+.069,.013,2.547,.017);
    if(i<2||i>9) for(let j=0;j<5;j++) box(m.bronze,v+.044+j*.061,y+1.448,z+.091,.026,2.474,.032);
  }
  box(m.ink,x,y+1.613,z+.159,2.988,1.721,.133);
  box(m.spandrel,x,y+1.615,z+.234,2.893,1.626,.036);
  box(m.ink,x,y+.699,z+.138,.676,.078,.171);
  // A relief of this stretch of the Huangpu on the inactive screen.
  const river = [
    [1239,438.5],[974.7,441.1],[365.3,508.6],[-194.5,686.5],[-639.8,927.9],
    [-818,1023.6],[-969.7,1227.2],[-1004.8,1386.5],[-946.7,1770],[-738.2,2085.6],
    [-185.4,2551.2],[169.5,2931.4],[394.9,3295.3],[582.9,3644.2],[647.1,3994.3],
    [587.7,4296.2],[430.6,4631.1],[-108.3,5549.7],
  ];
  const line:Vec3[]=river.map(([u,v])=>[x+.000452*(v-2994.1),y+1.637+.00049*(u-143),z+.274]);
  m.bronze.chain(line,.042,5);
  for (const t of sides) {
    box(m.ink,x+t*1.751,y+1.54,z+.149,.119,.736,.151);
    for(let i=0;i<9;i++) box(m.silver,x+t*1.752,y+1.269+i*.066,z+.229,.074,.013,.014);
  }
  box(m.ink,x,y+.085,z+.328,4.516,.158,.561);
  box(m.wood,x,y+.332,z+.351,4.627,.393,.595);
  for(let i=-2;i<=2;i++) box(m.moss,x+i*.915,y+.328,z+.664,.884,.332,.051);
  box(m.marble,x,y+.555,z+.359,4.653,.059,.628);
  box(m.amber,x,y+.132,z+.633,4.511,.022,.028);
}

function conference(k: Tailong) {
  const { m, box, drum, cushion, flat } = k;
  presentation(k);
  // Fabric wall pads on a shallow timber backing, opposite the glazing.
  box(m.wood,6.314,y+1.491,16.252,.089,2.047,5.873);
  for(let i=0;i<6;i++) {
    const z=13.848+i*.961;
    box(i===2||i===3?m.flax:m.carpet,6.252,y+1.488,z,.065,1.934,.931);
    box(m.bronze,6.228,y+.634,z,.023,.017,.894);
  }
  // Solid oval pedestals and a two-step bevel leave room for pulled-back
  // chairs. The river side has a separate circulation strip.
  for (const s of sides) {
    const at = table+s*1.342;
    cushion(m.bronze,x,y+.032,at,.972,.064,.491,0,3,12);
    cushion(m.wood,x,y+.373,at,.914,.658,.418,0,3,14);
    for (let i=0;i<9;i++) {
      const theta=(i-4)*.263;
      const dx=.453*Math.cos(theta), dz=.208*Math.sin(theta);
      for(const side of sides) m.bronze.strut([x+side*dx,y+.081,at+dz],[x+side*dx,y+.669,at+dz],.013);
    }
  }
  cushion(m.ink,x,y+.686,table,1.383,.053,4.136,0,5,20);
  cushion(m.wood,x,y+.737,table,1.519,.082,4.291,0,5,24);
  cushion(m.bronze,x,y+.781,table,1.488,.014,4.274,0,5,24);
  cushion(m.wood,x,y+.795,table,1.472,.019,4.259,0,5,24);
  for (const s of sides) {
    const center = table+s*.937;
    box(m.ink,x,y+.817,center,.171,.021,.719);
    box(m.bronze,x,y+.834,center,.133,.014,.698);
    box(m.ink,x,y+.846,center,.042,.014,.662);
    for (let i=0;i<4;i++) {
      const at=table+(i-1.5)*.961;
      seat(k,x+s*1.157,at+.043*s,s*pi/2+.031*(i-1.5),false,i===2);
      const px=x+s*.483;
      box(m.moss,px,y+.811,at,.39,.011,.482);
      box(m.plaster,px,y+.821,at-.04,.282,.009,.236);
      box(m.ink,px,y+.827,at+.117,.153,.012,.024,.049*i);
      if((i===0&&s===1)||(i===2&&s===-1)) porcelain(k,x+s*.311,y+.805,at+.318,s);
      else drum(m.silver,x+s*.293,y+.824,at+.297,.043,.036,.044,8);
    }
  }
  // Surface-mounted conference microphone and two document folders.
  drum(m.ink,x,y+.831,table,.157,.047,.169,12);
  drum(m.silver,x,y+.857,table,.124,.009,.128,12);
  flat(m.amber,x,table,y+.866,.079,.012);
  for(const s of sides) {
    const z=table+s*1.808;
    box(m.ink,x,y+.818,z,.319,.022,.207,.116*s);
    box(m.flax,x,y+.834,z,.316,.011,.196,.116*s);
  }
  for(const s of sides) {
    const u = x+s*.479;
    for (const z of [table-1.545,table+1.545]) {
      m.bronze.strut([u,y+2.467,z],[u,y+head,z],.011,5);
    }
    box(m.bronze,u,y+2.452,table,.083,.059,3.864);
    box(m.white,u,y+2.411,table,.049,.029,3.822);
  }
  plant(k,.787,y,north+.821,.716);
  plant(k,5.749,y,north+.833,.706);
}

function bookcase(k:Tailong) {
  const { m,box,drum }=k;
  const z = south-.138;
  box(m.wood,3.249,y+1.389,z,5.953,2.75,.087);
  box(m.ink,3.259,y+.037,z-.318,5.73,.074,.522);
  box(m.wood,3.251,y+.433,z-.273,5.964,.728,.531);
  box(m.marble,3.25,y+.814,z-.282,5.982,.047,.581);
  for(let i=0;i<8;i++) {
    box(m.wood,.657+i*.74,y+.426,z-.553,.721,.649,.048);
    box(m.bronze,.852+i*.74,y+.642,z-.591,.229,.021,.034);
  }
  for(let i=0;i<5;i++) box(m.wood,.309+i*1.461,y+1.797,z-.198,.044,1.924,.359);
  for(let j=0;j<4;j++) {
    const h=y+.851+j*.601;
    box(m.wood,3.228,h,z-.19,5.878,.046,.324);
    box(m.amber,3.229,h-.024,z-.293,5.794,.018,.034);
    if (j===3) continue;
    for(let i=0;i<4;i++) {
      const a=.397+i*1.46;
      if((i+j)%2===0) {
        for(let v=0;v<10;v++) {
          const ht=.213+.093*Math.cos(i+j+v*2.168)+.072;
          const mtl=[m.moss,m.ink,m.bronze,m.flax][(v+j+2*i)%4];
          box(mtl,a+.071+v*.083,h+.022+ht/2,z-.194,.077,ht,.236);
          box(m.plaster,a+.071+v*.083,h+.103,z-.314,.044,.011,.012);
        }
      } else {
        const cx=a+.624;
        drum(m.bronze,cx,h+.034,z-.197,.169,.024,.159,10);
        drum((j+i)%3===1?m.plaster:m.moss,cx,h+.167,z-.198,.103,.245,.144,12);
        drum(m.bronze,cx,h+.304,z-.198,.084,.032,.102,12);
      }
    }
  }
  box(m.wood,5.991,y+.431,35.818,.631,.836,3.796);
  box(m.marble,5.969,y+.866,35.819,.706,.068,3.865);
  box(m.amber,5.742,y+.058,35.816,.041,.035,3.675);
  for(let i=0;i<4;i++) {
    box(m.moss,5.648,y+.433,34.462+i*.897,.039,.746,.856);
    box(m.bronze,5.616,y+.736,34.463+i*.897,.029,.022,.275);
  }
  // The brass strip is recessed beneath the top shelf. Leave the tray
  // and the bookcase returns clear, including the teapot's handle.
  const z0=35.82;
  box(m.marble,6.306,y+1.785,z0,.093,1.746,3.79);
  box(m.wood,6.049,y+2.237,z0,.463,.075,3.824);
  box(m.amber,5.857,y+2.188,z0,.038,.028,3.752);
  for (const s of sides) {
    for(let i=0;i<8;i++) box(m.wood,6.21,y+1.558,z0+s*(.904+i*.13),.105,1.295,.062);
    box(m.bronze,6.055,y+1.895,z0+s*.702,.346,.573,.027);
  }
  box(m.wood,6.079,y+1.637,z0,.386,.061,1.663);
  box(m.bronze,5.884,y+1.633,z0,.022,.043,1.673);
  for (let i=0;i<5;i++) {
    const zt=z0-.501+i*.251, h=.151+.032*(i%3);
    drum(i%2?m.moss:m.plaster,6.034,y+1.666+h/2,zt,.082,h,.078,12);
    drum(m.bronze,6.034,y+1.679+h,zt,.085,.031,.084,12);
    drum(m.wood,6.034,y+1.702+h,zt,.022,.018,.031,8);
  }
  taskLamp(k,5.954,y+.902,37.159);
  orchids(k,5.915,y+.902,34.404);
  box(m.bronze,5.951,y+.929,35.73,.468,.053,.841);
  for(let i=0;i<2;i++) porcelain(k,5.925,y+.956,35.456+.213*i,-1);
  teapot(k,5.904,y+.956,35.944);
}

function loungeBay(k:Tailong) {
  const {m,box,drum,cushion} = k;
  const at = lounge;
  bookcase(k);
  cushion(m.flax,x,y+.006,at,3.872,.012,4.344,0,3.4,24);
  for (const s of sides) for (const v of sides) {
    const turn=Math.atan2(s,-v);
    seat(k,x+.996*s,at+v*.994,turn,true,s===v);
  }
  for (const s of sides) {
    const u=x+.322*s, z=at+.256*s;
    const h=s>0 ? .424:.538;
    drum(m.bronze,u,y+.038,z,.231,.059,.265,16);
    drum(m.wood,u,y+h*.5,z,.239,h-.073,.172,12);
    drum(m.bronze,u,y+h-.024,z,.448,.036,.413,20);
    drum(m.marble,u,y+h+.009,z,.427,.039,.443,20);
    if(s>0) {
      box(m.wood,u,y+h+.055,z,.261,.054,.291,.167);
      box(m.plaster,u+.024,y+h+.098,z,.284,.032,.241,-.21);
    } else {
      teapot(k,u-.072,y+h+.029,z+.091);
      porcelain(k,u+.138,y+h+.029,z-.173,1);
    }
  }
  // A fluted wooden return separates the conversation area from the lifts.
  for (let j=0;j<12;j++) {
    box(m.wood,4.844+j*.124,y+head/2,28.321,.059,head-.014,.182,-.239);
  }
  box(m.bronze,5.531,y+.033,28.318,1.57,.066,.222);
  box(m.bronze,5.531,y+head-.033,28.318,1.57,.066,.222);
  plant(k,.998,y,37.262,1.07);
  for(const s of sides) {
    seat(k,2.892+s*.72,36.455,pi+s*.108,true,true);
  }
  drum(m.wood,2.892,y+.231,36.343,.193,.461,.267,12);
  drum(m.marble,2.892,y+.485,36.343,.319,.056,.319,16);
  taskLamp(k,2.892,y+.514,36.343);
  // A low-profile circular pendant with an open centre.
  const arc = (i:number,h:number,r:number):Vec3 => [x+r*Math.cos(pi*i/16),y+h,at+r*Math.sin(pi*i/16)];
  for(let j=0;j<32;j++) {
    m.bronze.strut(arc(j,2.425,.791),arc(j+1,2.425,.791),.061);
    m.white.strut(arc(j,2.387,.791),arc(j+1,2.387,.791),.031);
    if (j%8===0) m.bronze.strut(arc(j,2.445,.791),arc(j,head,.386),.012);
  }
}

export function riverOffice(k:Tailong) {
  suite(k);
  conference(k);
  loungeBay(k);
}
