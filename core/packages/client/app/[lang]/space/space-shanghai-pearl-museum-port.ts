import type { Face } from './space-shanghai-block';
import { arch } from './space-shanghai-pearl-museum-arch';
import { moved } from './space-shanghai-pearl-museum-old-town';
import { cross, face, pane, sides, turned, upper, type Hall } from './space-shanghai-pearl-museum-kit';

function bond(k:Hall, f:Face, x:number, y:number, d:number, w:number, h:number) {
  const {m,box}=k;
  box(f,m.pine,x,y+h/2,d,w,h,w);
  for (const s of sides) {
    box(f,m.wood,x+s*(w/2-.063),y+h/2,d,.068,h+.033,w+.044);
    box(f,m.wood,x,y+h/2+s*(h/2-.055),d,w+.024,.051,w+.031);
  }
  m.wood.strut(f(x-w/2+.078,y+.074,d+w/2+.021),f(x+w/2-.077,y+h-.064,d+w/2+.021),.05);
}

function waterfront(k:Hall) {
  const {m,box,sign}=k,f=face(170.02,22.448,true),y=upper;
  box(f,m.red,0,y+1.671,-.476,6.551,3.342,.691);
  box(f,m.blue,0,y+.269,.251,6.791,.534,.953);
  for (const [w,h,d] of [[6.701,2.936,.152],[6.824,3.056,.264],[6.983,3.174,.381]]) {
    box(f,m.stone,0,y+h,.071,w,.117,d+.427);
  }
  for(let i=-1;i<=1;i++) {
    const x=2.059*i;
    const q=moved(f,x);
    box(f,m.iron,x,y+1.626,-.052,1.729,2.35,.175);
    arch(q,m.stone,.832,y+1.895,.739,.134,.267,.024,12,m.lime);
    for (const s of sides) {
      box(f,m.stone,x+s*.899,y+1.179,.133,.145,1.51,.277);
      box(f,m.lime,x+s*.914,y+1.902,.186,.266,.127,.318);
    }
    for(let j=0;j<12;j++) {
      const p=(a:number)=>f(x+.819*Math.cos(a),y+1.89+.731*Math.sin(a),.036);
      m.milk.triangle(f(x,y+1.878,.036),p(j*Math.PI/12),p((j+1)*Math.PI/12));
      if (j%2===0) m.iron.strut(f(x,y+1.891,.061),p(j*Math.PI/12),.042);
    }
    if (i===0) {
      for(const j of sides) {
        box(f,m.jade,j*.392,y+1.196,.04,.746,1.428,.131);
        for (let q=0;q<3;q++) box(f,m.wood,j*.397,y+.774+q*.42,.112,.625,.343,.045);
        box(f,m.brass,j*.104,y+1.244,.164,.049,.308,.073);
      }
    } else {
      for(let j=-1;j<=1;j++) {
        const u=x+j*.535;
        for(const s of sides) pane(m.milk,f,u,y+1.181+s*.337,.053,.479,.616);
      }
      box(f,m.lime,x,y+.541,.186,1.806,.145,.454);
    }
  }
  // A sling crane, rope and a pair of bollards mark the change from the
  // canal exhibits to the early treaty port. Stay behind the viewing rail.
  box(f,m.ink,0,y+.069,.69,6.7,.135,2.943);
  for(let i=-6;i<=6;i++)box(f,m.pine,i*.507,y+.153,1.033,.496,.052,2.146);
  for (const s of sides) turned(m.iron,f,s*2.741,1.779,[[.188,y+.175],[.188,y+.217],[.113,y+.233],
    [.133,y+.494],[.211,y+.541],[.211,y+.596],[0,y+.596]],8);
  bond(k,f,-1.125,y+.18,1.494,.743,.558);
  bond(k,f,-1.939,y+.18,1.432,.733,.549);
  bond(k,f,-1.723,y+.753,1.467,.526,.416);
  box(f,m.iron,-2.844,y+1.631,.916,.137,2.917,.154);
  m.iron.strut(f(-2.847,y+2.318,.916),f(-1.482,y+2.952,.916),.094);
  box(f,m.wood,-2.215,y+2.982,.916,1.558,.109,.122);
  m.brass.strut(f(-1.529,y+2.987,.917),f(-1.529,y+1.869,.917),.019);
  m.brass.chain([f(-1.529,y+1.869,.917),f(-1.592,y+1.785,.917),f(-1.529,y+1.713,.917),f(-1.441,y+1.757,.917)],.029);
  box(f,m.wood,1.744,y+.591,1.44,1.233,.814,.448);
  box(f,m.ink,1.744,y+.607,1.681,1.064,.562,.061);
  sign(f,m.brass,'1843',1.744,y+.605,1.716,.868,.294);
}

