import { Controller, Get, Global, Module, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../auth/guards.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EntitlementsService } from './entitlements.service.js';

@Controller('me')
@UseGuards(JwtAuthGuard)
export class MeController {
  constructor(
    private readonly entitlements: EntitlementsService,
    private readonly prisma: PrismaService,
  ) {}

  /** GET /me/entitlement → { tier, ends_at, source, ads_enabled } */
  @Get('entitlement')
  async entitlement(@CurrentUser() user: AuthUser) {
    const e = await this.entitlements.getForUser(user.id);
    return { tier: e.tier, ends_at: e.endsAt, source: e.source, ads_enabled: e.adsEnabled };
  }

  /** Profil ekranı: paket durumu ve geçmişi ("Hediye · bitiş: GG.AA.YYYY") */
  @Get('entitlements')
  history(@CurrentUser() user: AuthUser) {
    return this.prisma.entitlement.findMany({
      where: { userId: user.id },
      orderBy: { startsAt: 'desc' },
      select: { id: true, tier: true, source: true, status: true, startsAt: true, endsAt: true },
    });
  }
}

@Global()
@Module({
  controllers: [MeController],
  providers: [EntitlementsService],
  exports: [EntitlementsService],
})
export class EntitlementsModule {}
