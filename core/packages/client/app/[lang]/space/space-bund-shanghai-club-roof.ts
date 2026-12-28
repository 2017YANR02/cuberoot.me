import { localFace, ribbon, type Face, type Plan } from './space-shanghai-block';
import { arc, pair, pi, rect, seq, shift, street, wing, type Club } from './space-bund-shanghai-club-kit';
import { casement, cut, keyStone, scroll, stoneRail, uplight } from './space-bund-shanghai-club-craft';

const towerZ = -3.727;
const base = 25.618, spring = 29.338;
const depth = 2.164, jamb = 1.393;

function pedestal(k: Club, f: Face) {
  const { m, box, beam } = k;
  for (const s of pair) {
    // Scroll brackets turn up from the outer pediment to the lantern base.
    const path: Plan = [
      [s*1.817,23.571],[s*3.165,23.571],[s*3.165,24.034],
      ...seq(9).map((i): [number,number] => {
        const a=i*pi/16;
        return [s*(3.096-.981*Math.sin(a)),24.177+.994*(1-Math.cos(a))];
      }),[s*1.817,25.171],
    ];
    k.slab(f,path,.273,-.153,m.ivory);
    k.fillet(f,path.slice(3,-1),.334,.118,.086,m.rim);
    scroll(k,f,s*2.807,23.959,.36,.297,s,m.rim);
    beam(f,[s*1.76,24.204,.009],[s*1.76,24.969,.009],.09,m.rim,.053);
  }
  box(f,0,24.212,.019,3.552,.117,.091,m.rim);
  box(f,0,25.002,.015,3.604,.07,.124,m.ivory);
}

function lanternArch(k: Club, f: Face) {
  const { g, m, box, turn, slab, fillet } = k;
  const span = .874;
  const top: Plan = [[-jamb,base],...arc(0,spring,jamb,1.322,14,pi,0),
    [jamb,base],[span,base],...arc(0,spring,span,.93,14),[-span,base]];
  slab(f,top,0,-.334,m.ivory);
  fillet(f,arc(0,spring,1.363,1.328,14),.207,.173,.25,m.rim);
  fillet(f,arc(0,spring,.977,1.057,14),.071,.081,.104,m.ashlar);
  keyStone(k,f,0,spring+.802,.112,.59,.564);
  // The floodlights on the four arch crowns sit proud of the cupola.
  for (const s of pair) box(f,s*.107,30.829,.083,.022,.351,.026,m.iron);
  box(f,0,31.025,.083,.311,.208,.191,m.iron);
  box(f,0,30.943,-.016,.262,.048,.044,m.light);
  for (const s of pair) {
    const x = s*1.127;
    box(f,x,26.134,.031,.524,1.04,.283,m.ivory);
    turn(f,x,.103,[[.185,26.61],[.188,26.739],[.127,26.809],[.109,29.016],
      [.151,29.062],[.171,29.162]],m.rim,8);
    box(f,x,29.183,.109,.417,.136,.413,m.ivory);
    box(f,x,29.289,.121,.527,.104,.429,m.rim);
  }
  stoneRail(k,f,1.774,base,-.035,4,6);
  uplight(k,f,0,base+.019,-.407,.267);
  const r = depth-jamb;
  // The lantern is not a round drum. Concave quadrants join four planar
  // faces between the paired shafts, and the archways remain open.
  const corner = (y: number, offset = 0, scale = 1) => seq(7).map(i => {
    const t = pi*i/12;
    return f(scale*(depth-(r-offset)*Math.cos(t)),y,scale*(depth-(r-offset)*Math.sin(t))-depth);
  });
  ribbon(g,corner(spring),corner(base-.02),m.ivory);
  ribbon(g,corner(base+.19,.089),corner(base,.089),m.rim);
  ribbon(g,corner(base+.206),corner(base+.19,.089),m.ivory);
  ribbon(g,corner(spring+.093,.134),corner(spring-.097,.134),m.rim);
  ribbon(g,corner(spring-.097,.134),corner(spring-.173),m.ivory);
  ribbon(g,corner(spring+.106),corner(spring+.093,.134),m.rim);
  ribbon(g,corner(30.368,0,.722),corner(spring+.094),m.ivory);
  // A second concave return faces the inside of each lantern.
  ribbon(g,corner(base,-.196),corner(spring,-.196),m.reveal);
  ribbon(g,corner(spring,-.196),corner(30.134,-.196,.62),m.reveal);
}

