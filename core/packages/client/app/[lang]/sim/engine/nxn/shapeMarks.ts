/** Stock imprints with an identifiable piece and colour in product photos.
 * The physical models keep the placement on that piece through every turn. */
export function shapeMark(id: string, edition: string): { src: string; tint?: number } | undefined {
  const logo = (file: string, tint?: number) => ({ src: '/images/brands/' + file, tint });
  switch (id) {
    case 'minx-gan-maglev':
    case 'skewb-gan': return logo('gan-color.svg');
    case 'pyram-gan':
    case 'sq1-gan':
    case 'sq1-gan-minions': return logo('gan-mark.svg', 0xffffff);
    case 'minx-aohun-wr':
    case 'pyram-weilong':
    case 'skewb-weilong': return logo('moyu-cap.svg', 0x000000);
    case 'pyram-rs': return logo('shape-mfjs.svg', 0xffffff);
    case 'skewb-rs': return logo('shape-mfjs.svg', 0x1967ac);
    case 'minx-dayan-pro-plus':
    case 'skewb-dayan-v2':
    case 'fto-dayan': return logo('dayan-mark.png', 0xc11b27);
    case 'pyram-dayan-v3': return logo('dayan-mark.png', 0xffffff);
    case 'minx-galaxy': return logo('shape-diansheng.svg', 0x19191b);
    case 'pyram-solar-s': return logo('shape-diansheng.svg', 0x101011);
    case 'fto-galaxy-neo': return edition === 'clear' ? undefined : logo('shape-diansheng.svg', 0x7956b2);
    case 'minx-yuhu-v3': return logo('shape-yj.svg', 0x5255b0);
    case 'minx-pocket': return logo('layer-yj-cap.svg', 0x17171a);
    case 'minx-vin-azure': return logo('vin-cap.svg', 0xd31b28);
    case 'minx-xman-galaxy-v2': return logo('shape-xmd.svg', edition === 'm-concave-black' ? 0x846138 :
      edition === 'lm' || edition === 'm' || edition === 'm-concave' ? 0xb88755 : 0x18181a);
    case 'pyram-bell-v2': return logo('shape-xmd.svg', 0x111114);
    case 'sq1-volt-v2': return logo('shape-xmd.svg', 0xb79456);
    case 'skewb-wingy-v2': return logo('xman-cap.svg');
    case 'fto-qiyi':
    case 'pyram-qiyi-pro': return logo('qiyi-m-cap.svg', 0x161619);
    case 'sq1-mgc': return logo('shape-mgc-original.svg', 0x19191b);
    case 'sq1-mgc-v2': return logo('mgc-cap.svg', 0xffffff);
    case 'pyram-mgc-evo': return logo('shape-mgc-evo.svg', 0xffffff);
    case 'sq1-estar': return logo('shape-estar.svg', 0xf3f6fb);
  }
}
