import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth';
import patientsRouter from './routes/patients';
import appointmentsRouter from './routes/appointments';
import reminderRulesRouter from './routes/reminderRules';
import remindersRouter from './routes/reminders';
import settingsRouter from './routes/settings';
import inboxRouter from './routes/inbox';
import aiChatRouter from './routes/ai-chat';
import issuesRouter from './routes/issues';
import { runMigrations } from './db/migrate';
import { startScheduler } from './notifications/scheduler';
import logger from './logger';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRouter);
app.use('/api/patients', patientsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/reminder-rules', reminderRulesRouter);
app.use('/api/reminders', remindersRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/inbox', inboxRouter);
app.use('/api/ai-chat', aiChatRouter);
app.use('/api/issues', issuesRouter);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

async function start() {
  await runMigrations();
  app.listen(PORT, () => {
    logger.info('server', `Server running on port ${PORT}`);
    startScheduler(60_000);
  });
}

start().catch((err) => logger.error('server', err.message, { stack: err.stack }));