function cupola(k: Club, x: number) {
  const { m, box, turn, round } = k;
  const centre = localFace(x,towerZ,0);
  box(centre,0,23.273,0,5.837,1.607,5.857,m.ashlar);
  box(centre,0,24.447,0,4.796,1.862,4.796,m.ivory);
  box(centre,0,25.284,0,5.046,.229,5.046,m.ivory);
  box(centre,0,25.478,0,5.221,.181,5.221,m.rim);
  box(centre,0,25.59,0,4.873,.075,4.873,m.ivory);
  for (const i of seq(4)) {
    const a = i*pi/2;
    const at = (r: number) => localFace(x-r*Math.sin(a),towerZ+r*Math.cos(a),a);
    pedestal(k,at(2.397));
    lanternArch(k,at(depth));
    uplight(k,at(2.38),1.836,25.622,0,.289);
  }
  // Pale dome and finial, in contrast to the dark slate ridge behind them.
  round(centre,0,0,30.134,30.267,1.956,m.plaster,1.954,24);
  turn(centre,0,0,[[1.47,30.125],[1.727,30.069],[1.809,29.811],[1.89,29.789]],m.marble,24);
  turn(centre,0,0,[[1.863,29.779],[2.037,29.804],[2.167,29.932],
    [2.182,30.081],[2.113,30.164]],m.ivory,24);
  const dome: Plan = seq(9).map(i => {
    const a = i*pi/16;
    return [Math.max(.102,2.147*Math.cos(a)),30.101+1.904*Math.sin(a)];
  });
  turn(centre,0,0,dome,m.ivory,28);
  turn(centre,0,0,[[.232,31.94],[.14,32.117],[.149,32.226],[.283,32.318],
    [.259,32.533],[.084,32.963],[.12,33.102],[.085,33.212]],m.ivory,12);
  round(centre,0,0,33.186,34.293,.027,m.bronze,.021,7);
  k.gem(centre,0,33.233,0,.221,.209,.221,m.gilt);
}

function dormer(k: Club, x: number) {
  const { m, box, skin } = k;
  const f = shift(street,x,-2.428);
  const width = x ? 4.198:2.324;
  const lights = (x ? [-.928,.928]:[0]).map(u=>({x:u,w:1.488,lo:23.24,hi:24.938}));
  skin(f,rect(0,width,22.631,25.213),0,m.iron,lights.map(b=>cut(b)));
  for (const bay of lights) casement(k,f,bay,0,.171,x<0 ? m.pane:m.lit,3,3);
  for (const s of pair) {
    box(f,s*(width/2-.079),23.963,-1.479,.157,2.435,3.209,m.zinc);
    box(f,s*(width/2-.155),24.096,.068,.146,2.193,.153,m.iron);
  }
  box(f,0,25.211,-1.532,width+.226,.175,3.681,m.zinc);
  for (const i of seq(x ? 9:5))
    box(f,width*(i/(x ? 8:4)-.5),25.421,.242,.031,.363,.029,m.iron);
  box(f,0,25.569,.249,width+.089,.031,.038,m.iron);
}

