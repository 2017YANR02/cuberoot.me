# Cubing manufacturer logos

Shared public assets for manufacturer/team identification. Retrieved 2026-10-10.
Keep source artwork here, independent of WCA results. React consumers use
`@/components/CubingBrandLabel`; the public URLs also work outside React.
Names and trademarks belong to their respective owners.

| Asset | Source | Notes |
| --- | --- | --- |
| `gan.svg` | https://upload.wikimedia.org/wikipedia/en/9/9d/Gancube_logo.svg (https://en.wikipedia.org/wiki/Gancube) | Original vector wordmark. |
| `gan-mark.svg` | Same source as `gan.svg` | First path (cube emblem) extracted unchanged, with its own viewBox. |
| `moyu.png` | https://maru.tw/wp-content/uploads/data/moyu.png (https://maru.tw/cube-icons/) | Transparent 300×300 PNG from MARU's cubing logo collection; official site was unavailable during retrieval. No verified SVG found. |
| `qiyi.webp` | https://33490320.s21i.faiusr.com/4/ABUIABAEGAAguIi2wQYouvn21gIwwQs4nwc.png.webp (https://www.qiyitoys.net/) | Official website logo, transparent 1473×927 WebP. No verified SVG found. |

Current UI uses brand-color assets directly, without CSS masks. Manufacturer
and training-organization logos must not have decorative outlines, frames or
halos, including white fringes baked into raster artwork. Preserve meaningful
internal artwork and brand colors; prefer genuine vector assets when available.

| Asset | Source | Notes |
| --- | --- | --- |
| `gan-color.png` | https://maru.tw/wp-content/uploads/data/gan.png (https://maru.tw/cube-icons/) | Original blue emblem, transparent PNG. |
| `gan-color.svg` | Cube path from `gan-mark.svg`; color and placement from `gan-color.png` | UI version: original vector cube path in the PNG's dominant blue (#186eb8), with a geometric registered trademark symbol. Transparent, no decorative stroke; replaces the PNG with its baked-in white fringe. |
| `moyu-color.png` | https://cubershop.com/cdn/shop/files/Moyu_Square_Logo_Transparent_background.png?v=1754573872 (https://cubershop.com/collections/moyu) | Original blue wordmark, transparent PNG. |
| `qiyi-color.png` | https://cdn.shopify.com/s/files/1/0855/0152/files/qiyi_logo.png?v=1765968050 (https://kewbz.co.uk/blogs/cubing-blogs/the-big-speedcube-brands-compared-what-sets-gan-moyu-qiyi-yj-apart) | Original yellow-disc artwork. CSS crops the surrounding white canvas to the circle; no recoloring. |

The monochrome files above remain available as alternate source artwork. No
verified original-color SVG was found upstream; `gan-color.svg` is a local
vector adaptation using the source blue, not an upstream original-color asset.
The UI must not substitute monochrome artwork merely to use SVG.
Do not wrap raster images in SVG and describe them as vector artwork.

Added 2026-11-09:

| Asset | Source | Notes |
| --- | --- | --- |
| `yj.png` | https://www.yjcube.com/theme/skin-yj/images/1.png (https://www.yjcube.com/) | Official footer emblem, original transparent 200×128 PNG; source colors and internal white artwork preserved. No verified SVG found. |
| `diansheng.png` | https://www.dianshengtoys.com/images/logo.png (https://www.dianshengtoys.com/) | Official header logo, original transparent 74×73 PNG; source colors and white cube grid preserved. No verified SVG found. |

Added 2026-11-12:

| Asset | Source | Notes |
| --- | --- | --- |
| `cubicle.png` | https://www.thecubicle.com/cdn/shop/collections/Cubicle_Logo_3.png?v=1784902555 (https://www.thecubicle.com/) | Official transparent color emblem, unchanged 300×300 PNG. No verified original SVG found on the official site or through web search; do not wrap this raster in SVG. |

Added 2026-12-15 for the simulator's optional “Match model” setting.
These center-cap SVGs are local vector reconstructions. The original reference
photos and comparisons stay in the local cube-mechanics archive.

