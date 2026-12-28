import * as THREE from 'three';
import { localFace, panel, type Face, type Plan } from './space-shanghai-block';
import { liftDoor } from './space-shanghai-bund13-memory';
import { cx,cz,floor,octagon,type Kit } from './space-shanghai-bund13-kit';

const halfWidth=7.154, back=9.55, pi=Math.PI;
type Mat=THREE.Material;
const signs=[-1,1];

function floorTile(k: Kit) {
  const {box,draw,m}=k;
  const front=.855, end=back+.05;
  box(m.ivory,cx,floor-.088,(front+end)/2,2*halfWidth,.176,end-front);
  // A real threshold joins the interior to the old -0.101 m landing edge.
  box(m.limestone,0,.211,.374,3.175,.184,.964);
  box(m.gold,0,.302,.748,3.131,.012,.023);
  const d=draw((x,z,h=0)=>[cx+x,floor+h,cz-z]);
  const ring=(plan:Plan,mat:Mat,w:number,relief:number)=>d.line(mat,[...plan,plan[0]],w,relief);
  const race=(a:number,b:number):Plan=>octagon(b).map(([x,z])=>[x+Math.sign(x)*(a-b),z]);
  for(const border of [3.184,3.302,3.807,3.97])
    ring(race(border+2.589,border),m.black,border===3.302?.085:.045,.0028);
  // The displayed sample consists of black squares set in a white field.
  const path=race(6.153,3.554);
  for(let i=0;i<8;i++){
    const [a,b]=path[i], [u,v]=path[(i+1)%8];
    const n=Math.round(Math.hypot(u-a,v-b)/.286);
    const step=Math.hypot(u-a,v-b)/n;
    const c=(u-a)/(n*step),s=(v-b)/(n*step);
    for(let j=0;j<n;j++){
      const x=a+(u-a)*(j+.5)/n,z=b+(v-b)*(j+.5)/n;
      const square=(size:number) => octagon(size).map(([l,r]):[number,number]=>[x+c*l-s*r,z+s*l+c*r]);
      d.shape(m.black,square(.109),.0037);
      d.shape(m.ivory,square(.061),.0048);
    }
  }
  // Fine joints on the walkable surface. Both directions run with the
  // stonework instead of world north, including below the pedestal.
  for(let j=-155;j<=155;j++) d.rect(m.mist,.046*j,cz-(front+end)/2,.00145,end-front-.014,.0011);
  for(let j=-94;j<=94;j++) d.rect(m.mist,0,.046*j,14.268,.00145,.0016);
}

function pilaster(k: Kit, f: Face, sconce: boolean) {
  const {m,g,draw}=k;
  const tile=(mat:Mat,u:number,y:number,d:number,w:number,h:number,t:number)=>
    panel(g,f,[w,h,t],[u,y,d],mat);
  tile(m.black,0,.477,.101,.717,.332,.252);
  tile(m.navy,0,.646,.095,.74,.055,.275);
  tile(m.limestone,0,1.921,.09,.64,2.53,.207);
  tile(m.milk,0,3.266,.1,.689,.211,.249);
  tile(m.gold,0,3.175,.218,.702,.037,.041);
  tile(m.black,0,3.514,.079,.842,.065,.326);
  tile(m.milk,0,3.407,.1,.739,.122,.273);
  const face=draw((u,v,h=0)=>f(u,v,.24+h));
  for (const s of signs) {
    tile(m.gold,s*.283,1.93,.203,.012,2.486,.014);
    tile(m.caramel,s*.297,1.93,.195,.008,2.47,.012);
    const meander=draw((u,v,h=0)=>f(u,v,.204+h));
    for (let j=0;j<22;j++){
      const x=s*.265,y=.715+j*.108;
      meander.line(m.caramel,[[x-.011,y],[x+.018,y],[x+.018,y+.08],[x-.019,y+.08],
        [x-.019,y+.035],[x,y+.035],[x,y+.056]],.005,.003);
    }
    for(let j=0;j<4;j++)face.petal(m.limestone,[s*.229,3.193],[s*(.188+j*.051),3.459],.051,.004,.044);
    face.line(m.gold,[[s*.076,3.188],[s*.129,3.226],[s*.164,3.211],[s*.181,3.236]],.014,.012);
  }
  for(let j=-4;j<=4;j++){
    const a=j*.289;
    face.petal(m.milk,[0,3.184],[.152*Math.sin(a),3.244+.166*Math.cos(a)],.044,.009,.045);
  }
  if (!sconce) return;
  tile(m.navy,0,2.815,.224,.083,.27,.066);
  for(const s of signs) {
    const path=[f(0,2.861,.237),f(.029*s,2.731,.304),f(.114*s,2.704,.353),
      f(.144*s,2.747,.396),f(.144*s,2.803,.4)];
    const curve=new THREE.CatmullRomCurve3(path.map(p=>new THREE.Vector3(...p)));
    g.add(new THREE.TubeGeometry(curve,9,.012,6,false),m.navy);
    const [x,y,z]=f(.144*s,2.791,.4);
    k.spin(m.caramel,x,y,z,[[.019,0],[.048,.034],[.059,.05],[.06,.061]],10);
    k.spin(m.wick,x,y,z,[[.041,.052],[.064,.082],[.059,.204],[.035,.279],[.009,.31]],12);
    g.add(new THREE.CircleGeometry(.009,12).rotateX(-pi/2),m.wick,[x,y+.31,z]);
  }
  k.light(f(0,2.956,.489));
}

