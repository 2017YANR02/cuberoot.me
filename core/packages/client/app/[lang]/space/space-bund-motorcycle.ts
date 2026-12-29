import * as THREE from 'three';
import type { TravelKit } from './space-bund-traveller';
import type { BundJourney } from './space-bund-journey';
import { motorcycleSize } from './space-motorcycle-drive';
import { motorcycleMirrors } from './space-motorcycle-mirrors';

type P = [number, number, number];
type Part = THREE.Group;
type Finish = THREE.MeshStandardMaterial;
type Rib = [number, number, number, number]; // z, centre height, half width, half height
const { radius, wheelbase } = motorcycleSize;
const axle = wheelbase / 2;
const peg = { y:.306, radius:.019, z:.159 };
const sole = { y:.066, thickness:.026 };
const sides = [-1, 1];
const tau = 2 * Math.PI;

// A succession of rounded cross sections gives each pressed part a real
// silhouette, including its narrower ends when looking down at the tank.
function shell(parent: Part, material: Finish, ribs: Rib[], round = .73) {
  const vertices: number[] = [], indices: number[] = [], n = 24;
  const signed = (t: number) => Math.sign(t) * Math.abs(t) ** round;
  ribs.forEach(([z,y,w,h],row) => {
    for (let i=0; i<n; i++) {
      const a = i * tau / n;
      vertices.push(w*signed(Math.sin(a)), y+h*signed(Math.cos(a)), z);
      if (!row) continue;
      const m=(row-1)*n, u=m+i, v=m+(i+1)%n;
      indices.push(u,u+n,v+n,u,v+n,v);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  parent.add(new THREE.Mesh(g,material));
}

function finishes(k: TravelKit) {
  return {
    red:k.paint(0xdd301f,.22,.34), leather:k.paint(0x202127,.7),
    brass:k.paint(0xe0a05a,.25,.61), alloy:k.paint(0x515961,.27,.64),
    headlight:k.paint(0xe1f7ff,.24,.07,1.8), amber:k.paint(0xf39824,.26,.1,.42),
    tail:k.paint(0xfa1f0e,.32,.06,.64), visor:k.paint(0x213646,.11,.67,.07),
  };
}
type Paint = ReturnType<typeof finishes>;

const tube=.052, frontWidth=.061, rearWidth=.088;

// Lowest point of the tyre's elliptical section in wheel coordinates.
// Spin leaves the torus unchanged. Steering, dive and lean change its support.
function tyreContact(out:THREE.Vector3,up:THREE.Vector3,width:number) {
  const radial=Math.hypot(up.y,up.z);
  const h=Math.hypot(tube*radial,width*up.x);
  out.copy(up).multiplyScalar(-(radius-tube)/radial-tube*tube/h);
  out.x=-width*width*up.x/h;
  return out;
}

function wheel(k: TravelKit, paint: Paint, parent: Part, front: boolean) {
  const w=k.joint(parent);
  const width=front?frontWidth:rearWidth;
  const ring=(m:Finish,x:number,r:number,t:number)=>{
    const tyre=k.ring(w,m,[x,0,0],r,t);
    tyre.rotation.y=Math.PI/2;
    return tyre;
  };
  ring(k.rubber,0,radius-tube,tube).scale.z=width/tube;
  ring(k.graphite,0,.229,.024).scale.z=width/.026;
  k.bar(w,k.graphite,[-.084,0,0],[.084,0,0],.047,.047,24);
  const at=(x:number,r:number,a:number):P=>[x,Math.cos(a)*r,Math.sin(a)*r];
  for (let i=0;i<6;i++) {
    const a=i*tau/6;
    for (const s of sides) {
      k.bar(w,paint.alloy,at(0,.038,a),at(width*.44*s,.214,a+s*.28),.014,.008,6);
      k.bar(w,paint.alloy,at(s*.036,.012,a),at(s*.038,.119,a),.012,.008,6);
    }
  }
  for (const s of sides) {
    ring(k.metal,width*.88*s,.224,.003);
    ring(paint.red,width*.89*s,.232,.0034);
    ring(k.graphite,width*s,.259,.0016);
    // Short chevron channels travel with the tyre, perpendicular to the axle.
    for (let i=0;i<36;i++) {
      const a=(i+.22*s)*tau/36;
      k.bar(w,k.graphite,at(s*width*.16,.3118,a),at(s*width*.68,.2996,a+.099),.002,.0028,5);
    }
    if (!front && s<0) continue;
    const offset = s * (front?.065:.092);
    ring(k.metal,offset,.126,.014).scale.z=.24;
    ring(paint.alloy,offset,.111,.005);
    ring(k.metal,offset,.09,.002);
    for (let i=0;i<36;i++) {
      const a=i*tau/36;
      k.bar(w,k.graphite,at(offset,.121+.008*(i%2),a),at(offset+.004*s,.121+.008*(i%2),a),.0036,.0036,6);
    }
    k.box(parent,paint.brass,[offset,.044,.113],[.034,.091,.041],.012).rotation.x=.38;
  }
  return w;
}

function chassis(k: TravelKit, paint: Paint, body: Part) {
  const {red,leather,alloy,brass}=paint;
  shell(body,red,[[-.521,.857,.004,.004],[-.467,.88,.126,.106],[-.34,.886,.206,.15],
    [-.198,.878,.2,.149],[-.069,.865,.162,.125],[.06,.832,.1,.061],[.128,.796,.005,.005]]);
  shell(body,leather,[[.016,.807,.01,.004],[.075,.781,.113,.039],[.21,.766,.164,.057],
    [.346,.785,.171,.06],[.478,.853,.16,.048],[.564,.88,.139,.054],[.737,.91,.099,.042],[.793,.91,.005,.006]]);
  shell(body,red,[[.17,.71,.01,.004],[.37,.726,.162,.065],[.546,.804,.154,.067],
    [.773,.866,.095,.039],[.812,.879,.003,.005]]);
  k.pipe(body,k.graphite,[[0,.980,-.45],[0,1.035,-.35],[0,1.035,-.216],[0,.994,-.08],[0,.905,.02]],.012);
  k.bar(body,k.metal,[0,1.03,-.237],[0,1.049,-.237],.069,.066,32);
  k.bar(body,k.graphite,[0,1.049,-.237],[0,1.051,-.237],.051,.051,32);
  k.box(body,alloy,[0,1.055,-.237],[.05,.006,.06],.002);
  for(let i=0;i<6;i++) {
    const x=.058*Math.sin(tau*i/6),z=-.237+.058*Math.cos(tau*i/6);
    k.bar(body,k.graphite,[x,1.048,z],[x,1.052,z],.004,.004,6);
  }
  k.box(body,paint.tail,[0,.874,.793],[.164,.025,.026],.01);
  k.bar(body,k.graphite,[0,.82,.673],[0,.635,.929],.016);
  k.box(body,k.graphite,[0,.662,.91],[.154,.072,.018],.006).rotation.x=-.37;
  k.box(body,k.graphite,[0,.391,-.013],[.348,.241,.432],.063);
  k.box(body,k.graphite,[0,.577,-.149],[.352,.26,.209],.036).rotation.x=-.32;
  k.box(body,k.rubber,[0,.596,-.345],[.312,.211,.033],.01).rotation.x=-.19;
  for(let i=0;i<12;i++) k.bar(body,alloy,[-.15,.5+i*.016,-.347-.003*i],[.15,.5+i*.016,-.347-.003*i],.0034,.0034,6);
  for (const s of sides) {
    k.box(body,paint.amber,[s*.126,.713,.857],[.045,.021,.043],.009);
    k.bar(body,k.graphite,[0,.705,.836],[s*.128,.713,.857],.01);
    k.pipe(body,red,[[s*.06,.792,-.425],[s*.17,.657,-.183],[s*.192,.565,.082],[s*.134,.315,.191]],.027);
    k.bar(body,alloy,[s*.109,.796,-.352],[s*.182,.564,.091],.023);
    k.bar(body,red,[s*.175,.552,.066],[s*.116,.779,.461],.021);
    k.bar(body,k.graphite,[s*.16,.566,.088],[s*.18,.743,-.102],.019);
    k.bar(body,k.graphite,[s*.153,.493,.186],[s*.113,.79,.59],.016);
    k.bar(body,k.graphite,[s*.157,.31,.172],[s*.115,.314,axle],.042,.027,8);
    k.bar(body,k.metal,[s*.124,peg.y,peg.z],[s*.244,peg.y,peg.z],.015);
    k.bar(body,k.rubber,[s*.184,peg.y,peg.z],[s*.244,peg.y,peg.z],peg.radius);
    k.bar(body,alloy,[s*.146,.383,.006],[s*.207,.383,.006],.115,.104,32);
    k.bar(body,brass,[s*.207,.383,.006],[s*.213,.383,.006],.082,.079,32);
    k.ring(body,alloy,[s*.215,.383,.006],.057,.003).rotation.y=Math.PI/2;
    for(let i=0;i<8;i++){
      const y=.383+.096*Math.cos(i*tau/8),z=.006+.096*Math.sin(i*tau/8);
      k.bar(body,k.metal,[s*.205,y,z],[s*.213,y,z],.006,.006,6);
    }
    for(let i=0;i<9;i++) {
      const y=.497+i*.017;
      k.box(body,alloy,[s*.137,y,-.143-i*.005],[.114,.007,.15],.002);
    }
    k.pipe(body,brass,[[s*.083,.576,-.218],[s*.083,.457,-.346],[s*.064,.257,-.29],[s*.034,.218,-.135],[0,.208,.14]],.027);
  }
  k.pipe(body,alloy,[[0,.208,.132],[.143,.22,.277],[.171,.255,.398]],.034);
  k.bar(body,alloy,[.171,.255,.398],[.18,.422,.783],.048,.074,24);
  k.bar(body,k.metal,[.18,.422,.774],[.18,.447,.817],.074,.057,24);
  k.bar(body,k.rubber,[.18,.437,.801],[.18,.451,.823],.044,.038,24);
  for(let i=0;i<2;i++) k.bar(body,alloy,[-.111,.31+(i?1:-1)*.071,.15],[-.111,.312+(i?1:-1)*.095,axle],.009,.009,6);
  for(let i=0;i<9;i++) k.ring(body,paint.red,[0,.43+i*.019,.31],.045,.006).rotation.x=Math.PI/2;
  k.bar(body,k.graphite,[0,.31,.31],[0,.676,.31],.021);
}

function steering(k:TravelKit, paint:Paint, head:Part, fork:Part) {
  const {red,alloy,brass}=paint;
  for(const y of [-.13,-.018]) k.box(head,k.graphite,[0,y,-.035],[.286,.044,.112],.018);
  k.bar(head,alloy,[0,.008,0],[0,.032,0],.033,.03,6);
  k.box(head,alloy,[0,.046,.034],[.154,.034,.053],.012);
  k.box(head,k.graphite,[0,.096,-.125],[.277,.154,.04],.02).rotation.x=-.525;
  k.box(head,alloy,[0,.1,-.138],[.286,.159,.028],.014).rotation.x=-.525;
  k.box(head,k.rubber,[0,.09,-.222],[.314,.184,.019],.009).rotation.x=-.38;
  k.box(head,paint.visor,[0,.135,-.22],[.301,.154,.012],.005).rotation.x=-.38;
  k.box(head,k.graphite,[0,-.141,-.235],[.237,.207,.166],.057).rotation.x=-.214;
  for(let i=0;i<2;i++) {
    k.bar(head,paint.headlight,[0,-.096-i*.084,-.32+i*.019],[0,-.096-i*.084,-.328+i*.019],.035,.033,30);
  }
  for (const s of sides) {
    const a=s*.105;
    k.bar(head,brass,[a,.016,-.031],[a,-.424,-.203],.029);
    k.bar(head,k.graphite,[a,-.395,-.191],[a,-.431,-.206],.033);
    k.bar(head,alloy,[a,.014,-.034],[a,.024,-.034],.023,.021,8);
    k.bar(head,k.trim,[a,.024,-.034],[a,.029,-.034],.014,.014,6);
    k.bar(fork,k.metal,[a,.362,.144],[a,.007,0],.021);
    k.bar(fork,k.graphite,[a,.149,.059],[a,-.012,-.007],.032);
    k.bar(fork,alloy,[s*.069,0,0],[s*.143,0,0],.021,.018,8);
    k.bar(head,red,[a,.002,-.26],[s*.102,-.207,-.271],.042,.023,6);
    k.pipe(head,paint.headlight,[[s*.045,-.04,-.33],[s*.106,-.067,-.311],[s*.093,-.195,-.299]],.007);
    k.bar(head,k.graphite,[s*.12,-.062,-.231],[s*.195,-.061,-.227],.011);
    k.box(head,paint.amber,[s*.201,-.062,-.229],[.06,.024,.033],.011);
    // Bent bars, clamps, braided lines, switchgear, mirrors and levers.
    k.pipe(head,alloy,[[0,.06,.021],[s*.115,.061,.024],[s*.202,.11,.048],[s*.387,.102,.097]],.015);
    k.box(head,k.graphite,[s*.056,.06,.024],[.04,.053,.06],.01);
    for (const z of [.005,.043]) k.bar(head,k.metal,[s*.056,.081,z],[s*.056,.093,z],.008,.008,6);
    k.pipe(head,k.rubber,[[s*.234,.111,.044],[s*.183,.154,-.085],[s*.139,.077,-.115],[s*.074,-.172,-.122]],.0065);
    k.pipe(head,alloy,[[s*.219,.092,.044],[s*.195,.113,-.064],[s*.177,-.082,-.167],[s*.131,-.359,-.19]],.004);
    k.bar(head,k.rubber,[s*.25,.109,.06],[s*.407,.101,.1],.022,.021);
    k.bar(head,k.metal,[s*.385,.102,.094],[s*.412,.101,.101],.023,.021);
    k.bar(head,k.graphite,[s*.411,.101,.101],[s*.417,.101,.103],.018);
    k.box(head,k.graphite,[s*.234,.108,.063],[.066,.078,.066],.016).rotation.y=-s*.25;
    k.box(head,s>0?red:k.metal,[s*.239,.127,.092],[.032,.023,.019],.005).rotation.x=-.55;
    k.box(head,alloy,[s*.232,.091,.096],[.038,.013,.012],.004);
    k.box(head,paint.amber,[s*.232,.074,.09],[.017,.008,.01],.003);
    k.pipe(head,k.metal,[[s*.201,.123,.056],[s*.249,.12,-.023],[s*.34,.108,-.011],[s*.394,.095,.014]],.0075);
    k.oval(head,k.metal,[s*.394,.095,.014],[.012,.012,.012]);
    k.pipe(head,k.graphite,[[s*.216,.133,.034],[s*.239,.223,-.015],[s*.353,.307,-.08],[s*.39,.323,-.074]],.01);
    k.bar(head,k.metal,[s*.215,.138,.03],[s*.22,.158,.025],.015,.013,6);
  }
  k.box(head,k.graphite,[.179,.154,.02],[.074,.056,.055],.009);
  k.box(head,alloy,[.179,.183,.02],[.079,.011,.059],.004);
  k.bar(head,brass,[.179,.154,.045],[.179,.154,.05],.009);
  shell(fork,red,[[-.258,.227,.005,.003],[-.227,.257,.055,.008],[-.135,.321,.076,.015],
    [0,.349,.083,.014],[.11,.324,.071,.014],[.242,.216,.052,.01],[.248,.21,.003,.003]]);
}

// The boot moves between peg and ground, with a two-bone solution for
// the knee. The rider can support the bike when stopped or pushing it.
function leg(k:TravelKit, paint:Paint, parent:Part, s:number) {
  const hip=new THREE.Vector3(s*.13,.88,.215);
  const thigh=k.joint(parent,...hip.toArray());
  const shin=k.joint(parent);
  const boot=k.joint(parent);
  k.bar(thigh,k.trouser,[0,0,0],[0,.46,0],.105,.078);
  k.oval(shin,k.rubber,[0,0,0],[.075,.091,.081]);
  k.bar(shin,k.trouser,[0,0,0],[0,.437,0],.079,.058);
  k.bar(shin,paint.leather,[0,.284,0],[0,.436,0],.064,.059);
  k.box(boot,k.rubber,[0,-.026,-.046],[.119,.105,.252],.05);
  k.box(boot,k.graphite,[0,-sole.y,-.047],[.118,sole.thickness,.259],.011);
  const axis=new THREE.Vector3(), bend=new THREE.Vector3(), up=new THREE.Vector3(0,1,0);
  const ankle=sole.y+sole.thickness/2;
  return (body:Part, raised:number, inward:number, advance:number, lift:number) => {
    // The road is already pitched by the root. Undo suspension dive only
    // for the grounded sole. A boot on the peg moves with the chassis.
    const angle=body.rotation.x;
    const z=.135+(peg.z-.135)*raised+advance;
    const ground=(ankle+lift-body.position.y+Math.sin(angle)*z)/Math.cos(angle);
    const y=THREE.MathUtils.lerp(ground,ankle+peg.y+peg.radius,raised);
    boot.rotation.x=-angle*(1-raised);
    boot.position.set(s*(.313-.098*inward),y+.026*Math.sin(Math.PI*inward),z);
    axis.copy(boot.position).sub(hip);
    const dist=axis.length();
    axis.normalize();
    const along=(.46**2-.437**2+dist**2)/(2*dist);
    bend.set(s*.31,0,-1);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    shin.position.copy(hip).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,.46**2-along**2)));
    thigh.quaternion.setFromUnitVectors(up,axis.copy(shin.position).sub(hip).normalize());
    shin.quaternion.setFromUnitVectors(up,axis.copy(boot.position).sub(shin.position).normalize());
  };
}

