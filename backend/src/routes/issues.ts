import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import pool from '../db';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  const { status, priority } = req.query;
  let query = 'SELECT * FROM ar_issues WHERE 1=1';
  const params: any[] = [];
  let idx = 1;

  if (status) { query += ` AND status = $${idx++}`; params.push(status); }
  if (priority) { query += ` AND priority = $${idx++}`; params.push(priority); }
  query += ' ORDER BY created_at DESC LIMIT 100';

  try {
    const result = await pool.query(query, params);
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const { title, description, priority = 'medium' } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  try {
    const result = await pool.query(
      `INSERT INTO ar_issues (title, description, priority, assignee)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [title, description, priority, req.doctorId]
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/:id', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { status, priority, assignee } = req.body;

  const updates: string[] = [];
  const params: any[] = [];
  let idx = 1;

  if (status) {
    updates.push(`status = $${idx++}`);
    params.push(status);
    if (status === 'fixed') updates.push(`fixed_at = NOW()`);
  }
  if (priority) { updates.push(`priority = $${idx++}`); params.push(priority); }
  if (assignee !== undefined) { updates.push(`assignee = $${idx++}`); params.push(assignee); }

  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

  updates.push(`updated_at = NOW()`);
  params.push(id);

  try {
    const result = await pool.query(
      `UPDATE ar_issues SET ${updates.join(', ')} WHERE id = $${idx} RETURNING *`,
      params
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Issue not found' });
    return res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM ar_issues WHERE id = $1', [id]);
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
