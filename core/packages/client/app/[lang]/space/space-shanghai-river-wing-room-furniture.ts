import * as THREE from 'three';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import { furniture } from './space-bund-regent-interiors-furniture';
import { guestService } from './space-bund-regent-interiors-service';
import type { Vec3 } from './space-state';
import { detail, fabric } from './space-shanghai-river-wing-room-detail';

export function chandelier(k: Studio) {
  const { m, place, add, disc, ball, turn, tube } = k;
  const n=6, a=2*pi/n;
  const jewel = (x: number, y: number, z: number, radius: number, aspect=1.4) =>
    add(m.crystal, new THREE.OctahedronGeometry(radius).scale(1,aspect,1), x, y, z);
  place(.047,2.92,4.147,.16,()=>{
    disc(m.plaster,0,-.009,0,.215,.018,.215,1,24);
    k.ring(m.washed,0,-.021,0,.172,.009,.172,false,24);
    turn(m.silver,0,0,0,[[.026,-.097],[.036,-.072],[.079,-.061],[.098,-.018]],1,16);
    disc(m.silver,0,-.253,0,.01,.339);
    turn(m.crystal,0,0,0,[[.025,-.469],[.083,-.431],[.092,-.402],[.052,-.372],
      [.031,-.348],[.057,-.314],[.037,-.236],[.047,-.17],[.019,-.104]],1,16);
    jewel(0,-.499,0,.04);
    for(let i=0;i<n;++i)place(0,0,0,i*a,()=>{
      tube(m.crystal,[[.061,-.405,0],[.12,-.377,0],[.16,-.319,0],[.215,-.353,0],
        [.265,-.4,0],[.312,-.387,0],[.331,-.33,0]],.013,14);
      turn(m.crystal,.331,0,0,[[.009,-.341],[.02,-.324],[.042,-.313],[.054,-.298],[.011,-.293]],1,11);
      disc(m.satin,.331,-.25,0,.012,.102);
      ball(m.wick,.331,-.184,0,.019,.035,.019,7);
      // Short drops, six scalloped bead chains, and a second tier to the stem.
      for(let j=0;j<3;++j) {
        const r=.296+j*.034;
        k.rod(m.silver,[r,-.315,0],[r,-.421,0],.0022,.0022,false);
        jewel(r,-.419,0,.013);
        jewel(r,-.46-.015*(j%2),0,.013,2.49);
      }
      const drape = (u:number):Vec3 => [.331*(1-u+u*Math.cos(a)),-.309-.168*4*u*(1-u),.331*u*Math.sin(a)];
      const swag = (u:number):Vec3 => [.026+.27*u,-.447-.071*u-.152*4*u*(1-u),0];
      for(const fn of [drape,swag]) {
        tube(m.silver,samples(6,fn),.0019,7);
        for(let j=1;j<14;++j)jewel(...fn(j/14),j%2?.009:.012);
        const [x,y,z] = fn(.5);
        jewel(x,y-.033,z,.011,2.8);
      }
      tube(m.crystal,[[.019,-.134,0],[.125,-.176,0],[.157,-.222,0],[.123,-.251,0]],.008,8);
      jewel(.124,-.275,0,.013,2.18);
      k.rod(m.silver,[.296,-.518,0],[.296,-.45,0],.003,.003,false);
    });
  });
}

