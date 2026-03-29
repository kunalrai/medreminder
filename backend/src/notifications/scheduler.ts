/**
 * Reminder scheduler — runs on interval, finds pending reminders, dispatches them.
 * Also generates reminders when new appointments are created based on active reminder rules.
 */
import pool from '../db';
import { sendNotification, MessageContext, DoctorCredentials } from './channels';
import { format } from 'date-fns';
import logger from '../logger';

const MAX_RETRIES = 3;
const RETRY_DELAYS_MINUTES = [5, 15, 60]; // retry schedule

/**
 * Generate ar_reminders rows for an appointment based on active reminder rules.
 * Called after an appointment is created/updated.
 */
export async function scheduleRemindersForAppointment(appointmentId: string, doctorId: string): Promise<void> {
  const client = await pool.connect();
  try {
    // Get appointment and rules
    const apptResult = await client.query(
      'SELECT id, scheduled_at FROM ar_appointments WHERE id = $1 AND doctor_id = $2',
      [appointmentId, doctorId]
    );
    if (apptResult.rows.length === 0) return;
    const appt = apptResult.rows[0];

    const rulesResult = await client.query(
      'SELECT * FROM ar_reminder_rules WHERE doctor_id = $1 AND is_active = TRUE',
      [doctorId]
    );

    for (const rule of rulesResult.rows) {
      const scheduledAt = new Date(appt.scheduled_at);
      scheduledAt.setMinutes(scheduledAt.getMinutes() - rule.hours_before * 60);

      // Skip if reminder time is in the past
      if (scheduledAt <= new Date()) continue;

      const channels: string[] = Array.isArray(rule.channels) ? rule.channels : JSON.parse(rule.channels);
      for (const channel of channels) {
        // Avoid duplicates
        const existing = await client.query(
          'SELECT id FROM ar_reminders WHERE appointment_id = $1 AND rule_id = $2 AND channel = $3',
          [appointmentId, rule.id, channel]
        );
        if (existing.rows.length > 0) continue;

        await client.query(
          `INSERT INTO ar_reminders (appointment_id, rule_id, channel, scheduled_at)
           VALUES ($1, $2, $3, $4)`,
          [appointmentId, rule.id, channel, scheduledAt.toISOString()]
        );
      }
    }
  } finally {
    client.release();
  }
}

async function getDoctorCredentials(doctorId: string): Promise<DoctorCredentials> {
  const result = await pool.query(
    `SELECT twilio_account_sid, twilio_auth_token, twilio_from_number,
            twilio_whatsapp_number, twilio_twiml_url, sendgrid_api_key, sendgrid_from_email
     FROM doctor_settings WHERE doctor_id = $1`,
    [doctorId]
  );
  return result.rows[0] || {};
}

/**
 * Process due reminders — dispatch them and update status.
 * Includes retry logic for failed reminders.
 */
