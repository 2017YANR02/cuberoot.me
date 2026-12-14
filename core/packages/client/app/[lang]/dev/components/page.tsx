'use client';

import DevTopbar from '../_shared/DevTopbar';
import Link from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import ReferenceCatalog from '../_shared/ReferenceCatalog';
import ReferenceFooter from '../_shared/ReferenceFooter';
import { CATALOG, CATEGORIES, EXTRA_DEMOS } from './_catalog';
import './components_gallery.css';

export default function CodeComponentsPage() {
  const t = useT();
  return <main className="cg dev-reference-page">
    <DevTopbar />
    <header className="dev-reference-page-heading">
      <h1>{t('组件库', 'Component library')}</h1>
    </header>
    <ReferenceCatalog directoryLabel={t('组件目录', 'Component directory')} entries={CATALOG} categories={CATEGORIES}
      searchText={entry => `${entry.import} ${entry.usage ?? ''} ${entry.note?.zh ?? ''} ${entry.note?.en ?? ''}`}>
      {entry => {
        const Demo = entry.Demo ?? EXTRA_DEMOS[entry.name];
        return <>
          <h3>{t('导入', 'Import')}</h3><pre><code>{entry.import}</code></pre>
          {entry.usage && <><h3>{t('用法', 'Usage')}</h3><pre><code>{entry.usage}</code></pre></>}
          {entry.note && <><h3>{t('使用约定', 'Usage notes')}</h3><p>{tr(entry.note)}</p></>}
          {Demo && <><h3>{t('交互示例', 'Interactive example')}</h3><div className="dev-reference-demo"><Demo /></div></>}
        </>;
      }}
    </ReferenceCatalog>
    <ReferenceFooter
      links={<Link href="/dev/utils">{t('Hooks 与工具函数', 'Hooks & utilities')}</Link>}
      noteLabel={t('维护组件目录', 'Maintaining the catalog')}
    >
      <p>{t('组件登记在 _catalog.tsx。保留双语用途、导入路径和必要限制；能独立运行的组件可补充示例，需要业务数据或权限的组件保留接入说明。', 'Register components in _catalog.tsx with bilingual purposes, imports and constraints. Add demos for standalone components and integration notes for those requiring business data or permissions.')}</p>
    </ReferenceFooter>
  </main>;
}
