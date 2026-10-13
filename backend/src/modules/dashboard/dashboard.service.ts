import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Resume } from '../resume/entities/resume.entity';
import { Analysis } from '../analysis/entities/analysis.entity';
import { ATSResult } from '../ats/entities/ats-result.entity';
import { Comparison } from '../comparison/entities/comparison.entity';

const RANGES: Record<string, number | null> = { '7d': 7, '30d': 30, '90d': 90, all: null };

const avg = (nums: number[]) => (nums.length ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : 0);

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Resume) private readonly resumeRepo: Repository<Resume>,
    @InjectRepository(Analysis) private readonly analysisRepo: Repository<Analysis>,
    @InjectRepository(ATSResult) private readonly atsRepo: Repository<ATSResult>,
    @InjectRepository(Comparison) private readonly comparisonRepo: Repository<Comparison>,
  ) {}

  /** Oldest -> newest completed ATS scores for the user. */
  private async atsScores(userId: string, since?: Date) {
    const qb = this.atsRepo
      .createQueryBuilder('a')
      .innerJoin('a.resume', 'r')
      .where('r.userId = :userId', { userId })
      .andWhere('a.status = :status', { status: 'completed' })
      .select(['a.id', 'a.atsScore', 'a.createdAt'])
      .orderBy('a.createdAt', 'ASC');
    if (since) qb.andWhere('a.createdAt >= :since', { since });
    return (await qb.getMany()).filter((a) => a.atsScore !== null);
  }

  private async matchScores(userId: string, since?: Date) {
    const qb = this.comparisonRepo
      .createQueryBuilder('c')
      .innerJoin('c.resume', 'r')
      .where('r.userId = :userId', { userId })
      .andWhere('c.status = :status', { status: 'completed' })
      .select(['c.id', 'c.overallMatchScore', 'c.createdAt'])
      .orderBy('c.createdAt', 'ASC');
    if (since) qb.andWhere('c.createdAt >= :since', { since });
    return (await qb.getMany()).filter((c) => c.overallMatchScore !== null);
  }

  async getSummary(userId: string) {
    const [totalResumes, analysisCount, ats, matches, latestAnalysis] = await Promise.all([
      this.resumeRepo.count({ where: { userId } }),
      this.analysisRepo.count({ where: { status: 'completed', resume: { userId } } }),
      this.atsScores(userId),
      this.matchScores(userId),
      this.analysisRepo.findOne({
        where: { status: 'completed', resume: { userId } },
        order: { createdAt: 'DESC' },
      }),
    ]);

    const atsValues = ats.map((a) => a.atsScore as number);
    const matchValues = matches.map((c) => c.overallMatchScore as number);
    // Delta = how much the newest score improved on the very first one (0 until there are two).
    const delta = (values: number[]) => (values.length >= 2 ? values[values.length - 1] - values[0] : 0);

    return {
      totalResumes,
      totalAnalyses: analysisCount + ats.length + matches.length,
      averageAtsScore: avg(atsValues),
      averageMatchScore: avg(matchValues),
      atsScoreDelta: delta(atsValues),
      matchScoreDelta: delta(matchValues),
      /** Latest scores for the dashboard radar chart; null parts when not yet run. */
      latest:
        latestAnalysis || atsValues.length
          ? {
              grammarScore: latestAnalysis?.grammarScore ?? null,
              readabilityScore: latestAnalysis?.readabilityScore ?? null,
              professionalismScore: latestAnalysis?.professionalismScore ?? null,
              atsScore: atsValues.length ? atsValues[atsValues.length - 1] : null,
            }
          : null,
    };
  }

  /** Daily averages of ATS and match scores. `null` means no measurement that day. */
  async getTrends(userId: string, range: string) {
    if (!(range in RANGES)) {
      throw new BadRequestException(`range must be one of: ${Object.keys(RANGES).join(', ')}`);
    }
    const days = RANGES[range];
    const since = days ? new Date(Date.now() - days * 24 * 60 * 60 * 1000) : undefined;

    const [ats, matches] = await Promise.all([this.atsScores(userId, since), this.matchScores(userId, since)]);

    const byDay = new Map<string, { ats: number[]; match: number[] }>();
    const bucket = (d: Date) => {
      const key = d.toISOString().slice(0, 10);
      if (!byDay.has(key)) byDay.set(key, { ats: [], match: [] });
      return byDay.get(key)!;
    };
    ats.forEach((a) => bucket(a.createdAt).ats.push(a.atsScore as number));
    matches.forEach((c) => bucket(c.createdAt).match.push(c.overallMatchScore as number));

    return [...byDay.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, v]) => ({
        date,
        atsScore: v.ats.length ? avg(v.ats) : null,
        matchScore: v.match.length ? avg(v.match) : null,
      }));
  }
}
