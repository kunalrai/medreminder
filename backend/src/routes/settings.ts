import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import pool from '../db';
import { inboxNotify } from '../utils/inboxNotify';

const router = Router();
router.use(requireAuth);

interface DoctorSettings {
  twilio_account_sid?: string;
  twilio_auth_token?: string;
  twilio_from_number?: string;
  twilio_whatsapp_number?: string;
  twilio_twiml_url?: string;
  sendgrid_api_key?: string;
  sendgrid_from_email?: string;
  openrouter_api_key?: string;
  openrouter_model?: string;
}

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT twilio_account_sid, twilio_auth_token, twilio_from_number, twilio_whatsapp_number, twilio_twiml_url, sendgrid_api_key, sendgrid_from_email, openrouter_api_key, openrouter_model FROM doctor_settings WHERE doctor_id = $1',
      [req.doctorId]
    );
    if (result.rows.length === 0) {
      return res.json({
        twilio_account_sid: '', twilio_auth_token: '', twilio_from_number: '', twilio_whatsapp_number: '', twilio_twiml_url: '',
        sendgrid_api_key: '', sendgrid_from_email: '', openrouter_api_key: '', openrouter_model: 'zhipu/glm-4.5-air:free',
      });
    }
    const row = result.rows[0];
    return res.json({
      twilio_account_sid: row.twilio_account_sid || '',
      twilio_auth_token: row.twilio_auth_token || '',
      twilio_from_number: row.twilio_from_number || '',
      twilio_whatsapp_number: row.twilio_whatsapp_number || '',
      twilio_twiml_url: row.twilio_twiml_url || '',
      sendgrid_api_key: row.sendgrid_api_key || '',
      sendgrid_from_email: row.sendgrid_from_email || '',
      openrouter_api_key: row.openrouter_api_key || '',
      openrouter_model: row.openrouter_model || 'zhipu/glm-4.5-air:free',
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', async (req: AuthRequest, res: Response) => {
  const { twilio_account_sid, twilio_auth_token, twilio_from_number, twilio_whatsapp_number, twilio_twiml_url, sendgrid_from_email, openrouter_model } = req.body as DoctorSettings;
  const sendgrid_api_key = (req.body as DoctorSettings).sendgrid_api_key?.trim();
  const openrouter_api_key = (req.body as DoctorSettings).openrouter_api_key?.trim();

  try {
    await pool.query(`
      INSERT INTO doctor_settings (doctor_id, twilio_account_sid, twilio_auth_token, twilio_from_number, twilio_whatsapp_number, twilio_twiml_url, sendgrid_api_key, sendgrid_from_email, openrouter_api_key, openrouter_model)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      ON CONFLICT (doctor_id) DO UPDATE SET
        twilio_account_sid = EXCLUDED.twilio_account_sid,
        twilio_auth_token = COALESCE(NULLIF(EXCLUDED.twilio_auth_token, ''), doctor_settings.twilio_auth_token),
        twilio_from_number = EXCLUDED.twilio_from_number,
        twilio_whatsapp_number = EXCLUDED.twilio_whatsapp_number,
        twilio_twiml_url = EXCLUDED.twilio_twiml_url,
        sendgrid_api_key = COALESCE(NULLIF(EXCLUDED.sendgrid_api_key, ''), doctor_settings.sendgrid_api_key),
        sendgrid_from_email = EXCLUDED.sendgrid_from_email,
        openrouter_api_key = COALESCE(NULLIF(EXCLUDED.openrouter_api_key, ''), doctor_settings.openrouter_api_key),
        openrouter_model = COALESCE(EXCLUDED.openrouter_model, doctor_settings.openrouter_model),
        updated_at = NOW()
    `, [req.doctorId, twilio_account_sid || null, twilio_auth_token || null, twilio_from_number || null, twilio_whatsapp_number || null, twilio_twiml_url || null, sendgrid_api_key || null, sendgrid_from_email || null, openrouter_api_key || null, openrouter_model || 'zhipu/glm-4.5-air:free']);

    inboxNotify(req.doctorId!, 'Settings Updated', `Your notification settings (Twilio/SendGrid) were updated.`);
    return res.json({ message: 'Settings saved successfully' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