function rider(k:TravelKit, paint:Paint, body:Part, hands:Part) {
  const rider=k.joint(body);
  const torso=k.joint(rider);
  const forearms: {s:number; link:Part; elbow:THREE.Vector3}[]=[];
  k.oval(torso,k.trouser,[0,.894,.23],[.168,.134,.158]);
  k.bar(torso,k.jacket,[0,.906,.22],[0,1.345,.062],.167,.187);
  k.oval(torso,k.jacket,[0,1.313,.069],[.239,.112,.146]);
  k.bar(torso,k.cuff,[0,.921,.215],[0,.971,.199],.174);
  k.bar(torso,k.rubber,[0,1.326,.051],[0,1.473,.016],.093);
  const helmet=k.joint(torso,0,1.535,.002);
  k.oval(helmet,paint.leather,[0,0,0],[.138,.152,.162]);
  k.oval(helmet,paint.visor,[0,.003,-.067],[.137,.094,.126]);
  k.oval(helmet,k.graphite,[0,-.076,-.056],[.13,.061,.127]);
  k.pipe(helmet,paint.red,[[0,-.082,.121],[0,.004,.157],[0,.118,.095],[0,.152,-.003],[0,.114,-.107]],.011);
  k.box(helmet,k.rubber,[0,-.086,-.18],[.078,.023,.011],.005);
  for(const s of sides) {
    k.bar(helmet,k.graphite,[s*.133,0,-.018],[s*.14,0,-.018],.023,.021);
    k.bar(helmet,k.metal,[s*.14,0,-.018],[s*.143,0,-.018],.009,.009,6);
    const elbow=new THREE.Vector3(s*.347,1.089,-.072);
    k.bar(torso,k.jacket,[s*.173,1.318,.069],elbow.toArray(),.092,.067);
    k.pipe(torso,k.white,[[s*.015,1.274,.255],[s*.145,1.286,.207],[s*.265,1.276,.086]],.009);
    const link=k.joint(rider,...elbow.toArray());
    k.oval(link,k.jacket,[0,0,0],[.069,.068,.066]);
    k.bar(link,k.jacket,[0,0,0],[0,.252,0],.069,.049);
    k.bar(link,k.cuff,[0,.23,0],[0,.27,0],.053,.05);
    k.bar(link,k.white,[0,.24,0],[0,.246,0],.054);
    k.bar(link,paint.leather,[0,.27,0],[0,.34,0],.048,.041);
    forearms.push({s,link,elbow});
    k.oval(hands,k.rubber,[s*.324,.131,.097],[.063,.047,.069]);
    k.oval(hands,paint.leather,[s*.317,.165,.112],[.052,.02,.039]);
    k.bar(hands,k.rubber,[s*.305,.128,.107],[s*.276,.077,.106],.023,.017);
    for(let i=0;i<4;i++) {
      const x=s*(.285+.024*i);
      k.oval(hands,paint.alloy,[x,.169,.08],[.011,.01,.021]);
      k.bar(hands,k.rubber,[x,.143,.061],[x,.101,.034+i*.006],.013,.011);
      k.bar(hands,k.rubber,[x,.101,.034+i*.006],[x,.081,.066+i*.006],.011,.01);
    }
  }
  const up=new THREE.Vector3(0,1,0), dir=new THREE.Vector3();
  const legs=sides.map(s=>leg(k,paint,rider,s));
  return (parked:boolean, exterior:boolean, head:Part, ride:BundJourney) => {
    rider.visible=hands.visible=!parked;
    // Use continuous speed, not the rounded dashboard. Clear the peg
    // vertically before moving inwards, and move out first when braking.
    const speed=ride.motor?.speed ?? 0;
    const raised=THREE.MathUtils.smoothstep(speed,0,1.6);
    const inward=THREE.MathUtils.smoothstep(speed,1.6,8/3.6);
    const push=THREE.MathUtils.smoothstep(-speed,0,.85);
    const phase=ride.odometer*6;
    const step=.115*push*Math.sin(phase), swing=push*Math.cos(phase);
    legs.forEach((plant,i)=>plant(body,raised,inward,step*sides[i],.032*Math.max(0,-sides[i]*swing)**2));
    torso.visible=exterior;
    for (const {s,link,elbow} of forearms) {
      dir.set(s*.324,.129,.11).applyQuaternion(head.quaternion).add(head.position).sub(elbow);
      link.scale.y=dir.length()/.34;
      link.quaternion.setFromUnitVectors(up,dir.normalize());
    }
  };
}

