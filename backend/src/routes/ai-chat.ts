import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth';
import pool from '../db';

const router = Router();
router.use(requireAuth);

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const PATIENT_SYSTEM_PROMPT = `You are a medical office assistant helping a doctor add patient information.

When the doctor describes a patient, extract the details and return ONLY a JSON object in this exact format:
{
  "name": "full name",
  "email": "email address or null",
  "phone": "phone number or null",
  "whatsapp": "whatsapp number or null",
  "date_of_birth": "YYYY-MM-DD or null",
  "notes": "any additional notes or null"
}

If the message is NOT about adding a patient (e.g. greetings, questions, unclear input), reply with a plain helpful text message — do NOT return JSON. Only return JSON when you can extract at least a patient name.`;

router.post('/patient', async (req: AuthRequest, res: Response) => {
  const { message } = req.body as { message: string };
  
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    const settingsResult = await pool.query(
      'SELECT openrouter_api_key, openrouter_model FROM doctor_settings WHERE doctor_id = $1',
      [req.doctorId]
    );

     const settings = settingsResult.rows[0];
     const apiKey = settings?.openrouter_api_key?.trim();
     console.log('[ai-chat] openrouter key present:', !!apiKey, 'length:', apiKey?.length ?? 0);
     if (!apiKey) {
       return res.status(400).json({ error: 'OpenRouter API key not configured. Please add it in Settings.' });
     }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:5173',
        'X-Title': 'MedReminder',
      },
      body: JSON.stringify({
        model: settings.openrouter_model || 'zhipu/glm-4.5-air:free',
        messages: [
          { role: 'system', content: PATIENT_SYSTEM_PROMPT },
          { role: 'user', content: message }
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('OpenRouter error:', error);
      return res.status(500).json({ error: 'Failed to get AI response' });
    }

    const data = await response.json() as any;
    const aiResponse = data.choices?.[0]?.message?.content || '';
    
    let parsedData = null;
    try {
      parsedData = JSON.parse(aiResponse);
    } catch {
      return res.json({ response: aiResponse, parsed: null });
    }

    return res.json({ response: aiResponse, parsed: parsedData });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
