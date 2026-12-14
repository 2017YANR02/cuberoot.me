'use client';

import { useState } from 'react';
import { ErrorNotice, Form, useResource, useWorkspace } from '@app-foundation/workspace-ui';
import { useT } from '@/hooks/useT';
import { WorkspaceButton as Button, WorkspaceDialog } from './WorkspaceControls';

type Application = {id:string;name:string;position:string;email:string;suffix:string;date:string;linked:boolean};

export default function ApplicationLink({member,reload}:{member:{userId:number;name:string;applicationLinked?:boolean};reload:()=>void}) {
  const t = useT();
  const [open,setOpen] = useState(false);
  return <>
    <Button variant="secondary" onClick={() => setOpen(true)}>{member.applicationLinked ? t('已绑定应聘记录','Application linked') : t('绑定应聘记录','Link application')}</Button>
    {open && <LinkDialog {...member} close={() => setOpen(false)} saved={() => {
      setOpen(false);reload();
    }} />}
  </>;
}

function LinkDialog({userId,name,close,saved}:{userId:number;name:string;close:()=>void;saved:()=>void}) {
  const t = useT();
  const {api} = useWorkspace();
  const [query,setQuery] = useState('');
  const [selection,setSelection] = useState<string>();
  const {data,loading,error,reload} = useResource<Application[]>(`application-link?userId=${userId}&q=${encodeURIComponent(query)}`);
  const previous = data?.find(row => row.linked)?.id ?? '';
  const selected = selection ?? previous;
  return <WorkspaceDialog wide title={t('绑定应聘记录','Link application')} onClose={close}>
    <p>{name} (CubeRoot ID {userId})</p>
    <p className="staff-muted">{t('绑定后，员工首次填写个人资料时会看到该记录的姓名、手机和邮箱。已保存的资料保持不变。','Linking prefills the employee’s first profile with the applicant’s name, phone and email. Saved details stay unchanged.')}</p>
    <div className="staff-field"><input className="staff-input" type="search" autoComplete="off" maxLength={120}
      aria-label={t('搜索应聘记录','Find application')} placeholder={t('搜索姓名、手机或邮箱','Search name, phone or email')}
      value={query} onChange={e => {setQuery(e.target.value);setSelection(undefined);}} /></div>
    <ErrorNotice error={error} retry={reload} />
    {loading && <p role="status">{t('正在加载…','Loading…')}</p>}
    {data && !loading && !error && <Form submit={async () => {
      if (selected === previous) return;
      await api('application-link',{userId,applicationId:selected || null,previous:previous || null});
      saved();
    }}>
      {data.slice(0,50).map(row => <label key={row.id} className="staff-actions">
        <input type="radio" name="application" value={row.id} checked={selected === row.id} onChange={() => setSelection(row.id)} />
        <strong>{row.name}</strong> {row.position} {row.date.slice(0,10)} {row.email} ****{row.suffix}
        {row.linked && <span>{t('当前绑定','Linked')}</span>}
      </label>)}
      {!data.length && <p>{t('没有可绑定的应聘记录','No available applications')}</p>}
      {data.length > 50 && <p>{t('仅显示前 50 条，请缩小搜索范围。','Showing 50 results. Refine your search.')}</p>}
      {previous && <label><input type="radio" name="application" value="" checked={!selected} onChange={() => setSelection('')} />{t('解除绑定','Unlink')}</label>}
      <div className="staff-actions"><Button type="submit" disabled={previous === selected}>{selected ? t('确认绑定','Confirm link') : t('确认解绑','Confirm unlink')}</Button></div>
    </Form>}
  </WorkspaceDialog>;
}
