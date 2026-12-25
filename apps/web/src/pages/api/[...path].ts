import type { NextApiRequest, NextApiResponse } from 'next';

// NestJS API'si web ile aynı dağıtımda /api altında çalışır (tek Vercel projesi).
// Gövdeyi Nest okur: Stripe imza doğrulaması ham gövdeye ihtiyaç duyar.
export const config = { api: { bodyParser: false, externalResolver: true }, maxDuration: 30 };

// Next'in eklediği yardımcılar Express'inkileri gölgeler; Nest kendi sürümlerini kullanmalı.
const REQ_HELPERS = ['query', 'cookies', 'body', 'preview', 'previewData', 'draftMode'];
const RES_HELPERS = ['status', 'send', 'json', 'redirect', 'setDraftMode', 'setPreviewData', 'clearPreviewData', 'revalidate'];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  for (const k of REQ_HELPERS) Reflect.deleteProperty(req, k);
  for (const k of RES_HELPERS) Reflect.deleteProperty(res, k);
  req.url = (req.url ?? '/').replace(/^\/api(?=\/|\?|$)/, '') || '/';

  try {
    const { handle } = await import('@ydsplus/api');
    await handle(req, res);
  } catch (err) {
    // Örn. DATABASE_URL / JWT_SECRET tanımlı değil. Ayrıntı yalnızca sunucu günlüğüne yazılır.
    console.error('API başlatılamadı:', err);
    if (res.headersSent) return void res.end();
    res.statusCode = 503;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ statusCode: 503, message: 'Sunucu şu anda hazır değil.' }));
  }
}
