import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDate,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { SUPPORT_MAX_GRANT_DAYS } from '@ydsplus/shared';
import { CurrentUser, JwtAuthGuard, Roles, RolesGuard, type AuthUser } from '../auth/guards.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EntitlementsService } from '../entitlements/entitlements.service.js';
import { GiftCodesModule } from '../gift-codes/gift-codes.module.js';
import { GiftCodesService, MAX_CODES_PER_BATCH } from '../gift-codes/gift-codes.service.js';
import type { Prisma } from '../generated/prisma/client.js';

/** Date vb. değerleri düz JSON'a çevirir. */
function toJson(v: unknown): Prisma.InputJsonValue | undefined {
  return v === undefined || v === null ? undefined : (JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue);
}

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  log(entry: { adminId: string; action: string; target: string; oldValue?: unknown; newValue?: unknown; note?: string }) {
    return this.prisma.auditLog.create({
      data: {
        adminId: entry.adminId,
        action: entry.action,
        target: entry.target,
        oldValue: toJson(entry.oldValue),
        newValue: toJson(entry.newValue),
        note: entry.note,
      },
    });
  }
}

// ───────────── DTO'lar ─────────────

export class CreateGrantDto {
  @IsString() planCode: string; // premium | plus
  /** Boş bırakılırsa süresiz (destek rolü süresiz tanımlayamaz) */
  @IsOptional() @IsInt() @Min(1) @Max(3650) days?: number;
  @IsString() @MaxLength(500) note: string;
}

export class ExtendGrantDto {
  @IsInt() @Min(1) @Max(3650) days: number;
  @IsString() @MaxLength(500) note: string;
}

export class RevokeGrantDto {
  @IsString() @MaxLength(500) note: string;
}

export class CreateGiftCodesDto {
  @IsString() planCode: string;
  @IsInt() @Min(1) @Max(MAX_CODES_PER_BATCH) count: number;
  @IsOptional() @IsInt() @Min(1) durationDays?: number;
  @IsOptional() @IsInt() @Min(1) usageLimit?: number;
  @IsOptional() @Type(() => Date) @IsDate() expiresAt?: Date;
  @IsOptional() @IsBoolean() newUsersOnly?: boolean;
  @IsOptional() @IsString() @MaxLength(100) emailDomain?: string;
  @IsOptional() @IsString() @MaxLength(100) campaign?: string;
  @IsOptional() @IsUUID() organizationId?: string;
}

// ───────────── Kontrolcüler ─────────────

