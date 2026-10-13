import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Resume } from '../../resume/entities/resume.entity';
import { JobDescription } from '../../job-description/entities/job-description.entity';

@Entity('cover_letters')
export class CoverLetter {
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

  @Column()
  companyName: string;

  @Column()
  roleTitle: string;

  @Column()
  tone: string;

  @Column({ type: 'text', nullable: true })
  content: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
