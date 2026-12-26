'use client';

import { ArrowRight, BookOpen, Building2, CalendarDays, GraduationCap, UserRound, UsersRound, Wallet } from '@app-foundation/icons/lucide';
import { PLATFORM_INSTRUCTOR_PLEDGE_VERSION } from '@cuberoot/shared/platform';
import MoreToggle from '@/components/MoreToggle';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { nextQuery } from '@/lib/auth-store';

export const INSTRUCTOR_APPLICATION_START = '/platform/teachers/apply/start';

export function InstructorPledge() {
  const t = useT();
  return <details className="platform-instructor-pledge">
    <MoreToggle as="summary">{t('CubeRoot 讲师内容合规与原创承诺书', 'Instructor Content Compliance & Originality Pledge')}</MoreToggle>
    <p>{t(`版本 ${PLATFORM_INSTRUCTOR_PLEDGE_VERSION}。我申请成为 CubeRoot 讲师，并作出以下承诺。`,
      `Version ${PLATFORM_INSTRUCTOR_PLEDGE_VERSION}. As an applicant to teach on CubeRoot, I make the following commitments.`)}</p>
    <ol>
      <li>{t('我遵守适用法律法规和公序良俗，不发布违法违规、色情低俗、暴力恐怖、赌博诈骗、政治敏感或其他违禁内容。',
        'I will observe applicable laws, regulations, public order and accepted standards of conduct. I will not publish unlawful, pornographic, vulgar, violent, terrorist, gambling-related, fraudulent, politically sensitive or otherwise prohibited content.')}</li>
      <li>{t('我上传的视频、课件、图文、复原谱例、公式整理及出镜画面均为原创或已获合法授权。我已取得必要的出镜许可，尊重他人的著作权、肖像权、商标权及其他合法权益。',
        'I created or have permission to use all videos, teaching materials, text, images, solve reconstructions, algorithm collections and footage I upload. I have obtained the necessary permissions from people shown and will respect copyright, likeness rights, trademarks and other rights.')}</li>
      <li>{t('我如实介绍教学资质、比赛成绩和课程内容，不作虚假宣传，不诱导学员参与违规私下交易或诈骗，不恶意引流。',
        'I will describe my teaching qualifications, competition results and course content truthfully. I will not make misleading claims, solicit prohibited private transactions, engage in fraud or deceptively divert learners to other services.')}</li>
      <li>{t('如违反承诺，CubeRoot 有权立即下架相关课程和视频、撤销我的讲师权限，并保留依法追究责任及配合有关部门处理的权利。我将配合核查和处理。',
        'If I breach this pledge, CubeRoot may immediately remove the affected courses and videos from public access and revoke my instructor privileges. CubeRoot reserves the right to seek legal remedies and cooperate with the relevant authorities. I will cooperate with any investigation and resolution.')}</li>
    </ol>
  </details>;
}

