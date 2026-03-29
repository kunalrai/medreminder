import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import pool from '../db';
import { scheduleRemindersForAppointment } from '../notifications/scheduler';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  const { from, to, patient_id, status } = req.query;
  let query = `
    SELECT a.*, p.name AS patient_name, p.email AS patient_email, p.phone AS patient_phone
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
  const { patient_id, scheduled_at, duration_minutes, title, notes } = req.body;
  if (!patient_id || !scheduled_at) return res.status(400).json({ error: 'patient_id and scheduled_at required' });
  try {
    // Verify patient belongs to doctor
    const patientCheck = await pool.query(
      'SELECT id FROM ar_patients WHERE id = $1 AND doctor_id = $2',
      [patient_id, req.doctorId]
    );
    if (patientCheck.rows.length === 0) return res.status(404).json({ error: 'Patient not found' });

    const result = await pool.query(
      `INSERT INTO ar_appointments (doctor_id, patient_id, scheduled_at, duration_minutes, title, notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.doctorId, patient_id, scheduled_at, duration_minutes || 30, title || null, notes || null]
    );
    const appt = result.rows[0];
    scheduleRemindersForAppointment(appt.id, req.doctorId!).catch(console.error);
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
  const { patient_id, scheduled_at, duration_minutes, title, notes, status } = req.body;
  try {
    const result = await pool.query(
      `UPDATE ar_appointments
       SET patient_id=$1, scheduled_at=$2, duration_minutes=$3, title=$4, notes=$5, status=$6, updated_at=NOW()
       WHERE id=$7 AND doctor_id=$8 RETURNING *`,
      [patient_id, scheduled_at, duration_minutes || 30, title || null, notes || null, status || 'scheduled', req.params.id, req.doctorId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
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
    await pool.query('DELETE FROM ar_appointments WHERE id=$1 AND doctor_id=$2', [req.params.id, req.doctorId]);
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
