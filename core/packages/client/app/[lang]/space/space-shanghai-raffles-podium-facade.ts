import { between, length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { floor, park, run, second, third, turn, vertex, type Podium } from './space-shanghai-raffles-podium-kit';

type Paint = Podium['m']['ivory'];

function mark({m,text,mesh}:Podium,f:Face,u:number,y:number,z:number,w:number) {
  text(f,'Raffles City',u,y,z,w,.193*w,m.opal);
  const swash=(i:number,t:number)=>f(u+w*(i/13-.47),y+w*(-.21+.127*i/13-.079*(i/13)**2+t),z+.013);
  for(let i=0;i<12;i++) {
    mesh(m.mint).quad(swash(i,0),swash(i+1,0),swash(i+1,.031-i*.0024),swash(i,.033-i*.0024));
  }
  text(f,labels.rafflesCityBund.slice(-3),u+.234*w,y-.227*w,z,w*.376,w*.112,m.opal);
  mesh(m.red).triangle(f(u+.319*w,y+.035*w,z+.019),f(u+.347*w,y+.115*w,z+.019),f(u+.265*w,y+.115*w,z+.019));
}

function storefront(k:Podium,f:Face,w:number,paint:Paint) {
  const {m,face,box}=k;
  const bays=Math.max(1,Math.round(w/2.46));
  face(f,-w/2,w/2,floor,second-.42,0,paint,bays,1);
  for(let j=0;j<bays;j++) {
    k.fin(f,w*(j/bays-.5)+.047,.182,8.832,-.028,.154,.095,m.steel);
  }
  for(const y of [.39,3.424,6.13]) box(f,0,y,.037,w-.024,y<1?.293:.106,.132,m.steel);
  box(f,0,second-.471,.159,w-.029,.39,.486,m.graphite);
  box(f,0,second-.536,.419,w-.091,.072,.061,m.honey);
}

// Recessed, individually glazed openings. The northern stacks change
// from four shallow lights to paired lancets under the cinema floor.
function stone(k:Podium,f:Face,w:number,pattern:number) {
  const {m,box,face}=k;
  const top=park+1.291, base=second-.214;
  const count=Math.max(2,Math.round(w/[2.84,3.38,2.08,2.63][pattern]));
  const zones=[[base,13.06,17.2,21.35,top],[base,16.93,top],[base,14.93,20.12,22.89,top],
    [base,15.1,20.7,top]][pattern];
  face(f,-w/2,w/2,base-.12,top,.013,m.charcoal,count,zones.length-1);
  for (let i=0;i<=count;i++) {
    const thick=i===0||i===count ? .62 : pattern===1 && i%2===0 ? 1.24 : pattern===0 ? .444 : .68;
    const x=(w-.614)*(i/count-.5);
    k.fin(f,x,base,top,-.063,.844,thick,m.limestone);
    if(i>0 && (pattern!==2 || i%2)) {
      face(f,x-thick*.5-.045,x-thick*.5,base+.401,top-.401,.663,m.honey);
    }
  }
  for(let i=0;i<zones.length;i++) {
    const y=zones[i], outer=i===0||i===zones.length-1;
    box(f,0,y+(i===0?.26:outer?-.278:0),.394,w-.038,outer?.602:.463,.857,m.limestone);
  }
  box(f,0,top+.061,.352,w-.07,.135,1.057,m.steel);
}

function glass(k:Podium,f:Face,w:number,lo=second-.31,hi=park+.78,paint:Paint=k.m.glass) {
  const {face,box,m}=k;
  const n=Math.max(1,Math.round(w/1.64));
  face(f,-w/2,w/2,lo,hi,.009,paint,n,3);
  for(let i=0;i<n;i++) {
    k.fin(f,w*(i/n-.5)+.037,lo,hi,-.002,.127,.078,m.steel);
  }
  for(const y of [lo+.095,12.1,third,18.42,21.53,hi-.17]) if(y>=lo && y<=hi) {
    box(f,0,y,.074,w-.012,.077,.153,m.steel);
  }
  if(hi>park+.05) box(f,0,hi-.023,-.127,w-.071,.103,.579,m.steel);
}

function entrance(k:Podium,f:Face,w:number) {
  const {m,box,face,mesh}=k;
  const half=Math.min(w/2-.244,5.28), door=Math.min(1.667,half*.505);
  const canopy=Math.min(w-.302,10.56), out=3.457;
  for(const sign of [-1,1]) {
    const x=sign*(door+w/2)*.5, end=sign*(w/2-.149);
    face(f,Math.min(sign*door,end),Math.max(sign*door,end),floor,3.607,0,m.clear);
    box(f,x,.291,.028,w/2-door-.087,.156,.169,m.steel);
    for(const u of [sign*(door+.014),end,sign*(door+.917)]) {
      box(f,u,1.954,.036,.132,3.492,.23,m.steel);
    }
    box(f,sign*(door+.22),1.287,.225,.052,1.302,.068,m.bronze);
    for(const y of [.673,1.916]) box(f,sign*(door+.22),y,.141,.052,.046,.172,m.bronze);
    mesh(m.steel).strut(f(sign*(canopy/2-.433),6.744),f(sign*(canopy/2-.433),4.337,out-.294),.057,6);
  }
  face(f,-w/2,w/2,3.598,second-.449,0,m.clear);
  box(f,0,3.61,0,w-.036,.295,.286,m.steel);
  box(f,0,3.412,.26,2*door+.41,.079,.385,m.opal);
  for(let i=-2;i<=2;i++)box(f,i*(w-.33)/4,6.125,.054,.093,4.73,.174,m.steel);
  mesh(m.clear).quad(f(-canopy/2,4.35),f(-canopy/2,4.35,out),f(canopy/2,4.35,out),f(canopy/2,4.35));
  for(let i=0;i<=6;i++)box(f,(i/6-.5)*canopy,4.257,out/2,.096,.179,out,m.steel);
  for(const z of [.088,1.758,out]) box(f,0,4.301,z,canopy+.131,.171,.104,m.steel);
  box(f,0,5.884,.209,canopy-.062,2.814,.154,m.graphite);
  mark(k,f,0,6.451,.312,Math.min(5.352,w*.78));
  box(f,0,floor+.008,-.68,2*door+.36,.016,1.786,m.graphite);
  for(let i=-3;i<=3;i++) box(f,0,floor+.018,-.62+i*.187,2*door+.156,.005,.019,m.steel);
}

// In the Haimen Road photograph the projecting prisms widen above the
// shopwindows. Each vertex has a separate lean and coping height.
function crystal(k:Podium,ids:number[],rise:number[],push:Plan) {
  const {p,m,mesh}=k;
  const row=(i:number,h:number):Point=>{
    const a=p[ids[i]], factor=h<second ? (h-floor)/9 : 1-.73*(h-second)/(rise[i]-second);
    return [a[0]+factor*push[i][0],a[1]+factor*push[i][1]];
  };
  const roof=ids.map((_,i)=>row(i,rise[i]));
  const mid=between(roof[0],roof.at(-1)!,.5);
  const centre=between(mid,roof[2],.28);
  for(let i=0;i<ids.length-1;i++) {
    const panel=length(p[ids[i]],p[ids[i+1]]),n=Math.max(3,Math.round(panel/1.72));
    const corner=(a:number,t:number,y:number)=>vertex(between(row(a,y),row(a+1,y),t),y);
    const cap=(t:number)=>vertex(between(roof[i],roof[i+1],t),rise[i]*(1-t)+rise[i+1]*t);
    for(let j=0;j<n;j++) {
      const a=j/n,b=(j+1)/n;
      for(const [l,h,paint] of [[floor,second,m.clear],[second,second+.681,m.charcoal],
        [second+.681,third-.935,m.dining],[third-.935,third+.916,m.charcoal],
        [third+.916,third+5.217,m.dining],[third+5.217,park,m.charcoal],[park,0,m.charcoal]] as const) {
        const A=corner(i,a,l),B=corner(i,b,l),C=h?corner(i,b,h):cap(b),D=h?corner(i,a,h):cap(a);
        if(paint===m.dining) {
          const u=(j+i*11)*1.49,v=10.299+(l>third?5.136:0);
          mesh(paint).quad(D,A,B,C,u,v+5.136,u+1.49,v);
        } else mesh(paint).quad(D,A,B,C,0,1,1,0);
      }
      const post=(u:number)=>mesh(m.steel).chain([corner(i,u,floor),corner(i,u,second),cap(u)],.107);
      post(a);
      if(i===ids.length-2&&j===n-1)post(b);
    }
    for(const h of [3.53,6.1,second,12.1,third,18.2,21.2,park]) {
      mesh(m.steel).strut(corner(i,0,h),corner(i,1,h),.128);
    }
    mesh(m.steel).strut(cap(0),cap(1),.241);
    for(const h of [second+.102,third-.117]){
      const a=corner(i,0,h),b=corner(i,1,h);
      const [x,z]=row(i,h),[u,v]=row(i+1,h),w=Math.hypot(u-x,v-z);
      const dx=(z-v)/w*.134,dz=(u-x)/w*.134;
      mesh(m.honey).strut([a[0]+dx,h,a[2]+dz],[b[0]+dx,h,b[2]+dz],.085);
    }
    mesh(m.louvre).triangle(vertex(centre,park+3.52),cap(0),cap(1));
  }
  const last=roof.length-1;
  const a=vertex(roof[last],rise[last]),b=vertex(roof[0],rise[0]);
  mesh(m.louvre).triangle(vertex(centre,park+3.52),a,b);
  mesh(m.graphite).quad(a,b,vertex(roof[0],park-.02),vertex(roof[last],park-.02));
  // Fascia lettering stays on a tangent plate above the sloping curtain.
  const i=ids[0]===26?1:2, y=ids[0]===26?25.15:27.09;
  const f=run(row(i,y),row(i+1,y)),width=Math.min(length(row(i,y),row(i+1,y))-.59,10.95);
  mark(k,f,0,y,.367,width);
}

function northFront(k:Podium) {
  const {m,g,box,face,p}=k;
  function bay(a:Point,b:Point,parts:number[],which:number[]) {
    const w=length(a,b),f=run(a,b);
    let start=-w/2;
    for(let i=0;i<parts.length;i++) {
      const span=i===parts.length-1 ? w/2-start : parts[i];
      const x=start+span/2, field=turn(f,x,0);
      if(which[i]===4) {
        // Lanterns project past the limestone and above the bus sheds.
        const high=29.85;
        glass(k,turn(field,0,1.117),span,second-.34,high);
        for(const sign of [-1,1]) {
          face(turn(field,sign*(span/2-.047),.55,-sign*Math.PI/2),-.64,.64,second-.32,high,0,m.charcoal,1,4);
        }
        box(field,0,high-.227,-1.77,span,.453,5.91,m.steel);
        box(field,0,(park+high)/2,-4.55,span-.132,high-park,.151,m.louvre);
        for(const sign of [-1,1]) box(field,sign*(span/2-.106),(park+high)/2,-2.17,.204,high-park,4.93,m.louvre);
        box(field,0,second-.441,.528,span-.024,.24,1.36,m.paving);
        if (i===3) {
          g.beam(field(-1.93,19.57,1.499),field(-1.079,16.699,1.499),.389,m.opal);
          g.beam(field(-1.079,16.699,1.499),field(0,18.916,1.499),.389,m.opal);
          g.beam(field(0,18.916,1.499),field(1.079,16.699,1.499),.389,m.opal);
          g.beam(field(1.079,16.699,1.499),field(1.93,19.57,1.499),.389,m.opal);
        }
      } else stone(k,field,span,which[i]);
      start+=span;
    }
  }
  bay(p[36],p[0],[18.93,12.87,18.71,11.43,22.19,13.29,0],[0,4,1,4,2,4,0]);
  bay(p[0],p[1],[14.56,0],[4,3]);
  storefront(k,run(p[0],p[1]),length(p[0],p[1]),m.charcoal);
  const f=run(p[1],p[2]), width=length(p[1],p[2]);
  glass(k,f,width);
  mark(k,f,3.988,22.482,.233,9.246);
  // Recessed Metro 3 foyer and the circular coffee bar share a corner column.
  k.drum(f(-.45,4.351,-.616),.665,8.606,m.ivory,18);
  const back=turn(f,-6,-5.68);
  box(back,0,4.334,0,11.83,8.623,.25,m.paving);
  box(back,0,1.954,.199,6.548,3.616,.24,m.graphite);
  box(back,0,4.1,.211,6.548,.589,.23,m.graphite);
  k.face(back,-3.187,-2.147,3.836,4.374,.351,m.mint);
  k.text(back,'12',-2.67,4.107,.366,.531,.349,m.opal);
  k.text(back,'METRO',-.971,4.108,.338,1.756,.281,m.opal);
  k.text(back,'3',2.581,4.113,.339,.318,.411,m.opal);
  for(const t of [-1,0,1]) box(back,t*3.148,1.998,.363,.117,3.521,.116,m.steel);
  const shop=turn(f,5.655,-4.984);
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
    const u=planPoint(shop,-Math.cos(a)*5.62,Math.sin(a)*4.37);
    const v=planPoint(shop,-Math.cos(b)*5.62,Math.sin(b)*4.37);
    const piece=run(u,v),w=length(u,v);
    face(piece,-w/2,w/2,floor,second-.27,0,m.clear);
    box(piece,-w/2+.034,4.557,0,.09,8.76,.176,m.steel);
    for(const y of [3.49,6.06])box(piece,0,y,0,w-.01,.117,.145,m.steel);
  }
  for(const [a,b] of [[p[1],planPoint(back,-5.914)],[planPoint(back,5.914),planPoint(shop,-5.716)],
    [planPoint(shop,5.719),p[2]]]){
    const w=length(a,b);
    box(run(a,b),0,4.346,0,w,8.432,.137,m.pavingDark);
  }
  box(shop,0,4.306,-.068,11.47,8.59,.262,m.graphite);
  k.text(shop,'M Stand',0,4.425,4.534,3.943,.757,m.opal);
  box(shop,-.41,1.024,1.64,7.131,1.626,1.48,m.paving);
  box(shop,-.41,1.86,1.64,7.367,.091,1.623,m.ivory);
  for(let i=-1;i<=1;i++) {
    k.drum(shop(i*2.41,6.25,2.38),.022,4.5,m.graphite,6);
    k.drum(shop(i*2.41,3.94,2.38),.416,.264,m.opal);
  }
}

