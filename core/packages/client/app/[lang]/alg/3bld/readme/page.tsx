'use client';

// 盲拧训练说明 (3BLD Guide) — bilingual static intro / doc page.
// Faithful port of spooncuber readme.html: the 10 module descriptions + the
// public-beta note + author credit + performance note + acknowledgements.
// Personal contact numbers (QQ 群/作者 QQ) and external mirror domains from the
// upstream are intentionally omitted — this page is about the tool only.

import { TRACE_AND_SOLVE, PARITY_AND_TWIST } from '@cuberoot/shared/bld/training-labels';
import PageHeading from '@/components/PageHeading';
import type { JSX } from 'react';
import Link from '@/components/AppLink';
import { useTranslation } from 'react-i18next';
import {
  Info,
  ScanLine,
  Square,
  Boxes,
  RotateCw,
  RotateCcw,
  Move,
  Repeat2,
  GitCompareArrows,
  SplitSquareVertical,
  Gauge,
} from '@app-foundation/icons/lucide';
import '../3bld.css';
import { tr, T } from '@/i18n/tr';

interface ModuleDoc {
  n: number;
  href: string | null;
  icon: JSX.Element;
  titleZh: string;
  titleEn: string;
  bodyZh: JSX.Element;
  bodyEn: JSX.Element;
}

