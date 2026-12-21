import { useMemo, useState } from 'react';
import { isWcaIdFormat } from '@cuberoot/shared/account';
import type { ReconSolve } from '@cuberoot/shared/types';
import AppLink from '@/components/AppLink';
import { WcaPersonIdentity } from '@/components/WcaPersonIdentity';
import { useT } from '@/hooks/useT';
import { displayCuberName } from '@/lib/cuber-name-display';
import { publicRecon, rankedReconsHref, rankPeople, type ReconRole } from '@/lib/recon-rankings';

const bands = [1, 10, 50, 100, 500];

function Ranking({ rows, role, isZh }: { rows: ReconSolve[]; role: ReconRole; isZh: boolean }) {
  const t = useT();
  const people = useMemo(() => rankPeople(rows, role), [rows, role]);
  const [limit, setLimit] = useState(10);
  return <section>
    <h3>{role === 'reconer' ? t('复盘最多', 'Top reconstructors') : t('被复盘最多', 'Most reconstructed solvers')}
      <small>{t(`${people.length} 人`, `${people.length} people`)}</small>
    </h3>
    <dl aria-label={t('按复盘条数统计人数', 'People by reconstruction count')}>{bands.map((min, i) => {
      const next = bands[i + 1];
      const count = people.filter(p => p.count >= min && (!next || p.count < next)).length;
      return <div key={min}>
        <dt>{next ? `${min}–${next - 1}` : `${min}+`}</dt>
        <dd>{t(`${count} 人`, `${count}`)}</dd>
      </div>;
    })}</dl>
    <ol>{people.slice(0, limit).map(({ key, id, name, rank, count }) => {
      const label = displayCuberName(name, isZh);
      return <li key={key}>
        <span>{rank}</span>
        <div>
          <WcaPersonIdentity wcaId={id}>
            {id && isWcaIdFormat(id) ? <AppLink href={rankedReconsHref(id, role)} prefetch={false}>{label}</AppLink> : label}
          </WcaPersonIdentity>
          <div className="recon-rank-bar"><div style={{ width: `${count / people[0].count * 100}%` }} /></div>
        </div>
        <strong>{count.toLocaleString()}</strong>
      </li>;
    })}</ol>
    {limit < people.length && <button className="btn-secondary recon-rank-action" onClick={() => setLimit(limit + 25)}>{t('查看更多', 'Show more')}</button>}
    {limit > 10 && <button className="btn-secondary recon-rank-action" onClick={() => setLimit(10)}>{t('收起', 'Show top 10')}</button>}
  </section>;
}

export default function ReconRankings({ solves, isZh }: { solves: ReconSolve[]; isZh: boolean }) {
  const t = useT();
  const rows = useMemo(() => solves.filter(publicRecon), [solves]);
  return <section className="recon-rankings">
    <h2>{t('全站复盘榜', 'Reconstruction rankings')}</h2>
    <p>{t(`共 ${rows.length} 条公开复盘，含自我复盘，不含仅起拍表的记录。合作选手各计一次，匿名署名不上榜。`,
      `${rows.length} public reconstructions, including self-reconstructions. Timing-only entries are excluded. Each co-solver gets one credit. Anonymous credits are excluded.`)}</p>
    <div className="recon-rank-columns">
      <Ranking rows={rows} role="reconer" isZh={isZh} />
      <Ranking rows={rows} role="solver" isZh={isZh} />
    </div>
  </section>;
}
