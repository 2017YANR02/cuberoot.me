// Input is the existing 18-column PostgreSQL COPY text stream, grouped by
// event and ascending year. COPY escapes embedded tabs and newlines in values.
const emptyDetails = Array<string>(6).fill('\\N').join('\t');

export async function* compactAnnualPbDetails(chunks: AsyncIterable<string>): AsyncGenerator<string> {
  const previous = new Map<string, { year: number; details: string }>();
  let event: string | undefined;
  let year = 0;
  let remainder = '';
  function encode(line: string) {
    const fields = line.split('\t');
    if (fields.length !== 18) throw new Error('Expected 18 annual ranking columns');
    if (event !== fields[0]) {
      previous.clear();
      event = fields[0];
      year = 0;
    }
    const nextYear = Number(fields[1]);
    if (!Number.isSafeInteger(nextYear) || nextYear < year) throw new Error('Annual rows must be ordered by year within each event');
    year = nextYear;
    const person = fields[2];
    const details = fields.slice(12).join('\t');
    const anchor = previous.get(person);
    if (anchor && anchor.year < year && anchor.details === details) {
      return fields.slice(0, 12).join('\t') + '\t' + emptyDetails + '\t' + anchor.year;
    }
    if (details === emptyDetails) previous.delete(person);
    else previous.set(person, { year, details });
    return line + '\t\\N';
  }
  for await (const chunk of chunks) {
    const lines = (remainder + chunk).split('\n');
    remainder = lines.pop()!;
    if (lines.length) yield lines.map(encode).join('\n') + '\n';
  }
  if (remainder) yield encode(remainder) + '\n';
}