// The screen has its own UVs. Attach it after the static metal batches are
// merged and only upload to the GPU when a visible instrument has changed.
function instruments(head: Part) {
  if (typeof document==='undefined') return;
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=256;
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.minFilter=THREE.LinearFilter;
  map.generateMipmaps=false;
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.253,.125),new THREE.MeshBasicMaterial({map,toneMapped:false}));
  screen.position.set(0,.108,-.105);
  screen.rotation.x=-.525;
  head.add(screen);
  let previous='';
  return {
    dispose(){map.dispose();},
    update(ride: BundJourney, parked: boolean) {
      screen.visible=!parked;
      const motor=ride.motor;
      if (!motor || parked) return;
      const {speed,gear}=ride.instruments;
      const drive=motor.gear|| (gear==='R'?'R':'N');
      const rpm=Math.round(motor.rpm/100);
      const stamp=[speed,drive,rpm].join();
      if (stamp===previous) return;
      previous=stamp;
      ctx.fillStyle='#081218';
      ctx.fillRect(0,0,512,256);
      ctx.save();
      ctx.transform(1,0,-.15,1,12,0);
      for (let i=0;i<48;i++) {
        ctx.fillStyle=i<rpm*.5 ? i>34?'#ff6241':'#78f5e6' : i>34?'#632820':'#29404b';
        ctx.fillRect(5+10*i,24,8,34);
      }
      ctx.restore();
      ctx.fillStyle='#f6fbff';
      ctx.textAlign='right';
      ctx.font='italic 800 145px -apple-system, sans-serif';
      ctx.fillText(String(speed),281,199);
      ctx.textAlign='left';
      ctx.font='bold 31px -apple-system, sans-serif';
      ctx.fillText('km/h',286,197);
      ctx.strokeStyle='#7c9aa7';
      ctx.lineWidth=3;
      ctx.strokeRect(383,81,106,124);
      ctx.fillStyle=drive==='N'?'#69f3af':'#f6fbff';
      ctx.font='700 93px -apple-system, sans-serif';
      ctx.textAlign='center';
      ctx.fillText(String(drive),436,177);
      ctx.fillStyle='#99b5c1';
      ctx.font='600 23px -apple-system, sans-serif';
      ctx.fillText((rpm*100)+' RPM',436,240);
      ctx.textAlign='left';
      ctx.fillText('CR   /   TWIN',20,240);
      map.needsUpdate=true;
    },
  };
}

