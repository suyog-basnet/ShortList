import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Resume } from '../../resume/entities/resume.entity';

@Entity('career_suggestions')
export class CareerSuggestion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Index()
  @Column()
  userId: string;

  @ManyToOne(() => Resume, { onDelete: 'SET NULL', nullable: true })
  resume: Resume | null;

  @Column({ type: 'uuid', nullable: true })
  resumeId: string | null;

  @Column({ type: 'jsonb', nullable: true })
  missingSkills: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  recommendedCourses: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  recommendedCertifications: string[] | null;

  @Column({ type: 'jsonb', nullable: true })
  technologiesToLearn: string[] | null;

  @Column({ type: 'text', nullable: true })
  suggestedCareerPath: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
