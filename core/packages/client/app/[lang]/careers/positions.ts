import type { CareerPositionId } from '@cuberoot/shared/careers';

export type CareerText = { zh: string; en: string };
export type CareerPosition = {
  id: CareerPositionId;
  title: CareerText;
  category: CareerText;
  summary: CareerText;
  responsibilities: CareerText[];
  requirements: CareerText[];
  advantages: CareerText[];
};

export const careerLocation = { zh: '上海到岗 / 全职或实习', en: 'Shanghai on-site / Full-time or internship' };
export const careerWorkDescription = {
  zh: '全职和实习均须在上海阿里巴巴徐汇滨江园区现场办公。申请时请选择全职或实习。',
  en: 'All roles are on-site at Alibaba Xuhui Riverside Campus in Shanghai. Choose full-time employment or an internship when you apply.',
};
export const careerPositions: CareerPosition[] = [
  {
    id: 'engineering',
    title: { zh: '全栈工程师', en: 'Full-stack engineer' },
    category: { zh: '技术研发', en: 'Engineering' },
    summary: { zh: '为魔友开发计时器、训练工具和比赛数据查询功能，改善网站和移动端体验。实习生从一个具体功能入手，跟进开发、测试和用户反馈。', en: 'Build timers, training tools and competition data features for cubers on the web and mobile. Interns take a feature through development, testing and user feedback.' },
    responsibilities: [
      { zh: '参与产品需求拆解、方案设计与全栈开发，持续改进已有功能。', en: 'Turn product needs into designs and full-stack implementations, and improve existing features.' },
      { zh: '使用 AI 编程工具推进开发，同时审查、测试和维护生成的代码。', en: 'Use AI coding tools to move work forward while reviewing, testing and maintaining the resulting code.' },
      { zh: '定位并解决体验、性能与稳定性问题，与产品和运营协作交付。', en: 'Investigate usability, performance and reliability issues and deliver work with product and operations.' },
    ],
    requirements: [
      { zh: '熟练使用 Vibe Coding，能清晰表达需求、引导 AI 迭代，并独立判断和验证结果。', en: 'Strong Vibe Coding skills: communicate requirements, guide AI iterations, and independently assess and verify results.' },
      { zh: '具备实际软件开发经验，理解 Web 前后端、Git 和基本工程实践。', en: 'Practical software development experience and an understanding of web frontends, backends, Git and engineering fundamentals.' },
      { zh: '重视代码质量、用户体验和问题的完整解决，能够主动沟通。', en: 'Care about code quality, user experience and resolving problems thoroughly; communicate proactively.' },
    ],
    advantages: [
      { zh: '熟悉 TypeScript、React、Next.js 或移动应用开发。', en: 'Experience with TypeScript, React, Next.js or mobile applications.' },
      { zh: '了解魔方、速拧社区或相关工具。', en: 'Familiarity with cubing, speedcubing communities or related tools.' },
    ],
  },
  {
    id: 'content-operations',
    title: { zh: '内容运营与视频剪辑', en: 'Content operations and video editor' },
    category: { zh: '运营与内容', en: 'Operations and content' },
    summary: { zh: '把选手的比赛和训练素材做成魔友看得懂、愿意跟着练的视频，负责从选题到发布后的数据分析。实习生可侧重账号运营或视频剪辑。', en: 'Turn competition and practice footage into videos cubers can learn from. Own each story from the first idea to the review of audience feedback. Interns can focus on channel management or video editing.' },
    responsibilities: [
      { zh: '从比赛成绩、选手复盘和魔友留言中找选题，核实成绩、选手信息和素材使用权限。', en: 'Find stories in competition results, solve breakdowns and community comments. Verify results, competitor details and footage permissions.' },
      { zh: '独立完成脚本、剪辑、字幕和封面。例如，用慢放和指法标注讲清一次精彩还原，再演示如何用魔方根计时器练习。', en: 'Write scripts, edit footage and create captions and covers. For example, use slow motion to explain the finger tricks in a solve, then show how to practise with the CubeRoot timer.' },
      { zh: '安排 B 站、小红书、YouTube 等平台的更新，回复评论，结合完播率、收藏和用户提问调整下期内容。', en: 'Schedule posts on Bilibili, Xiaohongshu and YouTube, respond to comments and use completion rates, saves and questions to plan the next video.' },
      { zh: '用 AI 工具和 Vibe Coding 改进字幕校对、素材整理和发布流程。', en: 'Use AI tools and Vibe Coding to improve caption review, footage management and publishing.' },
    ],
    requirements: [
      { zh: '能独立剪辑视频，能用简洁的文案向新手讲清魔方技巧。', en: 'Edit videos independently and explain cubing techniques to beginners in plain language.' },
      { zh: '能按平台和受众调整节奏与标题，按时更新，尊重选手意愿和素材授权范围。', en: 'Adapt pacing and titles to each audience, meet deadlines and respect competitors’ wishes and usage rights.' },
      { zh: '会用 Vibe Coding 制作运营小工具，并能检查和改进结果。', en: 'Build small editorial tools with Vibe Coding and verify and improve their output.' },
    ],
    advantages: [
      { zh: '熟悉速拧文化，有赛事报道、账号运营或中英文视频制作经验。', en: 'Familiarity with speedcubing, competition coverage, channel management or bilingual video production.' },
      { zh: '能结合一部作品说明自己负责的环节，以及观众反馈如何影响了下一次创作。', en: 'A work sample showing your contribution and how viewer feedback shaped your next piece.' },
    ],
  },
  {
    id: 'partnerships',
    title: { zh: '商务拓展与品牌合作', en: 'Business development and brand partnerships' },
    category: { zh: '商业化', en: 'Commercial partnerships' },
    summary: { zh: '为魔方根拓展魔方品牌、赛事主办方和俱乐部合作，负责从首次接洽到签约、交付和续约的全过程。实习生从调研品牌、协助提案和执行活动做起。', en: 'Build partnerships with cube brands, competition organizers and clubs, from first contact through negotiation, delivery and renewal. Interns start by researching brands, helping with proposals and supporting events.' },
    responsibilities: [
      { zh: '主动联系潜在合作方，了解对方想触达哪些魔友、希望达成什么目标，以及预算和时间安排。', en: 'Reach out to potential partners and clarify their audience, goals, budget and timeline.' },
      { zh: '围绕新品体验、赛事赞助或线上训练挑战设计方案，向客户演示魔方根的工具，讲清合作权益、报价和衡量方式。', en: 'Pitch product trials, competition sponsorships or online training challenges. Demonstrate CubeRoot tools and explain deliverables, pricing and measures of success.' },
      { zh: '跟进谈判、合同和回款，与运营和技术团队确认排期、素材授权及验收标准，协调现场执行。', en: 'Manage negotiations, contracts and payments. Coordinate schedules, usage rights, acceptance criteria and on-site delivery with content and engineering teams.' },
      { zh: '用参与人数、产品试用和后续使用数据向合作方汇报效果，提出下一次合作建议。', en: 'Report participation, product trials and repeat usage to partners and recommend follow-up projects.' },
    ],
    requirements: [
      { zh: '能清晰演示产品，回答客户关于执行细节的问题。全职需能独立准备提案和报价。', en: 'Demonstrate products clearly and answer questions about delivery. Full-time applicants should be able to prepare proposals and quotes independently.' },
      { zh: '能把口头需求整理成书面约定，跟进关键日期，遇到变更及时协调各方。', en: 'Translate discussions into written commitments, track deadlines and keep everyone informed when plans change.' },
      { zh: '愿意深入了解魔友的训练和参赛需求，能判断合作内容对用户的实际价值。', en: 'Learn how cubers train and compete and assess what a partnership offers them.' },
    ],
    advantages: [
      { zh: '有品牌合作、赛事招商、社团赞助或线下活动经验，能说明自己如何促成一次合作。', en: 'Experience securing brand deals, event or student club sponsorships, or running in-person events. Tell us how you helped land a partnership.' },
      { zh: '熟悉魔方器材、速拧社区，或能用英语与海外品牌沟通。', en: 'Knowledge of cubing hardware or the speedcubing community, or the ability to work with international brands in English.' },
    ],
  },
];
