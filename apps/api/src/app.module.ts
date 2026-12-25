import { Controller, Get, Module } from '@nestjs/common';
import { PrismaModule, PrismaService } from './prisma/prisma.service.js';
import { AuthModule } from './auth/auth.module.js';
import { EntitlementsModule } from './entitlements/entitlements.module.js';
import { GiftCodesModule } from './gift-codes/gift-codes.module.js';
import { AdminModule } from './admin/admin.module.js';
import { BillingModule } from './billing/billing.module.js';

@Controller('health')
export class HealthController {
  @Get()
  health() {
    return { ok: true };
  }
}

@Controller('plans')
export class PlansController {
  constructor(private readonly prisma: PrismaService) {}

  /** Fiyat sayfası için aktif paketler (herkese açık). */
  @Get()
  list() {
    return this.prisma.plan.findMany({
      where: { active: true },
      orderBy: { priceMonthlyTry: 'asc' },
      select: {
        code: true,
        tier: true,
        name: true,
        features: true,
        priceMonthlyTry: true,
        priceYearlyTry: true,
        trialDays: true,
        stripePriceIds: true,
      },
    });
  }
}

@Module({
  imports: [PrismaModule, EntitlementsModule, AuthModule, GiftCodesModule, AdminModule, BillingModule],
  controllers: [HealthController, PlansController],
})
export class AppModule {}
