import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Resume } from '../../resume/entities/resume.entity';

export type JobStatus = 'processing' | 'completed' | 'failed';

@Entity('analyses')
export class Analysis {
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
  grammarScore: number | null;

  @Column({ type: 'int', nullable: true })
  readabilityScore: number | null;

  @Column({ type: 'int', nullable: true })
  professionalismScore: number | null;

  @Column({ type: 'int', nullable: true })
  overallScore: number | null;

  @Column({ type: 'jsonb', nullable: true })
  strengths: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  weaknesses: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  weakBulletPoints: { original: string; issue: string }[] | null;

  @Column({ type: 'jsonb', nullable: true })
  repeatedWords: { word: string; count: number }[] | null;

  @Column({ type: 'jsonb', nullable: true })
  formattingSuggestions: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  rawAiResponse: Record<string, unknown> | null;

  @CreateDateColumn()
  createdAt: Date;
}
