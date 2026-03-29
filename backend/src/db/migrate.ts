import 'dotenv/config';
import pool from './index';

const migrations = `
-- Doctors (auth users)
CREATE TABLE IF NOT EXISTS ar_doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  specialty VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Patients
CREATE TABLE IF NOT EXISTS ar_patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID NOT NULL REFERENCES ar_doctors(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  whatsapp VARCHAR(50),
  date_of_birth DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Appointments
CREATE TABLE IF NOT EXISTS ar_appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID NOT NULL REFERENCES ar_doctors(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES ar_patients(id) ON DELETE CASCADE,
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INT DEFAULT 30,
  title VARCHAR(255),
  notes TEXT,
  status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'confirmed', 'cancelled', 'completed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reminder rules
CREATE TABLE IF NOT EXISTS ar_reminder_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID NOT NULL REFERENCES ar_doctors(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  hours_before INT NOT NULL,
  channels JSONB NOT NULL DEFAULT '["email"]',
  message_template TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  repeat_every INT,
  repeat_unit VARCHAR(20) CHECK (repeat_unit IN ('days','weeks','months','years')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reminders (log of sent/scheduled reminders)
CREATE TABLE IF NOT EXISTS ar_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID NOT NULL REFERENCES ar_appointments(id) ON DELETE CASCADE,
  rule_id UUID REFERENCES ar_reminder_rules(id) ON DELETE SET NULL,
  channel VARCHAR(50) NOT NULL CHECK (channel IN ('sms', 'email', 'voice', 'whatsapp')),
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'delivered', 'failed', 'retrying')),
  scheduled_at TIMESTAMPTZ NOT NULL,
  sent_at TIMESTAMPTZ,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add repeat columns to ar_reminder_rules if they don't exist (existing databases)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ar_reminder_rules' AND column_name='repeat_every') THEN
    ALTER TABLE ar_reminder_rules ADD COLUMN repeat_every INT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ar_reminder_rules' AND column_name='repeat_unit') THEN
    ALTER TABLE ar_reminder_rules ADD COLUMN repeat_unit VARCHAR(20) CHECK (repeat_unit IN ('days','weeks','months','years'));
  END IF;
END$$;

-- Add is_recurring to appointments if missing
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ar_appointments' AND column_name='is_recurring') THEN
    ALTER TABLE ar_appointments ADD COLUMN is_recurring BOOLEAN DEFAULT FALSE;
  END IF;
END$$;

-- Fix status check constraint on existing databases (adds 'retrying' if missing)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'ar_reminders' AND constraint_name = 'ar_reminders_status_check'
  ) THEN
    ALTER TABLE ar_reminders DROP CONSTRAINT ar_reminders_status_check;
  END IF;
  ALTER TABLE ar_reminders
    ADD CONSTRAINT ar_reminders_status_check
    CHECK (status IN ('pending', 'sent', 'delivered', 'failed', 'retrying'));
END$$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_ar_patients_doctor ON ar_patients(doctor_id);
CREATE INDEX IF NOT EXISTS idx_ar_appointments_doctor ON ar_appointments(doctor_id);
CREATE INDEX IF NOT EXISTS idx_ar_appointments_patient ON ar_appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_ar_appointments_scheduled ON ar_appointments(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_ar_reminders_appointment ON ar_reminders(appointment_id);
CREATE INDEX IF NOT EXISTS idx_ar_reminders_scheduled ON ar_reminders(scheduled_at) WHERE status = 'pending';

-- Doctor settings (Twilio, SendGrid, OpenRouter, etc.)
CREATE TABLE IF NOT EXISTS doctor_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID UNIQUE NOT NULL REFERENCES ar_doctors(id) ON DELETE CASCADE,
  twilio_account_sid VARCHAR(255),
  twilio_auth_token VARCHAR(255),
  twilio_from_number VARCHAR(50),
  twilio_whatsapp_number VARCHAR(50),
  twilio_twiml_url VARCHAR(500),
  sendgrid_api_key VARCHAR(255),
  sendgrid_from_email VARCHAR(255),
  openrouter_api_key VARCHAR(255),
  openrouter_model VARCHAR(100) DEFAULT 'zhipu/glm-4.5-air:free',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Inbox (patient communications)
CREATE TABLE IF NOT EXISTS inbox_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID NOT NULL REFERENCES ar_doctors(id) ON DELETE CASCADE,
  patient_id UUID REFERENCES ar_patients(id) ON DELETE SET NULL,
  patient_name VARCHAR(255),
  patient_email VARCHAR(255),
  subject VARCHAR(500),
  body TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inbox_doctor ON inbox_messages(doctor_id);
CREATE INDEX IF NOT EXISTS idx_inbox_read ON inbox_messages(doctor_id, is_read);

-- Server audit logs
CREATE TABLE IF NOT EXISTS server_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  doctor_id UUID REFERENCES ar_doctors(id) ON DELETE SET NULL,
  level VARCHAR(20) NOT NULL CHECK (level IN ('info', 'warn', 'error')),
  source VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_server_logs_doctor ON server_logs(doctor_id);
CREATE INDEX IF NOT EXISTS idx_server_logs_level ON server_logs(level);
CREATE INDEX IF NOT EXISTS idx_server_logs_created ON server_logs(created_at);

-- Issues tracking
CREATE TABLE IF NOT EXISTS ar_issues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'inprogress', 'fixed')),
  priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  assignee VARCHAR(255),
  fixed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ar_issues_status ON ar_issues(status);
CREATE INDEX IF NOT EXISTS idx_ar_issues_priority ON ar_issues(priority);
`;

export async function runMigrations() {
  const client = await pool.connect();
  try {
    await client.query(migrations);
    console.log('Migrations completed successfully');
  } finally {
    client.release();
  }
}

if (require.main === module) {
  runMigrations()
    .then(() => process.exit(0))
    .catch((err) => { console.error(err); process.exit(1); });
}
