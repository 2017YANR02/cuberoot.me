import { wordmark, type Face } from './space-shanghai-block';
import { box, course, foot, pair, pane, reveal, run, shifted,
  type House, type StreetEdge } from './space-shanghai-huangpu-street-kit';
import { condenser, rail } from './space-shanghai-huangpu-street-windows';

function plate(k: House, f: Face, number: string, x: number, y: number, wide = false) {
  const {m}=k, w=wide ? .492 : .286, h=wide ? .327 : .187;
  box(m.enamel,f,x,y,.053,w,h,.062);
  for (const side of pair) {
    pane(m.lime,f,x-w*.46,x+w*.46,y+side*h*.438-.005,y+side*h*.438+.005,.086);
    pane(m.lime,f,x+side*w*.46-.005,x+side*w*.46+.005,y-h*.457,y+h*.457,.086);
  }
  wordmark(k.g,f,k.font,number,[x,y,.088],w*.705,h*.691,m.lime.material,
    {weight:0,depth:.008,curveSegments:2});
}

// The wall-lamp UV range is shared with the Bund heritage shader. The light
// stops at the adjoining shop openings and follows their actual stone piers.
function pier(k: House, edge: StreetEdge, l: number, r: number, lamp: boolean) {
  const {m}=k;
  course(m.fired,edge,l,r,0,1.146);
  const x=(l+r)/2, f=shifted(edge.f,x);
  if (lamp && r-l>.47 && r-l<7 && edge.side!=='curve') {
    m.dark.quad(f((r-l)/2,1.146),f((r-l)/2,4.838),f((l-r)/2,4.838),f((l-r)/2,1.146),
      256+(r-l)/2,256+1.146-2.875,256+(l-r)/2,256+4.838-2.875);
    box(m.iron,f,0,2.875,.092,.352,.709,.205);
    box(m.lamp,f,0,2.872,.201,.248,.524,.048);
    for (const s of pair) box(m.brass,f,0,2.875+s*.293,.205,.301,.05,.084);
  } else course(m.dark,edge,l,r,1.146,4.838);
  course(m.fired,edge,l,r,4.838,6.605);
}

function fanlight(k: House, edge: StreetEdge, x: number, width: number, index: number) {
  const {m}=k, f=shifted(edge.f,x);
  const l=-width/2, r=width/2;
  course(m.stone,edge,x+l,x+r,3.441,3.993);
  course(m.stone,edge,x+l,x+r,5.412,5.883);
  course(m.fired,edge,x+l,x+r,5.883,6.605);
  reveal(m.dark,f,l,r,3.993,5.412,-.177);
  pane(index%7===3?m.warm:m.cool,f,l,r,3.993,5.412,-.174);
  for (const i of run(5))
    rail(m.iron,f,(i-2)*(width-.06)/4,4.699,-.075,.06,1.417,.101);
  for (const y of [4.022,5.372])
    rail(m.iron,f,0,y,-.058,width,.077,.091);
  box(m.stone,f,0,5.851,.024,width+.036,.086,.115);
  if (index%3===1) rail(m.iron,f,0,4.723,-.071,width,.043,.073);
}

function counter(k: House, f: Face, half: number, corner: boolean) {
  const {m}=k, d=corner?2.596:3.242;
  const w=half*2;
  reveal(m.wood,f,-half,half,foot+.016,3.087,-d,-.21);
  pane(m.shade,f,-half,half,foot,3.087,-d);
  box(m.wood,f,0,.773,-d+.811,w-.12,1.08,.443);
  box(m.oak,f,0,1.337,-d+.815,w-.032,.087,.597);
  box(m.brass,f,0,.591,-d+1.101,w-.14,.038,.055);
  for (const s of pair) box(m.iron,f,s*half*.89,1.756,-d+.086,.077,2.519,.132);
  for (const row of [0,1]) {
    const y=1.591+.526*row;
    box(m.oak,f,0,y,-d+.156,w-.115,.058,.298);
    box(m.lamp,f,0,y+.041,-d+.078,w-.216,.03,.074);
    for (let j=0;j<10;j++) {
      const x=(j-4.5)*(w-.613)/9, z=-d+.186;
      const h=.182+.036*((j*7+row)%3), bottle=[m.brass,m.zinc,m.wood,m.enamel][(j+row)%4];
      bottle.strut(f(x,y+.027,z),f(x,y+h,z),.105,6);
      bottle.strut(f(x,y+h-.024,z),f(x,y+h+.079,z),.049,5);
      pane(j%3?m.tile:m.brass,f,x-.033,x+.033,y+.062,y+.141,z+.054);
    }
  }
  for (const s of pair) {
    const x=s*half*.57, z=-d+1.532;
    box(m.wood,f,x,1.024,z,.369,.121,.366);
    for (const a of pair) for (const b of pair)
      m.iron.strut(f(x+a*.113,.985,z+b*.121),f(x+a*.154,.215,z+b*.164),.044);
    m.brass.strut(f(x-.125,.532,z+.148),f(x+.125,.532,z+.148),.031);
    m.iron.strut(f(x,2.587,z-.24),f(x,3.087,z-.24),.024);
    box(m.brass,f,x,2.654,z-.24,.343,.157,.297);
    box(m.lamp,f,x,2.558,z-.24,.281,.067,.242);
  }
}

