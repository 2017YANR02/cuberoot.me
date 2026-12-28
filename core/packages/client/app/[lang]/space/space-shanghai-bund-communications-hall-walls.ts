import type { Face } from './space-shanghai-block';
import { along, at, bays, both, depth, frame, half, pitch, type Hall } from './space-shanghai-bund-communications-hall-kit';
import { east, north, outline, south } from './space-shanghai-bund-communications-hall-floor';
import { spot } from './space-shanghai-bund-communications-hall-ceiling';

// Wall faces point into the hall. Depth zero is the face of the stone.
function lining(k:Hall,f:Face,w:number) {
  const {box,sheet,m}=k;
  box(f,0,-.071,.052,w+.006,4.628,.108,m.amber);
  box(f,0,-.009,-.036,w,.192,.077,m.black);
  box(f,0,.18,-.028,w-.006,.034,.066,m.bronze);
  box(f,0,3.841,-.061,w,.699,.128,m.lime);
  box(f,0,3.799,-.116,w-.008,.048,.242,m.bevel);
  box(f,0,3.771,-.126,w-.02,.036,.27,m.lime);
  const n=Math.ceil(w/.791);
  for(let i=1;i<n;i++) sheet(f,w*(i/n-.5),.213,-.007,.008,3.572,m.bevel);
  for(const y of [1.446,2.671]) sheet(f,0,y,-.008,w,.009,m.gold);
}

function grille(k:Hall,f:Face,w:number,y:number,offset:number,n:number) {
  const {box,m,sheet}=k;
  // The room photograph shows a group of short intersecting verticals
  // inside a horizontal bronzed vent, with taller uprights at its centre.
  const step=(w-.058)/n;
  box(f,0,y,offset,w,.423,.058,m.walnut);
  sheet(f,0,y+.028,offset-.033,w-.057,.371,m.recess);
  for(let i=0;i<n;i++) {
    const x=(i-(n-1)/2)*step;
    const rank=Math.abs(i-(n-1)/2);
    const h=rank<n*.169?.331:rank<n*.333?.274:.176;
    const o=offset-.041;
    sheet(f,x,y+.057,o,.014,h,m.bronze);
    for(const s of both) sheet(f,x+s*step*.305,y+.069,o,.01,h-.043,m.brass);
    sheet(f,x,y+.057+h*.667,o-.005,step*.78,.012,m.bronze);
    sheet(f,x,y+.062+h*.192,o-.006,step*.68,.009,m.brass);
    sheet(f,x,y+.052+h,o-.004,step*.357,.011,m.brass);
  }
  for(const a of [.051,.104]) sheet(f,0,y+a,offset-.053,w-.073,.013,m.brass);
}

function bulkhead(k:Hall,f:Face,w:number) {
  const {m,box}=k;
  box(f,0,3.038,-.184,w,1.429,.384,m.lime);
  box(f,0,3.812,-.212,w-.009,.346,.462,m.sand);
  box(f,0,3.864,-.224,w-.015,.269,.482,m.lime);
  for(const [i,y] of [2.895,2.944,2.993].entries()) {
    box(f,0,y,-.154,w-.019,.034,.364+i*.023,m.lime);
    box(f,0,y+.034,-.117,w-.053,.016,.276,m.bronze);
  }
  grille(k,f,w-.403,3.213,-.39,Math.max(9,Math.round(w/.135)));
  for(const s of both) spot(k,f,s*w*.33,2.89,-.197);
}

