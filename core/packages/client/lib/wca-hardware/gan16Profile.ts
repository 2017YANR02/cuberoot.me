import type { Edition, Pair, Product } from './wca-types';

// Edition-specific evidence shared by the simulator and the hardware archive.
// Date = TheCubicle catalog entry. USD = displayed price on the observation date.
// Neither field represents a launch announcement. Specs stay in wca-three.ts.
export const gan16Checked = '2026-12-16';
export const gan16Manual = 'https://cdn.shopify.com/s/files/1/0703/2389/6537/files/GAN16_Maglev_MAX_User_Manual.pdf?v=1788147054';
export const gan16Booklet = 'https://rubik.bg/img/gan-16-maglev-max-uv-booklet-en.pdf';

type Profile = {
  overview: Pair;
  contents: Pair;
  packingSource: string;
  maker: string;
  listing: string;
  listed: string;
  usd: number;
  seller: 'GAN' | 'TheCubicle';
  weightSource?: { name: Pair; url: string };
  alignmentMin?: number;
};

const max = 'https://www.gancube.com/products/gan16-maglev-max-speed-cube';
const amyth = 'https://www.gancube.com/products/maglev-cube-winter-edition';
const aqualis = 'https://www.gancube.com/products/aqualis-gan16-maglev-max-2026-summer-limited-edition';
const shop = 'https://www.thecubicle.com/products/';
const maru = 'https://store.maru.tw/index.php?route=product/product&product_id=';
const regularKit: Pair = [
  '白色翻盖收纳盒、黑色束口袋、身份卡、说明书、开盖器和调校工具。蓝色和绿色角磁棒各 8 根，收在魔方下方的托盘里。',
  'A white flip-top case, black pouch, ID card, manual, cap opener and tuning tool. The tray under the cube holds eight blue and eight green corner rods.',
];

const profiles = new Map<string, Profile>([
  ['max', {
    overview: [
      'MAX 在中心块与棱脚各加入 24 颗磁铁，让中层也能磁吸定位。碟形中心块与棱块上的三道滑轨配合，引导转层。',
      'The MAX adds 24 magnets in the centers and 24 in the edge feet to align the middle slice. Disc-shaped centers run along three tracks on the edges.',
    ],
    contents: regularKit,
    packingSource: gan16Booklet + '#page=11',
    maker: max, listing: shop + 'gan16-maglev-max-uv-3x3', listed: '2025-08-10',
    usd: 84.99, seller: 'GAN', alignmentMin: 30,
  }],
  ['standard', {
    overview: [
      '标准版沿用磁悬浮双调和可换角磁棒，省去中心块与棱脚之间的 48 颗中层定位磁铁。与同尺寸 MAX 相比，标称重量轻 2 g。',
      'The standard edition retains dual MagLev adjustment and replaceable corner rods. Omitting the 48 center-to-edge magnets saves 2 g compared with the same-size MAX.',
    ],
    contents: regularKit,
    packingSource: 'https://strefa-kostek.pl/en/gan-16-maglev-uv-3x3-7871.html',
    maker: 'https://www.gancube.com/products/gan16-maglev-3x3-speed-cube',
    listing: shop + 'gan16-maglev-uv-3x3', listed: '2025-10-16',
    usd: 69.99, seller: 'GAN', alignmentMin: 30,
  }],
  ['max-l', {
    overview: [
      'MAX-L 保留 MAX 的三层磁路，边长增加 1 mm。原厂标称 68 g，较大的盒子也改变了备用磁棒的收纳位置。',
      'The MAX-L keeps all three magnetic layers of the MAX in a shell 1 mm larger. GAN specifies 68 g. The larger case moves the spare rods to a separate holder.',
    ],
    contents: [
      '白色翻盖收纳盒、身份卡、开盖器、调校工具、两组备用角磁棒和说明书。磁棒收在独立的印章形工具盒内。',
      'A white flip-top case, ID card, cap opener, tuning tool, two sets of spare corner rods and a manual. The rods fit inside a separate stamp-shaped tool case.',
    ],
    packingSource: maru + '3318', maker: max, listing: shop + 'gan16-maglev-maxl-uv-3x3',
    listed: '2026-03-21', usd: 84.99, seller: 'TheCubicle',
    weightSource: { name: ['tribox 样品重量', 'Sample weight by tribox'], url: 'https://store.tribox.com/products/detail.php?product_id=4296' },
  }],
  ['amyth', {
    overview: [
      '冬季限定版以紫水晶为灵感。淡紫色透明贴片里带有细闪，可以透过外壳看到深紫色内件。贴上水晶图案膜后，六面各有不同的配色。',
      'Inspired by amethyst, the winter edition has shimmering lavender tiles over deeper purple internals. Its optional crystal decals give each face a distinct color.',
    ],
    contents: [
      '透紫收纳盒、紫带黑袋、身份卡、主题卡、说明书、开盖器和调校工具。另附白色与紫色角磁棒、六色贴纸和水晶图案膜。',
      'A translucent purple case, black pouch with purple ribbon, ID and art cards, manual, cap opener and tuning tool. White and purple corner rods, six-color stickers and crystal decals are included.',
    ],
    packingSource: amyth, maker: amyth, listing: shop + 'gan16-maglev-max-3x3-amyth-le',
    listed: '2025-12-12', usd: 89.99, seller: 'GAN',
    weightSource: { name: ['小丸号标注重量', 'Weight per Maru'], url: maru + '3243' },
  }],
  ['aqualis', {
    overview: [
      '夏季限定版将贝壳纹做在中心盖上，珠光粉色贴片下可以看到 MAX 的磁悬浮结构。海洋主题贴纸上有海星、珊瑚与贝壳。',
      'The summer edition pairs shell-patterned center caps with pearly pink tiles that reveal the MAX mechanism. The optional ocean decals feature starfish, coral and shells.',
    ],
    contents: [
      '透粉收纳盒、粉带灰袋、身份卡、海报卡、说明书、开盖器和调校工具。另附浅粉与粉色角磁棒、六色贴纸和海洋图案膜。',
      'A translucent pink case, gray pouch with pink ribbon, ID and poster cards, manual, cap opener and tuning tool. Pale pink and pink corner rods, six-color stickers and ocean decals are included.',
    ],
    packingSource: aqualis, maker: aqualis, listing: shop + 'gan16-maglev-max-3x3-aqualis-summer-le',
    listed: '2026-07-01', usd: 89.99, seller: 'GAN',
    weightSource: { name: ['小丸号标注重量', 'Weight per Maru'], url: maru + '3381' },
  }],
]);

export function gan16Profile(stock?: { product: Product; edition: Edition }) {
  return stock?.product.id === '333-gan16' ? profiles.get(stock.edition.id) : undefined;
}
