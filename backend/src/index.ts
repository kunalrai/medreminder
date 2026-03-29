import 'dotenv/config';
import app from './app';
import { runMigrations } from './db/migrate';
import { startScheduler } from './notifications/scheduler';
import logger from './logger';

const PORT = process.env.PORT || 3001;

async function start() {
  await runMigrations();
  app.listen(PORT, () => {
    logger.info('server', `Server running on port ${PORT}`);
    startScheduler(60_000);
  });
}

start().catch((err) => logger.error('server', err.message, { stack: err.stack }));
