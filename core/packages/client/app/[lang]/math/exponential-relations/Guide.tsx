'use client';

import { useState } from 'react';
import { useT } from '@/hooks/useT';
import { TeXBlock } from '@/components/math/Tex';

function values(x: number, height: number) {
  let value = 1;
  return Array.from({ length: height }, () => (value = x ** value));
}

function root(height: number) {
  let lo = 1, hi = 2;
  for (let i = 0; i < 52; i++) {
    const x = (lo + hi) / 2;
    if (values(x, height)[height - 1] < 2) lo = x;
    else hi = x;
  }
  return (lo + hi) / 2;
}

const muted = { color: 'var(--muted-foreground)' };
const link = { color: 'var(--accent)', textDecoration: 'underline', textUnderlineOffset: '0.2em' };
const row = { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '4px 16px' } as const;

function Tower() {
  const t = useT();
  const [height, setHeight] = useState(3);
  const [trial, setTrial] = useState<number | null>(null);
  const base = root(height);
  const x = trial ?? base;
  const steps = values(x, height);
  const scale = 290 / Math.max(1.1, steps[height - 1] - 1);
  const end = 34 + height * 32;
  return <figure style={{ margin: '24px 0 32px', paddingBlock: 16, borderBlock: '1px solid var(--border-default)' }}>
    <div style={{ ...row, justifyContent: 'space-between' }}>
      <label style={row}>{t('幂塔高度', 'Height')}
        <select value={height} onChange={event => { setHeight(Number(event.target.value)); setTrial(null); }}
          style={{ color: 'inherit', background: 'var(--muted)', border: 0, borderRadius: 12, minHeight: 44, paddingInline: 12 }}>
          {[3, 4, 5, 6, 7].map(h => <option key={h} value={h}>{h}</option>)}
        </select>
      </label>
      <strong>{t('最小宽度', 'Minimum width')} {height - 1}</strong>
    </div>
    <div style={{ ...row, marginTop: 8 }}>
      <label htmlFor="tower-x" style={{ fontVariantNumeric: 'tabular-nums' }}>x ≈ {x.toFixed(10)}</label>
      <input id="tower-x" type="range" min="1" max="1.5" step="0.00001" value={x}
        aria-label={t('调整底数', 'Adjust the base')} style={{ flex: '1 1 120px', minWidth: 90, accentColor: 'var(--accent)', height: 44 }}
        onChange={event => setTrial(event.target.valueAsNumber)} />
      <button type="button" className="btn-secondary" style={{ minHeight: 44, paddingInline: 15, borderRadius: 999, background: 'var(--muted)', color: 'inherit' }}
        onClick={() => setTrial(null)}>{t('代回近似根', 'Use the root')}</button>
    </div>
    <svg role="img" aria-label={t('从底数开始逐层计算，与目标值 2 比较', 'Successive tower values against the target of 2')}
      viewBox={'0 0 460 ' + end} width="100%" style={{ maxWidth: 460, margin: '12px auto', display: 'block', fontVariantNumeric: 'tabular-nums' }}>
      <text x="52" y="16" textAnchor="middle" fill="currentColor">1</text>
      <text x={52 + scale} y="16" textAnchor="middle" fill="var(--accent)">2</text>
      <path d={'M52 24V' + end} stroke="var(--border-strong)" />
      <path d={'M' + (52 + scale) + ' 24V' + end} stroke="var(--accent)" strokeDasharray="3 4" />
      {steps.map((v, i) => <g key={i} transform={'translate(0,' + (44 + i * 32) + ')'}>
        <text x="4" y="5" fill="currentColor">P<tspan baselineShift="sub" fontSize="12">{i + 1}</tspan></text>
        <rect x="52" y="-5" width={(v - 1) * scale} height="10" rx="5" fill={i === height - 1 ? 'var(--accent)' : 'var(--muted-foreground)'} />
        <text x="455" y="5" textAnchor="end" fill="currentColor">{v.toFixed(7)}</text>
      </g>)}
    </svg>
    <figcaption style={muted}>{t('每行都用上一行的值作指数。虚线是目标值 2，最小宽度针对恰好等于 2 的解。', 'Each row uses the previous value as the exponent. The dashed line marks 2. The width refers to the exact solution at that target.')}</figcaption>
  </figure>;
}

