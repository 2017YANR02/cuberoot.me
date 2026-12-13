'use client';

import { ArrowRight, BookOpen, Building2, CalendarDays, GraduationCap, UserRound, UsersRound, Wallet } from '@app-foundation/icons/lucide';
import AppLink from '@/components/AppLink';
import { useT } from '@/hooks/useT';
import { useLang } from '@/i18n/tr';
import { nextQuery } from '@/lib/auth-store';

export const INSTRUCTOR_APPLICATION_START = '/platform/teachers/apply/start';

function AdmissionOverview({ organization = false, href, action }: { organization?: boolean; href: string; action: string }) {
  const t = useT();
  const steps = organization ? [
    [t('创建企业', 'Create an enterprise'), t('填写企业名称与基本资料。', 'Enter your organization’s name and details.')],
    [t('申请认证', 'Apply for verification'), t('提交企业认证资料，等待审核。', 'Submit the required documents for review.')],
    [t('开始排课', 'Schedule classes'), t('认证通过后，添加校区、班级和学员，安排第一节课。', 'Once verified, add campuses, classes and learners, then schedule your first lesson.')],
  ] : [
    [t('填写申请', 'Apply'), t('填写课程署名、擅长项目、教学经历和联系方式。线下授课还需填写城市。', 'Provide a course byline, puzzles, teaching experience and contact details. Include your city for in-person lessons.')],
    [t('查看审核结果', 'Check the decision'), t('审核结果会发到站内消息。需要补充资料时，可按审核意见修改后再提交。', 'Check your inbox for the decision. If changes are needed, edit your application and submit it again.')],
    [t('发布第一门课', 'Publish your first course'), t('申请通过后，在工作台创建课程、添加课时。视频审核通过后，课程会显示在首页。', 'Once approved, create a course and add lessons in the studio. The course will appear on the homepage once a video is approved.')],
  ];
  const benefits = organization ? [
    { icon: Building2, title: t('机构与校区', 'Schools and campuses'), body: t('统一管理校区和成员权限。', 'Manage campuses and member permissions.') },
    { icon: UsersRound, title: t('学员与班级', 'Learners and classes'), body: t('管理学员、班级和家长责任关系。', 'Manage learners, classes and guardian relationships.') },
    { icon: CalendarDays, title: t('课包与排课', 'Packages and scheduling'), body: t('安排课次，管理课时权益和请假。', 'Schedule lessons and manage credits and leave.') },
    { icon: BookOpen, title: t('训练与教学反馈', 'Training and feedback'), body: t('发布训练任务、教学周报及课后反馈。', 'Publish assignments, weekly reports and lesson feedback.') },
  ] : [
    { icon: BookOpen, title: t('课程与定价', 'Courses and pricing'), body: t('上传视频或图文，自主设置价格和试看范围。', 'Upload videos or articles, set prices and choose preview lessons.') },
    { icon: UserRound, title: t('讲师主页', 'Teaching profile'), body: t('自行决定是否在讲师名录公开展示。', 'Decide whether to appear in the public directory.') },
    { icon: GraduationCap, title: t('学员管理', 'Learners'), body: t('查看学习进度，签发结课证书。', 'Track progress and issue certificates.') },
    { icon: Wallet, title: t('收益结算', 'Earnings'), body: t('查看分成明细，设置收款方式并申请提现。', 'View your share of sales, set up payouts and withdraw earnings.') },
  ];
  return <div className="platform-admission-intro">
    <div className="platform-admission-hero-copy">
      <p>{organization
        ? t('从校区排课到课后反馈，老师和教务人员可以在同一个工作台管理班级、学员和课包。', 'Teachers and staff can manage class schedules, learners, lesson packages and feedback in one workspace.')
        : t('用现有账号开设视频课或图文课。可以先申请，之后再决定是否公开讲师主页。', 'Teach with video or written lessons using your existing account. Decide later whether to publish your teaching profile.')}</p>
      <div className="platform-admission-actions">
        <AppLink className="platform-button platform-button-primary platform-admission-start" href={href} prefetch={false}>
          {action}<ArrowRight aria-hidden size={18} />
        </AppLink>
        {organization && <AppLink href="/contact" prefetch={false}>{t('咨询机构合作', 'Contact us about partnerships')}</AppLink>}
      </div>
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
  return <AdmissionOverview organization href="/platform/org" action={t('开始机构入驻', 'Get started')} />;
}
