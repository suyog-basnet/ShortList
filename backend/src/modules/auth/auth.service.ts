import { createHash, randomUUID } from 'crypto';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { RefreshToken } from './entities/refresh-token.entity';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';

interface RefreshTokenPayload {
  sub: string;
  jti: string;
  typ: 'refresh';
}

export interface AuthSession {
  user: { id: string; email: string; fullName: string };
  accessToken: string;
  refreshToken: string;
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

/**
 * Access tokens: short-lived JWTs, sent as Bearer tokens.
 * Refresh tokens: long-lived JWTs whose `jti` is the id of a row in `refresh_tokens`; only a
 * SHA-256 of the token is stored. Every refresh rotates the token; presenting an already
 * rotated/revoked token is treated as theft and revokes all of that user's sessions.
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    @InjectRepository(RefreshToken) private readonly tokens: Repository<RefreshToken>,
  ) {}

  async register(dto: RegisterDto): Promise<AuthSession> {
    const user = await this.users.createUser(dto);
    return this.issueSession(user);
  }

  async login(dto: LoginDto): Promise<AuthSession> {
    const user = await this.users.findByEmail(dto.email);
    const ok = await this.users.verifyPassword(user, dto.password);
    if (!user || !ok) throw new UnauthorizedException('Invalid email or password');

    // Housekeeping: drop this user's expired refresh tokens.
    await this.tokens.delete({ userId: user.id, expiresAt: LessThan(new Date()) });
    return this.issueSession(user);
  }

  async refresh(dto: RefreshTokenDto): Promise<AuthSession> {
    const payload = await this.verifyRefreshToken(dto.refreshToken, false);
    const row = await this.tokens.findOne({ where: { id: payload.jti } });

    if (!row || row.userId !== payload.sub || row.tokenHash !== sha256(dto.refreshToken)) {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (row.revoked) return this.rejectReuse(row.userId);

    // Atomic rotation: only one concurrent request can flip revoked false -> true.
    const rotated = await this.tokens.update({ id: row.id, revoked: false }, { revoked: true });
    if (rotated.affected !== 1) return this.rejectReuse(row.userId);

    const user = await this.users.findById(payload.sub);
    if (!user) throw new UnauthorizedException('Invalid refresh token');
    return this.issueSession(user);
  }

  async logout(dto: RefreshTokenDto) {
    try {
      // Expired tokens are fine here: logging out should always succeed.
      const payload = await this.verifyRefreshToken(dto.refreshToken, true);
      await this.tokens.update(
        { id: payload.jti, userId: payload.sub, tokenHash: sha256(dto.refreshToken) },
        { revoked: true },
      );
    } catch {
      // Unknown/invalid token: nothing to revoke. Logout is idempotent.
    }
    return { loggedOut: true };
  }

  // ---- helpers ---------------------------------------------------------------------------

  private async rejectReuse(userId: string): Promise<never> {
    this.logger.warn(`Refresh token reuse detected for user ${userId}; revoking all sessions`);
    await this.tokens.update({ userId, revoked: false }, { revoked: true });
    throw new UnauthorizedException('Session is no longer valid. Please log in again.');
  }

  private async verifyRefreshToken(token: string, ignoreExpiration: boolean): Promise<RefreshTokenPayload> {
    try {
      const payload = await this.jwt.verifyAsync<RefreshTokenPayload>(token, {
        secret: this.config.getOrThrow<string>('jwt.refreshSecret'),
        ignoreExpiration,
      });
      if (payload.typ !== 'refresh' || !payload.jti || !payload.sub) throw new Error('wrong token type');
      return payload;
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async issueSession(user: User): Promise<AuthSession> {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, typ: 'access' },
      {
        secret: this.config.getOrThrow<string>('jwt.accessSecret'),
        expiresIn: this.config.getOrThrow<string>('jwt.accessExpiresIn'),
      },
    );

    const jti = randomUUID();
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, jti, typ: 'refresh' },
      {
        secret: this.config.getOrThrow<string>('jwt.refreshSecret'),
        expiresIn: this.config.getOrThrow<string>('jwt.refreshExpiresIn'),
      },
    );
    const { exp } = this.jwt.decode(refreshToken) as { exp: number };

    await this.tokens.save(
      this.tokens.create({ id: jti, userId: user.id, tokenHash: sha256(refreshToken), expiresAt: new Date(exp * 1000) }),
    );

    return {
      user: { id: user.id, email: user.email, fullName: user.fullName },
      accessToken,
      refreshToken,
    };
  }
}
