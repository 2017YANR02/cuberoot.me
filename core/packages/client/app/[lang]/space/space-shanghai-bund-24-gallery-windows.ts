import { hands, type Mat, type WindowKit } from './space-shanghai-bund-24-gallery-kit';

// A double layer within the depth of the original metalwork. The old
// shadow glass remains behind it. Only the two lower rows of lights, where
// actual hanging curtains can be seen in both 2022 and 2025, have cloth.
function pleats(k:WindowKit,x:number,y:number,z:number,w:number,h:number,
  hand:number,draw:number,mat:Mat,seed:number) {
  const flutes=Math.max(3,Math.ceil(draw*w/.33));
  const n=flutes*8;
  const bottom=y-h/2, outer=x+hand*w/2;
  const sample=(i:number,t:number,offset:number) => {
    const u=i/n;
    const bell=Math.sin(t*Math.PI);
    const phase=u*flutes*2*Math.PI+seed*.56+t*.18+.25*Math.sin(t*3.5+u*6+seed);
    const fullness=1+.024*(1-t)-.106*bell*(.31+seed%3*.18);
    const breadth=draw*.5*w*fullness;
    const ripple=.5*Math.cos(phase)+.116*Math.cos(2*phase+.74);
    const foot=.018*Math.sin(phase+.272)*Math.pow(1-t,5);
    const fold=.024*ripple+.006*bell*Math.sin(3.23*u+seed);
    return {p:k.f(outer-hand*breadth*u,bottom+t*h+foot,z+.028+fold+offset),
      u:.837+.124*ripple-.119*Math.pow(1-u,4)-.111*t*t,
      v:.045+.16*(.5+.5*Math.cos(seed*2.17))*(.524+ripple*.6)};
  };
  const sheet=(rows:number[],material:Mat,offset=0) => {
    const position:number[]=[],uv:number[]=[],index:number[]=[];
    for(const [j,t] of rows.entries()) for(let i=0;i<=n;i++) {
      const v=sample(i,t,offset);
      position.push(...v.p);uv.push(v.u,v.v);
      if(!i||!j) continue;
      const a=j*(n+1)+i,b=a-1,c=a-n-1,d=c-1;
      if(hand>0)index.push(d,b,c,b,a,c);
      else index.push(d,c,b,b,c,a);
    }
    k.cloth(position,uv,index,material);
  };
  const lo=.066/h,hi=1-.087/h;
  sheet([0,lo],k.m.hem);
  sheet([lo,.283,.512,.747,hi],mat);
  sheet([hi,1],k.m.hem);
}

function keeper(k:WindowKit,x:number,y:number,z:number,s:number) {
  const {m,box,medal,bar,tube,bead}=k;
  box(x,y,z,.043,.211,.022,m.patina);
  box(x,y,z+.011,.035,.151,.011,m.frame);
  for(const t of hands) {
    medal(x,y+t*.083,z+.013,.008,.008,.008,m.bright,8);
    bar([x-.003,y+t*.083-.003,z+.017],[x+.003,y+t*.083+.003,z+.017],.0021,m.iron);
  }
  medal(x,y+.012,z+.026,.027,.027,.032,m.brass,12);
  medal(x,y+.012,z+.047,.018,.018,.019,m.bright,10);
  tube([x,y+.012,z+.05],[x+s*.037,y,z+.068],.019,m.brass);
  tube([x+s*.034,y+.001,z+.068],[x+s*.13,y+.018,z+.072],.023,m.brass);
  bead(x+s*.137,y+.019,z+.072,.022,.014,.014,m.bright,8);
}

function hinge(k:WindowKit,x:number,y:number,z:number,hand:number) {
  const {box,m,medal,lathe}=k;
  box(x,y,z,.084,.118,.014,m.patina);
  box(x+hand*.021,y,z+.007,.032,.111,.009,m.frame);
  for(const t of hands) medal(x-hand*.022,y+.036*t,z+.009,.0065,.0065,.006,m.brass,8);
  lathe(x,z+.021,[[.002,y-.076],[.013,y-.071],[.013,y-.064],[.015,y-.057],
    [.015,y-.003],[.012,y],[.015,y+.003],[.015,y+.052],[.012,y+.054],
    [.015,y+.059],[.015,y+.066],[.005,y+.071]],m.patina,8);
  box(x,y+.055,z+.021,.029,.005,.028,m.bright);
}

