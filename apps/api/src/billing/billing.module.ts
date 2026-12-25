import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Injectable,
  Logger,
  Module,
  NotFoundException,
  Post,
  RawBodyRequest,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { IsString } from 'class-validator';
import Stripe from 'stripe';
import { timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { config } from '../config.js';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../auth/guards.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EntitlementsService } from '../entitlements/entitlements.service.js';
import { mapRevenueCatEvent, mapStripeSubscription, RevenueCatEvent, revenueCatSource } from './mapping.js';

@Injectable()
export class WebhookLedger {
  constructor(private readonly prisma: PrismaService) {}

  async alreadyProcessed(id: string) {
    return !!(await this.prisma.webhookEvent.findUnique({ where: { id } }));
  }

  async markProcessed(id: string, provider: string, type: string) {
    await this.prisma.webhookEvent.upsert({ where: { id }, create: { id, provider, type }, update: {} });
  }
}

// ───────────────────────── Stripe (web) ─────────────────────────

@Injectable()
export class StripeBillingService {
  private readonly logger = new Logger('Stripe');
  private readonly stripe: Stripe | null = config.stripeSecretKey ? new Stripe(config.stripeSecretKey) : null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
    private readonly ledger: WebhookLedger,
  ) {}

  private client(): Stripe {
    if (!this.stripe) throw new ServiceUnavailableException('Stripe yapılandırılmamış.');
    return this.stripe;
  }

  async createCheckout(userId: string, priceId: string) {
    const stripe = this.client();
    const plan = await this.prisma.plan.findFirst({ where: { active: true, stripePriceIds: { has: priceId } } });
    if (!plan) throw new NotFoundException('Fiyat bulunamadı.');

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email, metadata: { userId } });
      customerId = customer.id;
      await this.prisma.user.update({ where: { id: userId }, data: { stripeCustomerId: customerId } });
    }
    // Deneme süresi yalnızca daha önce hiç ücretli aboneliği olmayanlara
    const hadPaid = await this.prisma.entitlement.count({
      where: { userId, source: { in: ['stripe', 'app_store', 'play'] } },
    });

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      client_reference_id: userId,
      line_items: [{ price: priceId, quantity: 1 }],
      allow_promotion_codes: true, // Stripe Promotion Code ile indirim kuponları
      subscription_data: {
        metadata: { userId },
        ...(plan.trialDays > 0 && hadPaid === 0 ? { trial_period_days: plan.trialDays } : {}),
      },
      success_url: `${config.webUrl}/premium/basarili?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${config.webUrl}/premium`,
    });
    return { url: session.url };
  }

  async handleWebhook(rawBody: Buffer | undefined, signature: string | undefined) {
    const stripe = this.client();
    if (!rawBody || !signature) throw new BadRequestException('İmza eksik.');
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret);
    } catch {
      throw new BadRequestException('Geçersiz imza.');
    }
    if (await this.ledger.alreadyProcessed(event.id)) return { received: true, duplicate: true };

    switch (event.type) {
      case 'checkout.session.completed': {
        const s = event.data.object;
        if (s.mode === 'subscription' && s.subscription) await this.syncSubscription(idOf(s.subscription));
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await this.syncSubscription(event.data.object.id);
        break;
      case 'invoice.payment_failed':
      case 'invoice.paid': {
        const sub = event.data.object.parent?.subscription_details?.subscription;
        if (sub) await this.syncSubscription(idOf(sub));
        break;
      }
      case 'charge.refunded':
        await this.handleRefund(event.data.object);
        break;
      default:
        break;
    }
    await this.ledger.markProcessed(event.id, 'stripe', event.type);
    return { received: true };
  }

  /**
   * Olay sırası garanti olmadığı için aboneliğin güncel hâli her zaman Stripe'tan okunur.
   */
  private async syncSubscription(subscriptionId: string) {
    const stripe = this.client();
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    const userId = sub.metadata.userId ?? (await this.userIdForCustomer(idOf(sub.customer)));
    if (!userId) {
      this.logger.warn(`Kullanıcısı bulunamayan abonelik: ${sub.id}`);
      return;
    }
    const item = sub.items.data[0];
    const plan = item
      ? await this.prisma.plan.findFirst({ where: { stripePriceIds: { has: item.price.id } } })
      : null;
    if (!item || !plan) {
      this.logger.error(`Plan eşleşmedi: abonelik ${sub.id}, fiyat ${item?.price.id}`);
      return;
    }
    const existing = await this.prisma.entitlement.findUnique({
      where: { source_externalId: { source: 'stripe', externalId: sub.id } },
    });
    const state = mapStripeSubscription(
      { status: sub.status, cancelAtPeriodEnd: sub.cancel_at_period_end, currentPeriodEnd: new Date(item.current_period_end * 1000) },
      new Date(),
      existing,
    );
    if (!state) return;
    await this.entitlements.upsertPaid({
      userId,
      planId: plan.id,
      tier: plan.tier,
      source: 'stripe',
      externalId: sub.id,
      startsAt: existing?.startsAt ?? new Date(sub.start_date * 1000),
      ...state,
    });
  }

  /** Tam iade → o müşterinin Stripe haklarını kapat. Kısmi iade hakkı etkilemez. */
  private async handleRefund(charge: Stripe.Charge) {
    if (!charge.customer || charge.amount_refunded < charge.amount) return;
    const userId = await this.userIdForCustomer(idOf(charge.customer));
    if (!userId) return;
    const rows = await this.prisma.entitlement.findMany({
      where: { userId, source: 'stripe', status: { in: ['active', 'grace', 'cancelled'] } },
    });
    for (const row of rows) await this.entitlements.revoke(row.id);
  }

  private async userIdForCustomer(customerId: string): Promise<string | undefined> {
    const user = await this.prisma.user.findUnique({ where: { stripeCustomerId: customerId } });
    return user?.id;
  }
}

