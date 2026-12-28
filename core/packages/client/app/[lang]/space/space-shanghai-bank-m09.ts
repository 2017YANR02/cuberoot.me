import { block, front, length, localFace, panel, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Linjiang apartments, Lane 1062 East Daming Road. The 2022 refurbishment
// photographs show the silver/grey panels, projecting air-conditioner screens
// and a warm line on alternate storeys of each of the three river exposures.
// https://www.sohu.com/a/518218894_120823584
// https://sh.people.com.cn/n2/2022/0121/c134768-35106821.html
// NW street view shows the mostly blank ends, arched vents above the
// northern grilles and the antenna rail on the more distant east block.
// https://lezu850.oss-cn-shanghai.aliyuncs.com/uploads/images/building/b7cbff0d7a96b3a2308bb6705aa54a4a.jpg
// Residential listings give 24 storeys. Floor pitch, plant dimensions,
// entrances, minor openings and occupied rooms are estimates.
// https://m.fang.com/zf/sh/3_512914239.html
// https://m.99hdf.com/ershoufang/sh-7052509948571287821.html
// https://www.openstreetmap.org/way/1320150892
// https://www.openstreetmap.org/way/1320150893
const east = 1320150892, west = 1320150893;
const lobby = 3.84, pitch = 2.86, floors = 23, roof = lobby + floors*pitch;

// Each survey starts at the north-west corner of the western wing.
// Measure each face independently, including the narrow re-entrant bays.
function elevation(plan: Plan, edge: number) {
  const a = plan[edge], b = plan[(edge+1)%plan.length];
  const axis = front(b,a), w = length(a,b);
  const f: Face = (x,y,d=0) => axis(x-w/2,y,d);
  function pane(m: Members, a: number, b: number, low: number, high: number, d: number) {
    m.quad(f(a,low,d), f(b,low,d), f(b,high,d), f(a,high,d));
  }
  function cheek(m: Members, x: number, low: number, high: number, d: number, out: number) {
    m.quad(f(x,low,d), f(x,high,d), f(x,high,out), f(x,low,out));
  }
  function ledge(m: Members, a: number, b: number, y: number, d: number, out: number) {
    m.quad(f(a,y,d), f(a,y,out), f(b,y,out), f(b,y,d));
  }
  return { w, f, pane, cheek, ledge };
}
type Elevation = ReturnType<typeof elevation>;

export const bankM09: ShanghaiSite = {
  key: 'bankM09',
  ways: [east,west],
  build(lots, material) {
    const { g, finish, outline, group } = block('Linjiang riverside apartments', [393,57], lots, material);
    g.group.position.y = -1;
    const alloy = new Members(g,exteriorFinish(finish('silver panels',0xc4c8cc,.21,.52,.106),'aluminium'));
    const grey = new Members(g,exteriorFinish(finish('pewter panels',0x848e9b,.27,.56,.072),'aluminium'));
    const louvre = new Members(g,exteriorFinish(finish('ventilated covers',0xb6c1ca,.32,.44,.108),'louvre'));
    const steel = new Members(g,finish('slate rails',0x4f5a66,.32,.41,.058));
    const shadow = new Members(g,finish('window reveals',0x242e39,.12,.59,.033));
    const glass = new Members(g,finish('blue grey glass',0x304658,.42,.23,.051));
    const cool = new Members(g,finish('cool rooms',0x80a0b5,.24,.29,.372));
    const warm = new Members(g,finish('warm rooms',0xe1b67f,.11,.32,.978));
    const lamp = new Members(g,finish('golden white cornices',0xffdd9d,.07,.32,1.69));
    const stone = exteriorFinish(finish('base granite',0x847f76,.045,.76,.074),'ashlar');

    function room(seed: number) {
      const v = Math.sin(seed*21.783)*4118.315;
      const key = v-Math.floor(v);
      return key<.089 ? warm : key<.161 ? cool : key<.46 ? shadow : glass;
    }

    // A louvred box mounted into the sill. Close the front, top, bottom
    // and cheeks only. Its back is sunk into the panel behind it.
    function cover(e: Elevation, x: number, y: number, w: number, lit=false) {
      const a=x-w/2, b=x+w/2, top=y+.612;
      e.pane(louvre,a,b,y,top,.684);
      e.cheek(alloy,a,y,top,.684,.137);
      e.cheek(alloy,b,y,top,.137,.684);
      e.ledge(lit ? warm : steel,a,b,y,.684,.137);
      e.ledge(alloy,a,b,top,.137,.684);
    }

    function riverWing(e: Elevation, edge: number, seed: number) {
      const { w, f, pane, cheek, ledge } = e;
      const wideLeft = edge===5;
      // The enclosed balcony is on the left of the centre projection,
      // and on the right of the eastern one in the photograph.
      const bays = wideLeft ? [[.046,.408],[.526,.683],[.791,.948]]
        : [[.051,.208],[.317,.473],[.59,.955]];
      ledge(steel,.028,w-.028,lobby,.218,-.081);
      ledge(alloy,.028,w-.028,roof,-.053,.218);
      for (let n=0; n<floors; n++) {
        const y=lobby+n*pitch, low=y+.868, high=y+2.46;
        const luminous = n%2===0;
        const skin = luminous ? grey : alloy;
        pane(luminous ? lamp : steel,.016,w-.016,y,y+.194,.192);
        if (luminous) pane(warm,.016,w-.016,y+.194,y+.356,.192);
        pane(skin,.016,w-.016,y+(luminous ? .356 : .194),low,.192);
        ledge(luminous ? warm : alloy,.016,w-.016,y+.194,.154,.374);
        pane(skin,.016,w-.016,high,y+pitch,.192);
        ledge(alloy,.016,w-.016,low,.034,.192);
        ledge(shadow,.016,w-.016,high,.192,.034);
        let prev=.016;
        for (let j=0; j<bays.length; j++) {
          const a=w*bays[j][0], b=w*bays[j][1], mid=(a+b)/2, balcony=b-a>3;
          const t=seed+17*n+5*j;
          pane(skin,prev,a,low,high,.192);
          cheek(steel,a,low,high,.034,.192);
          cheek(shadow,b,low,high,.192,.034);
          pane(room(t),a,b,low,high,.034);
          const lights=balcony ? 4 : 2;
          for (let k=1; k<lights; k++) {
            const u=a+(b-a)*k/lights;
            pane(steel,u-.034,u+.034,low-.009,high+.009,.091);
          }
          const unit = balcony ? (wideLeft ? a+.66 : b-.66) : mid;
          cover(e,unit,y+.241,balcony ? 1.227 : .995,luminous);
          if (balcony) {
            pane(steel,a-.014,b+.014,high-.356,high-.282,.089);
            ledge(alloy,a-.066,b+.066,high+.023,.102,.44);
          }
          prev=b;
        }
        pane(skin,prev,w-.016,low,high,.192);
      }
      for (const s of [-1,1]) {
        const u = s<0 ? .042 : w-.042;
        panel(g,f,[.101,roof-lobby+.13,.271],[u,(roof+lobby)/2,.101],alloy.material);
        pane(lamp,u-.043,u+.043,lobby-.053,roof+.145,.336);
        cheek(alloy,u+s*.043,lobby-.053,roof+.145,s>0 ? .128 : .336,s>0 ? .336 : .128);
      }
      for (const u of (wideLeft ? [.469,.737] : [.262,.531])) {
        panel(g,f,[.067,roof-lobby+.043,.119],[w*u,(roof+lobby)/2,.174],alloy.material);
      }
      panel(g,f,[w-.053,.24,.443],[w/2,roof+.228,.158],lamp.material);
    }

    function sideWing(e: Elevation, edge: number, seed: number) {
      const { w, f, pane, ledge, cheek }=e;
      // The staggered north faces are not mirror images. Narrow windows
      // cluster by the recess on the longer blank end, opposite three
      // full stacks over the west entrance.
      const outer = edge===0 || edge===10 || edge===14;
      const north = edge===15, back = edge===19, inner = edge===16;
      const count = back ? 3 : outer || north || inner ? 2 : 1;
      const base = edge===0 ? .264 : edge===14 || north ? .728 : edge===10 ? .366 : .5;
      const pitchX = back ? w*.309 : inner ? w*.433 : 2.57;
      const cladding = outer || back || north || inner ? alloy : grey;
      let prev=0;
      for (let j=0; j<count; j++) {
        const x = w*base+(j-(count-1)/2)*pitchX;
        const span = back ? 1.848 : north || inner || edge===0 ? (j===0 ? 1.075 : .927) : 1.526;
        const a = x-span/2, b = x+span/2;
        if (j===0 && (north || edge===0 || back)) {
          const corner=Math.min(a*.84,1.32);
          pane(grey,0,corner,lobby-.016,roof+.009,0);
          prev=corner;
        }
        pane(cladding,prev,a,lobby-.016,roof+.009,0);
        prev=b;
        cheek(steel,a,lobby,roof,-.014,.172);
        cheek(shadow,b,lobby,roof,.172,-.014);
        ledge(steel,a,b,lobby,.172,-.014);
        ledge(cladding,a,b,roof,-.014,.172);
        let bottom=lobby;
        for (let n=0; n<floors; n++) {
          const y=lobby+n*pitch;
          const low=y+.892, high=y+2.426;
          pane(room(seed+23*n+j*7),a,b,low,high,.036);
          if (span>1.01) pane(steel,x-.035,x+.035,low-.007,high+.007,.091);
          pane(cladding,a,b,bottom,low,.172);
          bottom=high;
          ledge(shadow,a,b,high,.184,.036);
          ledge(cladding,a,b,low,.036,.172);
          if ((back && j!==1) || ((edge===10 || inner) && j===0) ||
            (north && j===1) || (edge===0 && j===0 && (seed+n)%3===0)) cover(e,x,y+.22,1.066);
        }
        pane(cladding,a,b,bottom,roof,.172);
      }
      pane(cladding,prev,w,lobby-.016,roof+.009,0);
      for (let n=0; n<floors; n+=2) {
        const y=lobby+n*pitch;
        pane(steel,.2,w-.2,y,y+.089,.184);
        ledge(grey,.2,w-.2,y+.089,-.015,.184);
      }
      panel(g,f,[w-.393,.151,.331],[w/2,roof+.11,.097],alloy.material);
    }

    function recessedWing(e: Elevation, seed: number) {
      if (e.w<=4) {
        e.pane(steel,0,e.w,lobby-.016,roof+.009,0);
        return;
      }
      const a=e.w*.301, b=e.w*.699;
      e.pane(steel,0,a,lobby-.016,roof+.009,0);
      e.pane(steel,b,e.w,lobby-.016,roof+.009,0);
      e.cheek(steel,a,lobby,roof,-.147,.039);
      e.cheek(steel,b,lobby,roof,.039,-.147);
      let bottom=lobby-.016;
      for (let n=0; n<floors; n++) {
        const y=lobby+n*pitch;
        e.pane(steel,a,b,bottom,y+.865,0);
        e.pane(room(seed+n),a,b,y+.865,y+2.454,-.124);
        e.ledge(grey,a,b,y+.865,-.139,.084);
        e.ledge(shadow,a,b,y+2.454,.084,-.139);
        bottom=y+2.454;
      }
      e.pane(steel,a,b,bottom,roof+.009,0);
    }

    function porch(e: Elevation, fromEast: boolean) {
      const { w, f } = e;
      const x=w*(fromEast ? .56 : .432);
      panel(g,f,[5.632,3.094,.28],[x,1.917,.088],steel.material);
      for (let n=0; n<4; n++) {
        panel(g,f,[1.273,2.76,.091],[x+(n-1.5)*1.345,1.786,.225],(n===1||n===2 ? cool : glass).material);
      }
      for (const s of [-1,1]) {
        panel(g,f,[.309,3.286,.732],[x+s*2.92,1.956,.251],stone);
        panel(g,f,[.128,.787,.078],[x+s*.13,1.581,.296],alloy.material);
      }
      panel(g,f,[6.706,.256,2.384],[x,3.447,1.074],shadow.material);
      panel(g,f,[6.721,.124,2.407],[x,3.611,1.083],alloy.material);
      panel(g,f,[6.443,.091,.084],[x,3.338,2.254],lamp.material);
      for (let n=0; n<3; n++) {
        panel(g,f,[6.68-n*.111,.161,1.889-n*.362],[x,.0785+n*.125,.94-n*.184],stone);
      }
    }

    for (const id of [east,west]) {
      const ring = outline(id);
      if (ring.length!==20 || ring[1][1]<ring[0][1] || ring[6][0]<ring[5][0]) {
        throw Error('Recheck the Linjiang wing order for way/'+id);
      }
      const fromEast = id===east;
      const centre = ring.reduce<Point>(([x,z],[u,v])=>[x+u/ring.length,z+v/ring.length],[0,0]);
      const [a,b] = [ring[5],ring[6]];
      const axis = localFace(...centre,Math.atan2(b[1]-a[1],b[0]-a[0]));
      g.extrude({points:scaled(ring,1.009,centre)},-.002,.418,stone);
      g.extrude({points:scaled(ring,1.001,centre)},.407,lobby-.396,steel.material);
      g.extrude({points:scaled(ring,1.015,centre)},lobby-.228,.248,grey.material);
      // The elevations are the shell. No full-height slab behind the glass
      // competing with the panes for depth precision across the river.
      g.extrude({points:scaled(ring,1.003,centre)},roof-.017,.098,alloy.material);
      g.extrude({points:scaled(ring,1.006,centre)},roof+.061,.437,grey.material);
      g.extrude({points:scaled(ring,1.009,centre)},roof+.47,.117,alloy.material);
      for (let i=0; i<ring.length; i++) {
        const e=elevation(ring,i);
        const seed=(fromEast ? 93 : 621)+i*139;
        const river=i===1 || i===5 || i===9;
        if (river) riverWing(e,i,seed);
        else if (e.w>6.5) sideWing(e,i,seed);
        else recessedWing(e,seed);
        if (i===(fromEast ? 15 : 19)) porch(e,fromEast);
        else if (e.w>7) {
          const count=river ? 4 : 3;
          const width=(e.w-.85)/count;
          for (let k=0; k<count; k++) {
            const x=.425+width*(k+.5);
            panel(g,e.f,[width-.153,2.371,.184],[x,1.941,.031],(k%3===1 ? cool : glass).material);
            panel(g,e.f,[.061,2.393,.082],[x,1.944,.117],grey.material);
          }
        }
      }
      // Recess the lift overrun behind all four wings. The roof deck,
      // grille positions and short exhaust stacks follow each wing axis.
      const shift=fromEast ? .42 : -.57;
      const plant: Face = (u,y,d=0) => axis(shift+u,roof+y,d-2.2);
      panel(g,plant,[7.644,5.686,7.93],[0,3.385,0],alloy.material);
      panel(g,plant,[7.812,.227,8.193],[0,6.318,0],grey.material);
      panel(g,plant,[2.123,1.69,.157],[0,2.78,-3.975],louvre.material);
      panel(g,plant,[2.46,.105,.33],[0,3.96,-3.992],steel.material);
      const vent = (i:number) => plant(1.103*Math.cos(i*Math.PI/12),3.975+.87*Math.sin(i*Math.PI/12),-4.079);
      for (let i=0; i<12; i++) shadow.triangle(plant(0,3.975,-4.079),vent(i+1),vent(i));
      panel(g,plant,[4.161,1.334,.116],[0,3.244,3.964],louvre.material);
      if (fromEast) {
        for (const d of [-3.56,3.56]) {
          panel(g,plant,[7.36,.112,.117],[0,7.069,d],steel.material);
          for (let k=-2; k<=2; k++) {
            const h=1.284+((k+3)%3)*.32;
            panel(g,plant,[.106,h,.111],[k*1.78,6.394+h/2,d],steel.material);
            panel(g,plant,[.331,.912,.223],[k*1.78,6.096+h,d-.113],grey.material);
          }
        }
      }
      for (const s of [-1,1]) {
        panel(g,axis,[2.47,1.282,1.603],[s*8.61,roof+1.142,s*4.533],louvre.material);
        panel(g,axis,[2.59,.144,1.819],[s*8.61,roof+1.822,s*4.533],steel.material);
      }
    }
    for (const batch of [alloy,grey,louvre,steel,shadow,glass,cool,warm,lamp]) batch.flush();
    return group();
  },
};
