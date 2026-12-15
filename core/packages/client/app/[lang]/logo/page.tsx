'use client';

import { useTranslation } from 'react-i18next';
import { ArrowRight, Download } from '@app-foundation/icons/lucide';
import { resolveStageMaskFn, stageStickerColors } from '@cuberoot/puzzle-render-core/engine/nxn/vcStageMask';
import { orientedCubeFaceColors } from '@/lib/cube-orientation';
import { withBrightCenters } from '../tutorial/lbl/cross-display';
import { VisualCube } from '@/components/VisualCube';
import AppLink from '@/components/AppLink';
import PageBackLink from '@/components/PageBackLink';
import { tr } from '@/i18n/tr';
import './logo.css';

// Same first-layer diagram as the LBL introduction, with yellow up and blue in front.
const firstLayerColors = stageStickerColors(
  3, withBrightCenters(resolveStageMaskFn(3, 'fl')), orientedCubeFaceColors('x2'),
);

const tCases = [
  { label: 'T1 (45)', algorithm: "F R U R' U' F'" },
  { label: 'T2 (33)', algorithm: "R U R' U' R' F R F'" },
];

const chapters = [
  { title: 'nameTitle', paragraphs: ['name', 'translation', 'cuber', 'root'] },
  { title: 'markTitle', paragraphs: ['mark', 'check', 'flat'] },
  { title: 'ollTitle', paragraphs: ['oll', 'letters', 'perm'] },
  { title: 'layerTitle', paragraphs: ['layer', 'layerCheck'] },
  { title: 'colorTitle', paragraphs: ['color', 'choice', 'blue'] },
] as const;

const versions = [
  { file: 'mark', zh: '纯图形 浅底', en: 'Symbol, Light' },
  { file: 'mark-dark', zh: '纯图形 深底', en: 'Symbol, Dark' },
  { file: 'lockup', zh: '带文字 浅底', en: 'With text, Light' },
  { file: 'lockup-dark', zh: '带文字 深底', en: 'With text, Dark' },
];

export default function BrandLogoPage() {
  const { t } = useTranslation();
  return (
    <main className="logo-page">
      <PageBackLink fallback="/about" />
      <section className="brand-logos" id="logo">
        <h1>{tr({ zh: '魔方根 Logo', en: 'CubeRoot Logo' })}</h1>
        <div className="brand-gallery">
          {versions.map((version) => {
            const label = tr(version);
            const base = 'CubeRoot-' + version.file;
            const svg = '/icons/' + base + '.svg?v=r21';
            return (
              <figure key={base}>
                <div className="brand-sample" data-dark={version.file.endsWith('-dark')}>
                  <img src={svg} alt={label} />
                </div>
                <figcaption>
                  <span>{label}</span>
                  <a href={svg} download={base + '.svg'} aria-label={tr({ zh: `下载${label} SVG`, en: `Download ${label} SVG` })}>SVG</a>
                  <a href={'/brand/' + base + '.png'} download={base + '.png'} aria-label={tr({ zh: `下载${label} PNG`, en: `Download ${label} PNG` })}>PNG</a>
                </figcaption>
              </figure>
            );
          })}
        </div>
        <div className="brand-downloads">
          <a
            download="CubeRoot-logos-and-icons.zip"
            href="/brand/CubeRoot-logos.zip?v=2"
            aria-label={tr({ zh: '下载全部 Logo 和图标（ZIP）', en: 'Download all logos and icons (ZIP)' })}
          >
            <Download size={20} aria-hidden="true" />
          </a>
        </div>
        <div className="brand-story">
          {chapters.map(({ title, paragraphs }) => (
            <section key={title}>
              <header>
                <h2>{t(`logoStory.${title}`)}</h2>
                {title === 'layerTitle' && (
                  <div className="brand-first-layer">
                    <VisualCube local view="iso" size={144} stickerColors={firstLayerColors} alt={t('logoStory.layerAlt')} />
                  </div>
                )}
                {title === 'ollTitle' && (
                  <div className="brand-oll-pair">
                    {tCases.map(({ label, algorithm }) => (
                      <div key={label}>
                        <div className="brand-oll-diagram">
                          <VisualCube local hideGreySides view="oll" algorithm={algorithm} size={84} alt={label} />
                        </div>
                        <span>{label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </header>
              <div>
                {paragraphs.map(key => <p key={key}>{t(`logoStory.${key}`)}</p>)}
              </div>
            </section>
          ))}
        </div>
      </section>
      <nav className="logo-related" aria-label={tr({ zh: '相关页面', en: 'Related pages' })}>
        <AppLink href="/icon" prefetch={false}>
          <span>{tr({ zh: '浏览魔方图标库', en: 'Browse cube icons' })}</span>
          <ArrowRight size={14} aria-hidden="true" />
        </AppLink>
      </nav>
    </main>
  );
}
