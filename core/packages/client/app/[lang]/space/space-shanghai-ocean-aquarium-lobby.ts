import type { Plan } from './space-shanghai-block';
import { ground as h, entry, returnLift } from './space-shanghai-ocean-aquarium-layout';
import { arc, at, box, column, deck, disk, edge, frame, line, pt, sheet, wall, type Kit, type Station } from './space-shanghai-ocean-aquarium-kit';
import { guards } from './space-shanghai-ocean-aquarium-flights';
import { shoal } from './space-shanghai-ocean-aquarium-marine';

function portal(q:Kit,x:number) {
  const {m}=q,f=frame(x,31.85);
  // A pair of fixed rail stiles from the original north building remains
  // on either side of the slim central mullion. Recess the door leaves
  // next to them, keeping a clear route through each half of the bay.
  deck(m.tread,f,-1.439,1.439,-.031,.221,h+.007);
  for(const s of [-1,1]) {
    const v=f(1.422*s,h,.15);
    const p=frame(x+1.407*s,32.019,s===1?Math.PI*.41:Math.PI*.59);
    m.glass.quad(p(0,h+.067),p(0,2.946),p(1.28,2.946),p(1.28,h+.067));
    for(const t of [.014,1.251])m.steel.strut(p(t,h+.036),p(t,2.953),.056);
    for(const y of [h+.081,1.413,2.925])m.steel.strut(p(0,y),p(1.28,y),.051,4,y===1.413?.026:.083);
    m.steel.chain([p(1.01,.99,.018),p(1.01,.99,.139),p(1.01,2.034,.139),p(1.01,2.034,.018)],.033,8);
    m.steel.strut(v,f(1.422*s,3.06,.15),.072);
    box(m.belt,f,1.413*s,1.54,.017,.08,3.023,.274);
  }
  box(m.steel,f,0,3.018,0,2.904,.101,.278);
  wall(m.glass,f,-1.372,1.372,.138,3.078,3.377);
  // The preserved centre stile reaches the top of the original transom.
  // Mount the direction sign just above it and forward of the fascia.
  box(m.navy,f,0,3.771,.231,1.893,.365,.155);
  q.label(x>12?'IN':'OUT',f,[0,3.776,.318],x>12?.332:.548,.216);
  for(const s of [-1,1]){
    const v=s*.684;
    const y=x>12?3.812:3.726,sign=x>12?1:-1;
    const stripe=x>12?m.cyan:m.warm;
    stripe.triangle(f(v-.074,y,.317),f(v+.074,y,.317),f(v,y+.081*sign,.317));
    wall(stripe,f,v-.025,v+.025,.317,y-.126*sign,y);
  }
  // The existing B5 granite outside is at local .024. Ease the real
  // 200 mm step just at the sill, without repaving the public footway.
  const ramp=frame(x,32.029,Math.PI/2);
  deck(m.steel,ramp,0,.173,-1.452,1.452,h+.01);
  deck(m.tread,ramp,.173,1.225,-1.452,1.452,h+.01,.027);
  for(let i=0;i<8;i++){
    const t=.3+i*.11;
    const e=h+.016-(t-.173)*(h-.017)/1.052;
    deck(m.slate,ramp,t,t+.021,-1.367,1.367,e,e-.004);
  }
  for(const s of [-1,1]){
    box(m.steel,f,1.43*s,.119,.247,.088,.22,.47);
    m.slate.triangle(ramp(.173,.027,s*1.452),ramp(.173,h+.01,s*1.452),ramp(1.225,.027,s*1.452));
  }
}
function desk(q:Kit) {
  const {m}=q;
  const f=frame(4.153,29.22,Math.PI);
  box(m.navy,f,0,h+.501,0,6.167,1,.782);
  box(m.warm,f,0,h+1.027,0,6.286,.085,.941);
  box(m.surf,f,0,h+.518,.405,5.856,.739,.058);
  q.label('INFORMATION',f,[0,h+.55,.441],2.64,.197);
  for(const x of [-2.14,0,2.14]){
    box(m.steel,f,x,h+1.097,-.113,.427,.038,.25);
    box(m.steel,f,x,h+1.26,-.104,.066,.31,.053);
    box(m.navy,f,x,h+1.423,-.1,.602,.346,.06);
    box(m.blue,f,x,h+1.423,-.138,.558,.308,.02);
    for(let j=0;j<5;j++)box(j===4?m.blue:m.warm,f,x-.696,h+1.087+.024*j,.082,.218,.021,.27);
  }
  for(const x of [-2.583,2.583])m.steel.strut(f(x,4.1),f(x,5.54),.026,6);
  box(m.blue,f,0,3.778,0,5.6,.66,.138);
  q.label('TOURIST CENTER',f,[0,3.778,.083],3.094,.243);
}
function checkIn(q:Kit) {
  const {m}=q;
  const f=frame(22.388,28.231,Math.PI/2);
  for(const z of [-2.04,-.65,.65,2.04]) {
    box(m.steel,f,0,h+.469,z,1.011,.914,.213);
    box(m.navy,f,0,h+.947,z,1.035,.074,.225);
    box(m.blue,f,.238,h+.989,z,.228,.016,.146);
    box(m.cyan,f,.25,h+1.002,z,.088,.012,.081);
    box(m.grass,f,.511,h+.761,z,.028,.061,.104);
    for(const s of [-1,1])box(m.slate,f,-.338,h+.538,z+s*.114,.144,.612,.025);
  }
  box(m.blue,f,0,3.414,0,.141,.584,4.514);
  for(const d of [-1.79,1.79])m.steel.strut(f(0,3.705,d),f(0,5.542,d),.023);
  q.label('3F',frame(22.296,28.231,Math.PI/2),[0,3.417,0],.44,.266);
}
function display(q:Kit,f:Station,count:number) {
  const {m}=q;
  const half=.91*count;
  for(let i=0;i<=count;i++)box(m.navy,f,i*1.82-half,h+.713,0,.071,1.425,.662);
  for(const y of [.112,.66,1.178,1.413]){
    box(m.wood,f,0,h+y,0,half*2+.079,.06,.735);
    if(y!==1.413)box(m.cyan,f,0,h+y-.012,.368,half*2-.058,.014,.012);
  }
  for(let i=0;i<count;i++){
    for(let j=0;j<6;j++){
      const x=(i+.131)*1.82-half+j*.261;
      const colour=[m.surf,m.warm,m.stripe,m.blue][(i+j)%4];
      box(colour,f,x,h+.334,0,.224,.381,.395);
      box(m.pearl,f,x,h+.352,.204,.145,.107,.023);
      column(colour,f,x,.064,h+.702,h+.97,.083,7,.063);
      disk(m.steel,f,x,h+.973,.064,.069,7);
    }
  }
}
function store(q:Kit) {
  const {m}=q;
  // The gift shop curves around the return escalators. The two openings
  // in the shopfront lead to the lobby and the individual entrance.
  const arcs=[arc(1.6,-.83,21.62,.38,1.84,17),arc(1.6,-.83,21.62,2.046,2.456,7)];
  for(const ring of arcs){
    edge(m.glass,ring,h+.227,3.815);
    edge(m.navy,ring,h,h+.227);
    edge(m.blue,ring,3.815,5.55);
    for(const y of [h+.249,1.18,3.817])line(m.steel,ring,y,.049);
    line(m.cyan,ring,3.946,.049);
    for(const p of ring)m.steel.strut(pt(p,h+.025),pt(p,3.834),.045);
  }
  for(const [x,z,n,angle] of [[-9.1,9.65,3,.54],[-3.54,6.065,3,-.176],[4.3,7.45,4,.118],[3.2,12.655,3,-.112],[9.42,16.03,2,-.41]]) {
    display(q,frame(x,z,angle),n);
  }
  for(const [x,z] of [[-13.94,9.65],[-1.15,16.24],[9.6,11.48],[18.521,10.957]]) {
    const f=frame(x,z);
    column(m.navy,f,0,0,h,h+.664,.848,16,.713);
    disk(m.wood,f,0,h+.665,0,.843,22);
    column(m.surf,f,0,0,h+.67,h+1.137,.475,16);
    disk(m.warm,f,0,h+1.138,0,.526,16);
    for(let j=0;j<10;j++){
      const a=Math.PI*.2*j;
      box(j%2?m.gold:m.rust,f,.62*Math.cos(a),h+.802,.62*Math.sin(a),.156,.25,.137);
    }
  }
  box(m.blue,at,-6.348,3.497,18.899,3.833,.519,.129);
  for(const x of [-7.704,-5.06])m.steel.strut(at(x,3.742,18.898),at(x,5.55,18.898),.024);
  q.label('GIFT SHOP',at,[-6.348,3.497,18.979],2.44,.247);
}
function ceiling(q:Kit) {
  const {m}=q;
  for(const [cx,cz,r,a,b] of [[1.6,-.83,22.79,1.011,2.5],[1.6,-.83,18.27,1.09,2.517],
    [1.6,-.83,12.69,.962,2.3],[1.6,-.83,25.74,1.013,2.188]]){
    const points=arc(cx,cz,r,a,b,29);
    line(m.navy,points,5.407,.184);
    line(m.cyan,points,5.306,.047);
  }
  for(let i=0;i<24;i++){
    const t=i*.063+1.011,u=1.6+22.797*Math.cos(t),v=-.83+22.797*Math.sin(t);
    const f=frame(u,v);
    disk(m.pearl,f,0,5.275,0,.128,12);
  }
  for(let i=0;i<48;i++) {
    const t=.223*i;
    const x=10.7+4.16*Math.cos(t), z=25.47+1.15*Math.sin(t);
    const y=4.21+.388*Math.cos(.408*i);
    shoal(q,at,x,y,z,.57+.103*Math.sin(.636*i),t+Math.PI/2,i%6===0?'gold':'silver');
    if(i%3===0)m.steel.strut(at(x,y+.014,z),at(x,5.55,z),.011);
  }
}
export function arrivals(q:Kit) {
  const {m}=q;
  const lobby:Plan=[[-18.86,1.39],[27.88,1.39],[27.88,31.816],[-18.86,31.816]];
  sheet(m.warm,lobby,h,[returnLift.slot(h).points]);
  sheet(m.belt,lobby,5.55,[entry.slot(5.55).points],false);
  edge(m.blue,[lobby[3],lobby[0],lobby[1],lobby[2]],h,5.55);
  edge(m.slate,[lobby[3],[0,31.816]],h,5.55);
  for(const x of [10.18,16.5]){
    portal(q,x);
    deck(m.slate,at,x-1.457,x+1.457,30.209,31.819,h+.006);
    for(let i=0;i<8;i++)deck(m.steel,at,x-1.409,x+1.409,30.317+i*.173,30.337+i*.173,h+.012);
  }
  for(const x of [3.86,7.02,13.34,19.66]) {
    box(m.navy,at,x,1.709,31.419,3.11,3.318,.083);
    box(m.blue,at,x,1.807,31.363,2.898,2.945,.037);
    for(const i of [-1,0,1])m.steel.strut(at(x+1.447*i,h,31.321),at(x+1.447*i,3.417,31.321),.053);
  }
  for(const x of [-15.5,-9.2,1.5,20.98]) {
    const f=frame(x,4.171);
    column(m.slate,f,0,0,h,5.545,.422,16);
    for(const y of [.412,3.89,4.117])column(m.steel,f,0,0,y,y+.043,.439,16);
  }
  desk(q);
  store(q);
  checkIn(q);
  guards(q,returnLift,h);
  ceiling(q);
}
