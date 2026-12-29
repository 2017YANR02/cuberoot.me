import { DoubleSide, ShapeGeometry, type Material, type Mesh } from 'three';
import { between, block, length, localFace, sides, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { shanghaiShape } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Qiantan 07-02 A-1. The signed plan gives 10F, H=49.95 and h=45.45.
// The map's 32 m is a storey-based fallback. The entrance is on the south.
// https://www.pudong.gov.cn/zwgk/14523.gkml_ywl_gsxx_sjfags/2024/150/327367.html
// A-1 is at far left in the second aerial of the neighbouring complex:
// https://www.kpf.com/project/origin-new-bund
const way = 1332570994;
const lobby = 6.75, roof = 45.45, height = 49.95;
const glassTop = height-.68, sill = .12;

function pane(m: Members, f: Face, l: number, r: number, b: number, t: number, d=0) {
  m.quad(f(r,b,d),f(r,t,d),f(l,t,d),f(l,b,d),r,b,l,t);
}

// The back is flush with the glass. Omit the ends where a mullion
// terminates directly against the sill and soffit.
function blade(m: Members, edge: Members, f: Face, u: number, b: number, t: number,
  depth: number, width: number, root=0, caps: 'both'|'lower'|'upper'|'none'='both') {
  const l = u-width/2, r = u+width/2, d = root+depth;
  const bevel = Math.min(.024,width*.19);
  for (const side of [-1,1]) {
    const x = u+side*width/2, outer = x-side*bevel;
    m.quad(f(x,b,root),f(x,t,root),f(outer,t,d),f(outer,b,d));
  }
  pane(edge,f,l+bevel,r-bevel,b,t,d);
  for (const y of [b,t]) {
    if (caps!=='both' && caps!==(y===b?'lower':'upper')) continue;
    m.quad(f(l,y,root),f(l+bevel,y,d),f(r-bevel,y,d),f(r,y,root));
  }
}

function rail(m: Members, f: Face, l: number, r: number, b: number, t: number,
  root: number, d: number, underside=true) {
  pane(m,f,l,r,b,t,d);
  m.quad(f(l,t,root),f(l,t,d),f(r,t,d),f(r,t,root));
  if (underside) m.quad(f(l,b,root),f(r,b,root),f(r,b,d),f(l,b,d));
  for (const u of [l,r]) m.quad(f(u,b,root),f(u,t,root),f(u,t,d),f(u,b,d));
}

export const bankO05: ShanghaiSite = {
  key: 'bankO05',
  ways: [way],
  build(lots, material) {
    const [nw,ne,se,sw] = lots.get('way/'+way)!.points;
    const origin = between(between(nw,se,.5),between(ne,sw,.5),.5);
    const yaw = Math.atan2(ne[1]-nw[1]+se[1]-sw[1],ne[0]-nw[0]+se[0]-sw[0]);
    const x = (length(nw,ne)+length(sw,se))/4-.43;
    const z = (length(ne,se)+length(nw,sw))/4-.43;
    const {g,group,finish} = block('Qiantan Shang A1',origin,lots,material);
    const batch: Members[] = [];
    function surface(m: Material) {
      m.side = DoubleSide;
      const faces = new Members(g,m);
      batch.push(faces);
      return faces;
    }
    const silver = surface(exteriorFinish(finish('Anodised fin tips',0xd2dde3,.61,.31,.53),'aluminium'));
    const edge = surface(finish('Folded aluminium cheeks',0x899ead,.54,.33,.164));
    const metal = surface(finish('Recessed transoms',0x263542,.48,.37,.075));
    const floor = surface(exteriorFinish(finish('Flamed granite',0x979993,.075,.69,.12),'terrace'));
    const blue = surface(curtain(finish('Smoked office glass',0x394f64,.42,.23,.016),'laminate'));
    const grey = surface(curtain(finish('Silvered office glass',0x556b7b,.39,.21,.018),'laminate'));
    const clear = surface(architecturalGlass(finish('Outer skin',0xa6c5cf,.21,.17,.006)));
    const bronze = surface(finish('Lobby wall and ceiling',0x957357,.39,.48,.306));
    const warm = surface(finish('Warm interior light',0xffd197,.04,.36,1.29));
    const cool = surface(finish('Cool office light',0xd2e5ff,.08,.34,1.15));
    const axes = [
      { f:localFace(0,-z,Math.PI), half:x, n:30 },
      { f:localFace(x,0,-Math.PI/2), half:z, n:27 },
      { f:localFace(0,z,0), half:x, n:30 },
      { f:localFace(-x,0,Math.PI/2), half:z, n:27 },
    ];
    type Elevation = typeof axes[number];
    const deck = (m: Members, y: number, a: number, b: number) =>
      m.quad([-a,y,-b],[-a,y,b],[a,y,b],[a,y,-b],-a,-b,a,b);

    // The tall ground floor steps back from the upper glass on all four
    // fronts. The north shelter and south portal are two separate recesses.
    const setback = 1.38, interior = 4.12;
    function hall({f,half,n}: Elevation, side: number) {
      const span = half-setback, back = half-interior, high = lobby-.42;
      const portal = side===2 ? -3.8 : 0;
      const gap = side===2 ? 3.42 : side===0 ? 2.15 : 0;
      const runs = gap ? [[-span,portal-gap],[portal+gap,span]] : [[-span,span]];
      // Lit wall panels are behind the storefront, with dark bays between.
      const panels = Math.round(back/1.3);
      for (let i=0; i<panels; i++) {
        const a = back*(2*i/panels-1), b = back*(2*(i+1)/panels-1);
        const light = (i+side*3)%5<3 ? warm : bronze;
        pane(bronze,f,a,b,sill,.76,-interior);
        pane(light,f,a,b,.76,high-1.22,-interior);
        pane(bronze,f,a,b,high-1.22,high,-interior);
        blade(metal,edge,f,a+.055,sill,high,.056,.073,-interior,'none');
      }
      for (const [l,r] of runs) {
        const bays = Math.ceil((r-l)/(2*half/n));
        pane(clear,f,l,r,sill,high,-setback);
        for (let j=0;j<bays;j++) {
          const a = l+(r-l)*j/bays, b = l+(r-l)*(j+1)/bays;
          blade(metal,edge,f,a+.057,sill,high,.165,.101,-setback,'none');
          rail(edge,f,a+.12,b-.018,3.38,3.465,-setback,-setback+.064);
          rail(metal,f,a+.12,b-.018,sill,.276,-setback,-setback+.08,false);
        }
      }
      if (!gap) return;
      const l = portal-gap, r = portal+gap, inward = -setback-1.26;
      const doorTop = 3.57;
      for (const u of [l,r]) {
        bronze.quad(f(u,sill,-setback),f(u,sill,inward),f(u,doorTop,inward),f(u,doorTop,-setback));
      }
      pane(clear,f,l,r,sill,doorTop,inward);
      pane(clear,f,l,r,doorTop,high,-setback);
      for (let i=0; i<=4; i++) {
        const u = l+.047+(r-l-.094)*i/4;
        blade(edge,silver,f,u,sill,doorTop,.115,.072,inward,'none');
      }
      for (const u of [portal-.2,portal+.2]) blade(silver,silver,f,u,.87,1.84,.147,.041,inward);
      // The roof of the vestibule continues out as a shallow glazed visor.
      const nose = .265;
      clear.quad(f(l,doorTop,inward),f(l,doorTop,nose),f(r,doorTop,nose),f(r,doorTop,inward));
      pane(silver,f,l,r,doorTop-.19,doorTop,nose);
      for (let i=0;i<=6;i++) {
        const u = l+(r-l)*i/6;
        edge.quad(f(u,doorTop-.19,-setback),f(u,doorTop,-setback),f(u,doorTop,nose),f(u,doorTop-.19,nose));
      }
      rail(warm,f,l+.05,r-.05,doorTop-.133,doorTop-.084,nose,nose+.012);
    }

    // Each office has a separate inner window, shadow gap and clear
    // weather skin. UV cells stay one per pane and storey so the shared
    // curtain shader filters the lights correctly across the river.
    function office({f,half,n}: Elevation, side: number, storey: number) {
      const pitch = (roof-lobby)/9;
      const low = lobby+pitch*storey, high = lobby+pitch*(storey+1);
      const base = low+.61, top = high-.276, reveal = .91;
      const bay = half*2/n;
      const cut = (j: number) => Math.max(-half+reveal,Math.min(half-reveal,-half+j*bay));
      pane(metal,f,-half,half,low,base);
      pane(clear,f,-half,half,base,top);
      pane(metal,f,-half,half,top,high);
      for (const y of [base,top]) {
        edge.quad(f(-half,y),f(half,y),f(cut(n),y,-reveal),f(cut(0),y,-reveal));
      }
      // Vary the number of occupied adjacent bays by floor. Short lights
      // belong to one run behind the skin, never to the external fins.
      for (let j=0; j<n; j++) {
        const a = cut(j), b = cut(j+1);
        const zone = Math.floor((j+(storey%3))/4);
        const seed = (zone*17+side*7+storey*11+zone*storey*4+zone*zone*5)%29;
        const ink = (seed<14 || (j+side)%11===2) ? grey : blue;
        const u = j+side*32, v = storey+1;
        ink.quad(f(b,base,-reveal),f(b,top,-reveal),f(a,top,-reveal),f(a,base,-reveal),
          u+1,v+.096,u,v+.934);
        if (j && j%3===0) {
          edge.quad(f(a,base,-reveal),f(a,base),f(a,top),f(a,top,-reveal));
        }
        if (seed<(storey<7?14:7) && j!==0 && j!==n-1) {
          const lamp = seed%5<2 ? warm : cool;
          const line = top-.264-(seed%3)*.096;
          const l = a+.104, r = b-.104;
          pane(lamp,f,l,r,line,top,-.44);
          lamp.quad(f(l,line,-.44),f(l,line,-.79),f(r,line,-.79),f(r,line,-.44));
          for (const u of [l,r]) {
            metal.quad(f(u,line,-.44),f(u,top,-.44),f(u,top,-.79),f(u,line,-.79));
          }
        }
        if (seed>23 && j!==0 && j!==n-1) {
          pane(edge,f,a+.045,b-.045,top-.62-.22*(seed-24),top,-.744);
        }
      }
    }

    function fins({f,half,n}: Elevation, side: number) {
      // In KPF's river photograph only the western part of the north
      // screen ends below the crown. The west face keeps its full fins.
      const at = (j: number) => (half-.089)*(2*j/n-1);
      const shoulder = roof-3*(roof-lobby)/9;
      if (side===0) rail(silver,f,at(8)-.086,at(n)+.086,shoulder,shoulder+.144,0,.391);
      for (let j=0;j<=n;j++) {
        const u = at(j);
        const cut = side===0 && j>=8;
        const end = cut ? shoulder : glassTop;
        const wide = (j+side)%5===0;
        blade(edge,silver,f,u,lobby-.34,end,wide?.391:.312,wide?.172:.132,0,cut?'lower':'both');
        if (cut) blade(metal,edge,f,u,end+.144,glassTop,.058,.046,0,'upper');
        // Short paired clips sit in the shadow of each horizontal joint.
        if (j===0 || j===n) continue;
        const dx = wide?.086:.066;
        for (let floor=1; floor<9; floor++) {
          const y = lobby+(roof-lobby)*floor/9;
          if (y>end-.12) break;
          const l = u+dx+.008, r = at(j+1)-.098;
          edge.quad(f(l,y+.035),f(l,y+.035,.102),f(r,y+.035,.102),f(r,y+.035));
          pane(edge,f,l,r,y-.043,y+.035,.102);
        }
      }
    }

    deck(floor,sill,x+.351,z+.351);
    deck(metal,lobby-.42,x,z);
    for (const [side,axis] of axes.entries()) {
      const {f,half} = axis;
      pane(floor,f,-half-.351,half+.351,-.03,sill,.351);
      hall(axis,side);
      pane(metal,f,-half,half,lobby-.42,lobby);
      for (let i=0;i<9;i++) office(axis,side,i);
      fins(axis,side);
      // A dark parapet behind the last run of mullions. A single
      // continuous silver coping catches the river light at the top.
      pane(metal,f,-half,half,roof,roof+.38);
      pane(edge,f,-half,half,roof+.38,glassTop-.414);
      pane(metal,f,-half,half,glassTop-.414,glassTop-.185);
      pane(silver,f,-half,half,glassTop-.185,glassTop);
      pane(edge,f,-half+.165,half-.165,roof,glassTop,-.165);
      silver.quad(f(-half,glassTop),f(half,glassTop),f(half-.165,glassTop,-.165),f(-half+.165,glassTop,-.165));
    }
    deck(floor,roof,x-.165,z-.165);

    // Trace the two offset equipment wells from the planning sheet.
    // Coordinates are fractions of the 288 by 252 drawing rectangle.
    const plan = (points: Plan) => points.map(([u,v]):Point=>[x*(u/144-1),z*(v/126-1)]);
    const west = plan([[84,139],[127,139],[127,123],[133,123],[133,83],[164,83],[164,126],[147,126],[147,182],[84,182]]);
    const east = plan([[167,69],[224,69],[224,91],[212,91],[212,102],[224,102],[224,131],[211,131],[211,173],[188,173],[188,182],[167,182],[167,123],[185,123],[185,95],[167,95]]);
    for (const [i,well] of [west,east].entries()) {
      const top = height-i*.44;
      wall(g,well,roof,top-.204,edge.material);
      wall(g,well,top-.204,top,silver.material);
      const cover = new ShapeGeometry(shanghaiShape({points:well}));
      g.add(cover.rotateX(-Math.PI/2),floor.material,[0,top,0]);
      sides(well,(a,b,j,width)=>{
        if (width<2 || j%2) return;
        const f = localFace(...between(a,b,.5),Math.atan2(a[1]-b[1],a[0]-b[0]));
        for (let n=0;n<10;n++) {
          const y = top-.42-n*.231;
          const d = width*.43;
          metal.quad(f(-d,y),f(d,y),f(d,y-.122,.104),f(-d,y-.122,.104));
        }
      });
    }
    for (const part of batch) part.flush();
    const result = group();
    // block() supplies -0.65. Set the surveyed street to world -1 m.
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(-yaw).translate(0,-.35,0);
    return result;
  },
};
