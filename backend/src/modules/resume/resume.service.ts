import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Resume } from './entities/resume.entity';
import { StorageService } from '../storage/storage.service';
import { PdfParserService } from '../storage/pdf-parser.service';

const MIN_TEXT_CHARS = 100;
const MAX_RESUMES_PER_USER = 50;

export interface ResumeResponse {
  id: string;
  originalFilename: string;
  isScanned: boolean;
  createdAt: Date;
}

const toResponse = (r: Resume): ResumeResponse => ({
  id: r.id,
  originalFilename: r.originalFilename,
  isScanned: r.isScanned,
  createdAt: r.createdAt,
});

/** Multer decodes multipart filenames as latin1; browsers send UTF-8. */
function cleanFilename(name: string): string {
  const decoded = Buffer.from(name, 'latin1').toString('utf8');
  const base = decoded.replace(/[\\/]/g, '_').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  return (base || 'resume.pdf').slice(0, 200);
}

@Injectable()
export class ResumeService {
  constructor(
    @InjectRepository(Resume) private readonly resumeRepo: Repository<Resume>,
    private readonly storage: StorageService,
    private readonly pdfParser: PdfParserService,
  ) {}

  async upload(userId: string, file: Express.Multer.File): Promise<ResumeResponse> {
    if ((await this.resumeRepo.count({ where: { userId } })) >= MAX_RESUMES_PER_USER) {
      throw new ConflictException(`You can store up to ${MAX_RESUMES_PER_USER} resumes. Delete one to upload another.`);
    }

    const { text, isScanned } = await this.pdfParser.extract(file.buffer);
    if (text.length < MIN_TEXT_CHARS) {
      throw new UnprocessableEntityException(
        'We could not extract enough readable text from this PDF. Please upload a text-based resume.',
      );
    }

    const storagePath = await this.storage.saveFile(file);
    try {
      const resume = await this.resumeRepo.save(
        this.resumeRepo.create({
          userId,
          originalFilename: cleanFilename(file.originalname),
          storagePath,
          extractedText: text,
          isScanned,
        }),
      );
      return toResponse(resume);
    } catch (err) {
      await this.storage.deleteFile(storagePath);
      throw err;
    }
  }

  async findAllForUser(userId: string): Promise<ResumeResponse[]> {
    const rows = await this.resumeRepo.find({
      where: { userId },
      select: { id: true, originalFilename: true, isScanned: true, createdAt: true },
      order: { createdAt: 'DESC' },
    });
    return rows.map(toResponse);
  }

  async findOneForUser(userId: string, id: string): Promise<ResumeResponse> {
    return toResponse(await this.getEntityForUser(userId, id));
  }

  /** Internal: the full entity (including extracted text) for AI features. Enforces ownership. */
  async getEntityForUser(userId: string, id: string): Promise<Resume> {
    const resume = await this.resumeRepo.findOne({ where: { id, userId } });
    if (!resume) throw new NotFoundException('Resume not found');
    return resume;
  }

  /** Cheap ownership check that doesn't load the extracted text. */
  async assertOwnedBy(userId: string, id: string): Promise<void> {
    if (!(await this.resumeRepo.exist({ where: { id, userId } }))) {
      throw new NotFoundException('Resume not found');
    }
  }

  /** Internal: returns the resume's extracted text, or fails if none was stored. */
  async getTextForUser(userId: string, id: string): Promise<string> {
    const resume = await this.getEntityForUser(userId, id);
    if (!resume.extractedText) throw new UnprocessableEntityException('This resume has no extracted text');
    return resume.extractedText;
  }

  async remove(userId: string, id: string) {
    const resume = await this.getEntityForUser(userId, id);
    await this.resumeRepo.delete({ id: resume.id }); // DB cascades remove analyses, ATS results, etc.
    await this.storage.deleteFile(resume.storagePath);
    return { deleted: true };
  }

  /** Used when deleting an account: remove stored files and all resume rows. */
  async removeAllForUser(userId: string): Promise<void> {
    const resumes = await this.resumeRepo.find({ where: { userId }, select: { id: true, storagePath: true } });
    await Promise.all(resumes.map((r) => this.storage.deleteFile(r.storagePath)));
    await this.resumeRepo.delete({ userId });
  }
}
