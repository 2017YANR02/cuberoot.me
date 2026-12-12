'use client';
import { DocumentFormattingToolbar as FormattingToolbar } from '@app-foundation/collaborative-documents/document-formatting';
import { tr } from '@/i18n/tr';
export { DocumentCanvas, DocumentTool } from '@app-foundation/collaborative-documents/document-formatting';
export function DocumentFormattingToolbar(props: Omit<React.ComponentProps<typeof FormattingToolbar>, 'tr'>) {
  return <FormattingToolbar {...props} tr={tr} />;
}