export async function processDueReminders(): Promise<void> {
  const client = await pool.connect();
  try {
    // Fetch due pending reminders with appointment + patient + doctor info
    const result = await client.query(`
      SELECT r.id, r.channel, r.appointment_id, r.rule_id,
             a.scheduled_at as appointment_time, a.title as appointment_title,
             p.name as patient_name, p.email as patient_email, p.phone as patient_phone, p.whatsapp as patient_whatsapp,
             d.name as doctor_name,
             COALESCE(rr.message_template, '') as message_template,
             a.doctor_id, a.is_recurring
      FROM ar_reminders r
      JOIN ar_appointments a ON r.appointment_id = a.id
      JOIN ar_patients p ON a.patient_id = p.id
      JOIN ar_doctors d ON a.doctor_id = d.id
      LEFT JOIN ar_reminder_rules rr ON r.rule_id = rr.id
      WHERE r.status = 'pending'
        AND r.scheduled_at <= NOW()
      LIMIT 50
    `);

    for (const row of result.rows) {
      const creds = await getDoctorCredentials(row.doctor_id);

      const to = row.channel === 'email' ? row.patient_email
               : row.channel === 'whatsapp' ? (row.patient_whatsapp || row.patient_phone)
               : row.patient_phone;

      if (!to) {
        await client.query(
          `UPDATE ar_reminders SET status='failed', error_message='No contact info for channel', sent_at=NOW() WHERE id=$1`,
          [row.id]
        );
        continue;
      }

      const ctx: MessageContext = {
        channel: row.channel,
        to,
        patientName: row.patient_name,
        doctorName: row.doctor_name,
        appointmentTime: format(new Date(row.appointment_time), "EEEE, MMMM d 'at' h:mm a"),
        customTemplate: row.message_template,
      };

      let result2: { success: boolean; error?: string };
      try {
        result2 = await sendNotification(ctx, creds);
      } catch (err: any) {
        result2 = { success: false, error: err?.message || String(err) };
      }

      if (result2.success) {
        await client.query(
          `UPDATE ar_reminders SET status='sent', sent_at=NOW(), error_message=NULL WHERE id=$1`,
          [row.id]
        );

        // If the appointment is recurring and has repeat settings, create the next occurrence
        if (row.is_recurring) {
          const apptResult = await client.query(
            'SELECT repeat_every, repeat_unit FROM ar_appointments WHERE id = $1',
            [row.appointment_id]
          );
          const appt = apptResult.rows[0];
          if (appt?.repeat_every && appt?.repeat_unit) {
            const newApptResult = await client.query(
              `INSERT INTO ar_appointments (doctor_id, patient_id, scheduled_at, duration_minutes, title, notes, is_recurring, repeat_every, repeat_unit)
               SELECT doctor_id, patient_id,
                 scheduled_at + ($1 || ' ' || $2)::interval,
                 duration_minutes, title, notes, is_recurring, repeat_every, repeat_unit
               FROM ar_appointments WHERE id = $3
               RETURNING *`,
              [appt.repeat_every, appt.repeat_unit, row.appointment_id]
            );
            if (newApptResult.rows.length > 0) {
              const newAppt = newApptResult.rows[0];
              logger.info('scheduler', `Created follow-up appointment ${newAppt.id} (every ${appt.repeat_every} ${appt.repeat_unit})`, { newAppointmentId: newAppt.id, originalAppointmentId: row.appointment_id }, row.doctor_id);
              await scheduleRemindersForAppointment(newAppt.id, newAppt.doctor_id);
            }
          }
        }
      } else {
        await client.query(
          `UPDATE ar_reminders SET status='failed', error_message=$1, sent_at=NOW() WHERE id=$2`,
          [result2.error, row.id]
        );
        logger.error('scheduler', `Reminder ${row.id} failed on channel ${row.channel}: ${result2.error}`, { reminderId: row.id, channel: row.channel, error: result2.error }, row.doctor_id);
      }
    }
  } finally {
    client.release();
  }
}

/**
 * Retry failed reminders (up to MAX_RETRIES).
 * Creates a new pending reminder row with a delay.
 */
export async function retryFailedReminders(): Promise<void> {
  const client = await pool.connect();
  try {
    const result = await client.query(`
      SELECT r.*, COUNT(siblings.id) as attempt_count
      FROM ar_reminders r
      LEFT JOIN ar_reminders siblings ON siblings.appointment_id = r.appointment_id
        AND siblings.rule_id = r.rule_id AND siblings.channel = r.channel
        AND siblings.status IN ('failed', 'retrying', 'sent')
      WHERE r.status = 'failed'
      GROUP BY r.id
      HAVING COUNT(siblings.id) < $1
    `, [MAX_RETRIES]);

    for (const row of result.rows) {
      const attempt = parseInt(row.attempt_count);
      const delayMin = RETRY_DELAYS_MINUTES[attempt - 1] || 60;
      const retryAt = new Date(Date.now() + delayMin * 60 * 1000);

      // Mark original as 'retrying' so it won't be picked up again
      await client.query(
        `UPDATE ar_reminders SET status='retrying' WHERE id=$1`,
        [row.id]
      );

      await client.query(
        `INSERT INTO ar_reminders (appointment_id, rule_id, channel, scheduled_at)
         VALUES ($1, $2, $3, $4)`,
        [row.appointment_id, row.rule_id, row.channel, retryAt.toISOString()]
      );
    }
  } finally {
    client.release();
  }
}

/**
 * Start the reminder scheduler loop.
 * intervalMs: how often to check for due reminders (default: 1 minute)
 */
export function startScheduler(intervalMs = 60_000): NodeJS.Timeout {
  logger.info('scheduler', `Starting — checking every ${intervalMs / 1000}s`);
  return setInterval(async () => {
    try {
      await processDueReminders();
      await retryFailedReminders();
    } catch (err: any) {
      logger.error('scheduler', 'Scheduler error', { error: err.message, stack: err.stack });
    }
  }, intervalMs);
}
