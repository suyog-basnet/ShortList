import { PdfParserService } from './pdf-parser.service';

describe('PdfParserService.isLikelyScanned', () => {
  const svc = new PdfParserService({ get: () => undefined } as never);
  it('flags near-empty text as scanned', () => expect(svc.isLikelyScanned('  \n a ', 2)).toBe(true));
  it('accepts a normal text resume', () => expect(svc.isLikelyScanned('word '.repeat(300), 1)).toBe(false));
  it('scales the threshold with page count', () => expect(svc.isLikelyScanned('word '.repeat(30), 5)).toBe(true));
});
