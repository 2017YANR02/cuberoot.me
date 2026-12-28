import * as THREE from 'three';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { lobby, plaza, type PolyKit } from './space-shanghai-poly-pudong-towers-kit';

// Narrow east path at the level of the adjacent low buildings' first
// floors. Its northern landing is kept clear of the B terrace staircase.
export function polyCourt(k:PolyKit) {
  const {box,m,edge,slab,cylinder,g}=k;
  slab(m.kerb,[[34.6,0],[40,0],[45.1,24.6],[42.67,43.8],[41.92,63.07],
    [37.6,63.07],[37.6,60.61],[38.35,43.8],[40.8,24.6],[33.92,1.42]],.044,lobby);
  const path:Vec3[]=[[39.89,lobby,0],[44.98,lobby,24.6],[42.55,lobby,43.8],[41.8,lobby,62.95],[37.91,lobby,62.95]];
  for(let i=1;i<path.length;i++) {
    const [x,,z]=path[i-1],[u,,v]=path[i];
    const {pane,span,post,band}=edge([x,z],[u,v]);
    const n=Math.ceil(span/1.86);
    pane(m.clear,0,span,lobby+.1,lobby+1.03);
    band(m.graphite,lobby,lobby+.144,-.067,.067);
    band(m.steel,lobby+1.025,lobby+1.08,-.041,.041);
    for(let j=0;j<n;j++) post(j%5===0?m.bronze:m.graphite,j*span/n,.047,lobby+.104,lobby+1.046,-.037,.037);
  }
  function tuft(x:number,y:number,z:number,s:number,flowers=false) {
    const up:Vec3=[x,y,z];
    const leaf=(a:number,h:number,r:number,tint:Members,wide:number) => {
      const c=Math.cos(a),t=Math.sin(a);
      const left:Vec3=[x+s*(r*.44*c+wide*t),y+s*h*.81,z+s*(r*.44*t-wide*c)];
      const right:Vec3=[x+s*(r*.44*c-wide*t),y+s*h*.81,z+s*(r*.44*t+wide*c)];
      const fold:Vec3=[x+s*r*.41*c,y+s*h*.92,z+s*r*.41*t];
      const end:Vec3=[x+s*r*c,y+s*h,z+s*r*t];
      tint.triangle(up,left,fold); tint.triangle(up,fold,right);
      tint.triangle(left,end,fold); tint.triangle(fold,end,right);
    };
    for(let i=0;i<27;i++) leaf(2.404*i,.22+.053*(i%7),.49-.031*(i%7),i%3?m.leaf:m.spring,.047);
    if(flowers) {
      const petal=(a:number,h:number)=>{
        const c=Math.cos(a),t=Math.sin(a);
        const p:Vec3=[x,y+s*h,z];
        const l:Vec3=[x+s*(.063*c+.061*t),y+s*(h+.087),z+s*(.063*t-.061*c)];
        const r:Vec3=[x+s*(.063*c-.061*t),y+s*(h+.087),z+s*(.063*t+.061*c)];
        const end:Vec3=[x+s*.131*c,y+s*(h+.204),z+s*.131*t];
        m.red.triangle(p,l,end);m.red.triangle(p,end,r);
      };
      for(let i=0;i<9;i++) petal(2.405*i,.441+.018*i);
      cylinder(m.spring,x,y+.252*s,z,.016*s,.504*s,.016*s,6);
    }
  }
  function pot(x:number,y:number,z:number,r:number,flowers=false) {
    cylinder(m.graphite,x,y+.65*r,z,r,1.3*r,.77*r,12);
    cylinder(m.deep,x,y+1.285*r,z,r*1.04,.136*r,r*1.04,12);
    tuft(x,y+1.28*r,z,r*2.47,flowers);
  }
  for(const [x,y,z,r] of [[3.02,lobby,57.69,.45],[33.63,lobby,57.69,.45],
    [8.36,plaza,3.79,.52],[26.28,plaza,3.79,.52],[5,plaza,53.12,.45],[29.7,plaza,51.92,.45]]) pot(x,y,z,r);
  // Twin trimmed laurels on the stone landing beside the house number.
  for(const x of [8.11,27.89]) {
    const z=61.68;
    box(m.graphite,x,lobby+.356,z,1.26,.712,1.26);
    box(m.deep,x,lobby+.713,z,1.16,.068,1.16);
    cylinder(m.walnut,x,lobby+1.37,z,.063,1.57,.088,8);
    for(let i=0;i<3;i++) {
      const y=lobby+1.13+i*.544;
      const radius=.846-.124*i;
      for(let j=0;j<7;j++) {
        const phase=j*2.4+i;
        const u=x+radius*.47*Math.cos(phase),v=z+radius*.47*Math.sin(phase);
        const crown=new THREE.DodecahedronGeometry(radius*.57,0).scale(1.09,.746,1.03);
        g.add(crown,(j%4?m.leaf:m.spring).material,[u,y+.061*(j%2),v]);
      }
    }
  }
  for(const [x,z] of [[42.61,19.42],[43.62,26.5],[42.65,34.69],[41.22,46.34],[40.95,54.92]]) {
    box(m.kerb,x,lobby+.248,z,.796,.496,2.8);
    box(m.deep,x,lobby+.505,z,.749,.038,2.74);
    for(let i=-1;i<=1;i++) tuft(x,lobby+.524,z+i*.767,.833);
  }
  const cx=15.3, cz=51.48;
  for(const s of [-1,1]) {
    for(const d of [-1,1]) pot(cx+s*.765,lobby,cz+d*.708,.197,true);
    pot(cx+s*.871,lobby,cz,.204);
    pot(cx,lobby,cz+s*.841,.203,true);
    for(const d of [-1,1]) {
      const x=cx+s*1.451,z=cz+d*1.424;
      cylinder(m.steel,x,lobby+.032,z,.151,.064,.177,10);
      cylinder(m.steel,x,lobby+.389,z,.024,.746,.024,8);
      cylinder(m.graphite,x,lobby+.771,z,.041,.077,.041,8);
    }
    m.graphite.strut([cx+s*1.451,lobby+.753,cz-1.424],[cx+s*1.451,lobby+.753,cz+1.424],.022,4,.054);
    m.graphite.strut([cx-1.451,lobby+.756,cz+s*1.424],[cx+1.451,lobby+.756,cz+s*1.424],.048,4,.022);
  }
  bronzeVessel(k,cx,cz);
}

