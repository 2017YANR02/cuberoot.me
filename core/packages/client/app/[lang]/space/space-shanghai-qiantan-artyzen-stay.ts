import * as THREE from 'three';
import { localFace, roundedPlan } from './space-shanghai-block';
import { armchair, liftDoors } from './space-shanghai-qiantan-artyzen-arrival';
import { back, bedroom, count, lobby, lodging, pi, seam, sides, type Artyzen, type Frame } from './space-shanghai-qiantan-artyzen-kit';
import type { Vec3 } from './space-state';

// The front desk sits on L5, above the smaller arrival room. Two
// suspended pavilions frame the reception and waiting room separately.
export function reception(k: Artyzen) {
  const {m,frame}=k;
  const f=frame(0,lobby,0);
  f.fill(m.stone,.026,seam-.017,0,.045,.033,back-.011);
  f.fill(m.white,.08,seam-.08,5.65,5.962,.04,back-.042);
  f.fill(m.stone,10.66,19.77,.041,5.65,10.819,20.849);
  f.fill(m.white,22.92,seam-.11,.04,5.66,11.018,20.811);
  f.fill(m.walnut,19.71,22.965,.03,5.63,20.697,20.969);
  f.fill(m.walnut,4.98,15.5,.02,5.632,3.791,8.516);
  f.fill(m.stone,1.488,5.197,.022,5.729,3.864,14.29);
  f.fill(m.stone,37.174,50.91,.035,5.64,4.159,7.542);
  f.fill(m.walnut,23.73,25.186,.036,5.651,.25,8.05);
  f.fill(m.walnut,36.725,37.35,.031,5.651,.31,8.12);
  f.fill(m.walnut,10.72,19.48,.901,3.27,10.741,10.84);
  f.fill(m.walnut,23.186,50.502,.889,3.24,10.956,11.053);
  f.fill(m.white,19.674,22.974,3.192,3.381,10.709,20.789);
  f.fill(m.white,5.19,50.975,3.201,3.376,8.231,10.992);
  const lift=f.at(19.794,.042,0,-pi/2);
  for(const v of [12.7,15.581,18.586]) liftDoors(k,lift,-v);
  for(const x of [8,12,16,21.4,25.6,30.4,35.2,40.4,45.2,49.8]) {
    f.disc(m.opal,x,3.17,9.61,.067,.069,.067,8);
    f.box(m.brass,x,1.812,10.903,.052,1.334,.061);
  }
  for (const x of [1.29,12.24,25.1,36.9,49.2]) f.box(m.stone,x,2.862,1.091,1.009,5.633,.964);
  for (const x of [19.91,30.965]) {
    const r=f.at(x,.045,4.545);
    const desk=x<25;
    const w=desk?7.881:10.834,d=6.822;
    r.box(m.walnut,0,5.451,0,w+.22,.306,d+.22,.109);
    r.box(m.stone,0,.431,-3.288,w,.86,.42);
    r.box(m.amber,0,.863,-3.132,w-.31,.036,.042);
    // Woven sun screens are partially open. Narrow front strips leave
    // the plaza visible between the suspended frame and the sill.
    const slats=Math.round(w/.064);
    for(const j of count(slats)) {
      const x=(j+.5)*w/slats-w*.5;
      r.pane(j%4===0?m.brass:m.bronze,x-.007,x+.007,.84,3.082,-3.422);
    }
    r.box(m.brass,0,.922,-3.429,w-.078,.023,.036);
    for (const s of sides) {
      const long=r.at(0,0,s*d/2);
      const end=r.at(s*w/2,0,0,pi/2);
      for(const [face,length] of [[long,w],[end,d]] as const) {
        face.box(m.walnut,0,3.113,0,length,.179,.187);
        face.box(m.amber,0,3.037,.081,length-.201,.029,.017);
        const n=Math.round(length/.482);
        for(const j of count(n)) {
          const blade=face.at(-length/2+length*(j+.5)/n,0,0,-.297*s);
          blade.box(m.walnut,0,4.233,0,length/n-.053,2.14,.074);
          blade.box(m.brass,-length/n/2+.027,4.243,.041,.017,2.141,.023);
        }
      }
    }
    for(const u of desk?[-2.44,1.952]:[-2.14,0,2.14]) {
      const h=desk?3.45:3.39+u*.186;
      const z=desk?-.511:1.158;
      r.disc(m.bronze,u,(5.322+h)/2,z,.024,5.33-h,.024,8);
      r.disc(m.opal,u,h-.239,z,.188,.567,.188,16);
      for(const y of [h+.043,h-.522]) r.disc(m.brass,u,y,z,.252,.076,.252,14);
      for (const j of count(5)) {
        const a=2*j*pi/5;
        r.disc(m.brass,u+.245*Math.cos(a),h-.247,z+.245*Math.sin(a),.013,.554,.013,6);
      }
    }
    const rug=r.at(0,0,desk?.973:.244);
    rug.box(m.navy,0,.015,0,w-1.346,.031,desk?3.2:4.762);
    for(const i of count(4)) for(const j of count(3)) {
      const step=(w-1.346)/4, p=desk?3.2/3:4.762/3;
      rug.box([m.green,m.navy,m.teal,m.carpet,m.linen][(i*2+j*3)%5],(i-1.5)*step,.033,(j-1)*p,step-.009,.014,p-.011);
    }
    if(desk) {
      for(const [a,s] of [[-.863,2.356],[1.957,1.673]]) {
        const counter=r.at(a,0,-.644);
        counter.box(m.shadow,0,.092,0,s-.237,.173,.591,.07);
        counter.box(m.walnut,0,.578,0,s,1.017,.883,.169);
        counter.box(m.amber,0,1.043,.427,s-.147,.026,.041);
        for (const i of count(20)) counter.box(m.walnut,((i+.5)/20-.5)*(s-.288),.597,.446,.03,.812,.027);
        counter.box(m.bronze,0,1.11,0,s+.054,.069,.926,.027);
        counter.disc(m.brass,.377,1.327,.171,.017,.45,.017,8);
        counter.egg(m.opal,.377,1.568,.171,.084,.131,.084);
        counter.add(m.iron,new THREE.BoxGeometry(.456,.309,.039).rotateX(.244),-.163,1.312,-.213);
        counter.box(m.shadow,-.169,1.155,-.063,.446,.031,.229);
      }
      const vase=r.at(-1.73,1.148,-.654);
      vase.disc(m.shadow,0,.082,0,.069,.164,.102,14);
      for (const i of count(7)) {
        const x=.13*Math.cos(i*2.4), z=.096*Math.sin(i*2.4);
        const h=.237+.184*Math.sin(i*2.41)**2;
        vase.rod(m.green,[0,.132,0],[x,h,z],.011);
        vase.egg(m.green,x*.62,h*.78,z*.59,.054,.033,.028,6);
        vase.egg(m.linen,x,h,z,.039,.037,.036,6);
      }
      const bench=r.at(-3.406,0,.34,-pi/2);
      bench.box(m.walnut,0,.242,0,4.832,.454,.868);
      bench.box(m.linen,0,.488,0,4.742,.147,.817,.069);
      bench.box(m.linen,0,.762,-.302,4.736,.51,.208,.067);
      for (const i of sides) {
        bench.add(i<0?m.green:m.pink,new THREE.BoxGeometry(.518,.476,.183).rotateX(-.207).rotateZ(i*.132),i*1.963,.791,-.105);
      }
      const tea=r.at(-2.36,.039,-.731);
      tea.disc(m.brass,0,.038,0,.203,.041);
      tea.disc(m.brass,0,.272,0,.021,.451);
      tea.disc(m.white,0,.524,0,.327,.059,.326,22);
      tea.box(m.teal,0,.579,0,.24,.046,.176);
      tea.box(m.linen,-.01,.621,.01,.214,.038,.182);
      armchair(k,r.at(-1.54,.019,1.518,1.114));
    } else {
      for (const s of sides) {
        const bench=r.at(s*2.874,0,-2.454);
        bench.box(m.walnut,0,.235,0,4.21,.443,.886);
        bench.box(m.linen,0,.496,.047,4.197,.151,.82,.063);
        bench.box(m.linen,0,.789,-.274,4.187,.617,.206,.073);
        for (const j of [-1,1]) {
          const cushion=new THREE.BoxGeometry(.434,.442,.158).rotateX(-.24).rotateZ(j*.117);
          bench.add(j===1?m.green:m.navy,cushion,1.59*j,.773,-.093);
        }
        const seat=r.at(s*1.716,.036,.512,pi-s*.549);
        seat.box(m.navy,0,.424,0,.879,.286,.797,.142);
        seat.box(m.navy,0,.697,-.294,.899,.543,.256,.124);
        for (const u of sides) for (const v of sides) seat.rod(m.walnut,[u*.343,0,v*.361],[u*.286,.424,v*.268],.046);
        const tea=r.at(s*2.663,.042,-.43);
        tea.disc(m.brass,0,.026,0,.245,.046,.276);
        tea.disc(m.brass,0,.266,0,.037,.469);
        tea.disc(m.bronze,0,.493,0,.512,.046,.502,24);
        tea.disc(m.white,0,.52,0,.117,.025);
        tea.disc(m.white,0,.57,0,.058,.087,.047,10);
        tea.disc(m.walnut,0,.614,0,.049,.005,.049,10);
      }
    }
  }
}

