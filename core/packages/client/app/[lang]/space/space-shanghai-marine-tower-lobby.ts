import * as THREE from 'three';
import { front, length, localFace, type Plan } from './space-shanghai-block';
import { escalator } from './space-shanghai-tower-fittings';
import { ficus, plant } from './space-shanghai-marine-tower-court';
import { ceiling, gallery, lobby, pair, pi, upper, xyz, type Marine } from './space-shanghai-marine-tower-kit';
import type { Vec3 } from './space-state';

const landing=6.42, toe=14.6, flightZ=5.71, hall=18.59;
const radial=8.18;

function downlight(k:Marine,x:number,y:number,z:number,r=.089) {
  const {g,m}=k;
  g.add(new THREE.RingGeometry(r*.79,r,8).rotateX(pi/2),m.metal.material,[x,y-.009,z]);
  g.add(new THREE.CircleGeometry(r*.789,8).rotateX(pi/2),m.lamp.material,[x,y-.012,z]);
}

function ceilingRings(k:Marine) {
  const {g,m}=k;
  const radii=[2.69,4.78,6.87,8.92,10.89,12.54];
  for (const [j,r] of radii.entries()) {
    const w=j===5?.51:.119;
    g.add(new THREE.RingGeometry(r-w,r+w,64).rotateX(pi/2),
      j===0?m.lamp.material:j===5?m.walnut.material:m.metal.material,[0,ceiling-.022,radial]);
    if(j===5) g.add(new THREE.RingGeometry(r+.42,r+.472,64).rotateX(pi/2),
      m.lamp.material,[0,ceiling-.029,radial]);
    const n=8+4*j;
    for(let i=0;i<n;i++) {
      const a=2*pi*(i+.5)/n;
      downlight(k,(r-.826)*Math.cos(a),ceiling,radial+(r-.826)*Math.sin(a),j%3===0?.11:.074);
    }
  }
  for(const s of pair) {
    for(const z of [-10.3,-5.2,.04,4.87,9.69]) downlight(k,s*15.28,ceiling,z,.119);
    for(const z of [-9.175,-4.63,.31]) downlight(k,s*10.37,ceiling,z,.137);
  }
}

function balustrade(k:Marine,path:Plan,y:number,shareStart=false) {
  const {m,bar,sheet}=k;
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i],w=length(a,b),f=front(a,b);
    bar(m.marble,f,0,y-.081,0,w+.018,.624,.179);
    bar(m.bronze,f,0,y-.157,0,w+.033,.087,.197);
    sheet(m.clear,f,0,y+.214,y+.954,0,w);
    bar(m.marble,f,0,y+.971,0,w+.023,.114,.164);
    bar(m.bronze,f,0,y+1.034,0,w+.017,.024,.129);
    const n=Math.ceil(w/1.82);
    for(let j=0;j<n;j++) {
      if ((shareStart&&i===1&&j===0)||(i!==1&&w<1.12&&i%2===0)) continue;
      const x=(.5-j/n)*w;
      m.marble.strut(f(x,y+.154),f(x,y+.993),.116);
    }
  }
  const p=path[path.length-1];
  m.marble.strut(xyz(p,y+.15),xyz(p,y+.995),.118);
}

function mezzanine(k:Marine,y:number) {
  const {m,slab,box}=k;
  const balcony:Plan=Array.from({length:25},(_,j)=>{
    const x=landing*(j-12)/12;
    const t=Math.abs(x)/landing;
    // The landing has two lobes, one at each escalator head.
    return [x,7.28+.63*Math.sqrt(1-t*t)+.71*Math.sin(t*pi)**2];
  });
  const plate:Plan=[
    [-hall,-13.692],[-hall,9.3],[-toe,9.3],[-toe,4.714],[-landing,4.714],
    ...balcony,[landing,4.714],[toe,4.714],[toe,9.3],[hall,9.3],[hall,-14.505],
    [10.83,-14.26],[2.66,-16.535],[-2.66,-16.535],[-10.57,-13.79],
  ];
  slab(m.white,plate,y-.459,y-.061);
  slab(m.terrazzo,plate,y-.06,y);
  balustrade(k,balcony,y);
  for(const side of pair) {
    balustrade(k,[[side*landing,7.28],[side*landing,6.497]],y,true);
    balustrade(k,[[side*landing,4.703],[side*toe,4.703]],y);
    balustrade(k,[[side*toe,6.538],[side*toe,9.3],[side*hall,9.3]],y);
    for (const x of [8.956,12.651,16.319]) {
      for (const z of [-10.284,-6.373,-2.17,3.066]) downlight(k,side*x,y-.459,z);
    }
    for(const x of [1.562,4.624]) downlight(k,side*x,y-.459,6.442);
    // Bronze strips around the soffit echo the edge of each curved rail.
    for(const z of [3.394,3.603,3.812]) {
      box(m.walnut,side*9.271,y-.488,z,18.543,.057,.165);
    }
    for(const x of [2.486,4.697,6.908,9.119,11.33,13.541,15.752])
      downlight(k,side*x,y-.517,3.603,.079);
    box(m.walnut,side*11.872,y-.489,2.097,13.3,.061,.428);
    box(m.lamp,side*11.872,y-.508,2.369,13.302,.124,.082);
    for(const x of [1.262,3.882,6.88,8.931]) downlight(k,side*x,y-.459,-11.617);
  }
}

