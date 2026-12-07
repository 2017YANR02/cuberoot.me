'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { isTeacherProfileLink, teacherCardImageIds, teacherWidgetSource, type TeacherPhotoMeta, type TeacherProfileCustomBlock } from '@cuberoot/shared/platform';
import { CompactSelect } from '@/components/CompactSelect';
import { useT } from '@/hooks/useT';
import type { TeacherDirectoryEntry } from '@/lib/teacher-directory-api';
import { localDirectoryText } from '@/lib/teacher-directory-presentation';
import { cardIcons } from './teacher-profile-blocks';
import { TeacherPhotoPicker } from './TeacherPhotoPicker';

type EditProps = {
  block: TeacherProfileCustomBlock;
  images: TeacherDirectoryEntry['images'];
  onChange: (block: TeacherProfileCustomBlock) => void;
};

export function TeacherCardEditor({ block, images, language, onChange, onMedia }: EditProps & { language: 'zh' | 'en'; onMedia: () => void }) {
  const t = useT();
  const title = language === 'zh' ? 'titleZh' : 'titleEn';
  const body = language === 'zh' ? 'bodyZh' : 'bodyEn';
  const titleInput = useRef<HTMLInputElement>(null);
  const image = images.find(item => teacherCardImageIds(block).includes(item.id));
  useEffect(() => { titleInput.current?.focus({ preventScroll: true }); }, [block.id]);
  return <div className="card-writing" data-kind={block.kind} data-variant={block.variant}>
    {image && <div className="card-writing-cover">
      <img className="card-writing-photo" src={image.url} alt={localDirectoryText(image.captionZh, image.captionEn)} />
      <button type="button" className="card-writing-cover-action" onClick={onMedia} aria-label={t('更换素材', 'Change media')}><span>{t('更换素材', 'Change media')}</span></button>
    </div>}
    <div className="card-writing-text">
      <input className="card-writing-title" ref={titleInput} aria-label={t('组件标题', 'Card title')} placeholder={t('添加标题', 'Add a title')}
        value={block[title]} maxLength={120} onChange={event => onChange({ ...block, [title]: event.target.value })} />
      {block.kind === 'section' ? <input className="card-writing-body" aria-label={t('副标题', 'Subtitle')} placeholder={t('添加副标题', 'Add a subtitle')}
        value={block[body]} maxLength={1600} onChange={event => onChange({ ...block, [body]: event.target.value })} />
        : <textarea className="card-writing-body card-writing-textarea" data-card-excerpt rows={2} aria-label={t('组件正文', 'Card text')}
          placeholder={block.variant === 'editorial' ? t('写下引言…', 'Write a quotation…') : t('在这里写内容…', 'Write here…')}
          value={block[body]} maxLength={1600} onChange={event => onChange({ ...block, [body]: event.target.value })} />}
    </div>
  </div>;
}

function TeacherSourceField({ source, label, placeholder, onApply }: {
  source: string; label: string; placeholder: string; onApply: (value?: string) => void;
}) {
  const t = useT();
  const hintId = useId();
  const [draft, setDraft] = useState<{ source: string; value: string }>();
  const value = draft?.source === source ? draft.value : source;
  const candidate = value.trim();
  const invalid = Boolean(candidate && !teacherWidgetSource(candidate));
  const apply = () => {
    if (invalid) return;
    setDraft(undefined);
    if (candidate !== source) onApply(candidate || undefined);
  };

  return <label>
    <span>{label}</span>
    <input className="directory-field-control" aria-label={label} value={value} placeholder={placeholder} maxLength={2000}
      aria-invalid={invalid || undefined} aria-describedby={invalid ? hintId : undefined}
      onChange={event => setDraft({ source, value: event.target.value })}
      onBlur={apply}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Enter') {
          if (invalid || !(event.metaKey || event.ctrlKey)) event.preventDefault();
          apply();
        } else if (event.key === 'Escape' && value !== source) {
          event.preventDefault();
          setDraft(undefined);
        }
      }} />
    {invalid && <small id={hintId}>{t('数据源格式有误。画布保留原有内容。', 'The source format is invalid. The canvas keeps its existing content.')}</small>}
  </label>;
}

export function TeacherCardAssets({ block, images, onChange, onUpload, language, photoSpec, photoMeta }: EditProps & {
  onUpload?: () => void; language: 'zh' | 'en'; photoSpec: string; photoMeta?: TeacherPhotoMeta;
}) {
  const t = useT();
  const source = block.source?.trim() ?? '';
  const href = block.href?.trim() ?? '';
  const invalidLink = Boolean(href && !isTeacherProfileLink(href));
  const ids = teacherCardImageIds(block);
  const eyebrow = language === 'zh' ? 'eyebrowZh' : 'eyebrowEn';
  const label = language === 'zh' ? 'labelZh' : 'labelEn';
  const field = (name: 'href' | 'metric' | typeof eyebrow | typeof label, caption: string, placeholder?: string, error = false) =>
    <label><span>{caption}</span><input className="directory-field-control" value={block[name] ?? ''} aria-invalid={error || undefined}
      maxLength={name === 'href' ? 2000 : 80} placeholder={placeholder}
      onChange={event => onChange({ ...block, [name]: event.target.value })} />
      {error && <small>{t('请检查输入格式。', 'Check the format.')}</small>}</label>;
  const icons = {
    '': t('无', 'None'), image: t('图片', 'Image'), link: t('链接', 'Link'), quote: t('引言', 'Quote'), metric: t('指标', 'Metric'), map: t('地点', 'Location'),
    music: t('音乐', 'Music'), video: t('视频', 'Video'), globe: t('网站', 'Website'), book: t('书本', 'Book'),
  } satisfies Record<keyof typeof cardIcons | '', string>;
  const iconLabel = t('图标', 'Icon');
  const icon = block.icon && Object.hasOwn(icons, block.icon) ? block.icon as keyof typeof icons : '';
  return <div className="card-assets">
    <TeacherSourceField key={block.id} source={source} label={t('外部媒体地址', 'External media URL')} placeholder="https://"
      onApply={source => onChange({ ...block, source })} />
    {block.kind === 'card' &&
      <div className="card-assets-fields">
        {field(eyebrow, t('顶部标签', 'Eyebrow'))}
        <div className="directory-form-select"><span>{iconLabel}</span>
          <CompactSelect ariaLabel={iconLabel} value={icon} label={icons[icon]}
            items={Object.entries(icons).map(([value, label]) => ({ value, label }))}
            onChange={value => onChange({ ...block, icon: value || undefined })} showArrow />
        </div>
        {field('metric', t('指标值', 'Metric value'), '500+')}
        {field('href', t('跳转链接', 'Link destination'), 'https://', invalidLink)}
        {field(label, t('链接文字', 'Link label'))}
      </div>
    }
    <TeacherPhotoPicker photos={images} selected={ids} limit={8} label={t('卡片配图', 'Card photos')}
      recommendation={photoSpec} photoMeta={photoMeta} onUpload={onUpload}
      onChange={imageIds => onChange({ ...block, imageId: undefined, imageIds })} />
  </div>;
}
