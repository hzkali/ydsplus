import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  computeGrantWindow,
  EntitlementLike,
  resolveEntitlement,
  ResolvedEntitlement,
} from '@ydsplus/shared';
import { config } from '../config.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Entitlement, EntitlementSource, Prisma } from '../generated/prisma/client.js';

type Db = PrismaService | Prisma.TransactionClient;

export interface GrantInput {
  userId: string;
  planCode: string;
  /** null = süresiz */
  days: number | null;
  source: EntitlementSource;
  grantedById?: string;
  note?: string;
  externalId?: string;
}

const LIVE_STATUSES = ['active', 'grace', 'cancelled'] as const;

export function toLike(e: Entitlement): EntitlementLike {
  return { tier: e.tier, source: e.source, startsAt: e.startsAt, endsAt: e.endsAt, status: e.status };
}

/**
 * Tüm hak kaynaklarının (Stripe, App Store, Play, admin, hediye kodu, kurum, referans)
 * birleştiği tek yer. Premium kararı her zaman burada verilir.
 */
@Injectable()
export class EntitlementsService {
  // Tek sunucu için bellek içi önbellek. Birden fazla API sunucusunda Redis'e taşınmalı.
  private readonly cache = new Map<string, { value: ResolvedEntitlement; expiresAt: number }>();

  constructor(private readonly prisma: PrismaService) {}

  async getForUser(userId: string, now = new Date()): Promise<ResolvedEntitlement> {
    const hit = this.cache.get(userId);
    if (hit && hit.expiresAt > now.getTime()) {
      // Önbellekteki hak bu arada bittiyse yeniden hesapla
      if (hit.value.endsAt === null || hit.value.endsAt.getTime() > now.getTime()) return hit.value;
    }
    const rows = await this.prisma.entitlement.findMany({
      where: { userId, status: { in: [...LIVE_STATUSES] } },
    });
    const value = resolveEntitlement(rows.map(toLike), now);
    this.cache.set(userId, { value, expiresAt: now.getTime() + config.entitlementCacheMs });
    return value;
  }

  invalidate(userId: string) {
    this.cache.delete(userId);
  }

  /** Ödeme dışı hak tanımlama (admin, hediye kodu, kurum, referans). Aktif ücretli aboneliğin bitişinden sonra başlar. */
  async grant(input: GrantInput, db: Db = this.prisma, now = new Date()): Promise<Entitlement> {
    if (input.days !== null && (!Number.isInteger(input.days) || input.days <= 0)) {
      throw new BadRequestException('Süre pozitif tam sayı (gün) olmalı.');
    }
    const plan = await db.plan.findUnique({ where: { code: input.planCode } });
    if (!plan || !plan.active) throw new NotFoundException(`Paket bulunamadı: ${input.planCode}`);
    if (plan.tier === 'free') throw new BadRequestException('Ücretsiz paket tanımlanamaz.');

    const existing = await db.entitlement.findMany({
      where: { userId: input.userId, status: { in: [...LIVE_STATUSES] } },
    });
    const window = computeGrantWindow(existing.map(toLike), now, input.days);

    const created = await db.entitlement.create({
      data: {
        userId: input.userId,
        planId: plan.id,
        tier: plan.tier,
        source: input.source,
        status: 'active',
        startsAt: window.startsAt,
        endsAt: window.endsAt,
        externalId: input.externalId,
        grantedById: input.grantedById,
        note: input.note,
      },
    });
    this.invalidate(input.userId);
    return created;
  }

  async revoke(entitlementId: string, db: Db = this.prisma, now = new Date()): Promise<{ before: Entitlement; after: Entitlement }> {
    const before = await db.entitlement.findUnique({ where: { id: entitlementId } });
    if (!before) throw new NotFoundException('Hak bulunamadı.');
    const after = await db.entitlement.update({
      where: { id: entitlementId },
      data: { status: 'revoked', endsAt: before.endsAt && before.endsAt < now ? before.endsAt : now },
    });
    this.invalidate(before.userId);
    return { before, after };
  }

  async extend(entitlementId: string, days: number, db: Db = this.prisma, now = new Date()) {
    if (!Number.isInteger(days) || days <= 0) throw new BadRequestException('Süre pozitif tam sayı (gün) olmalı.');
    const before = await db.entitlement.findUnique({ where: { id: entitlementId } });
    if (!before) throw new NotFoundException('Hak bulunamadı.');
    if (before.endsAt === null) throw new BadRequestException('Süresiz hak uzatılamaz.');
    const base = before.endsAt > now ? before.endsAt : now;
    const after = await db.entitlement.update({
      where: { id: entitlementId },
      data: { endsAt: new Date(base.getTime() + days * 86_400_000), status: 'active' },
    });
    this.invalidate(before.userId);
    return { before, after };
  }

  /**
   * Ödeme sağlayıcısından gelen aboneliği (Stripe subscription / RevenueCat işlemi) senkronlar.
   * (source, externalId) benzersiz olduğu için tekrar gelen webhook'lar aynı kaydı günceller.
   */
  async upsertPaid(params: {
    userId: string;
    planId: string;
    tier: Entitlement['tier'];
    source: Extract<EntitlementSource, 'stripe' | 'app_store' | 'play'>;
    externalId: string;
    status: Entitlement['status'];
    startsAt: Date;
    endsAt: Date | null;
  }): Promise<Entitlement> {
    const { source, externalId, ...data } = params;
    const row = await this.prisma.entitlement.upsert({
      where: { source_externalId: { source, externalId } },
      create: { source, externalId, ...data },
      update: data,
    });
    this.invalidate(params.userId);
    return row;
  }
}
