import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { RefreshToken } from '../auth/entities/refresh-token.entity';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ResumeService } from '../resume/resume.service';

const BCRYPT_COST = 12;
// A real bcrypt hash of a random string, generated once at startup; compared against when the email is unknown so
// that login timing doesn't reveal which emails are registered.
const DUMMY_HASH = bcrypt.hashSync(randomUUID(), BCRYPT_COST);

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  createdAt: Date;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    @InjectRepository(RefreshToken) private readonly tokensRepo: Repository<RefreshToken>,
    private readonly resumeService: ResumeService,
  ) {}

  private normalizeEmail(email: string) {
    return email.trim().toLowerCase();
  }

  private toProfile(user: User): UserProfile {
    return { id: user.id, email: user.email, fullName: user.fullName, createdAt: user.createdAt };
  }

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { email: this.normalizeEmail(email) } });
  }

  findById(id: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { id } });
  }

  exists(id: string): Promise<boolean> {
    return this.usersRepo.exist({ where: { id } });
  }

  private async hashPassword(password: string) {
    if (Buffer.byteLength(password, 'utf8') > 72) {
      throw new BadRequestException('Password must be at most 72 bytes long');
    }
    return bcrypt.hash(password, BCRYPT_COST);
  }

  /** Constant-ish time check: also burns a bcrypt compare when the user doesn't exist. */
  async verifyPassword(user: User | null, password: string): Promise<boolean> {
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    return ok && !!user;
  }

  async createUser(input: { email: string; fullName: string; password: string }): Promise<User> {
    const email = this.normalizeEmail(input.email);
    if (await this.usersRepo.exist({ where: { email } })) {
      throw new ConflictException('An account with this email already exists');
    }
    const passwordHash = await this.hashPassword(input.password);
    try {
      return await this.usersRepo.save(
        this.usersRepo.create({ email, fullName: input.fullName.trim(), passwordHash }),
      );
    } catch (err) {
      // Two simultaneous registrations can both pass the check above; the unique index decides.
      if ((err as { code?: string }).code === '23505') {
        throw new ConflictException('An account with this email already exists');
      }
      throw err;
    }
  }

  async getProfile(userId: string): Promise<UserProfile> {
    const user = await this.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    return this.toProfile(user);
  }

  async updateProfile(userId: string, dto: UpdateUserDto): Promise<UserProfile> {
    const user = await this.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    if (dto.email !== undefined) {
      const email = this.normalizeEmail(dto.email);
      if (email !== user.email) {
        if (await this.usersRepo.exist({ where: { email } })) {
          throw new ConflictException('An account with this email already exists');
        }
        user.email = email;
      }
    }
    if (dto.fullName !== undefined) user.fullName = dto.fullName.trim();

    try {
      return this.toProfile(await this.usersRepo.save(user));
    } catch (err) {
      if ((err as { code?: string }).code === '23505') {
        throw new ConflictException('An account with this email already exists');
      }
      throw err;
    }
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    if (!(await this.verifyPassword(user, dto.currentPassword))) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    if (dto.currentPassword === dto.newPassword) {
      throw new BadRequestException('New password must be different from the current password');
    }
    user.passwordHash = await this.hashPassword(dto.newPassword);
    await this.usersRepo.save(user);
    // Sign out every other session.
    await this.tokensRepo.update({ userId, revoked: false }, { revoked: true });
    return { updated: true };
  }

  async deleteAccount(userId: string) {
    // Remove stored PDF files first; DB rows are removed by FK cascades when the user row goes.
    await this.resumeService.removeAllForUser(userId);
    await this.usersRepo.delete({ id: userId });
    return { deleted: true };
  }
}
