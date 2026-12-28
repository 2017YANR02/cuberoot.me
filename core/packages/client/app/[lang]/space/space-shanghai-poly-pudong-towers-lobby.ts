import { deck, lobby, plaza, type PolyKit } from './space-shanghai-poly-pudong-towers-kit';

export function polyLobby(k:PolyKit) {
  const {box,cylinder,m,edge}=k;
  const roof=deck-.71;
  // Two banks of shafts with paired transverse lift lobbies. Take the
  // published column grid through both levels, omitting the two atria.
  for(const floor of [lobby,plaza]) {
    const top=floor===lobby?plaza-.45:roof, height=top-floor;
    for(const [x,z0,n] of [[1.18,8.94,6],[11.68,8.94,6],[23.98,17.36,5],[26.18,59.46,1],[36.25,8.94,7]]) {
      for(let i=0;i<n;i++) {
        const z=z0+i*8.42;
        if(x===36.25 && i===0) continue;
        const r=floor===lobby?.605:.474;
        cylinder(m.white,x,floor+height/2,z,r,height,r,20);
        cylinder(m.steel,x,floor+.068,z,r+.018,.136,r+.018,20);
      }
    }
    for(const sign of [-1,1]) {
      const x=18.46+sign*7.52;
      for(const [z,w,d] of [[24.9,7.71,4.27],[33.39,8.22,6.66],[41.6,7.71,4.28]]) {
        box(m.stone,x,(floor+top)/2,z,w,height,d);
        box(m.graphite,x,floor+.076,z,w+.049,.152,d+.049);
        const wall=x-sign*w/2;
        // Veined end panels and metal expansion joints face the through passage.
        for(let j=1;j<5;j++) box(m.bronze,wall-sign*.009,floor+j*height/5,z,.017,.014,d-.03);
        if(z===33.39) {
          box(m.walnut,wall-sign*.03,floor+1.21,z,.055,2.42,1.02);
          box(m.steel,wall-sign*.071,floor+1.16,z-.38,.09,.43,.031);
        }
      }
      for(const [z,direction] of [[27.035,1],[30.06,-1],[36.72,1],[39.46,-1]]) {
        const a=direction;
        const u=x-sign*1.47;
        box(m.graphite,u,floor+1.29,z+a*.044,1.99,2.58,.084);
        box(m.deep,u,floor+1.204,z+a*.098,1.49,2.408,.046);
        for(const side of [-1,1]) box(m.steel,u+.363*side,floor+1.192,z+a*.126,.703,2.384,.025);
        const button=u+sign*1.24;
        box(m.bronze,button,floor+1.29,z+a*.04,.17,.59,.084);
        box(m.opal,button,floor+1.445,z+a*.088,.065,.049,.014);
        box(m.deep,button,floor+1.253,z+a*.088,.065,.082,.014);
        box(m.deep,u,floor+2.786,z+a*.048,.334,.197,.092);
        box(m.lamp,u,floor+2.786,z+a*.107,.073,.079,.027);
        box(m.steel,x,floor+.016,z+a*.201,6.9,.032,.11);
      }
      for(const z of [28.525,38.09]) {
        box(m.graphite,x,top-.086,z,7.71,.162,.59);
        box(m.opal,x,top-.177,z,7.45,.032,.41);
      }
    }
    // Linear baffles continue into the passage above the glass speed gates.
    for(let j=0;j<33;j++) {
      const z=44.57-j*.686;
      box(m.white,18.46,top-.121,z,6.72,.241,.634);
      box(floor===lobby?m.opal:m.lamp,18.46,top-.278,z,6.64,.078,.077);
    }
    for(const x of [4.04,6.06,30.85,33.29]) {
      for(let j=0;j<9;j++) {
        const z=8.77+5.4*j;
        box(m.graphite,x,top-.036,z,.207,.072,1.54);
        box(m.lamp,x,top-.083,z,.104,.025,1.37);
      }
    }
    for(const z of [5.78,9.48,13.45,17.76,19.5,47.86,52.5,56.8]) {
      for(const x of [8.34,10.39,25.56,27.95]) {
        cylinder(m.steel,x,top-.026,z,.131,.052,.131,8);
        cylinder(m.lamp,x,top-.06,z,.099,.028,.099,8);
      }
    }
  }
  // Frosted bridge aprons and the suspended bronze and oak screen in the
  // upper gallery frame the skylight as seen through the entrance canopy.
  box(m.opal,17.86,plaza+.29,45.84,11.71,1.38,.077);
  box(m.graphite,17.86,plaza+.982,45.84,11.73,.075,.111);
  for(const x of [11.975,23.755]) {
    const side=x<15?-1:1;
    const wall=edge([x,45.83],[x,60.16]);
    wall.pane(m.clear,0,wall.span,plaza+.073,roof,side*.028);
    wall.band(m.deep,plaza-.42,plaza+.07,-.067,.073);
    for(let i=0;i<=10;i++) wall.post(m.graphite,i*wall.span/10,.051,plaza+.1,roof,-.067,.066);
    for(let i=0;i<45;i++) {
      const z=46.39+i*.29, h=1.81+.55*Math.sin(i*.08);
      box(m.ash,x+.24*side,plaza+.21+h/2,z,.111,h,.061);
    }
  }
  // Reception niche with a dark counter, ledge and slim monitors.
  box(m.deep,9.92,lobby+.558,46.51,5.92,1.116,.92);
  box(m.graphite,9.92,lobby+.627,46.982,5.84,.91,.049);
  for(const x of [7.26,8.71,10.16,11.61,12.61]) box(m.bronze,x,lobby+.636,47.009,.021,.901,.013);
  box(m.leather,9.92,lobby+1.134,46.51,6.08,.085,1.059);
  for(const x of [8.87,10.91]) {
    box(m.steel,x,lobby+1.25,46.397,.064,.19,.102);
    box(m.graphite,x,lobby+1.446,46.388,.625,.354,.049);
    box(m.deep,x,lobby+1.45,46.351,.578,.314,.035);
  }
  // The artwork is an abstract landscape assembled from metal inlays.
  for(const [x,c] of [[10.97,1],[25.98,-1]]) {
    box(m.walnut,x,lobby+2.33,43.793,6.62,1.99,.096);
    box(m.cream,x,lobby+2.33,43.849,6.501,1.878,.031);
    for(let j=0;j<19;j++) {
      const a=x-2.95+j*.31, z=43.871+j*.00046;
      const y=lobby+2.18+Math.sin(j*.68+c)*.119;
      const h=.22+.22*Math.sin(j*.41+c)+.144*Math.cos(j*.91+c);
      const tint=j%4===0?m.brass:j%3===1?m.walnut:m.ash;
      tint.triangle([a,y,z],[a+.8,y-.107,z],[a+.419,y+.18+h,z]);
      m.jade.triangle([a+.02,y-.141,z],[a+.283,y-.29,z],[a+.665,y-.16,z]);
    }
  }
  for(let j=0;j<=5;j++) {
    const x=15.56+j*1.146;
    box(m.steel,x,lobby+.51,44.05,.203,1.02,1.469);
    box(m.graphite,x,lobby+1.034,44.05,.211,.061,1.421);
    box(m.deep,x,lobby+1.074,44.553,.154,.021,.232);
    box(m.opal,x,lobby+1.093,44.403,.127,.02,.043);
    if(j===2 || j===3) continue;
    const side=j<2?1:-1;
    const gate=edge([x,44.1],[x+side*.54,44.1]);
    gate.pane(m.clear,0,.54,lobby+.18,lobby+.928);
    gate.band(m.steel,lobby+.886,lobby+.927,-.019,.019);
  }
  for(const x of [6.048,28.948]) {
    box(m.steel,x,lobby+.022,50.72,.85,.044,.49);
    for(const s of [-.365,.365]) box(m.steel,x+s,lobby+1.015,50.72,.041,1.98,.065);
    box(m.deep,x,lobby+1.25,50.72,.69,1.49,.069);
    for(let j=0;j<6;j++) {
      box(j===0?m.brass:m.steel,x,lobby+1.806-.124*j,50.759,j===0?.378:.531,.024,.008);
    }
  }
  northLightwell(k);
}

