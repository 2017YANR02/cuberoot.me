import * as THREE from 'three';
import { localFace, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Museum, Skin } from './space-shanghai-expo-pingpong-kit';
import { kiosk, yearCase } from './space-shanghai-expo-pingpong-casework';
import { carpet } from './space-shanghai-expo-pingpong-hall';
import { sign } from './space-shanghai-expo-pingpong-type';

// Profiles run from the foot, up the turned stem and back down the inner
// rim. The seven championship cups are silhouettes measured visually from
// the display, not digital reproductions of the original engravings.
const profiles:Plan[]=[
  [[.134,0],[.144,.034],[.079,.058],[.059,.091],[.073,.114],[.04,.135],[.046,.178],
    [.101,.219],[.158,.342],[.182,.527],[.182,.586],[.202,.6],[.201,.623],[.183,.625],[.174,.603],[.164,.385],[.123,.277],[.01,.229]],
  [[.193,0],[.193,.027],[.161,.042],[.16,.082],[.112,.105],[.065,.177],[.064,.231],[.099,.248],
    [.126,.277],[.162,.31],[.173,.348],[.185,.379],[.188,.54],[.224,.592],[.22,.614],[.204,.616],[.169,.56],[.15,.347],[.018,.275]],
  [[.165,0],[.164,.021],[.119,.04],[.081,.081],[.074,.142],[.04,.174],[.053,.234],[.092,.254],
    [.165,.293],[.215,.367],[.238,.461],[.239,.517],[.22,.522],[.212,.451],[.196,.379],[.141,.321],[.055,.278]],
  [[.185,0],[.19,.034],[.153,.055],[.126,.116],[.077,.127],[.065,.195],[.116,.247],[.181,.296],
    [.212,.388],[.219,.536],[.189,.657],[.14,.709],[.15,.739],[.133,.749],[.088,.765],[.034,.782],[.015,.79]],
  [[.124,0],[.142,.025],[.099,.041],[.084,.099],[.053,.128],[.045,.235],[.073,.272],[.073,.296],
    [.138,.362],[.184,.508],[.192,.598],[.205,.617],[.197,.633],[.18,.634],[.154,.5],[.101,.37],[.016,.307]],
  [[.133,0],[.135,.028],[.076,.051],[.048,.109],[.058,.167],[.068,.188],[.116,.217],[.168,.24],
    [.217,.292],[.239,.382],[.254,.452],[.251,.477],[.231,.48],[.209,.399],[.198,.314],[.137,.257],[.024,.214]],
  [[.144,0],[.159,.033],[.114,.047],[.072,.091],[.046,.157],[.082,.208],[.147,.231],[.201,.36],
    [.224,.515],[.235,.527],[.233,.55],[.211,.551],[.18,.425],[.156,.328],[.099,.262],[.015,.228]],
];

function turned(s:Museum,mat:Skin,centre:Vec3,profile:Plan,n=16) {
  const lathe=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),n);
  s.g.add(lathe,mat,centre);
}
function trophy(s:Museum,k:number,x:number,z:number,h:number) {
  const {m,box,cylinder,tube}=s;
  const stage=.399+h;
  cylinder(m.white,[x,.399+h/2,z],.254,h,18,.253);
  cylinder(m.ice,[x,stage+.043,z],.26,.09,18);
  const height=[.163,.239,.314,.196,.133,.162,.222][k];
  const foot=stage+.09, top=foot+height;
  if(k===3||k===4) {
    box(m.brown,x,foot+height/2,z,.392,height,.348);
    box(m.gold,x,foot+.019,z,.422,.039,.369);
    box(m.slate,x,foot+height*.51,z+.179,.149,.081,.014);
  } else {
    const radius=k===2?.115:.16;
    cylinder(m.dark,[x,foot+height/2,z],radius,height,16,radius*.922);
    for(const a of [.063,.461,.944])cylinder(m.steel,[x,foot+height*a,z],radius+.009,.017,16);
    box(m.steel,x,foot+.597*height,z+radius-.007,.129,.067,.018);
  }
  turned(s,m.chrome,[x,top,z],profiles[k],18);
  if([0,1,4,6].includes(k)) {
    for(const d of [-1,1]) {
      const handle:Plan=k===0?
        [[.176,.519],[.289,.639],[.305,.541],[.24,.301],[.129,.243]]:
        [[.175,.534],[.298,.592],[.317,.462],[.227,.339],[.121,.296]];
      tube(m.chrome,handle.map(([r,y])=>[x+d*r,top+y,z]),k===0?.017:.022,9,5);
    }
  }
  if(k===3) {
    s.orb(m.chrome,[x,top+.808,z],.038,.037,.038,9);
    for(const y of [.419,.574,.678]) {
      const r=y<.55?.223:y<.65?.215:.181;
      const band=new THREE.TorusGeometry(r,.008,4,18).rotateX(Math.PI/2);
      s.g.add(band,m.steel,[x,top+y,z]);
    }
  }
}

export function championships(s:Museum) {
  const {m,cylinder,g}=s;
  const x=-12.234,z=1.856;
  // A dark ring surrounds the lower blue basin. The actual silver cups
  // sit on staggered luminous cylinders inside the ring.
  cylinder(m.ice,[x,carpet+.052,z],1.825,.097,48);
  cylinder(m.dark,[x,carpet+.119,z],1.883,.117,48);
  cylinder(m.blue,[x,.407,z],1.208,.063,48);
  const rim=new THREE.RingGeometry(1.187,1.886,48).rotateX(-Math.PI/2);
  g.add(rim,m.dais,[x,.452,z]);
  turned(s,m.slate,[x,.398,z],[[1.882,0],[1.892,.053],[1.877,.063],[1.862,.053]],48);
  turned(s,m.mint,[x,.391,z],[[1.178,0],[1.178,.062],[1.197,.062]],48);
  // A staggered arrangement keeps the two front cups below the sightline
  // from the two touch screens to the larger vessels in the back row.
  const mounts=[
    [-.735,.391,.475],[-.736,-.451,.689],[0,.844,.247],[.739,-.445,.759],
    [.743,.391,.543],[.024,.061,.547],[0,-.869,.803],
  ];
  for(const [i,[u,v,height]] of mounts.entries())trophy(s,i,x+u,z+v,height);
  for(const j of [-1,1])kiosk(s,x+j*1.376,z+1.165,j*.687,m.blue);
  const signFace=localFace(x,6.835,Math.PI);
  sign(s,signFace,'World Championships',[0,3.072,.054],4.424,.273,m.white);
  yearCase(s,localFace(-16.814,-2.601,0),'1926',4.82,m.blue);
  yearCase(s,localFace(-12.013,-2.601,0),'1995',3.52,m.wine);
  yearCase(s,localFace(-19.544,1.873,-Math.PI/2),'1959',4.25,m.brown);
  yearCase(s,localFace(-5.772,2.772,Math.PI/2),'1961',3.76,m.blue);
  for(const k of [-1,1]) {
    const f=localFace(-14.529+k*.381,-2.546,0);
    s.plane(m.ice,f,0,1.929,.539,.064,2.889);
    s.plane(m.slate,f,0,1.929,.523,.173,3.052);
  }
}
