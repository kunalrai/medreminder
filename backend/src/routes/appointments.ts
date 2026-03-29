import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import pool from '../db';
import { scheduleRemindersForAppointment } from '../notifications/scheduler';
import { inboxNotify } from '../utils/inboxNotify';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  const { from, to, patient_id, status } = req.query;
  let query = `
    SELECT a.*, p.name AS patient_name, p.email AS patient_email, p.phone AS patient_phone,
      (SELECT COUNT(*) FROM ar_reminders r WHERE r.appointment_id = a.id AND r.status = 'pending') AS pending_reminders,
      (SELECT COUNT(*) FROM ar_reminders r WHERE r.appointment_id = a.id AND r.status = 'sent') AS sent_reminders,
      (SELECT COUNT(*) FROM ar_reminders r WHERE r.appointment_id = a.id AND r.status = 'failed') AS failed_reminders
    FROM ar_appointments a
    JOIN ar_patients p ON a.patient_id = p.id
    WHERE a.doctor_id = $1
  `;
  const params: any[] = [req.doctorId];
  let idx = 2;
  if (from) { query += ` AND a.scheduled_at >= $${idx++}`; params.push(from); }
  if (to) { query += ` AND a.scheduled_at <= $${idx++}`; params.push(to); }
  if (patient_id) { query += ` AND a.patient_id = $${idx++}`; params.push(patient_id); }
  if (status) { query += ` AND a.status = $${idx++}`; params.push(status); }
  query += ' ORDER BY a.scheduled_at';
  try {
    const result = await pool.query(query, params);
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT a.*, p.name AS patient_name, p.email AS patient_email, p.phone AS patient_phone
      FROM ar_appointments a
      JOIN ar_patients p ON a.patient_id = p.id
      WHERE a.id = $1 AND a.doctor_id = $2
    `, [req.params.id, req.doctorId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Appointment not found' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const { patient_id, scheduled_at, duration_minutes, title, notes, send_reminder = true, is_recurring = false, repeat_every, repeat_unit } = req.body;
  if (!patient_id || !scheduled_at) return res.status(400).json({ error: 'patient_id and scheduled_at required' });
  try {
    // Verify patient belongs to doctor
    const patientCheck = await pool.query(
      'SELECT id FROM ar_patients WHERE id = $1 AND doctor_id = $2',
      [patient_id, req.doctorId]
    );
    if (patientCheck.rows.length === 0) return res.status(404).json({ error: 'Patient not found' });

    const result = await pool.query(
      `INSERT INTO ar_appointments (doctor_id, patient_id, scheduled_at, duration_minutes, title, notes, is_recurring, repeat_every, repeat_unit)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [req.doctorId, patient_id, scheduled_at, duration_minutes || 30, title || null, notes || null, is_recurring, is_recurring ? (repeat_every || null) : null, is_recurring ? (repeat_unit || null) : null]
    );
    const appt = result.rows[0];
    if (send_reminder !== false) scheduleRemindersForAppointment(appt.id, req.doctorId!).catch(console.error);
    inboxNotify(req.doctorId!, 'Appointment Created', `New appointment "${appt.title || 'Appointment'}" scheduled for ${new Date(appt.scheduled_at).toLocaleString()}.`);
    return res.status(201).json(appt);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      `SELECT a.*, p.name AS patient_name, p.email AS patient_email, p.phone AS patient_phone
       FROM ar_appointments a JOIN ar_patients p ON a.patient_id = p.id
       WHERE a.id = $1 AND a.doctor_id = $2`,
      [req.params.id, req.doctorId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  const { patient_id, scheduled_at, duration_minutes, title, notes, status, is_recurring, repeat_every, repeat_unit } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Fetch old scheduled_at to detect time change
    const old = await client.query(
      'SELECT scheduled_at FROM ar_appointments WHERE id=$1 AND doctor_id=$2',
      [req.params.id, req.doctorId]
    );
    if (old.rows.length === 0) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Not found' }); }

    const result = await client.query(
      `UPDATE ar_appointments
       SET patient_id=$1, scheduled_at=$2, duration_minutes=$3, title=$4, notes=$5, status=$6, is_recurring=$7, repeat_every=$8, repeat_unit=$9, updated_at=NOW()
       WHERE id=$10 AND doctor_id=$11 RETURNING *`,
      [patient_id, scheduled_at, duration_minutes || 30, title || null, notes || null, status || 'scheduled', is_recurring ?? false, is_recurring ? (repeat_every || null) : null, is_recurring ? (repeat_unit || null) : null, req.params.id, req.doctorId]
    );
    const appt = result.rows[0];

    // If scheduled_at changed, reschedule pending/retrying reminders
    const oldTime = new Date(old.rows[0].scheduled_at).getTime();
    const newTime = new Date(scheduled_at).getTime();
    if (oldTime !== newTime) {
      // Recalculate scheduled_at for each pending reminder based on its rule's hours_before
      await client.query(`
        UPDATE ar_reminders r
        SET scheduled_at = $1::timestamptz - (rr.hours_before || ' hours')::interval
        FROM ar_reminder_rules rr
        WHERE r.rule_id = rr.id
          AND r.appointment_id = $2
          AND r.status IN ('pending', 'retrying')
      `, [scheduled_at, req.params.id]);
    }

    await client.query('COMMIT');

    // Create reminders if none exist yet (e.g. rule was added after appointment was created)
    scheduleRemindersForAppointment(appt.id, req.doctorId!).catch(console.error);
    inboxNotify(req.doctorId!, 'Appointment Updated', `Appointment "${appt.title || 'Appointment'}" updated. Scheduled for ${new Date(appt.scheduled_at).toLocaleString()}.`);

    return res.json(appt);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  } finally {
    client.release();
  }
});

router.patch('/:id/status', async (req: AuthRequest, res: Response) => {
  const { status } = req.body;
  const valid = ['scheduled', 'confirmed', 'cancelled', 'completed'];
  if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
  try {
    const result = await pool.query(
      'UPDATE ar_appointments SET status=$1, updated_at=NOW() WHERE id=$2 AND doctor_id=$3 RETURNING *',
      [status, req.params.id, req.doctorId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await pool.query('SELECT title FROM ar_appointments WHERE id=$1 AND doctor_id=$2', [req.params.id, req.doctorId]);
    await pool.query('DELETE FROM ar_appointments WHERE id=$1 AND doctor_id=$2', [req.params.id, req.doctorId]);
    if (existing.rows.length > 0) inboxNotify(req.doctorId!, 'Appointment Deleted', `Appointment "${existing.rows[0].title || 'Appointment'}" was deleted.`);
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
