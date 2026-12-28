import * as THREE from 'three';
import { onFace, type Face, type Plan } from './space-shanghai-block';
import { flat, pavement, signs, turn, type PostOffice } from './space-shanghai-bund-post-kit';

// In the yard the paired delivery vehicles stand in front of a much longer
// dark green travelling post office. The shafts here are parked unhitched.
function mailVan(k: PostOffice,f: Face,horse: boolean) {
  const {g,m,box,sheet,disc,relief}=k;
  const timber=horse?m.teak:m.post;
  const wheel=(x: number,s: number,r: number)=>{
    const y=pavement+r;
    const edge=turn(f,x,s*.843,s===1?0:Math.PI);
    onFace(g,edge,new THREE.TorusGeometry(r,.045,5,16).translate(0,y,0),m.ink);
    disc(edge,0,y,0,.123,.191,m.brass,8);
    for(let j=0;j<5;j++) {
      const a=j*Math.PI/5;
      g.beam(edge(-r*Math.cos(a),y-r*Math.sin(a),.006),edge(r*Math.cos(a),y+r*Math.sin(a),.006),
        .042,horse?m.ochre:m.metal);
    }
  };
  const rear=horse?.679:.571,front=horse?.506:.481;
  for(const [x,h] of [[-1.369,rear],[1.346,front]]) box(f,x,pavement+h,0,.162,.196,1.754,m.metal);
  box(f,0,pavement+.635,0,3.607,.185,1.318,m.metal);
  box(f,-.442,pavement+.748,0,3.114,.107,1.729,timber);
  box(f,-.697,pavement+1.61,0,2.47,1.632,1.541,timber);
  const end=turn(f,-.697,0,-Math.PI/2);
  const roof:Plan=Array.from({length:11},(_,i)=>[-.857*Math.cos(i*Math.PI/10),pavement+2.428+.283*Math.sin(i*Math.PI/10)]);
  relief(end,roof,-1.312,1.398+(horse?.114:.795)+1.258,horse?m.teak:m.metal);
  box(f,.931,pavement+.936,0,.716,.359,1.361,timber);
  box(f,.667,pavement+1.281,0,.181,.388,1.381,m.metal);
  for(const s of signs) {
    wheel(-1.369,s,rear);
    wheel(1.346,s,front);
    const edge=turn(f,-.681,s*.777,s===1?0:Math.PI);
    box(edge,0,pavement+1.089,.016,2.462,.081,.059,m.brass);
    for(const d of signs) box(edge,d*1.147,pavement+1.601,.021,.056,1.565,.073,m.brass);
    if(horse) {
      sheet(edge,.562*s,pavement+1.923,.021,.454,.56,m.ink);
      for(let l=-1;l<=1;l++) sheet(edge,.562*s+l*.116,pavement+1.923,.028,.021,.593,m.brass);
      g.beam(f(1.184,pavement+.672,s*.49),f(3.578,pavement+1.148,s*.459),.071,m.teak);
    } else {
      box(f,1.431,pavement+1.739,s*.697,.065,1.483,.064,m.metal);
      box(f,1.474,pavement+1.149,s*.715,.218,.359,.204,m.brass);
      disc(f,1.478,pavement+1.168,s*.831,.097,.064,m.lamp,8);
      k.print(edge,'POSTES CHINOISES',[0,pavement+1.942,.049],1.966,.213,m.marble);
      sheet(edge,0,pavement+1.727,.012,.841,.058,m.ochre);
    }
  }
  if(!horse) {
    box(f,1.869,pavement+1.113,0,1.126,.539,1.089,m.metal);
    const bonnet=turn(f,2.439,0,-Math.PI/2);
    box(bonnet,0,pavement+1.144,0,1.121,.614,.064,m.brass);
    for(let i=-4;i<=4;i++) sheet(bonnet,i*.099,pavement+1.144,.039,.055,.543,m.ink);
    for(const s of signs) {
      disc(bonnet,s*.683,pavement+1.152,.039,.162,.16,m.brass,8);
      disc(bonnet,s*.683,pavement+1.152,.129,.131,0,m.lamp,8);
      box(bonnet,s*.562,pavement+1.147,-.334,.072,.083,.827,m.brass);
    }
  }
}

function travellingPost(k: PostOffice) {
  const {box,m,relief,sheet,disc}=k;
  const f=turn(flat,-62.959,-30.333,-Math.PI/2);
  box(f,0,2.396,0,13.158,2.588,2.915,m.post);
  box(f,0,1.126,0,13.416,.334,3.13,m.metal);
  const arch:Plan=Array.from({length:11},(_,j)=>[1.622*Math.cos(j*Math.PI/10),3.679+.538*Math.sin(j*Math.PI/10)]);
  relief(turn(f,0,0,Math.PI/2),arch,-6.738,13.492,m.metal);
  for(const s of signs) {
    for(const j of signs) for(const t of signs)
      disc(f,4.281*s+j*.579,.816,t*1.111,.483,.29,m.metal,10);
    const side=turn(f,0,1.468*s,s===1?0:Math.PI);
    sheet(side,0,3.492,.026,13.139,.049,m.ochre);
    sheet(side,0,1.502,.024,13.157,.048,m.ochre);
    for (let i=-4;i<=4;i++) {
      if(i===1) continue;
      box(side,i*1.397,2.873,.018,1.026,.842,.085,m.ink);
      sheet(side,i*1.397,2.871,.067,.871,.718,m.pane);
      sheet(side,i*1.397,3.022,.072,.915,.043,m.ochre);
    }
    box(side,1.397,2.391,.029,1.314,2.348,.084,m.copper);
    sheet(side,1.397,2.902,.081,.85,.63,m.pane);
    for(let i=0;i<4;i++) box(side,1.397,.427+i*.235,1.207-.301*i,1.429,.082,.347,m.metal);
    for(const h of signs) k.g.beam(side(1.397+h*.593,.212,1.321),side(1.397+h*.593,1.194,.217),.054,m.metal);
  }
  for(const z of [-1.144,1.144]) box(f,0,.29,z,14.972,.153,.145,m.metal);
}

export function vintageFleet(k: PostOffice) {
  const {g,m,lathe,bead}=k;
  travellingPost(k);
  mailVan(k,turn(flat,-54.952,-33.104),false);
  mailVan(k,turn(flat,-55.332,-28.765),true);
  const rope=(a: number,b: number,z: number)=>{
    const p=(t: number)=>flat(a+(b-a)*t,.948-.129*Math.sin(t*Math.PI),z);
    for(let i=0;i<3;i++) g.beam(p(i/3),p((i+1)/3),.034,m.red);
  };
  for(const z of [-34.976,-26.978]) for(let i=0;i<=4;i++) {
    const x=-59.06+i*2.161;
    lathe([x,pavement,z],[[.152,0],[.143,.068],[.033,.101],[.033,.711],[.069,.763]],m.brass,6);
    bead([x,.988,z],.071,.076,.071,m.brass,5);
    if(i) rope(x-2.161,x,z);
  }
}

