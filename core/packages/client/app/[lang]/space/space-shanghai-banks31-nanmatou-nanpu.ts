import { plant, rect, riverLot, type RiverLot } from './space-shanghai-banks31-nanmatou-kit';
import {
  nanpuBankAxis, nanpuHall, nanpuHallKey, nanpuHallTop, nanpuLodge, nanpuLodgeKey, nanpuLodgeTop,
} from './space-shanghai-banks31-nanmatou-nanpu-plan';
import { plinthBottom, shiboCourtWay, siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import { length, panel, type Face, type Plan } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// Red brick frontages photographed from the high walk south of Nanpu
// Bridge. Separate the landing on the river side from the windows behind
// it. Only the taller north building has a recessed terrace and a sixth
// storey. The shorter block ends in a continuous, pale painted cornice.
function brickwork(k: RiverLot, ring: Plan, color: number) {
  const {m,g,finish,face} = k;
  const brick = new Members(g,exteriorFinish(finish('Fired red brick',color,.015,.79,.087),'brick'));
  function edge(i: number) {
    const a = ring[i], b = ring[(i+1)%ring.length];
    return {f:face(...a,...b),w:length(a,b)};
  }
  function cross(f: Face, mat: Members, u: number, y: number, dist: number,
    w: number, h: number, d: number) {
    panel(g,f,[w,h,d],[u,y,dist],mat.material);
  }
  function fret(f: Face, x: number, y: number, w: number, out: number, height: number) {
    const a = x-w/2, b = x+w/2;
    m.fascia.strut(f(a,y+height,out),f(b,y+height,out),.081);
    m.fascia.strut(f(a,y+.083,out),f(b,y+.083,out),.069);
    const n = Math.round(w/1.08);
    for (let j=0; j<=n; j++) {
      const p = a+w*j/n;
      m.fascia.strut(f(p,y-.034,out),f(p,y+height,out),.069);
      if (j===n) break;
      const q = p+w/n;
      for (const dy of [.12,height-.052])
        m.fascia.strut(f(p,dy+y,out),f(q,y+height+.068-dy,out),.039);
    }
  }
  function sash(f: Face,x: number,y: number,w: number,h: number,row: number,col: number,grille = false) {
    const a = x-w/2, b = x+w/2;
    sheet(m.shade,f,y-.146,y+h+.131,a-.14,b+.14,.047);
    sheet(m.skin,f,y,y+h,a,b,.079,2*col,row,2*col+2,row+1);
    sheet(m.shade,f,y,y+h,x-.044,x+.044,.105);
    sheet(m.shade,f,y+h*.73,y+h*.73+.067,a,b,.107);
    sheet(m.stone,f,y-.208,y-.089,a-.198,b+.198,.152);
    if (!grille) return;
    cross(f,m.shade,x,y-.066,.182,w+.4,.134,.552);
    for (const s of [-1,1]) cross(f,m.shade,x+s*(w/2+.133),y+.367,.354,.063,.831,.091);
    m.shade.strut(f(a-.184,y+.786,.391),f(b+.184,y+.786,.391),.074);
    for (let i=0; i<8; i++) {
      const u = x+(w+.212)*(i/7-.5);
      sheet(m.shade,f,y,y+.755,u-.022,u+.022,.413);
    }
  }
  return {brick,edge,cross,fret,sash};
}

// The tallest feature seen from the promenade is the narrow, gridded
// glass bay. Run the same mullions through the curve in the brick header.
function arch(k: RiverLot, b: ReturnType<typeof brickwork>) {
  const {m} = k, {f} = b.edge(10);
  const spring = 20.163, radius = 2.079, sill = 3.64;
  sheet(m.shade,f,sill-.188,spring,-radius-.202,radius+.202,.074);
  sheet(m.clear,f,sill,spring,-radius,radius,.137,0,0,5,12);
  const arc = (n: number,r: number,d: number) =>
    f(r*Math.cos(n*Math.PI/24),spring+r*Math.sin(n*Math.PI/24),d);
  for (let i=0; i<24; i++) {
    m.clear.triangle(f(0,spring,.137),arc(i,radius,.137),arc(i+1,radius,.137));
    m.shade.quad(arc(i,radius,.142),arc(i,radius+.119,.142),
      arc(i+1,radius+.119,.142),arc(i+1,radius,.142));
    m.stone.strut(arc(i,radius+.236,.131),arc(i+1,radius+.236,.131),.104);
    if (i%3===0) m.trim.strut(f(0,spring,.185),arc(i,radius,.185),.057);
  }
  for (let j=0; j<=5; j++) {
    const x = radius*(2*j/5-1);
    b.cross(f,m.fascia,x,(spring+sill)/2,.182,.073,spring-sill,.125);
  }
  for (let j=0; j<=12; j++)
    b.cross(f,m.fascia,0,sill+(spring-sill)*j/12,.164,radius*2+.122,.104,.103);
  sheet(m.clear,f,.221,sill-.372,-2.167,2.167,.202,0,0,4,1);
  for (let i=-2; i<=2; i++) b.cross(f,m.shade,i*1.067,1.762,.264,.102,3.153,.121);
  b.cross(f,m.stone,0,3.362,.545,5.288,.257,1.177);
  b.cross(f,m.glow,0,3.226,.963,4.689,.069,.041);
}

export const nanpuHallSite: ShanghaiSite = {
  key:nanpuHallKey,ways:[],requires:[shiboCourtWay],
  build(lots,material) {
    const at = siteAxis(nanpuBankAxis), anchor = at(38,-12);
    const perimeter = rect(0,0,72,18).map(p=>at(...p));
    const k = riverLot('Nanpu brick terraces',lots,material,{anchor,perimeter},0,0x455562,0xe6e2d7);
    const {slab,m,band,box,face} = k, b = brickwork(k,nanpuHall,0x995847);
    const {brick,edge,cross,fret,sash} = b, top = nanpuHallTop, terrace = 19.697;
    slab(m.stone,nanpuHall,plinthBottom,4.08);
    slab(brick,nanpuHall,4.064,terrace);
    band(m.shade,nanpuHall,.148,.417,.084);
    band(m.shade,nanpuHall,3.747,.323,.124);
    band(brick,nanpuHall,4.047,.31,.166);
    band(m.stone,nanpuHall,terrace-.192,.244,.146);
    for (const [i,n] of [[0,20],[2,2],[3,3],[4,3],[8,11],[12,4],[13,2]]) {
      const {f,w} = edge(i), step = (w-.95)/n, back = i===0;
      for (let j=0; j<n; j++) {
        const x = (j+.5-n/2)*step;
        const center = back && Math.abs(x)<2.95;
        if (!center) {
          sheet(m.shade,f,.634,3.475,x-step*.425,x+step*.425,.056);
          sheet(m.clear,f,.776,3.348,x-step*.396,x+step*.396,.089,j*2,0,2*j+2,1);
          sheet(m.shade,f,.789,3.335,x-.062,x+.062,.128);
        }
        if (i===13 && j===0) continue;
        for (let r=0; r<4; r++) {
          const y = r*3.858+4.817;
          sash(f,x,y,Math.min(step*.574,1.977),2.54,r,j,(i!==2 && i!==13 && (j+r)%3!==1));
        }
        if (j%3===2 && j!==n-1 && i!==13) {
          const u = x+step/2;
          cross(f,brick,u,11.92,.134,.382,15.54,.412);
          sheet(m.glow,f,4.548,5.071,u-.083,u+.083,.362);
        }
      }
      if (back) k.door(f,5.124,1.797);
      if (i===4||i===8||i===12) fret(f,0,terrace+.024,w,.015,.973);
    }
    // Squared stair return at the upstream bay and the dark vertical
    // strip at the other end define the two interruptions in the parapet.
    slab(brick,rect(17.16,-12.316,24.51,-3.99),terrace-.04,top+.51);
    slab(brick,rect(55.47,-12.315,60.14,-3.58),terrace-.05,top+.275);
    arch(k,b);
    const {f} = edge(6);
    sheet(m.shade,f,.442,top+.175,-1.376,1.376,.055);
    sheet(m.clear,f,.663,top-.028,-1.252,1.252,.112,0,0,3,9);
    for (const x of [-1.291,0,1.291]) cross(f,m.shade,x,top/2+.32,.209,.111,top-.396,.266);
    for (let j=0; j<9; j++) cross(f,m.shade,0,2.897+j*2.504,.174,2.6,.095,.149);

    const room = rect(6.796,-21.031,55.47,-13.061);
    slab(brick,room,terrace-.082,top);
    band(m.shade,room,top-.144,.213,.221);
    for (const v of [-21.031,-13.061]) {
      const f = v<-18 ? face(6.796,v,55.47,v) : face(55.47,v,6.796,v);
      for (let i=0; i<16; i++) sash(f,(i-7.5)*2.951,20.48,1.597,1.824,4,i);
    }
    // The high return is glazed across the top floor. In the view from
    // the lower walk it sits between two dark ends, above the brick bays.
    slab(m.shade,rect(55.47,-21.031,60.14,-12.315),terrace-.066,top+.278);
    const end = face(60.14,-21.031,60.14,-3.58);
    sheet(m.clear,end,20.614,22.997,-6.53,6.53,.116,0,0,9,1);
    for (let i=0; i<=9; i++)
      cross(end,m.trim,-6.53+13.06*i/9,21.804,.187,.078,2.444,.129);
    cross(end,m.shade,0,23.272,.187,16.821,.307,.635);
    cross(end,m.shade,7.506,21.629,.169,1.807,3.803,.442);
    box(m.stone,31.154,-17.21,top+.065,48.172,7.197,.169);
    for (const [x,w] of [[11.28,6.386],[40.62,8.17],[50.233,5.72]])
      plant(k,x,-17.436,top+.11,w,3.761);
    // Two strips of low roof planting flank the open service path.
    for (const x of [12.38,31.41,46.293,64.582]) {
      const w = x<17||x>60 ? 7.012 : 11.61;
      box(m.stone,x,-8.37,terrace+.199,w,4.617,.411);
      box(m.bed,x,-8.37,terrace+.463,w-.329,4.158,.194);
    }
    brick.flush();
    return k.group();
  },
};

export const nanpuLodgeSite: ShanghaiSite = {
  key:nanpuLodgeKey,ways:[],requires:[shiboCourtWay],
  build(lots,material) {
    const at = siteAxis(nanpuBankAxis), anchor = at(109,-13);
    const perimeter = rect(0,0,72,18).map(p=>at(...p));
    const k = riverLot('Nanpu riverside cornice',lots,material,{anchor,perimeter},0,0x435261,0xe3dfd6);
    const {slab,m,band,box,frame} = k;
    const {brick,edge,cross,sash} = brickwork(k,nanpuLodge,0xb06b54);
    const top = nanpuLodgeTop;
    slab(brick,nanpuLodge,plinthBottom,top-.472);
    band(m.shade,nanpuLodge,.118,.426,.076);
    band(m.shade,nanpuLodge,3.797,.16,.132);
    band(m.stone,nanpuLodge,11.343,.273,.164);
    band(m.shade,nanpuLodge,14.712,.113,.147);
    band(m.fascia,nanpuLodge,14.821,.941,.159);
    band(m.shade,nanpuLodge,15.732,.145,.26);
    slab(m.stone,nanpuLodge,top-.544,top+.051);
    // The pale top band turns at the end and is punctuated by red brick
    // piers. Narrow end windows and the repeating river bays are distinct.
    for (const [i,n,interval] of [[0,5,4],[1,1,1],[2,17,5],[3,2,2],[4,2,2],[5,10,6],[6,24,6],[7,3,3]]) {
      const {f,w} = edge(i), step = (w-1.123)/n;
      for (let j=0; j<n; j++) {
        const x = (j+.5-n/2)*step, entry = i===2 && Math.abs(x)<3.16;
        const column = (i===2||i===5||i===6) && j>0 && j%interval===0;
        for (let r=entry?1:0; r<4; r++) {
          if (i===5 && r<3 && (j===0 || (j<2 && r<2))) continue;
          const y = r*3.725+(r===3?.653:.871);
          const wide = i===6 && r!==3;
          sash(f,x,y,Math.min(1.98,step*(wide?.605:.504)),r===3?2.238:2.466,r,j,
            (i===5||i===6) && r>0 && r<3 && j%3===1);
        }
        if (!column) continue;
        const at = x-step/2;
        cross(f,brick,at,8.316,.219,.882,16.553,.597);
        cross(f,m.stone,at,16.569,.169,1.028,.131,.735);
        sheet(m.glow,f,3.411,3.818,at-.088,at+.088,.53);
      }
      if (i===2) k.door(f,4.239,1.613);
    }

    // The roof reads as a low continuous plane in the perpendicular aerial.
    // Place the small enclosed rooftop volume at the north end of the ridge.
    const a = 88.611, b = 143.689, l = -21.256, r = -5.743, mid = (l+r)/2;
    const ridge = top+1.062, eave = top+.132;
    for (const [v,u,x] of [[l,a,b],[r,b,a]]) {
      m.shade.quad(frame(u,eave,v),frame(u,ridge,mid),frame(x,ridge,mid),frame(x,eave,v));
      for (let j=0; j<=24; j++) {
        const p = a+(b-a)*j/24;
        m.grille.strut(frame(p,ridge+.037,mid),frame(p,eave+.037,v),.058);
      }
    }
    m.trim.triangle(frame(a,eave,l),frame(a,eave,r),frame(a,ridge,mid));
    m.trim.triangle(frame(b,eave,r),frame(b,eave,l),frame(b,ridge,mid));
    m.shade.strut(frame(a,ridge,mid),frame(b,ridge,mid),.142);
    box(m.stone,80.191,-11.215,top+.884,10.481,8.589,1.713);
    box(m.shade,80.191,-11.215,top+1.762,10.772,8.779,.144);
    plant(k,80.292,-11.454,top+1.8,7.136,5.223);
    for (let j=0; j<4; j++) {
      const x = 92.347+j*3.808;
      box(m.shade,x,-14.467,top+.975,2.495,2.839,.585);
      box(m.clear,x,-14.467,top+1.292,2.359,2.682,.073);
    }
    brick.flush();
    return k.group();
  },
};
