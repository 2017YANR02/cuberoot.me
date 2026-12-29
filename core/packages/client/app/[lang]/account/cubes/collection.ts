import { factoryLines } from '@/lib/wca-hardware/catalog';
import type { Pair } from '@/lib/wca-hardware/wca-types';

type Specimen = {
  serial: string;
  hardware: string;
  edition: string;
  status: 'main' | 'practice' | 'kept';
  acquired: string;
  solves: number;
  best: string;
  shortName?: Pair;
  memory: Pair;
  story: Pair;
};

// One stable ID per physical puzzle. These examples never enter saved setups or solve history.
const samples: Specimen[] = [
  {
    serial: '012', hardware: '333-gan16-ui', edition: 'uv', status: 'main',
    acquired: '2026-11-08', solves: 2384, best: '7.86',
    memory: ['睡前的十把', 'Ten solves before bed'],
    story: ['第一次用它复盘，才发现自己做完十字总会停一下。现在每天睡前拿它慢拧十把。', 'My first replay showed a pause after every cross. Now I do ten slow solves with it before bed.'],
  },
  {
    serial: '011', hardware: 'minx-dayan-pro-plus', edition: 'maglev', status: 'practice',
    acquired: '2026-08-16', solves: 426, best: '54.32',
    memory: ['留在盒子里的参赛证', 'The badge in the box'],
    story: ['第一次报五魔方，赛前一周才把十二面的配色记熟。那张参赛证还收在盒子里。', 'I learned the twelve colours a week before my first Megaminx event. My competitor badge still lives in the box.'],
  },
  {
    serial: '010', hardware: '444-aosu-v7', edition: 'triple-uv', status: 'main',
    acquired: '2026-05-23', solves: 1268, best: '31.45',
    memory: ['一场没换回来的交换', 'The swap that stuck'],
    story: ['和朋友交换了两周，最后我们都舍不得换回来。它就这样成了我的四阶主力。', 'A friend and I swapped cubes for two weeks. Neither of us wanted to swap back. That’s how I found my 4×4 main.'],
  },
  {
    serial: '009', hardware: 'pyram-gan', edition: 'enhanced-uv', status: 'kept',
    acquired: '2026-03-07', solves: 315, best: '3.62',
    memory: ['四个人的奖品', 'One prize, four friends'],
    story: ['社团接力赛的奖品。合照里大家都拿着它，四个角一人捏一个。', 'A prize from our club relay. In the team photo each of us is holding one tip.'],
  },
  {
    serial: '008', hardware: 'clock-qiyi', edition: 'black', status: 'practice',
    shortName: ['传世磁力魔表 2024 款', 'Chuanshi Clock 2024'],
    acquired: '2026-01-01', solves: 583, best: '6.91',
    memory: ['新年的第一课', 'A New Year’s lesson'],
    story: ['元旦和朋友约好一起学魔表。最初翻面总忘记方向，现在已经能闭着眼睛找到拨轮了。', 'A friend and I started Clock on New Year’s Day. I used to lose track after every flip. Now I can find the wheels by touch.'],
  },
  {
    serial: '007', hardware: '333-weilong-v11', edition: '20m', status: 'kept',
    acquired: '2025-12-20', solves: 9451, best: '8.21',
    memory: ['第一次拧进十秒', 'My first sub-10'],
    story: ['第一次在家拧进十秒用的就是它。停表后我盯着屏幕看了好久，还拍了一张有点糊的照片。', 'My first sub-10 at home. I stared at the timer for ages, then took a very blurry photo.'],
  },
  {
    serial: '006', hardware: 'sq1-mgc-v2', edition: 'uv', status: 'practice',
    acquired: '2025-11-15', solves: 708, best: '14.29',
    memory: ['一个假期的复形练习', 'A holiday of cube shape'],
    story: ['原本只喜欢它打乱后的样子，后来花了一个假期练复形。', 'At first I just liked the scrambled shapes. Then I spent a whole holiday learning cube shape.'],
  },
  {
    serial: '005', hardware: 'fto-dayan', edition: 'ball-core', status: 'practice',
    acquired: '2025-09-13', solves: 214, best: '1:08.74',
    memory: ['聚会上的十分钟', 'Ten minutes at a meetup'],
    story: ['在线下聚会借来玩了十分钟，回家路上就买了一颗。最喜欢它转动时的声音。', 'I borrowed one for ten minutes at a meetup and ordered my own on the way home. I love the sound of the turns.'],
  },
  {
    serial: '004', hardware: '222-gan251-m', edition: 'leap-uv', status: 'main',
    acquired: '2025-07-20', solves: 3105, best: '1.34',
    memory: ['等车的时候', 'Waiting for the bus'],
    story: ['外套口袋里常年放着这颗二阶。等车的时候刚好够练几组预判。', 'This 2×2 lives in my coat pocket. Waiting for the bus gives me time for a few prediction drills.'],
  },
  {
    serial: '003', hardware: '777-spark-v2', edition: 'core', status: 'practice',
    acquired: '2025-04-05', solves: 142, best: '3:16.50',
    memory: ['周日的咖啡', 'Sunday coffee'],
    story: ['周日早晨的固定项目。咖啡晾到能喝的温度，通常正好做完一把。', 'My Sunday morning ritual. By the time I finish a solve, my coffee is just cool enough to drink.'],
  },
  {
    serial: '002', hardware: 'skewb-wingy-v2', edition: 'm', status: 'kept',
    acquired: '2024-09-01', solves: 903, best: '3.57',
    memory: ['开学礼物', 'A first-day gift'],
    story: ['开学那天收到的礼物。它的内凹面很好认，在一桌魔方里我总能一眼找到它。', 'A first-day-of-school gift. I can always spot those concave faces on a table full of puzzles.'],
  },
  {
    serial: '001', hardware: '555-mgc5', edition: 'stickerless', status: 'kept',
    acquired: '2023-06-18', solves: 1536, best: '1:04.22',
    memory: ['攒了两个月的零花钱', 'My first 5×5'],
    story: ['攒了两个月零花钱买的第一颗五阶。第一次还原花了一整晚，第二天带去学校教同桌。', 'I saved up for two months to buy my first 5×5. The first solve took all evening. The next day I taught my desk mate.'],
  },
];

export const collection = samples.map(sample => {
  const product = factoryLines.find(p => p.id === sample.hardware);
  const edition = product?.editions?.find(e => e.id === sample.edition);
  if (!product || !edition) throw new Error('Unknown archive model ' + sample.hardware + '/' + sample.edition);
  const image = product.id + '-' + edition.id + '.webp';
  return {
    ...sample, product, edition,
    poster: '/images/cube-archive/' + image,
    display: '/images/cube-archive/cabinet/' + image,
  };
});
export type Entry = typeof collection[number];
