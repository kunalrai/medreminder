/**
 * Notification channel adapters.
 * Each adapter receives message context and returns a result.
 *
 * Production setup:
 *   - SMS/WhatsApp: Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER)
 *   - Email: SendGrid (SENDGRID_API_KEY, SENDGRID_FROM_EMAIL) or SMTP
 *   - Voice: Twilio Programmable Voice (TWILIO_TWIML_URL)
 */

export interface MessageContext {
  channel: 'sms' | 'email' | 'voice' | 'whatsapp';
  to: string;         // phone or email
  patientName: string;
  doctorName: string;
  appointmentTime: string;
  customTemplate?: string;
}

export interface SendResult {
  success: boolean;
  externalId?: string;
  error?: string;
}

function renderTemplate(template: string | undefined, ctx: MessageContext): string {
  const defaultTemplates: Record<string, string> = {
    sms: `Hi {patient_name}, reminder: you have an appointment with Dr. {doctor_name} on {appointment_time}. Reply CONFIRM to confirm.`,
    email: `Dear {patient_name},\n\nThis is a reminder that you have an appointment with Dr. {doctor_name} on {appointment_time}.\n\nPlease reply to this email to confirm or reschedule.\n\nBest regards,\nDr. {doctor_name}`,
    voice: `Hello {patient_name}. This is a reminder from Dr. {doctor_name}. You have an appointment on {appointment_time}. Press 1 to confirm, or press 2 to be connected to reschedule.`,
    whatsapp: `Hi {patient_name} 👋 Reminder: appointment with Dr. {doctor_name} on {appointment_time}. Reply YES to confirm.`,
  };

  let channelTemplate = template || defaultTemplates[ctx.channel];
  
  if (template?.includes(`[${ctx.channel.toUpperCase()}]`)) {
    const match = template.match(new RegExp(`\\[${ctx.channel.toUpperCase()}\\]\\n([\\s\\S]*?)(?:\\[|$)`, 'i'));
    if (match && match[1]) {
      channelTemplate = match[1].trim();
    }
  }

  return channelTemplate
    .replace(/{patient_name}/g, ctx.patientName)
    .replace(/{doctor_name}/g, ctx.doctorName)
    .replace(/{appointment_time}/g, ctx.appointmentTime)
    .replace(/{appointment_date}/g, ctx.appointmentTime.split(' at ')[0]);
}

async function sendSMS(ctx: MessageContext): Promise<SendResult> {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_NUMBER) {
    console.log(`[SMS stub] To: ${ctx.to} | Msg: ${renderTemplate(ctx.customTemplate, ctx)}`);
    return { success: true, externalId: `stub_sms_${Date.now()}` };
  }
  try {
    const body = renderTemplate(ctx.customTemplate, ctx);
    const params = new URLSearchParams({ To: ctx.to, From: TWILIO_FROM_NUMBER, Body: body });
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      }
    );
    const data = await resp.json() as any;
    if (!resp.ok) return { success: false, error: data.message };
    return { success: true, externalId: data.sid };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

async function sendEmail(ctx: MessageContext): Promise<SendResult> {
  const { SENDGRID_API_KEY, SENDGRID_FROM_EMAIL } = process.env;
  if (!SENDGRID_API_KEY || !SENDGRID_FROM_EMAIL) {
    console.log(`[Email stub] To: ${ctx.to} | Msg: ${renderTemplate(ctx.customTemplate, ctx)}`);
    return { success: true, externalId: `stub_email_${Date.now()}` };
  }
  try {
    const body = renderTemplate(ctx.customTemplate, ctx);
    const resp = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SENDGRID_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: ctx.to }] }],
        from: { email: SENDGRID_FROM_EMAIL },
        subject: `Appointment Reminder — Dr. ${ctx.doctorName}`,
        content: [{ type: 'text/plain', value: body }],
      }),
    });
    if (!resp.ok) {
      const err = await resp.text();
      return { success: false, error: err };
    }
    return { success: true, externalId: resp.headers.get('x-message-id') || undefined };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

async function sendVoice(ctx: MessageContext): Promise<SendResult> {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, TWILIO_TWIML_URL } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_FROM_NUMBER) {
    console.log(`[Voice stub] To: ${ctx.to} | TwiML: ${renderTemplate(ctx.customTemplate, ctx)}`);
    return { success: true, externalId: `stub_voice_${Date.now()}` };
  }
  const twiml = TWILIO_TWIML_URL || `https://handler.twilio.com/twiml/placeholder`;
  try {
    const params = new URLSearchParams({ To: ctx.to, From: TWILIO_FROM_NUMBER, Url: twiml });
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Calls.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      }
    );
    const data = await resp.json() as any;
    if (!resp.ok) return { success: false, error: data.message };
    return { success: true, externalId: data.sid };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

async function sendWhatsApp(ctx: MessageContext): Promise<SendResult> {
  const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_NUMBER } = process.env;
  if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_WHATSAPP_NUMBER) {
    console.log(`[WhatsApp stub] To: ${ctx.to} | Msg: ${renderTemplate(ctx.customTemplate, ctx)}`);
    return { success: true, externalId: `stub_wa_${Date.now()}` };
  }
  try {
    const body = renderTemplate(ctx.customTemplate, ctx);
    const params = new URLSearchParams({
      To: `whatsapp:${ctx.to}`,
      From: `whatsapp:${TWILIO_WHATSAPP_NUMBER}`,
      Body: body,
    });
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      }
    );
    const data = await resp.json() as any;
    if (!resp.ok) return { success: false, error: data.message };
    return { success: true, externalId: data.sid };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function sendNotification(ctx: MessageContext): Promise<SendResult> {
  switch (ctx.channel) {
    case 'sms': return sendSMS(ctx);
    case 'email': return sendEmail(ctx);
    case 'voice': return sendVoice(ctx);
    case 'whatsapp': return sendWhatsApp(ctx);
    default: return { success: false, error: `Unknown channel: ${ctx.channel}` };
  }
}
