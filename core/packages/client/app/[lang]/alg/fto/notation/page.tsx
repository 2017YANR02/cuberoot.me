'use client';

import PageHeading from '@/components/PageHeading';
import Link from '@/components/AppLink';
import MoveNotationDemo, { type MoveNotationOption } from '@/components/MoveNotationDemo/MoveNotationDemo';
import { useT } from '@/hooks/useT';
import { toEif } from '@/lib/fto-cif';
import {
  FTO_FACE_MOVES,
  FTO_FACE_ROOTS,
  FTO_MACRO_MOVES,
  FTO_ROTATION_MOVES,
  FTO_FACE_ROTATION_ROOTS,
  FTO_SLICE_MOVES,
  FTO_SLICE_ROOTS,
  FTO_VERTEX_ROTATION_ROOTS,
  FTO_WIDE_MOVES,
  FTO_WIDE_ROOTS,
} from '@/lib/move-notation-catalog';
import '../../alg.css';
import '@/components/NotationGuide/notation-guide.css';

export default function FtoNotationPage() {
  const t = useT();
  const options: MoveNotationOption[] = [
    ...FTO_FACE_MOVES.map(move => ({ move, caption: t('单面', 'Face') })),
    ...FTO_WIDE_MOVES.map(move => ({ move, caption: t('宽层', 'Wide') })),
    ...FTO_SLICE_MOVES.map(move => ({ move, caption: t('中层', 'Slice') })),
    ...FTO_ROTATION_MOVES.map(move => ({ move, caption: t('转体', 'Rotation') })),
    ...FTO_MACRO_MOVES.map(move => ({ move, caption: t('组合记号', 'Macro') })),
  ];

  return (
    <main className="alg-root alg-notation-page">
      <div className="alg-notation-shell alg-fto-notation-shell">
        <header className="alg-notation-hero">
          <PageHeading backHref="/alg/fto">{t('FTO 转动记号', 'FTO move notation')}</PageHeading>
          <Link href="/alg/fto" className="alg-notation-reference" prefetch={false}>
            <span aria-hidden="true">←</span> <span className="sr-only">{t('返回 FTO 公式库', 'Back to FTO algorithms')}</span>
          </Link>
        </header>

        <p className="alg-fto-notation-intro">
          {t(
            '这里使用 LowCubes 的 EIF 记号。点击任意记号即可从还原状态播放真实分层动画，也可以拖动画面查看另一侧。',
            'This guide uses LowCubes EIF notation. Select any move to play its real layer animation from solved, and drag the puzzle to inspect another side.',
          )}
        </p>

        <section className="alg-notation-demo-section" aria-label={t('FTO 记号动画', 'FTO notation animation')}>
          <MoveNotationDemo puzzle="fto" moves={options} variant="compact" />
        </section>

        <div className="alg-fto-notation-rules">
          <section className="alg-fto-macro-rule" aria-labelledby="fto-grip-title">
            <h2 id="fto-grip-title">{t('从原表的 CIF 换到本站 EIF', 'From the CIF sheets to EIF')}</h2>
            <p>{t(
              '原表用 CIF，拿一个角朝向自己。本站用 EIF，拿一条棱朝向自己。以 TCP 图为例，CIF 的黄顶蓝前，在播放器中对应黄色 F 面和蓝色 D 面。下面每组左边为 CIF，右边为 EIF。',
              'The sheets use CIF (corner in front). The player uses EIF (edge in front). In the TCP diagrams, yellow U and blue F in CIF become yellow F and blue D in EIF. Each pair reads CIF to EIF.',
            )}</p>
            <div className="alg-fto-notation-codes">
              {['U', 'F', 'R', 'L', 'B', 'D', 'BL', 'BR'].map(face => <code key={face}>{face} → {toEif(face)}</code>)}
            </div>
            <p>{t(
              "原表的小写 r 等同 Rw。{M,N} 表示把当前 M 面转到新 U、N 面转到新 F，后面的字母按新拿法读。原表 Uo 对应本站 Fo。试原式时，在公式详情下方选择 CIF。",
              'A lowercase r on a sheet means Rw. In {M,N}, make the current M the new U and N the new F. Read subsequent moves in that grip. CIF Uo maps to EIF Fo. Choose CIF in the checker to try a printed algorithm.',
            )}</p>
          </section>

          <section aria-labelledby="fto-suffix-title">
            <h2 id="fto-suffix-title">{t('方向和后缀', 'Direction and suffixes')}</h2>
            <p>{t(
              '不加后缀表示从该面正对着看顺时针转 120°；撇号表示反向转。面层、宽层和中层的 2 表示连续转两次 120°。',
              'No suffix means a 120° clockwise turn as viewed straight at that face; a prime reverses it. On face, wide and slice moves, 2 means two successive 120° turns.',
            )}</p>
            <div className="alg-fto-notation-codes"><code>U</code><code>U&apos;</code><code>U2</code></div>
          </section>

          <section aria-labelledby="fto-face-title">
            <h2 id="fto-face-title">{t('单面转动', 'Face turns')}</h2>
            <p>{t(
              'U、F、R、L、D、Bl、Br、B 分别转动一个三角面。Bl 和 Br 是左后面与右后面。',
              'U, F, R, L, D, Bl, Br and B turn one triangular face. Bl and Br are the back-left and back-right faces.',
            )}</p>
            <div className="alg-fto-notation-codes">{FTO_FACE_ROOTS.map(move => <code key={move}>{move}</code>)}</div>
          </section>

          <section aria-labelledby="fto-wide-title">
            <h2 id="fto-wide-title">{t('宽层和中层', 'Wide and slice turns')}</h2>
            <p>{t(
              'w 表示该面连同相邻中层一起转；s 表示只转对应的中层。它们是同时转动的层，不是为了画图临时拼出来的多步。',
              'w turns the face and its adjacent middle layer together; s turns only the corresponding middle layer. These are simultaneous layers, not a visual approximation made from separate moves.',
            )}</p>
            <div className="alg-fto-notation-codes">{[...FTO_WIDE_ROOTS, ...FTO_SLICE_ROOTS].map(move => <code key={move}>{move}</code>)}</div>
          </section>

          <section aria-labelledby="fto-rotation-title">
            <h2 id="fto-rotation-title">{t('整体转体', 'Whole-puzzle rotations')}</h2>
            <p>{t(
              'Uo、Fo、Ro、Lo 围绕对应面的轴转 120°。Rt、Lt、Ft 围绕对应顶点的轴转 90°，撇号反向，2 表示 180°。',
              'Uo, Fo, Ro and Lo rotate 120° around the corresponding face axis. Rt, Lt and Ft rotate 90° around the corresponding vertex axis; a prime reverses it and 2 means 180°.',
            )}</p>
            <div className="alg-fto-notation-codes">{[...FTO_FACE_ROTATION_ROOTS, ...FTO_VERTEX_ROTATION_ROOTS].map(move => <code key={move}>{move}</code>)}</div>
          </section>

          <section className="alg-fto-macro-rule" aria-labelledby="fto-macro-title">
            <h2 id="fto-macro-title">{t('组合记号', 'Macros')}</h2>
            <p>{t(
              "原表用 S 表示 R' L R L'，用 H 表示 R B' R' B。下方是它们在本站 EIF 起手下的等效做法。",
              "In CIF, S means R' L R L' and H means R B' R' B. Below are the equivalent turns from the website's EIF grip.",
            )}</p>
            <dl className="alg-fto-macro-list">
              {['S', "S'", 'H', "H'"].map(macro => <div key={macro}>
                <dt><code>{macro}</code></dt><dd><code>{toEif(macro)}</code></dd>
              </div>)}
            </dl>
          </section>
        </div>
        <footer className="alg-fto-notation-intro">
          {t('记号对照取自《一图流速通FTO-符号体系2.0》。组合记号取自《一图流速通FTO-1LP-4.0》。本站 EIF 记号依据 ', 'Grip conversions follow 一图流速通FTO-符号体系2.0. Macros follow 一图流速通FTO-1LP-4.0. EIF notation follows ')}
          <a href="https://www.lowcubes.com/fto" target="_blank" rel="noreferrer">LowCubes / Raul Low</a>
        </footer>
      </div>
    </main>
  );
}
