import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { AuthUserDto } from '@inventory/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { RedisService } from '../redis/redis.service';

const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly redis: RedisService,
  ) {}

  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return user;
  }

  private toAuthUser(user: { id: string; email: string; firstName: string; lastName: string; role: string }): AuthUserDto {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role as any,
    };
  }

  private signAccessToken(user: AuthUserDto) {
    return this.jwt.sign(
      { sub: user.id, email: user.email },
      {
        secret: this.config.get<string>('jwt.accessSecret'),
        expiresIn: this.config.get<string>('jwt.accessExpiresIn'),
      },
    );
  }

  private signRefreshToken(userId: string, jti: string) {
    return this.jwt.sign(
      { sub: userId, jti },
      {
        secret: this.config.get<string>('jwt.refreshSecret'),
        expiresIn: this.config.get<string>('jwt.refreshExpiresIn'),
      },
    );
  }

  private async issueSession(user: AuthUserDto) {
    const jti = randomUUID();
    await this.redis.set(`session:refresh:${user.id}:${jti}`, '1', 'EX', REFRESH_TTL_SECONDS);
    await this.redis.sadd(`session:user:${user.id}`, jti);
    const accessToken = this.signAccessToken(user);
    const refreshToken = this.signRefreshToken(user.id, jti);
    return { accessToken, refreshToken };
  }

  async login(email: string, password: string) {
    const user = await this.validateUser(email, password);
    const authUser = this.toAuthUser(user);
    const tokens = await this.issueSession(authUser);
    return { user: authUser, ...tokens };
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string; jti: string };
    try {
      payload = this.jwt.verify(refreshToken, {
        secret: this.config.get<string>('jwt.refreshSecret'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const sessionKey = `session:refresh:${payload.sub}:${payload.jti}`;
    const exists = await this.redis.get(sessionKey);
    if (!exists) {
      throw new UnauthorizedException('Session expired or revoked');
    }

    await this.redis.del(sessionKey);
    await this.redis.srem(`session:user:${payload.sub}`, payload.jti);

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('User not found or inactive');
    }

    const authUser = this.toAuthUser(user);
    const tokens = await this.issueSession(authUser);
    return { user: authUser, ...tokens };
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      try {
        const payload = this.jwt.decode(refreshToken) as { sub: string; jti: string } | null;
        if (payload?.jti) {
          await this.redis.del(`session:refresh:${payload.sub}:${payload.jti}`);
          await this.redis.srem(`session:user:${payload.sub}`, payload.jti);
          return;
        }
      } catch {
        // fall through to full revoke
      }
    }
    await this.revokeAllSessions(userId);
  }

  async revokeAllSessions(userId: string) {
    const jtis = await this.redis.smembers(`session:user:${userId}`);
    if (jtis.length > 0) {
      await this.redis.del(...jtis.map((jti) => `session:refresh:${userId}:${jti}`));
    }
    await this.redis.del(`session:user:${userId}`);
  }
}
