import { front, length, scaled, type Face, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { exterior, fold, solid } from './space-shanghai-west-campus-detail';

// Courtyard and horizontal shade runs: https://m.thepaper.cn/baijiahao_9917546
// Perforated aerofoil screens: https://www.westbund.com/cn/index/NEWS-CENTER/2023-0313.html
// The north wing faces the inner court. Only the six clear spans between
// its existing ground-floor cleats receive folded, perforated undersides.
export const westFinishX: ShanghaiSite = {
  key: 'alibabaXCourtSoffits', ways: [], requires: [863990764],
  build(lots, material) {
    const { finish, complete } = exterior('Art Tower X court louvres', [-3955,9730], 0, lots, material);
    const sheet = finish('perforated underside', 0xd9dfe0, .46, .427, .02, 'expanded', true);
    const shoe = finish('aluminium saddles', 0x858f94, .53, .41, .012);

    // Match the authored parent frame and the estimated 12-storey north
    // wing in author_x / alibabaXBlades. Only its south edge is used here.
    const [a,b] = scaled([[29,-16],[6,-17]], .966, [18.75,-31.25]);
    const at = front(a,b), width = length(a,b), panes = Math.round(width/1.5);
    const roof = 5.5+11*4.2;
    // Estimated section in metres [rise, projection]. The tray clears the
    // old flat underside by 22–43 mm and turns back into the rolled nose.
    const profile: Point[] = [[-.022,.099],[-.057,.124],[-.078,.366],[-.059,.441],[-.020,.448]];
    for (let j=0; j<7; j++) {
      const y = 5.5*(j+.35)/7, shift = 1.9*y/roof;
      const blade: Face = (u,h,d) => {
        const [x,,z] = at(u,0,d);
        return [x-3*shift,y+h,z+4*shift];
      };
      // Keep the end bays clear of the neighbouring wing joints. The
      // 46 mm slots straddle the existing 32 mm vertical support plates.
      for (let i=1; i<panes; i+=2) {
        const u = width*(.5-i/panes);
        solid(shoe,blade,[u,-.085,.274],[.082,.032,.362]);
        if (i+2<panes) fold(sheet,blade,u-2*width/panes+.023,u-.023,profile);
      }
    }
    return complete();
  },
};
