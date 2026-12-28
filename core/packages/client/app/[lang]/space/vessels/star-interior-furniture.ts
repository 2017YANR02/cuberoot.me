import * as THREE from 'three';
import { box, mesh, rod, type ShipKit } from './kit';
import { levels, rounded, slab, starMaterials } from './star-decks';

export function salonFinishes(kit:ShipKit) {
  return {
    ...starMaterials(kit),
    pearl:kit.paint(0xf6e7cf,.38,.05),
    ash:kit.paint(0xc99361,.65,.03),
    maple:kit.paint(0xb47f55,.65,.04),
    brass:kit.paint(0xd6a264,.29,.68),
    sea:kit.paint(0x386f76,.82,.03),
    velvet:kit.paint(0xb9624b,.86,.02),
    night:kit.paint(0x182537,.56,.08),
    linen:kit.paint(0xdcbf9a,.78,.02),
    amber:kit.lamp(0xffba67,1.53),
    silk:kit.lamp(0xffe9c0,.46),
    indigo:kit.lamp(0x756dcc,.69),
  };
}
export type Salon = ReturnType<typeof salonFinishes>;
const pi = Math.PI;
const sides = [-1,1];

// A bent plywood back has a high centre and lower rolled ends. The wider
// banquettes use the same arc section, split into upholstery and a plinth.
function crescent(inner:number,outer:number,arc:number,height:number,n:number,drop=0) {
  const path=new THREE.Shape();
  const a=-pi/2-arc,b=-pi/2+arc;
  path.absarc(0,0,outer,a,b,false);
  path.absarc(0,0,inner,b,a,true);
  path.closePath();
  const geo=new THREE.ExtrudeGeometry(path,{depth:height,bevelEnabled:false,curveSegments:n});
  geo.rotateX(-pi/2);
  if(drop) {
    const p=geo.attributes.position;
    const tint=new THREE.BufferAttribute(new Float32Array(3*p.count),3);
    for(let i=0;i<p.count;i++) {
      const u=Math.atan2(p.getX(i),p.getZ(i))/arc;
      const light=.67+.33*(p.getY(i)/height);
      tint.setXYZ(i,light,light,light);
      p.setY(i,p.getY(i)*(1-u*u*drop));
    }
    geo.setAttribute('color',tint);
    geo.computeVertexNormals();
  }
  return geo;
}

