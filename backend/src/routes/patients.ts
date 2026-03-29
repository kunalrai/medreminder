import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import pool from '../db';
import { inboxNotify } from '../utils/inboxNotify';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  const { search } = req.query;
  let query = 'SELECT * FROM ar_patients WHERE doctor_id = $1';
  const params: any[] = [req.doctorId];
  if (search) {
    query += ` AND (name ILIKE $2 OR email ILIKE $2 OR phone ILIKE $2)`;
    params.push(`%${search}%`);
  }
  query += ' ORDER BY name';
  try {
    const result = await pool.query(query, params);
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const { name, email, phone, whatsapp, date_of_birth, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  try {
    const result = await pool.query(
      `INSERT INTO ar_patients (doctor_id, name, email, phone, whatsapp, date_of_birth, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [req.doctorId, name, email || null, phone || null, whatsapp || null, date_of_birth || null, notes || null]
    );
    const p = result.rows[0];
    inboxNotify(req.doctorId!, 'New Patient Added', `Patient "${p.name}" was added.${p.phone ? ` Phone: ${p.phone}.` : ''}${p.email ? ` Email: ${p.email}.` : ''}`);
    return res.status(201).json(p);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM ar_patients WHERE id = $1 AND doctor_id = $2',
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
  const { name, email, phone, whatsapp, date_of_birth, notes } = req.body;
  try {
    const result = await pool.query(
      `UPDATE ar_patients SET name=$1, email=$2, phone=$3, whatsapp=$4, date_of_birth=$5, notes=$6, updated_at=NOW()
       WHERE id=$7 AND doctor_id=$8 RETURNING *`,
      [name, email || null, phone || null, whatsapp || null, date_of_birth || null, notes || null, req.params.id, req.doctorId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    const p = result.rows[0];
    inboxNotify(req.doctorId!, 'Patient Updated', `Patient "${p.name}" details were updated.`);
    return res.json(p);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await pool.query('SELECT name FROM ar_patients WHERE id = $1 AND doctor_id = $2', [req.params.id, req.doctorId]);
    await pool.query('DELETE FROM ar_patients WHERE id = $1 AND doctor_id = $2', [req.params.id, req.doctorId]);
    if (existing.rows.length > 0) inboxNotify(req.doctorId!, 'Patient Deleted', `Patient "${existing.rows[0].name}" was deleted.`);
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
