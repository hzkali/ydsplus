import { config } from './config.js';
import { createApp } from './create-app.js';

async function bootstrap() {
  const app = await createApp();
  app.enableShutdownHooks();
  await app.listen(config.port);
  console.log(`YDS Plus API http://localhost:${config.port}`);
}

bootstrap();
