import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from './create-app.js';

type Handler = (req: IncomingMessage, res: ServerResponse) => void;

let ready: Promise<Handler> | undefined;

async function start(): Promise<Handler> {
  const app = await createApp();
  await app.init();
  return app.getHttpAdapter().getInstance() as Handler;
}

/** İsteği port dinlemeden Nest'e verir; uygulama her sunucu örneğinde bir kez başlatılır. */
export async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
  ready ??= start().catch((err) => {
    ready = undefined; // geçici hata kalıcı olmasın
    throw err;
  });
  const run = await ready;
  await new Promise<void>((resolve) => {
    res.once('close', resolve);
    run(req, res);
  });
}
