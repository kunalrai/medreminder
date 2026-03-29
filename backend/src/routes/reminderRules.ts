import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import pool from '../db';
import { inboxNotify } from '../utils/inboxNotify';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM ar_reminder_rules WHERE doctor_id = $1 ORDER BY hours_before',
      [req.doctorId]
    );
    return res.json(result.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const { name, hours_before, channels, message_template, is_active, repeat_every, repeat_unit } = req.body;
  if (!name || hours_before === undefined) return res.status(400).json({ error: 'name and hours_before required' });
  const validChannels = ['sms', 'email', 'voice', 'whatsapp'];
  const channelList: string[] = Array.isArray(channels) ? channels : ['email'];
  if (!channelList.every((c: string) => validChannels.includes(c))) {
    return res.status(400).json({ error: 'Invalid channel. Must be one of: sms, email, voice, whatsapp' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO ar_reminder_rules (doctor_id, name, hours_before, channels, message_template, is_active, repeat_every, repeat_unit)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [req.doctorId, name, hours_before, JSON.stringify(channelList), message_template || null, is_active !== false, repeat_every || null, repeat_unit || null]
    );
    const rule = result.rows[0];
    inboxNotify(req.doctorId!, 'Reminder Rule Created', `New reminder rule "${rule.name}" created — ${rule.hours_before}h before via ${channelList.join(', ')}.${rule.repeat_every ? ` Repeats every ${rule.repeat_every} ${rule.repeat_unit}.` : ''}`);
    return res.status(201).json(rule);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', async (req: AuthRequest, res: Response) => {
  const { name, hours_before, channels, message_template, is_active, repeat_every, repeat_unit } = req.body;
  const channelList: string[] = Array.isArray(channels) ? channels : ['email'];
  try {
    const result = await pool.query(
      `UPDATE ar_reminder_rules SET name=$1, hours_before=$2, channels=$3, message_template=$4, is_active=$5, repeat_every=$6, repeat_unit=$7, updated_at=NOW()
       WHERE id=$8 AND doctor_id=$9 RETURNING *`,
      [name, hours_before, JSON.stringify(channelList), message_template || null, is_active !== false, repeat_every || null, repeat_unit || null, req.params.id, req.doctorId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    const rule = result.rows[0];
    inboxNotify(req.doctorId!, 'Reminder Rule Updated', `Reminder rule "${rule.name}" updated — ${rule.hours_before}h before via ${rule.channels.join(', ')}.${rule.repeat_every ? ` Repeats every ${rule.repeat_every} ${rule.repeat_unit}.` : ''}`);
    return res.json(rule);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const existing = await pool.query('SELECT name FROM ar_reminder_rules WHERE id=$1 AND doctor_id=$2', [req.params.id, req.doctorId]);
    await pool.query('DELETE FROM ar_reminder_rules WHERE id=$1 AND doctor_id=$2', [req.params.id, req.doctorId]);
    if (existing.rows.length > 0) inboxNotify(req.doctorId!, 'Reminder Rule Deleted', `Reminder rule "${existing.rows[0].name}" was deleted.`);
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
