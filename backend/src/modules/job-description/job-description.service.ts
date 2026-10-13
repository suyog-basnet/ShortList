import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JobDescription } from './entities/job-description.entity';
import { UploadJobDescriptionDto } from './dto/upload-job-description.dto';
import { PdfParserService } from '../storage/pdf-parser.service';
import { normalizePlainText } from '../storage/text-cleaner';

const MIN_TEXT_CHARS = 50;
const MAX_TEXT_CHARS = 30_000;
const MAX_JOBS_PER_USER = 100;

export interface JobDescriptionResponse {
  id: string;
  companyName: string | null;
  roleTitle: string | null;
  sourceType: 'pdf' | 'text';
  createdAt: Date;
}

const toResponse = (j: JobDescription): JobDescriptionResponse => ({
  id: j.id,
  companyName: j.companyName,
  roleTitle: j.roleTitle,
  sourceType: j.sourceType,
  createdAt: j.createdAt,
});

@Injectable()
export class JobDescriptionService {
  constructor(
    @InjectRepository(JobDescription) private readonly jobDescRepo: Repository<JobDescription>,
    private readonly pdfParser: PdfParserService,
  ) {}

  /** Accepts either a PDF file or pasted text (file wins if both are sent). */
  async upload(
    userId: string,
    dto: UploadJobDescriptionDto,
    file?: Express.Multer.File,
  ): Promise<JobDescriptionResponse> {
    if ((await this.jobDescRepo.count({ where: { userId } })) >= MAX_JOBS_PER_USER) {
      throw new ConflictException(`You can store up to ${MAX_JOBS_PER_USER} job descriptions. Delete one first.`);
    }

    let text: string;
    let sourceType: 'pdf' | 'text';
    if (file) {
      // JD PDFs are not retained; only the extracted text is stored.
      text = (await this.pdfParser.extract(file.buffer)).text;
      sourceType = 'pdf';
    } else if (dto.text && dto.text.trim()) {
      text = normalizePlainText(dto.text);
      sourceType = 'text';
    } else {
      throw new BadRequestException('Provide either a PDF file or the job description text');
    }

    if (text.length < MIN_TEXT_CHARS) {
      throw new UnprocessableEntityException('That job description is too short to analyze. Add more detail.');
    }

    const saved = await this.jobDescRepo.save(
      this.jobDescRepo.create({
        userId,
        sourceType,
        companyName: dto.companyName || null,
        roleTitle: dto.roleTitle || null,
        extractedText: text.slice(0, MAX_TEXT_CHARS),
      }),
    );
    return toResponse(saved);
  }

  async findAllForUser(userId: string): Promise<JobDescriptionResponse[]> {
    const rows = await this.jobDescRepo.find({
      where: { userId },
      select: { id: true, companyName: true, roleTitle: true, sourceType: true, createdAt: true },
      order: { createdAt: 'DESC' },
    });
    return rows.map(toResponse);
  }

  async findOneForUser(userId: string, id: string): Promise<JobDescriptionResponse> {
    return toResponse(await this.getEntityForUser(userId, id));
  }

  /** Internal: full entity including extracted text. Enforces ownership. */
  async getEntityForUser(userId: string, id: string): Promise<JobDescription> {
    const job = await this.jobDescRepo.findOne({ where: { id, userId } });
    if (!job) throw new NotFoundException('Job description not found');
    return job;
  }

  async remove(userId: string, id: string) {
    const job = await this.getEntityForUser(userId, id);
    await this.jobDescRepo.delete({ id: job.id });
    return { deleted: true };
  }
}
