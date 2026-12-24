import * as THREE from 'three';
import labels from './space-shanghai-inscriptions.json';
import { onFace, type Face, type Point } from './space-shanghai-block';
import { cell, hall, pair, seq, shift, type MuseumKit } from './space-bund-astor-kit';
import { sconces } from './space-bund-astor-crystal';

// Each case has a shallow return, a cove light, floating archive sheets
// and one of the two smaller plinths seen in the 2026 exhibition.
function casework(k:MuseumKit,f:Face,width:number,id:number) {
  const {m,box,print,disc,spark}=k;
  const w=width, inside=w-.191;
  for(const s of pair) {
    box(f,s*(w/2-.055),1.452,.307,.109,2.768,.614,m.wood,1,7);
    box(f,s*(w/2-.107),1.453,.585,.024,2.437,.041,m.gilt);
    box(f,s*(w/2-.038),1.532,.626,.029,2.505,.026,m.oak);
  }
  box(f,0,1.444,.063,inside,2.416,.084,m.card,5,7);
  box(f,0,.156,.314,w,.308,.639,m.wood,3);
  box(f,0,.045,.345,w+.061,.089,.684,m.oak);
  box(f,0,2.771,.314,w,.252,.651,m.wood);
  box(f,0,2.917,.347,w+.079,.061,.704,m.oak);
  box(f,0,.324,.327,inside,.031,.548,m.card);
  box(f,0,2.617,.337,inside,.041,.508,m.card);
  box(f,0,2.57,.573,inside,.03,.052,m.light);
  for(const i of [-2,-1,0,1,2])disc(f,i*.087,.179+.021*Math.cos(i*2),.635,.095,.054,.018,m.gilt,6);
  spark(f(0,2.24,.499),.967);
  spark(f(0,1.082,.526),.779);
  // Layer the circular motifs in alternate corners. All the printing is
  // drawn locally. No photograph or copyrighted display board is used.
  const tones=[m.yellow,m.blue,m.red,m.oak];
  for(const j of [0,1]) {
    const side=(id%2?-1:1)*(j?-1:1);
    const r=j?.273:.491;
    const wedge:Point[]=seq(12).map(n=>{
      const a=.5*Math.PI*n/11;
      return [side*(inside/2-.037-r*Math.cos(a)),j?2.564-r*Math.sin(a):.355+r*Math.sin(a)];
    });
    wedge.push([side*(inside/2-.037),j?2.564:.355]);
    k.section(f,wedge,.111,.017,tones[(id+j)%4]);
  }
  const header=id%3!==0;
  if(header) {
    const c=id%2?1:-1;
    for(const j of seq(4)) {
      const y=2.411-j*.038;
      print(f,c*(-.116+j*.034),y,.132,.755+j*.062,.018,j?m.ink:m.bronze);
    }
  }
  const rows=header?3:4;
  for(const i of seq(rows*3)) {
    const row=Math.floor(i/3),col=i%3;
    if((id+row*2+col*3)%7===1)continue;
    const x=(col-1)*inside*.308,y=(header?2.012:2.291)-row*.409+.029*Math.sin((i+3)*id);
    const stock=(i*3+id)%4;
    const w=inside*(stock?.258:.193),h=stock?.214:.306;
    const z=.179+(i*3+id)%5*.031;
    box(f,x,y,z,w+.038,h+.046,.027,stock===2?m.dark:m.ivory);
    print(f,x,y,z+.016,w,h,stock===1?m.blue:m.white);
    print(f,x,y+h*.34,z+.02,w*.76,h*.091,stock===1?m.white:m.ink);
    // Simplified city silhouettes, bond coupons, share ledgers and seal.
    if(stock===1 || stock===2) {
      for(const n of seq(7)) {
        const tower=.021+.084*(.49+.48*Math.sin(id*4.91+n*2.1));
        print(f,x+(n-3)*w*.12,y-h*.346+tower/2,z+.022,w*.094,tower,stock===1?m.ivory:m.ink);
      }
    } else {
      for(const n of seq(5))print(f,x-.036,y+h*(.119-.094*n),z+.022,w*(.481+.037*n),.008,m.ink);
      print(f,x+w*.337,y-.041,z+.024,.047,.052,m.red);
    }
    print(f,x,y-h*.5-.062,z+.031,w*.71,.036,m.white);
  }
  if(id%3===0) {
    // Inclined specimen grid below the archive sheets.
    const table:Face=(u,y,z=0)=>f(u,.582+y*.546+z*.838,.332-y*.838+z*.546);
    box(table,0,0,0,inside-.039,.515,.064,m.marble);
    for(const x of seq(5))for(const i of seq(3)) {
      const p=(x-2)*(inside-.041)/5;
      print(table,p,.153*(i-1),.035,.149,.116,m.card);
      print(table,p,.153*(i-1),.043,.11,.083,i===1?m.wood:m.ink);
    }
  } else {
    for(const s of pair) {
      const h=.236+((s+id+3)%3)*.117;
      box(f,s*.247,.345+h*.5,.36,.482,h,.342,m.white);
      box(f,s*.247,.35+h,.36,.437,.031,.29,m.card);
      box(f,s*.247,.4+h,.36,.218,.08,.144,tones[(id+1+s)%4]);
    }
  }
}