// The north central L15 room uses the rose colourway shown by Artyzen.
// Model the full route from the recessed lift landing to the window.
export function room(k: Artyzen) {
  const { frame, m } = k;
  const f=frame(lodging.left,bedroom,lodging.near);
  const w=lodging.right-lodging.left, d=lodging.deep-lodging.near;
  f.fill(m.oak,0,w,-.184,0,.013,d);
  f.fill(m.white,.01,w-.009,3.558,3.712,.012,d+.019);
  f.fill(m.pink,0,.115,.001,3.56,.01,5.46);
  f.fill(m.slate,w-.126,w,0,3.58,.01,d);
  f.fill(m.slate,.011,w-.023,0,.232,.011,.234);
  f.fill(m.white,.014,w-.049,3.157,3.567,.038,.229);
  // The small L-shaped internal light shares the bathroom wall with the
  // television. Keep the bronze jambs entirely clear of its screen.
  for (const [z0,z1,lo,hi] of [
    [.079,3.676,2.269,3.557], [.079,.406,0,2.269], [1.438,3.676,0,2.269],
    [.405,.671,0,.734], [.673,1.439,0,1.308],
  ]) {
    f.fill(m.white,3.609,3.773,lo,hi,z0,z1);
    f.fill(m.slate,3.772,3.797,lo+.001,hi-.001,z0+.002,z1-.002);
  }
  f.at(3.692,0,0,pi/2).pane(m.clear,.406,.673,.734,2.269);
  f.at(3.692,0,0,pi/2).pane(m.clear,.673,1.438,1.308,2.269);
  for (const [z,lo] of [[.406,.734],[.673,.734],[1.437,1.308]]) f.box(m.brass,3.692,(lo+2.271)/2,z,.19,2.298-lo,.031);
  for (const [h,z0,z1] of [[.734,.406,.673],[1.308,.673,1.438],[2.269,.406,1.438]]) f.box(m.brass,3.692,h,(z0+z1)/2,.191,.033,z1-z0);
  f.fill(m.white,3.611,3.768,2.718,3.559,3.658,5.412);
  f.fill(m.slate,3.609,3.782,.001,3.559,5.409,d);
  f.fill(m.slate,2.563,3.649,.018,2.649,5.356,5.511);
  f.fill(m.slate,2.547,2.691,.014,2.715,5.48,d);
  f.fill(m.pink,.045,1.068,.01,3.565,5.368,5.508);
  f.fill(m.pink,1.041,3.611,2.644,3.568,5.396,5.491);
  f.fill(m.shadow,1.112,3.593,2.692,2.918,5.366,5.414);
  for (const i of count(24)) f.box(m.bronze,1.164+i*.102,2.804,5.344,.021,.213,.036);
  f.fill(m.slate,.066,2.571,.001,.041,5.501,d);
  f.fill(m.slate,.019,1.018,.015,2.652,5.468,d-.037);
  f.fill(m.shadow,1.018,2.638,2.592,2.734,5.474,d);
  f.fill(m.slate,.012,1.163,0,3.571,d-.18,d);
  f.fill(m.slate,2.345,w-.002,0,3.577,d-.15,d);
  f.fill(m.slate,1.132,2.368,2.436,3.56,d-.156,d);
  for(const x of [1.17,2.351]) f.box(m.walnut,x,1.241,d-.099,.054,2.481,.24);
  f.box(m.walnut,1.206,1.225,d-.694,.076,2.422,1.083);
  f.box(m.brass,1.273,1.07,d-1.062,.061,.077,.219);
  for(const i of count(15)) f.box(m.oak,1.248,1.668,d-1.189+i*.063,.023,1.306,.03);
  f.box(m.mirror,1.031,1.634,6.183,.025,1.612,1.022);
  f.box(m.oak,1.155,.396,6.062,.353,.161,.873,.041);
  f.box(m.opal,1.731,2.578,6.11,.092,.036,.092);

  bedroomFitout(k,f);
  bathroom(k,f.at(3.774,0,0));
  // Partial corridor terminates at contrasting arch reveals. No projection
  // of a fake floor or city view beyond either end.
  const hall=f.at(0,0,d);
  hall.fill(m.green,-12.76,12.37,-.19,0,0,1.811);
  hall.fill(m.white,-12.74,12.35,2.733,2.859,-.02,1.897);
  hall.fill(m.white,-12.745,.04,0,2.744,-.154,.009);
  hall.fill(m.white,w-.034,12.349,0,2.736,-.153,.011);
  hall.fill(m.white,-12.721,12.358,0,2.762,1.791,1.917);
  hall.fill(m.walnut,-12.762,-12.692,0,2.74,.007,1.807);
  hall.fill(m.walnut,12.294,12.369,0,2.745,.009,1.808);
  for(const x of [-9.6,-3.942,7.598,10.124]) {
    hall.box(m.shadow,x,1.337,.022,1.74,2.678,.089);
    hall.box(m.oak,x,1.232,.089,1.217,2.464,.06);
    for(const j of count(15)) hall.box(m.walnut,x+.202-j*.052,1.666,.125,.021,1.282,.025);
    hall.box(m.brass,x+.462,1.122,.149,.104,.281,.041);
    hall.box(m.opal,x+.761,1.41,.084,.054,.141,.017);
  }
  for(const x of [-10.733,-7.89,-5.043]) liftDoors(k,hall.at(0,0,1.781,pi),-x);
  // Backlit handrail and arched end moulding.
  hall.box(m.amber,4.232,.131,1.775,15.71,.033,.033);
  hall.box(m.brass,4.232,.181,1.726,15.701,.046,.066);
  for(const x of count(9)) hall.disc(m.opal,11.382-x*2.711,2.718,.973,.052,.051,.052,10);
  const end=hall.at(12.246,0,.89,pi/2);
  for (const s of sides) end.box(m.amber,s*.697,.902,0,.028,1.794,.044);
  end.pipe(m.amber,count(15).map(i=>[Math.cos(i*pi/14)*.696,1.798+.696*Math.sin(i*pi/14),0]),.017,18);
  for(const x of count(31)) hall.box(m.teal,x*.793-12.306,.003,.896,.012,.006,1.668);
}

