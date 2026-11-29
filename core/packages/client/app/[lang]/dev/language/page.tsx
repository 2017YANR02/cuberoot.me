'use client';

import { Calculator, Database, ListOrdered } from 'lucide-react';
import { useT } from '@/hooks/useT';
import { tr } from '@/i18n/tr';
import { DevBrandMark, DevDirectory, DevDirectoryEntry, DevDirectoryGroup } from '../_shared/DevDirectory';
import { LANGUAGE_BRANDS } from './language-brands';
import './language-directory.css';

const LANGUAGES = [
  ['ts', 'TypeScript', '为 JavaScript 加上静态类型，理解类型推断与工程工具链。', 'Add static types to JavaScript and explore type inference and build tooling.'],
  ['rust', 'Rust', '用所有权、借用和生命周期管理内存。', 'Manage memory with ownership, borrowing, and lifetimes.'],
  ['go', 'Go', '用 goroutine 和 channel 组织并发服务。', 'Organize concurrent services with goroutines and channels.'],
  ['python', 'Python', '从动态类型与脚本编写，到科学计算和机器学习生态。', 'Explore dynamic typing, scripting, scientific computing, and machine learning.'],
  ['c', 'C', '从指针、内存布局与系统接口理解底层程序。', 'Understand low-level programs through pointers, memory layout, and system interfaces.'],
  ['cpp', 'C++', '用模板、RAII 和现代标准管理抽象与资源。', 'Manage abstractions and resources with templates, RAII, and modern C++ standards.'],
  ['zig', 'Zig', '显式分配内存、编译期执行与交叉编译。', 'Explore explicit allocation, compile-time execution, and cross-compilation.'],
  ['swift', 'Swift', '从值类型和协议，到 Apple 平台上的应用开发。', 'Go from value types and protocols to app development on Apple platforms.'],
  ['kotlin', 'Kotlin', '用空安全、协程与 JVM 互操作构建应用。', 'Build apps with null safety, coroutines, and JVM interoperability.'],
  ['java', 'Java', '从 JVM 和垃圾回收到虚拟线程。', 'Explore the JVM, garbage collection, and virtual threads.'],
  ['javascript', 'JavaScript', '浏览器和 Node.js 中的事件循环、模块与异步程序。', 'Trace the event loop, modules, and async code in browsers and Node.js.'],
  ['mojo', 'Mojo', '从类似 Python 的语法进入高性能计算。', 'Explore high-performance computing through Python-like syntax.'],
  ['csharp', 'C#', '在 .NET 与 Unity 中使用 LINQ、泛型和异步编程。', 'Explore LINQ, generics, and asynchronous programming in .NET and Unity.'],
  ['ruby', 'Ruby', '从对象模型与块，到 Rails Web 开发。', 'Go from Ruby’s object model and blocks to web development with Rails.'],
  ['php', 'PHP', '理解服务端请求生命周期与现代 PHP 工具链。', 'Understand the server-side request lifecycle and modern PHP tooling.'],
  ['lua', 'Lua', '用表、元表和协程为应用嵌入脚本。', 'Embed scripts with tables, metatables, and coroutines.'],
  ['haskell', 'Haskell', '用纯函数、惰性求值和类型类组织程序。', 'Structure programs with pure functions, lazy evaluation, and type classes.'],
  ['wasm', 'WebAssembly', '了解可移植字节码怎样在浏览器与其他宿主上执行。', 'See how portable bytecode runs in browsers and other hosts.'],
] as const;

const FORMATS_AND_TOOLS = [
  ['html', 'HTML', '用语义元素组织 Web 文档和表单。', 'Structure web documents and forms with semantic elements.'],
  ['css', 'CSS', '用层叠规则、布局和自定义属性控制界面。', 'Control interfaces through the cascade, layout, and custom properties.'],
  ['bash', 'Bash', '在 Shell 中组合命令、管道与自动化脚本。', 'Combine commands, pipes, and automation in the shell.'],
  ['powershell', 'PowerShell', '用对象管道和命令模块自动化系统任务。', 'Automate system tasks with object pipelines and command modules.'],
  ['sql', 'SQL', '用声明式查询连接、聚合与修改关系数据。', 'Join, aggregate, and modify relational data with declarative queries.'],
  ['latex', 'LaTeX', '排版数学公式、长文档和参考文献。', 'Typeset equations, long documents, and bibliographies.'],
  ['katex', 'KaTeX', '在网页中渲染 TeX 数学公式。', 'Render TeX equations on web pages.'],
] as const;

const COMPARISONS = [
  ['compare', '17 种语言实现 Ao5', 'Ao5 in 17 languages', '比较各语言如何处理排序、DNF 和缺失值。', 'Compare how each language handles sorting, DNF, and missing values.', 'Ao5', Calculator],
  ['scramble', '17 种语言解析打乱', 'Scramble parsing in 17 languages', '用同一个三阶打乱示例，比较解析结果和错误处理。', 'Compare parsing and error handling on the same 3×3 scramble.', 'R U R′ U′', ListOrdered],
] as const;

const logoRows = [0, 1, 2].map(row =>
  LANGUAGES.filter((_, index) => index % 3 === row)
    .flatMap(([slug]) => LANGUAGE_BRANDS[slug] ?? [])
);

function LanguageLogoWall() {
  return (
    <div className="language-logo-wall" aria-hidden="true">
      <div className="language-logo-rows">
        {logoRows.map(brands => (
          <div className="language-logo-track" key={brands[0].src}>
            {[0, 1].map(copy => (
              <div className="language-logo-sequence" key={copy}>
                {brands.map(brand => <DevBrandMark key={brand.src} brand={brand} size={38} />)}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function LanguageDirectoryPage() {
  const t = useT();

  return (
    <DevDirectory
      className="language-directory"
      title={t('编程语言', 'Programming languages')}
      description={t('从语言的设计与生态入手，再用同一道魔方题对照各自的实现。', 'Explore language design and ecosystems, then compare implementations of the same cubing problems.')}
      visual={<LanguageLogoWall />}
    >
      <DevDirectoryGroup id="language-comparisons" title={t('并排比较', 'Side by side')}>
        {COMPARISONS.map(([slug, titleZh, titleEn, zh, en, example, icon]) => (
          <DevDirectoryEntry key={slug} href={`/dev/language/${slug}`} title={t(titleZh, titleEn)}
            description={t(zh, en)} icon={icon} detail={<code>{example}</code>} />
        ))}
      </DevDirectoryGroup>
      <DevDirectoryGroup id="language-guides" title={t('语言导览', 'Language guides')}>
        {LANGUAGES.map(([slug, title, zh, en]) => (
          <DevDirectoryEntry key={slug} href={`/dev/language/${slug}`} title={title}
            description={tr({ zh, en })} brand={LANGUAGE_BRANDS[slug]} />
        ))}
      </DevDirectoryGroup>
      <DevDirectoryGroup id="language-formats" title={t('标记、脚本与查询', 'Markup, scripting, and queries')}>
        {FORMATS_AND_TOOLS.map(([slug, title, zh, en]) => (
          <DevDirectoryEntry key={slug} href={`/dev/language/${slug}`} title={title}
            description={tr({ zh, en })} brand={LANGUAGE_BRANDS[slug]} icon={slug === 'sql' ? Database : undefined} />
        ))}
      </DevDirectoryGroup>
    </DevDirectory>
  );
}