function bay(k:MuseumKit,f:Face,width:number,id:number) {
  const {m,box,cyl,spark}=k;
  const w=(width-1.346)*.5;
  for(const s of pair) {
    casework(k,shift(f,s*(width*.5-w*.5-.112),0,0),w,id*2+(s===1?1:0));
    cyl(f,s*width*.243,3.174,1.16,.11,.042,m.bronze,.09,8);
    cyl(f,s*width*.243,3.143,1.16,.078,.023,m.light,.069,8);
    spark(f(s*width*.243,2.849,1.169),.549);
  }
  box(f,0,1.826,.118,1.041,1.61,.116,m.bronze);
  box(f,0,1.826,.182,.971,1.537,.032,m.wood);
  sconces(k,shift(f,0,1.856,.236));
  box(f,0,1.312,.088,1.046,2.497,.041,m.wood);
}

function discOrnament(k:MuseumKit,f:Face) {
  const {m,disc,g}=k;
  disc(f,0,0,0,.091,.091,.019,m.gilt,9);
  for(const s of pair) {
    g.beam(f(s*.057,0),f(s*.19,.032),.013,m.gilt,.009);
    g.beam(f(s*.057,0),f(s*.19,-.032),.013,m.gilt,.009);
    g.beam(f(s*.19,-.032),f(s*.327,0),.013,m.gilt,.009);
    g.beam(f(s*.19,.032),f(s*.327,0),.013,m.gilt,.009);
  }
}

function projection(k:MuseumKit) {
  const {m,box,section,caption,spark}=k;
  const f=hall(0,-7.697);
  const curve=(r:number):Point[]=>seq(33).map(i=>{
    const a=(i/32-.5)*Math.PI;
    return [r*Math.sin(a),1.464+.931*r*Math.cos(a)];
  });
  section(f,[[-1.896,.234],...curve(1.896),[1.896,.234]],-.356,.383,m.screen);
  section(f,[...curve(1.893),...curve(2.026).reverse()],-.403,.579,m.ivory);
  section(f,[...curve(1.918),...curve(1.947).reverse()],.165,.026,m.gilt);
  for(const s of pair) {
    box(f,s*1.954,.849,-.118,.132,1.253,.574,m.ivory);
    box(f,s*1.937,.857,.179,.03,1.217,.024,m.gilt);
  }
  box(f,0,.119,-.198,4.137,.227,.709,m.dark);
  box(f,0,.209,-.067,4.222,.038,.649,m.wood);
  caption(f,labels.astorExhibit,0,.746,.043,2.56,.267,m.gilt);
  for(const s of pair) {
    box(f,s*.661,.452,.042,.517,.011,.014,m.gilt);
    spark(f(s*.604,.951,.616),.419);
  }
  discOrnament(k,shift(f,0,.453,.062));
}