function idOf(v: string | { id: string }): string {
  return typeof v === 'string' ? v : v.id;
}

// ───────────────────────── RevenueCat (iOS + Android) ─────────────────────────

@Injectable()
export class RevenueCatService {
  private readonly logger = new Logger('RevenueCat');

  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
    private readonly ledger: WebhookLedger,
  ) {}

  verifyAuth(header: string | undefined) {
    const expected = config.revenueCatWebhookAuth;
    if (!expected || !header) throw new UnauthorizedException();
    const a = Buffer.from(header);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) throw new UnauthorizedException();
  }

  /** Mobil uygulama RevenueCat appUserID olarak bizim user.id'mizi kullanır. */
  async handle(ev: RevenueCatEvent) {
    if (await this.ledger.alreadyProcessed(ev.id)) return { received: true, duplicate: true };
    const source = revenueCatSource(ev.store);
    const state = mapRevenueCatEvent(ev, new Date());

    if (source && state && ev.product_id) {
      const userId = ev.app_user_id;
      const [user, plan] = await Promise.all([
        this.prisma.user.findUnique({ where: { id: userId } }),
        this.prisma.plan.findFirst({ where: { storeProductIds: { has: ev.product_id } } }),
      ]);
      if (!user || !plan) {
        this.logger.error(`Eşleşmeyen olay ${ev.id}: kullanıcı=${!!user} plan=${!!plan} (${ev.product_id})`);
      } else {
        const externalId = ev.original_transaction_id ?? `${userId}:${ev.product_id}`;
        const existing = await this.prisma.entitlement.findUnique({
          where: { source_externalId: { source, externalId } },
        });
        await this.entitlements.upsertPaid({
          userId,
          planId: plan.id,
          tier: plan.tier,
          source,
          externalId,
          startsAt: existing?.startsAt ?? new Date(),
          ...state,
        });
      }
    }
    await this.ledger.markProcessed(ev.id, 'revenuecat', ev.type);
    return { received: true };
  }
}

// ───────────────────────── Kontrolcüler ─────────────────────────

export class CheckoutDto {
  @IsString() priceId: string;
}

@Controller()
export class BillingController {
  constructor(
    private readonly stripe: StripeBillingService,
    private readonly revenueCat: RevenueCatService,
  ) {}

  @Post('billing/stripe/checkout')
  @UseGuards(JwtAuthGuard)
  checkout(@CurrentUser() user: AuthUser, @Body() dto: CheckoutDto) {
    return this.stripe.createCheckout(user.id, dto.priceId);
  }

  @Post('webhooks/stripe')
  @HttpCode(200)
  stripeWebhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature?: string) {
    return this.stripe.handleWebhook(req.rawBody, signature);
  }

  @Post('webhooks/revenuecat')
  @HttpCode(200)
  revenueCatWebhook(@Headers('authorization') auth: string | undefined, @Body() body: { event?: RevenueCatEvent }) {
    this.revenueCat.verifyAuth(auth);
    if (!body?.event?.id) throw new BadRequestException('Olay eksik.');
    return this.revenueCat.handle(body.event);
  }
}

@Module({
  controllers: [BillingController],
  providers: [StripeBillingService, RevenueCatService, WebhookLedger],
})
export class BillingModule {}
