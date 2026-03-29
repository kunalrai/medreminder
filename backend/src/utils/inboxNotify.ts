import pool from '../db';

export async function inboxNotify(doctorId: string, subject: string, body: string): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO inbox_messages (doctor_id, subject, body) VALUES ($1, $2, $3)`,
      [doctorId, subject, body]
    );
  } catch (err) {
    console.error('[inboxNotify] Failed to create inbox message:', err);
  }
}
