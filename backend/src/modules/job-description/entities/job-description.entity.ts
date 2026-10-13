import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

export type JobDescriptionSourceType = 'pdf' | 'text';

@Entity('job_descriptions')
export class JobDescription {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Index()
  @Column()
  userId: string;

  @Column({ type: 'varchar' })
  sourceType: JobDescriptionSourceType;

  @Column({ type: 'varchar', nullable: true })
  companyName: string | null;

  @Column({ type: 'varchar', nullable: true })
  roleTitle: string | null;

  @Column({ type: 'text' })
  extractedText: string;

  @CreateDateColumn()
  createdAt: Date;
}
