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
The doctor will describe patient details in natural language. 
Extract and return ONLY a JSON object with the patient information in this exact format:
{
  "name": "full name",
  "email": "email address or null",
  "phone": "phone number or null", 
  "whatsapp": "whatsapp number or null",
  "date_of_birth": "YYYY-MM-DD or null",
  "notes": "any additional notes or null"
}

If you cannot determine a field, use null. Only return JSON, nothing else.`;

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
    if (!settings?.openrouter_api_key) {
      return res.status(400).json({ error: 'OpenRouter API key not configured. Please add it in Settings.' });
    }

    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${settings.openrouter_api_key}`,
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
