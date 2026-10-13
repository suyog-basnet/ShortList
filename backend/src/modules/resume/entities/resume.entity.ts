import { Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('resumes')
export class Resume {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Index()
  @Column()
  userId: string;

  @Column()
  originalFilename: string;

  @Column()
  storagePath: string;

  @Column({ type: 'text', nullable: true })
  extractedText: string | null;

  @Column({ default: false })
  isScanned: boolean;

  @CreateDateColumn()
  createdAt: Date;

  // Child rows (Analysis, ATSResult, Comparison, ...) reference this entity with ON DELETE CASCADE.
}
