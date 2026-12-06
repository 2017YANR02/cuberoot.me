import { PassThrough } from 'node:stream';
import { createElement, Suspense } from 'react';
import { renderToPipeableStream, renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';
import I18nProvider from '@/i18n/I18nProvider';
import { useLang } from '@/i18n/tr';
import { useT } from '@/hooks/useT';
import { directoryModeLabel, localDirectoryText } from '@/lib/teacher-directory-presentation';

it('keeps the teacher profile locale when another route renders before its streamed content', async () => {
  let ready = false;
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  function Fields() {
    const t = useT();
    const lang = useLang();
    if (!ready) throw gate;
    return createElement('div', null, [
      t('返回讲师名录', 'Back to teachers'),
      localDirectoryText('林知远', 'Lin Zhiyuan', lang),
      directoryModeLabel('online', lang),
    ].join(' | '));
  }
  const html = await new Promise<string>((resolve, reject) => {
    const stream = renderToPipeableStream(createElement(I18nProvider, { initialLang: 'zh', children:
      createElement(Suspense, { fallback: null }, createElement(Fields)) }), {
      onShellReady() {
        const output = new PassThrough();
        let result = '';
        output.setEncoding('utf8').on('data', chunk => { result += chunk; }).on('end', () => resolve(result)).on('error', reject);
        stream.pipe(output);
        renderToString(createElement(I18nProvider, { initialLang: 'en', children: null }));
        ready = true;
        release();
      },
      onError: reject,
    });
  });
  expect(html).toContain('返回讲师名录 | 林知远 | 线上教学');
});
