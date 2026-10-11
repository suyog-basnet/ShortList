import {
  BadRequestException,
  Injectable,
  PipeTransform,
  UnsupportedMediaTypeException,
} from '@nestjs/common';

/**
 * Validates an uploaded file is really a PDF (declared mime type AND magic bytes —
 * the mime type alone is client-controlled). Size is enforced by Multer limits
 * configured from MAX_UPLOAD_SIZE_MB.
 */
@Injectable()
export class PdfFilePipe implements PipeTransform<Express.Multer.File | undefined> {
  constructor(private readonly required = true) {}

  transform(file: Express.Multer.File | undefined) {
    if (!file) {
      if (this.required) {
        throw new BadRequestException('A PDF file is required (multipart field name: "file")');
      }
      return file;
    }
    if (file.mimetype !== 'application/pdf') {
      throw new UnsupportedMediaTypeException('Only PDF files are accepted');
    }
    // The PDF header may be preceded by a little junk, but must be within the first KB.
    if (!file.buffer || !file.buffer.subarray(0, 1024).includes('%PDF-')) {
      throw new UnsupportedMediaTypeException('The uploaded file is not a valid PDF');
    }
    return file;
  }
}
