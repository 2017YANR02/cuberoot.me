'use client';

import { TEACHER_IDENTITY_PRESETS, type IdentityPreset, type ProfileGridRect } from '@cuberoot/shared/platform';
import { identityPresets, identitySize, type GridColumns } from '@/lib/teacher-bento-layout';
import { tr } from '@/i18n/tr';
import { useT } from '@/hooks/useT';

const labels = {
  signature: { zh: '文字署名', en: 'Signature' },
  essay: { zh: '作者小传', en: 'Author bio' },
  byline: { zh: '头像横卡', en: 'Byline' },
  portrait: { zh: '肖像竖卡', en: 'Portrait' },
  feature: { zh: '人物横幅', en: 'Feature' },
} as const;

export function TeacherIdentityPresets({ size, onChange, image, columns }: {
  size?: Pick<ProfileGridRect, 'w' | 'h'>; onChange: (value: IdentityPreset) => void; image?: string; columns: GridColumns;
}) {
  const t = useT();
  return <section className="studio-shelf identity-presets" aria-label={t('名片推荐尺寸', 'Suggested card sizes')}>
    {identityPresets.map(key => {
      const dimensions = identitySize(key, columns), hasPhoto = TEACHER_IDENTITY_PRESETS[key].photo;
      return <button key={key} type="button" className="identity-preset-button" data-preset={key} aria-pressed={size?.w === dimensions.w && size.h === dimensions.h} onClick={() => onChange(key)}>
        <span className="identity-mini" aria-hidden>
          {hasPhoto && <i>{image && <img src={image} alt="" />}</i>}
          <span><b/><em/></span>
        </span>
        <strong>{tr(labels[key])}</strong><small>{dimensions.w} × {dimensions.h}</small>
      </button>;
    })}
  </section>;
}