export function fittings(m:Salon) {
  // All identical curved parts share their construction geometry.
  const back=crescent(.228,.282,1.31,.403,4,.53);
  const shoe=crescent(.948,1.44,1.154,.302,8);
  const toe=crescent(.935,.953,1.154,.029,8);
  const bench=crescent(.864,1.496,1.194,.153,8);
  const bolster=crescent(1.347,1.502,1.194,.528,8,.25);
  const shade=new THREE.CylinderGeometry(.057,.093,.096,9);
  const stemware=new THREE.CylinderGeometry(.039,.021,.069,7);
  const glassBase=new THREE.CircleGeometry(.032,8).rotateX(-pi/2);
  const seatPad=new THREE.CylinderGeometry(.236,.225,.087,12);
  // Soft contact under each table uses the underlying carpet or deck finish
  // and the existing vertex-colour pass, with no extra transparency layer.
  const contact=new THREE.CircleGeometry(1,16).rotateX(-pi/2);
  const falloff=new THREE.BufferAttribute(new Float32Array(contact.attributes.position.count*3).fill(1),3);
  falloff.setXYZ(0,.42,.42,.42);
  contact.setAttribute('color',falloff);
  const place=(g:THREE.Group,x:number,y:number,z:number,angle:number)=>{
    const part=new THREE.Group();
    part.position.set(x,y,z);
    part.rotation.y=angle;
    g.add(part);
    return part;
  };

  function glass(g:THREE.Group,x:number,y:number,z:number) {
    mesh(g,m.steel,glassBase).position.set(x,y+.002,z);
    rod(g,m.steel,[x,y,z],[x,y+.069,z],.005,5);
    mesh(g,m.glass,stemware).position.set(x,y+.101,z);
  }

  function chair(g:THREE.Group,x:number,y:number,z:number,angle:number,fabric:THREE.Material) {
    const c=place(g,x,y,z,angle);
    for(const s of sides)for(const t of sides) {
      box(c,m.walnut,[s*.158,.207,t*.158],[.032,.418,.032],[-t*.14,0,s*.14]);
    }
    mesh(c,fabric,seatPad).position.y=.443;
    mesh(c,fabric,back).position.y=.414;
  }

  function table(g:THREE.Group,x:number,y:number,z:number,r:number,h:number) {
    rod(g,m.brass,[x,y,z],[x,y+.034,z],r*.51,10);
    rod(g,m.frame,[x,y+.034,z],[x,y+h-.064,z],.046,7);
    rod(g,m.brass,[x,y+h-.068,z],[x,y+h-.045,z],r+.008,14);
    rod(g,m.pearl,[x,y+h-.045,z],[x,y+h,z],r,14);
    const top=y+h;
    rod(g,m.brass,[x,top,z],[x,top+.014,z],.069,8);
    rod(g,m.brass,[x,top,z],[x,top+.166,z],.014,6);
    mesh(g,m.warm,shade).position.set(x,top+.183,z);
    for(const s of sides)glass(g,x+r*.39*s,top,z+r*.47*s);
  }

  function cafe(g:THREE.Group,x:number,y:number,z:number,gallery:boolean) {
    const r=gallery?.398:.56;
    const shadow=mesh(g,m.sea,contact);
    shadow.position.set(x,y+.002,z);
    shadow.scale.set(gallery?.59:1.051,1,1.051);
    table(g,x,y,z,r,.742);
    const count=gallery?2:4;
    for(let i=0;i<count;i++) {
      const angle=2*pi*i/count+(gallery?0:pi/4);
      const u=x+(r+.273)*Math.sin(angle),v=z+(r+.273)*Math.cos(angle);
      chair(g,u,y,v,angle,gallery?m.sea:m.linen);
    }
  }

  function booth(g:THREE.Group,x:number,y:number,z:number,side:number) {
    const b=place(g,x,y,z,side*pi/2);
    const shadow=mesh(b,m.teak,contact);
    shadow.position.set(0,.002,.169);
    shadow.scale.set(1.465,1,1.302);
    mesh(b,m.walnut,shoe);
    mesh(b,m.amber,toe).position.y=.213;
    mesh(b,m.linen,bench).position.y=.302;
    mesh(b,m.velvet,bolster).position.y=.452;
    for(const s of sides) {
      box(b,m.sea,[s*.865,.643,.774],[.421,.409,.156],[-.16,s*.78,0]);
      chair(b,s*.475,0,-.694,s*2.66,m.linen);
    }
    table(b,0,0,0,.507,.602);
  }

  // Longitudinal service counter. The aisle between the counter and the
  // lighted bottle wall opens at each end, clear of the stair landings.
  function bar(g:THREE.Group,y:number) {
    const bar=place(g,2.024,y,12.612,0);
    slab(bar,m.walnut,rounded(.337,-1.754,1.754,.244,5),.982,.982);
    slab(bar,m.amber,rounded(.356,-1.769,1.769,.251,5),1.016,.034);
    slab(bar,m.pearl,rounded(.401,-1.821,1.821,.294,5),1.092,.076);
    for(let i=-12;i<=12;i++)box(bar,m.teak,[-.344,.53,i*.118],[.026,.868,.041]);
    rod(bar,m.brass,[-.478,.162,-1.487],[-.478,.162,1.487],.026,8);
    for(const z of [-1.415,0,1.415])rod(bar,m.brass,[-.478,.162,z],[-.314,.162,z],.017,6);
    // The drip tray and twin taps face the staff side of the counter.
    box(bar,m.frame,[.093,1.097,.63],[.392,.01,.542]);
    for(let j=0;j<7;j++)box(bar,m.steel,[.102,1.104,.42+.07*j],[.355,.009,.026]);
    rod(bar,m.brass,[-.143,1.092,.63],[-.143,1.521,.63],.047,10);
    rod(bar,m.brass,[-.143,1.493,.448],[-.143,1.493,.812],.045,10);
    for(const z of [.512,.748]) {
      rod(bar,m.steel,[-.143,1.493,z],[.051,1.493,z],.024);
      rod(bar,m.steel,[.051,1.493,z],[.051,1.419,z],.019);
      rod(bar,m.walnut,[-.026,1.493,z],[-.011,1.616,z],.019);
    }
    for(let j=0;j<4;j++)glass(bar,.051,1.092,-.96+j*.133);
    box(bar,m.walnut,[1.6,1.324,0],[.173,2.648,3.658]);
    box(bar,m.silk,[1.498,1.788,0],[.047,1.515,3.482]);
    box(bar,m.teak,[1.424,.515,0],[.371,1.03,3.57]);
    for(let i=0;i<3;i++) {
      const h=1.053+i*.487;
      box(bar,m.brass,[1.367,h-.018,0],[.285,.036,3.55]);
      for(let j=-6;j<=6;j++) {
        if((j+2*i)%5===0)continue;
        const u=1.365,z=j*.241,fill=(j+i)%3?m.sea:m.velvet;
        const top=h+.169+.048*((j+6+i)%3);
        rod(bar,fill,[u,h,z],[u,top,z],.049,7);
        rod(bar,fill,[u,top,z],[u,top+.085,z],.022,6);
        box(bar,m.pearl,[u-.049,h+.097,z],[.005,.076,.061]);
      }
    }
  }
  return { cafe,booth,bar,chair };
}