| Asset | Reference | Use |
| --- | --- | --- |
| `moyu-cap.svg` | The blue `moyu-color.png` above and [WeiLong V11 photos](https://www.ziicube.com/WeiLong-V11) | Blue MoYu cap mark |
| `moyu-18-cap.svg` | [MoYu 18th anniversary cap](https://www.ziicube.com/image/cube/MoYu/333-WeiLong-V11/WeiLong-V11-75.jpg) | Anniversary models |
| `moyu-19-cap.svg` | [Super AoLong AI product images](https://globalcube.store/product/moyu-3x3-cube-super-aolong-ai-19th-anniversary-edition/) | 19th anniversary cap |
| `picube-cap.svg` | [PiCube WeiLong V11 review at 148 s](https://www.youtube.com/watch?v=KAxpKx_IQ-Q&t=148s) | PiCube editions |
| `ferrocore-v2-cap.svg` | [Tribox front photograph](https://select.tribox.com/cdn/shop/files/1000MoYuWeiLongV11FerrocoreV2MC-20_front.png?v=1789025600) | Ferrocore V2 editions |
| `xman-cap.svg` | [QiYi Tornado V4 AI](https://www.qiyitoys.net/sys-pd/230.html) | X-Man Design cap mark |
| `dayan-mark.png` | [MARU manufacturer marks](https://maru.tw/cube-icons/) [Original PNG](https://maru.tw/wp-content/uploads/data/dayan.png) | DaYan center mark for the GuHong Pro+ and ZhanChi V5 M. Used as a print mask. Red printing follows the [booklet](https://rubik.bg/img/dayan-zhanchi-v5-m-booklet-en.pdf#page=3) and [GuHong footage](https://www.bilibili.com/video/BV184xKzJEsr/). |
| `qiyi-m-cap.svg` | [QiYi M Pro V3](https://www.qiyitoys.net/sys-pd/284.html), [Pioneer](https://www.cubing.jp/p/qblt0w/QiYi-M-Pro-3x3x3-V3-Pioneer-UV-Coated-%E3%82%B9%E3%83%86%E3%83%83%E3%82%AB%E3%83%BC%E3%83%AC%E3%82%B9) and [Flagship](https://www.cubing.jp/p/6cx9a5/QiYi-M-Pro-3x3x3-V3-Flagship-%E3%82%B9%E3%83%86%E3%83%83%E3%82%AB%E3%83%BC%E3%83%AC%E3%82%B9) | Two ink colors on one diagonal stencil. |
| `qiyi-smart-cap.svg` | [QiYi M Pro V3 AI launch photos](https://www.sina.cn/news/detail/5373807273708603.html) | The black chain link replaces the mechanical M. The proportions of the lettering follow photograph 3. |
| `pb-cap.svg` | [PB WR](https://www.cubing.jp/media/products/main/qi6kpg/01a03e2006ad776d82b92621c5fd7d24.jpg) | Copper gold lettering on two lines. |
| `tg-cap.svg` | [HuaMeng TG V2](https://www.ziicube.com/image/cube/MoYu/HuaMeng-TG-3x3-V2/HuaMeng-TG-V2-3x3-04.jpg) | Teal TG emblem. |
| `tg-3-cap.svg` | [Third anniversary](https://cdn.shopify.com/s/files/1/0035/5205/1273/files/53.jpg?v=1796439613) | Double-line numeral on the clear anniversary edition. |
| `mgc-cap.svg` | [YJ MGC3 Beta](https://www.ziicube.com/image/cube/YongJun/MGC-333-Beta/MGC-333-Beta-04.jpg) | Diagonal stencil for the slotted lid. |
| `vin-cap.svg` | [VIN3 packaging](https://cdn.shopify.com/s/files/1/0035/5205/1273/files/e_i_aa_-_i_uc_ee__28.jpg?v=1775228870) | Purple for Nova, red for Racer and Lite. |
| `ms3r-cap.svg` | [DianSheng MS3R](https://cccstore.ru/upload/iblock/f9f/gf91exrbkpamduetm7126jmj05xm1q9c/41.webp) | Lime hexagon and stepped bars. |
| `sengso-cap.svg` | [SengSo LongLin](https://www.cubing.jp/media/products/main/47byk2/01a1fd2024cb729583e84399a8e84a58.jpg) | Black capital letters. |
| `tianma-cap.svg` | [MoreTry TianMa](https://store.maru.tw/image/cache/catalog/Cube_Others/Moretry/3x3/Moretry_3x3_Tianma_X3+_v4_UV_2-1100x1100.jpg) | Two-colour emblem. |
| `waverider-cap.svg` | [HaiTun WaveRider V2](https://www.cubing.jp/media/products/main/s3gzn8/01a0042e867e7053af08b740ef72d2ce.png) | Dolphins around the cube. |
| `huanglong-cap.svg` | [YuXin HuangLong V2](https://www.ziicube.com/image/cube/YuXin/HuangLong-3x3-V2/HuangLong-333-V2-06.jpg) | UV version without lettering. |
| `huanglong-vt-cap.svg` | [YuXin HuangLong V2 VT](https://www.ziicube.com/image/cube/YuXin/HuangLong-3x3-V2/HuangLong-333-V2-05.jpg) | Star with bilingual lettering. |
| `alpha-cap.svg` | [Type A II](https://cubezz.com/images/201402/source_img/4503_G_1392725998953.jpg) | Red and black sticker. Only on documented editions. |
| `alpha-haiyan-cap.svg` | [Haiyan kit transfer sheet](https://cubezz.com/images/201308/goods_img/4221_P_1376929853966.jpg) | The two red and black marks are sideways on the sheet. Approximate outline of the red tail, cube and upper wordmark. The installed size is inferred from sticker width. |
| `alpha-mini-cap.svg` | [Alpha Mini 52 mm white](https://cubezz.com/Buy-4160-Alpha+%28Type+A%29+52mm+3x3x3+Magic+Cube+White.html) | The 52 mm sticker has a narrower black cube and a nearly vertical red stroke. |
| `diansheng-classic-cap.svg` | [2009 No. 222 disassembly](https://farm4.static.flickr.com/3514/3732960140_23cf4d5f46.jpg), [DS-20 packaging](https://image.made-in-china.com/2f0j00iBeaOrykkoqM/Magic-Cube-DS-20-.jpg) | The three colours and stepped silhouette are visible on the 222 centre. Lettering is inferred from period packaging. No mark is assigned to the spray-painted 333. |
| `alpha-cc-cap.svg` | [Alpha CC1](https://www.thecubicle.com/cdn/shop/products/alphacc1b1_80aa0b27-9449-462c-b23f-1ea8faecdc33.jpg?v=1581453667&width=800), [Alpha CC3](https://www.thecubicle.com/cdn/shop/products/alphacc3b1_1b6df588-3d17-4ab0-b029-4746fba42c2e.jpg?v=1581453669&width=800) | Both show the seal on the white sticker. The small line below is not legible. |
| `gan251-anniversary-cap.svg` | [Ten-year silver mark](https://www.gancube.com/cdn/shop/files/gan251-m-leap-ten-years-3.jpg?v=1765174469), [white lid](https://www.gancube.com/products/gan251-m-air-ten-years-classic-gift-set) | Two prints sharing an atlas. The left mask uses the existing GAN emblem. The yellow star follows the manufacturer's placement. Some retail samples have the printed corner on the opposite diagonal. |
| `gan-mark.svg` | [GAN16 ui](https://www.gancube.com/products/gan16-ui-maglev-max), [i4](https://www.gancube.com/products/gan-i4-smart-cube), [i4 collector's edition](https://www.gancube.com/products/gan-i4-maglev-minions-edition) | Blue stencil on the ordinary centres, gold on the i4 collaboration. The 16 ui contacts pass through the centre cover. |
| `gan17-black-cap.svg` | [GAN17 New Black](https://www.gancube.com/products/gan17-magdrive-jurassic-world-edition) | A shared atlas maps the two centre prints and the small rights line independently. The streaks on the other faces follow the local surface. |
| `gan-aqualis-film.svg` | [GAN16 Aqualis](https://www.gancube.com/products/aqualis-gan16-maglev-max-2026-summer-limited-edition) | Approximation of the optional clear decorative sheet. |
| `gan-umbra-film.svg` | [GAN17 Umbra](https://www.gancube.com/products/umbra-2026-winter-limited-edition) | Approximation of the included orbit sheet. |

See [NxN references](layer-sources.md) and [shape references](shape-sources.md) for the positions and colours of individual stamps. For four-layer models the coordinates refer to the inner 2×2. The X-Man outline follows the triangular upper cuts and flared lower wings visible on [the V5](https://www.cubing.jp/media/products/main/r2uuiq/019dc276fef6770fbc26beefc8150024.jpg).
