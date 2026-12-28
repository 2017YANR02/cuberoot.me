import type { Face, Plan } from './space-shanghai-block';
import { arc, axis, clipped, east, first, frieze, last, left, loop, middle, north, pi, rect,
  right, roof, roomH, rotate, run, shift, signs, south, span, tau, west,
  type Room } from './space-shanghai-bund-russo-gold-kit';
import { lightAxes } from './space-shanghai-bund-russo-gold-lights';

// Pilasters and overdoors use the same cast leaf, with a high ridge
// across each pair of tips and the gold set forward of the dark bed.
function capital(k:Room,f:Face,u:number,v:number,r:number) {
  const {m,fill,stroke,acanthus,fan}=k;
  const at:Face=(x,y,z=0)=>f(u+r*x,v+r*y,r*z);
  const p:Plan=[[-.152,-.218],[.152,-.218],[.247,-.023],[.247,.047],[-.247,.047],[-.247,-.023]];
  fill(at,p,.101,m.band);
  for(const s of signs){
    stroke(at,[[s*.031,-.068],[s*.094,-.022],[s*.181,-.008],[s*.223,-.047],
      [s*.214,-.103],[s*.166,-.118],[s*.144,-.078],[s*.178,-.064]],.133,.033,m.gilt);
    for(const i of [0,1]) {
      acanthus(at,[0,-.212],[s*(.067+.096*i),-.064-i*.071],.038,.137,m.gilt,.042);
      acanthus(at,[s*.097,-.154],[s*(.159+i*.054),-.037-i*.019],.029,.151,m.bright,.021);
    }
  }
  fan(at,0,-.048,.167,arc(0,-.048,.049,.049,9),m.bright,.041);
  for(const [y,w,h] of [[-.21,.33,.024],[.047,.521,.032]])k.mould(at,0,y,.08,w,h,.119,m.gilt);
}

export function pilaster(k:Room,f:Face,x:number,width=.342) {
  const {m,part,sheet}=k;
  const mid=shift(f,x),h=frieze-.199;
  part(mid,0,h/2,.094,width,h,.129,m.plaster);
  part(mid,0,.116,.149,width+.059,.232,.136,m.relief);
  part(mid,0,1.364,.111,width+.06,.097,.197,m.plaster);
  sheet(mid,0,h/2+.206,.161,width-.076,h-1.064,m.wall);
  capital(k,shift(mid,0,0,.076),0,frieze-.014,width/.342);
}

export function tablet(k:Room,f:Face,u:number,v:number,w:number,h:number) {
  const {m,stroke,fill}=k;
  const p=clipped(u,v,w,h,Math.min(.111,h*.212));
  fill(f,p,.014,m.wall);
  stroke(f,loop(p),.022,.038,m.plaster);
  stroke(f,loop(clipped(u,v,w-.064,h-.058,Math.min(.084,h*.193))),.025,.014,m.relief);
}

function festoon(k:Room,f:Face) {
  const {m,acanthus,stroke,fan}=k;
  const p:Plan=[[.012,-.051],[.131,-.085],[.236,-.078],[.34,-.02],[.377,.053],
    [.346,.093],[.308,.079],[.297,.042],[.335,.028]];
  for(const s of signs){
    stroke(f,p.map(([x,y])=>[x*s,y]),.009,.024,m.gilt);
    acanthus(f,[s*.154,-.077],[s*.262,.077],.034,.013,m.gilt,.037);
    acanthus(f,[s*.247,-.081],[s*.441,-.074],.025,.012,m.brass,.028);
    acanthus(f,[s*.397,-.024],[s*.497,.073],.022,.019,m.bright,.022);
    acanthus(f,[0,-.045],[s*.092,.103],.033,.023,m.gilt,.038);
  }
  fan(f,0,-.027,.022,arc(0,-.027,.041,.077,8),m.bright,.043);
}

