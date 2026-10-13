import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Resume } from '../../resume/entities/resume.entity';

export type SnapshotType = 'analysis' | 'ats' | 'comparison';

@Index(['userId', 'createdAt'])
@Entity('resume_history')
export class ResumeHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column()
  userId: string;

  @ManyToOne(() => Resume, { onDelete: 'CASCADE' })
  resume: Resume;

  @Column()
  resumeId: string;

  @Column({ type: 'varchar' })
  snapshotType: SnapshotType;

  @Column()
  referenceId: string;

  @Column({ type: 'int' })
  scoreAtTime: number;

  @CreateDateColumn()
  createdAt: Date;
}
