import { type Plan } from './space-shanghai-block';
import { arc, half, pair, range, rect, street as f, type Kit } from './space-bund-rock-museum-kit';
import { portal } from './space-bund-rock-museum-portal';
import { stoneCarvings } from './space-bund-rock-museum-carving';

// Dark folded metal and paired geometric scrolls occupy the floor depths.
// Slender sidelights have the fluting only. The floor register varies with
// the old lecture hall, library and museum storeys (DCA west elevation).
function spandrel(k: Kit, x:number, w:number, lo:number, hi:number) {
  const {box,line,band,m}=k;
  const h=hi-lo, cy=(hi+lo)/2;
  box(f,x,cy,-.741,w+.015,h,.119,m.black);
  const central=x===0;
  for(const s of pair) {
    const count=central?9:4;
    for (const j of range(count)) {
      const u=(central?.189:0)+(j+.5)*(w/2-(central?.189:0))/count;
      box(f,x+s*u,cy,-.678,.043,h-.051,.037,m.zinc);
    }
    box(f,x,cy+s*(h/2-.027),-.673,w,.048,.095,m.black);
  }
  if (!central) return;
  for(const s of pair) {
    box(f,s*.146,cy,-.663,.021,h-.093,.031,m.zinc);
    const motif:Plan = [
      [-.101,.442],[.017,.442],[.017,.347],[.111,.347],[.111,.252],
      [-.036,.252],[-.036,.163],[.062,.163],[.062,.086],[.116,.086],
    ];
    line(f,motif.map(([u,v])=>[u*s,cy+s*h*v]),-.664,.027,.026,m.zinc);
    line(f,[[s*-.093,cy+s*h*.296],[s*-.066,cy+s*h*.296],
      [s*-.066,cy+s*h*.12],[s*-.104,cy+s*h*.12]],-.657,.022,.021,m.zinc);
    band(f,0,cy,-.665,.039,.025,.032,s>0?0:Math.PI,s>0?3.139:6.28,10,m.zinc);
  }
}

function windowStrip(k: Kit, x:number, w:number) {
  const {box,sheet,cut,band,line,m}=k;
  const centre=x===0;
  for (const s of pair) box(f,x+s*(w/2-.01),12.685,-.736,.039,16.337,.083,m.black);
  for (const [lo,hi] of [[4.525,8.619],[10.79,13.189],[15.059,17.454],[19.343,20.79]]) {
    const cy=(hi+lo)/2, h=hi-lo;
    sheet(f,x,cy,-.761,w-.012,h+.006,m.glass);
    for(const y of [lo+.018,hi-.018]) box(f,x,y,-.734,w-.021,.039,.055,m.black);
    if (centre) for (const s of pair) {
      box(f,s*.181,cy,-.719,.028,h,.063,m.black);
      if (lo<19) {
        for (const y of [hi-.63,lo+(lo<5?1.98:.632)]) box(f,.464*s,y,-.728,.554,.022,.048,m.black);
      }
    }
    if (!centre) {
      if (lo<19) for (const y of [hi-.629,lo+(lo<5?1.98:.629)]) box(f,x,y,-.728,w-.04,.023,.048,m.black);
    }
    if(lo<5 && centre) {
      box(f,0,6.508,-.721,1.47,.048,.09,m.black);
      box(f,0,5.504,-.694,.046,1.951,.088,m.black);
      for(const sign of pair) box(f,.074*sign,5.565,-.626,.023,.326,.07,m.brass);
    }
  }
  for(const [lo,hi] of [[9.995,10.791],[13.192,15.057],[17.456,19.345]]) spandrel(k,x,w,lo,hi);
  if (!centre) {
    for(const i of range(8)) box(f,x+.073*(i-3.5),20.961,-.515,.062,.262,.052,m.biscuit);
    return;
  }
  // A second, shallow recess follows the curve above the radial bricks.
  // A true semi-circular glazing cut keeps the fanlight clear of masonry.
  cut(f,arc(0,20.789,.748,0,Math.PI,28),-.765,.006,m.glass);
  band(f,0,20.789,-.764,.705,.045,.056,0,Math.PI,24,m.black);
  band(f,0,20.789,-.74,.148,.028,.056,0,Math.PI,13,m.black);
  for(const s of pair) line(f,[[.098*s,20.912],[.439*s,21.363]],-.742,.029,.046,m.black);
  for(const i of range(39)) {
    const a=i*Math.PI/39+.004;
    band(f,0,20.789,-.631,.746,.351,.069,a,a+.0725,2,i%4===0?m.trim:m.biscuit);
  }
}