function contactShadow(parent:Part) {
  if (typeof document==='undefined') return;
  const canvas=document.createElement('canvas');
  canvas.width=128;
  canvas.height=256;
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  for(const [y,w,h,weight] of [[128,62,123,.53],[52,28,29,.76],[204,28,29,.76]]) {
    const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,'rgba(0,0,0,'+weight+')');
    gradient.addColorStop(1,'rgba(0,0,0,0)');
    ctx.setTransform(w,0,0,h,64,y);
    ctx.fillStyle=gradient;
    ctx.fillRect(-1,-1,2,2);
  }
  const map=new THREE.CanvasTexture(canvas);
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(1.34,wheelbase*256/152),new THREE.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }));
  plane.rotation.x=-Math.PI/2;
  plane.position.y=.018;
  const root=new THREE.Group();
  root.add(plane);
  parent.add(root);
  return {root,dispose(){map.dispose();}};
}

export function motorcycle(k: TravelKit) {
  const paint=finishes(k);
  const body=k.joint(k.root);
  const head=k.joint(body,0,.972,-.452);
  const fork=k.joint(head,0,radius-head.position.y,-axle-head.position.z);
  const rear=k.joint(k.root,0,radius,axle);
  const hands=k.joint(head);
  const stand=k.joint(body,-.131,.247,.234);
  k.bar(stand,k.graphite,[0,0,0],[-.15,-.21,.08],.014);
  k.box(stand,k.graphite,[-.15,-.209,.08],[.055,.016,.066],.006);
  const wheels=[wheel(k,paint,fork,true),wheel(k,paint,rear,false)];
  chassis(k,paint,body);
  steering(k,paint,head,fork);
  const mirrors=motorcycleMirrors(k,head);
  const pose=rider(k,paint,body,hands);
  const up=new THREE.Vector3(), nose=new THREE.Vector3(), tail=new THREE.Vector3();
  const inverse=new THREE.Quaternion();
  let panel: ReturnType<typeof instruments>;
  let shadow: ReturnType<typeof contactShadow>;
  return {
    ready(){panel=instruments(head);shadow=contactShadow(k.root);},
    update(ride: BundJourney, angle: number, exterior: boolean, brake: boolean, parked: boolean) {
      const dive=ride.motor?.dive ?? 0;
      const compression=dive*.064;
      body.rotation.x=-compression/wheelbase;
      head.rotation.y=angle;
      if (parked) k.root.rotation.z=.125;
      const bank=k.root.rotation.z, s=Math.sin(bank), c=Math.cos(bank);
      up.set(s,c,0);
      tyreContact(tail,up,rearWidth);
      rear.position.y=-tail.dot(up)/c;
      tail.add(rear.position);
      body.position.y=rear.position.y-radius-compression*.5;

      // Solve the sliding fork along its local Y, leaving the road datum fixed.
      up.applyQuaternion(inverse.copy(body.quaternion).invert());
      const lift=up.y;
      up.applyQuaternion(inverse.copy(head.quaternion).invert());
      tyreContact(nose,up,frontWidth);
      nose.z+=fork.position.z;
      nose.applyQuaternion(head.quaternion).add(head.position)
        .applyQuaternion(body.quaternion).add(body.position);
      up.set(s,c,0);
      fork.position.y=-nose.dot(up)/lift;
      nose.add(up.set(0,fork.position.y,0).applyQuaternion(body.quaternion));
      if (shadow) {
        const dx=(tail.x-nose.x)/c, dz=tail.z-nose.z;
        shadow.root.position.lerpVectors(tail,nose,.5);
        shadow.root.rotation.set(0,Math.atan2(dx,dz),-bank,'ZYX');
        shadow.root.scale.z=Math.hypot(dx,dz)/wheelbase;
      }
      mirrors.update(ride, !exterior && !parked);
      pose(parked,exterior,head,ride);
      stand.visible=parked;
      paint.tail.emissiveIntensity=parked ? .12 : brake ? 2.1 : .64;
      paint.headlight.emissiveIntensity=parked ? .06 : 1.8;
      for (const tyre of wheels) tyre.rotation.x=-ride.odometer/radius;
      panel?.update(ride,parked);
    },
    dispose(){mirrors.dispose();panel?.dispose();shadow?.dispose();},
  };
}
