import { CylinderGeometry } from 'three';
import { wordmark, type Face } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';
import { box, floorPitch, office, shift, signs, type Bfc } from './space-shanghai-bund-bfc-kit';
import { consoleScreen, palm, seat } from './space-shanghai-bund-bfc-fittings';

const floor = office+.197;
const ceiling = floor+3.025;

function meeting(k: Bfc, f: Face) {
  const {m,g} = k;
  // Book-matched veneer, inset power strip and conference microphones.
  box(f,m.timber,0,floor+.774,0,7.106,.076,1.916);
  box(f,m.copper,0,floor+.722,0,7.018,.041,1.837);
  for (const x of [-2.62,0,2.62]) {
    box(f,m.frame,x,floor+.338,0,.328,.697,1.162);
    box(f,m.frame,x,floor+.018,0,.768,.036,1.191);
    box(f,m.shade,x,floor+.817,0,.536,.011,.143);
    box(f,m.gold,x,floor+.824,.076,.546,.009,.012);
  }
  for (const s of signs) {
    seat(k,f,s*4.055,floor,0,s*Math.PI/2);
    for (let j=-2;j<=2;j++) {
      const u=1.269*j;
      seat(k,f,u,floor,1.336*s,s>0?Math.PI:0);
      box(f,m.leather,u,floor+.82,s*.649,.529,.014,.369);
      box(f,m.ivory,u-.059,floor+.83,s*.633,.339,.006,.258);
      box(f,m.gold,u+.174,floor+.833,s*.647,.014,.013,.198);
    }
  }
  for (let j=-1;j<=1;j++) {
    const u=j*1.914;
    g.add(new CylinderGeometry(.116,.157,.087,12),m.shade.material,f(u,floor+.854,0));
    g.add(new CylinderGeometry(.089,.089,.023,12),m.frame.material,f(u,floor+.899,0));
  }
}

function glazedWall({m}: Bfc, f: Face, width: number, bays: number) {
  sheet(m.clear,f,floor+.048,ceiling-.051,-width/2,width/2,0);
  box(f,m.frame,0,floor+.044,0,width,.088,.069);
  box(f,m.frame,0,ceiling-.046,0,width,.092,.069);
  for(let i=0;i<=bays;i++) box(f,m.frame,(i/bays-.5)*width,(floor+ceiling)/2,0,.037,ceiling-floor,.068);
  sheet(m.ivory,f,floor+1.02,floor+1.058,-width/2,width/2,.007);
}

function ceilingLight(k: Bfc, f: Face, w: number, d: number) {
  const {m} = k;
  for (const s of signs) {
    box(f,m.pearl,s*w/2,ceiling-.022,0,.061,.044,d+.076);
    box(f,m.pearl,0,ceiling-.022,s*d/2,w-.062,.044,.073);
    for (let i=-2;i<=2;i++) {
      const x=i*w*.215;
      box(f,m.frame,x,ceiling-.019,s*(d/2+.299),.134,.038,.134);
      box(f,m.pearl,x,ceiling-.041,s*(d/2+.299),.091,.013,.091);
    }
  }
}