function AdmissionOverview({ organization = false, href, action }: { organization?: boolean; href: string; action: string }) {
  const t = useT();
  const steps = organization ? [
    [t('给工作台起名', 'Name your workspace'), t('个人老师可以用自己的名字。开始教学无需企业认证。', 'Use your own name if you teach independently. You can start without business verification.')],
    [t('添加学员', 'Add a student'), t('填一个姓名或昵称就能建档，学员不需要先注册。', 'Start with a name or nickname. Your student can sign up later.')],
    [t('安排第一节课', 'Schedule a lesson'), t('从学员档案排课。需要在线练习时，再私发邀请链接。', 'Schedule from the student profile. Send a private invite when you’re ready for online practice.')],
  ] : [
    [t('填写申请', 'Apply'), t('填写课程署名、擅长项目、教学经历和联系方式。线下授课还需填写城市。', 'Provide a course byline, puzzles, teaching experience and contact details. Include your city for in-person lessons.')],
    [t('查看审核结果', 'Check the decision'), t('审核结果会发到站内消息。需要补充资料时，可按审核意见修改后再提交。', 'Check your inbox for the decision. If changes are needed, edit your application and submit it again.')],
    [t('发布第一门课', 'Publish your first course'), t('申请通过后，可在工作台创建课程，保存草稿或直接发布课程和课时。', 'Once approved, you can create courses, save drafts and publish courses and lessons directly from the studio.')],
  ];
  const benefits = organization ? [
    { icon: Building2, title: t('机构与校区', 'Schools and campuses'), body: t('统一管理校区和成员权限。', 'Manage campuses and member permissions.') },
    { icon: UsersRound, title: t('学员与班级', 'Learners and classes'), body: t('按需分班，给每个班级或学员指定老师。', 'Group students and assign teachers to a class or an individual.') },
    { icon: CalendarDays, title: t('课包与排课', 'Packages and scheduling'), body: t('安排课次，管理课时权益和请假。', 'Schedule lessons and manage credits and leave.') },
    { icon: BookOpen, title: t('训练与教学反馈', 'Training and feedback'), body: t('发布训练任务、教学周报及课后反馈。', 'Publish assignments, weekly reports and lesson feedback.') },
  ] : [
    { icon: BookOpen, title: t('课程与定价', 'Courses and pricing'), body: t('上传视频或图文，自主设置价格和试看范围。', 'Upload videos or articles, set prices and choose preview lessons.') },
    { icon: UserRound, title: t('讲师主页', 'Teaching profile'), body: t('自行决定是否在讲师名录公开展示。', 'Decide whether to appear in the public directory.') },
    { icon: GraduationCap, title: t('学员管理', 'Learners'), body: t('查看学习进度，签发结课证书。', 'Track progress and issue certificates.') },
    { icon: Wallet, title: t('收益结算', 'Earnings'), body: t('查看分成明细，设置收款方式并申请提现。', 'View your share of sales, set up payouts and withdraw earnings.') },
  ];
  return <div className="platform-admission-intro" data-organization={organization || undefined}>
    <div className="platform-admission-hero-copy">
      <p>{organization
        ? t('自己带学生，或和团队一起教学，都可以在这里排课、布置训练和记录课时。', 'Schedule lessons, assign practice and track lesson credits on your own or with a team.')
        : t('用现有账号开设视频课或图文课。可以先申请，之后再决定是否公开讲师主页。', 'Teach with video or written lessons using your existing account. Decide later whether to publish your teaching profile.')}</p>
      <div className="platform-admission-actions">
        <AppLink className="platform-button platform-button-primary platform-admission-start" href={href} prefetch={false}>
          {action}<ArrowRight aria-hidden size={18} />
        </AppLink>
        {organization && <AppLink href="/contact" prefetch={false}>{t('咨询机构合作', 'Contact us about partnerships')}</AppLink>}
      </div>
      {!organization && <InstructorPledge />}
    </div>
    <section className="platform-admission-process">
      <h2>{organization ? t('入驻流程', 'Onboarding') : t('从申请到开课', 'From application to first course')}</h2>
      <ol>{steps.map(([title, description], index) => <li key={title}>
        <span className="platform-admission-step-number" aria-hidden>{String(index + 1).padStart(2, '0')}</span>
        <div><h3>{title}</h3><p>{description}</p></div>
      </li>)}</ol>
    </section>
    <section className="platform-admission-benefits">
      <h2>{organization ? t('机构工作台', 'Organization workspace') : t('讲师工作台', 'Instructor studio')}</h2>
      <div className="platform-admission-benefit-grid">{benefits.map(({ icon: Icon, title, body }) => <article key={title}>
        <Icon size={21} aria-hidden /><h3>{title}</h3><p>{body}</p>
      </article>)}</div>
    </section>
  </div>;
}

export function InstructorAdmissionIntro({ signedIn, resume = false }: { signedIn: boolean; resume?: boolean }) {
  const t = useT();
  const lang = useLang();
  const href = signedIn ? INSTRUCTOR_APPLICATION_START
    : `/account${nextQuery(`${lang === 'zh' ? '/zh' : ''}${INSTRUCTOR_APPLICATION_START}`)}`;
  return <AdmissionOverview href={href} action={!signedIn ? t('登录后申请', 'Sign in to apply') : resume ? t('继续填写申请', 'Resume application') : t('填写讲师申请', 'Start application')} />;
}

export function PlatformOrganizationAdmission() {
  const t = useT();
  return <AdmissionOverview organization href="/platform/org" action={t('进入教学工作台', 'Open teaching workspace')} />;
}