function officeChair(k:Studio) {
  const { m, place, box, disc, tube, rod } = k;
  // Five twin-wheel casters and a curved woven suspension back.
  for(let i=0;i<5;++i)place(0,0,0,i*2*pi/5,()=>{
    rod(m.silver,[0,.157,0],[.312,.099,0],.036,.029,false);
    rod(m.silver,[.309,.109,0],[.31,.036,0],.018);
    for(const s of both) k.add(m.smoke,new THREE.CylinderGeometry(.035,.035,.023,8).rotateX(pi/2),.318,.035,s*.02);
  });
  disc(m.piano,0,.234,0,.042,.226);
  disc(m.silver,0,.366,0,.023,.113);
  box(m.smoke,0,.412,0,.401,.07,.395,.023);
  box(m.piano,0,.465,0,.512,.096,.488,.044,-.041);
  for(const s of both) {
    tube(m.piano,[[s*.15,.431,-.11],[s*.277,.451,-.118],[s*.279,.632,-.065]],.019,6);
    box(m.smoke,s*.277,.653,-.031,.067,.042,.241,.019);
  }
  const shape = (u:number,v:number):Vec3 => [
    (u-.5)*(.467+.058*Math.sin(pi*v)),.493+.534*v-.039*Math.cos(2*pi*u)*v,
    -.221-.086*v+.044*Math.sin(1.71*pi*v)+.089*(u-.5)**2];
  for(const s of both) for(let i=0;i<2;++i) {
    const edge=(t:number)=>i?shape(t,(s+1)/2):shape((s+1)/2,t);
    tube(m.piano,samples(9,edge),.023,11);
    if (i) for(const t of [0,1]) k.ball(m.piano,...edge(t),.024,.024,.024,7);
  }
  for(let j=1;j<17;++j) {
    fabric(k,m.smoke,6,1,(u,v)=>shape(u,(j-v*.67)/17));
    fabric(k,m.smoke,6,1,(u,v)=>{
      const [x,y,z]=shape(1-u,(j-v*.67)/17);
      return [x,y,z-.003];
    });
  }
  for(let j=1;j<18;++j)fabric(k,m.piano,1,6,(u,v)=>shape((j-u*.43)/18,1-v));
  tube(m.piano,[[0,.392,-.16],[0,.484,-.271],[0,.69,-.248]],.031,6);
  tube(m.piano,[[-.232,.698,-.201],[0,.688,-.254],[.232,.698,-.201]],.034,8);
}

export function writingDesk(k: Studio) {
  const { m, place, disc, turn, box, rod }=k;
  const { bar, frame, draw, switchPlate, lilies }=detail(k);
  place(-1.285,0,2.058,0,()=>{
    for(const s of both)for(const t of both) {
      const x=.675*s, z=.286*t;
      bar(m.gold,x,.045,z,.041,.09,.041);
      bar(m.wenge,x,.359,z,.05,.546,.05);
      bar(m.gold,x,.579,z,.053,.016,.053);
    }
    box(m.wenge,0,.661,0,1.46,.128,.664,.013);
    box(m.walnut,0,.74,0,1.497,.044,.701,.017);
    bar(m.gold,0,.716,0,1.48,.007,.678);
    // Glazed marble top with a dark writing inset and fine brass rule.
    box(m.shell,0,.768,0,1.483,.022,.688,.009);
    bar(m.wenge,.031,.782,.071,.672,.008,.449);
    bar(m.ochre,.029,.787,.071,.653,.003,.43);
    bar(m.walnut,.026,.7895,.071,.638,.003,.415);
    for (const x of [-.531,0,.531]) {
      frame(m.gold,x,.659,.336,x===0?.661:.323,.091,.005,.005);
      if(x)draw(m.gold,x,.669,.341,.11);
    }
    disc(m.gold,-.563,.791,-.068,.113,.024);
    disc(m.silver,-.563,.935,-.068,.024,.281);
    turn(m.crystal,-.563,.831,-.068,[[.056,0],[.038,.026],[.046,.188],[.051,.237]],1,9);
    turn(m.glow,-.563,0,-.068,[[.222,1.047],[.122,1.243],[.117,1.243],[.216,1.047]],1,22);
    disc(m.satin,-.563,1.052,-.068,.203,.007);
    disc(m.silk,-.563,1.238,-.068,.123,.009);
    disc(m.gold,-.563,1.248,-.068,.013,.029);
    lilies(.392,.779,-.207,.324);
    place(-.003,.791,.07,-.071,()=>{
      bar(m.linen,0,.011,0,.229,.022,.158);
      bar(m.satin,0,.023,0,.232,.003,.161);
      for(let j=0;j<7;++j)bar(m.grey,-.007,.025,-.038+j*.014,.149-.017*(j%3),.0011,.0013);
      bar(m.gold,-.017,.025,-.062,.127,.0016,.005);
      rod(m.piano,[.144,.005,.075],[.156,.005,-.079],.008);
      rod(m.gold,[.144,.005,.075],[.144,.005,.082],.006);
    });
    place(.618,.779,-.138,-.215,()=>{
      box(m.wenge,0,.021,0,.201,.042,.195,.011);
      bar(m.linen,0,.047,0,.185,.012,.177);
      bar(m.ochre,0,.055,0,.184,.008,.174);
    });
  });
  place(-2.103,.917,2.121,-pi/2,()=>switchPlate(0,0,0,4));
  place(-1.307,0,2.862,pi-.32,()=>officeChair(k));
}