function glazing(k:Hall,f:Face,w:number,door:boolean,sections=5) {
  const {g,m,box,sheet}=k;
  box(f,0,.016,-.046,w,2.947,.093,m.walnut);
  box(f,0,2.372,-.107,w+.026,.101,.132,m.bronze);
  box(f,0,2.461,-.126,w+.044,.042,.148,m.brass);
  box(f,0,2.85,-.104,w+.053,.086,.126,m.walnut);
  const p=(w-.086)/sections;
  for(let j=0;j<sections;j++) {
    const x=(j-(sections-1)/2)*p;
    const active=door && Math.abs(x)<p*.98;
    const colour=active?m.sand:m.acid;
    const low=active?.263:.446;
    sheet(f,x,low,-.099,p-.044,2.32-low,colour);
    sheet(f,x,1.218,-.101,p-.048,.038,m.sand);
    sheet(f,x,1.271,-.101,p-.048,.009,m.sand);
    box(f,x,low-.051,-.124,p-.034,.051,.07,m.bronze);
    box(f,x,.091,-.125,p-.058,.031,.073,m.brass);
    for(const s of both) sheet(f,x+s*(p/2-.052),low+.024,-.105,.01,2.275-low,m.sand);
    if(active) {
      const u=x-Math.sign(x)*(.5*p-.108);
      g.beam(at(f,u,.84,-.222),at(f,u,1.265,-.222),.037,m.brass,.037,true);
      for(const y of [.868,1.238]) box(f,u,y,-.154,.032,.028,.144,m.bronze);
    }
  }
  for(let i=0;i<=sections;i++) box(f,(i-sections/2)*p,.009,-.121,.066,2.386,.087,m.walnut);
  // A continuous pierced transom of alternating tapered, gilt uprights.
  sheet(f,0,2.51,-.102,w-.084,.354,m.recess);
  const bars=Math.round((w-.14)/.141);
  for(let i=0;i<bars;i++) {
    const x=(i-(bars-1)/2)*(w-.145)/bars;
    sheet(f,x,2.491,-.139,.032,.374,m.brass);
    sheet(f,x,2.501,-.143,.098,.032,m.bronze);
    sheet(f,x,2.781,-.145,.075,.029,m.brass);
    sheet(f,x,2.646,-.145,.076,.027,m.brass);
    sheet(f,x,2.826,-.156,.026,.021,m.warm);
  }
}

function innerDoor(k:Hall,f:Face,w:number) {
  const {m,box,sheet,g}=k;
  box(f,0,.018,-.034,w,2.783,.117,m.walnut);
  for(const s of both) {
    const x=s*w*.222;
    box(f,x,.008,-.112,w*.426,2.341,.097,m.bronze);
    box(f,x,.124,-.155,w*.379,2.193,.041,m.walnut);
    sheet(f,x,.181,-.177,w*.306,2.066,m.recess);
    for(let i=-3;i<=3;i++) {
      sheet(f,x+i*w*.039,.2,-.182,.021,2.037,m.walnut);
    }
    const u=s*.109;
    g.beam(at(f,u,.936,-.283),at(f,u,1.296,-.283),.034,m.brass,.034,true);
    for(const h of [.97,1.268]) box(f,u,h,-.23,.059,.041,.123,m.brass);
    box(f,s*(w/2-.043),.009,-.09,.097,2.791,.218,m.black);
  }
  for(let i=-6;i<=6;i++) sheet(f,i*(w-.28)/13,2.442,-.117,.038,.257,m.brass);
  box(f,0,2.756,-.131,w+.024,.054,.102,m.bronze);
  box(f,0,2.386,-.093,w,.048,.169,m.brass);
}

