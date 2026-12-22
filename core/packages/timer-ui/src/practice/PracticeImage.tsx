import { useEffect, useState } from 'react';
import { FaceletsCube } from '../FaceletsCube';
import { caseFacelets, displayState, keyFromString, unpackState } from './lsll/model';
import { lsllCaseKeyString } from './lsll/trainer-set';
import { renderPyraScrambleSvg } from '@cuberoot/puzzle-render-core/pyraminx-svg';
import { algorithmCaseImage } from '@cuberoot/puzzle-render-core/alg-case-image';
import { renderFromSimpleQuery } from '@cuberoot/visualcube/svg';
import type { AlgCase, AlgPuzzle } from '@cuberoot/shared/alg';
import type { RecognizeImage } from './recognize-sets';

export function PracticeImage({ puzzle, set, item, image, url, oll, mask, orientation, fullState, alt, size = 180 }: {
  orientation?: string; fullState?: boolean; oll?: boolean; mask?: string; alt?: string;
  puzzle: AlgPuzzle; set: string; item?: AlgCase; image?: RecognizeImage; url(path: string): string; size?: number;
}) {
  const [src, setSrc] = useState('');
  const top = image?.renderer === 'sq1-top-layer';
  useEffect(() => {
    if (set === 'lsll' && item && !item.setup) return;
    let active = true;
    setSrc('');
    async function render() {
      if (oll && item) return { svg: renderFromSimpleQuery({ view: 'oll', size, ngs: '1',
        ...(item.setup ? { setup: item.setup } : { case: item.algs.flat()[0]?.alg ?? item.standard ?? '' }) }) };
      if (image && !image.sticker && !top) return { svg: renderFromSimpleQuery({ setup: image.setup, view: image.view, size,
        ...(image.mask ? { mask: image.mask } : {}), ...(image.hideGreySides ? { ngs: '1' } : {}) }) };
      if ((item?.setup || image?.setup) && puzzle === 'pyraminx') return { svg: renderPyraScrambleSvg(item?.setup || image!.setup) };
      const sticker = item?.sticker ?? image?.sticker;
      if (!sticker) return {};
      return algorithmCaseImage({ puzzle, set, sticker, mask, orientation, fullState, alg: item?.algs.flat()[0]?.alg ?? item?.standard ?? image?.alg ?? '',
        setup: item?.setup || image?.setup }, size);
    }
    void render().then(result => {
      if (active) setSrc(result.svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(result.svg)
        : result.src ? url(result.src) : '');
    }).catch(() => { if (active) setSrc(''); });
    return () => { active = false; };
  }, [image, item, oll, mask, orientation, fullState, puzzle, set, size, top, url]);
  if (set === 'lsll' && item && !item.setup) {
    const key = keyFromString(lsllCaseKeyString(item));
    if (key !== null) return <FaceletsCube fd={caseFacelets(displayState(unpackState(key)))} size={size} />;
  }
  return <span style={{ display: 'inline-block', width: size, maxWidth: '100%', aspectRatio: '1', overflow: 'hidden' }}>
    {src && <img alt={alt ?? ""} src={src} style={{ width: top ? '200%' : '100%', maxWidth: 'none', marginLeft: top ? '-50%' : 0 }} />}
  </span>;
}
