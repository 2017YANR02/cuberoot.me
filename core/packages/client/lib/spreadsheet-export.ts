import { saveBlob, safeFilename } from '@app-foundation/collaborative-documents/spreadsheet-export';
export { buildSpreadsheetXlsx, parseSpreadsheetFile, exportSpreadsheetXlsx, buildSpreadsheetCsv, exportSpreadsheetCsv, escapeSpreadsheetTextCell } from '@app-foundation/collaborative-documents/spreadsheet-export';
import { calculateSpreadsheetFormulas } from '@/lib/spreadsheet-formulas';
import { cellAddress, columnLabel, formatSpreadsheetCellValue, usedBounds, type SpreadsheetSheet } from '@/lib/spreadsheet-model';

export async function buildSpreadsheetPdf(title: string, sheet: SpreadsheetSheet, allSheets: SpreadsheetSheet[] = [sheet]): Promise<Blob> {
  const [{ jsPDF }, fonts] = await Promise.all([import('jspdf'), import('@/lib/pdf-fonts')]);
  const bounds = usedBounds(sheet.cells);
  const calculated = calculateSpreadsheetFormulas(allSheets);
  if (calculated.error) throw new Error(calculated.error);
  const rawText = Object.values(sheet.cells).join(' ');
  const pdf = new jsPDF({ orientation: bounds.columns > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4', compress: true });
  await fonts.loadPdfFonts(pdf);
  const cjk = fonts.hasCjk(rawText + title + sheet.name);
  if (cjk) await fonts.ensureCjkFont(pdf);
  const font = cjk ? fonts.FONT_CJK : fonts.FONT_SANS;
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 28;
  const rowHeight = 18;
  const columnsPerPage = Math.max(1, Math.min(bounds.columns, Math.floor((pageWidth - margin * 2 - 28) / 82)));
  const rowsPerPage = Math.max(1, Math.floor((pageHeight - margin * 2 - 42) / rowHeight) - 1);
  let firstPage = true;
  for (let columnStart = 0; columnStart < bounds.columns; columnStart += columnsPerPage) {
    for (let rowStart = 0; rowStart < bounds.rows; rowStart += rowsPerPage) {
      if (!firstPage) pdf.addPage();
      firstPage = false;
      pdf.setFont(font, 'bold'); pdf.setFontSize(11); pdf.setTextColor(28, 30, 34);
      pdf.text(`${title} — ${sheet.name}`, margin, margin);
      const tableTop = margin + 18;
      const indexWidth = 28;
      const cellWidth = (pageWidth - margin * 2 - indexWidth) / columnsPerPage;
      const rowEnd = Math.min(bounds.rows, rowStart + rowsPerPage);
      const columnEnd = Math.min(bounds.columns, columnStart + columnsPerPage);
      pdf.setFont(font, 'normal'); pdf.setFontSize(7.5);
      for (let row = rowStart - 1; row < rowEnd; row += 1) {
        const y = tableTop + (row - rowStart + 1) * rowHeight;
        for (let column = columnStart - 1; column < columnEnd; column += 1) {
          const x = margin + (column < columnStart ? 0 : indexWidth + (column - columnStart) * cellWidth);
          const width = column < columnStart ? indexWidth : cellWidth;
          pdf.setDrawColor(190, 194, 201); pdf.rect(x, y, width, rowHeight);
          const raw = row >= rowStart && column >= columnStart ? sheet.cells[cellAddress(row, column)] || '' : '';
          const value = row < rowStart
            ? column < columnStart ? '' : columnLabel(column)
            : column < columnStart ? String(row + 1)
              : formatSpreadsheetCellValue(raw, calculated.values[sheet.id]?.[cellAddress(row, column)], sheet.styles[cellAddress(row, column)] || {}, 'zh-CN');
          const text = pdf.splitTextToSize(value, width - 5)[0] || '';
          pdf.text(text, x + 2.5, y + 12, { baseline: 'alphabetic' });
        }
      }
    }
  }
  return pdf.output('blob');
}

export async function exportSpreadsheetPdf(title: string, sheet: SpreadsheetSheet, allSheets: SpreadsheetSheet[] = [sheet]): Promise<void> {
  saveBlob(await buildSpreadsheetPdf(title, sheet, allSheets), safeFilename(`${title}-${sheet.name}`, 'pdf'));
}
