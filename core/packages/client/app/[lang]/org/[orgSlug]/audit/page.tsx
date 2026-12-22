'use client';

import MoreToggle from '@/components/MoreToggle';
import { ClientLoadStatus } from '@/components/StartupStatus';
import { useCallback, useContext, useState } from 'react';
import { useParams } from 'next/navigation';
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import {
  TEACHING_AUDIT_OUTCOMES,
  hasTeachingPermission,
  type TeachingAuditEvent,
  type TeachingAuditOutcome,
} from '@cuberoot/shared/teaching';
import { Download } from '@app-foundation/icons/lucide';
import { PlatformNavigationContext } from '@/lib/platform-navigation-context';
import LiquidGlassChips from '@/components/LiquidGlassChips';
import SearchInput from '@/components/SearchInput';
import { useClearTeachingSearch } from '@/components/teaching/useTeachingSession';
import {
  TeachingPagination,
  teachingDateTime,
  teachingRoleLabel,
  useTeachingPage,
} from '@/components/teaching/TeachingUi';
import { useT } from '@/hooks/useT';
import { listTeachingAuditEvents } from '@/lib/teaching-saas-api';
import { cellAddress, type SpreadsheetSheet } from '@/lib/spreadsheet-model';
import { escapeSpreadsheetTextCell, exportSpreadsheetCsv } from '@/lib/spreadsheet-export';
import OrgEmpty from '../../_components/OrgEmpty';
import OrgWorkspace, { OrgSectionTitle } from '../../_components/OrgWorkspace';

const PAGE_SIZE = 30;

function auditOutcomeLabel(outcome: TeachingAuditOutcome, t: ReturnType<typeof useT>): string {
  const labels: Record<TeachingAuditOutcome, [string, string]> = {
    succeeded: ['成功', 'Succeeded'],
    denied: ['已拒绝', 'Denied'],
    failed: ['失败', 'Failed'],
  };
  return t(labels[outcome][0], labels[outcome][1]);
}