function display(k: House, edge: StreetEdge, x: number, width: number, index: number) {
  const {m}=k, f=shifted(edge.f,x), a=width/2;
  const bar=edge.side==='daming' && (index===6 || index===10);
  const cap=edge.side==='tip';
  const number=cap?'86':bar?(index===6?'72':'62'):'';
  const glass=bar ? m.clear : cap ? m.cool : m.display;
  const step=foot+.026, head=2.577;
  reveal(m.stone,f,-a,a,step,head,-.242);
  box(m.stone,f,0,step-.041,-.084,width,.082,.458);
  if (bar) counter(k,f,a,index===10);
  pane(glass,f,-a,a,step,head,-.221);
  const doors=bar || cap || (edge.side==='daming' && index>1) || (edge.side==='jinshan' && index%3);
  for (const s of pair) {
    box(m.iron,f,s*(a-.049),(step+head)/2,-.138,.092,head-step,.18);
    if (doors) {
      rail(m.iron,f,s*a*.43,1.346,-.121,.054,2.211,.127);
      box(m.brass,f,s*.115,1.419,-.064,.025,.552,.032);
      for (const y of [1.19,1.648])
        m.brass.strut(f(s*.115,y,-.064),f(s*.115,y,-.222),.023,5);
    }
  }
  if (doors) {
    rail(m.iron,f,0,1.387,-.096,.046,2.313,.136);
    rail(m.iron,f,0,2.361,-.116,width-.118,.054,.124);
  } else {
    box(m.fired,f,0,.516,-.072,width,.618,.207);
    box(m.sill,f,0,.875,-.084,width,.107,.312);
  }
  rail(m.iron,f,0,2.534,-.093,width,.09,.139);
  rail(m.iron,f,0,.292,-.095,width,.091,.137);
  const signColor=bar || cap ? m.charcoal : [m.wood,m.iron,m.fired,m.brass][index%4];
  const frame=cap?m.iron:signColor;
  box(frame,f,0,3.009,-.047,width,.864,.268);
  box(signColor,f,0,3.012,.091,width-.138,.713,.071);
  for (const s of pair) box(bar?m.silver:m.brass,f,0,3.014+s*.351,.132,width-.093,.032,.039);
  if (bar) wordmark(k.g,f,k.font,index===6?'LUCKY PUB':'CORNER BAR',[0,3.017,.132],
    width-.329,index===6 ? .342 : .209,m.lamp.material,{depth:.034,weight:0,curveSegments:index===6?3:4,spacing:.059});
  else if (cap) {
    // Only the street number is retained on the changing restaurant fascia.
    wordmark(k.g,f,k.font,'86',[0,3.011,.133],.688,.384,m.brass.material,{weight:0,depth:.029});
  } else {
    const warm=index%4===0;
    box(warm?m.lamp:m.stone,f,0,2.594,.137,width-.32,.036,.085);
    if (index%3===1) for (const s of pair)
      rail(m.brass,f,s*(a-.176),3.009,.154,.035,.548,.041);
  }
  if (number) plate(k,f,number,a+.239,2.246);
}

export function shops(k: House, edge: StreetEdge) {
  const {m}=k, {side,f,w}=edge;
  const count=side==='tip'?1:edge.count;
  const pitch=w/count;
  let left=0;
  for (const i of run(count)) {
    const x=side==='tip'?w*.52:(i+.5)*pitch;
    const entry=side==='jinshan' && i===0;
    const width=entry?2.521:side==='tip'?3.186:Math.min(2.57,pitch*.623);
    const l=x-width/2, r=x+width/2;
    pier(k,edge,left,l,i%2===0 || side==='tip');
    fanlight(k,edge,x,width,i);
    if (entry) {
      const door=shifted(f,x);
      reveal(m.stone,door,-width/2,width/2,foot,2.927,-.386,0,false);
      for (const s of pair) {
        box(m.wood,door,s*(width/2-.071),1.568,-.152,.13,2.762,.291);
        box(m.wood,door,s*1.176,1.568,-.868,.071,2.695,1.113);
        // The leaves are open against the returns. Panel mouldings and the
        // brass pulls are visible from both the doorstep and the hall.
        for (const [base,top] of [[.382,1.036],[1.17,2.729]]) {
          const y=(base+top)/2, h=top-base;
          for (const edge of pair) {
            box(m.oak,door,s*1.133,y,-.868+edge*.418,.029,h,.042);
            box(m.oak,door,s*1.133,y+edge*(h-.042)/2,-.868,.029,.042,.793);
          }
          box(m.wood,door,s*1.131,y,-.868,.022,h-.131,.742);
        }
        for (const y of [1.181,1.554])
          m.brass.strut(door(s*1.076,y,-1.252),door(s*1.148,y,-1.252),.032,6);
        m.brass.strut(door(s*1.076,1.132,-1.252),door(s*1.076,1.601,-1.252),.038,8);
      }
      box(m.wood,door,0,2.908,-.101,width,.11,.25);
      box(m.iron,door,0,3.195,-.059,width,.493,.239);
      wordmark(k.g,door,k.font,'金山大楼',[0,3.196,.068],1.427,.287,m.brass.material,
        {depth:.025,weight:0,curveSegments:2,spacing:.114});
      plate(k,door,'43',width/2+.381,2.044,true);
    } else display(k,edge,x,width,i);
    if (i>0 && side!=='curve' && i%3!==2) {
      condenser(k,f,i*pitch,4.246,i%4===1);
      if (i%3===0) box(m.brass,f,i*pitch,4.828,.18,1.076,.375,.308);
    } else if (side==='tip') {
      condenser(k,f,x-width/2-.685,4.194);
    }
    left=r;
  }
  pier(k,edge,left,w,side==='tip');
  if (side==='tip') box(m.charcoal,f,w*.492,3.59,.041,w-.121,.092,.172);
}
