import { Body, Controller, HttpCode, Module, Post, UseGuards } from '@nestjs/common';
import { IsString, MaxLength } from 'class-validator';
import { CurrentUser, JwtAuthGuard, type AuthUser } from '../auth/guards.js';
import { GiftCodesService } from './gift-codes.service.js';

export class RedeemDto {
  @IsString() @MaxLength(64) code: string;
}

@Controller('gift-codes')
@UseGuards(JwtAuthGuard)
export class GiftCodesController {
  constructor(private readonly giftCodes: GiftCodesService) {}

  /** POST /gift-codes/redeem — profildeki "hediye kodu gir" alanı */
  @Post('redeem')
  @HttpCode(200)
  redeem(@CurrentUser() user: AuthUser, @Body() dto: RedeemDto) {
    return this.giftCodes.redeem(user.id, dto.code);
  }
}

@Module({
  controllers: [GiftCodesController],
  providers: [GiftCodesService],
  exports: [GiftCodesService],
})
export class GiftCodesModule {}
