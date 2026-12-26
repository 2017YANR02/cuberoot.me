'use client';
import dynamic from 'next/dynamic';
import PageHeading from '@/components/PageHeading';
import '@cuberoot/timer-ui/compact-select.css';

/**
 * /alg/lsll — LSLL(Last Slot and Last Layer)公式集首页。
 * 42 个大类(命名沿用 zbls 公式集字母);求解 / MCC 管道回填前,浏览与定位先行可用。
 *
 * 一步 / 两步开关(`?cls=`):
 *  - 一步(二类)= 583,284 个**局面**,商掉首尾 AUF —— 一条公式直接解完。
 *  - 两步(三类)= 151,164 条**路线** = 306 个 ZBLS case × 494 个 ZBLL case。
 * 三类不是二类的商(mid-AUF 不作用在局面上),推导见 /math/lsll §3、lib/lsll/class3.ts。
 */
import { useEffect, useMemo, useState } from 'react';
import { parseAsStringEnum } from 'nuqs';
import { useTrainingQueryState as useQueryState } from '@/lib/training-host';
import Link from '@/components/AppLink';

import { tr, T } from '@/i18n/tr';
import { SearchInput } from '@/components/SearchInput';
import { FaceletsCube } from '@/components/FaceletsCube';
import AlgCard from '@/components/AlgCard';
import {
  LISTED_CATEGORIES, LISTED_CASES, categoryCardFacelets, locateFromScramble, decodeKey,
  type CategoryKind, type LocateResult,
} from '@/lib/lsll/model';
import { listedClass3Total, phiOfState } from '@/lib/lsll/class3';
import {
  LSLL_ROUNDS, lsllRoundScope, parseLsllScope,
} from '@/lib/lsll/trainer-set';
import { readSweep, readLocalSweep } from '@/lib/alg-sweep-store';
import { sweptTimes } from '@/lib/alg-sweep';
import { compareAlgGroupLabel } from '@/lib/alg_group_order';
import '../alg.css';
import './lsll.css';

const SlotReview = dynamic(() => import('./SlotReview'));
const SlotComparison = dynamic(() => import('./SlotComparison'));

const KIND_LABELS: Record<CategoryKind, { zh: string; en: string }> = {
  TT: { zh: '角棱都在顶层', en: 'Corner & edge on top' },
  CS: { zh: '角在槽,棱在顶层', en: 'Corner in slot' },
  ES: { zh: '棱在槽,角在顶层', en: 'Edge in slot' },
  SS: { zh: '角棱都在槽内', en: 'Pair in slot' },
};
const KIND_ORDER: CategoryKind[] = ['TT', 'CS', 'ES', 'SS'];

