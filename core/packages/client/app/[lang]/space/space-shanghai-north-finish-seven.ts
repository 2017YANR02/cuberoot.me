import type { Face } from './space-shanghai-block';
import { elevation, floor, deck, pane, panel, twins } from './space-shanghai-bund-marina-twins-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Huishan B13B, No. 7. The curtain-wall award shows the east elevation
// and the narrower operable light in the Type 1A section.
// https://www.sohu.com/a/418773242_717958
// https://p7.itc.cn/q_70/images03/20200916/faf69ab247d24a119588047591398197.png
// Match the existing jambs on edge 9 of seven(). The 102 mm throw follows
// those jambs. Gasket widths and the folded aluminium section are estimates.
export const sevenFinish: ShanghaiSite = {
  key: 'huishanSevenVentLights',
  ways: [],
  build(lots,material,font) {
    const {m,finishBlock} = twins(lots,material,font);
    const name = 'Huishan No. 7 east casements';
    m.office.material.name = name+' tilted panes';
    m.dark.material.name = name+' glazing gaskets';
    m.zinc.material.name = name+' head channels';
    m.chrome.material.name = name+' pressure caps';
    // Short projecting east bank, below the recessed top storey.
    const {face,span} = elevation([33.55,-12.9],[33.55,-26.44]);
    const bays = Math.round(span/2.19), pitch = span/bays;
    const start = floor(3)-.32+.226;
    for (let row=0; row<4; row++) {
      const y = start+4.4*row, lo = y+1.62, hi = y+4.31;
      const leaf: Face = (u,h,d=0) => face(u,h,.168-(h-lo)*.102/(hi-lo)+d);
      for (let bay=1; bay<bays; bay+=2) {
        const centre = (bay+.263)*pitch, width = .436*pitch;
        const l = centre-width/2, r = centre+width/2;
        // The original steel sides and sill stay exposed. Return the head
        // to the fixed glazing, leaving the lower sash proud of the wall.
        panel(m.zinc,face,[centre,hi,.044],[width+.046,.054,.102]);
        panel(m.chrome,face,[centre,hi+.013,.097],[width+.057,.026,.027]);
        const x0 = l+.026, x1 = r-.026, bottom = lo+.025, top = hi-.024;
        pane(m.office,leaf,x0,x1,bottom,top,-.008,(x1-x0)*2/pitch,
          (top-bottom)/4.4,23*9+x0*2/pitch,(bottom-deck-1.6)/4.4);
        for (const side of [-1,1]) {
          const u = centre+side*(width/2-.03);
          panel(m.dark,leaf,[u,(bottom+top)/2,-.001],[.019,top-bottom+.006,.033]);
          panel(m.chrome,leaf,[u+side*.012,(bottom+top)/2,.024],[.012,top-bottom,.014]);
        }
        for (const h of [bottom+.005,top-.005])
          panel(m.dark,leaf,[centre,h,-.001],[width-.073,.018,.035]);
      }
    }
    const group = finishBlock();
    group.name = name;
    return group;
  },
};
