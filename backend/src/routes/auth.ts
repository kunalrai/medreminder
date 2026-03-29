import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db';

const router = Router();

router.post('/register', async (req: Request, res: Response) => {
  const { email, password, name, phone, specialty } = req.body;
  if (!email || !password || !name) {
    return res.status(400).json({ error: 'email, password, name required' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO ar_doctors (email, password_hash, name, phone, specialty)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, email, name, phone, specialty, created_at`,
      [email, hash, name, phone || null, specialty || null]
    );
    const doctor = result.rows[0];
    const token = jwt.sign({ doctorId: doctor.id }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
    return res.status(201).json({ token, doctor });
  } catch (err: any) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already registered' });
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  try {
    const result = await pool.query(
      'SELECT id, email, name, phone, specialty, password_hash FROM ar_doctors WHERE email = $1',
      [email]
    );
    if (result.rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });
    const doctor = result.rows[0];
    const valid = await bcrypt.compare(password, doctor.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ doctorId: doctor.id }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
    const { password_hash, ...doctorData } = doctor;
    return res.json({ token, doctor: doctorData });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/me', async (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'Unauthorized' });
  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { doctorId: string };
    const result = await pool.query(
      'SELECT id, email, name, phone, specialty, created_at FROM ar_doctors WHERE id = $1',
      [payload.doctorId]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not found' });
    return res.json(result.rows[0]);
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
});

export default router;
