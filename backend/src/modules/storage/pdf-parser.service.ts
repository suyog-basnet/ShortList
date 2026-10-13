import { execFile } from 'child_process';
import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import * as path from 'path';
import { promisify } from 'util';
import { Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { cleanExtractedText } from './text-cleaner';

// `pdf-parse`'s package entry runs a debug routine when it thinks it is the main module;
// importing the implementation file directly avoids that.
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse: (data: Buffer) => Promise<{ text: string; numpages: number }> = require('pdf-parse/lib/pdf-parse.js');

const run = promisify(execFile);
const PDF_PARSE_ATTEMPTS = 3;

export interface ExtractedPdf {
  text: string;
  pages: number;
  isScanned: boolean;
}

/** PDF text extraction: `pdf-parse` first, OCR (poppler + tesseract) only when needed. */
@Injectable()
export class PdfParserService {
  private readonly logger = new Logger(PdfParserService.name);
  private readonly languages: string;
  private readonly maxOcrPages: number;

  constructor(config: ConfigService) {
    this.languages = config.get<string>('ocr.languages') ?? 'eng';
    this.maxOcrPages = config.get<number>('ocr.maxPages') ?? 4;
  }

  /** Full pipeline: parse -> clean -> OCR fallback if the PDF looks like a scan. */
  async extract(fileBuffer: Buffer): Promise<ExtractedPdf> {
    const { text, pages } = await this.extractText(fileBuffer);
    if (!this.isLikelyScanned(text, pages)) return { text, pages, isScanned: false };

    this.logger.log(`Little selectable text found (${text.length} chars / ${pages} pages); trying OCR`);
    const ocrText = await this.extractTextWithOcr(fileBuffer, pages);
    return { text: ocrText.length > text.length ? ocrText : text, pages, isScanned: true };
  }

  /**
   * Text-layer extraction only (no OCR).
   *
   * `pdf-parse` bundles an old pdf.js that intermittently throws "bad XRef entry" on perfectly
   * valid PDFs (typically the first parse after process start). An immediate retry on a fresh
   * copy of the bytes succeeds, so we retry before concluding the file is bad, and finally try
   * poppler's `pdftotext` (installed for OCR anyway) as an independent second opinion.
   */
  async extractText(fileBuffer: Buffer): Promise<{ text: string; pages: number }> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= PDF_PARSE_ATTEMPTS; attempt++) {
      try {
        const result = await pdfParse(Buffer.from(Uint8Array.from(fileBuffer)));
        const pages = result.numpages || 1;
        return { text: cleanExtractedText(result.text ?? '', pages), pages };
      } catch (err) {
        lastError = err;
        this.logger.debug(`pdf-parse attempt ${attempt}/${PDF_PARSE_ATTEMPTS} failed: ${(err as Error).message}`);
      }
    }

    const fallback = await this.extractWithPdftotext(fileBuffer);
    if (fallback) return fallback;

    this.logger.warn(`Giving up on PDF: ${(lastError as Error)?.message}`);
    throw new UnprocessableEntityException(
      'We could not read this PDF. It may be corrupted or password-protected.',
    );
  }

  /** Second-opinion text extraction via poppler. Returns null if unavailable or it fails. */
  private async extractWithPdftotext(fileBuffer: Buffer): Promise<{ text: string; pages: number } | null> {
    const dir = await fs.mkdtemp(path.join(tmpdir(), 'shortlist-pdf-'));
    try {
      const pdfPath = path.join(dir, 'in.pdf');
      await fs.writeFile(pdfPath, fileBuffer);
      const { stdout } = await run('pdftotext', ['-layout', '-enc', 'UTF-8', pdfPath, '-'], {
        timeout: 30_000,
        maxBuffer: 10 * 1024 * 1024,
      });
      const pages = Math.max(1, (stdout.match(/\f/g) ?? []).length);
      const text = cleanExtractedText(stdout, pages);
      return text ? { text, pages } : null;
    } catch {
      return null;
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }

  /** Heuristic: a real text resume has hundreds of characters per page. */
  isLikelyScanned(extractedText: string, pages = 1): boolean {
    const visibleChars = extractedText.replace(/\s/g, '').length;
    return visibleChars < 100 * Math.max(1, pages);
  }

  /** OCR fallback for scanned/non-selectable PDFs. Needs `pdftoppm` and `tesseract` on PATH. */
  async extractTextWithOcr(fileBuffer: Buffer, pages = 1): Promise<string> {
    const dir = await fs.mkdtemp(path.join(tmpdir(), 'shortlist-ocr-'));
    try {
      const pdfPath = path.join(dir, 'in.pdf');
      await fs.writeFile(pdfPath, fileBuffer);

      const lastPage = Math.max(1, Math.min(pages, this.maxOcrPages));
      await run('pdftoppm', ['-r', '200', '-l', String(lastPage), '-png', pdfPath, path.join(dir, 'page')], {
        timeout: 60_000,
      });

      const images = (await fs.readdir(dir)).filter((f) => f.endsWith('.png')).sort();
      const chunks: string[] = [];
      for (const image of images) {
        const { stdout } = await run('tesseract', [path.join(dir, image), 'stdout', '-l', this.languages], {
          timeout: 90_000,
          maxBuffer: 10 * 1024 * 1024,
        });
        chunks.push(stdout);
      }
      return cleanExtractedText(chunks.join('\n\n'), 1);
    } catch (err) {
      const e = err as NodeJS.ErrnoException;
      if (e.code === 'ENOENT') {
        this.logger.error('OCR requested but poppler-utils/tesseract are not installed on this host');
        throw new UnprocessableEntityException(
          'This looks like a scanned PDF and OCR is not available on the server. Please upload a PDF with selectable text.',
        );
      }
      this.logger.error(`OCR failed: ${e.message}`);
      throw new UnprocessableEntityException('We could not extract text from this scanned PDF.');
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }
}