function sideDoor(k:Kit,f:Face,u:number,width:number) {
  const {m,g}=k;
  const panelAt=(mat:Mat,x:number,y:number,z:number,w:number,h:number,d:number)=>
    panel(g,f,[w,h,d],[x+u,y,z],mat);
  panelAt(m.black,0,1.61,.026,width,2.618,.064);
  panelAt(m.wood,0,2.922,.128,width+.134,.167,.148);
  panelAt(m.navy,0,3.017,.139,width+.258,.068,.17);
  for(const s of signs){
    const mid=width*s*.235;
    panelAt(m.wood,s*width/2,1.61,.084,.142,2.614,.18);
    panelAt(m.wood,mid,1.601,.073,width*.441,2.542,.07);
    panelAt(m.black,mid,1.953,.12,width*.333,1.505,.027);
    panelAt(m.shadow,mid,1.97,.131,width*.294,1.415,.017);
    panelAt(m.gold,mid,2.71,.153,width*.341,.019,.018);
    panelAt(m.navy,mid,.744,.118,width*.333,.659,.039);
    panelAt(m.caramel,mid,.735,.132,width*.288,.58,.034);
    panelAt(m.gold,.094*s,1.457,.19,.028,.368,.043);
    for (const y of [1.294,1.625]) panelAt(m.gold,.094*s,y,.156,.029,.027,.088);
  }
}

function cove(k:Kit,f:Face,length:number){
  const {g,m}=k;
  for(const [y,d,w,h,mat] of [
    [3.544,.121,.323,.059,m.milk],[3.61,.105,.238,.074,m.strip],
    [3.677,.139,.346,.052,m.plaster],[3.754,.12,.297,.095,m.limestone],
    [3.844,.184,.419,.082,m.milk],
  ] as const) panel(g,f,[length,h,w],[0,y,d],mat);
  const count=Math.floor(length/.88);
  for(let j=0;j<count;j++) panel(g,f,[.017,.08,.02],[(j+.5-count*.5)*length/count,3.611,.228],m.navy);
}

function architrave(k:Kit) {
  const {box,m}=k;
  const span=4.102, near=cz-span, far=cz+span;
  for(const s of signs) {
    box(m.plaster,cx+s*(halfWidth+span)/2,3.952,(back+.847)/2,halfWidth-span,.13,back-.847);
    box(m.milk,cx+s*(span+.071),3.821,cz,.142,.16,2*span+.25);
    box(m.ochre,cx+s*(span+.043),3.774,cz,.015,.083,2*span+.185);
    box(m.milk,cx,3.798,cz+s*(span+.072),2*span,.185,.147);
    for(const z of [cz-.05,cz-2.887,cz+2.769]){
      box(m.plaster,cx+s*(span+halfWidth)/2,3.819,z,halfWidth-span,.167,.167);
      box(m.limestone,cx+s*(span+halfWidth)/2,3.752,z,halfWidth-span-.157,.043,.114);
    }
    for (const radius of [4.44,6.74])box(m.ochre,cx+s*radius,3.878,cz,.041,.022,7.666);
  }
  box(m.plaster,cx,3.958,(near+.842)/2,span*2,.142,near-.842);
  box(m.plaster,cx,3.956,(far+back)/2,span*2,.138,back-far);
}