export function elevations(k:Podium) {
  const {m,p,w,e,inset,office,eastWall,south,terminal}=k;
  const span=(a:Point,b:Point,pattern:number,ground:Paint|'entrance')=>{
    const width=length(a,b), f=run(a,b);
    if(pattern===4)glass(k,f,width);else stone(k,f,width,pattern);
    if(ground==='entrance')entrance(k,f,width);
    else storefront(k,f,width,ground);
  };
  northFront(k);
  // Gongping Road, Tilanqiao corner and the deep retail doorway.
  for(let i=2;i<=8;i++){
    const a=p[i],b=i===8?w[8]:p[i+1];
    span(a,b,[3,4,2,2,0,1,3][i-2],i===3?'entrance':i===4?m.clear:m.vitrine);
  }
  const tea=run(p[4],p[5]);
  k.text(tea,'HEYTEA',0,3.856,.197,3.374,.493,m.opal);
  for(const edge of [office,eastWall])for(let j=1;j<edge.length;j++) {
    const a=edge[j-1],b=edge[j], width=length(a,b),f=run(a,b);
    k.box(f,0,(park+floor)*.5,-.122,width-.012,park-floor+.057,.244,m.paving);
    k.box(f,0,park+.15,-.255,width-.03,.341,.51,m.graphite);
  }
  // A flush return keeps the projecting cornice clear of the west tower's
  // metal rails as the facade turns sharply into the open forecourt.
  const joint=between(w[1],south[0],1.872/length(w[1],south[0]));
  k.box(run(w[1],joint),0,floor+12.661,-.118,1.872,25.322,.236,m.charcoal);
  span(joint,south[0],2,m.vitrine);
  span(south[0],p[16],4,m.clear);
  span(p[16],p[17],4,m.clear);
  span(p[17],p[18],4,'entrance');
  span(p[18],p[19],1,m.vitrine);
  // The southern bays are scaled to their own longer Dongdaming frontage.
  const cuts=[0,.253,.382,.61,.785,1];
  for(let i=1;i<cuts.length;i++) {
    const a=between(p[19],p[20],cuts[i-1]),b=between(p[19],p[20],cuts[i]);
    span(a,b,[3,4,0,2,1][i-1],i===5?m.clear:m.vitrine);
  }
  const lok=run(p[20],inset[0]);
  span(p[20],inset[0],1,m.clear);
  k.text(lok,'LOKAL',0,3.96,.192,3.541,.789,m.opal);
  for(let i=1;i<inset.length;i++)span(inset[i-1],inset[i],4,i===2?'entrance':m.clear);
  span(inset[3],e[9],2,m.vitrine);
  span(e[2],p[25],2,m.vitrine);
  span(p[25],p[26],4,m.vitrine);
  crystal(k,[26,27,28,29,30],[25.96,30.62,33.33,30.92,28.32],[[0,0],[.688,.047],[1.346,-.042],[.278,-.363],[0,0]]);
  span(p[30],p[31],4,'entrance');
  span(p[31],p[32],4,m.clear);
  crystal(k,[32,33,34,35,36],[26.79,32.863,35.84,35.37,27.631],[[0,0],[1.937,-1.542],
    [.755,-3.282],[-.483,-2.792],[0,0]]);
  for(let j=1;j<terminal.length;j++) {
    const a=terminal[j-1],b=terminal[j],f=run(a,b),width=length(a,b);
    if(j===4) {
      const gate=width*.636;
      for(const [l,r] of [[0,gate-4.35],[gate+4.35,width]]) {
        storefront(k,turn(f,(l+r-width)/2,0),r-l,m.vitrine);
      }
      entrance(k,turn(f,gate-width/2,0),8.7);
    } else storefront(k,f,width,m.charcoal);
  }
}
