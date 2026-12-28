import * as THREE from 'three';
import { furniture, RoundedPillow } from './space-shanghai-south-stregis-furniture';
import { both, guest, pi, type Hotel } from './space-shanghai-south-stregis-kit';

function bed(k: Hotel) {
  const { m, add, at, box, disc, rod, petal, relief }=k;
  const { flowers }=furniture(k);
  box(m.walnut,0,.167,1.154,2.027,.26,2.158,.051);
  box(m.silk,0,.406,1.169,2.01,.296,2.03,.082);
  box(m.linen,0,.552,1.174,1.96,.211,1.98,.092);
  // Roll over the raised edges of the mattress before letting the hem
  // hang free. At a corner the overhang continues into a pointed fold.
  const edge=(u:number)=>{
    const theta=Math.min(1,Math.max(0,u-.75)*6)*pi/2;
    const hem=Math.max(0,(u-11/12)*12);
    return {
      along: Math.min(.75,u)*1.2 + .192*Math.sin(theta) + .017*hem,
      drop: .179*(1-Math.cos(theta)) + .262*hem,
    };
  };
  const sheet=new THREE.PlaneGeometry(2,2,24,20).rotateX(-pi/2);
  const p=sheet.getAttribute('position');
  for (let i=0;i<p.count;i++) {
    const u=p.getX(i), v=p.getZ(i), a=edge(Math.abs(u)), b=edge(v);
    const x=Math.sign(u)*a.along, z=v<0 ? 1.08*v : b.along;
    const fold=.014*Math.sin(8*x+5*z)*Math.cos(7*z)+.008*Math.sin(13*z-9*x);
    const drop=Math.max(a.drop,b.drop)+.19*Math.min(a.drop,b.drop);
    p.setXYZ(i,x+.051*a.drop*Math.cos(12*z),.764+fold-drop,z+.044*b.drop*Math.cos(14*x));
  }
  sheet.computeVertexNormals();
  add(m.linen,sheet,0,0,1.226);
  box(m.linen,0,.769,.861,2.045,.073,.571,.033);
  for (const s of both) {
    add(m.linen,new RoundedPillow(1.029,.636,.231).rotateX(-.254).rotateZ(.047*s),
      s*.499,1.014,.264);
    add(m.linen,new RoundedPillow(.986,.541,.294).rotateX(-.566).rotateZ(-.024*s),
      s*.483,.883,.548);
  }
  // Lacquer frame with scalloped corners and a padded champagne headboard.
  box(m.frame,0,.656,.079,2.308,1.284,.14,.057);
  for(const step of [0,1,2]) {
    const r=1.174-step*.034, h=1.493-.035*step;
    relief([m.frame,m.gold,m.silk][step],[
      [-r,.364],[r,.364],[r,h-.206],[r-.196,h-.206],[r-.295,h-.174],
      [r-.338,h-.112],[r-.352,h],[-r+.352,h],[-r+.338,h-.112],
      [-r+.295,h-.174],[-r+.196,h-.206],[-r,h-.206],
    ],.154+step*.006);
  }
  // Raised magnolia branches and overlapping petals in the silk wall.
  box(m.silk,0,1.787,.017,2.724,2.543,.056);
  for(const x of [-.44,.44]) box(m.bronze,x,2.078,.047,.008,1.842,.013);
  const twig=(x:number,y:number,u:number,v:number,w:number)=>{
    rod(m.bronze,[x,y,.056],[u,v,.056],w);
  };
  twig(1.31,1.36,.53,1.927,.023);
  twig(.53,1.927,-.262,2.035,.018);
  twig(-.262,2.035,-1.063,2.211,.011);
  twig(.51,1.929,.273,2.391,.015);
  twig(.273,2.391,-.023,2.648,.009);
  twig(.914,1.671,1.018,2.33,.012);
  for (const [x,y] of [[-.997,2.216],[-.564,2.106],[-.247,2.029],[-.023,2.652],[.26,2.393],
    [.417,2.118],[.561,1.907],[.969,2.131],[1.02,2.338],[.862,1.696]]) {
    for (let i=-2;i<=2;i++) {
      const a=i*.614;
      petal(i%2===0?m.blush:m.linen,x+.053*Math.sin(a),y+.057*Math.cos(a),.081+i*.003,
        .036,.066,.009,-a);
    }
    petal(m.gold,x,y,.088,.027,.023,.012);
    petal(m.jade,x+.042,y-.048,.073,.021,.082,.009,.881);
  }
  for (const s of both) at(s*1.558,0,0,0,()=>{
    box(m.bronze,0,1.566,.024,.707,3.074,.087);
    box(m.frost,0,1.621,.093,.535,2.926,.049);
    box(m.frame,0,.311,.324,.712,.537,.575,.024);
    box(m.pearl,0,.599,.327,.741,.058,.621,.018);
    for(const y of [.188,.384]) {
      box(m.walnut,0,y,.618,.664,.184,.022);
      box(m.gold,0,y+.028,.645,.159,.026,.029);
    }
    disc(m.gold,0,.676,.235,.131,.074,.158);
    disc(m.gold,0,.855,.235,.024,.319);
    disc(m.lamp,0,1.169,.235,.196,.311,.194);
    for(const y of [.974,1.353]) disc(m.gold,0,y,.235,.205,.033);
    for(let i=0;i<12;i++) {
      const a=i*pi/6;
      disc(m.frost,.196*Math.sin(a),1.171,.235+.196*Math.cos(a),.014,.353,.014,1,6);
    }
    if(s===1) flowers(.185,.633,.394,.227);
    else {
      box(m.noir,.166,.656,.449,.159,.049,.214);
      box(m.silver,.168,.682,.454,.131,.007,.169);
    }
  });

  // The low scroll-ended bench and the bedside gap are separate from the bed.
  at(0,0,2.739,0,()=>{
    box(m.frame,0,.306,0,1.606,.102,.491,.033);
    box(m.rug,0,.397,0,1.602,.157,.496,.069);
    for(const s of both) {
      for(const t of both) rod(m.frame,[s*.723,.011,t*.196],[s*.671,.31,t*.17],.048);
      add(m.rug,new THREE.CylinderGeometry(.149,.149,.504,18).rotateX(pi/2),s*.757,.544,0);
      for(const t of both) {
        add(m.frame,new THREE.CylinderGeometry(.133,.133,.022,16).rotateX(pi/2),
          s*.757,.543,t*.258);
        add(m.gold,new THREE.TorusGeometry(.078,.008,4,14),s*.757,.543,t*.274);
      }
    }
  });
}