export function maritimeHall(k:Kit) {
  const {m,box}=k;
  floorTile(k);
  architrave(k);
  // The three recessed doors already exist in the façade. Return to the
  // back of each jamb, leaving the middle opening entirely unobstructed.
  const east=(x:number)=>localFace(x,.862,0);
  for(const x of [-4,4]){
    box(m.wood,x,1.977,.89,3.127,3.344,.075);
    sideDoor(k,east(x),0,2.174);
  }
  for(const x of [-2,2]){
    box(m.limestone,x,1.997,.926,.818,3.396,.16);
    pilaster(k,east(x),true);
  }
  for(const [a,b] of [[cx-halfWidth,-5.57],[5.57,cx+halfWidth]])
    box(m.limestone,(a+b)/2,1.986,.914,b-a,3.371,.169);
  box(m.plaster,cx,3.75,.951,2*halfWidth,.361,.184);
  box(m.wood,0,3.114,.855,3.212,.952,.107);
  for(const s of signs){
    box(m.wood,1.525*s,1.507,.907,.159,2.405,.17);
    box(m.caramel,1.458*s,1.507,.997,.031,2.4,.037);
  }
  box(m.caramel,0,2.696,.932,3.033,.061,.095);
  cove(k,localFace(cx,.868,0),2*halfWidth);
  cove(k,localFace(cx,back,pi),2*halfWidth);
  for(const s of signs){
    const x=cx+s*halfWidth;
    const f=localFace(x,(back+.854)/2,s*pi/2);
    box(m.limestone,x+.116*s,1.988,(back+.833)/2,.239,3.396,back-.833);
    box(m.black,x-.012*s,.484,(back+.86)/2,.074,.355,back-.86);
    for(let j=-5;j<=5;j++) panel(k.g,f,[.008,2.914,.017],[j*.761,2.115,.005],m.shadow);
    if(s===1) sideDoor(k,f,s*2.039,1.393);
    for(const offset of [-3.93,-.066,3.904]) {
      const [u,,v]=f(offset,0,.01);
      pilaster(k,localFace(u,v,s*pi/2),offset!==-3.93);
    }
    cove(k,f,back-.85);
    const w=halfWidth-3.318;
    box(m.limestone,cx+s*(3.318+w/2),2.061,back+.131,w,3.586,.267);
    box(m.black,cx+s*(3.318+w/2),.476,back-.034,w,.343,.115);
    for (const a of [3.601,4.383,6.774])pilaster(k,localFace(cx+s*a,back,pi),a===4.383);
  }
  box(m.limestone,cx,3.727,back+.051,6.732,.388,.31);
  // The 2025 listening-post image shows 2, 3 and 4 in a row. Model this
  // one bank only. The four doors here do not represent all ten lifts.
  const end=13.744, length=end-back, centre=(end+back)/2;
  const liftHalf=4.192;
  box(m.ivory,cx,floor-.085,(end+back+.05)/2,liftHalf*2,.17,length-.05);
  box(m.plaster,cx,3.76,centre,liftHalf*2,.263,length);
  for(const s of signs) {
    const f=localFace(cx+s*liftHalf,centre,s*pi/2);
    box(m.limestone,cx+s*(liftHalf+.115),1.979,centre,.237,3.362,length);
    box(m.black,cx+s*(liftHalf-.012),.472,centre,.073,.336,length);
    box(m.black,cx+s*(liftHalf-.423),floor+.002,centre,.078,.004,length);
    sideDoor(k,f,0,2.007);
    for(const u of [-1.569,1.569]) {
      const [x,,z]=f(u,0,.018);
      pilaster(k,localFace(x,z,s*pi/2),u*s>0);
    }
    cove(k,f,length);
    box(m.strip,cx+s*1.978,3.579,centre,.066,.049,length-.216);
  }
  box(m.limestone,cx,1.96,end+.075,liftHalf*2+.12,3.32,.16);
  for(let j=-2;j<=2;j++) {
    box(m.strip,cx,3.568,centre+j*.768,3.924,.058,.696);
    box(m.navy,cx,3.547,centre+j*.768+.369,4.09,.069,.026);
  }
  const f=localFace(cx,end,pi);
  for(let j=0;j<4;j++)liftDoor(k,f,(j-1.5)*2.027,j+1);
  for(let j=-2;j<=2;j++)panel(k.g,f,[.012,2.99,.021],[j*2.027,1.871,.005],m.mist);
  cove(k,f,2*liftHalf);
}
