'use client';

/**
 * 会员联系方式:用于到期续费提醒 / 万一 WCA 登录失效时人工找回会员资格。可留空。
 */
import { useState } from 'react';
import { Check } from '@app-foundation/icons/lucide';
import { tr } from '@/i18n/tr';
import { setMyContact, type Membership } from '@/lib/membership-api';

interface Props {
  membership: Membership;
  onSaved: (m: Membership) => void;
  isZh: boolean;
}

const KINDS = [
  { v: 'email', zh: '邮箱', en: 'Email', placeholder: { zh: '邮箱地址', en: 'Email address' } },
  { v: 'wechat', zh: '微信', en: 'WeChat', placeholder: { zh: '微信号', en: 'WeChat ID' } },
  { v: 'qq', zh: 'QQ', en: 'QQ', placeholder: { zh: 'QQ 号', en: 'QQ number' } },
  { v: 'phone', zh: '手机', en: 'Phone', placeholder: { zh: '手机号', en: 'Phone number' } },
  { v: 'other', zh: '其他', en: 'Other', placeholder: { zh: '其他联系方式', en: 'Other contact details' } },
];

export default function MemberContact({ membership, onSaved }: Props) {
  const [contact, setContact] = useState(membership.contact ?? '');
  const [kind, setKind] = useState(membership.contactKind ?? 'email');
  const contactLabel = tr((KINDS.find(k => k.v === kind) ?? KINDS[0]).placeholder);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setSaving(true); setErr(null); setSaved(false);
    try {
      const trimmed = contact.trim();
      const r = await setMyContact({ contact: trimmed || null, contactKind: trimmed ? kind : null });
      onSaved(r.membership);
      setSaved(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mem-contact">
      <h3 className="mem-contact-title">{tr({ zh: '续费提醒联系方式', en: 'Contact for renewal reminders'
    })}</h3>
      <p className="mem-contact-hint">
        {tr({
          zh: '选填。我们会在到期前提醒你续费，也可以在你无法使用 WCA 登录时帮你找回 Pro 资格。',
          en: 'Optional. We use this to send renewal reminders and help you recover your membership if you can no longer sign in with WCA.'
        })}
      </p>
      <div className="mem-contact-row">
        <select value={kind} onChange={(e) => { setKind(e.target.value); setSaved(false); }}
          aria-label={tr({ zh: '联系方式类型', en: 'Contact method' })} className="mem-contact-kind">
          {KINDS.map((k) => <option key={k.v} value={k.v}>{tr(k)}</option>)}
        </select>
        <input
          className="mem-contact-input"
          value={contact}
          onChange={(e) => { setContact(e.target.value); setSaved(false); }}
          aria-label={contactLabel}
          placeholder={contactLabel}
          maxLength={200}
        />
        <button className="mem-contact-save" onClick={() => void save()} disabled={saving}>
          {saved ? <Check size={14} /> : saving ? '…' : tr({ zh: '保存', en: 'Save'
        })}
        </button>
      </div>
      {err && <div className="mem-pay-err">{err}</div>}
    </section>
  );
}
