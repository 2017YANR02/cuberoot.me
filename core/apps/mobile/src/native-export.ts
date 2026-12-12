import { registerPlugin } from '@capacitor/core';
const files = registerPlugin<{ exportFile(options: { text?: string; pdfBase64?: string; filename: string; mime: string }): Promise<{ completed: boolean }> }>('NativeFiles');
export async function exportNativeFile(text: string, filename: string, mime: string): Promise<void> {
  const result = await files.exportFile({ text, filename, mime });
  if (!result.completed) throw new DOMException('Export cancelled', 'AbortError');
}

export async function exportNativePdf(pdf: Blob, filename: string): Promise<void> {
  const pdfBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(pdf);
  });
  const result = await files.exportFile({ pdfBase64, filename, mime: 'application/pdf' });
  if (!result.completed) throw new DOMException('Export cancelled', 'AbortError');
}