function highWindows(k:Hall) {
  const {foyer:f,m,box,g}=k;
  const centre=(east+south)/2,w=east-south;
  // Returns meet the original 250 mm steel sash reveals. All three glass
  // panes remain in communicationsBank, including their historic muntins.
  box(f,centre,-.031,.288,w,.603,.094,m.amber);
  box(f,centre,.006,.368,w-.006,.156,.083,m.black);
  box(f,centre,3.316,.288,w,1.226,.096,m.amber);
  box(f,centre,3.799,.422,w-.032,.74,.381,m.lime);
  for(let i=0;i<3;i++) box(f,centre,3.668+i*.044,.347,w-.022,.027,.246+i*.106,m.lime);
  let last=south;
  for(const [x,span] of [[-9.74,.826],[-7.14,1.45],[-5.225,1.452]]) {
    const l=x-span/2, r=x+span/2;
    box(f,(l+last)/2,.553,.289,l-last,2.776,.092,m.amber);
    for(const s of both) {
      box(f,x+s*(span*.5-.015),.554,.271,.043,2.793,.061,m.black);
      box(f,x+s*(span*.5+.046),.531,.367,.073,2.866,.101,m.walnut);
    }
    box(f,x,.5,.388,span+.247,.082,.363,m.black);
    box(f,x,.565,.392,span+.258,.026,.377,m.bronze);
    box(f,x,3.309,.388,span+.202,.089,.107,m.bronze);
    const lever=x+(span<1?0:span/6);
    box(f,lever,1.623,.247,.035,.204,.062,m.brass);
    g.beam(at(f,lever,1.795,.273),at(f,lever,1.793,.349),.022,m.bronze,.022,true);
    g.beam(at(f,lever,1.793,.349),at(f,lever+.106,1.77,.349),.026,m.brass,.026,true);
    last=r;
  }
  box(f,(last+east)/2,.552,.291,east-last,2.783,.095,m.amber);
}

export function walls(k:Hall) {
  const {hall,foyer,m,box}=k;
  for(const sign of both) {
    const side=frame(hall,sign*half,depth*.5,-sign*Math.PI/2);
    lining(k,side,depth);
    for(let i=0;i<bays;i++) {
      const f=frame(hall,sign*half,(i+.5)*pitch,-sign*Math.PI/2);
      if(i===3||i===7||(sign<0&&i===0)) {
        innerDoor(k,f,1.746);
      } else {
        const door=i===2||i===5;
        glazing(k,f,pitch-.597,door,door?4:5);
      }
      bulkhead(k,f,pitch-.489);
    }
  }
  const end=frame(hall,0,depth);
  lining(k,end,half*2);
  glazing(k,end,2.174,true,4);
  for(const s of both) {
    for(let i=0;i<6;i++) box(end,s*(1.19+i*.18),.105,-.061,.093,2.896,.125,m.walnut);
    box(end,s*3.799,3.068,-.139,3.152,1.43,.299,m.lime);
  }
  bulkhead(k,end,4.325);

  for(const i of [1,2,3,5,6,7,11,12,13]) {
    const {face,width}=along(foyer,outline[(i+1)%outline.length],outline[i]);
    lining(k,face,width);
    if(i===5) {
      innerDoor(k,face,1.927);
      bulkhead(k,face,4.289);
      for(const s of both) box(face,s*2.15,.037,-.05,.106,3.835,.128,m.bronze);
    }
    if(i===6) {
      glazing(k,face,width-.827,false);
      bulkhead(k,face,width-.412);
    }
    if(i===13) {
      const f=frame(face,4.25,0);
      innerDoor(k,f,1.961);
      bulkhead(k,f,4.417);
      box(f,-2.002,.907,-.066,.83,1.346,.143,m.bronze);
      box(f,-2.002,.952,-.145,.752,1.253,.026,m.recess);
      for(let j=0;j<5;j++) box(f,-2.002,1.17+j*.19,-.169,.622,.015,.028,m.brass);
    }
  }
  highWindows(k);
  // Stone lining on the inside of the old landing. Return the jambs to
  // the middle of the existing 2.632 m opening without closing it.
  const lintel=frame(foyer,0,7.792,Math.PI);
  for(const s of both) {
    box(lintel,s*(north+1.316)/2,-.006,-.017,north-1.316,2.124,.063,m.amber);
    box(lintel,s*1.378,.004,-.062,.114,2.381,.137,m.walnut);
    box(lintel,s*1.453,.001,-.044,.031,2.355,.124,m.brass);
  }
  box(lintel,0,2.113,-.005,2*north,1.039,.098,m.amber);
  box(lintel,0,2.139,-.082,2.859,.147,.185,m.walnut);
  grille(k,lintel,2.601,2.485,-.071,19);
}
