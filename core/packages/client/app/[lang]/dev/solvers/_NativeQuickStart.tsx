'use client';

import MoreToggle from '@/components/MoreToggle';
import { useState } from 'react';
import { CopySuccessIcon } from '@/components/CopySuccessIcon';
import { Copy, Terminal } from '@app-foundation/icons/lucide';
import { useCopy } from '@/hooks/useCopy';
import { useT } from '@/hooks/useT';

const tiers = ['32M', '128M', '256M', '512M', '1G', '2G', '4G', '8G', '16G'];
const executable = './target/init-cli/release/cube48opt-research';

export default function NativeQuickStart() {
  const t = useT();
  const [variant, setVariant] = useState(6);
  const { copy, copied } = useCopy();
  const commands = `git clone https://github.com/2017YANR02/cuberoot.me.git
cd cuberoot.me/solver/experiments/cube48opt-rust
cargo build --release --target-dir target/init-cli
${executable} init --memory ${tiers[variant - 1]}`;
  const table = variant === 1 ? 'h48prun01.dat' : `h48prun31h${variant}.dat`;
  const solve = `CUBEOPT_VARIANT=${variant} ${executable} solve \\
  ../../tables/cubeopt/opt${variant}/small-memory.bin \\
  ../../tables/cubeopt/opt${variant}/${table} 8 20 0`;

  return <section className="solv-section solv-start" id="native-init" aria-labelledby="native-init-title">
    <header className="solv-sec-head">
      <Terminal size={16} aria-hidden="true" />
      <h2 id="native-init-title">{t('原生求解器建表', 'Build native solver tables')}</h2>
    </header>
    <ol className="solv-start-steps">
      <li>
        <h3>{t('准备环境', 'Set up your environment')}</h3>
        <p>{t('本地建表需要 Git、Rust 和 Node.js 24 或更高版本。', 'Local table generation requires Git, Rust and Node.js 24 or later.')}{' '}
          <a href="https://rustup.rs/" target="_blank" rel="noreferrer">{t('安装 Rust', 'Install Rust')}</a>{' '}
          <a href="https://nodejs.org/en/download" target="_blank" rel="noreferrer">{t('安装 Node.js', 'Install Node.js')}</a>
        </p>
      </li>
      <li>
        <h3>{t('选择容量并建表', 'Choose a table size and build')}</h3>
        <div className="solv-start-controls">
          <label>{t('表档位', 'Table size')}{' '}
            <select className="solv-start-tier" value={variant} onChange={event => setVariant(Number(event.target.value))}>
              {tiers.map((tier, index) => <option key={tier} value={index + 1}>Opt{index + 1}&ensp;{tier}</option>)}
            </select>
          </label>
          <button type="button" className="solv-start-copy" onClick={() => copy(commands)}>
            {copied ? <CopySuccessIcon size={15} /> : <Copy size={15} aria-hidden="true" />}
            {copied ? t('已复制', 'Copied') : t('复制命令', 'Copy commands')}
          </button>
        </div>
        <pre tabIndex={0} aria-label={t('下载、编译和建表命令', 'Clone, build and initialize commands')}><code>{commands}</code></pre>
        <p>{t('已有仓库可跳过 git clone。编译后，在同一目录运行最后一行即可重新建表。', 'Skip git clone if you have the repository. After compiling, rerun the last line from the same directory to initialize again.')}</p>
        <p>{t('运行所需内存高于表容量。32G 的 Opt10 需单独建表。', 'Allow memory beyond the table size. The 32G Opt10 table has a separate build process.')}</p>
      </li>
      <li>
        <h3>{t('复用或迁移', 'Reuse or move the tables')}</h3>
        <p>{t('输出目录：', 'Output directory:')}{' '}<code>solver/tables/cubeopt/opt{variant}/</code></p>
        <p>{t('重复建表会校验并复用完整文件。迁移到另一台电脑时，复制整个目录。', 'Initialization verifies and reuses complete tables. To move them to another computer, copy the entire directory.')}</p>
        <details>
          <MoreToggle as="summary">{t('Linux：建表后的求解示例', 'Linux: solve after initialization')}</MoreToggle>
          <p>{t('仍在上面的求解器目录执行，随后按“标识、Tab、打乱”输入，每行一条。', 'Run from the same solver directory, then enter an ID, a Tab and a scramble, one per line.')}</p>
          <pre tabIndex={0} aria-label={t('Linux 求解命令', 'Linux solve command')}><code>{solve}</code></pre>
        </details>
      </li>
    </ol>
    <p>{t('macOS 建表会自动经过资源守卫；资源不足或已有保护停止记录时会明确报错。', 'On macOS, initialization runs through the resource guard and reports insufficient resources or an existing protection stop.')}{' '}
      <a href="https://github.com/2017YANR02/cuberoot.me/blob/main/solver/experiments/cube48opt-rust/README.md" target="_blank" rel="noreferrer">{t('完整说明', 'Full instructions')}</a>
    </p>
  </section>;
}