function flights(k:Marine) {
  const {door,m,bar}=k;
  for (const sign of pair) for(const y of [lobby,gallery]) {
    const f=localFace(sign*toe,flightZ,sign>0?pi:0),run=toe-landing;
    const stations=(d:number,h:number):Vec3[]=>[
      f(-.71,y+h,d), f(0,y+h,d), f(run,y+h+4.12,d), f(run+.71,y+h+4.12,d),
    ];
    const left=stations(.773,.971),right=stations(-.773,.971);
    escalator(door,[stations(0,0),left,right],24);
    for(const end of [0,1]) {
      const u=end*run, step=y+4.12*end, direction=end?1:-1;
      bar(m.vent,f,u+direction*.363,step+.009,0,.725,.018,1.371);
      if(step>lobby) bar(m.white,f,u+direction*.35,step-.649,0,.73,.433,1.583);
      for(const d of [-.773,.773]) {
        const bend=Array.from({length:9},(_,i)=>
          f(u+direction*(.71+.337*Math.sin(pi*i/8)),step+.634+.337*Math.cos(pi*i/8),d));
        m.graphite.chain(bend,.073);
        bar(m.metal,f,u+direction*.515,step+.149,d,1.075,.282,.159);
        bar(end?m.leaf:m.enamel,f,u+direction*1.052,step+.17,d,.033,.116,.104);
      }
    }
    for(let i=0;i<24;i++) {
      const u=run*(i+.138)/24,h=y+4.12*(i+.69)/24+.037;
      m.gold.strut(f(u,h,-.689),f(u,h,.689),.019);
    }
    for(const d of [-.791,.791]) {
      const z=d*1.002;
      const a=f(0,y-.023,z),b=f(run,y+4.097,z),c=f(run,y+3.31,z),e=f(0,y-.81,z);
      // Only the visible part of the first diagonal fascia emerges from
      // the floor. The second pair retains the cream metal underpan.
      if(y===gallery) {
        if(d>0) m.white.quad(a,e,c,b);
        else m.white.quad(b,c,e,a);
      }
    }
  }
}

function liftWalls(k:Marine) {
  const {m,box,bar,sheet,text}=k;
  for (const s of pair) {
    // The lift banks frame a clear axial route between the porte-cochere
    // and the atrium. Their bronze ribs are visible from all three floors.
    box(m.terrazzo,s*5.41,(lobby+ceiling)/2,-4.327,6.128,ceiling-lobby,10.091);
    const back=s<0?-13.724:-14.544;
    box(m.terrazzo,s*hall,(lobby+ceiling)/2,(14.03+back)/2,.151,ceiling-lobby,14.03-back);
    box(m.jade,s*(hall-.087),1.039,(13.98+back)/2,.105,.807,13.98-back);
    for(const y of [lobby,gallery,upper]) {
      const f=localFace(s*2.333,-4.33,s*pi/2);
      for(const i of [-1,0,1]) {
        const u=i*3.06;
        bar(m.jade,f,u,y+1.394,.038,2.217,2.787,.139);
        for (const d of pair) {
          bar(m.metal,f,u+d*.42,y+1.224,.129,.832,2.444,.059);
          bar(m.bronze,f,u+d*.871,y+1.256,.143,.049,2.509,.126);
          bar(m.mullion,f,u+d*.416,y+2.524,.145,.867,.076,.06);
        }
        bar(m.graphite,f,u,y+2.663,.121,.489,.191,.064);
        bar(m.lamp,f,u+.009,y+2.668,.159,.141,.052,.015);
        bar(m.metal,f,u+1.271,y+1.173,.033,.176,.434,.086);
        for(const h of [1.119,1.248]) bar(m.graphite,f,u+1.27,y+h,.082,.064,.066,.014);
      }
      bar(m.blue,f,-1.314,y+2.271,.042,.356,.439,.056);
      text(m.white,f,y===lobby?'1':y===gallery?'2':'3',[-1.314,y+2.266,.076],.206,.239,.018);
      box(m.jade,s*2.159,y+.003,-4.342,.342,.011,10.035);
      box(m.white,s*1.792,y+3.323,-4.323,1.106,.603,10.041);
      box(m.lamp,s*1.248,y+3.169,-4.323,.063,.14,10.031);
      for(const z of [-8.02,-5.526,-3.037,-.531]) downlight(k,s*1.722,y+3.021,z,.097);
      for(let j=0;j<14;j++) {
        const x=s*(3.432+j*.288);
        box(m.walnut,x,y+1.953,.763,.149,3.891,.124);
      }
      box(m.bronze,s*5.3,y+3.146,.865,4.48,.056,.063);
      box(m.jade,s*5.342,y+.22,.815,4.714,.44,.136);
    }
  }
  for(const y of [lobby,gallery,upper]) {
    box(m.white,0,y+3.519,-4.324,2.471,.231,10.068);
    for(const z of [-8.164,-5.567,-2.97,-.373]) {
      box(m.metal,0,y+3.386,z,1.728,.047,.251);
      box(m.lamp,0,y+3.356,z,1.623,.031,.178);
      box(m.jade,0,y+.004,z,1.29,.011,1.29);
    }
    for(const s of pair) {
      box(m.jade,s*6.652,y+1.366,-9.412,1.077,2.728,.146);
      box(m.white,s*6.652,y+1.613,-9.502,.883,1.24,.054);
      const f=localFace(s*6.652,-9.544,pi);
      for(let i=0;i<8;i++)
        sheet(m.mullion,f,-.123+(i%3)*.018,1.066+y+i*.123,1.093+y+i*.123,.009,.47+.046*(i%3));
    }
  }
}

