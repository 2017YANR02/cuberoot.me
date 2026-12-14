'use client';

import { useState } from 'react';
import { ErrorNotice, Field, Form, useResource, useWorkspace, value } from '@app-foundation/workspace-ui';
import { employeeDetails, payoutFields, type EmployeeProfile, type EmployeePayout, type ProfileRecord } from '@cuberoot/shared/workspace-contracts';
import { useT } from '@/hooks/useT';
import { WorkspaceButton as Button, WorkspaceDialog } from './WorkspaceControls';

type Member = {userId:number; name:string};
export function useProfileLabels() {
  const t = useT();
  return {
    employeeName:t('姓名','Name'),school:t('学校及院系','School and department'),major:t('专业','Major'),
    year:t('年级和学制','Year and program length'),studentId:t('学号','Student number'),
    identity:t('身份证号码','Identity number'),phone:t('联系电话','Phone'),email:t('电子邮箱','Email'),
    emergencyContact:t('紧急联系人及电话','Emergency contact and phone'),
    bank:t('开户行','Bank'),accountName:t('收款户名','Account holder'),accountNumber:t('收款账号','Account number'),
  };
}

function masked(text:string) {
  return text.length > 4 ? '****' + text.slice(-4) : '****';
}

export function ProfileField({name,label,initial}: {name:keyof EmployeeProfile;label:string;initial:string}) {
  const t = useT();
  const [text,setText] = useState(initial);
  const privateField = name === 'identity' || name === 'accountNumber';
  const [visible,setVisible] = useState(!privateField || !initial);
  return <Field label={label} width="medium">
    {visible ? <input name={name} type={name === 'email' ? 'email' : 'text'} autoComplete="off"
      required={name === 'employeeName'} maxLength={220} value={text} onChange={e => setText(e.target.value)} />
      : <><input type="hidden" name={name} value={text} /><span>{masked(text)}</span></>}
    {privateField && text && <Button variant="secondary" onClick={() => setVisible(!visible)}>
      {visible ? t('隐藏','Hide') : t('查看并修改','View and edit')}
    </Button>}
  </Field>;
}

export function ProfileShortcut() {
  const t = useT();
  const [open,setOpen] = useState(false);
  const [message,setMessage] = useState('');
  return <>
    <button type="button" className="mine-meta-action" onClick={() => {setMessage('');setOpen(true);}}>{t('个人资料','Personal details')}</button>
    {message && <span role="status">{message}</span>}
    {open && <ProfileDialog close={() => setOpen(false)} saved={pending => {
      setOpen(false);
      setMessage(pending ? t('资料已保存，收款资料待审核','Saved. Payout review pending.') : t('资料已保存','Details saved'));
    }} />}
  </>;
}

function ProfileDialog({close,saved}:{close:()=>void;saved:(pending:boolean)=>void}) {
  const t = useT();
  const labels = useProfileLabels();
  const {api} = useWorkspace();
  const {data,error,reload,loading} = useResource<ProfileRecord>('employee-profile');
  const field = (name:keyof EmployeeProfile) => <ProfileField key={name} name={name} label={labels[name]}
    initial={{...data!.fields,...data!.pending}[name]} />;
  return <WorkspaceDialog wide title={t('个人资料','Personal details')} onClose={close}>
    <ErrorNotice error={error} retry={reload} />
    {loading && <p role="status">{t('正在加载…','Loading…')}</p>}
    {data && <Form key={data.version} submit={async form => {
      const details = Object.fromEntries(employeeDetails.map(k => [k,value(form,k).trim()]));
      const payout = Object.fromEntries(payoutFields.map(k => [k,value(form,k).trim()]));
      const count = payoutFields.filter(k => payout[k]).length;
      if (count && count !== 3) throw new Error(t('请填全开户行、收款户名和账号','Enter the bank, account holder and number.'));
      if (!count && data.fields.accountNumber) throw new Error(t('请填写新的收款资料','Enter replacement payout details.'));
      const result = await api<{pending:boolean}>('employee-profile',{...details,version:data.version,
        payout:count ? payout : undefined,cancelPending:!count && !!data.pending});
      saved(result.pending);
    }}>
      {!data.version && data.fields.employeeName && <p>{t('已从绑定的应聘记录预填，请核对后保存。','Check the details from your linked application before saving.')}</p>}
      <div className="staff-form-row staff-actions">{employeeDetails.map(field)}</div>
      <h3>{t('收款资料','Payout details')}</h3>
      <p className="staff-muted">{t('收款资料经超级管理员审核后生效。','Payout changes take effect after super administrator approval.')}</p>
      {data.fields.accountNumber && <p>{t('当前收款账号','Current account')} {masked(data.fields.accountNumber)}</p>}
      {data.pending && <p role="status">{t('以下收款资料待审核','The payout details below are pending review.')}</p>}
      {data.rejected && <p role="alert">{t('上次收款资料未通过审核，请重新填写。','Payout changes were declined. Please resubmit.')}</p>}
      <div className="staff-form-row staff-actions">{payoutFields.map(field)}</div>
      <div className="staff-actions"><Button type="submit">{t('保存','Save')}</Button></div>
    </Form>}
  </WorkspaceDialog>;
}

export function PayoutReviews({members,reload}:{members:Member[];reload:()=>void}) {
  const t = useT();
  const [selected,setSelected] = useState<Member>();
  if (!members.length) return null;
  return <section className="staff-feed">
    <h2>{t('收款资料待审核','Pending payout changes')}</h2>
    {members.map(member => <article key={member.userId} className="workspace-member-row">
      <span>{member.name} (ID {member.userId})</span>
      <Button variant="secondary" onClick={() => setSelected(member)}>{t('审核收款资料','Review payout')}</Button>
    </article>)}
    {selected && <PayoutDialog member={selected} close={() => setSelected(undefined)} reload={reload} />}
  </section>;
}

function PayoutDialog({member,close,reload}:{member:Member;close:()=>void;reload:()=>void}) {
  const t = useT();
  const {api} = useWorkspace();
  const labels = useProfileLabels();
  const [visible,setVisible] = useState(false);
  const review = useResource<{version:number;pending:EmployeePayout}>('payout-review?userId='+member.userId);
  const data = review.data;
  return <WorkspaceDialog title={t('审核收款资料','Review payout')} onClose={close}>
    <p>{member.name} (ID {member.userId})</p>
    <ErrorNotice error={review.error} retry={review.reload} />
    {data && <Form submit={async (_,action) => {
      if (action !== 'approve' && action !== 'reject') return;
      await api('payout-review',{userId:member.userId,version:data.version,approve:action === 'approve'});
      close();reload();
    }}>
      {payoutFields.map(k => <p key={k}>{labels[k]} {k === 'accountNumber' && !visible ? masked(data.pending[k]) : data.pending[k]}</p>)}
      <div className="staff-actions">
        <Button variant="secondary" onClick={() => setVisible(!visible)}>{visible ? t('隐藏账号','Hide account') : t('查看账号','Show account')}</Button>
        <Button type="submit" variant="secondary" value="reject">{t('退回','Decline')}</Button>
        <Button type="submit" value="approve">{t('确认启用','Approve')}</Button>
      </div>
    </Form>}
  </WorkspaceDialog>;
}
