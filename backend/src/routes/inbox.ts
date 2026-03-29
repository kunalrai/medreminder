import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import pool from '../db';

const router = Router();
router.use(requireAuth);

interface InboxMessage {
  id: string;
  doctor_id: string;
  patient_id: string | null;
  patient_name: string | null;
  patient_email: string | null;
  subject: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

router.get('/', async (req: AuthRequest, res: Response) => {
  const { unread_only } = req.query;
  let query = 'SELECT * FROM inbox_messages WHERE doctor_id = $1';
  if (unread_only === 'true') query += ' AND is_read = FALSE';
  query += ' ORDER BY created_at DESC LIMIT 100';
  try {
    const result = await pool.query(query, [req.doctorId]);
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/unread-count', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT COUNT(*) as count FROM inbox_messages WHERE doctor_id = $1 AND is_read = FALSE',
      [req.doctorId]
    );
    return res.json({ count: parseInt(result.rows[0].count) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM inbox_messages WHERE id = $1 AND doctor_id = $2',
      [req.params.id, req.doctorId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Message not found' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/read', async (req: AuthRequest, res: Response) => {
  try {
    await pool.query(
      'UPDATE inbox_messages SET is_read = TRUE WHERE id = $1 AND doctor_id = $2',
      [req.params.id, req.doctorId]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/mark-all-read', async (req: AuthRequest, res: Response) => {
  try {
    await pool.query(
      'UPDATE inbox_messages SET is_read = TRUE WHERE doctor_id = $1 AND is_read = FALSE',
      [req.doctorId]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    await pool.query(
      'DELETE FROM inbox_messages WHERE id = $1 AND doctor_id = $2',
      [req.params.id, req.doctorId]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
