# MedReminder

An appointment reminder platform for doctors. Automatically sends SMS, Email, WhatsApp, and Voice reminders to patients based on configurable rules.

---

## Tech Stack

- **Frontend**: React + TypeScript + Vite + TailwindCSS
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL
- **SMS / Voice / WhatsApp**: Twilio
- **Email**: SendGrid

---

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL database
- Twilio account (for SMS/Voice/WhatsApp)
- SendGrid account (for Email)

### Install & Run

```bash
# Install dependencies
cd backend && npm install
cd ../frontend && npm install

# Start both (from root)
npm run backend   # runs on port 3001
npm run frontend  # runs on port 5173
```

### Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/medreminder
JWT_SECRET=your_jwt_secret
```

Twilio and SendGrid credentials are configured per-doctor via the **Settings** page in the app.

---

## Reminder Scheduler

The scheduler runs in the background as part of the backend process (`src/notifications/scheduler.ts`).

### Startup

When the backend starts, `startScheduler()` is called which sets up a **loop that fires every 60 seconds**. On each tick it runs two jobs:

1. `processDueReminders()`
2. `retryFailedReminders()`

---

### Job 1 — `processDueReminders()`

Picks up to **50 reminders** from `ar_reminders` where:
- `status = 'pending'`
- `scheduled_at <= NOW()` (the time has come)

For each one it:
1. Loads the doctor's Twilio/SendGrid credentials from `doctor_settings`
2. Looks up the patient's phone/email
3. Renders the message template with patient name, doctor name, and appointment time
4. Sends via the appropriate channel (SMS, Email, WhatsApp, Voice)
5. Marks the reminder `sent` on success, or `failed` with the error message on failure

---

### Job 2 — `retryFailedReminders()`

Picks up `failed` reminders that haven't hit **3 retries** yet. For each one it:

1. Marks the original row as `retrying` (so it won't be picked up again)
2. Inserts a **new `pending` row** with a delayed `scheduled_at`:
   - 1st retry → **5 minutes** later
   - 2nd retry → **15 minutes** later
   - 3rd retry → **60 minutes** later

After 3 attempts the reminder stays `failed` permanently.

---

### When Reminders Are Created

Reminders are **not** created by the scheduler — they are created when an appointment is saved. The backend looks at all active reminder rules (e.g. "send SMS 12 hours before") and inserts a row into `ar_reminders` with the calculated `scheduled_at`. The scheduler then picks them up when that time arrives.

If the appointment time is edited, all `pending` and `retrying` reminders are automatically rescheduled to match the new time, preserving the original offset (e.g. 1 hour before → still 1 hour before the new time).

---

### Summary Flow

```
Appointment created
      ↓
ar_reminders rows inserted (one per rule × channel)
      ↓
Every 60s: scheduler checks for pending reminders due now
      ↓
Sends via Twilio / SendGrid → marks sent ✓
      ↓ (if fails)
retryFailedReminders creates new pending row with delay
      ↓
Retried up to 3 times, then permanently failed ✗
```

---

## Reminder Statuses

| Status | Meaning |
|--------|---------|
| `pending` | Scheduled, not yet sent |
| `sent` | Successfully dispatched |
| `delivered` | Confirmed delivered (where supported) |
| `failed` | Send attempt failed |
| `retrying` | Failed, a new retry row has been created |

---

## Message Templates

Templates are configured per reminder rule and support the following placeholders:

| Placeholder | Example Output |
|-------------|---------------|
| `{patient_name}` | John |
| `{doctor_name}` | Dr. Smith |
| `{appointment_time}` | Monday, March 30 at 11:41 AM |
| `{appointment_date}` | March 30, 2026 |

Each rule stores a single template with per-channel sections:

```
[SMS]
Hi {patient_name}, reminder: appointment with Dr. {doctor_name} on {appointment_time}.

[EMAIL]
Dear {patient_name}, ...

[WHATSAPP]
Hi {patient_name}! ...

[VOICE]
Hello {patient_name}. ...
```