function bedroomFitout({m}:Artyzen,f:Frame) {
  f.box(m.oak,.213,.516,2.403,.197,1.039,4.066);
  for(const i of count(73)) f.box(m.oak,.317,.561,.417+i*.055,.025,.912,.025);
  f.box(m.linen,.381,.801,2.37,.173,.718,2.237,.063);
  f.box(m.mirror,.121,1.122,1.136,.033,.166,1.38);
  f.box(m.carpet,1.873,.017,2.452,2.926,.034,3.096);
  f.box(m.navy,2.801,.038,2.456,.947,.016,3.049);
  for (const i of count(10)) f.box(i%3===0?m.teal:m.carpet,2.775,.047,1.224+.275*i,.852,.013,.247);
  f.box(m.walnut,1.246,.142,2.414,1.67,.278,1.643,.058);
  f.box(m.oak,1.356,.289,2.413,2.233,.181,2.064,.055);
  f.box(m.linen,1.405,.468,2.412,2.124,.268,2.001,.123);
  // The quilt folds over the mattress at the foot and both sides. A small
  // offset sinusoid at each long edge keeps the tucked blanket irregular.
  const quilt=new THREE.BoxGeometry(1.752,.213,2.164,21,4,24);
  const p=quilt.getAttribute('position');
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const edge=Math.max(0,(Math.abs(z)-.831)/.251);
    const hem=Math.max(0,(x-.641)/.235);
    const drape=.268*edge**2+.251*hem**2-.163*hem*edge;
    const crease=.006*Math.sin(z*10+x*8)+.011*Math.sin(x*17-z*3)+.005*Math.cos(z*29+x*7);
    p.setXYZ(i,x-.051*hem**2,y-drape+crease,z*(1-.037*edge**2));
  }
  quilt.computeVertexNormals();
  f.add(m.silk,quilt,1.742,.677,2.416);
  f.box(m.silk,.978,.782,2.42,.336,.106,2.109,.051);
  for (const s of sides) {
    for (const j of [0,1]) {
      const pillow=new THREE.SphereGeometry(1,14,8);
      const p=pillow.getAttribute('position');
      for(let i=0;i<p.count;i++) {
        const squash=(t:number)=>Math.sign(t)*Math.abs(t)**.55;
        p.setXYZ(i,.129*squash(p.getX(i)),.263*squash(p.getY(i)),.447*squash(p.getZ(i)));
      }
      pillow.computeVertexNormals();
      pillow.rotateZ((.15+j*.294)).rotateY(s*.041);
      f.add(m.silk,pillow,.586+.244*j,.891-.027*j,2.414+s*.465);
    }
    const table=f.at(.554,0,2.403+s*1.411);
    table.box(m.oak,0,.413,0,.536,.279,.613,.035);
    table.box(m.oak,.271,.401,0,.017,.182,.574);
    table.box(m.brass,.291,.439,0,.022,.02,.18);
    table.box(m.iron,-.219,.83,0,.022,.184,.299);
    for(const i of count(5)) table.box(m.brass,-.202,.839,-.102+i*.051,.016,.036,.027);
    if(s===-1) {
      table.disc(m.brass,.117,2.303,0,.011,2.488,.011,8);
      table.rod(m.brass,[-.431,1.528,0],[.121,1.528,0],.021);
      table.rod(m.brass,[-.431,2.752,0],[.121,2.752,0],.021);
    } else {
      table.disc(m.brass,.027,.571,0,.103,.029);
      table.disc(m.brass,-.018,.821,0,.012,.534,.012,8);
      table.rod(m.brass,[-.018,1.091,0],[.156,1.091,0],.025);
    }
    table.disc(m.brass,.134,1.019,0,.074,.058,.074,12);
    table.disc(m.opal,.134,.933,0,.073,.16,.073,14);
    table.egg(m.opal,.134,.86,0,.073,.074,.073,12);
  }
  f.box(m.iron,3.552,1.436,2.329,.126,.904,1.517,.045);
  f.box(m.shadow,3.479,1.431,2.326,.029,.847,1.462);
  f.box(m.oak,.754,.79,5.02,1.267,.128,.687,.048);
  f.box(m.oak,.656,1.395,5.26,.822,1.036,.198,.05);
  f.box(m.mirror,.653,1.406,5.148,.673,.923,.036);
  f.box(m.oak,1.284,.374,5.047,.062,.747,.607);
  f.box(m.navy,.913,.425,4.524,.427,.156,.471,.058);
  for(const i of sides) for(const j of sides) f.rod(m.oak,[.901+i*.211,0,4.515+j*.215],[.91+i*.16,.442,4.515+j*.154],.034);
  f.box(m.oak,.911,.686,4.343,.39,.306,.044,.018);
  f.add(m.brass,new THREE.CylinderGeometry(.415,.415,.091,32).rotateZ(pi/2),.161,2.456,4.437);
  f.add(m.mirror,new THREE.CylinderGeometry(.391,.391,.029,32).rotateZ(pi/2),.221,2.456,4.437);
  // Full-height privacy curtains are folded back against the transoms.
  for(const x of [.352,3.378]) {
    const a:Vec3[] = [], b:Vec3[]=[];
    for(const j of count(33)) {
      const u=x+(j-16)*.014;
      const z=.297+.058*Math.sin(j*pi/4);
      a.push([u,.072,z]); b.push([u,3.247,z-.012]);
    }
    f.strip(m.linen,b,a);
    f.box(m.linen,x,1.658,.198,.401,3.144,.073);
  }
  // Reserve the clear strip between the window seat and the east curtain.
  const edge=2.881, start=1.465;
  f.box(m.oak,(edge+start)/2,.259,.524,edge-start,.477,.511,.071);
  f.box(m.linen,(edge+start)/2,.503,.524,edge-start-.001,.094,.512,.042);
  f.disc(m.white,1.849,.639,.94,.402,.036,.404,28);
  for(const i of sides) for(const j of sides) f.rod(m.brass,[1.849+i*.193,.04,.94+j*.182],[1.849+i*.193,.62,.94+j*.182],.017);
  f.disc(m.white,1.798,.709,.916,.049,.095,.044,12);
  f.disc(m.walnut,1.798,.757,.916,.04,.006,.04,12);
  f.add(m.brass,new THREE.TorusGeometry(.029,.007,5,10),1.854,.716,.916);
  f.box(m.walnut,2.023,.672,.862,.171,.025,.226);
  f.box(m.linen,2.022,.69,.862,.17,.017,.218);
  for(const x of [1.681,2.864]) for(const z of [1.07,4.257]) f.disc(m.opal,x,3.549,z,.042,.031,.042,8);
}