// Keep raw event identifiers available for support, search and CSV export.
const eventNames = new Map<string, [string, string]>([
  ['audit.list', ['查看操作记录', 'View activity']],
  ['organization.read', ['查看机构资料', 'View organization details']],
  ['organization.dashboard', ['查看工作台', 'View dashboard']],
  ['organization.summary', ['查看机构概览', 'View organization overview']],
  ['operations.overview', ['查看经营概览', 'View operations']],
  ['campus.list', ['查看校区列表', 'View campuses']],
  ['campus.read', ['查看校区资料', 'View campus details']],
  ['member.list', ['查看团队成员', 'View team members']],
  ['group.list', ['查看班级列表', 'View classes']],
  ['group.read', ['查看班级资料', 'View class details']],
  ['group.student.list', ['查看班级名册', 'View class roster']],
  ['group.invite.read', ['查看班级邀请', 'View class invitation']],
  ['group.invite.preview', ['预览班级邀请', 'Preview class invitation']],
  ['student.list', ['查看学员名册', 'View students']],
  ['student.read', ['查看学员资料', 'View student profile']],
  ['student.account-binding.invite.create', ['邀请学员绑定账号', 'Invite student to link account']],
  ['student.account-binding.invite.read', ['查看学员绑定邀请', 'View student invitation']],
  ['student.account-binding.invite.revoke', ['撤销学员绑定邀请', 'Revoke student invitation']],
  ['student.account-binding.consume', ['绑定学员账号', 'Link student account']],
  ['guardian.account-binding.invite.create', ['邀请监护人绑定账号', 'Invite guardian to link account']],
  ['guardian.account-binding.invite.read', ['查看监护人绑定邀请', 'View guardian invitation']],
  ['guardian.account-binding.invite.revoke', ['撤销监护人绑定邀请', 'Revoke guardian invitation']],
  ['guardian.account-binding.consume', ['绑定监护人账号', 'Link guardian account']],
  ['teacher_assignment.list', ['查看老师安排', 'View assigned teachers']],
  ['teacher_assignment.revoke', ['解除老师指派', 'Remove teacher assignment']],
  ['package_product.list', ['查看课包产品', 'View package products']],
  ['student_package.list', ['查看学员课包', 'View student packages']],
  ['student_package.ledger', ['查看课包明细', 'View package history']],
  ['credit_adjustment.list', ['查看课时调整记录', 'View credit changes']],
  ['session.list', ['查看课表', 'View schedule']],
  ['session.read', ['查看课次详情', 'View lesson details']],
  ['session.roster', ['查看点名名单', 'View attendance list']],
  ['lesson_feedback.list', ['查看课后反馈', 'View lesson feedback']],
  ['leave_request.list', ['查看请假记录', 'View leave requests']],
  ['makeup_attempt.candidates', ['查看可选补课时间', 'View make-up options']],
  ['makeup_attempt.list', ['查看补课记录', 'View make-up lessons']],
  ['conversation.list', ['查看沟通主题', 'View conversations']],
  ['conversation.read', ['查看沟通记录', 'View conversation']],
  ['conversation.read.mark', ['将消息标为已读', 'Mark messages as read']],
  ['conversation.message.list', ['查看消息', 'View messages']],
  ['training.template.list', ['查看常用练习', 'View saved exercises']],
  ['training.template.read', ['查看练习模板', 'View practice template']],
  ['training.template.version.list', ['查看练习内容', 'View exercise details']],
  ['training.evidence.self.create', ['提交练习记录', 'Submit practice results']],
  ['training.assignment.self.list', ['查看我的作业', 'View my assignments']],
  ['learner.session.list', ['查看个人课表', 'View personal schedule']],
  ['learner.leave_request.list', ['查看请假记录', 'View leave requests']],
  ['learner.leave_request.create', ['提交请假申请', 'Request leave']],
  ['learner.leave_request.cancel', ['撤销请假申请', 'Cancel leave request']],
  ['lesson_feedback.learner.list', ['查看课后反馈', 'View lesson feedback']],
  ['weekly_report.learner.read', ['查看个人周报', 'View personal report']],
  ['weekly_report.learner.list', ['查看个人周报列表', 'View personal reports']],
  ['training.assignment.list', ['查看作业列表', 'View assignments']],
  ['training.assignment.read', ['查看作业详情', 'View assignment details']],
  ['training.assignment.target.list', ['查看学员进度', 'View student progress']],
  ['training.assignment.target.evidence.list', ['查看练习记录', 'View practice results']],
  ['training.assignment.target.review.list', ['查看点评', 'View reviews']],
  ['training.assignment.target.review.create', ['添加点评', 'Add review']],
  ['training.review.create', ['添加点评', 'Add review']],
  ['weekly_report.list', ['查看教学周报', 'View weekly reports']],
  ['weekly_report.read', ['查看周报详情', 'View weekly report']],
  ['organization.create', ['创建机构', 'Create organization']],
  ['campus.create', ['新增校区', 'Add campus']],
  ['campus.archive', ['归档校区', 'Archive campus']],
  ['member.create', ['添加成员', 'Add member']],
  ['member.campuses', ['设置授课校区', 'Update teaching campuses']],
  ['group.create', ['新建班级', 'Create class']],
  ['group.archive', ['归档班级', 'Archive class']],
  ['group.lead', ['更换班级负责人', 'Change class lead']],
  ['group.campus', ['设置班级校区', 'Update class campus']],
  ['group.invite.create', ['生成班级邀请', 'Create class invitation']],
  ['group.invite.join', ['通过邀请入班', 'Join class by invitation']],
  ['group.invite.revoke', ['撤销班级邀请', 'Revoke class invitation']],
  ['group.student.assign', ['添加班级学员', 'Add student to class']],
  ['group.student.revoke', ['结束分班', 'End class membership']],
  ['student.create', ['添加学员', 'Add student']],
  ['package_product.create', ['新建课包产品', 'Create package product']],
  ['student_package.create', ['发放课包', 'Issue package']],
  ['student_package.refund', ['登记课时退款', 'Record credit refund']],
  ['student_package.ledger.reversal', ['撤销课时变动', 'Undo credit change']],
  ['session.create', ['安排课次', 'Schedule lesson']],
  ['session.cancel', ['取消课次', 'Cancel lesson']],
  ['session.attendance.batch', ['保存出勤', 'Save attendance']],
  ['session.complete', ['确认下课', 'Complete lesson']],
  ['lesson_feedback.create', ['添加课后反馈', 'Add lesson feedback']],
  ['leave_request.create', ['代学员请假', 'Request leave for student']],
  ['leave_request.decide', ['审批请假', 'Review leave request']],
  ['leave_request.cancel', ['撤销请假', 'Cancel leave request']],
  ['makeup_attempt.schedule', ['安排补课', 'Schedule make-up lesson']],
  ['conversation.create', ['发起沟通主题', 'Start conversation']],
  ['conversation.message.send', ['发送消息', 'Send message']],
  ['training.template.create', ['新建练习模板', 'Create practice template']],
  ['training.template.version.create', ['发布模板版本', 'Publish template version']],
  ['training.template.archive', ['归档练习模板', 'Archive practice template']],
  ['training.assignment.create', ['创建作业', 'Create assignment']],
  ['training.assignment.publish', ['发布作业', 'Publish assignment']],
  ['training.assignment.revise', ['修改作业', 'Edit assignment']],
  ['training.assignment.close', ['结束作业', 'Close assignment']],
  ['weekly_report.generate', ['生成周报', 'Generate weekly report']],
  ['weekly_report.publish', ['发布周报', 'Publish weekly report']],
]);

