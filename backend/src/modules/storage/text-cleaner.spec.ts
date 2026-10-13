import { cleanExtractedText, normalizePlainText } from './text-cleaner';

describe('cleanExtractedText', () => {
  it('normalizes bullets, whitespace and newlines', () => {
    const out = cleanExtractedText('Skills\r\n●   Python\r\n-  Docker\r\n\r\n\r\n\r\nEducation');
    expect(out).toBe('Skills\n• Python\n• Docker\n\nEducation');
  });

  it('joins words hyphenated across line breaks', () => {
    expect(cleanExtractedText('Built a dis-\ntributed system')).toBe('Built a distributed system');
  });

  it('removes page numbers and strips control/zero-width characters', () => {
    expect(cleanExtractedText('Hello\u200B world\n2\nPage 3 of 4\nBye\u0000')).toBe('Hello world\nBye');
  });

  it('drops headers/footers that repeat on every page but keeps unique lines', () => {
    const raw = ['Jane Doe - Resume', 'Experience', 'Jane Doe - Resume', 'Projects', 'Jane Doe - Resume'].join('\n');
    expect(cleanExtractedText(raw, 3)).toBe('Experience\nProjects');
    expect(cleanExtractedText(raw, 1)).toContain('Jane Doe - Resume');
  });
});

describe('normalizePlainText', () => {
  it('collapses spacing without touching content lines', () => {
    expect(normalizePlainText('  A   b\r\n\r\n\r\nC  ')).toBe('A b\n\nC');
  });
});
