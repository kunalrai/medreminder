/**
 * Notification channel adapters.
 * Each adapter receives message context and returns a result.
 *
 * Production setup:
 *   - SMS/WhatsApp: Twilio (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER)
 *   - Email: SendGrid (SENDGRID_API_KEY, SENDGRID_FROM_EMAIL) or SMTP
 *   - Voice: Twilio Programmable Voice (TWILIO_TWIML_URL)
 */

import logger from '../logger';

export interface MessageContext {
  channel: 'sms' | 'email' | 'voice' | 'whatsapp';
  to: string;         // phone or email
  patientName: string;
  doctorName: string;
  appointmentTime: string;
  customTemplate?: string;
}

export interface DoctorCredentials {
  twilio_account_sid?: string;
  twilio_auth_token?: string;
  twilio_from_number?: string;
  twilio_whatsapp_number?: string;
  twilio_twiml_url?: string;
  sendgrid_api_key?: string;
  sendgrid_from_email?: string;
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

async function sendSMS(ctx: MessageContext, creds: DoctorCredentials): Promise<SendResult> {
  const { twilio_account_sid: sid, twilio_auth_token: token, twilio_from_number: from } = creds;
  if (!sid || !token || !from) {
    const msg = renderTemplate(ctx.customTemplate, ctx);
    logger.info('notification', `[SMS stub] To: ${ctx.to}`, { channel: 'sms', to: ctx.to, message: msg });
    return { success: true, externalId: `stub_sms_${Date.now()}` };
  }
  try {
    const body = renderTemplate(ctx.customTemplate, ctx).slice(0, 1600);
    const params = new URLSearchParams({ To: ctx.to, From: from, Body: body });
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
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

async function sendEmail(ctx: MessageContext, creds: DoctorCredentials): Promise<SendResult> {
  const { sendgrid_api_key: apiKey, sendgrid_from_email: fromEmail } = creds;
  if (!apiKey || !fromEmail) {
    const msg = renderTemplate(ctx.customTemplate, ctx);
    logger.info('notification', `[Email stub] To: ${ctx.to}`, { channel: 'email', to: ctx.to, message: msg });
    return { success: true, externalId: `stub_email_${Date.now()}` };
  }
  try {
    const body = renderTemplate(ctx.customTemplate, ctx);
    const resp = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: ctx.to }] }],
        from: { email: fromEmail },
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

async function sendVoice(ctx: MessageContext, creds: DoctorCredentials): Promise<SendResult> {
  const { twilio_account_sid: sid, twilio_auth_token: token, twilio_from_number: from, twilio_twiml_url: twimlUrl } = creds;
  if (!sid || !token || !from) {
    const msg = renderTemplate(ctx.customTemplate, ctx);
    logger.info('notification', `[Voice stub] To: ${ctx.to}`, { channel: 'voice', to: ctx.to, message: msg });
    return { success: true, externalId: `stub_voice_${Date.now()}` };
  }
  const twiml = twimlUrl || `https://handler.twilio.com/twiml/placeholder`;
  try {
    const params = new URLSearchParams({ To: ctx.to, From: from, Url: twiml });
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Calls.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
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

async function sendWhatsApp(ctx: MessageContext, creds: DoctorCredentials): Promise<SendResult> {
  const { twilio_account_sid: sid, twilio_auth_token: token, twilio_whatsapp_number: waFrom } = creds;
  if (!sid || !token || !waFrom) {
    const msg = renderTemplate(ctx.customTemplate, ctx);
    logger.info('notification', `[WhatsApp stub] To: ${ctx.to}`, { channel: 'whatsapp', to: ctx.to, message: msg });
    return { success: true, externalId: `stub_wa_${Date.now()}` };
  }
  try {
    const body = renderTemplate(ctx.customTemplate, ctx);
    // Ensure proper whatsapp: prefix on both numbers
    const toNum = ctx.to.startsWith('whatsapp:') ? ctx.to : `whatsapp:${ctx.to}`;
    const fromNum = waFrom.startsWith('whatsapp:') ? waFrom : `whatsapp:${waFrom}`;
    const params = new URLSearchParams({ To: toNum, From: fromNum, Body: body });
    const resp = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'),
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

export async function sendNotification(ctx: MessageContext, creds: DoctorCredentials = {}): Promise<SendResult> {
  switch (ctx.channel) {
    case 'sms': return sendSMS(ctx, creds);
    case 'email': return sendEmail(ctx, creds);
    case 'voice': return sendVoice(ctx, creds);
    case 'whatsapp': return sendWhatsApp(ctx, creds);
    default: return { success: false, error: `Unknown channel: ${ctx.channel}` };
  }
}