function centreWall(k: Kit) {
  const {cut,box,m}=k;
  const recess = (r:number):Plan => [[-r,4.511],[r,4.511],...arc(0,20.789,r,0,Math.PI,28)];
  const sidelights=[rect(-2.327,4.524,-1.721,20.823),rect(1.721,4.524,2.327,20.823)];
  const glazed:Plan=recess(.747).map(([x,y])=>[x,y<5?4.536:y]);
  cut(f,rect(-2.797,4.477,2.797,24.591),-1.235,.763,m.brick,
    [...sidelights,recess(1.374)]);
  cut(f,recess(1.388),-1.081,.496,m.brick,[glazed]);
  k.lining(f,rect(-2.8,4.48,2.8,21.923),-1.247,[...sidelights,glazed]);
  box(f,0,9.307,-.912,4.669,1.379,.276,m.plaster);
  for(const [low,high] of [[4.514,8.622],[10.79,13.189],[15.059,17.454],[19.343,20.79]]) {
    for(const [x,w] of [[-2.024,.606],[0,1.493],[2.024,.606]]) {
      box(f,x,low-.0395,-1.008,w+.043,.076,.522,m.plaster);
      if(x!==0 || high<20) box(f,x,high+.041,-1.009,w+.032,.083,.518,m.plaster);
    }
  }
  for(const s of pair) {
    box(f,1.39*s,12.668,-.487,.041,16.29,.058,m.biscuit);
    windowStrip(k,s*2.024,.604);
  }
  windowStrip(k,0,1.489);
}

function shoulder(k: Kit, s:number) {
  const {box,cut,cyl,g,m} = k;
  const x=4.467*s;
  const [a,b]=s<0?[-half,-2.718]:[2.718,half];
  const upper:Plan=[[a,5.541],[x-.309,5.541],[x-.309,18.499],[x+.309,18.499],
    [x+.309,5.541],[b,5.541],[b,21.978],[a,21.978]];
  // The upward-facing bracket shields the lower wall. Split at its sill
  // and let only the sides of the vertical recess pick up the grazing light.
  cut(f,rect(a,4.478,b,5.541),-1.213,1.213,m.brick);
  cut(f,upper,-1.213,1.213,m.brick,[rect(x-.308,19.249,x+.308,20.872)],
    {x,y:3.256,across:1.143,rise:-.472});
  cut(f,rect(x-.315,5.523,x+.315,18.516),-.277,.163,m.brick,[],
    {x,y:4.681,across:.816,rise:-.391});
  box(f,x,20.061,-.255,.633,1.643,.044,m.sky);
  for(const y of [19.284,20.852]) box(f,x,y,-.20,.617,.047,.088,m.black);
  for(const side of pair) box(f,x+.291*side,20.073,-.221,.041,1.611,.061,m.black);
  // The two long blind recesses terminate in slightly different soldier
  // courses. Their uplights sit on small brackets at the base.
  for(const i of range(8)) {
    box(f,x+(i-3.5)*.078,20.997,.006,.067,.251,.029,m.biscuit);
    if(s>0) box(f,x+(i-3.5)*.076,18.858,.025,.061,.705,.082,m.biscuit);
  }
  box(f,x,5.621,-.063,.227,.129,.132,m.zinc);
  g.beam(f(x,5.594,-.071),f(x,5.666,.186),.066,m.zinc,.066,true);
  g.beam(f(x,5.632,.184),f(x,5.828,.132),.133,m.black,.133,true);
  cyl(f(x,5.813,.133),.081,.043,m.zinc,.089);
  g.beam(f(x,5.82,.134),f(x,5.852,.125),.149,m.light,.149,true);
}

export function westElevation(k: Kit) {
  portal(k);
  for (const s of pair) shoulder(k,s);
  centreWall(k);
  stoneCarvings(k);
}