function bath(k:Hotel) {
  const {m,at,add,box,disc,rod,rim,petal}=k;
  const { chandelier, flowers }=furniture(k);
  box(m.pearl,-1.058,-.001,-8.185,2.956,.034,4.527);
  box(m.pearl,-1.065,1.546,-5.872,3.015,3.087,.115);
  box(m.pearl,.368,1.546,-6.49,.136,3.087,1.221);
  box(m.pearl,.372,1.553,-9.423,.123,3.102,2.115);
  box(m.walnut,.377,2.792,-7.725,.17,.607,1.277);
  for(const z of [-7.122,-8.332]) box(m.gold,.390,1.242,z,.194,2.477,.038);
  // Black lacquer return beside the mirror and two folded hand towels.
  at(-2.495,0,-9.186,-pi/2,()=>{
    box(m.frame,0,1.549,0,2.14,3.112,.062);
    for(const s of both) box(m.gold,s*.756,1.173,.115,.052,.061,.208);
    box(m.silver,0,1.178,.201,1.574,.042,.046);
    for(const s of both) {
      box(m.linen,s*.309,.93,.212,.507,.562,.092,.044);
      box(m.silk,s*.309,.708,.261,.491,.018,.006);
    }
    box(m.gold,0,2.019,.042,1.654,.016,.04);
  });
  // Freestanding red bath, including a rolled rim and concave inner bowl.
  at(-1.148,0,-9.675,0,()=>{
    const shell=(mat:THREE.Material, profile:number[][])=>{
      const path=profile.map(([r,y])=>new THREE.Vector2(r,y));
      add(mat,new THREE.LatheGeometry(path,32).scale(1,1,.519));
    };
    shell(m.red,[[.712,.017],[.762,.055],[.874,.529],[.879,.608]]);
    shell(m.linen,[[.879,.608],[.873,.634],[.816,.638],[.779,.619],[.703,.238],[.629,.138],[.528,.111]]);
    disc(m.linen,0,.107,0,.534,.015,.534,.519,28);
    disc(m.silver,.293,.117,0,.042,.009);
    disc(m.gold,.674,.434,-.425,.022,.86,.033,1,10);
    rod(m.gold,[.674,.844,-.425],[.688,.844,-.136],.045);
    rod(m.gold,[.688,.863,-.136],[.688,.794,-.136],.044);
    chandelier(0,3.05,0,.555);
  });
  at(-2.496,0,-7.141,-pi/2,()=>{
    box(m.frame,0,.527,.291,1.93,.622,.554);
    box(m.red,0,.557,.586,1.807,.436,.051);
    box(m.pearl,0,.876,.329,1.995,.083,.657);
    box(m.silver,0,1.781,.037,1.821,1.548,.096);
    rim(m.bronze,0,1.78,.121,1.886,1.603,.079,.09);
    const basin=[[.308,0],[.325,.022],[.298,.031],[.278,.009],[.226,.001]];
    add(m.linen,new THREE.LatheGeometry(basin.map(p=>new THREE.Vector2(...p)),20)
      .scale(1,1,.593),0,.918,.418);
    disc(m.linen,0,.921,.418,.226,.008,.226,.593);
    disc(m.silver,0,.926,.418,.025,.003,.025,1,10);
    disc(m.gold,0,1.036,.174,.027,.272);
    box(m.gold,0,1.161,.246,.043,.041,.206);
    for(const s of both) {
      disc(m.gold,.127*s,.956,.183,.023,.126);
      box(m.gold,.462*s,.575,.632,.154,.023,.036);
      disc(m.gold,.726*s,2.61,.305,.03,.794);
      disc(m.lamp,.726*s,2.155,.305,.087,.276,.087,1,8);
      for(let i=0;i<8;i++)
        petal(m.frost,.726*s+.077*Math.sin(i*pi/4),1.972,.305+.077*Math.cos(i*pi/4),.024,.131,.024);
    }
    flowers(.564,.927,.379,.307);
    box(m.frame,-.631,.933,.377,.482,.032,.268);
    for(let i=0;i<3;i++) {
      const x=-.746+i*.113, h=i===1 ? .126 : .084;
      disc(i===1?m.frost:m.walnut,x,.949+h/2,.374,.043,h,.043,1,8);
      disc(m.gold,x,.96+h,.374,.025,.025,.025,1,8);
    }
  });
  // Etched Art Deco screen keeps the bathtub visible through the doorway.
  at(.447,0,-9.394,-pi/2,()=>{
    box(m.frost,0,1.435,.018,1.825,2.741,.071);
    rim(m.frame,0,1.444,.061,1.821,2.695,.053,.044);
    for (const u of [-.591,0,.591]) for (const v of [.404,1.184,1.965]) {
      for (const s of both) {
        rod(m.gold,[u,v-.21,.104],[u+s*.056,v+.233,.104],.024);
        rod(m.gold,[u+s*.056,v+.233,.104],[u+s*.287,v+.441,.104],.024);
        rod(m.frame,[u,v+.011,.099],[u+s*.225,v+.461,.099],.023);
      }
      petal(m.bronze,u,v+.197,.115,.058,.155,.027);
    }
  });
}