const GRANT_ADMIN_ROLES = ['support'] as const; // super_admin her zaman geçer

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminGrantsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
    private readonly audit: AuditService,
  ) {}

  /** Destek rolü en fazla 30 gün tanımlayabilir/uzatabilir; süresiz yalnızca super_admin. */
  private checkSupportLimit(admin: AuthUser, days: number | null) {
    if (admin.role === 'super_admin') return;
    if (days === null || days > SUPPORT_MAX_GRANT_DAYS) {
      throw new ForbiddenException(`Destek rolü en fazla ${SUPPORT_MAX_GRANT_DAYS} gün tanımlayabilir.`);
    }
  }

  @Get('users')
  @Roles(...GRANT_ADMIN_ROLES)
  async searchUsers(@Query('q') q = '') {
    if (q.trim().length < 3) throw new BadRequestException('En az 3 karakter girin.');
    return this.prisma.user.findMany({
      where: { OR: [{ email: { contains: q.trim(), mode: 'insensitive' } }, { id: q.trim() }] },
      select: { id: true, email: true, name: true, createdAt: true, suspendedAt: true },
      take: 20,
    });
  }

  @Get('users/:id/grants')
  @Roles(...GRANT_ADMIN_ROLES)
  async listGrants(@Param('id', ParseUUIDPipe) userId: string) {
    return {
      effective: await this.entitlements.getForUser(userId),
      entitlements: await this.prisma.entitlement.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: { grantedBy: { select: { email: true } } },
      }),
    };
  }

  /** POST /admin/users/:id/grants — manuel hediye paket tanımlama */
  @Post('users/:id/grants')
  @Roles(...GRANT_ADMIN_ROLES)
  async createGrant(
    @CurrentUser() admin: AuthUser,
    @Param('id', ParseUUIDPipe) userId: string,
    @Body() dto: CreateGrantDto,
  ) {
    const days = dto.days ?? null;
    this.checkSupportLimit(admin, days);
    if (!(await this.prisma.user.findUnique({ where: { id: userId } }))) throw new NotFoundException('Kullanıcı yok.');

    const grant = await this.entitlements.grant({
      userId,
      planCode: dto.planCode,
      days,
      source: 'admin_grant',
      grantedById: admin.id,
      note: dto.note,
    });
    await this.audit.log({ adminId: admin.id, action: 'grant.create', target: `user:${userId}`, newValue: grant, note: dto.note });
    // TODO: "Sana Premium hediye edildi" push + e-posta (bildirim servisi)
    return grant;
  }

  @Post('grants/:id/extend')
  @Roles(...GRANT_ADMIN_ROLES)
  async extendGrant(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ExtendGrantDto) {
    this.checkSupportLimit(admin, dto.days);
    const { before, after } = await this.entitlements.extend(id, dto.days);
    await this.audit.log({ adminId: admin.id, action: 'grant.extend', target: `user:${before.userId}`, oldValue: before, newValue: after, note: dto.note });
    return after;
  }

  @Post('grants/:id/revoke')
  @Roles(...GRANT_ADMIN_ROLES)
  async revokeGrant(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: RevokeGrantDto) {
    const target = await this.prisma.entitlement.findUnique({ where: { id } });
    if (!target) throw new NotFoundException('Hak bulunamadı.');
    if (['stripe', 'app_store', 'play'].includes(target.source)) {
      throw new BadRequestException('Ücretli abonelikler ödeme sağlayıcısından iptal/iade edilmeli.');
    }
    const { before, after } = await this.entitlements.revoke(id);
    await this.audit.log({ adminId: admin.id, action: 'grant.revoke', target: `user:${before.userId}`, oldValue: before, newValue: after, note: dto.note });
    return after;
  }
}

@Controller('admin/gift-codes')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AdminGiftCodesController {
  constructor(
    private readonly giftCodes: GiftCodesService,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** POST /admin/gift-codes/batch — kod üretici */
  @Post('batch')
  @Roles('marketing')
  async batch(@CurrentUser() admin: AuthUser, @Body() dto: CreateGiftCodesDto) {
    const codes = await this.giftCodes.createBatch({
      planCode: dto.planCode,
      count: dto.count,
      durationDays: dto.durationDays ?? null,
      usageLimit: dto.usageLimit ?? null,
      expiresAt: dto.expiresAt ?? null,
      newUsersOnly: dto.newUsersOnly ?? false,
      emailDomain: dto.emailDomain ?? null,
      campaign: dto.campaign ?? null,
      organizationId: dto.organizationId ?? null,
      createdById: admin.id,
    });
    await this.audit.log({
      adminId: admin.id,
      action: 'gift_code.batch',
      target: `campaign:${dto.campaign ?? '-'}`,
      newValue: { ...dto, created: codes.length },
    });
    return codes;
  }

  @Post(':id/disable')
  @Roles('marketing')
  async disable(@CurrentUser() admin: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const code = await this.prisma.giftCode.update({ where: { id }, data: { disabled: true } });
    await this.audit.log({ adminId: admin.id, action: 'gift_code.disable', target: `gift_code:${id}` });
    return code;
  }

  /** Kullanım raporu */
  @Get()
  @Roles('marketing', 'support')
  list(@Query('campaign') campaign?: string) {
    return this.prisma.giftCode.findMany({
      where: campaign ? { campaign } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { plan: { select: { code: true } }, _count: { select: { redemptions: true } } },
    });
  }
}

@Module({
  imports: [GiftCodesModule],
  controllers: [AdminGrantsController, AdminGiftCodesController],
  providers: [AuditService],
})
export class AdminModule {}