function bathroom({m}:Artyzen, f:Frame) {
  const width=lodging.right-lodging.left-3.774-.126;
  const cx=width/2;
  f.fill(m.slate,0,width,-.052,.038,.194,7.93);
  f.fill(m.slate,.009,.605,.033,3.233,.051,.187);
  f.fill(m.slate,1.318,width,.033,3.237,.056,.186);
  f.box(m.linen,1.243,1.764,.196,.125,3.044,.059);
  for (const i of count(5)) f.box(m.white,1.171+i*.031,1.745,.229,.019,3.036,.041);
  f.fill(m.iron,.08,width-.08,.037,.044,3.447,3.527);
  for (const i of count(17)) f.box(m.mirror,.13+i*.101,.045,3.481,.056,.011,.063);
  // The vault is hollow and springs from the tiled wall. The line of
  // light follows its two spring points, leaving a slot above the tub.
  const vault=(v:number):Vec3[]=>count(25).map(i=>{
    const a=i*pi/24;
    return [cx+cx*Math.cos(a),2.431+.864*Math.sin(a),v];
  });
  f.strip(m.white,vault(.16),vault(3.992));
  for(const x of [.031,width-.028]) f.box(m.amber,x,2.438,2.026,.029,.029,3.73);
  f.fill(m.slate,.005,width-.014,2.712,2.834,3.978,7.922);
  // Wall-hung shower, individual bottle pumps and freestanding bath.
  f.rod(m.mirror,[width,2.271,3.028],[1.296,2.271,3.028],.032,.032,true);
  f.disc(m.mirror,1.294,2.252,3.028,.134,.04,.134,20);
  f.disc(m.slate,1.294,2.232,3.028,.122,.011,.122,20);
  for(const j of count(15)) {
    const a=j*pi*2/15;
    f.disc(m.white,1.294+.089*Math.cos(a),2.225,3.028+.089*Math.sin(a),.006,.007,.006,5);
  }
  for(const z of [2.773,3.036,3.284]) {
    f.disc(m.shadow,width-.081,1.206,z,.052,.171,.052,10);
    f.disc(m.white,width-.081,1.215,z,.053,.106,.053,10);
    f.disc(m.shadow,width-.081,1.314,z,.015,.057,.015,8);
    f.box(m.shadow,width-.092,1.346,z,.061,.009,.017);
    f.box(m.mirror,width-.042,1.156,z,.092,.032,.062);
  }
  const tub=f.at(1.298,0,1.496);
  const rim=(a:number,b:number,h:number):Vec3[]=>{
    const ring=roundedPlan(localFace(0,0,0),a,b,2.851,32);
    return [...ring,ring[0]].map(([x,z])=>[x,h,z]);
  };
  const base=rim(.31,.719,.079), foot=rim(.297,.688,.04);
  const outside=rim(.406,.861,.574), top=rim(.392,.844,.593);
  const inside=rim(.345,.792,.588), bottom=rim(.253,.67,.171);
  tub.strip(m.white,foot,base);
  tub.strip(m.silk,base,outside);
  tub.strip(m.silk,outside,top);
  tub.strip(m.silk,top,inside);
  tub.strip(m.white,inside,bottom);
  tub.slab(m.white,bottom.slice(0,-1).map(([x,,z])=>[x,z]),.119,.171);
  tub.disc(m.mirror,0,.175,.425,.048,.01,.048,14);
  f.pipe(m.mirror,[[.72,.046,1.899],[.72,.758,1.899],[.749,.851,1.899],[.827,.875,1.899],[1.018,.866,1.899],[1.031,.795,1.899]],.021,14,8);
  f.disc(m.mirror,.72,.065,1.899,.097,.053);
  f.rod(m.mirror,[.742,.689,1.899],[.681,.931,1.899],.027);
  f.at(.181,0,3.592,-pi/2).pane(m.clear,.011,.793,.049,2.559);
  f.box(m.mirror,.181,1.304,3.625,.029,2.535,.029);
  // Narrow recessed washstand between the wet room and WC.
  const vanity=f.at(width,0,4.682,pi/2);
  vanity.box(m.slate,0,.757,.322,1.678,.211,.671);
  vanity.box(m.slate,0,.879,.559,1.674,.036,.176);
  vanity.box(m.slate,0,.878,.128,1.656,.035,.264);
  for (const s of sides) vanity.box(m.slate,s*.623,.876,.366,.415,.033,.215);
  vanity.box(m.white,0,.865,.359,.845,.031,.235,.013);
  vanity.disc(m.bronze,0,.883,.353,.036,.005,.036,10);
  vanity.box(m.oak,0,.209,.343,1.701,.052,.669);
  vanity.box(m.mirror,0,1.717,.039,1.127,1.247,.043);
  vanity.box(m.amber,0,1.714,.022,1.197,1.299,.025);
  vanity.box(m.mirror,0,1.061,.173,.036,.034,.263);
  vanity.disc(m.mirror,0,1.035,.304,.018,.08,.018,10);
  for(const i of [0,1,2]) {
    vanity.box(m.silk,.305,.289+i*.109,.389,.611,.103,.45,.042);
    vanity.box(m.linen,.309,.313+i*.109,.614,.518,.014,.009);
  }
  vanity.disc(m.mirror,-.67,.935,.392,.079,.036);
  vanity.disc(m.mirror,-.67,1.076,.392,.009,.241,.009,8);
  for(const [r,z,mat] of [[.114,.381,m.mirror],[.107,.396,m.opal],[.097,.407,m.slate]] as const)
    vanity.add(mat,new THREE.CylinderGeometry(r,r,.021,20).rotateX(pi/2),-.67,1.199,z);
  vanity.disc(m.brass,.631,2.437,.468,.009,.578,.009,8);
  vanity.disc(m.opal,.631,2.143,.468,.068,.177,.068,14);
  vanity.egg(m.opal,.631,2.067,.468,.067,.063,.067);
  f.fill(m.slate,.698,width,0,2.731,5.622,5.739);
  f.fill(m.slate,.012,width-.009,.011,2.724,7.512,7.761);
  f.box(m.white,1.12,.626,7.422,.516,1.076,.213,.067);
  f.egg(m.white,1.12,.302,7.011,.247,.212,.364,12);
  f.egg(m.white,1.12,.491,7.014,.231,.046,.333,12);
  f.box(m.mirror,1.12,.992,7.298,.122,.063,.04);
  f.disc(m.opal,.871,2.691,6.674,.054,.044,.054,8);
}
