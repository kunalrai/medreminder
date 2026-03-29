import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import pool from '../db';
import { scheduleRemindersForAppointment } from '../notifications/scheduler';

const router = Router();
router.use(requireAuth);

// List reminders for an appointment or all upcoming
router.get('/', async (req: AuthRequest, res: Response) => {
  const { appointment_id, status } = req.query;
  let query = `
    SELECT r.*, a.scheduled_at as appointment_time, a.title as appointment_title,
           p.name as patient_name,
           (
             SELECT COUNT(*) FROM ar_reminders r2
             WHERE r2.appointment_id = r.appointment_id
               AND r2.rule_id IS NOT DISTINCT FROM r.rule_id
               AND r2.channel = r.channel
               AND r2.status IN ('failed', 'retrying', 'sent')
           )::int as retry_count
    FROM ar_reminders r
    JOIN ar_appointments a ON r.appointment_id = a.id
    JOIN ar_patients p ON a.patient_id = p.id
    WHERE a.doctor_id = $1
  `;
  const params: any[] = [req.doctorId];
  let idx = 2;
  if (appointment_id) { query += ` AND r.appointment_id = $${idx++}`; params.push(appointment_id); }
  if (status) { query += ` AND r.status = $${idx++}`; params.push(status); }
  query += ' ORDER BY r.scheduled_at DESC LIMIT 100';
  try {
    const result = await pool.query(query, params);
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Manually schedule reminders for an appointment (based on active rules)
router.post('/schedule/:appointmentId', async (req: AuthRequest, res: Response) => {
  const { appointmentId } = req.params;
  try {
    const check = await pool.query(
      'SELECT id FROM ar_appointments WHERE id = $1 AND doctor_id = $2',
      [appointmentId, req.doctorId]
    );
    if (check.rows.length === 0) return res.status(404).json({ error: 'Appointment not found' });

    await scheduleRemindersForAppointment(appointmentId, req.doctorId!);
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM ar_reminders WHERE appointment_id = $1 AND status = $2',
      [appointmentId, 'pending']
    );
    return res.json({ message: 'Reminders scheduled', pending: parseInt(result.rows[0].count) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Get delivery stats for doctor
router.get('/stats', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(`
      SELECT r.channel, r.status, COUNT(*) as count
      FROM ar_reminders r
      JOIN ar_appointments a ON r.appointment_id = a.id
      WHERE a.doctor_id = $1
      GROUP BY r.channel, r.status
      ORDER BY r.channel, r.status
    `, [req.doctorId]);
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