function northLightwell({box,m,edge}:PolyKit) {
  // Only the upper handrail return of the down escalators is visible here.
  // End at the existing ground instead of cutting a basement into the city.
  for(const s of [-1,1]) {
    const x=18.64+s*.85;
    box(m.graphite,x,lobby+.032,13.78,1.585,.064,2.68);
    for(let i=0;i<17;i++) box(m.steel,x,lobby+.071,14.971-i*.145,1.251,.017,.031);
    for(const side of [-1,1]) {
      const u=x+side*.714;
      const e=edge([u,12.44],[u,15.22]);
      e.pane(m.clear,0,e.span,lobby+.089,lobby+.974);
      e.band(m.steel,lobby+.073,lobby+.176,-.072,.072);
      m.deep.chain([[u,lobby+.17,15.4],[u,lobby+.803,15.4],[u,lobby+.98,15.249],
        [u,lobby+1.004,15.025],[u,lobby+1.004,12.39],[u,lobby+.75,11.97],
        [u,lobby+.18,11.02]],.076,6);
    }
  }
  for(const [x,z] of [[18.64,11.08],[18.64,15.63]]) {
    box(m.graphite,x,lobby+.48,z,3.56,.08,.087);
    for(const u of [-1.727,1.727]) box(m.steel,x+u,lobby+.36,z,.041,.72,.041);
  }
  for(const side of [-1,1]) {
    const [a,b]=side<0?[[13.35,1.56],[14.81,15.66]] as const:[[25.05,1.56],[23.7,15.66]] as const;
    const bay=edge([...a],[...b]);
    const top=deck-.71;
    bay.pane(m.clear,0,bay.span,plaza+.047,top);
    for(let j=0;j<7;j++) {
      const u=j*bay.span/7;
      bay.post(m.graphite,u,.065,plaza+.07,top,-.055,.059);
      bay.pane(m.opal,u+.04,u+bay.span/7-.04,plaza+.35,plaza+2.04,side*.061);
    }
  }
}