export default function LsllHubPage() {
  const [query, setQuery] = useState('');
  const result = useMemo<LocateResult | null>(() => query.trim() ? locateFromScramble(query) : null, [query]);
  const [cls, setCls] = useQueryState(
    'cls',
    parseAsStringEnum(['2', '3', 'htm', 'ils', 'lls']).withDefault('2').withOptions({ history: 'replace' }),
  );
  const twoLook = cls === '3';
  const suffix = twoLook ? '?cls=3' : '';

  // 「继续第 67 轮」—— 已收录那批分 494 轮,轮次只活在 `?scope=` 里,不接进度就等于每天
  // 从第 1 轮重来(issue #52)。先画 localStorage 那份(同步,首屏就有),登录了再拉云端覆盖。
  const [resume, setResume] = useState<{ round: number; scope: string } | null>(null);
  useEffect(() => {
    let alive = true;
    const pick = (sw: ReturnType<typeof readLocalSweep>) => {
      const cur = sw.cursor;
      if (!cur) return null;
      const { category, round } = parseLsllScope(cur.scope);
      if (category) return null;   // 大类范围不分轮,没有「下一轮」可续
      // 那一轮已经过完 ⟹ 续到下一轮;还没过完 ⟹ 停在原地接着刷
      const next = sweptTimes(sw, cur.scope) > 0 ? round + 1 : round;
      if (next > LSLL_ROUNDS) return null;   // 494 轮全通了,回到普通「训练」
      return next <= 1 ? null : { round: next, scope: lsllRoundScope(next) };
    };
    setResume(pick(readLocalSweep('3x3', 'lsll')));
    void readSweep('3x3', 'lsll').then(sw => { if (alive) setResume(pick(sw)); });
    return () => { alive = false; };
  }, []);

  const groups = useMemo(() => {
    const m = new Map<CategoryKind, typeof LISTED_CATEGORIES>();
    for (const kind of KIND_ORDER) {
      m.set(kind, LISTED_CATEGORIES.filter((c) => c.kind === kind)
        .sort((a, b) => compareAlgGroupLabel(a.letter, b.letter)));
    }
    return m;
  }, []);

  // 两步模式下顺带报出这条打乱的 ZBLS case(= 第一眼要认的那张图,与公式表无关)。
  const hitPhi = useMemo(() => {
    if (!result?.ok) return null;
    const st = decodeKey(result.key);
    return st ? phiOfState(st).toString(36) : null;
  }, [result]);

  if (process.env.NODE_ENV === 'development' && (cls === 'ils' || cls === 'lls'))
    return <SlotReview key={cls} method={cls === 'ils' ? 'ILS' : 'LLS'} />;
  if (cls === 'htm') return <SlotComparison />;

  return (
    <div className="alg-root">
      <div className="alg-cat-header">

        <PageHeading backHref="/alg/3x3" titleClassName="alg-cat-title">
          <span>LSLL <span className="alg-cat-count">
            {(twoLook ? listedClass3Total() : LISTED_CASES).toLocaleString()}{' '}
            {tr({ zh: twoLook ? '条路线' : '个', en: twoLook ? 'routes' : 'cases' })}
          </span></span>
        </PageHeading>
        <select
          value={String(twoLook)}
          onChange={event => { const v = event.currentTarget.value === 'true'; setCls(v ? '3' : '2'); }}
          aria-label={tr({ zh: '一步 / 两步', en: 'One-look / two-look' })}
          className={['native-select', "alg-view-toggle"].filter(Boolean).join(' ')}
        >
          <option value="true">{tr({ zh: '两步', en: 'Two-look' })}</option>
          <option value="false">{tr({ zh: '一步', en: 'One-look' })}</option>
        </select>
        <Link href="/alg/lsll?cls=htm" className="btn-secondary slot-entry" prefetch={false}>
          {tr({ zh: '末槽步数对比', en: 'Compare last slots' })}
        </Link>
        {/* 训练走全站同一个训练器(与 /alg/3x3/zbll/run 同一个页面);不带范围 = 已收录公式那批。
            按钮样式共用 alg.css 的 `.alg-train-cta` —— 站内「训练」入口只此一款,别再自造 */}
        <Link
          href={resume ? `/alg/3x3/lsll/run?scope=${resume.scope}` : '/alg/3x3/lsll/run'}
          className="alg-train-cta"
          prefetch={false}
        >
          {resume
            ? tr({ zh: `继续第 ${resume.round} 轮`, en: `Resume round ${resume.round}` })
            : tr({ zh: '训练', en: 'Train' })}
        </Link>
      </div>

      <p className="lsll-intro">
        {twoLook ? (
          <T
            zh={<>两步解最后一槽 + 顶层:先认一个 <Link href="/alg/3x3/zbls">ZBLS</Link> case
              做进槽并翻正顶层棱,再认一个 <Link href="/alg/3x3/zbll">ZBLL</Link> case 收尾。
              全部路线 = 306 × 494 = 151,164,与用哪本公式表无关
              (<Link href="/math/lsll">为什么不能拿 AUF 再商一次 →</Link>);
              这里列 302 × 494 = 149,188 —— 少的是 O 类那 4 个 ZBLS 构型,对子已经在槽里,
              第一眼要么不存在(全解构型)要么只剩翻棱,整条路线其实就是一个顶层。</>}
            en={<>Two looks for the last slot and last layer: recognise a{' '}
              <Link href="/alg/3x3/zbls">ZBLS</Link> case to insert the pair and orient the LL edges,
              then a <Link href="/alg/3x3/zbll">ZBLL</Link> case to finish. All routes = 306 × 494 =
              151,164, whichever algorithm table you use
              (<Link href="/math/lsll">why a third AUF quotient does not work →</Link>); listed here
              are 302 × 494 = 149,188 — the missing four are the O family's ZBLS configurations,
              where the pair is already in the slot and the first look is either absent or edge
              orientation only, leaving nothing but a last layer.</>}
          />
        ) : (
          <T
            zh={<>最后一槽 + 顶层一步解(Last Slot and Last Layer)。不计首尾 AUF,全部
              583,284 个<Link href="/math/lsll">看推导 →</Link>;这里列 579,368 个 ——
              去掉 O 类,那一类对子已经归位且朝向正确,剩下的纯粹是顶层,3,916 个局面
              正是 <Link href="/alg/3x3/1lll">1LLL</Link> 那 3,916 个。其余按槽对构型分 41 个大类,
              大类命名沿用 ZBLS 公式集。最优解与 MCC 推荐公式由后台管道逐步回填。</>}
            en={<>Solve the last slot and last layer in one look. Ignoring pre/post AUF, there are
              583,284 cases (<Link href="/math/lsll">derivation →</Link>); 579,368 are listed here —
              the O family is left out because its pair is already solved and oriented, so nothing
              but the last layer remains: its 3,916 cases are exactly the 3,916 of{' '}
              <Link href="/alg/3x3/1lll">1LLL</Link>. The rest form 41 families by pair
              configuration, named after the ZBLS set. Optimal and MCC-ranked algorithms are being
              backfilled by the offline pipeline.</>}
          />
        )}
      </p>

      <div className="lsll-locate">
        <SearchInput
          className="lsll-locate-field"
          inputClassName="lsll-locate-input"
          value={query}
          onChange={setQuery}
          debounceMs={300}
          placeholder={tr({ zh: '粘贴打乱定位 case,如 R U R\' U\'', en: "Paste a scramble, e.g. R U R' U'" })}
          spellCheck={false}
        />
      </div>
      {result && !result.ok && (
        <div className="lsll-locate-error">
          {result.reason === 'bad-token' && <T zh={<>无法解析:{result.detail}(只支持 U R F D L B 面转)</>} en={<>Cannot parse: {result.detail} (face turns U R F D L B only)</>} />}
          {result.reason === 'not-lsll' && <T zh={<>不是 LSLL 状态,以下块未还原:{result.detail}(需十字 + 前三槽完成,FR 为最后槽)</>} en={<>This isn&apos;t an LSLL case. Unsolved pieces include {result.detail}. Solve the cross and the other three slots, leaving FR for last.</>} />}
          {result.reason === 'empty' && <T zh="请输入打乱" en="Enter a scramble" />}
        </div>
      )}
      {result?.ok && (
        <div className="lsll-locate-hit">
          <span>{tr({ zh: '命中大类', en: 'Family' })} {result.category.letter}</span>
          {twoLook && hitPhi && (
            <Link href={`/alg/lsll/${result.category.slug}?cls=3&z=${hitPhi}`} prefetch={false}>
              {tr({ zh: '这条路线的 ZBLS case →', en: 'Its ZBLS case →' })}
            </Link>
          )}
          <Link href={`/alg/lsll/case?k=${result.keyStr}`} prefetch={false}>
            {tr({ zh: '打开 case', en: 'Open case' })} #{result.keyStr}
          </Link>
        </div>
      )}

      {KIND_ORDER.map((kind) => (
        <section key={kind}>
          <h2 className="lsll-kind-title">
            {tr(KIND_LABELS[kind])}
            <span className="lsll-kind-count">{groups.get(kind)!.length} {tr({ zh: '类', en: 'families' })}</span>
          </h2>
          <div className="alg-bento">
            {groups.get(kind)!.map((cat: (typeof LISTED_CATEGORIES)[number]) => (
              <AlgCard
                key={cat.slug}
                href={`/alg/lsll/${cat.slug}${suffix}`}
                prefetch={false}
                thumb={<FaceletsCube fd={categoryCardFacelets(cat.slug)} size={96} alt={cat.letter} />}
                title={cat.letter}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
