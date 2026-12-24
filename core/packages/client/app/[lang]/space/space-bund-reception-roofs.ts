import { faceOf, halls, pair, seq, type Hall, type Studio } from './space-bund-reception-kit';

// Three different standing-seam roof sections remain visible from the
// Regent rooms. Clip each seam to its raking hip, including the small
// returns around the inset roof terraces above the former warehouses.
function hip(s:Studio,b:Hall,from:number,to:number,lo:number,hi:number,spacing:number,notch=0) {
  const {beam,quad,m,box,strip,relief}=s;
  for(const side of seq(4)) {
    const {f,width,river}=faceOf(b,side);
    const eave=width/2-from,crown=width/2-to;
    const cut=river?notch:0;
    for(const t of pair) {
      const left=t===-1?-eave:cut, right=t===-1?-cut:eave;
      const leftTop=t===-1?-crown:cut, rightTop=t===-1?-cut:crown;
      quad(f(left,lo,-from),f(right,lo,-from),f(rightTop,hi,-to),f(leftTop,hi,-to),m.roof);
      const n=Math.ceil((eave-cut)/spacing);
      for(const k of seq(n)) {
        const u=cut+(eave-cut)*(k+.5)/n;
        const fraction=Math.min(1,(eave-u)/(eave-crown));
        const a=f(t*u,lo+.042,-from);
        const z=f(t*u,lo+(hi-lo)*fraction+.042,-from-(to-from)*fraction);
        beam(a,z,.047,m.ridge,.056);
      }
      // Form actual folded ridge caps, rather than painted streaks.
      if(t===1)beam(f(eave,lo+.071,-from),f(crown,hi+.071,-to),.163,m.ridge,.17);
      if(cut) {
        const x=t*cut;
        const a=f(x,lo,-from),d=f(x,hi,-to);
        const c=f(x,lo-.051,-to),q=f(x,lo-.051,-from);
        if(t<0)quad(q,a,d,c,m.ridge);
        else quad(c,d,a,q,m.ridge);
        beam(f(x,lo+.063,-from),f(x,hi+.063,-to),.137,m.ridge,.139);
      }
    }
    box(f,0,lo-.056,-from,2*eave+.117,.22,.287,m.ridge);
    box(f,0,hi,-to,2*crown+.12,.155,.189,m.ridge);
    if(cut) {
      const h=hi-lo;
      box(f,0,(hi+lo)/2,-to-.16,2*cut,h,.358,m.ridge);
      strip(f,0,(hi+lo)/2,-to+.03,2*cut-.16,h-.182,m.cold);
      const div=Math.round(cut*1.17);
      for(const k of seq(div+1))relief(f,2*cut*(k/div-.5),(lo+hi)/2,-to+.173,.107,h-.121,.18,m.ridge);
      box(f,0,hi-.209,-to+.239,2*cut-.164,.063,.161,m.light);
      for(const t of pair) {
        box(f,t*(cut-.121),lo+.644,-from-.475,.125,1.34,.128,m.ridge);
        box(f,t*(cut-.122),lo+.421,-from-.699,.144,.857,.303,m.iron);
      }
    }
  }
}

// The standing seam roofs open onto recessed lookouts. The paving sits
// above the masonry cap. Handrail stanchions straddle the lead-lined
// channel running along the brick parapet.
function recess(s:Studio,b:Hall) {
  const {m,box,strip,over,relief}=s;
  const f=faceOf(b,0).f;
  const half=b.width*.249;
  const y=28.187;
  box(f,0,y-.051,-4.967,2*half,.102,8.519,m.plinth);
  box(f,0,y+.026,-4.967,2*half-.476,.053,7.966,m.paving);
  for(const t of pair) {
    box(f,t*(half-.134),y+.047,-5.061,.143,.134,8.273,m.iron);
    box(f,t*(half-.257),y+.081,-4.796,.051,.083,7.328,m.rim);
    box(f,t*(half-.579),y+.464,-8.414,.354,.813,.309,m.ridge);
    box(f,t*(half-.578),y+.85,-8.41,.316,.146,.272,m.milk);
  }
  const count=Math.ceil(half*2/1.744),pitch=2*half/count;
  for(const k of seq(count)) {
    const u=(k+.5-count/2)*pitch;
    strip(f,u,y+.61,-.973,pitch-.038,.858,m.clear);
    box(f,u-pitch/2,y+.563,-.967,.054,1.117,.073,m.ridge);
    box(f,u-pitch/2,y+.16,-.947,.101,.303,.158,m.iron);
    for (const d of [-.114,.114])over(f,u+d*pitch,y+.064,-8.632,.241,.338,m.ridge);
  }
  box(f,0,y+.129,-.942,half*2,.127,.135,m.iron);
  box(f,0,y+1.099,-.955,half*2,.081,.09,m.ridge);
  box(f,0,y+1.139,-.953,half*2,.032,.083,m.bronze);
  box(f,0,y+.124,-.859,half*2,.026,.068,m.light);
  for (const t of pair) {
    const u=t*(half-.742);
    relief(f,u,y+.252,-1.527,.427,.367,.458,m.ridge);
    strip(f,u,y+.367,-1.514,.362,.129,m.milk);
  }
}

