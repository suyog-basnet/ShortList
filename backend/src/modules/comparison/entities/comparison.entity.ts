import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Resume } from '../../resume/entities/resume.entity';
import { JobDescription } from '../../job-description/entities/job-description.entity';
import { JobStatus } from '../../analysis/entities/analysis.entity';

@Entity('comparisons')
export class Comparison {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Resume, { onDelete: 'CASCADE' })
  resume: Resume;

  @Index()
  @Column()
  resumeId: string;

  @ManyToOne(() => JobDescription, { onDelete: 'CASCADE' })
  jobDescription: JobDescription;

  @Column()
  jobDescriptionId: string;

  @Column({ type: 'varchar', default: 'processing' })
  status: JobStatus;

  @Column({ type: 'int', nullable: true })
  overallMatchScore: number | null;

  @Column({ type: 'jsonb', nullable: true })
  matchingSkills: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  missingSkills: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  missingKeywords: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  suggestedKeywords: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  recommendedCertifications: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  recommendedProjects: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  relevantTechnologies: string[] | null;

  @Column({ type: 'int', nullable: true })
  educationMatch: number | null;

  @Column({ type: 'int', nullable: true })
  experienceMatch: number | null;

  @Column({ type: 'int', nullable: true })
  softSkillsMatch: number | null;

  @Column({ type: 'int', nullable: true })
  technicalSkillsMatch: number | null;

  /** Per-category evidence shown in the detailed comparison table. */
  @Column({ type: 'jsonb', nullable: true })
  categoryDetails: Record<string, { resume: string; jd: string }> | null;

  @CreateDateColumn()
  createdAt: Date;
}
