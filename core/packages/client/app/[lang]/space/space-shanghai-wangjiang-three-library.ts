import * as THREE from 'three';
import { deck, pi, type Station } from './space-shanghai-wangjiang-three-kit';

// The 2018 cultural lounge exhibited a sanxian, ballet shoes and a chess
// set among recommended books. Their forms and shelf positions are estimates.
function instrument({m,add,box,rod}:Station) {
  const rim=new THREE.CylinderGeometry(.153,.153,.092,24).rotateX(pi/2).scale(.86,1,1);
  add(m.walnut,rim,0,.549,.183);
  add(m.ply,new THREE.CylinderGeometry(.134,.134,.008,24).rotateX(pi/2).scale(.854,1,1),0,.549,.232);
  add(m.iron,new THREE.TorusGeometry(.133,.005,5,28).scale(.851,1,1),0,.549,.238);
  box(m.walnut,0,1.096,.178,.058,.917,.064,.011);
  box(m.iron,0,1.119,.212,.042,.871,.013);
  box(m.walnut,0,1.677,.164,.088,.268,.094,.028,-.12);
  add(m.walnut,new THREE.TorusGeometry(.047,.015,6,13,pi*1.38).rotateY(pi/2),0,1.811,.113);
  box(m.shade,0,.494,.246,.082,.016,.019);
  for(let j=0;j<3;j++){
    const s=j%2===1?-1:1,x=(j-1)*.013,y=1.603+j*.062;
    rod(m.metal,[x,.494,.255],[x,1.571,.224],.0025,5);
    rod(m.metal,[x,1.571,.224],[0,y,.204],.002,5);
    rod(m.walnut,[0,y,.162],[s*.115,y,.162],.021);
    rod(m.iron,[s*.085,y,.162],[s*.135,y,.162],.033);
  }
  box(m.walnut,0,.392,.186,.179,.028,.127);
}

function shoes(k:Station){
  const {m,at,add,rod}=k;
  for(const side of [-1,1]){
    at(side*.084,0,0,side*.186,()=>{
      const shell=new THREE.SphereGeometry(1,14,8).scale(.054,.031,.128);
      add(m.lip,shell,0,.032,.171);
      add(m.paper,new THREE.SphereGeometry(1,10,5).scale(.037,.012,.064),0,.049,.133);
      for(const d of [-1,1]){
        rod(m.wood,[d*.04,.05,.117],[-d*.039,.06,.192],.012);
        add(m.lip,new THREE.TorusGeometry(.029,.006,5,12).scale(.845,1.274,1),
          d*.027,.075,.185);
      }
    });
  }
}

function chess(k:Station) {
  const {m,at,box,patch,disc}=k;
  const pitch=.035;
  at(0,0,.154,0,()=>{
    box(m.walnut,0,.011,0,.308,.022,.308);
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=(i-4)*pitch,z=(j-4)*pitch;
      if((i+j)%2===0)
        patch(m.paper,[x,.023,z],[x,.023,z+pitch],[x+pitch,.023,z+pitch],[x+pitch,.023,z]);
      if(j>=2&&j<=5)continue;
      const ink=j<2?m.iron:m.chalk;
      const h=(j===1||j===6)?.031:[.04,.048,.055,.068,.063,.055,.048,.04][i];
      const u=x+pitch/2,v=z+pitch/2;
      disc(ink,u,.028,v,.012,.009,7,.01);
      disc(ink,u,.033+h*.38,v,.008,h*.75,7,.005);
      disc(ink,u,.033+h*.81,v,.008,h*.22,7,.009);
      if(h>.055)box(ink,u,.033+h,v,.008,.012,.008);
    }
  });
}

