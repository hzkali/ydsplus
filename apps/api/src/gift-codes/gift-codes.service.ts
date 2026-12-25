import { BadRequestException, HttpException, HttpStatus, Injectable } from '@nestjs/common';
import {
  generateGiftCode,
  normalizeGiftCode,
  REDEEM_ERROR_MESSAGES_TR,
  RedeemError,
  validateRedemption,
} from '@ydsplus/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { EntitlementsService } from '../entitlements/entitlements.service.js';
import { FailedAttemptLimiter } from './attempt-limiter.js';

export class RedeemException extends HttpException {
  constructor(code: RedeemError | 'CODE_NOT_FOUND' | 'TOO_MANY_ATTEMPTS', status = HttpStatus.BAD_REQUEST) {
    super({ error: code, message: REDEEM_ERROR_MESSAGES_TR[code] }, status);
  }
}

export interface CreateCodesInput {
  planCode: string;
  count: number;
  durationDays: number | null;
  usageLimit: number | null;
  expiresAt: Date | null;
  newUsersOnly: boolean;
  emailDomain: string | null;
  campaign: string | null;
  organizationId: string | null;
  createdById: string;
}

export const MAX_CODES_PER_BATCH = 1000;

@Injectable()
export class GiftCodesService {
  readonly limiter = new FailedAttemptLimiter();

  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
  ) {}

  async redeem(userId: string, rawCode: string, now = new Date()) {
    if (this.limiter.isBlocked(userId, now.getTime())) {
      throw new RedeemException('TOO_MANY_ATTEMPTS', HttpStatus.TOO_MANY_REQUESTS);
    }
    const fail = (code: RedeemError | 'CODE_NOT_FOUND'): never => {
      this.limiter.recordFailure(userId, now.getTime());
      throw new RedeemException(code);
    };

    const code = await this.prisma.giftCode.findUnique({
      where: { code: normalizeGiftCode(rawCode) },
      include: { plan: true },
    });
    if (!code) return fail('CODE_NOT_FOUND');

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const [historyCount, alreadyRedeemed] = await Promise.all([
      this.prisma.entitlement.count({ where: { userId } }),
      this.prisma.codeRedemption.findUnique({ where: { codeId_userId: { codeId: code.id, userId } } }),
    ]);
    const error = validateRedemption(
      code,
      { email: user.email, hasEntitlementHistory: historyCount > 0, alreadyRedeemedThisCode: !!alreadyRedeemed },
      now,
    );
    if (error) return fail(error);

    const entitlement = await this.prisma
      .$transaction(async (tx) => {
      // Eşzamanlı kullanımda limiti aşmamak için koşullu artırım
      const bumped = await tx.giftCode.updateMany({
        where: {
          id: code.id,
          ...(code.usageLimit !== null ? { usedCount: { lt: code.usageLimit } } : {}),
        },
        data: { usedCount: { increment: 1 } },
      });
      if (bumped.count === 0) throw new RedeemException('CODE_LIMIT_REACHED');

      await tx.codeRedemption.create({ data: { codeId: code.id, userId } });
      if (code.organizationId) {
        await tx.user.update({ where: { id: userId }, data: { organizationId: code.organizationId } });
      }
      return this.entitlements.grant(
        {
          userId,
          planCode: code.plan.code,
          days: code.durationDays,
          source: code.organizationId ? 'org' : 'gift_code',
          externalId: `${code.id}:${userId}`,
          note: code.campaign ?? undefined,
        },
        tx,
        now,
      );
      })
      .catch((err: unknown) => {
        // Aynı kullanıcının eşzamanlı iki isteği: benzersizlik ihlali → zaten kullanıldı
        if ((err as { code?: string }).code === 'P2002') throw new RedeemException('ALREADY_REDEEMED');
        throw err;
      });
    // Grant işlem içinde önbelleği temizledi; commit sonrası araya giren okumaya karşı tekrar temizle
    this.entitlements.invalidate(userId);

    return { tier: entitlement.tier, starts_at: entitlement.startsAt, ends_at: entitlement.endsAt };
  }

  async createBatch(input: CreateCodesInput) {
    if (!Number.isInteger(input.count) || input.count < 1 || input.count > MAX_CODES_PER_BATCH) {
      throw new BadRequestException(`Adet 1–${MAX_CODES_PER_BATCH} arasında olmalı.`);
    }
    const plan = await this.prisma.plan.findUnique({ where: { code: input.planCode } });
    if (!plan || plan.tier === 'free') throw new BadRequestException('Geçersiz paket.');

    const codes = new Set<string>();
    while (codes.size < input.count) codes.add(generateGiftCode());

    const data = [...codes].map((code) => ({
      code,
      planId: plan.id,
      durationDays: input.durationDays,
      usageLimit: input.usageLimit,
      expiresAt: input.expiresAt,
      newUsersOnly: input.newUsersOnly,
      emailDomain: input.emailDomain,
      campaign: input.campaign,
      organizationId: input.organizationId,
      createdById: input.createdById,
    }));
    // Çok düşük ihtimalle var olan bir kodla çakışırsa o satır atlanır; dönen liste gerçekten oluşanlardır.
    await this.prisma.giftCode.createMany({ data, skipDuplicates: true });
    return this.prisma.giftCode.findMany({
      where: { code: { in: [...codes] }, createdById: input.createdById },
      select: { id: true, code: true, expiresAt: true, usageLimit: true, durationDays: true },
    });
  }
}
