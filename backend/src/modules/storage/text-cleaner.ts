const BULLET_CHARS = '•●▪■◦‣∙·○◆▸►➢✓✔';
const BULLET_LINE = new RegExp(`^\\s*[${BULLET_CHARS}]\\s*`);
const PAGE_NUMBER_LINE = /^\s*(page\s*)?\d{1,3}(\s*(of|\/)\s*\d{1,3})?\s*$/i;

/**
 * Cleans raw text extracted from a PDF so it is stable input for the LLM:
 * normalizes newlines/whitespace/bullets, joins words hyphenated across line breaks,
 * and drops page numbers plus headers/footers repeated on every page.
 *
 * @param raw   text as returned by pdf-parse (or OCR)
 * @param pages number of pages in the source document (enables header/footer removal)
 */
export function cleanExtractedText(raw: string, pages = 1): string {
  let text = raw
    .replace(/\r\n?/g, '\n')
    // control chars (keep \n and \t), zero-width chars, BOM, soft hyphen
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\u200B-\u200D\u2060\uFEFF\u00AD]/g, '')
    .replace(/\u00A0/g, ' ');

  // "develop-\nment" -> "development"
  text = text.replace(/([A-Za-z])-\n([a-z])/g, '$1$2');

  let lines = text.split('\n').map((line) =>
    line
      .replace(/\t+/g, ' ')
      .replace(/ {2,}/g, ' ')
      .replace(BULLET_LINE, '• ')
      .replace(/^\s*[-*]\s+(?=\S)/, '• ')
      .trim(),
  );

  lines = lines.filter((line) => !PAGE_NUMBER_LINE.test(line));

  if (pages >= 2) {
    // A short line that shows up (at least) once per page is a running header/footer.
    const counts = new Map<string, number>();
    for (const line of lines) {
      const key = line.trim();
      if (key.length >= 3 && key.length <= 80 && !key.startsWith('•')) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    const repeated = new Set([...counts].filter(([, n]) => n >= pages).map(([k]) => k));
    lines = lines.filter((line) => !repeated.has(line.trim()));
  }

  return lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Light normalization for text the user pasted directly (no PDF artefacts to repair). */
export function normalizePlainText(raw: string): string {
  return raw
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .split('\n')
    .map((l) => l.replace(/[ \t]{2,}/g, ' ').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