// One occupied bay along the river face of S2. Width follows the actual
// mullion grid of the 23rd floor. Adjacent suites retain their facade skin.
export function riverOffice(k: Bfc, f: Face) {
  const {m,g,font} = k;
  const y = floor, w = 21.485;
  box(f,m.carpet,0,y-.234,-6.841,w,.468,13.137);
  box(f,m.ivory,0,ceiling+.205,-6.885,w,.413,13.273);
  box(f,m.shade,0,office+floorPitch-.442,-.444,w,.899,.358);
  box(f,m.copper,0,ceiling-.055,-.487,w,.132,.473);
  box(f,m.marble,0,y+.028,-.554,w,.059,.498);
  box(f,m.frame,0,y+.088,-.509,w,.116,.112);
  // Perimeter columns at the edges and around the two nine-metre spans
  // of the glazed wall leave the occupied part clear of free-standing posts.
  for (const s of signs) {
    box(f,m.ivory,s*10.586,y+1.508,-6.765,.305,3.277,13.116);
    box(f,m.frame,s*10.417,y+.037,-6.742,.046,.076,12.791);
    box(f,m.coping,s*9.336,y+1.583,-.843,.679,3.199,.914);
    box(f,m.gold,s*9.336,y+.049,-.845,.692,.105,.948);
    box(f,m.frame,s*9.336,y+2.931,-.845,.703,.104,.953);
    box(f,m.frame,s*10.389,y+1.529,-.573,.113,3.045,.586);
  }
  box(f,m.coping,0,y+1.524,-.819,.653,3.095,.79);
  box(f,m.gold,0,y+.051,-.819,.675,.105,.811);
  box(f,m.ivory,0,y+1.575,-13.267,w,3.238,.317);
  box(f,m.frame,0,y+.041,-13.083,w,.081,.075);
  // Grey and burgundy carpet tiles flank a warm travertine aisle.
  for (let j=0;j<32;j++) {
    const i=(j*17+29)%47;
    if (j%3===0) continue;
    box(f,j%5===0?m.burgundy:m.roof,(i%7)*1.463-9.128,y+.004,-1.484-j*.332,
      .311+(j%4)*.288,.009,.295);
  }
  box(f,m.marble,-.338,y+.007,-6.845,1.773,.015,12.053);
  for (const x of [-1.266,.592]) box(f,m.gold,x,y+.007,-6.842,.026,.015,12.061);
  glazedWall(k,shift(f,.742,-2.106,Math.PI/2),2.411,2);
  glazedWall(k,shift(f,.742,-7.142,Math.PI/2),4.584,4);
  glazedWall(k,shift(f,5.551,-9.445),9.689,6);
  meeting(k,shift(f,5.546,-5.245));
  const screen = shift(f,10.425,-5.245,Math.PI/2);
  box(screen,m.timber,0,y+1.531,.033,3.335,3.046,.097);
  box(screen,m.frame,0,y+1.667,.129,2.525,1.453,.107);
  sheet(m.shade,screen,y+.991,y+2.346,-1.207,1.207,.186);
  box(screen,m.frame,0,y+.802,.156,1.689,.123,.143);
  box(screen,m.pearl,.737,y+.803,.232,.029,.009,.014);
  box(screen,m.frame,0,y+2.449,.148,.261,.111,.145);
  for (const s of signs) {
    const u = -5.887+s*1.419;
    const d = -5.901;
    box(f,m.ivory,u,y+.738,d,2.774,.048,1.562);
    for (const edge of signs) {
      box(f,m.frame,u+edge*1.249,y+.364,d,.083,.716,1.266);
      const desk = shift(f,u,d,edge>0?0:Math.PI);
      consoleScreen(k,desk,-.51,y+.766,.18);
      consoleScreen(k,desk,.068,y+.766,.18);
      seat(k,desk,-.254,y,1.243,Math.PI);
      box(desk,m.timber,.951,y+.344,.451,.636,.682,.554);
      for(let i=0;i<3;i++) box(desk,m.gold,.951,y+.169+i*.203,.736,.259,.018,.024);
    }
  }
  box(f,m.marble,-5.133,y+1.513,-11.263,6.675,3.056,.31);
  box(f,m.timber,-5.162,y+.419,-9.968,4.851,.839,.81);
  box(f,m.marble,-5.162,y+.866,-9.954,4.96,.082,.891);
  box(f,m.gold,-5.162,y+.139,-9.548,4.83,.039,.038);
  wordmark(g,f,font,'23',[-5.207,y+1.922,-11.065],1.148,.671,m.copper.material,{weight:0,depth:.062,curveSegments:2});
  for (const x of [-9.482,1.649,3.187,4.725,6.263,7.801,9.339]) {
    box(f,m.timber,x,y+1.395,-12.869,1.526,2.796,.393);
    box(f,m.gold,x+.652,y+1.321,-12.645,.027,.408,.03);
  }
  palm(k,f,-9.056,y,-3.543,1.102);
  palm(k,f,-2.68,y,-10.016,.986);
  palm(k,f,9.586,y,-8.691,1.255);
  ceilingLight(k,shift(f,5.546,-5.245),7.516,4.226);
  ceilingLight(k,shift(f,-5.482,-5.768),6.61,4.338);
  for(const x of [-5.361,5.05]) ceilingLight(k,shift(f,x,-11.542),7.199,1.567);
}