function windowSeat(k:Hotel) {
  const { add, box, disc, rod, m }=k;
  const { chair, flowers, table }=furniture(k);
  // Silk drapery is drawn to the edges of the actual opening.
  for(const s of both) {
    box(m.gold,s*2.079,1.486,-.168,.069,2.984,.269);
    for (let i=0;i<7;i++)
      disc(m.rug,s*(2.042+i*.081),1.498,-.362-.049*Math.sin(i*2.81),
        .047,2.977,.068,1.363,7);
  }
  box(m.frame,0,2.233,-.048,5.066,.054,.098);
  box(m.silk,0,2.899,-.23,5.07,.181,.437);
  box(m.frame,-1.047,.179,-.804,1.557,.279,.627,.077);
  box(m.silk,-1.025,.367,-.804,1.739,.294,.727,.133);
  box(m.silk,-1.796,.635,-.807,.262,.799,.733,.121);
  add(m.blue,new RoundedPillow(.437,.46,.211).rotateY(pi/2).rotateZ(-.071),-1.596,.721,-.798);
  disc(m.gold,-1.982,.084,-1.27,.178,.086);
  disc(m.gold,-1.982,.925,-1.27,.026,1.791);
  disc(m.lamp,-1.982,1.756,-1.27,.183,.239,.13);
  for(let i=0;i<11;i++) {
    const a=i*2*pi/11;
    rod(m.frost,[-1.982+.184*Math.sin(a),1.889,-1.27+.184*Math.cos(a)],
      [-1.982+.081*Math.sin(a),1.564,-1.27+.081*Math.cos(a)],.024);
  }
  table(.692,-.836,.478);
  chair(1.521,-.942,pi*.408,m.rug);
  flowers(.494,.738,-.766,.334);
  box(m.red,.827,.749,-1.013,.248,.031,.163);
  disc(m.linen,.841,.751,-.686,.093,.018);
  disc(m.linen,.841,.799,-.686,.051,.084,.038);
  disc(m.walnut,.841,.841,-.686,.044,.008);
  add(m.gold,new THREE.TorusGeometry(.027,.005,4,10),.899,.807,-.69);
}

