'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useAuth } from '@/lib/auth';

/** Stripe Checkout dönüşü. Hak webhook ile açılır; birkaç saniye sonra yeniden sorgularız. */
export default function CheckoutSuccess() {
  const { refreshEntitlement, entitlement } = useAuth();

  useEffect(() => {
    const timers = [1500, 4000, 8000].map((ms) => setTimeout(refreshEntitlement, ms));
    return () => timers.forEach(clearTimeout);
  }, [refreshEntitlement]);

  const active = entitlement && entitlement.tier !== 'free';

  return (
    <div className="grid place-items-center py-10">
      <div className="card max-w-md p-8 text-center">
        <div className="text-6xl">{active ? '🎉' : '⏳'}</div>
        <h1 className="mt-4 text-2xl font-extrabold">{active ? 'Premium’a hoş geldin!' : 'Ödemen alındı'}</h1>
        <p className="mt-2 opacity-70">
          {active
            ? 'Reklamlar kapandı, tüm içerikler açıldı. Tüm cihazlarında geçerli.'
            : 'Paketin birkaç saniye içinde hesabına tanımlanacak.'}
        </p>
        <Link href="/bugun" className="btn-primary mt-6">
          Çalışmaya başla
        </Link>
      </div>
    </div>
  );
}
