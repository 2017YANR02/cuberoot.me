import { dropOff, garden, guard } from './space-shanghai-banks31-laobaidu-jingcheng-court';
import { jingchengHotel } from './space-shanghai-banks31-laobaidu-jingcheng-hotel';
import { frame, jcKit, type JcKit } from './space-shanghai-banks31-laobaidu-jingcheng-kit';
import { northFlats } from './space-shanghai-banks31-laobaidu-jingcheng-north';
import { jingcheng } from './space-shanghai-banks31-laobaidu-jingcheng-plan';
import { southSlab } from './space-shanghai-banks31-laobaidu-jingcheng-south';
import { block, length, planPoint, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const { anchor, parts, south, north, link } = jingcheng;

function site(part: typeof link, name: string, vertices: number, first: Point, opposite: Point,
  building: (k: JcKit) => void, approach: (k: JcKit) => void): ShanghaiSite {
  return {
    key: part.key, ways: [part.way], requires: parts.filter(p => p !== part).map(p => p.way),
    build(lots, material, font) {
      const model = block('Jingcheng ' + name, anchor, lots, material);
      const edge = model.outline(part.way);
      if (edge.length !== vertices || length(edge[0], planPoint(frame, ...first)) > .048 ||
        length(edge[Math.floor(vertices / 2)], planPoint(frame, ...opposite)) > .048)
        throw Error('Recheck the adjoining footprints at 37 Zhangjiabang Road');
      const k = jcKit(model, font);
      building(k);
      approach(k);
      return k.done();
    },
  };
}

export const jingchengSites: ShanghaiSite[] = [
  site(south, 'South', 8, [-38.262, 19.305], [7.522, 37.424], southSlab, garden),
  site(north, 'North', 9, [-17.854, -22.73], [6.803, -7.728], northFlats, guard),
  site(link, 'Hotel', 5, [8.753, -22.412], [12.598, 22.456], jingchengHotel, dropOff),
];