function tribunal(k:Hall) {
  const {m,box}=k,f=face(164.49,15.86),y=upper;
  box(f,m.blue,0,y+1.573,-.841,6.284,3.151,.33);
  for(let j=-2;j<=2;j++) {
    const x=j*1.091;
    box(f,m.wood,x,y+1.683,-.611,1.02,2.547,.14);
    for(const s of sides) {
      box(f,m.milk,x+.202*s,y+2.176,-.509,.339,1.053,.068);
      box(f,m.lake,x+.202*s,y+.994,-.487,.323,.936,.083);
    }
  }
  box(f,m.stone,0,y+.13,-.025,6.152,.268,1.91);
  box(f,m.wood,0,y+.75,-.243,4.788,1.037,.714);
  box(f,m.pine,0,y+1.285,-.197,4.91,.121,.919);
  for(let i=-3;i<=3;i++)box(f,m.pine,i*.658,y+.784,.161,.536,.682,.084);
  for (const s of sides) {
    for(const x of [1.019,2.595]) {
      const u=s*x;
      turned(m.lime,f,u,.67,[[.205,y+.229],[.205,y+.378],[.148,y+.409],[.112,y+.496],[.105,y+2.559],
        [.141,y+2.636],[.191,y+2.681],[.191,y+2.833]],10);
      box(f,m.stone,u,y+2.87,.662,.453,.095,.491);
    }
    for (let j=0;j<3;j++) box(f,j===0?m.iron:m.stone,s*1.424+j*.1,y+1.373+j*.042,-.116,.338,.041,.22);
  }
  box(f,m.lime,0,y+3.012,.644,5.921,.19,.535);
  box(f,m.stone,0,y+3.147,.644,6.192,.113,.739);
  box(f,m.wood,0,y+1.018,1.019,5.632,.067,.085);
  for (let i=-13;i<=13;i++) box(f,m.wood,i*.214,y+.625,1.017,.043,.755,.043);
}

function archway(k:Hall) {
  const {m,box,sign}=k,f=cross(181.67,18.85),y=upper;
  for(const s of sides) {
    const edge=s<0?4.96:4.244;
    box(f,m.blue,s*(edge+1.609)/2,y+1.684,0,edge-1.609,3.374,.349);
    box(f,m.stone,s*1.65,y+.994,.041,.334,1.989,.502);
    box(f,m.stone,s*1.664,y+.213,.039,.512,.431,.591);
    box(f,m.lime,s*1.642,y+1.968,.041,.481,.13,.607);
    box(f,m.stone,s*2.129,y+1.512,.167,.133,3.019,.19);
    box(f,m.lime,s*2.128,y+3.117,.167,.292,.21,.236);
  }
  arch(f,m.stone,1.48,y+2.006,.691,.171,.309,-.233,19,m.lime);
  box(f,m.blue,0,y+3.129,0,3.335,.494,.351);
  box(f,m.stone,0,y+3.035,.123,4.727,.454,.335);
  box(f,m.iron,0,y+3.015,.296,2.749,.429,.061);
  sign(f,m.brass,'十里洋场',0,y+3.021,.332,2.047,.347);
  for(let j=0;j<20;j++) {
    const v=(i:number,top:boolean,d:number)=>
      f(1.635*Math.cos(i*Math.PI/20),y+(top?2.898:2.006+.801*Math.sin(i*Math.PI/20)),d);
    m.blue.quad(v(j,false,.141),v(j,true,.141),v(j+1,true,.141),v(j+1,false,.141));
    m.blue.quad(v(j,false,-.138),v(j+1,false,-.138),v(j+1,true,-.138),v(j,true,-.138));
  }
}

export function port(k:Hall) {
  tribunal(k);
  waterfront(k);
  archway(k);
}