function gong(k:MuseumKit,f:Face,captions:boolean) {
  const {m,box,cyl,disc,oval,tube,spark}=k;
  for(const s of pair) {
    const leg=shift(f,s*.668,0,0);
    box(leg,0,.083,0,.165,.144,.744,m.wood);
    cyl(leg,0,1.111,0,.061,2.037,m.dark);
    for(const y of [.194,.277,1.934,2.106])cyl(leg,0,y,0,.082,.05,m.gilt);
    k.bead(leg(0,2.194),.084,.119,m.bronze);
    k.g.beam(leg(0,.205,.246),leg(0,.515,0),.067,m.wood);
    tube([f(s*.243,1.648),f(s*.313,1.918),f(s*.426,1.996)],.017,m.red,3);
    box(f,s*.43,1.868,.073,.041,.282,.029,m.red);
  }
  box(f,0,2.014,0,1.624,.112,.109,m.wood);
  box(f,0,2.063,.053,1.589,.024,.026,m.gilt);
  box(f,0,.488,0,1.323,.106,.113,m.wood);
  // Revolve the bowl around its horizontal axis to keep the dished back,
  // beaten rim and raised centre visible when walking round it.
  const shape=[[.011,.14],[.061,.139],[.099,.116],[.237,.093],[.388,.067],[.442,.049],
    [.453,.019],[.468,-.038],[.482,-.047],[.488,-.041],[.485,.057],[.445,.087],
    [.408,.086],[.389,.096],[.301,.119],[.254,.143],[.134,.151],[.062,.181],[.011,.183]];
  const bowl=new THREE.LatheGeometry(shape.map(([x,h])=>new THREE.Vector2(x,h)),36);
  onFace(k.g,f,bowl.rotateX(Math.PI/2).translate(0,1.193,-.079),m.bronze);
  // The first opening gong was plain. Reserve the concentric decoration
  // for the later instrument across the room.
  if(captions)disc(f,0,1.193,.095,.108,.108,.023,m.bronze);
  else {
    disc(f,0,1.193,.108,.258,.258,.046,m.dark);
    oval(f,0,1.193,.059,.571,.571,.013,m.gilt,32);
    oval(f,0,1.193,.023,.801,.801,.008,m.gilt,36);
    k.bead(f(0,1.193,.119),.062,.061,m.gilt);
    for(const i of seq(18))disc(f,.358*Math.cos(i*Math.PI/9),1.193+.358*Math.sin(i*Math.PI/9),.039,.031,.031,.017,m.gilt,7);
  }
  k.g.beam(f(.516,.485,.117),f(.26,1.026,.261),.034,m.oak,.034,true);
  k.bead(f(.26,1.026,.261),.067,.078,m.red);
  tube([f(.312,.934,.251),f(.267,.838,.284),f(.331,.693,.301)],.018,m.red,6);
  if(captions) {
    box(f,0,.476,.064,.546,.179,.051,m.bronze);
    box(f,0,.476,.096,.514,.151,.021,m.dark);
    k.caption(f,labels.astorGong,0,.506,.112,.331,.074,m.gilt);
    k.caption(f,'1990',0,.438,.114,.12,.032,m.gilt);
  }
  spark(f(0,1.863,.649),.314);
}

function valance(k:MuseumKit) {
  // The reverse side of the hall has a red theatre surround. Keep the
  // opening clear where it meets the working entrance in this model.
  const {g,m,box}=k;
  const f=hall(0,8.221,Math.PI);
  box(f,0,3.137,0,4.266,.115,.307,m.wood);
  for(const s of pair) {
    const curtain:Face=(u,y)=>{
      const h=y+.5,pinch=Math.abs(h-.329);
      return f(s*(2.123-(.289+.817*pinch*pinch)*(u+.5)),
        .042+h*3.148,.132+.073*Math.cos(u*22.7-.216*h));
    };
    onFace(g,curtain,new THREE.PlaneGeometry(1,1,17,6),m.red);
    box(f,s*1.993,1.067,.196,.396,.062,.057,m.bronze);
    k.cyl(f,s*1.834,.912,.19,.049,.233,m.gilt,.016,7);
  }
  for(const i of seq(5)) {
    const drape:Face=(u,h,v=0)=>f((i-2)*.738+u,h+3.073+1.621*u*u,v+.198);
    box(drape,0,-.123,0,.741,.322,.086,m.red,8);
    box(drape,0,-.292,.033,.742,.017,.024,m.gilt,8);
    for(const t of pair)box(drape,0,-.126+t*.063,.043,.725,.029,.031,m.red,7);
  }
}

export function peacockDisplays(k:MuseumKit) {
  const {m,box}=k;
  const [dx,dz]=cell;
  for(const s of pair) {
    const end=hall(0,-s*11.596,s===1?0:Math.PI);
    if(s===1)box(end,0,1.593,-.141,18.676,3.208,.279,m.wood,17,4);
    else for(const j of pair)box(end,j*5.351,1.593,-.141,7.81,3.208,.279,m.wood,8,4);
    const side=hall(-s*9.269,0,-s*Math.PI/2);
    for(const [i,z] of [-dz,0,dz].entries())bay(k,shift(side,z,0,0),dz,(s===1?1:4)+i);
    for(const j of pair)bay(k,shift(end,dx*j,0,0),dx,7+s+j*2);
    for(const j of pair) {
      // Closed walnut service doors in the corners.
      const door=shift(end,j*8.151,0,.013);
      for(const t of pair) {
        box(door,t*.456,1.411,.063,.881,2.783,.119,m.dark);
        box(door,t*.456,1.849,.131,.716,1.555,.063,m.wood);
        box(door,t*.456,.574,.131,.717,.779,.063,m.wood);
        box(door,t*.137,1.181,.183,.043,.497,.09,m.gilt);
      }
      box(door,0,2.771,.099,1.976,.154,.243,m.wood);
    }
  }
  bay(k,hall(0,-11.596),dx,11);
  // Two freestanding opening gongs, opposite the U-shaped dealing desk.
  gong(k,hall(-4.684,-7.071,.174),true);
  gong(k,hall(4.684,-7.071,-.174),false);
  projection(k);
  valance(k);
}
