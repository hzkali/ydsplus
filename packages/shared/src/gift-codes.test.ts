import { describe, expect, it } from 'vitest';
import {
  emailMatchesDomain,
  generateGiftCode,
  GiftCodeRules,
  normalizeGiftCode,
  RedeemingUser,
  validateRedemption,
} from './gift-codes';

const now = new Date('2027-01-10T12:00:00Z');
const code = (over: Partial<GiftCodeRules> = {}): GiftCodeRules => ({
  expiresAt: null,
  usageLimit: null,
  usedCount: 0,
  newUsersOnly: false,
  emailDomain: null,
  disabled: false,
  ...over,
});
const user = (over: Partial<RedeemingUser> = {}): RedeemingUser => ({
  email: 'ali@ogr.ankara.edu.tr',
  hasEntitlementHistory: false,
  alreadyRedeemedThisCode: false,
  ...over,
});

describe('gift code format', () => {
  it('YDSPLUS-XXXX-XXXX üretir, karışan karakter içermez', () => {
    for (let i = 0; i < 200; i++) {
      const c = generateGiftCode();
      expect(c).toMatch(/^YDSPLUS-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
      expect(c.slice(8)).not.toMatch(/[01OIL]/);
    }
  });

  it('kullanıcı girdisini normalize eder', () => {
    expect(normalizeGiftCode(' ydsplus abcd 1234 ')).toBe('YDSPLUS-ABCD-1234');
    expect(normalizeGiftCode('ydsplus-abcd-1234')).toBe('YDSPLUS-ABCD-1234');
  });
});

describe('validateRedemption', () => {
  it('geçerli kod', () => {
    expect(validateRedemption(code(), user(), now)).toBeNull();
  });

  it('süresi dolmuş / limit dolmuş / devre dışı', () => {
    expect(validateRedemption(code({ expiresAt: now }), user(), now)).toBe('CODE_EXPIRED');
    expect(validateRedemption(code({ usageLimit: 5, usedCount: 5 }), user(), now)).toBe('CODE_LIMIT_REACHED');
    expect(validateRedemption(code({ disabled: true }), user(), now)).toBe('CODE_DISABLED');
  });

  it('aynı kullanıcı aynı kodu iki kez kullanamaz', () => {
    expect(validateRedemption(code(), user({ alreadyRedeemedThisCode: true }), now)).toBe('ALREADY_REDEEMED');
  });

  it('sadece yeni kullanıcı kısıtı', () => {
    expect(validateRedemption(code({ newUsersOnly: true }), user({ hasEntitlementHistory: true }), now)).toBe(
      'NEW_USERS_ONLY',
    );
  });

  it('e-posta alan adı kısıtı alt alan adlarını kabul eder', () => {
    expect(validateRedemption(code({ emailDomain: '@ogr.edu.tr' }), user({ email: 'a@gmail.com' }), now)).toBe(
      'EMAIL_DOMAIN_NOT_ALLOWED',
    );
    expect(emailMatchesDomain('ali@ogr.ankara.edu.tr', 'edu.tr')).toBe(true);
    expect(emailMatchesDomain('ali@notedu.tr', 'edu.tr')).toBe(false);
  });
});