// The original street range has an elevated cross ridge with three dormers.
// The lower rear roof and service openings are estimates inside the existing
// footprint. Neither the courtyard nor the modern room tower is part of it.
export function roof(k: Club) {
  const { m, g, box, skin, plan } = k;
  const ridge = 29.766, ridgeD = 10.886, eave = 22.499, end = 16.292;
  const edge = 18.196, run = 10.694;
  const east: Face = (x,d,z=0) => [x,eave+(d-.756)/(ridgeD-.756)*(ridge-eave)+z,-d];
  const west: Face = (x,d,z=0) => [x,eave+(end-d)/(end-ridgeD)*(ridge-eave)+z,-d];
  const flare = edge-(edge-run)*(6.84-.756)/(ridgeD-.756);
  const face: Plan = [[-11.863,.756],[11.863,.756],[11.863,6.84],[flare,6.84],
    [run,ridgeD],[-run,ridgeD],[-flare,6.84],[-11.863,6.84]];
  skin(east,face,0,m.slate);
  skin(west,[[-run,ridgeD],[run,ridgeD],[edge,end],[-edge,end]],0,m.slate);
  for (const s of pair) {
    const flank: Face = (x,d,z=0) => [x,eave+(edge-s*x)/(edge-run)*(ridge-eave)+z,-d];
    skin(flank,[[s*edge,6.84],[s*flare,6.84],[s*run,ridgeD],[s*edge,end]],0,m.slate);
    const hip = east(s*flare,6.84), peak = east(s*run,ridgeD);
    g.beam(hip,peak,.159,m.zinc);
    g.beam(peak,west(s*edge,end),.159,m.zinc);
    const side = localFace(s*11.863,0,-s*pi/2);
    skin(side,[[s*.756,eave],[s*6.84,eave],[s*6.84,hip[1]]],0,m.slate);
    const fill: Plan = [[11.86*s,22.518],[edge*s,22.518],[flare*s,hip[1]],[11.86*s,hip[1]]];
    skin(street,fill,-6.84,m.slate);
    for(const sign of pair) {
      const gable = sign===1 ? shift(street,s*wing):localFace(s*k.half,towerZ,-s*pi/2);
      const rim: Plan = [[-3.57,22.357],[-2.448,22.357],[0,23.787],[2.448,22.357],[3.57,22.357]];
      ribbon(g,rim.map(([u])=>gable(u*.795,23.958,-1.011)),rim.map(([u,y])=>gable(u,y,-.001)),m.zinc);
    }
    cupola(k,s*wing);
    k.beam(street,[0,26.972,-.346],[s*3.785,23.01,-.333],.035,m.bronze);
  }
  box(street,0,ridge,-ridgeD,2*run+.129,.193,.222,m.zinc);
  for (const x of [-6.116,0,6.116]) dormer(k,x);

  // Glass lanterns along the line of the two-storey hall, then the lower
  // lead flats and a screened service enclosure towards the western lane.
  const centre = (plan[0][0]+plan[1][0])/2;
  box(street,centre,22.564,-35.779,32.441,.14,37.892,m.zinc);
  for (const s of pair) {
    box(street,centre+s*12.923,22.966,-34.308,4.406,.68,31.217,m.return);
    box(street,centre+s*12.923,23.337,-34.308,4.601,.13,31.359,m.zinc);
    for (const z of [-21.332,-35.419,-47.443]) {
      box(street,centre+s*12.923,23.651,z,1.846,.513,1.041,m.zinc);
      box(street,centre+s*12.923,23.949,z,2.204,.114,1.271,m.iron);
    }
  }
  for (const z of [-19.964,-26.213]) {
    box(street,0,23.047,z,7.672,.853,5.526,m.return);
    for (const s of pair) {
      const at = (t:number,d:number) => street(s*(3.874-3.874*t),23.421+.945*t,z+d);
      ribbon(g,[at(0,s*2.835),at(1,s*2.835)],[at(0,-s*2.835),at(1,-s*2.835)],m.pane);
      for (const i of seq(8)) g.beam(at(0,(i-3.5)*.811),at(1,(i-3.5)*.811),.057,m.zinc);
      const gable = localFace(0,z+s*2.835,s<0 ? pi:0);
      skin(gable,[[-3.874,23.421],[3.874,23.421],[0,24.366]],0,m.pane);
      box(gable,0,23.895,0,.067,.948,.059,m.zinc);
      box(gable,0,23.449,-.036,7.784,.113,.142,m.zinc);
    }
    box(street,0,24.356,z,.109,.119,5.767,m.zinc);
  }
  const rear = shift(street,centre,-46.132);
  box(rear,0,23.282,0,13.561,1.363,7.682,m.return);
  box(rear,0,24.001,0,13.748,.177,7.82,m.zinc);
  for (const x of [-4.831,0,4.831]) {
    box(rear,x,24.36,-1.004,3.13,.611,3.181,m.zinc);
    box(rear,x,24.677,-1.004,2.997,.041,2.847,m.iron);
    for (const i of seq(9)) box(rear,x,24.705,-1.004+(i-4)*.307,2.924,.037,.094,m.bronze);
  }
}