export function readingCorner(k: Studio) {
  const { m, box, disc, turn, rod, place } = k;
  const { cushion, fruit, teaCup } = furniture(k);
  place(1.534,0,1.992,.419,()=>{
    for(const x of both)for(const z of both) {
      rod(m.walnut,[x*.302,0,z*.29],[x*.282,.251,z*.26],.057,.055,false);
    }
    box(m.grey,0,.208,0,.722,.173,.69,.046);
    box(m.boucle,0,.611,-.292,.758,.815,.197,.072,-.158);
    cushion(m.boucle,0,.746,-.197,.651,.485,.165,-.163,.003,14,m.grey);
    cushion(m.washed,0,.359,.078,.598,.581,.199,-1.567,.003,15,m.grey);
    for(const s of both)box(m.boucle,.316*s,.424,.045,.134,.371,.614,.055,-.045);
    cushion(m.silk,0,.544,-.021,.401,.219,.154,-.148,-.034,15,m.linen);
    for(const s of both) for(const u of both)rod(m.wenge,[s*.23,0,.82+.211*u],[s*.22,.233,.82+.193*u],.047,.05,false);
    box(m.boucle,0,.216,.82,.588,.128,.536,.039);
    cushion(m.boucle,0,.327,.822,.613,.554,.177,-1.568,.003,16,m.grey);
  });
  // The round tea table and floor lamp fill the recess on either side of
  // the reading chair. Preserve a clear route between table and desk.
  place(.576,0,1.818,.16,()=>{
    for(let i=0;i<3;++i)place(0,0,0,i*2*pi/3,()=>{
      rod(m.wenge,[.231,0,0],[.202,.437,0],.036,.033,false);
    });
    disc(m.wenge,0,.449,0,.278,.068,.278,.99,22);
    disc(m.gold,0,.479,0,.283,.009,.283,1,24);
    disc(m.piano,0,.491,0,.292,.021,.292,1,28);
    fruit(-.091,.502,-.039);
    teaCup(.143,.502,.037);
  });
  place(.992,0,1.588,0,()=>{
    disc(m.silver,0,.022,0,.149,.044,.149,.89);
    disc(m.gold,0,.751,0,.018,1.431);
    disc(m.silver,0,1.046,0,.032,.038);
    turn(m.crystal,0,0,0,[[.019,1.071],[.039,1.195],[.031,1.276],[.014,1.343]],1,12);
    turn(m.glow,0,0,0,[[.189,1.284],[.176,1.542],[.171,1.542],[.184,1.284]],1,24);
    disc(m.satin,0,1.29,0,.179,.007);
    for (const [y,r] of [[1.286,.19],[1.539,.177]]) k.ring(m.washed,0,y,0,r,.003,r,false,22);
    disc(m.silk,0,1.537,0,.177,.009);
    disc(m.gold,0,1.545,0,.014,.031);
  });
}