export function library(k:Station) {
  const {m,box,at,patch,disc,rod}=k;
  at(-4.057,deck,4.17,pi,()=>{
    const edges=[-1.912,-1.149,-.397,.397,1.149,1.912];
    const rows=[.367,.694,1.024,1.355,1.696,2.024];
    box(m.walnut,0,1.028,.03,3.824,2.056,.06);
    box(m.board,0,.18,.202,3.827,.359,.365);
    for(let i=0;i<5;i++){
      const x=(edges[i]+edges[i+1])/2;
      box(m.fir,x,.181,.389,edges[i+1]-edges[i]-.011,.326,.019);
      box(m.metal,x,.287,.41,.133,.014,.032);
    }
    for(const x of edges)box(m.ply,x,1.207,.226,.034,1.706,.329);
    for(let i=0;i<rows.length;i++) {
      if(i===0||i===rows.length-1)box(m.fir,0,rows[i],.233,3.864,.027,.348);
      else for(const side of [-1,1])box(m.fir,side*1.153,rows[i],.222,1.488,.028,.328);
    }
    instrument(k);
    const jackets=[m.red,m.paper,m.chalk,m.navy,m.teal,m.gold,m.wood,m.iron,m.grey,m.lip,m.green];
    for(const j of [0,1,3,4])for(let r=0;r<rows.length-1;r++) {
      const low=rows[r]+.014, x=edges[j]+.022, span=edges[j+1]-edges[j]-.044;
      if(j===1&&r===2){
        at(x+span*.5,low,.062,0,()=>chess(k));
        continue;
      }
      if(j===3&&r===3){
        box(m.paper,x+span*.5,low+.002,.213,.454,.004,.29);
        at(x+span*.5,low+.003,.042,0,()=>shoes(k));
        continue;
      }
      const n=25+(j*3+r*5)%6;
      for(let i=0;i<n;i++){
        const m1=(r*41+j*27+i*17)%57, width=span/n;
        const u=x+(i+.5)*width, h=.184+m1*.00174, z=.318+m1*.001;
        const jacket=jackets[(r*3+i+Math.floor(i/3)+j*5)%jackets.length];
        box(jacket,u,low+h*.5,z-.114,width-.002,h,.228);
        if(i%3!==1){
          const l=u-width*.425,t=u+width*.425,s=low+h*.8;
          patch(jacket===m.paper?m.navy:m.paper,[l,s,z+.001],[t,s,z+.001],
            [t,s+.013,z+.001],[l,s+.013,z+.001]);
        }
      }
    }
    for(const [x,r] of [[-.773,3],[.773,4]])
      box(m.amber,x,rows[r]-.021,.313,.689,.016,.03);
    box(m.amber,0,2.016,.386,3.789,.019,.022);
    // High return grille above the shelves.
    box(m.iron,0,2.16,.081,3.63,.163,.063);
    for(let j=0;j<4;j++)box(m.board,0,2.098+.04*j,.134,3.659,.022,.061);
  });
  // Independent low display for postcards near the entrance.
  at(-.543,deck,-.734,pi/2,()=>{
    box(m.ply,0,.748,0,.561,.044,.361);
    for(const x of [-.237,.237])for(const z of [-.14,.14])box(m.shade,x,.369,z,.035,.732,.036);
    for(let r=0;r<3;r++)for(let i=0;i<3;i++){
      const x=(i-1)*.166, z=.134-r*.126, h=.079+r*.112;
      disc(m.iron,x,.779,z,.042,.019);
      disc(m.iron,x,.786+h/2,z,.01,h);
      box(m.paper,x,.833+h,z,.142,.092,.009,0,-.143);
      box([m.teal,m.red,m.gold,m.navy][(i+r)%4],x,.851+h,z+.006,.127,.044,.006,0,-.143);
    }
    disc(m.iron,-.214,.876,-.132,.035,.178);
    rod(m.iron,[-.213,.951,-.136],[-.201,1.578,-.127],.021);
    rod(m.iron,[-.201,1.578,-.127],[-.104,1.646,.167],.019);
    disc(m.walnut,-.104,1.582,.167,.112,.135,16,.036);
    disc(m.amber,-.104,1.513,.167,.089,.009,16);
  });
}
