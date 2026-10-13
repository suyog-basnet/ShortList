import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Resume } from '../../resume/entities/resume.entity';
import { JobDescription } from '../../job-description/entities/job-description.entity';

export type InterviewCategory = 'behavioral' | 'technical' | 'hr';
export type InterviewDifficulty = 'easy' | 'medium' | 'hard';

@Entity('interview_questions')
export class InterviewQuestion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Resume, { onDelete: 'CASCADE' })
  resume: Resume;

  @Index()
  @Column()
  resumeId: string;

  @ManyToOne(() => JobDescription, { onDelete: 'SET NULL', nullable: true })
  jobDescription: JobDescription | null;

  @Column({ type: 'uuid', nullable: true })
  jobDescriptionId: string | null;

  @Column({ type: 'varchar' })
  category: InterviewCategory;

  @Column({ type: 'varchar' })
  difficulty: InterviewDifficulty;

  @Column({ type: 'text' })
  question: string;

  @Column({ type: 'text', nullable: true })
  suggestedAnswerNotes: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
