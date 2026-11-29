'use client';

import { ArrowRight, Bluetooth, Boxes, GitBranch, Layers3, Search, Video } from 'lucide-react';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import DevTopbar from '../_shared/DevTopbar';
import './algorithms_landing.css';

const GROUPS = [
  {
    id: 'solving',
    title: { zh: '魔方求解', en: 'Cube solving' },
    topics: [
      {
        slug: 'ida-star', icon: Search,
        title: { zh: 'IDA* 与剪枝表', en: 'IDA* and pruning tables' },
        description: { zh: '逐层提高搜索深度，用剪枝表提前排除走不通的分支。', en: 'Increase the search depth step by step and use pruning tables to rule out unpromising branches.' },
        terms: ['IDA*', 'BFS'],
      },
      {
        slug: 'kociemba', icon: GitBranch,
        title: { zh: 'Kociemba 二阶段算法', en: 'Kociemba’s two-phase algorithm' },
        description: { zh: '先把魔方带入一个子群，再用较少的转动类型完成复原。', en: 'Move the cube into a subgroup, then finish the solve using a smaller set of allowed turns.' },
        terms: ['G1', 'CO / EO / UD slice'],
      },
      {
        slug: 'min2phase', icon: Boxes,
        title: { zh: 'min2phase', en: 'min2phase' },
        description: { zh: '利用对称性压缩状态，并在第一阶段提前剪枝，加速 Kociemba 搜索。', en: 'Speed up Kociemba search by exploiting symmetry and pruning earlier in the first phase.' },
        terms: ['Java', 'Symmetry'],
      },
      {
        slug: 'cfop-std-solver', icon: Layers3,
        title: { zh: 'CFOP 多阶段求解器', en: 'CFOP multi-stage solver' },
        description: { zh: '按阶段寻找最少步解，并让四个 F2L 槽位共用剪枝表。', en: 'Find shortest solutions for individual CFOP stages and reuse a pruning table across the four F2L slots.' },
        terms: ['Cross', 'XCross', 'F2L'],
      },
    ],
  },
  {
    id: 'product',
    title: { zh: '智能魔方与视频', en: 'Smart cubes and video' },
    topics: [
      {
        slug: 'gan-ble', icon: Bluetooth,
        title: { zh: 'GAN 蓝牙协议与 AES', en: 'GAN Bluetooth and AES' },
        description: { zh: '了解浏览器如何把智能魔方发来的加密蓝牙消息还原成转动记录。', en: 'See how the browser reads encrypted Bluetooth messages from a smart cube and turns them into a move log.' },
        terms: ['BLE', 'AES-128'],
      },
      {
        slug: 'webcodecs', icon: Video,
        title: { zh: 'WebCodecs 帧级视频', en: 'Frame-accurate video with WebCodecs' },
        description: { zh: '在浏览器中按帧解码和导出视频，用于数帧和复盘。', en: 'Decode and export video frame by frame in the browser for frame counting and reconstruction.' },
        terms: ['VideoDecoder', 'VideoEncoder'],
      },
    ],
  },
] as const;

export default function AlgorithmsLandingPage() {
  const t = useT();

  return (
    <main className="algos-landing dev-width">
      <DevTopbar />
      <header className="algos-landing-head">
        <h1 className="dev-page-title">{t('算法导览', 'Algorithms')}</h1>
        <p>{t('CubeRoot 怎样求解魔方、读取智能魔方的转动，以及处理逐帧视频。', 'How CubeRoot solves cubes, reads smart-cube moves, and processes video frame by frame.')}</p>
      </header>
      {GROUPS.map(group => (
        <section key={group.id} className="algos-group" aria-labelledby={`algos-${group.id}`}>
          <h2 id={`algos-${group.id}`}>{tr(group.title)}</h2>
          <ul className="algos-grid">
            {group.topics.map(topic => (
              <li key={topic.slug}>
                <AppLink href={`/dev/algorithms/${topic.slug}`} className="algos-topic" prefetch={false}>
                  <span className="algos-topic-icon"><topic.icon size={22} aria-hidden="true" /></span>
                  <div>
                    <h3>{tr(topic.title)}</h3>
                    <p>{tr(topic.description)}</p>
                    <div className="algos-topic-terms">{topic.terms.map(term => <code key={term}>{term}</code>)}</div>
                  </div>
                  <ArrowRight className="algos-topic-arrow" size={17} aria-hidden="true" />
                </AppLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
