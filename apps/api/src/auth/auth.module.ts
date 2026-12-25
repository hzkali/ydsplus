import {
  Body,
  ConflictException,
  Controller,
  Global,
  HttpCode,
  Injectable,
  Module,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { REFERRAL_REWARD_DAYS } from '@ydsplus/shared';
import { config } from '../config.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EntitlementsService } from '../entitlements/entitlements.service.js';
import { JwtAuthGuard, JwtPayload, RolesGuard } from './guards.js';
import type { User } from '../generated/prisma/client.js';

export class RegisterDto {
  @IsEmail() email: string;
  @IsString() @MinLength(8) @MaxLength(128) password: string;
  @IsOptional() @IsString() @MaxLength(80) name?: string;
  @IsOptional() @IsString() @MaxLength(32) referralCode?: string;
}

export class LoginDto {
  @IsEmail() email: string;
  @IsString() password: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly entitlements: EntitlementsService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new ConflictException('Bu e-posta ile kayıtlı bir hesap var.');
    }
    const referrer = dto.referralCode
      ? await this.prisma.user.findUnique({ where: { referralCode: dto.referralCode.toUpperCase() } })
      : null;

    const user = await this.prisma.user.create({
      data: {
        email,
        name: dto.name,
        passwordHash: await bcrypt.hash(dto.password, 12),
        referralCode: randomBytes(4).toString('hex').toUpperCase(),
        referredById: referrer?.id,
      },
    });

    if (referrer) {
      // Referans ödülü: iki tarafa 7 gün Premium
      for (const userId of [user.id, referrer.id]) {
        await this.entitlements.grant({
          userId,
          planCode: 'premium',
          days: REFERRAL_REWARD_DAYS,
          source: 'referral',
          externalId: `referral:${user.id}:${userId}`,
        });
      }
    }
    return this.issueToken(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!user?.passwordHash || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('E-posta veya şifre hatalı.');
    }
    if (user.suspendedAt) throw new UnauthorizedException('Hesap askıya alınmış.');
    return this.issueToken(user);
  }

  private async issueToken(user: User) {
    const payload: JwtPayload = { sub: user.id, role: user.role };
    return { accessToken: await this.jwt.signAsync(payload), user: { id: user.id, email: user.email, name: user.name } };
  }
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  // TODO: POST /auth/oauth/google ve /auth/oauth/apple — ID token doğrulama
}

@Global()
@Module({
  imports: [JwtModule.register({ secret: config.jwtSecret, signOptions: { expiresIn: '30d' } })],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, RolesGuard],
  exports: [JwtModule, JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