function cornice(k:Room,f:Face,w:number) {
  const {m,mould,part,sheet,acanthus}=k;
  const row=shift(f,0,frieze);
  for(const [y,h,z,t,mat] of [[0,.052,.006,.176,m.plaster],[.052,.076,.029,.156,m.gilt],
    [.099,.027,.036,.173,m.bright],[.237,.257,.021,.109,m.band],[.377,.039,.037,.17,m.brass],
    [.419,.052,.07,.183,m.gilt],[.487,.081,.035,.181,m.relief],[.547,.052,.069,.283,m.bright],
    [.594,.051,.141,.244,m.plaster]] as const)mould(row,0,y,z,w,h,t,mat);
  const n=Math.round((w-.779)/1.18),spacing=(w-.779)/n;
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*spacing;
    festoon(k,shift(row,x,.232,.137));
  }
  for(const s of signs){
    const b=shift(row,s*(w*.5-.318),.281,.14);
    part(b,0,0,.042,.253,.384,.151,m.brass);
    for(let i=-1;i<=1;i++)
      acanthus(b,[0,-.226],[i*.113,.156],.062,.153,m.gilt,.071);
    for(const sign of signs)
      acanthus(b,[sign*.076,.123],[sign*.133,-.128],.046,.19,m.bright,.037);
  }
  const teeth=Math.round((w-.561)/.166);
  for(let i=0;i<teeth;i++) {
    const x=(i-(teeth-1)/2)*(w-.561)/teeth;
    sheet(row,x,.483,.224,.072,.067,m.band);
    k.mould(row,x,.534,.201,.082,.042,.058,m.gilt);
  }
}

function rosette(k:Room,f:Face,u:number,v:number,r:number,n:number) {
  const {m,fan,ring,acanthus}=k;
  const at=shift(f,u,v),c=(a:number)=>arc(0,0,r*a,r*a,n*2);
  fan(at,0,0,.024,c(1),m.relief);
  ring(at,c(1),c(.932),.04,.093,m.gilt);
  ring(at,c(.935),c(.862),.093,.042,m.bright);
  ring(at,c(.733),c(.648),.087,.102,m.brass);
  for(let i=0;i<n;i++){
    const face=rotate(at,i*tau/n);
    acanthus(face,[0,.182*r],[0,.916*r],r*.137,.082,i%2?m.bright:m.gilt,.073);
    acanthus(face,[0,.164*r],[.086*r,.617*r],r*.074,.117,m.brass,.041);
  }
  fan(at,0,0,.127,c(.353),m.gilt,.071);
  fan(at,0,0,.175,c(.207),m.bright,.033);
}

export function gildedCeiling(k:Room) {
  const {m,box,ring,stroke}=k;
  cornice(k,east(axis,first),span);cornice(k,west(axis,last),span);
  cornice(k,left(north,middle),run);cornice(k,right(south,middle),run);
  box(axis,roomH+.039,middle,span+.126,.078,run+.109,m.plaster);
  const f=roof(axis,roomH,middle);
  // Miter the entire cove as one loop, including the fine gilded returns.
  const border=(t:number)=>loop(rect(0,0,span-2*t,run-2*t));
  const profile=[[.18,.421,m.wall],[.381,.316,m.plaster],[.4,.269,m.brass],[.423,.26,m.bright],
    [.449,.227,m.gilt],[.481,.191,m.relief],[.573,.13,m.plaster],[.628,.103,m.wall],
    [.668,.083,m.relief],[.692,.119,m.gilt],[.72,.117,m.bright],[.737,.066,m.brass],
    [.767,.018,m.plaster]] as const;
  for(let i=1;i<profile.length;i++){
    const [u,a]=profile[i-1],[v,b,mat]=profile[i];
    ring(f,border(u),border(v),a,b,mat);
  }
  const inner=(t:number)=>loop(clipped(0,0,span-2*t,run-2*t,.092+1.475-t));
  ring(f,inner(1.338),inner(1.379),.021,.067,m.bright);
  ring(f,inner(1.379),inner(1.433),.067,.084,m.gilt);
  ring(f,inner(1.433),inner(1.461),.084,.023,m.brass);
  stroke(f,inner(1.528),.012,.056,m.relief);
  stroke(f,inner(1.549),.014,.018,m.gilt);
  for(const s of signs){
    for(const t of signs)rosette(k,f,s*(span/2-1.079),t*(run/2-1.081),.419,16);
    for(let j=-1;j<=1;j++)festoon(k,shift(f,j*1.221,s*(run/2-1.051),.018));
    for(let j=-3;j<=3;j++)festoon(k,rotate(shift(f,s*(span/2-1.061),j*1.147,.022),s*pi/2));
  }
  for(const d of lightAxes)rosette(k,f,0,d-middle,.453,16);
}