export default function Guide({ title }: { title: string }) {
  const t = useT();
  return <section style={{ marginTop: 'clamp(24px, 5vw, 54px)', fontSize: '1.06rem', overflowWrap: 'anywhere' }}>
    <div style={{ ...row, ...muted, fontSize: '0.91rem' }}>
      <span>{t('研究稿 v1', 'Research draft v1')}</span><time dateTime="2026-12-26">2026-12-26</time>
      <a href="#paper" style={link}>{t('阅读英文全文', 'Read the paper')}</a>
    </div>
    <h1 style={{ fontSize: 'clamp(1.6rem, 8vw, 2.75rem)', lineHeight: 1.25, margin: '12px 0 20px', fontWeight: 650, textWrap: 'balance' }}>{title}</h1>
    <p>{t('把同一个正数写三次，从右向左做乘方，结果恰好是 2。这个数是多少？', 'Write the same positive number three times and evaluate the powers from the top down. The result is exactly 2. What is the number?')}</p>
    <TeXBlock withMathML src={String.raw`x^{\left(x^x\right)}=2,\qquad x\approx 1.4766843374`} />
    <p>{t('用二分法很快就能算出小数。要精确地表示这个数，能否把问题拆成许多小步，每一步只处理一个未知的指数参数？', 'Bisection gives the decimal quickly. Can we express the number exactly in a finite sequence of steps, each handling just one unknown exponential argument?')}</p>
    <p style={{ marginTop: 16 }}><strong>{t('在本文的模型中，至少要有一步同时处理两个，而且两个就够了。', 'In our model, at least one step must handle two arguments together, and two suffice.')}</strong>{t(' 对于任意高度 h ≥ 3，右端固定为 2 时，最小宽度恰好是 h − 1。这里数的是单步最多要同时处理几个指数参数。求近似值需要多少时间，是另一个问题。', ' For every height h ≥ 3 with target 2, the minimum width is exactly h − 1. Width measures the largest step in an exact construction. It says nothing about the runtime of a numerical approximation.')}</p>
    <p style={{ marginTop: 14 }}>{t('例如，解代数方程不占宽度。给定 a，求满足 t eᵗ = a 的 t，只涉及一个指数输入 t，宽度是 1。这一步可以重复任意有限次。', 'For example, solving a polynomial costs no width. Given a, solving t eᵗ = a uses one exponential input t and has width one. We may repeat such steps any finite number of times.')} <a href="#S2.Thmtheorem3" style={link}>{t('宽度的严格定义', 'Definition of width')}</a></p>
    <Tower />
    <h2 className="gt-sec-title" style={{ fontWeight: 650, fontSize: '1.45rem' }}>{t('为什么需要两个参数？', 'Why two arguments?')}</h2>
    <p>{t('令 u = ln x，v = x ln x。给原方程两边取自然对数，就可以把它改写成', 'Set u = ln x and v = x ln x. Taking the natural logarithm of the equation gives the system')}</p>
    <TeXBlock withMathML src={String.raw`u e^u=v,\qquad u e^v=\ln 2.`} />
    <p>{t('这说明两个参数够用。即便把 v 代回去，指数函数的输入仍有 u 和 u eᵘ 两种。真正的难点是排除所有可能的单参数解法，包括先求出很多别的数，再拿来当系数的办法。', 'This shows that two suffice. Substituting for v still leaves two exponential inputs, u and u eᵘ. The challenge is to rule out every one-argument construction, even one that first constructs many other numbers to use as coefficients.')}</p>
    <p style={{ marginTop: 14 }}>{t('证明给出了更强的结论。用所有能通过有限次单参数步骤得到的数作系数，也找不到一个非零的二元多项式，让 u 和 v 代入后等于零。因为 x = v/u，同样的结论也适用于 x 和 ln x。这就叫代数独立。', 'The proof gives more. Even with coefficients obtained by any finite sequence of one-argument steps, no nonzero polynomial in two variables vanishes at (u, v). Since x = v/u and v = xu, the same holds for x and ln x. This is algebraic independence.')}</p>
    <p style={{ marginTop: 14 }}>{t('右端的数很关键。把 2 换成 16，三层幂塔就有整数解 x = 2。一个关于函数的下界，不能直接保证每个具体数值都有同样的下界。', 'The target matters. At height three, changing 2 to 16 gives the integer solution x = 2. A lower bound for a function need not survive at a particular value.')}</p>
    <h2 style={{ fontWeight: 650, fontSize: '1.45rem', marginTop: 28 }}>{t('前人做到了哪一步？', 'What was known?')}</h2>
    <p>{t('Garycki 在 Schanuel 猜想的前提下，已排除了这个三层幂塔根的有限 Lambert W 表达式。他还证明了参数可变时的维数下界，并提出了固定代数参数的问题。本文给出右端为 2 时所有高度 h ≥ 3 的精确宽度，涉及该问题的一部分。', 'Assuming Schanuel’s conjecture, Garycki already ruled out a finite Lambert W expression for this root. He also proved a dimension bound for a variable parameter and asked about fixed algebraic values. The exact width for target 2 at every height h ≥ 3 addresses part of that question.')}</p>
    <div style={{ ...row, marginBlock: 12 }}>
      <a style={link} href="https://doi.org/10.5281/zenodo.24187676">{t('前人定理 6.4', 'Garycki, Theorem 6.4')}</a>
      <a style={link} href="https://doi.org/10.5281/zenodo.24153432">{t('公开问题 2', 'Open Problem 2')}</a>
      <a style={link} href="#S1.Thmtheorem2">{t('本文定理 1.2', 'Our Theorem 1.2')}</a>
      <a style={link} href="#S4.Thmtheorem3">{t('证明与推广', 'Proof and generalization')}</a>
    </div>
    <p style={{ ...muted, fontSize: '0.95rem' }}>{t('本研究稿和 Lean 证明由 AI 生成，尚未同行评审。证明采用 OpenAI 基于算术张量几何得到的指数差异定理作为显式前提。源码包中可查看 RealHeights.lean 和 HeightWidth.lean。', 'AI generated this draft and its Lean proofs. It has not been peer reviewed. The proofs take OpenAI’s exponential discrepancy theorem, derived using arithmetic tensor geometry, as an explicit hypothesis. See RealHeights.lean and HeightWidth.lean in the source archive.')}</p>
  </section>;
}