function warehouseCrest(s:Studio,b:Hall) {
  const {beam,box,cube,column,m}=s;
  const f=faceOf(b,0).f;
  cube(b.u,27.921,b.v,b.width-1.328,.168,b.depth-1.371,m.ridge);
  // Two large chamfered hips, separated by a raised monitor. The metal
  // decks stop short of the old brick gables facing the water.
  hip(s,b,.886,9.234,28.056,32.184,.768,b.width*.249);
  recess(s,b);
  for(const side of seq(4)) {
    const {f:edge,width}=faceOf(b,side);
    const w=width-18.331;
    box(edge,0,32.527,-9.467,w,.774,.518,m.iron);
    for(const t of [32.368,32.541,32.728])box(edge,0,t,-9.16,w,.065,.11,m.ridge);
  }
  hip(s,b,9.022,18.961,32.929,35.404,.88);
  cube(b.u,35.388,b.v,b.width-37.755,.294,b.depth-37.769,m.roof);
  cube(b.u,35.532,b.v,b.width-37.797,.098,.362,m.ridge);
  // Pairs of short ornamental finials stand proud of the gutters.
  for(const i of [0,2]) {
    const edge=faceOf(b,i).f;
    for(const d of pair) for(const u of [b.width/2-1.697,b.width/2-6.83]) {
      column(edge(d*u,28.83,-.127),.126,.306,m.ridge,.149);
      column(edge(d*u,29.08,-.127),.168,.261,m.ridge,.042);
      column(edge(d*u,29.379,-.127),.036,.44,m.ridge,.011);
    }
  }
  const anchor=f(0,28.19,-1.523);
  column([anchor[0],30.677,anchor[2]],.056,5.03,m.rim,.039);
  column([anchor[0],33.238,anchor[2]],.076,.084,m.rim,.074);
  for(const t of pair)beam(anchor,f(t*.621,28.036,-1.996),.068,m.iron);
}

export function roofs(s:Studio) {
  const {cube,m,box,strip,rail}=s;
  const b=halls[0];
  cube(b.u,31.822,b.v,b.width+.317,.393,b.depth+.361,m.roof);
  for (const k of seq(4)) {
    const {f,width}=faceOf(b,k);
    box(f,0,32.101,-.251,width-.345,.217,.494,m.ridge);
    box(f,0,32.205,-.039,width-.468,.061,.138,m.light);
    const w=width-4.564;
    box(f,0,34.036,-2.543,w,4.164,.337,m.ridge);
    strip(f,0,34.178,-2.353,w-.336,3.791,m.roof);
    const panels=Math.ceil(w/.936);
    for (const i of seq(panels+1))box(f,(i/panels-.5)*w,34.117,-2.309,.057,3.945,.167,m.ridge);
    rail(f,0,32.283,-.487,width-1.042,.748,m.iron,Math.round(width/.99));
    box(f,0,35.99,-2.163,w+.822,.211,.514,m.ridge);
    box(f,0,35.903,-1.917,w+.511,.061,.085,m.rim);
  }
  hip(s,b,1.918,9.771,36.113,38.419,.847);
  hip(s,b,9.743,19.224,38.394,40.043,.866);
  cube(b.u,40.017,b.v,b.width-38.31,.262,b.depth-38.37,m.roof);
  cube(b.u,40.174,b.v,b.width-38.444,.146,.213,m.ridge);
  for(const warehouse of halls.slice(1))warehouseCrest(s,warehouse);
}