// The 2025 photograph distinguishes the divided fanlights of the centre
// windows from the circular iron tracery of the two oriels. Their original
// sash bars remain exposed above the new, thin external lights.
export function riverSash(k:WindowKit,x:number,oriel:boolean,seed:number) {
  const {m,pane,box,rim}=k;
  const low=oriel?8.967:8.971, high=oriel?11.726:12.915;
  const bar=oriel?high:11.41;
  const h=high-low, y=(low+high)/2, w=oriel?1.441:1.847;
  const z=oriel?.548:-2.121;
  const draw=oriel?[.81,.53]:seed===1?[.96,.97]:seed===2?[.72,.58]:[.69,.823];
  const hue=oriel?m.umber:seed===0?m.umber:m.ivory;
  for (const [i,s] of hands.entries()) {
    pleats(k,x,y,z,w-.019,h-.042,s,draw[i],hue,seed*2+i);
    const panelH=bar-low-.037;
    const px=x+s*(w*.25+.016);
    const lite=(y:number,h:number) => {
      pane(px,y,z+.057,w/2-.045,h,m.screen);
      rim(px,y,z+.054,w/2-.023,h+.025,.016,.011,m.seal);
      rim(px,y,z+.061,w/2-.042,h+.008,.009,.008,m.patina);
    };
    lite(low+panelH/2,panelH);
    if(!oriel) lite((bar+.043+high)/2,high-bar-.043);
    for(const t of hands) hinge(k,x+s*(w/2+.011),low+.354+(panelH-.719)*(t+1)/2,z+.077,s);
    box(x+s*(w/2+.024),y,z+.067,.039,h+.128,.045,m.frame);
    box(x+s*(w/2+.033),y,z+.097,.013,h+.096,.014,m.patina);
  }
  box(x,y,z+.073,.022,h,.017,m.patina);
  keeper(k,x,low+1.207,z+.096,x<0?-1:1);
  if(!oriel) {
    box(x,bar,z+.083,w+.096,.015,.022,m.patina);
    box(x,high+.032,z+.056,w+.086,.061,.057,m.frame);
  }
  box(x,low-.029,z+.093,w+.054,.056,.134,m.frame);
  box(x,low-.012,z+.167,w+.065,.022,.019,m.patina);
  for(const s of hands) pane(x+w*.333*s,low-.034,z+.162,.092,.009,m.iron);
}

// The top apertures have two mullions in the existing shell. Seat each
// light in its own graphite rebate without replacing those dark panes.
export function upperSash(k:WindowKit,x:number) {
  const {m,box,rim,pane}=k;
  const base=29.507,head=31.287, y=(base+head)/2,h=head-base;
  for(const [a,b] of [[-1.709,-.651],[-.573,.573],[.651,1.709]]) {
    const u=x+(a+b)/2,w=b-a;
    rim(u,y,-2.397,w+.017,h+.013,.042,.071,m.frame);
    rim(u,y,-2.374,w-.055,h-.048,.019,.017,m.seal);
    rim(u,y,-2.358,w-.079,h-.069,.011,.015,m.patina);
    for(const s of hands) {
      pane(u+w*.342*s,base+.021,-2.323,.072,.009,m.seal);
      box(u+w*.342*s,base+.015,-2.319,.081,.008,.014,m.patina);
    }
    if(a<0 && b>0) {
      keeper(k,u+.545,base+.945,-2.317,-1);
      for(const t of hands) hinge(k,u-.557,y+t*.586,-2.319,-1);
    }
  }
  box(x,base-.023,-2.307,3.489,.084,.193,m.patina);
  box(x,base+.021,-2.234,3.484,.013,.064,m.frame);
  box(x,head+.014,-2.342,3.492,.053,.098,m.patina);
  for(const s of hands) {
    box(x+s*1.719,y,-2.339,.045,h+.065,.124,m.iron);
    box(x+s*1.724,y,-2.264,.037,h+.062,.035,m.patina);
    box(x+s*.612,y,-2.321,.019,h+.021,.023,m.patina);
  }
}