const relatedItems = new Map<string, [string, string]>([
  ['organization', ['机构', 'Organization']],
  ['organization_member', ['团队成员', 'Team member']],
  ['campus', ['校区', 'Campus']],
  ['student_group', ['班级', 'Class']],
  ['student_group_membership', ['分班记录', 'Class enrollment']],
  ['teaching_group_invite', ['班级邀请', 'Class invitation']],
  ['student', ['学员', 'Student']],
  ['guardian_account_binding_invite', ['监护人绑定邀请', 'Guardian invitation']],
  ['student_account_binding_invite', ['学员绑定邀请', 'Student invitation']],
  ['teacher_assignment', ['老师安排', 'Teacher assignment']],
  ['lesson_package_product', ['课包产品', 'Package product']],
  ['student_package', ['学员课包', 'Student package']],
  ['lesson_credit_ledger', ['课时明细', 'Credit history']],
  ['teaching_session', ['课次', 'Lesson']],
  ['lesson_feedback', ['课后反馈', 'Lesson feedback']],
  ['leave_request', ['请假申请', 'Leave request']],
  ['makeup_attempt', ['补课安排', 'Make-up lesson']],
  ['teaching_conversation', ['沟通主题', 'Conversation']],
  ['teaching_conversation_message', ['消息', 'Message']],
  ['training_evidence', ['练习记录', 'Practice results']],
  ['training_assignment', ['作业', 'Assignment']],
  ['training_template', ['练习模板', 'Practice template']],
  ['training_template_version', ['练习内容', 'Exercise']],
  ['training_submission_review', ['作业点评', 'Review']],
  ['teaching_weekly_report', ['教学周报', 'Weekly report']],
]);

function AuditRow({ event }: { event: TeachingAuditEvent }) {
  const t = useT();
  // The role is an organization membership. It may be absent for a named participant.
  const label = eventNames.get(event.action);
  const related = relatedItems.get(event.entityType);
  return <details className="org-audit-event">
    <MoreToggle as="summary" chevron="right">
      <strong>{label ? t(...label) : t('其他操作', 'Other activity')}</strong>
      <span>{event.actorDisplayName}{event.actorRole && <> {teachingRoleLabel(event.actorRole, t)}</>}</span>
      <time dateTime={event.createdAt}>{teachingDateTime(event.createdAt)}</time>
      <span data-outcome={event.outcome}>{auditOutcomeLabel(event.outcome, t)}</span>
    </MoreToggle>
    <dl>
      <dt>{t('相关内容', 'Related item')}</dt><dd>{related ? t(...related) : t('其他记录', 'Other record')}</dd>
      {event.entityId && <><dt>{t('相关编号', 'Item number')}</dt><dd>{event.entityId}</dd></>}
      {event.requestId && <><dt>{t('操作编号', 'Reference number')}</dt><dd>{event.requestId}</dd></>}
    </dl>
  </details>;
}

