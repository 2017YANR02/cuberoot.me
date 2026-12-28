import { block, front, length, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';

// SDIC Shanghai, 168 Yangshupu Road, viewed from the shipyard.
// https://www.openstreetmap.org/way/499430059
// https://www.sdic.com.cn/cn/25years/list3-7.html — 188 m, silver returns,
// exposed diagonal edges and the two darker plant floors on the side.
// https://www.biwuke.com/153/ — river elevation, 34 storeys and 3.3 m
// clear height. Retain the original 9.60 m base and eight 22.24 m spans
// of hongkou_towers.py. Backpan depth, soffits and lit bays are estimates.
//
// Reading from the bottom up, west to east on both folds. '-' reserves
// every bay already lit in authored/hongkou/sdic, including the trusses.
// '.' keeps outer rooms dark. Add amber (a), soft white (w), silver
// (s), partial blinds (d), blue recesses (b) and mechanical grilles (v).
const bays = [
  ['......---wwwaad', 'bbb-b-b-..s---ad'],
  ['...aad..bbbb-ss', 'bb--wwdaaa......'],
  ['ssd.....b-----b', 'bb----d.-..---ad'],
  ['---------aa--bb', 'dw--ddd.....-sss'],
  ['w--a---.bbbbb-b', '--wd-bb...aaa...'],
  ['......aa-----ww', '----bbb...ssd...'],
  ['...ddd..----bbb', 'b--bdddwwd......'],
  ['------.-b---aaa', '------baaa...www'],
  ['aad...-.bd--bbb', 'wwwdwww...s-----'],
  ['..---.sss--bbbb', '--aawwd--....ss-'],
  ['ww--w----bbbaad', 'bb---bbddd...aad'],
  ['vvvvvvvvv--vvvv', 'vvvvvvvvvvvvvvvv'],
  ['......a-----bbb', 'bbbbaaassd...---'],
  ['........bbbbaaa', 'b---wwd......ww-'],
  ['aad.....--bbaad', 'dddd----.....aad'],
  ['-aa...ww-----bb', 'b---ssdaaa..----'],
  ['--.--.aadbbbddd', 'bbbbbbbwwd....--'],
  ['---.....bss--aa', 'dwwwwwd......sss'],
  ['wwd...wwd---bbb', '---dbbb...sss...'],
  ['--s.....bbbbwww', 'bb--bbbwwwaad-a-'],
  ['......aad----bb', 'sssdbbb...www...'],
  ['......ss---bbbb', 'ddd---b...wwdaaa'],
  ['ww--aa..bb----d', '---dbbbaad....--'],
  ['vvvvvvvv---vvvv', 'vvvvvvvvvvvvvvvv'],
  ['-s-...--b-ddbbb', 'wwwdbbb...www...'],
  ['..-w-daaabbbbbb', '--b--wd-----....'],
  ['......aadbb---d', 'wwwdbbb...dddaad'],
  ['aaa....----d---', '--bbssd-----....'],
  ['......aadaaabbb', 'bbb-bb--wd......'],
  ['www.....bd---bb', 'daaabb-.-.-----s'],
  ['ssdaaa..--bbwwd', '-----bb..-ww-.-.'],
  ['aaaaaa---ww-aaa', '----aaawwwaaaaaa'],
] as const;

const way = 499430059;
const sill = 9.6, parapet = 187.52, pitch = (parapet-sill)/32;

export const bankN09: ShanghaiSite = {
  key: 'bankN09',
  ways: [],
  requires: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('SDIC river-facing office bays', [1034,89], lots, material);
    const plan = outline(way);
    const batch = (name: string, colour: number, metal: number, rough: number, power: number) =>
      new Members(g,finish(name,colour,metal,rough,power));
    const alloy = batch('satin truss shoulders',0xc4cdd0,.52,.34,.071);
    const steel = batch('blue grey jambs',0x758b99,.46,.32,.041);
    const dark = batch('shadow returns',0x1c2c40,.36,.45,.016);
    const dusk = batch('lake blue backpans',0x304e68,.42,.25,.093);
    const shade = batch('half lowered blinds',0xb7afa0,.13,.52,.145);
    const amber = batch('linen curtains',0x9f805a,.22,.36,1.32);
    const ivory = batch('occupied offices',0xb3a07f,.22,.35,1.43);
    const silver = batch('daylight offices',0x859bab,.29,.31,1.07);
    const opal = batch('ceiling washes',0xe1d1b9,.2,.32,1.38);
    const crown = batch('upper clerestory',0xfff0d4,.17,.28,1.39);

    // Preserve the authored winding. In this footprint the first two
    // edges progress eastward along the river. Positive d faces the water.
    function face(a: Point,b: Point) {
      const w=length(a,b), f=front(b,a);
      const at: Face=(s,h,d) => f(s-w/2,h,d);
      return {w,at};
    }

    function window(at: Face, l: number, r: number, k: number, type: string, inner: boolean) {
      if (type==='-' || r-l<.48) return;
      const lo=sill+k*pitch+1.37, hi=sill+(k+1)*pitch-(type==='v' ? 1.27 : k===31 ? .88 : .683);
      const back = inner ? .301 : .139, lip = inner ? .538 : .292;
      const lit = type==='w' || type==='a' || type==='s';
      const finish = type==='w' ? ivory : type==='a' ? amber : type==='s' ? silver : dusk;
      // Jamb tails reach through the original shell. The outer lips
      // stop behind the 439 mm diagonal profiles. Only the clear centre
      // has room for the deeper returns, leaving the crossbars exposed.
      steel.quad(at(l,lo,-.014),at(l,hi,-.014),at(l,hi,lip),at(l,lo,lip));
      dark.quad(at(r,lo,lip),at(r,hi,lip),at(r,hi,-.014),at(r,lo,-.014));
      steel.quad(at(l,lo,back),at(l,lo,lip),at(r,lo,lip),at(r,lo,back));
      dark.quad(at(l,hi,lip),at(l,hi,back),at(r,hi,back),at(r,hi,lip));
      if (type==='v') {
        dark.quad(at(l,lo,back),at(r,lo,back),at(r,hi,back),at(l,hi,back));
        for (let j=0; j<5; j++) {
          const y=lo+.14+j*.602;
          steel.quad(at(l,y,lip),at(r,y,lip),at(r,y+.28,back),at(l,y+.28,back));
        }
        return;
      }

      const apron=lo+(lit ? .38 : .61);
      const cut=hi-(type==='d' ? 1.87 : type==='b' ? .86 : k===31 ? .84 : .45);
      // Viewed from below, the soffit is a broad source and the sill
      // falls into shadow. Both meet the back of the office recess.
      dark.quad(at(l,lo,lip),at(r,lo,lip),at(r,apron,back),at(l,apron,back));
      finish.quad(at(l,apron,back),at(r,apron,back),at(r,cut,back),at(l,cut,back));
      const reveal=lit ? (k===31 ? crown : opal) : type==='d' ? shade : steel;
      reveal.quad(at(l,cut,back),at(r,cut,back),at(r,hi,lip),at(l,hi,lip));
      if (lit) {
        const h=apron+.63;
        dark.quad(at(l,h,lip-.024),at(r,h,lip-.024),at(r,h+.105,lip-.024),at(l,h+.105,lip-.024));
      }
    }

    function shoulders(at: Face, outer: number, inner: number) {
      for (let span=0; span<8; span++) {
        const z=parapet-span*4*pitch;
        const [a,b]=span%2 ? [inner,outer] : [outer,inner];
        const len=Math.hypot(b-a,pitch*4), c=(b-a)/len, s=-pitch*4/len;
        const axis: Face = (u,v,d) => at((a+b)/2+c*u-s*v,z-2*pitch+s*u+c*v,d);
        // Brushed aluminium folds flank the original 1.005 m amber chord.
        // They end at the node plates and leave every light core in place.
        for (const side of [-1,1]) {
          solid(alloy,axis,[0,side*.727,.51],[len-5.86,.222,.188]);
          for (const x of [outer,inner]) {
            // Stop the cheeks on the diagonal side short of its
            // illuminated junction. The other cheek is split around
            // the intermediate lit rails on the glass side.
            const inward = side===Math.sign(x===outer ? inner-outer : outer-inner);
            const bottom=z-4*pitch;
            if (inward) {
              const lo=bottom+(x===b ? 3.42 : 1.01), hi=z-(x===a ? 3.42 : .86);
              solid(alloy,at,[x+side*.704,(lo+hi)/2,.671],[.18,hi-lo,.216]);
            } else if (x===inner) {
              for (let j=0; j<4; j++) {
                solid(alloy,at,[x+side*.704,bottom+j*pitch+3.04,.671],[.18,3.63,.216]);
              }
            } else {
              solid(alloy,at,[x+side*.704,z-2*pitch,.671],[.18,4*pitch-1.79,.216]);
            }
          }
        }
      }
    }

    for (const side of [0,1]) {
      const {w,at}=face(plan[side],plan[side+1]);
      const outer = side ? w-.345 : .345, inner = w*(side ? .44 : .56);
      shoulders(at,outer,inner);
      // A divided clerestory under the existing folded silver coping.
      // Its central stop and both ends clear the original white cap lights.
      const left=side ? .96 : inner+1.06;
      const right=side ? inner-1.06 : w-.96;
      for (let n=0; n<4; n++) {
        const step=(right-left)/4, u=left+(n+.5)*step;
        solid(alloy,at,[u,187.721,.336],[step-.093,.459,.286]);
        solid(n===1 || n===2 ? opal : shade,at,[u,187.68,.51],[step-.236,.232,.108]);
      }
      for (let k=0; k<bays.length; k++) {
        const row=bays[k][side], dx=w/row.length;
        for (let j=0; j<row.length; j++) {
          const l=dx*j+.108, r=dx*(j+1)-.094;
          const mid=side ? l<inner : r>inner;
          const low=mid ? (side ? .041 : inner+.958) : Math.min(inner,outer)+.95;
          const high=mid ? (side ? inner-.958 : w-.041) : Math.max(inner,outer)-.95;
          window(at,Math.max(l,low),Math.min(r,high),k,row[j],mid);
        }
        const h=sill+k*pitch;
        // Split each shelf edge on either side of the diagonal instead
        // of passing through the exposed chord. The old reveal stays lit.
        const [from,to]=Math.floor(k/4)%2 ? [inner,outer] : [outer,inner];
        const cross=from+(to-from)*(k%4+1.041/pitch)/4;
        const low=Math.min(inner,outer)+.953, high=Math.max(inner,outer)-.953;
        for (const [l,r] of [[low,cross-1.26],[cross+1.26,high]]) {
          if (r-l>.35) solid(steel,at,[(l+r)/2,h+1.041,.372],[r-l,.299,.289]);
        }
        const a=side ? .085 : inner+.974, b=side ? inner-.974 : w-.085;
        // A sloping metal return under each glazed floor, clear of the
        // original lit transom at the foot of the band, reveals the centre fold.
        steel.quad(at(a,h+.932,.683),at(b,h+.932,.683),at(b,h+1.22,.485),at(a,h+1.22,.485));
        dark.quad(at(a,h+.932,.137),at(b,h+.932,.137),at(b,h+.932,.683),at(a,h+.932,.683));
        if (row[side ? 0 : row.length-1]!=='-' && k!==11 && k!==23) {
          solid(steel,at,[side ? .079 : w-.079,h+3.13,.323],[.113,3.47,.568]);
        }
      }
    }

    // The two long side returns have broad silver shelf edges between
    // vertical stacks. Wrap only the clear spandrel below each office.
    for (const i of [2,8]) {
      const {at,w}=face(plan[i],plan[(i+1)%plan.length]);
      const n=Math.round(w/1.52), module=w/n;
      for (let j=0; j<n; j+=5) {
        const x=.184+j*module;
        solid(alloy,at,[x,98.29,.239],[.414,176.76,.304]);
      }
      for (let k=0; k<32; k++) {
        const y=sill+k*pitch;
        const frontClearance=i===2 ? .998 : .081;
        const end=w-(i===2 ? .081 : .998);
        solid(steel,at,[(frontClearance+end)/2,y+.899,.171],[end-frontClearance,.57,.324]);
        if (k===11 || k===23) {
          solid(dark,at,[w/2,y+1.396,.121],[w-.174,.327,.319]);
          for (let j=0; j<n; j++) {
            const u=module*(j+.5);
            // Paired slats terminate on a common ridge, below the
            // original grille light. Their inclined faces meet the sill.
            for (const sign of [-1,1]) {
              const a=at(u+sign*(module/2-.107),y+1.47,.17);
              const b=at(u+sign*(module/2-.248),y+1.47,.213);
              const c=at(u,y+4.093,.213);
              const d=at(u,y+4.292,.17);
              if (sign<0) steel.quad(a,b,c,d);
              else steel.quad(d,c,b,a);
            }
          }
        }
      }
    }
    for (const m of [alloy,steel,dark,dusk,shade,amber,ivory,silver,opal,crown]) m.flush();
    return group();
  },
};
