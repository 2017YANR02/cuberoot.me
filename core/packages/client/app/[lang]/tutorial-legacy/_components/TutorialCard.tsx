import Link from '@/components/AppLink';
import { FileText } from '@app-foundation/icons/lucide';
import { tutorialMediaUrl, type CatalogEntry, type Lang } from '../_lib/useTutorialCatalog';
import { catalogTitle } from '../_lib/tutorialTitle';
import { tr } from '@/i18n/tr';

interface TutorialCardProps {
  entry: CatalogEntry;
  lang: Lang;
}

export function TutorialCard({ entry, lang }: TutorialCardProps) {
  const title = catalogTitle(entry, lang);
  const count = entry.algCount;
  const unit = entry.view === 'algset'
    ? tr({ zh: '个情况', en: count === 1 ? 'case' : 'cases' })
    : tr({ zh: '个公式', en: count === 1 ? 'alg' : 'algs' });

  return (
    <Link prefetch={false} href={`/tutorial-legacy/${entry.slug}`} className="tutorial-card">
      <div className="tutorial-card-thumb">
        {entry.thumb ? (
          <img src={tutorialMediaUrl(entry.thumb)} alt="" loading="lazy" decoding="async" />
        ) : (
          <FileText className="tutorial-card-thumb-placeholder" />
        )}
      </div>
      <div className="tutorial-card-body">
        <h3 className="tutorial-card-title">{title}</h3>
        <div className="tutorial-card-meta">
          <span className="tutorial-category-badge">{entry.category}</span>
          {count > 0 && <span className="tutorial-tutorial-count">{count} {unit}</span>}
        </div>
      </div>
      {entry.view === 'algset' && <span className="tutorial-corner-badge">{tr({ zh: '公共库', en: 'PUBLIC LIB'
    })}</span>}
    </Link>
  );
}
