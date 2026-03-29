import pool from './db';

type LogLevel = 'info' | 'warn' | 'error';

interface LogEntry {
  doctorId?: string;
  level: LogLevel;
  source: string;
  message: string;
  metadata?: Record<string, unknown>;
}

async function saveToDb(entry: LogEntry) {
  try {
    await pool.query(
      `INSERT INTO server_logs (doctor_id, level, source, message, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [entry.doctorId, entry.level, entry.source, entry.message, entry.metadata ? JSON.stringify(entry.metadata) : null]
    );
  } catch (err) {
    console.error('[Logger] Failed to save to database:', err);
  }
}

function formatMessage(entry: LogEntry): string {
  const timestamp = new Date().toISOString();
  const meta = entry.metadata ? ` | ${JSON.stringify(entry.metadata)}` : '';
  return `[${timestamp}] [${entry.level.toUpperCase()}] [${entry.source}] ${entry.message}${meta}`;
}

export const logger = {
  info(source: string, message: string, metadata?: Record<string, unknown>, doctorId?: string) {
    const entry: LogEntry = { level: 'info', source, message, metadata, doctorId };
    console.log(formatMessage(entry));
    saveToDb(entry);
  },

  warn(source: string, message: string, metadata?: Record<string, unknown>, doctorId?: string) {
    const entry: LogEntry = { level: 'warn', source, message, metadata, doctorId };
    console.warn(formatMessage(entry));
    saveToDb(entry);
  },

  error(source: string, message: string, metadata?: Record<string, unknown>, doctorId?: string) {
    const entry: LogEntry = { level: 'error', source, message, metadata, doctorId };
    console.error(formatMessage(entry));
    saveToDb(entry);
  },
};

export default logger;
