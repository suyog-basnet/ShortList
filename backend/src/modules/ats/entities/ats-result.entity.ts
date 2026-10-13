import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Resume } from '../../resume/entities/resume.entity';
import { JobStatus } from '../../analysis/entities/analysis.entity';

@Entity('ats_results')
export class ATSResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Resume, { onDelete: 'CASCADE' })
  resume: Resume;

  @Index()
  @Column()
  resumeId: string;

  @Column({ type: 'varchar', default: 'processing' })
  status: JobStatus;

  @Column({ type: 'int', nullable: true })
  atsScore: number | null;

  @Column({ type: 'text', nullable: true })
  reasoning: string | null;

  @Column({ type: 'jsonb', nullable: true })
  strongKeywords: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  missingKeywords: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  sectionsDetected: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  sectionsMissing: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  keywordDensity: Record<string, number> | null;

  @Column({ type: 'jsonb', nullable: true })
  suggestions: string[] | null;

  @CreateDateColumn()
  createdAt: Date;
}
