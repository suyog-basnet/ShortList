import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ResumeHistory, SnapshotType } from './entities/resume-history.entity';
import { Analysis } from '../analysis/entities/analysis.entity';
import { ATSResult } from '../ats/entities/ats-result.entity';
import { Comparison } from '../comparison/entities/comparison.entity';

export interface HistoryEntryResponse {
  id: string;
  resumeId: string;
  resumeName: string;
  snapshotType: SnapshotType;
  referenceId: string;
  scoreAtTime: number;
  /** Change vs. the previous snapshot of the same type for the same resume (null for the first). */
  delta: number | null;
  createdAt: Date;
}

@Injectable()
export class HistoryService {
  constructor(
    @InjectRepository(ResumeHistory) private readonly historyRepo: Repository<ResumeHistory>,
    @InjectRepository(Analysis) private readonly analysisRepo: Repository<Analysis>,
    @InjectRepository(ATSResult) private readonly atsRepo: Repository<ATSResult>,
    @InjectRepository(Comparison) private readonly comparisonRepo: Repository<Comparison>,
  ) {}

  /** Called by Analysis/ATS/Comparison services when a run completes. */
  async record(userId: string, resumeId: string, snapshotType: SnapshotType, referenceId: string, score: number) {
    await this.historyRepo.save(
      this.historyRepo.create({ userId, resumeId, snapshotType, referenceId, scoreAtTime: score }),
    );
  }

  async findAllForUser(userId: string, page: number, limit: number) {
    const safePage = Number.isFinite(page) ? Math.max(1, Math.floor(page)) : 1;
    const safeLimit = Number.isFinite(limit) ? Math.min(50, Math.max(1, Math.floor(limit))) : 20;

    // LAG() runs over the user's full history *before* LIMIT/OFFSET, so deltas stay correct on every page.
    const items: HistoryEntryResponse[] = await this.historyRepo.query(
      `SELECT * FROM (
         SELECT h.id, h."resumeId", r."originalFilename" AS "resumeName", h."snapshotType",
                h."referenceId", h."scoreAtTime", h."createdAt",
                h."scoreAtTime" - LAG(h."scoreAtTime") OVER (
                  PARTITION BY h."resumeId", h."snapshotType" ORDER BY h."createdAt"
                ) AS delta
         FROM resume_history h
         JOIN resumes r ON r.id = h."resumeId"
         WHERE h."userId" = $1
       ) t
       ORDER BY t."createdAt" DESC
       LIMIT $2 OFFSET $3`,
      [userId, safeLimit, (safePage - 1) * safeLimit],
    );
    const total = await this.historyRepo.count({ where: { userId } });
    return { items, total, page: safePage, limit: safeLimit };
  }

  /** Side-by-side diff of two history entries of the same type. `scoreDiff` = b - a. */
  async compare(userId: string, aId: string, bId: string) {
    const [a, b] = await Promise.all([this.getOwned(userId, aId), this.getOwned(userId, bId)]);
    if (a.snapshotType !== b.snapshotType) {
      throw new BadRequestException('Only entries of the same type can be compared');
    }
    const [aDetails, bDetails] = await Promise.all([this.loadDetails(a), this.loadDetails(b)]);
    return {
      a: { entry: a, details: aDetails },
      b: { entry: b, details: bDetails },
      scoreDiff: b.scoreAtTime - a.scoreAtTime,
    };
  }

  /** Deletes the history entry only; the underlying analysis/ATS/comparison row is kept. */
  async remove(userId: string, id: string) {
    const result = await this.historyRepo.delete({ id, userId });
    if (!result.affected) throw new NotFoundException('History entry not found');
    return { deleted: true };
  }

  private async getOwned(userId: string, id: string) {
    const entry = await this.historyRepo.findOne({ where: { id, userId } });
    if (!entry) throw new NotFoundException('History entry not found');
    return entry;
  }

  private async loadDetails(entry: ResumeHistory) {
    const repo =
      entry.snapshotType === 'analysis' ? this.analysisRepo : entry.snapshotType === 'ats' ? this.atsRepo : this.comparisonRepo;
    const row = (await (repo as Repository<Analysis | ATSResult | Comparison>).findOne({
      where: { id: entry.referenceId },
    })) as (Record<string, unknown> & { rawAiResponse?: unknown }) | null;
    if (!row) return null; // the underlying record may have been removed
    const { rawAiResponse: _omit, ...rest } = row;
    return rest;
  }
}