function auditEventSheet(events: TeachingAuditEvent[], t: ReturnType<typeof useT>): SpreadsheetSheet {
  const headers = [
    t('时间', 'Time'),
    t('操作人', 'Actor'),
    t('角色', 'Role'),
    t('操作', 'Action'),
    t('对象类型', 'Entity type'),
    t('对象编号', 'Entity ID'),
    t('结果', 'Outcome'),
    t('请求编号', 'Request ID'),
  ];
  const rows = events.map((event) => [
    event.createdAt,
    event.actorDisplayName,
    event.actorRole ? teachingRoleLabel(event.actorRole, t) : '',
    event.action,
    event.entityType,
    event.entityId ?? '',
    auditOutcomeLabel(event.outcome, t),
    event.requestId ?? '',
  ]);
  const cells: Record<string, string> = {};
  const styles: SpreadsheetSheet['styles'] = {};
  headers.forEach((value, column) => {
    const address = cellAddress(0, column);
    cells[address] = value;
    styles[address] = { bold: true };
  });
  rows.forEach((row, rowIndex) => row.forEach((value, column) => {
    cells[cellAddress(rowIndex + 1, column)] = escapeSpreadsheetTextCell(value);
  }));
  return {
    id: 'audit-events',
    name: t('当前页', 'Current page'),
    rowCount: rows.length + 1,
    columnCount: headers.length,
    cells,
    styles,
    widths: { A: 23, B: 20, C: 14, D: 28, E: 20, F: 38, G: 14, H: 38 },
    frozenRows: 1,
  };
}

export default function OrganizationAuditPage() {
  const params = useParams<{ orgSlug: string }>();
  const t = useT();
  const [{ q, outcome, page: rawPage }, setQuery] = useQueryStates({
    q: parseAsString.withDefault(''),
    outcome: parseAsStringEnum<TeachingAuditOutcome>([...TEACHING_AUDIT_OUTCOMES]),
    page: parseAsInteger.withDefault(1),
  });
  const page = Math.max(1, rawPage);
  useClearTeachingSearch(setQuery);
  return (
    <OrgWorkspace orgSlug={params.orgSlug}>
      {(organization) => hasTeachingPermission(organization.role, 'audit:read')
        ? (
            <AuditContent
              orgSlug={params.orgSlug}
              page={page}
              q={q}
              outcome={outcome}
              setQuery={setQuery}
            />
          )
        : <p role="alert">{t('你没有查看机构操作记录的权限。', 'You do not have permission to view the organization activity log.')}</p>}
    </OrgWorkspace>
  );
}

