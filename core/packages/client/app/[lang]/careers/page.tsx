'use client';

import { CareersBrowser } from '@app-foundation/careers-ui';
import { ChevronRight } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import BackHome from '@/components/BackHome';
import { ClearButton } from '@/components/ClearButton';
import { tr } from '@/i18n/tr';
import { careerPositions, careerLocation, careerWorkDescription } from './positions';

export default function CareersPage() {
  const positions = careerPositions.map(position => ({
    id: position.id, title: tr(position.title), category: tr(position.category),
    searchText: [position.title, position.category, position.summary, careerLocation, ...position.responsibilities, ...position.requirements, ...position.advantages].flatMap(text => [text.zh, text.en]).join(' '),
  }));
  return <main className="careers-page">
    <header className="careers-header"><BackHome /><h1>{tr({ zh: '加入我们', en: 'Careers' })}</h1></header>
    <img className="careers-hero" src="/images/careers/shanghai-cuberoot.jpg" width={1672} height={941} alt={tr({ zh: '夕阳下的上海天际线与魔方根标志', en: 'The CubeRoot symbol against the Shanghai skyline at sunset' })} />
    <section className="careers-intro" aria-labelledby="careers-intro-heading">
      <h2 id="careers-intro-heading">{tr({ zh: '和我们一起做魔方根', en: 'Build CubeRoot with us' })}</h2>
      <p>{tr({ zh: '我们为魔友开发计时和训练工具，制作比赛复盘视频，也与品牌、俱乐部和赛事主办方策划活动。欢迎带上你的开发作品、运营案例或商务提案。', en: 'We build timing and training tools for cubers, produce competition videos and plan events with brands, clubs and organizers. We welcome code samples, content portfolios and partnership proposals.' })}</p>
      <p>{tr(careerWorkDescription)}</p>
    </section>
    <CareersBrowser positions={positions}
      labels={{ filters: tr({ zh: '职位筛选', en: 'Position filters' }), search: tr({ zh: '职位搜索', en: 'Search positions' }), placeholder: tr({ zh: '搜索职位关键词', en: 'Search by keyword' }), categories: tr({ zh: '职位类别', en: 'Category' }), results: tr({ zh: '职位列表', en: 'Open positions' }), empty: tr({ zh: '没有匹配的职位。', en: 'No matching positions.' }), clearFilters: tr({ zh: '清除筛选', en: 'Clear filters' }) }}
      classes={{ browser: 'careers-browser', filters: 'careers-filters', searchWrap: 'careers-search', search: 'careers-search-input', filterRow: 'careers-filter', results: 'careers-positions', empty: 'careers-empty' }}
      renderClear={clear => <ClearButton className="careers-search-clear" onClick={clear} />}
      renderPosition={position => <AppLink className="careers-position" href={`/careers/${position.id}`} prefetch={false}><div><h3>{position.title}</h3><p>{position.category}&ensp;{tr(careerLocation)}</p></div><ChevronRight size={20} aria-hidden="true" /></AppLink>}
    />
  </main>;
}
