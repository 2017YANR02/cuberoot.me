'use client';

import Image from 'next/image';
import AppLink from '@/components/AppLink';
import PageBackLink from '@/components/PageBackLink';
import { tr } from '@/i18n/tr';
import { CREATOR_PROFILE } from '@/lib/creator-profile';
import introduction from './introduction.json';
import './about.css';

const FOUNDERS = [
  {
    name: { zh: CREATOR_PROFILE.nameZh, en: CREATOR_PROFILE.nameEn },
    role: { zh: '创始人', en: 'Founder' },
    portrait: { src: '/images/ruimin/gallery/photo-05.webp', width: 3200, height: 2187 },
    portraitCrop: 'close',
    href: CREATOR_PROFILE.href,
    bio: {
      zh: '颜瑞民创办了魔方根，长期开发魔方求解、计时和复盘工具，并设计速拧课程、建设公式库。他本科毕业于南开大学，获数学与物理学双学位，后获乔治华盛顿大学数学硕士学位。他自 2017 年起参加 WCA 比赛，著有《超脑思维：魔方游戏技巧从入门到精通》。',
      en: 'Ruimin Yan founded CubeRoot. He builds tools for solving, timing, and reconstructing solves, designs speedcubing courses, and develops algorithm libraries. He earned dual bachelor’s degrees in mathematics and physics from Nankai University and a master’s degree in mathematics from the George Washington University. He has competed in WCA events since 2017 and wrote Superbrain Thinking: Rubik’s Cube Skills from Beginner to Mastery.',
    },
  },
  {
    name: { zh: '温雨涵', en: 'Yuhan Wen' },
    role: { zh: '联合创始人', en: 'Co-founder' },
    portrait: { src: '/images/about/yuhan-wen.webp', width: 640, height: 640 },
    portraitCrop: 'square',
    bio: {
      zh: '温雨涵获上海财经大学硕士学位，曾从事消费投资和内容机构运营，也以「尤拉 Eula」创作个人成长内容。她创办了浦光星奕，参与主办首届 AIGC 内容产业大会，并推出面向 AI 内容制作的数字形象授权平台 Mira 镜界。',
      en: 'Yuhan Wen holds a master’s degree from Shanghai University of Finance and Economics. She has worked in consumer investing and creator management, and creates content on personal development as Eula. She founded Puguang Xingyi, helped organize the inaugural AIGC Content Industry Conference, and launched Mira, a digital likeness licensing platform for AI content production.',
    },
  },
] as const;

const RELATED_LINKS = [
  { href: '/achievements', label: { zh: '项目成果', en: 'Milestones' } },
  { href: '/logo', label: { zh: '魔方根 Logo', en: 'CubeRoot Logo' } },
  { href: '/credits', label: { zh: '致谢', en: 'Credits' } },
  { href: '/contact', label: { zh: '联系', en: 'Contact' } },
] as const;

export default function AboutPage() {
  return (
    <div className="about-page">
      <div className="about-shell">
        <div className="about-topbar"><PageBackLink fallback="/" /></div>
        <main>
          <header className="about-intro">
            <h1>{tr({ zh: '关于魔方根', en: 'About CubeRoot' })}</h1>
            <p className="about-body-text">{tr(introduction)}</p>
          </header>

          <section className="about-founders" aria-labelledby="about-founders-heading">
            <h2 id="about-founders-heading">{tr({ zh: '创始人', en: 'Founders' })}</h2>
            <div className="about-founder-grid">
              {FOUNDERS.map((founder) => (
                <article key={founder.name.en} className="about-founder">
                  <div className="about-founder-photo" data-crop={founder.portraitCrop}>
                    <Image
                      {...founder.portrait}
                      alt=""
                      loading="eager"
                      sizes={founder.portraitCrop === 'close' ? '346px' : '216px'}
                    />
                  </div>
                  <h3>
                    {'href' in founder
                      ? <AppLink href={founder.href} prefetch={false}>{tr(founder.name)}</AppLink>
                      : tr(founder.name)}
                  </h3>
                  <p className="about-founder-role">{tr(founder.role)}</p>
                  <p className="about-body-text">{tr(founder.bio)}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="about-founders" aria-labelledby="about-developers-heading">
            <h2 id="about-developers-heading">{tr({ zh: '合作开发者', en: 'Collaborators' })}</h2>
            <article className="about-founder">
              <div className="about-founder-photo">
                <Image src="/images/about/masato-fujiwara.jpeg" alt="" width={600} height={800} sizes="216px" />
              </div>
              <h3>
                <button type="button" id="fujiwara-name" className="about-profile-trigger touch-target" popoverTarget="fujiwara-links">
                  {tr({ zh: '藤原正人', en: 'Masato Fujiwara' })}
                </button>
              </h3>
              <nav id="fujiwara-links" className="about-profile-links" popover="auto" data-site-surface="popover" aria-labelledby="fujiwara-name">
                <a href="https://www.worldcubeassociation.org/persons/2019FUJI07">
                  <Image src="/icons/wca.svg" alt="WCA" width={26} height={26} unoptimized />
                </a>
                <a href="https://github.com/ms3bf" aria-label="GitHub">
                  <span className="about-github-logo" aria-hidden="true" />
                </a>
              </nav>
              <p className="about-founder-role">{tr({ zh: 'YUBI GUI 作者', en: 'Creator of YUBI GUI' })}</p>
              <p className="about-body-text">{tr({
                zh: '与魔方根共同开发指法系统。他为 YUBI GUI 设计了指法搜索算法、握姿转换模型和三维手部动画。',
                en: 'Masato collaborates on CubeRoot’s finger trick system. He developed the search algorithm, grip transitions and 3D hand animations for YUBI GUI.',
              })}</p>
            </article>
          </section>

          <nav className="about-related" aria-label={tr({ zh: '相关页面', en: 'Related pages' })}>
            {RELATED_LINKS.map(({ href, label }) => (
              <AppLink key={href} href={href} prefetch={false}>{tr(label)}</AppLink>
            ))}
          </nav>
        </main>
      </div>
    </div>
  );
}