function teaService(k:Studio) {
  const { m, box, place, turn, disc, tube } = k;
  const { bar, draw, frame, switchPlate } = detail(k);
  const { teaPot, teaBowl, water }=guestService(k);
  bar(m.wenge,0,.018,0,1.08,.036,.369);
  box(m.wenge,0,.447,0,1.145,.84,.404,.018);
  for (const s of both) {
    bar(m.walnut,.274*s,.45,.209,.528,.731,.016);
    frame(m.gold,.274*s,.449,.219,.496,.698,.006,.005);
    draw(m.gold,.274*s,.728,.22,.137);
  }
  box(m.shell,0,.885,0,1.18,.047,.431,.013);
  bar(m.walnut,0,1.405,-.192,1.154,1.015,.048);
  for(const s of both) {
    bar(m.wenge,.555*s,1.387,-.002,.035,.99,.362);
    bar(m.gold,.555*s,1.386,.18,.01,.986,.006);
  }
  bar(m.wenge,0,1.887,-.011,1.149,.048,.393);
  bar(m.wenge,0,1.516,-.011,1.071,.042,.354);
  bar(m.glow,0,1.486,.116,.895,.016,.014);
  switchPlate(-.358,1.116,-.159,2);
  turn(m.silver,-.388,.909,.049,[[.079,0],[.092,.035],[.083,.169],[.069,.199],[.021,.216]],1,14);
  disc(m.piano,-.388,.925,.049,.096,.032);
  disc(m.piano,-.388,1.129,.049,.028,.026);
  tube(m.smoke,[[-.458,1.085,.049],[-.508,1.107,.049],[-.524,1.04,.049],[-.471,.965,.049]],.014,8);
  k.rod(m.silver,[-.362,1.043,.084],[-.304,1.102,.128],.036);
  bar(m.wenge,.025,.921,.016,.461,.025,.29);
  teaPot(.031,.934,-.044,.17);
  for(const s of both)teaBowl(.034+s*.124,.934,.085);
  for(const s of both)water(.393+.047*s,.909,-.017,.246);
  for(let i=0;i<3;i++) {
    const x=-.378+i*.13;
    disc([m.bronze,m.walnut,m.tea][i],x,1.608,.022,.052,.142,.052,1,12);
    disc(m.gold,x,1.68,.022,.054,.013,.054,1,12);
    bar(m.satin,x,1.608,.075,.034,.041,.004);
  }
  for(const s of both)place(.265+s*.098,1.537,.04,0,()=>{
    turn(m.glass,0,0,0,[[.035,0],[.034,.087],[.041,.111],[.045,.173],[.041,.173],[.033,.025]],1,12);
    disc(m.crystal,0,.01,0,.034,.019);
  });
}

export function consoleAndBar(k: Studio) {
  const { m, place, box } = k;
  const { frame, bar, draw } = detail(k);
  place(-2.105,0,4.632,-pi/2,()=>{
    for(const x of [-.602,.602])for(const z of [.062,.367])bar(m.wenge,x,.084,z,.061,.168,.063);
    box(m.wenge,0,.384,.223,1.39,.581,.449,.018);
    for(const s of both) {
      bar(m.walnut,s*.337,.375,.454,.652,.476,.025);
      frame(m.gold,s*.337,.375,.47,.587,.402,.007,.007);
      draw(m.gold,s*.337,.52,.475,.14);
    }
    bar(m.gold,0,.658,.223,1.401,.009,.459);
    box(m.wenge,0,.687,.223,1.426,.051,.473,.012);
    // 37 in 16:9 display and stand.
    box(m.piano,0,.728,.204,.423,.031,.194,.012);
    box(m.smoke,0,.797,.178,.084,.144,.063);
    box(m.smoke,0,1.045,.172,.865,.509,.051,.019);
    bar(m.piano,0,1.045,.201,.82,.461,.009);
    bar(m.silver,0,.803,.201,.069,.008,.004);
    place(.524,.714,.238,.195,()=>{
      box(m.smoke,0,.013,0,.062,.026,.191,.009);
      for(let i=0;i<5;i++)for(let j=0;j<3;j++)bar(m.grey,(j-1)*.014,.027,.015+i*.014,.01,.005,.008);
      k.disc(m.silver,0,.026,-.026,.018,.009);
    });
  });
  // Upholstered luggage ledge beside the media cabinet. Brass corner caps,
  // belts, stitched handles and castors are separate from the rigid shell.
  place(-1.84,0,5.957,pi/2,()=>{
    for(const x of both)for(const z of both)bar(m.wenge,.416*x,.183,.185*z,.049,.366,.047);
    box(m.wenge,0,.333,0,1.021,.079,.483,.024);
    box(m.grey,0,.395,0,.997,.082,.472,.034);
    place(-.043,.436,0,.043,()=>{
      box(m.walnut,0,.139,0,.686,.277,.403,.048);
      box(m.ochre,0,.175,0,.693,.019,.41,.008);
      for(const s of both) {
        box(m.wenge,.209*s,.142,0,.049,.284,.421,.013);
        frame(m.gold,.209*s,.178,-.211,.058,.079,.008,.015);
        bar(m.gold,.089*s,.154,-.21,.033,.046,.018);
        for(const t of both)k.ball(m.bronze,.319*s,.233,t*.174,.028,.031,.029,6);
      }
      k.tube(m.wenge,[[-.089,.154,-.217],[-.067,.153,-.253],[.057,.153,-.253],[.089,.154,-.217]],.012,7);
    });
  });
  place(.346,0,6.646,pi,()=>teaService(k));
}
