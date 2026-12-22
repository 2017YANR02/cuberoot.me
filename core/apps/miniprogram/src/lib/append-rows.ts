/** Use one setData patch for the new page. Sending the accumulated list on
 * every scroll makes the total work quadratic across the JS/view bridge. */
export function appendRows<T>(offset: number, rows: readonly T[], path: 'rows' | 'detail.history' = 'rows') {
  const patch: Record<string, T> = {};
  rows.forEach((row, i) => { patch[`${path}[${offset + i}]`] = row; });
  return patch;
}
