import { createRoot } from 'react-dom/client';
import { NuqsAdapter } from 'nuqs/adapters/react';
import { lazy, Suspense } from 'react';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { tr } from '@/i18n/tr';
import I18nProvider from '@/i18n/I18nProvider';
import { AtlasProvider } from '@/app/[lang]/space/atlas/AtlasData';
import { atlasRegions } from '@/app/[lang]/space/atlas/regions';
import { carModels } from '@/app/[lang]/space/road-fleet/kit';
import { INITIAL_LAYOUT, SPACE_KEY } from '@/app/[lang]/space/space-state';
import { SpaceLoading } from '@/app/[lang]/space/ShanghaiLoading';
import '@/app/globals.css';
import '@/app/[lang]/space/space.css';

const lang = location.pathname.startsWith('/zh/') ? 'zh' : 'en';
const atlas = location.pathname.endsWith('/atlas');
// A map or standalone workshop launch must not preload the saved city's
// survey, stream index and poster while its own page module is loading.
const vehicle = new URLSearchParams(location.search).get('vehicle');
const workshop = carModels.some((model) => model === vehicle);
const LaunchStatus = atlas || workshop ? ClientLoadStatus : SpaceLoading;
const Space = lazy(() => import('@/app/[lang]/space/page'));
const Atlas = lazy(() => import('@/app/[lang]/space/atlas/page'));
// One first-run preference in the app's own storage. Do not pin a
// sightseeing camera in the launch URL, which would defeat save/restore.
try {
  if (!localStorage.getItem(SPACE_KEY)) {
    localStorage.setItem(SPACE_KEY, JSON.stringify({ ...INITIAL_LAYOUT, environment: 'shanghai' }));
  }
} catch {
  /* SpacePage handles unavailable storage. */
}
document.documentElement.lang = lang;
document.title = atlas
  ? tr({ zh: '世界地图', en: 'World map' }, lang)
  : tr({ zh: '魔方空间', en: 'Cube Space' }, lang);
createRoot(document.getElementById('space-root')!).render(
  <I18nProvider initialLang={lang}>
    <NuqsAdapter>
      <Suspense fallback={<LaunchStatus />}>
        {atlas ? (
          <AtlasProvider regions={atlasRegions}>
            <Atlas />
          </AtlasProvider>
        ) : (
          <Space />
        )}
      </Suspense>
    </NuqsAdapter>
  </I18nProvider>,
);