// A bronze screen on the passenger side of the bridge bulkhead. It stops
// short of the working access door at x=3.8 and leaves the glazing clear.
export function loungeWall(g:THREE.Group,m:Salon) {
  const [,,bridge,sun]=levels;
  const wall=new THREE.Group();
  wall.position.set(-.754,bridge,-4.895);
  g.add(wall);
  box(wall,m.ash,[0,1.409,.028],[8.64,2.818,.056]);
  box(wall,m.sea,[0,1.456,.065],[4.91,2.158,.036]);
  for(const s of sides) {
    for(let i=0;i<13;i++) {
      const x=s*(2.544+i*.139);
      box(wall,i===4?m.warm:m.walnut,[x,1.407,.084],[.06,2.814,.061]);
    }
    box(wall,m.brass,[s*2.464,1.45,.095],[.043,2.239,.042]);
    box(wall,m.brass,[0,1.45+s*1.094,.095],[4.916,.043,.042]);
    box(wall,m.warm,[0,1.45+s*1.055,.092],[4.825,.019,.014]);
  }
  rod(wall,m.brass,[0,1.508,.081],[0,1.508,.116],.815,44);
  rod(wall,m.silk,[0,1.508,.116],[0,1.508,.125],.743,44);
  for(let i=-12;i<=12;i++) {
    const x=i*.145,h=.407+.138*Math.sin(i*.54)+.057*Math.cos(i*1.82);
    box(wall,m.sea,[x,1.229,.139],[.072,h,.033]);
    box(wall,m.brass,[x,1.235,.161],[.031,h-.047,.022]);
  }
  const upper=rounded(2.326,-3.8,5.67,1.61,6);
  const lower=rounded(2.25,-3.724,5.594,1.534,6);
  slab(g,m.brass,upper,sun-.18,.121,[lower]);
  slab(g,m.warm,lower,sun-.18,.105,[rounded(2.134,-3.608,5.478,1.418,6)]);
}
