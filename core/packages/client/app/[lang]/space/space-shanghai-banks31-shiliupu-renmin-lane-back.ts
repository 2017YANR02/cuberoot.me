import { shift } from './space-shanghai-bund-bfc-kit';
import { rear } from './space-shanghai-banks31-shiliupu-lane-front';
import { pitch } from './space-shanghai-banks31-shiliupu-lane-pitch';
import { stoneGate } from './space-shanghai-banks31-shiliupu-lane-stone-gate';
import { casement, drain } from './space-shanghai-banks31-shiliupu-lane-windows';
import { edge, renminSite } from './space-shanghai-banks31-shiliupu-renmin-lane-kit';
import { laneKey, lanes } from './space-shanghai-banks31-shiliupu-renmin-lane-plan';

// Between the curved frontage and Danfeng Road the lanes are barely
// four metres wide. Keep the shutters and the ironwork close to the wall.
export const backLane = renminSite(laneKey, 'Wutong Road rear lane', lanes, [-723.3, 2705.1],
  (k, p, way, i) => {
    const y = [6.371, 6.742, 7.35, 6.947, 6.627][i];
    k.foundation(p, y, i === 2 || i === 3 ? k.brick : i ? k.lime : k.shutter);
    if (way === 858807439) {
      pitch(k, [p[5], p[8], p[9], p[4]], y, 1.073, true, 1);
      pitch(k, [p[3], p[0], p[1], p[2]], y, .973, true);
    } else if (way === 858807438 || way === 858807445) {
      pitch(k, [p[1], p[2], p[3], p[0]], y, i === 2 ? 1.874 : 1.129, i === 2, i === 2 ? 1 : 0);
    } else pitch(k, p, y, 1.193, i === 1);
    for (let j = 0; j < p.length; j++) {
      const { f, w } = edge(p, j);
      const entrance = way === 858807438 && j === 0 || way === 858807439 && j === 7;
      if (entrance) {
        stoneGate(k, f, w, i === 3);
        for (const s of [-1, 1]) {
          const g = shift(f, w * .31 * s, 0);
          casement(k, g, .993, .936, 1.862, 'blank');
          casement(k, g, 1.053, 4.283, 1.907, s === 1 ? 'board' : 'glass', true);
        }
      } else {
        const n = Math.max(1, Math.round(w / 3.611));
        rear(k, f, w, y, n, i + j, j === 0 || j === 2 && i !== 2);
        if (w > 6.753) drain(k, f, w / 2 - .388, y, .147);
      }
    }
  });