// Relief, foot, lid, hanging handles and finial are estimates of the
// green vessel visible in the public hall, without replicating inscriptions.
function bronzeVessel({m,g,box,cylinder}:PolyKit,x:number,z:number) {
  const foot=lobby+.638;
  box(m.leather,x,lobby+.304,z,1.012,.608,1.012);
  box(m.deep,x,foot-.021,z,1.071,.043,1.071);
  const ring=(y:number,r:number,d:number,mat=m.jade,n=22) =>
    g.add(new THREE.TorusGeometry(r,d,6,n).rotateX(Math.PI/2),mat.material,[x,foot+y,z]);
  const cast=(h:number,u:number,v:number,a:number,b:number,c:number) =>
    g.add(new THREE.SphereGeometry(1,10,6).scale(a,b,c),m.jade.material,[x+u,foot+h,z+v]);
  const shape=[
    [.008,0],[.329,0],[.375,.045],[.35,.114],[.222,.216],[.164,.237],[.152,.326],
    [.229,.374],[.331,.422],[.427,.54],[.469,.682],[.479,.763],[.406,.847],
    [.41,.883],[.445,.896],[.408,.968],[.26,1.041],[.126,1.065],[.009,1.068],
  ];
  g.add(new THREE.LatheGeometry(shape.map(([r,h])=>new THREE.Vector2(r,h)),28),m.jade.material,[x,foot,z]);
  cylinder(m.jade,x,foot+.546,z,.108,1.072,.108,12);
  for(const [h,r,d] of [[.067,.367,.019],[.284,.168,.024],[.721,.476,.018],[.862,.418,.015],[.918,.435,.018]]) ring(h,r,d);
  for(let i=0;i<14;i++) {
    const a=i*Math.PI/7;
    const p=(a:number,r:number,h:number):Vec3=>[x+r*Math.cos(a),foot+h,z+r*Math.sin(a)];
    m.jade.chain([p(a-.174,.475,.693),p(a-.085,.461,.589),p(a,.411,.492),p(a+.085,.461,.589),p(a+.174,.475,.693)],.03,5);
    m.jade.chain([p(a,.245,.193),p(a,.311,.162),p(a,.368,.118)],.021,4);
    cast(.791,.463*Math.cos(a),.463*Math.sin(a),.045,.046,.045);
  }
  for(const s of [-1,1]) {
    cast(.758,s*.494,0,.113,.104,.126);
    cast(.709,s*.555,.012,.071,.063,.061);
    g.add(new THREE.TorusGeometry(.107,.024,6,14).scale(.79,1.338,1),m.jade.material,[x+s*.539,foot+.576,z+.037]);
    m.jade.chain([[x+s*.469,foot+.784,z],[x+s*.55,foot+.873,z],[x+s*.639,foot+.892,z],[x+s*.594,foot+.806,z]],.047,6);
  }
  cast(1.124,0,0,.187,.113,.125);
  cast(1.251,-.076,0,.102,.105,.096);
  cast(1.225,-.161,.015,.059,.048,.074);
  for(const v of [-.061,.061]) cast(1.318,-.068,v,.031,.054,.037);
  m.jade.chain([[x+.121,foot+1.12,z],[x+.226,foot+1.177,z],[x+.216,foot+1.253,z],[x+.187,foot+1.219,z]],.034,6);
}