export default function BldGuidePage(): JSX.Element {
  const { i18n } = useTranslation();
  const isZh = i18n.language.startsWith('zh');

  const modules: ModuleDoc[] = [
    {
      n: 1,
      href: '/alg/3bld/helper',
      icon: <ScanLine size={16} />,
      titleZh: TRACE_AND_SOLVE.zh,
      titleEn: TRACE_AND_SOLVE.en,
      bodyZh: (
        <>
          <p>
            两项核心功能:输入打乱,输出盲拧编码;输入盲拧编码,输出魔方状态(带 3D 魔方显示)。
          </p>
          <p>
            主要为了解决初学者编码容易编错的问题,提供一个通用性更好的读码工具。还原功能相当于一位「不会做错公式的老师」:可以尝试不同的编码方法,如果 3D 魔方最终被还原,说明编码正确;编码不熟时可借此确认是否有问题。复盘或遇到卡点时,也可以每做一条公式就同步输入还原编码,核对 3D 魔方状态是否一致,从而快速定位问题。
          </p>
          <p>
            默认缓冲为棱 A(UF)、角 J(UFR)。修改缓冲块时需要相应调整借位位置,借位位置不能与缓冲位置重复。保持色相的借位法按所学教程选择即可(固定借位 / 跳编法),初学者可不选。
          </p>
        </>
      ),
      bodyEn: (
        <>
          <p>
            Enter a scramble to trace the edge and corner cycles. Enter your own memo to see how each step changes the 3D cube.
          </p>
          <p>
            Check your memo by following the solve on the 3D cube. If you get stuck, enter one letter pair at a time and compare the cube with yours to find the first difference.
          </p>
          <p>
            The default buffers are A (UF) for edges and J (UFR) for corners. If you change a buffer, remove the new buffer piece from the cycle break order. You can preserve orientation at cycle breaks or leave the first return letter until the end. Beginners can leave both options off.
          </p>
        </>
      )
    },
    {
      n: 2,
      href: '/alg/3bld/edge',
      icon: <Square size={16} />,
      titleZh: '棱块公式训练',
      titleEn: 'Edge Algorithm Trainer',
      bodyZh: (
        <>
          <p>
            输入想练习的公式,输出贴近实战的打乱,并尽快遍历所有输入公式。两种模式:
          </p>
          <ul>
            <li>
              <b>精准生成模式:</b>从输入公式中优先选取出现次数较少的,构造状态并求解出打乱(生成的打乱没有小循环)。当所有输入公式都至少出现一次,即停止生成并输出打乱与信息。
            </li>
            <li>
              <b>随机生成模式:</b>随机生成打乱并读码,从中挑选包含较多目标公式的。每次点击随机生成 1 万条,最终输出命中训练公式数量排名靠前的 100 条。
            </li>
          </ul>
        </>
      ),
      bodyEn: (
        <>
          <p>
            Enter the letter pairs you want to practise. The trainer generates scrambles that include those pairs.
          </p>
          <ul>
            <li>
              <b>Targeted mode</b> prioritises the least frequent pairs and builds scrambles with no cycle breaks. Once every target pair has appeared at least once, you get the scrambles and a summary.
            </li>
            <li>
              <b>Random mode</b> traces 10,000 random scrambles and returns the 100 with the most matches for your target pairs.
            </li>
          </ul>
        </>
      )
    },
    {
      n: 3,
      href: '/alg/3bld/corner',
      icon: <Boxes size={16} />,
      titleZh: '角块公式训练',
      titleEn: 'Corner Algorithm Trainer',
      bodyZh: <p>功能与棱块公式训练相同,针对角块公式。</p>,
      bodyEn: <p>Same as the edge algorithm trainer, for corner algs.</p>
    },
    {
      n: 4,
      href: '/alg/3bld/twist',
      icon: <RotateCw size={16} />,
      titleZh: '翻角公式训练',
      titleEn: 'Corner Twist Trainer',
      bodyZh: (
        <>
          <p>无奇偶。角块会出现缓冲块之外的两个翻角。</p>
          <p>可选择「缓冲外二角翻」与「带缓冲三角翻」,并可自定义两个翻角的出现位置组合。</p>
        </>
      ),
      bodyEn: (
        <>
          <p>No parity. Two twisted corners appear, excluding the buffer.</p>
          <p>
            You can choose between a two-corner twist (excluding the buffer) and a three-corner twist (including the buffer), and customize which two positions the twists land on.
          </p>
        </>
      )
    },
    {
      n: 5,
      href: '/alg/3bld/flip',
      icon: <RotateCcw size={16} />,
      titleZh: '翻棱公式训练',
      titleEn: 'Edge Flip Trainer',
      bodyZh: <p>功能与翻角公式训练相同,针对翻棱。</p>,
      bodyEn: <p>Same as the corner twist trainer, for flipped edges.</p>
    },
    {
      n: 6,
      href: '/alg/3bld/edge-float',
      icon: <Move size={16} />,
      titleZh: '棱块浮动训练',
      titleEn: 'Edge Float Trainer',
      bodyZh: (
        <>
          <p>
            <b>【浮动顺序】</b>目前支持输入两个字母,第一位为主缓冲编码,第二位为副缓冲编码。脚本从副缓冲公式中优先选取出现次数较少的,直到所有副缓冲公式都至少出现一次,才停止生成并输出打乱与信息。
          </p>
          <p>
            <b>【排除位置】</b>为不会被打乱的棱块位置。例如已掌握 4 个缓冲、顺序为 AEGC,现在想练第三、第四缓冲:在【排除位置】填 AE,在【浮动顺序】填 GC 即可。
          </p>
          <p>
            如果【浮动顺序】留空,生成的打乱会将【排除位置】上的棱块复原,其余位置完全随机,且不控制公式出现次数(排除模式)。
          </p>
        </>
      ),
      bodyEn: (
        <>
          <p>
            <b>Float order</b> takes two letters. The first identifies your main buffer and the second your floating buffer. The trainer prioritises the least frequent algorithms for the floating buffer and returns the scrambles and a summary once each algorithm has appeared.
          </p>
          <p>
            In <b>Positions to exclude</b>, enter the letters for the edges you want to keep solved. If your buffer order is AEGC and you want to drill the last two buffers, enter AE here and GC in Float order.
          </p>
          <p>
            Leave Float order blank to keep the excluded edges solved and scramble the remaining edges at random. In this mode, the trainer does not balance how often each algorithm appears.
          </p>
        </>
      )
    },
    {
      n: 7,
      href: '/alg/3bld/corner-float',
      icon: <Move size={16} />,
      titleZh: '角块浮动训练',
      titleEn: 'Corner Float Trainer',
      bodyZh: <p>功能与棱块浮动训练相同,针对角块。</p>,
      bodyEn: <p>Same as the edge float trainer, for corners.</p>
    },
    {
      n: 8,
      href: '/alg/3bld/2c2c',
      icon: <GitCompareArrows size={16} />,
      titleZh: '2C2C 训练',
      titleEn: '2C2C Trainer',
      bodyZh: (
        <>
          <p>
            2C2C 指四个角块二二互换的情况。脚本会从输入编码生成「缓冲与输入编码交换,另外任意两块互换」的全部情况。
          </p>
          <p>
            不勾选「是否带翻」时,每个编码生成不带色向的 <b>45</b> 条公式(如角 JG 互换、RX 互换);勾选「是否带翻」时,每个编码生成全部 <b>135</b> 条公式。
          </p>
          <p>勾选「是否排除顶层」可保证互换的两个角块出现在底层。</p>
        </>
      ),
      bodyEn: (
        <>
          <p>
            In 2C2C, two pairs of corners swap. Each letter you select identifies a corner that swaps with the buffer. The trainer generates every possible swap of two other corners.
          </p>
          <p>
            With twists off, each letter gives <b>45</b> cases without twists (for example, J swaps with G and R with X). With twists on, you get all <b>135</b> cases.
          </p>
          <p>Checking &ldquo;exclude top layer&rdquo; forces both swapped corners to land on the bottom layer.</p>
        </>
      )
    },
    {
      n: 9,
      href: '/alg/3bld/ltct',
      icon: <Repeat2 size={16} />,
      titleZh: PARITY_AND_TWIST.zh,
      titleEn: PARITY_AND_TWIST.en,
      bodyZh: (
        <>
          <p>
            至少输入 5 组编码，每行两个字母。第一个字母是奇偶码，第二个字母是翻色码。训练器会为每组编码生成一条随机打乱。
          </p>
          <p>
            「打乱棱块」控制棱块是否被打乱,不勾选则棱块状态为 UF-UR 互换;「打乱其他角块」控制角块状态,不勾选则角块直接处于可使用奇偶带翻的状态。
          </p>
        </>
      ),
      bodyEn: (
        <>
          <p>
            Enter at least five letter pairs, one per line. The first letter specifies the parity case and the second specifies the twist. The trainer generates one random scramble for each pair.
          </p>
          <p>
            &ldquo;Scramble edges&rdquo; controls whether edges get scrambled — off leaves edges in a UF-UR swap. &ldquo;Scramble other corners&rdquo; controls corner state — off puts corners directly into a usable parity-twist state.
          </p>
        </>
      )
    },
    {
      n: 10,
      href: '/alg/3bld/parity',
      icon: <SplitSquareVertical size={16} />,
      titleZh: '奇偶训练',
      titleEn: 'Parity Trainer',
      bodyZh: (
        <>
          <p>
            至少输入 5 组编码，每行两个字母。第一个字母代表棱块，第二个字母代表角块。训练器会为每组编码生成一条随机打乱。
          </p>
          <p>
            「打乱其他棱块」控制棱块状态,不勾选则为缓冲和输入码互换;「打乱其他角块」控制角块状态,不勾选则为缓冲和输入码互换。
          </p>
        </>
      ),
      bodyEn: (
        <>
          <p>
            Enter at least five letter pairs, one per line. The first letter identifies the edge and the second identifies the corner. The trainer generates one random scramble for each pair.
          </p>
          <p>
            Turn off &ldquo;Scramble other edges&rdquo; to swap only the edge buffer and its target. Turn off &ldquo;Scramble other corners&rdquo; to do the same for the corner buffer and its target.
          </p>
        </>
      )
    },
  ];

  return (
    <div className="bld-trainer-root">
      <div className="bld-topbar">
        <PageHeading backHref="/alg/3bld">{tr({ zh: '盲拧训练说明', en: '3BLD Guide'
        })}</PageHeading>
      </div>

      {/* ── intro / public-beta note ── */}
      <p className="bld-input-summary" style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
        <Info size={16} style={{ flex: '0 0 auto', marginTop: 2 }} />
        <span>
          {tr({ zh: '盲拧训练器生成贴近实战的打乱，覆盖指定的训练情况。可以练习棱块和角块公式，也可以用读码还原助手检查编码。', en: 'The 3BLD trainer generates realistic scrambles for the cases you choose. Practise edge and corner algorithms or check your memo with Trace & Solve.'
        })}
        </span>
      </p>

      <ul className="bld-guide-notes">
        <li>
          {tr({ zh: '打乱和还原使用相同的起始朝向。', en: 'Use the same starting orientation for the scramble and the solve.'
        })}
        </li>
        <li>
          {tr({ zh: '编码采用彳亍编码(后续会支持自定义编码)。', en: 'Lettering uses the Chìchù scheme (custom schemes are planned).'
        })}
        </li>
        <li>
          {tr({ zh: '暂不写入 cookie,输入的内容请自行保存。', en: 'No cookies are set yet — save your inputs yourself.'
        })}
        </li>
        <li>
          {tr({ zh: '目前为公测第一版,功能与文案仍在调整中。', en: 'This is the first public-beta release; features and wording are still evolving.'
        })}
        </li>
      </ul>

      {/* ── per-module sections ── */}
      {modules.map((m) => (
        <section key={m.n} className="bld-guide-section">
          <h2 className="bld-guide-heading">
            <span className="bld-guide-num">{m.n}</span>
            <span className="bld-guide-icon">{m.icon}</span>
            {m.href ? (
              <Link href={m.href} className="bld-guide-title-link">
                {(isZh ? m.titleZh : m.titleEn)}
              </Link>
            ) : (
              <span>{(isZh ? m.titleZh : m.titleEn)}</span>
            )}
          </h2>
          <div className="bld-guide-body">{(isZh ? m.bodyZh : m.bodyEn)}</div>
        </section>
      ))}

      {/* ── performance note ── */}
      <section className="bld-guide-section">
        <h2 className="bld-guide-heading">
          <span className="bld-guide-icon">
            <Gauge size={16} />
          </span>
          <span>{tr({ zh: '计算性能', en: 'Performance'
        })}</span>
        </h2>
        <div className="bld-guide-body">
          <p>
            {tr({ zh: '所有计算都在你的设备本地完成,速度因此取决于设备性能。在一台桌面级 CPU 上各项操作基本可在 2 秒内完成(目前最慢的是带奇偶的棱块浮动生成)。如遇页面异常卡顿,可向作者反馈。', en: 'All computation runs locally on your device, so speed depends on your hardware. On a desktop-class CPU each operation finishes within about 2 seconds (the slowest today is float-edge generation with parity). If a page hangs abnormally, let the author know.'
            })}
          </p>
        </div>
      </section>

      {/* ── credits / acknowledgements ── */}
      <section className="bld-guide-section bld-guide-credits">
        <h2 className="bld-guide-heading">
          <span>{tr({ zh: '致谢', en: 'Acknowledgements'
        })}</span>
        </h2>
        <div className="bld-guide-body">
          <p>
            {<T zh={<>
                                                                                                        盲拧训练器由 <b>勺子(乔智 / Zhi Qiao)</b> 开发,以 GPL-3.0 协议开源。本站为移植整合版本,引擎与玩法忠实于原作。
                                                                                                      </>} en={<>
                                                                                                                                          The 3BLD trainer was created by <b>Spoon (Zhi Qiao)</b> and open-sourced under GPL-3.0. This site is a ported / integrated build that stays faithful to the original engine and behaviour.
                                                                                                                                        </>} />}
          </p>
        </div>
      </section>
    </div>
  );
}