function seating(k:Marine,x:number,y:number,z:number,d:number) {
  const {m,box}=k;
  for(const s of pair) {
    box(m.bronze,x+1.119*s,y+.194,z,.098,.38,.763);
    box(m.textile,x+s*1.239,y+.561,z,.154,.434,.845);
  }
  box(m.walnut,x,y+.306,z,2.531,.172,.81);
  for(const i of [-1,0,1]) {
    box(m.textile,x+i*.764,y+.452,z,.754,.165,.793);
    box(m.textile,x+i*.764,y+.742,z-.336*d,.753,.488,.173);
  }
}

function furnishings(k:Marine) {
  const {m,box,drum}=k;
  for(const s of pair) {
    for(const [x,z] of [[6.173,13.582],[12.473,11.255]]) {
      drum(m.marble,x*s,6.878,z,.719,12.496,.723,22);
      drum(m.jade,x*s,.696,z,.754,.115,.764,22);
      drum(m.bronze,x*s,ceiling-.104,z,.751,.118,.742,22);
      plant(k,(x+.882)*s,lobby,z+.588,.858,true);
      plant(k,(x-.608)*s,lobby,z+.873,.687,true);
    }
    ficus(k,s*10.081,lobby,13.759,2.699);
    ficus(k,s*11.53,lobby,-10.653,2.113);
    for(const y of [gallery,upper]) {
      seating(k,s*11.962,y,1.562,1);
      plant(k,s*9.934,y,1.494,1.531);
      box(m.walnut,s*12.323,y+.304,-5.114,3.63,.608,.54);
      box(m.marble,s*12.323,y+.629,-5.114,3.743,.073,.643);
      plant(k,s*10.831,y+.667,-5.114,.738,true);
    }
    seating(k,s*13.443,lobby,-7.975,1);
    seating(k,s*13.443,lobby,-4.424,-1);
    box(m.marble,s*13.446,lobby+.481,-6.213,1.236,.111,.681);
    box(m.bronze,s*13.446,lobby+.217,-6.213,.828,.434,.483);
    plant(k,s*13.446,lobby+.538,-6.213,.463,true);
  }
  // A low concierge station beside the lift bank leaves the main route open.
  const x=10.121,z=1.1;
  box(m.walnut,x,lobby+.492,z,2.926,.984,.882);
  box(m.marble,x,lobby+.997,z,3.037,.073,.956);
  box(m.jade,x,lobby+.526,z+.451,2.599,.474,.039);
  box(m.bronze,x,lobby+.311,z+.489,2.647,.046,.038);
  box(m.graphite,x-.25,lobby+1.124,z,.116,.197,.193);
  box(m.mullion,x-.25,lobby+1.31,z,.653,.392,.048);
  box(m.screen,x-.25,lobby+1.311,z-.028,.623,.351,.014);
  plant(k,x+1.078,lobby+1.035,z,.631,true);
  for(const x of [-13.868,-11.717,-9.566]) {
    box(m.mullion,x,1.72,1.07,1.069,2.163,.119);
    box(m.blue,x,1.732,1.141,.966,1.963,.035);
    for(let j=0;j<6;j++) box(m.metal,x-.102,2.444-j*.154,1.165,.64-.046*(j%3),.035,.021);
    box(m.basalt,x,lobby+.079,1.07,1.158,.14,.618);
  }
}

function paving(k:Marine) {
  const {m,box}=k;
  for(const x of [-12.487,-6.186,0,6.186,12.487]) {
    for(const z of [3.026,9.184,15.355]) box(m.jade,x,lobby+.004,z,1.817,.012,1.817);
  }
  for(const z of [6.098,12.29]) box(m.jade,0,lobby+.006,z,36.77,.014,.266);
  for(const s of pair) {
    box(m.jade,s*9.296,lobby+.009,9.43,.216,.017,16.995);
    box(m.jade,s*3.119,lobby+.008,10.702,.201,.015,20.614);
  }
  for (const z of [-14.13,-11.893]) box(m.jade,0,lobby+.003,z,8.117,.011,.118);
  box(m.rug,0,lobby+.016,-14.163,5.98,.033,2.194);
}

export function marineLobby(k:Marine) {
  paving(k);
  ceilingRings(k);
  for(const y of [gallery,upper]) mezzanine(k,y);
  flights(k);
  liftWalls(k);
  furnishings(k);
}