function AuditContent({
  orgSlug,
  page,
  q,
  outcome,
  setQuery,
}: {
  orgSlug: string;
  page: number;
  q: string;
  outcome: TeachingAuditOutcome | null;
  setQuery: (values: { q?: string | null; outcome?: TeachingAuditOutcome | null; page?: number | null }) => Promise<URLSearchParams>;
}) {
  const t = useT();
  const platform = useContext(PlatformNavigationContext);
  const [exporting, setExporting] = useState(false);
  // Only translate an exact displayed action. Keep partial codes and identifiers searchable.
  const query = q.trim();
  const action = platform && query
    ? Array.from(eventNames).find(([, labels]) => labels.some(label => label.toLowerCase() === query.toLowerCase()))?.[0]
    : undefined;
  const searchTerm = action ?? query;
  const loader = useCallback(
    () => listTeachingAuditEvents(orgSlug, page, PAGE_SIZE, { q: searchTerm || undefined, outcome }),
    [orgSlug, outcome, page, searchTerm],
  );
  const auditEvents = useTeachingPage(loader);

  async function exportCurrentPage() {
    if (!auditEvents.result?.items.length) return;
    setExporting(true);
    try {
      const sheet = auditEventSheet(auditEvents.result.items, t);
      await exportSpreadsheetCsv(t('机构审计日志', 'Organization audit log'), sheet);
    } finally {
      setExporting(false);
    }
  }

  const exportButton = <button type="button" className={platform ? 'btn-secondary' : 'org-secondary-button'}
    disabled={exporting || auditEvents.loading || !!auditEvents.error || !auditEvents.result?.items.length}
    onClick={() => { void exportCurrentPage(); }}>
    {platform && <Download size={16} aria-hidden />}
    {exporting ? t('正在导出…', 'Exporting…') : t('下载本页表格', 'Download this page')}
  </button>;
  const search = <SearchInput type="search" withSearchIcon={platform} value={q} maxLength={100}
    onChange={value => { void setQuery({ q: value.slice(0, 100) || null, page: 1 }); }}
    placeholder={t('搜索操作人或编号', 'Search by name or reference number')}
    ariaLabel={t('搜索操作记录', 'Search the activity log')} inputClassName={platform ? undefined : 'org-form-control'} />;

  return (
    <>
      {platform ? <>
        <header className="org-audit-heading">
          <OrgSectionTitle>{t('操作记录', 'Activity log')}</OrgSectionTitle>
          {exportButton}
        </header>
        <div role="search" className="org-audit-filters">
          {search}
          <LiquidGlassChips<TeachingAuditOutcome | 'all'> ariaLabel={t('结果', 'Outcome')} value={outcome ?? 'all'}
            items={[
              { value: 'all', label: t('全部', 'All') },
              ...TEACHING_AUDIT_OUTCOMES.map(value => ({
                value, label: value === 'succeeded' ? t('成功', 'Success') : auditOutcomeLabel(value, t),
              })),
            ]}
            onChange={value => { void setQuery({ outcome: value === 'all' ? null : value, page: 1 }); }} />
        </div>
      </> : <>
        <OrgSectionTitle>{t('操作记录', 'Activity log')}</OrgSectionTitle>
        <p className="org-lead">{t('查看机构内的重要读取、写入与拒绝记录。搜索匹配操作人、操作、对象和请求编号。', 'Review important reads, writes, and denied actions in this organization. Search matches actors, actions, entities, and request IDs.')}</p>

        <div className="org-form">
          <label>
            {t('搜索', 'Search')}
            {search}
          </label>
          <label>
            {t('结果', 'Outcome')}
            <select
              className="org-form-control"
              value={outcome ?? ''}
              onChange={(event) => {
                const value = event.currentTarget.value as TeachingAuditOutcome | '';
                void setQuery({ outcome: value || null, page: 1 });
              }}
            >
              <option value="">{t('全部结果', 'All outcomes')}</option>
              {TEACHING_AUDIT_OUTCOMES.map((value) => (
                <option value={value} key={value}>{auditOutcomeLabel(value, t)}</option>
              ))}
            </select>
          </label>
          <div className="org-form-actions">{exportButton}</div>
        </div>
      </>}

      {auditEvents.loading ? <ClientLoadStatus /> : auditEvents.error ? (
        <p role="alert">{auditEvents.error}</p>
      ) : !auditEvents.result?.items.length ? (
        platform ? <OrgEmpty icon="audit"
          title={q.trim() || outcome ? t('没有匹配的操作', 'No matching activity') : t('暂无操作记录', 'No activity yet')}
          detail={q.trim() || outcome ? undefined : t('这里会显示谁在何时查看或更改了机构资料，以及操作是否成功。', 'See who viewed or changed school information, when and whether the action succeeded.')}
          onReset={q.trim() || outcome ? () => void setQuery({ q: null, outcome: null, page: 1 }) : undefined}
        /> :
        <p className="org-empty">{t('没有符合条件的审计记录。', 'No matching activity were found.')}</p>
      ) : (
        <div className="org-list">
          {auditEvents.result.items.map((event) => platform ? <AuditRow event={event} key={event.id} /> : (
            <div className="org-row" key={event.id}>
              <div className="org-row-main">
                <div className="org-row-title">{event.actorDisplayName}{event.actorRole && <> {teachingRoleLabel(event.actorRole, t)}</>}</div>
                <div className="org-row-meta">{event.action} / {event.entityType}{event.entityId ? ` / ${event.entityId}` : ''}</div>
                <div className="org-row-meta">{teachingDateTime(event.createdAt)}{event.requestId ? ` / ${t('请求', 'Request')} ${event.requestId}` : ''}</div>
              </div>
              <span className="org-status">{auditOutcomeLabel(event.outcome, t)}</span>
            </div>
          ))}
        </div>
      )}

      {auditEvents.result && (
        <TeachingPagination
          page={auditEvents.result.page}
          pageSize={auditEvents.result.pageSize}
          total={auditEvents.result.total}
          baseHref={`/org/${orgSlug}/audit`}
          query={{ q: q.trim() || null, outcome }}
        />
      )}
    </>
  );
}
