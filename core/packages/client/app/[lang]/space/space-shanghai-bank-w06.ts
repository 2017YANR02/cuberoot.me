import { DoubleSide, type Material, type Mesh } from 'three';
import { between, block, length, localFace, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Lane 579, Yaohua Road. The numbered estate plan locates 11–14 here.
// https://m.fang.com/xiaoqu/strategy/sh/1210019583.html
// https://m.fang.com/xiaoqu/photo/sh/1210019583.html
// https://www.taiwu.com/ershoufang/TWS2026092200062.html
// The long red hip and four short north ridges are visible at
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214320/439055
// Six floors, cream walls, projecting window bays and a mixture of open
// and glazed balconies follow the estate photographs. Sills and floor
// heights are estimates, as are the individual window enclosures.
const way = 862246841;
const first = .42, pitch = 2.83, eaves = first + 6*pitch;

function patch(m: Members, f: Face, l: number, r: number, b: number, t: number, d=0) {
  m.quad(f(r,b,d),f(r,t,d),f(l,t,d),f(l,b,d),r,b,l,t);
}

// Top, bottom and jambs of an opening or a projection.
function returns(m: Members, f: Face, l: number, r: number, b: number, t: number,
  from: number, to: number, top=true, bottom=true) {
  for (const u of [l,r]) m.quad(f(u,b,from),f(u,b,to),f(u,t,to),f(u,t,from));
  if (top) m.quad(f(l,t,from),f(l,t,to),f(r,t,to),f(r,t,from));
  if (bottom) m.quad(f(l,b,from),f(r,b,from),f(r,b,to),f(l,b,to));
}

export const bankW06: ShanghaiSite = {
  key: 'bankW06',
  ways: [way],
  build(lots,material) {
    const [sw,nw,ne,se] = lots.get('way/'+way)!.points;
    const centre = between(between(sw,ne,.5),between(nw,se,.5),.5);
    const yaw = Math.atan2(ne[1]+se[1]-nw[1]-sw[1],ne[0]+se[0]-nw[0]-sw[0]);
    const x = (length(nw,ne)+length(sw,se))/4-.73;
    const z = (length(nw,sw)+length(ne,se))/4-1.81;
    const {g,finish,group} = block('New Century Garden 11-14',centre,lots,material);
    const batches: Members[] = [];
    function skin(m: Material) {
      m.side = DoubleSide;
      const batch = new Members(g,m);
      batches.push(batch);
      return batch;
    }
    const sand = skin(exteriorFinish(finish('Buff render',0xe3c79f,.02,.86,.058),'dash'));
    const stone = skin(finish('Grey plinth',0x969b95,.03,.79,.037));
    const frame = skin(finish('Ivory frames and coping',0xf3ead8,.17,.5,.077));
    const roof = skin(exteriorFinish(finish('Terracotta pantiles',0xb55941,.04,.72,.044),'tile'));
    const iron = skin(finish('Dark green metalwork',0x425255,.41,.41,.049));
    const rooms = skin(curtain(finish('Recessed windows',0x465e65,.28,.28,.009),'apartment'));
    const clear = skin(architecturalGlass(finish('Balcony enclosure',0x9fbfc6,.21,.26,.009)));
    const amber = skin(finish('Occupied rooms',0xecc699,.04,.57,.76));
    const shade = skin(finish('Shaded reveals',0x857869,.02,.86,.068));

    const south = localFace(0,z,0), north = localFace(0,-z,Math.PI);
    const ends = [localFace(-x,0,Math.PI/2),localFace(x,0,-Math.PI/2)];
    const half = x/4;
    const units = [-3*half,-half,half,3*half];
    const cellU = (cell: number) => (cell+way%59)*5;
    const lit = (cell: number,floor: number) => (cell*19+floor*31+cell*floor*3+way%37)%43<4;
    function glass(f: Face, l: number, r: number, b: number, t: number, d: number, cell: number, floor: number) {
      // One UV cell per aperture, with neighbouring flats on independent
      // curtain tracks in the shared apartment shader.
      const u = cellU(cell);
      const pane = cell<40 && lit(cell,floor) ? amber : rooms;
      pane.quad(f(r,b,d),f(r,t,d),f(l,t,d),f(l,b,d),u+.95,floor+.066,u+.05,floor+.941);
    }

    function windowBay(f: Face, l: number, r: number, floor: number, cell: number,
      width: number, out=0, door=false) {
      const y = first+floor*pitch, mid = (l+r)/2;
      const a = mid-width/2, b = mid+width/2;
      const bottom = y+(door ? 0 : .79), top = y+2.44;
      const back = out-.165;
      const plaster = floor===0 ? stone : sand;
      patch(plaster,f,l,a,y,y+pitch,out);
      patch(plaster,f,b,r,y,y+pitch,out);
      if (!door) patch(plaster,f,a,b,y,bottom,out);
      patch(plaster,f,a,b,top,y+pitch,out);
      returns(frame,f,a,b,bottom,top,back,out);
      glass(f,a,b,bottom,door ? top-.286 : top,back,cell,floor);
      patch(frame,f,mid-.04,mid+.04,bottom,top,back+.04);
      patch(frame,f,a,b,top-.34,top-.286,back+.021);
      if (door) {
        patch(amber,f,a,b,top-.286,top,back);
        returns(iron,f,a-.34,b+.34,top+.07,top+.21,out,out+.72);
        patch(frame,f,a-.34,b+.34,top+.07,top+.21,out+.72);
      } else {
        patch(frame,f,a-.08,b+.08,bottom-.088,bottom,out+.103);
        returns(frame,f,a-.08,b+.08,bottom-.088,bottom,out,out+.103);
      }
    }

    // The small south rooms have three-sided oriel windows. Narrow
    // chamfers return from the long central sash into the wall.
    function oriel(l: number,r: number,floor: number,cell: number) {
      const f = south, mid = (l+r)/2, y = first+floor*pitch;
      const a = mid-1.183, b = mid+1.183, bottom = y+.68, top = y+2.481;
      const m = floor===0 ? stone : sand;
      patch(m,f,l,a,y,y+pitch);
      patch(m,f,b,r,y,y+pitch);
      patch(m,f,a,b,y,bottom);
      patch(m,f,a,b,top,y+pitch);
      const points = [[a,0],[a+.273,.476],[b-.273,.476],[b,0]];
      for (let j=1;j<points.length;j++) {
        const [p,d] = points[j-1], [q,e] = points[j];
        const edge = (v: Members,h: number,k: number) =>
          v.quad(f(q,h,e),f(q,k,e),f(p,k,d),f(p,h,d),cellU(cell)+j+.96,floor+.08,cellU(cell)+j+.04,floor+.93);
        edge(frame,bottom,bottom+.128);
        edge(lit(cell,floor) ? amber : rooms,bottom+.128,top-.095);
        edge(frame,top-.095,top);
      }
      for (const h of [bottom,top]) frame.quad(f(a,h),f(a+.273,h,.476),f(b-.273,h,.476),f(b,h));
      for (const u of [mid-.308,mid+.308]) {
        patch(frame,f,u-.032,u+.032,bottom+.128,top-.095,.511);
        frame.quad(f(u-.032,bottom+.128,.476),f(u-.032,top-.095,.476),f(u-.032,top-.095,.511),f(u-.032,bottom+.128,.511));
      }
    }

    function balcony(l: number,r: number,floor: number,id: number) {
      const f = south, y = first+floor*pitch;
      const d = 1.389, a = l+.113, b = r-.113;
      const top = y+pitch, sill = y+1.048;
      const head = floor===5 ? top-.39 : top;
      const glazed = (id*7+floor*5+id*floor)%13<8;
      const inward = (id*11+floor*7+id*floor*3+id*id)%17;
      // Recessed living room. A covered section of wall remains visible
      // at each side of the sliding doors.
      patch(shade,f,l,l+.43,y+.15,head);
      patch(shade,f,r-.43,r,y+.15,head);
      glass(f,l+.43,r-.43,y+.15,head,0,id+42,floor);
      if (inward<4) patch(amber,f,l+.46,r-.46,sill+.065,head,.036);
      for (const u of [l+.87,(l+r)/2,r-.87]) {
        patch(frame,f,u-.033,u+.033,y+.15,head,.05);
      }

      // A solid slab, recessed rail and coping continue around both ends.
      returns(stone,f,l,r,y,y+.15,0,d);
      patch(frame,f,l,r,y,y+.15,d);
      returns(sand,f,l,r,y+.15,y+.79,0,d,false,false);
      patch(sand,f,l,r,y+.15,y+.79,d);
      returns(iron,f,l,r,y+.79,sill-.091,0,d,false,false);
      let start = l;
      for (let j=1;j<=4;j++) {
        const u = a+(b-a)*j/5;
        patch(iron,f,start,u-.035,y+.79,sill-.091,d);
        patch(frame,f,u-.035,u+.035,y+.79,sill-.091,d);
        start = u+.035;
      }
      patch(iron,f,start,r,y+.79,sill-.091,d);
      returns(frame,f,l,r,sill-.091,sill,0,d,false,false);
      patch(frame,f,l,r,sill-.091,sill,d);
      for (const u of [l,r-.113]) {
        patch(frame,f,u,u+.113,sill,head,d);
        const p = u===l ? l : r;
        frame.quad(f(p,sill),f(p,head),f(p,head,d),f(p,sill,d));
      }
      if (glazed) {
        patch(clear,f,a,b,sill,head,d);
        for (let j=1;j<5;j++) {
          const u = a+(b-a)*j/5;
          patch(frame,f,u-.029,u+.029,sill,head,d+.032);
          frame.quad(f(u-.029,sill,d),f(u-.029,head,d),f(u-.029,head,d+.032),f(u-.029,sill,d+.032));
        }
      }
      if (floor===5) {
        returns(frame,f,l,r,head,top,0,d,false);
        patch(frame,f,l,r,head,head+.079,d);
        patch(frame,f,l,r,top-.081,top,d);
        let edge = l;
        for (let j=0;j<4;j++) {
          const u = l+(r-l)*(j+.5)/4;
          patch(frame,f,edge,u-.132,head+.079,top-.081,d);
          patch(shade,f,u-.132,u+.132,head+.079,top-.081,d);
          edge = u+.132;
        }
        patch(frame,f,edge,r,head+.079,top-.081,d);
      }
    }

    // Condensers below selected bays. A circular intake and a narrow
    // service panel are set against the projecting cabinet.
    function condenser(f: Face,u: number,y: number) {
      const l = u-.416, r = u+.416, d = .38;
      returns(stone,f,l,r,y,y+.51,0,d);
      patch(frame,f,l,r,y,y+.51,d);
      const ring = (i: number,depth=d+.023) => {
        const t = i*Math.PI/5;
        return f(u-.087+.206*Math.cos(t),y+.256+.206*Math.sin(t),depth);
      };
      for (let j=1;j<9;j++) iron.triangle(ring(0),ring(j),ring(j+1));
      for (let j=0;j<10;j++) stone.quad(ring(j,d),ring(j),ring(j+1),ring(j+1,d));
      patch(shade,f,u+.208,u+.342,y+.062,y+.441,d+.014);
      returns(frame,f,u+.208,u+.342,y+.062,y+.441,d,d+.014);
    }

    // Four north stairs face the tree-lined court. Across the south,
    // a pair of balconies flank the centre window of each stair group.
    for (let floor=0;floor<6;floor++) {
      const y = first+floor*pitch;
      for (const [i,u] of units.entries()) {
        const l = u-half, r = u+half, stair = u-2.57;
        oriel(l,u-5.02,floor,5*i);
        balcony(u-5.02,u-1.36,floor,2*i);
        windowBay(south,u-1.36,u+1.36,floor,5*i+2,1.72);
        balcony(u+1.36,u+5.02,floor,2*i+1);
        oriel(u+5.02,r,floor,5*i+4);
        windowBay(north,l,stair-1.55,floor,20+4*i,1.79);
        windowBay(north,stair-1.55,stair+1.55,floor,21+4*i,1.82,.775,floor===0);
        returns(floor ? sand : stone,north,stair-1.55,stair+1.55,y,y+pitch,0,.775,false,false);
        windowBay(north,stair+1.55,u+3.62,floor,22+4*i,1.26);
        windowBay(north,u+3.62,r,floor,23+4*i,2.12);
        if (floor && (floor+3*i)%4!==1) {
          condenser(south,u+(floor%2 ? -6.53 : 6.53),y+.077);
        }
      }
      for (const [i,f] of ends.entries()) {
        windowBay(f,-z,z,floor,38+i,1.51);
        patch(frame,f,-z,z,y+pitch-.066,y+pitch,.029);
        if (floor<5) frame.quad(f(-z,y+pitch),f(z,y+pitch),f(z,y+pitch,.029),f(-z,y+pitch,.029));
      }
    }
    const rx = x+.423, rz = z+1.622;
    const edge = eaves+.284, ridge = edge+2.598, ridgeX = rx-6.52;
    const fascia = (f: Face,span: number,d: number) => {
      patch(frame,f,-span,span,eaves,edge-.091,d);
      patch(iron,f,-span,span,edge-.091,edge,d);
    };
    for (const f of [north,south]) {
      fascia(f,rx,rz-z);
      patch(stone,f,-x,x,-.03,first);
      for (const u of [-2*half,0,2*half]) {
        // A half-round downpipe fits between neighbouring oriel returns.
        for (let i=0;i<6;i++) {
          const point = (j: number,y: number) => f(u+.069*Math.cos(j*Math.PI/6),y,.139*Math.sin(j*Math.PI/6));
          iron.quad(point(i,first),point(i,eaves),point(i+1,eaves),point(i+1,first));
        }
      }
    }
    for (const [i,f] of ends.entries()) {
      fascia(f,rz,rx-x);
      patch(stone,f,-z,z,-.03,first);
      const sign = i ? 1 : -1;
      roof.triangle([sign*rx,edge,-rz],[sign*rx,edge,rz],[sign*ridgeX,ridge,0]);
    }
    frame.quad([-rx,eaves,-rz],[rx,eaves,-rz],[rx,eaves,rz],[-rx,eaves,rz]);
    for (const u of units) {
      const c = u-2.57;
      returns(stone,north,c-1.55,c+1.55,-.03,first,0,.775,false,false);
      patch(stone,north,c-1.55,c+1.55,-.03,first,.775);
      returns(stone,north,c-1.034,c+1.034,-.03,first-.21,.775,1.302);
      patch(stone,north,c-1.034,c+1.034,-.03,first-.21,1.302);
    }

    // Each gable is cut into the roof plane. Its two valleys share
    // actual edges with the main pitch rather than piercing another roof.
    function pitchFace(f: Face,offset: number,wing: number,rise: number) {
      const frac = rise/(ridge-edge), shoulder = rx-(rx-ridgeX)*frac;
      const e = rz-z, d = e-rz*frac, h = edge+rise;
      let left = -rx, upper = -shoulder;
      for (const mid of units) {
        const c = mid+offset, l = c-wing, r = c+wing;
        const summit = f(c,h,e), join = f(c,h,d);
        roof.quad(f(left,edge,e),f(l,edge,e),join,f(upper,h,d));
        roof.triangle(f(l,edge,e),summit,join);
        roof.triangle(f(r,edge,e),join,summit);
        const inner = f(c,h-.168,e);
        sand.triangle(f(l+.38,edge,e),inner,f(r-.38,edge,e));
        for (const sign of [-1,1]) {
          frame.quad(f(c+sign*wing,edge,e),summit,inner,f(c+sign*(wing-.38),edge,e));
        }
        left = r;
        upper = c;
      }
      roof.quad(f(left,edge,e),f(rx,edge,e),f(shoulder,h,d),f(upper,h,d));
      roof.quad(f(-shoulder,h,d),f(shoulder,h,d),f(ridgeX,ridge,-z),f(-ridgeX,ridge,-z));
    }
    pitchFace(north,-2.57,3.64,1.946);
    pitchFace(south,0,1.59,.684);

    // Raised ridge and the dark central expansion flashing, separated at
    // their junction. Both returns meet the slope of the tiled surface.
    for (const s of [-1,1]) {
      const a = s*.167, k = ridge-.167*(ridge-edge)/rz;
      roof.quad([-ridgeX,k,a],[ridgeX,k,a],[ridgeX,ridge+.119,0],[-ridgeX,ridge+.119,0]);
      iron.quad([-.071,k,a],[.071,k,a],[.071,edge+.03,s*rz],[-.071,edge+.03,s*rz]);
      for (const i of [-.071,.071]) iron.triangle([i,k,a],[i,edge+.03,s*rz],[i,edge,s*rz]);
      for (const u of [-ridgeX,ridgeX]) roof.triangle([u,k,a],[u,ridge+.119,0],[u,ridge,0]);
    }
    // The short stacks on the north pitch start at the actual tile
    // elevations. Their horizontal tops sit below the ridge cap.
    const slope = (ridge-edge)/rz;
    for (const u of units) for (const dx of [-2.18,2.18]) {
      const c = u+dx, top = ridge+.029;
      const a = -1.41, b = -.97;
      for (const v of [a,b]) {
        roof.quad([c-.193,ridge+v*slope,v],[c+.193,ridge+v*slope,v],[c+.193,top,v],[c-.193,top,v]);
      }
      for (const x of [c-.193,c+.193]) {
        roof.quad([x,ridge+a*slope,a],[x,ridge+b*slope,b],[x,top,b],[x,top,a]);
      }
      iron.quad([c-.193,top,a],[c-.193,top,b],[c+.193,top,b],[c+.193,top,a]);
    }
    for (const batch of batches) batch.flush();
    const result = group();
    for (const m of result.children as Mesh[]) m.geometry.rotateY(-yaw).translate(0,-.35,0);
    return result;
  },
};
