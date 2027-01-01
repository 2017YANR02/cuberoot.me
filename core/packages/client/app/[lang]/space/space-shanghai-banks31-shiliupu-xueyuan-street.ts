import { shift } from './space-shanghai-bund-bfc-kit';
import { street } from './space-shanghai-banks31-shiliupu-street-kit';
import { pavement, planter, serviceBox } from './space-shanghai-banks31-shiliupu-xueyuan-kerbs';
import {
  dongliu, eastRear, eastRow, jukui, westRear, westRow, zhonghua,
} from './space-shanghai-banks31-shiliupu-xueyuan-plan';
import { schoolKey, schoolPin } from './space-shanghai-banks31-shiliupu-xueyuan-school-plan';

// Follow the turns of the original service lanes. Keep the entrances
// between the front and rear rows and the crossing of 948 and 920 open.
const east = street(eastRow.key, 'shiliupuXueyuanEastCourt', [eastRow.way, eastRear.way],
  [-621, 3097], k => {
    pavement(k, [[-641.775, 3107.558], [-597.832, 3098.984], [-596.225, 3122.774],
      [-641.932, 3126.864]], .113, [1, 2]);
    pavement(k, [[-643.15, 3085.2], [-599.519, 3074.515], [-598.139, 3094.49],
      [-641.945, 3103.037]], .092, [1]);
    for (const [x, d, h, radius] of [
      [-611.38, 3093.224, 7.628, 2.031], [-605.164, 3091.24, 6.431, 1.838],
      [-600.953, 3081.907, 7.291, 1.791], [-600.413, 3118.127, 8.753, 2.432],
      [-608.36, 3119.341, 9.458, 2.793], [-625.823, 3123.146, 7.149, 1.943],
    ]) k.tree(x, d, 1.794, 1.553, h, -.164, radius);
    k.lamp(-599.118, 3110.634, -1.447, 5.648);
    k.lamp(-637.149, 3124.382, -.114, 4.777);
    serviceBox(k, shift(k.f, -601.142, 3086.623, -1.476));
    planter(k, shift(k.f, -631.478, 3123.796, -.109), 4.331, .857);
    planter(k, shift(k.f, -613.418, 3119.772, -.092), 3.024, 1.128);
  }, [0, 0, 0]);

const west = street(westRow.key, 'shiliupuXueyuanWestCourt', [westRow.way, westRear.way],
  [-668, 3106], k => {
    pavement(k, [[-690.297, 3112.876], [-646.25, 3108.163], [-646.405, 3127.272],
      [-689.602, 3131.092]], .104, [2]);
    pavement(k, [[-691.463, 3088.83], [-681.8, 3088.646], [-647.561, 3085.922],
      [-646.359, 3103.715], [-690.49, 3108.437]], .097, []);
    for (const [x, z, h] of [[-681.618, 3128.201, 8.693], [-670.184, 3126.992, 7.766],
      [-657.216, 3125.459, 9.813], [-649.819, 3124.177, 8.549]])
      k.tree(x, z, 1.445, 1.38, h, -.096, x < -669 ? 1.848 : 2.016);
    k.lamp(-662.39, 3126.714, -.084, 4.661);
    planter(k, shift(k.f, -674.911, 3127.326, -.117), 3.229, 1.312);
    serviceBox(k, shift(k.f, -688.372, 3126.956, 1.486));
  }, [0, 0, 0]);

const dongliuLane = street(dongliu.key, 'shiliupuDongliuStreet', [dongliu.way], dongliu.pin, k => {
  pavement(k, [[-593.447, 3069.146], [-552.904, 3058.989], [-553.057, 3074.34],
    [-566.544, 3076.632], [-592.55, 3082.381]], .087, []);
}, [0, 0, 0]);

const lane = street(jukui.key, 'shiliupuJukuiStreet', [jukui.way], jukui.pin, k => {
  pavement(k, [[-666.481, 3028.42], [-641.677, 3027.169], [-640.975, 3041.046],
    [-665.747, 3044.046]], .077, []);
}, [0, 0, 0]);

const primary = street(schoolKey, 'shiliupuHuiminStreet', [], schoolPin, k => {
  pavement(k, [[-683.38, 3052.99], [-642.96, 3048.18], [-641.63, 3063.65], [-646.34, 3064.02],
    [-647.95, 3060.18], [-654.77, 3052.42], [-683.53, 3055.78]], .067, [], [1, 2, 3, 4, 5, 6]);
  k.tree(-644.552, 3057.568, 1.691, 1.597, 6.865, .094, 1.841);
  k.lamp(-644.521, 3050.149, Math.PI - .106, 4.247);
}, [0, 0, 0]);

const highStreet = street(zhonghua.key, 'shiliupuZhonghuaEastStreet', [zhonghua.way], zhonghua.pin, k => {
  pavement(k, [[-513.95, 3087.81], [-499.98, 3117.36], [-500.01, 3119.26], [-524.28, 3131.11],
    [-539.85, 3100.65]], .121, [0]);
  const angle = Math.atan2(23.5, 11.1);
  const f = shift(k.f, -521.3, 3098.7, angle);
  for (const x of [-3.198, 5.63, 15.367, 23.794]) {
    const p = f(x, 0, -8.823);
    k.tree(p[0] + zhonghua.pin[0], p[2] + zhonghua.pin[1], 1.838, 1.647,
      8.247 + 1.119 * Math.sin(x), angle, 2.091);
  }
  for (const x of [1.315, 10.71, 19.718])
    planter(k, shift(f, x, -8.813), 5.466, 1.491);
  k.lamp(-511.214, 3099.882, angle + Math.PI, 5.826);
  serviceBox(k, shift(f, -3.587, 2.183, Math.PI));
}, [0, 0, 0]);

export const xueyuanStreet = [east, west, dongliuLane, lane, primary, highStreet];
