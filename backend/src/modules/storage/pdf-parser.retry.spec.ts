import { UnprocessableEntityException } from '@nestjs/common';

jest.mock('pdf-parse/lib/pdf-parse.js', () => jest.fn());
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require('pdf-parse/lib/pdf-parse.js') as jest.Mock;
import { PdfParserService } from './pdf-parser.service';

describe('PdfParserService.extractText resilience', () => {
  const svc = new PdfParserService({ get: () => undefined } as never);
  const bytes = Buffer.from('%PDF-1.4 not really a pdf');
  beforeEach(() => pdfParse.mockReset());

  it('retries after a transient "bad XRef entry" failure and succeeds', async () => {
    pdfParse
      .mockRejectedValueOnce(new Error('bad XRef entry'))
      .mockResolvedValueOnce({ text: 'Jane Doe\nPython developer', numpages: 1 });
    await expect(svc.extractText(bytes)).resolves.toEqual({ text: 'Jane Doe\nPython developer', pages: 1 });
    expect(pdfParse).toHaveBeenCalledTimes(2);
  });

  it('parses a private copy of the bytes, never the caller\'s buffer', async () => {
    pdfParse.mockResolvedValue({ text: 'ok', numpages: 1 });
    await svc.extractText(bytes);
    expect(pdfParse.mock.calls[0][0]).not.toBe(bytes);
    expect(pdfParse.mock.calls[0][0].equals(bytes)).toBe(true);
  });

  it('gives a clean 422 after all attempts fail', async () => {
    pdfParse.mockRejectedValue(new Error('Invalid PDF structure'));
    await expect(svc.extractText(bytes)).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(pdfParse).toHaveBeenCalledTimes(3);
  });
});