export function riverRoom(k:Hotel) {
  const { m, box, border, rim, at, disc }=k;
  at(guest.x,guest.y,guest.z,0,()=>{
    box(m.rug,0,-.113,-5.273,5.202,.226,10.547);
    box(m.silk,0,3.227,-5.282,5.208,.218,10.568);
    for(const side of both) box(m.silk,side*2.579,1.56,-5.28,.118,3.125,10.551);
    border(m.pearl,0,2.931,-2.987,4.643,5.309,.531,.282);
    border(m.gold,0,2.819,-2.987,4.117,4.791,.038,.041);
    border(m.lamp,0,3.048,-2.987,4.117,4.791,.044,.042);
    for(const z of [-6.247,-7.654,-9.137,-11.514]) disc(m.lamp,1.262,3.103,z,.093,.045);
    // A short stretch of guest corridor behind the open vestibule.
    box(m.rug,0,-.14,-11.832,8.306,.28,2.566);
    box(m.silk,0,3.227,-11.832,8.307,.217,2.566);
    box(m.walnut,0,1.563,-13.141,8.302,3.126,.129);
    box(m.pearl,-1.778,1.567,-10.486,4.745,3.131,.129);
    box(m.pearl,3.02,1.569,-10.486,2.265,3.132,.127);
    box(m.walnut,1.239,2.811,-10.486,1.289,.628,.182);
    for(const s of both) {
      box(m.silk,s*4.136,1.569,-11.842,.155,3.152,2.685);
      box(m.gold,1.239+s*.637,1.253,-10.457,.051,2.511,.199);
      box(m.frame,s*2.763,1.282,-13.051,1.126,2.56,.126);
      rim(m.gold,s*2.763,1.308,-12.973,.883,2.201,.018,.024);
      box(m.lamp,s*1.86,1.632,-13.013,.139,.464,.223);
    }
    box(m.walnut,2.299,1.536,-8.121,.454,3.083,4.541);
    for (let i=0;i<5;i++) {
      const z=-6.336-i*.892;
      box(m.bronze,2.046,1.563,z,.058,2.981,.836);
      box(m.silk,2.01,1.563,z,.039,2.857,.716);
      box(m.gold,1.965,1.173,z-.31,.082,.387,.022);
    }
    at(-2.499,0,-3.189,-pi/2,()=>bed(k));
    at(2.485,0,-3.792,pi/2,()=>{
      box(m.walnut,0,1.512,.041,3.411,2.966,.094);
      box(m.frame,0,1.613,.133,1.652,.948,.093);
      box(m.spandrel,0,1.611,.188,1.589,.898,.03);
      box(m.walnut,0,.603,.218,2.68,.476,.415);
      box(m.pearl,0,.857,.226,2.743,.065,.466);
      box(m.gold,0,.541,.433,2.578,.018,.027);
    });
    windowSeat(k);
    bath(k);
  });
}
