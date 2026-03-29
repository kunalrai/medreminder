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
import { processDueReminders, retryFailedReminders } from './notifications/scheduler';
import { requireAuth, AuthRequest } from './middleware/auth';
import type { Response } from 'express';

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || '*',
}));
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

// Cron endpoint — called by Vercel Cron every minute
// Protected by CRON_SECRET so only Vercel can trigger it
app.get('/api/cron/process-reminders', async (req, res) => {
  const secret = req.headers['authorization'];
  if (process.env.CRON_SECRET && secret !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    await processDueReminders();
    await retryFailedReminders();
    return res.json({ ok: true, ts: new Date().toISOString() });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default app;
