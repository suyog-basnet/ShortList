import { Module } from '@nestjs/common';
import { StorageService } from './storage.service';
import { PdfParserService } from './pdf-parser.service';

@Module({
  providers: [StorageService, PdfParserService],
  exports: [StorageService, PdfParserService],
})
export class StorageModule {}
