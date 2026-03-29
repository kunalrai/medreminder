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

## Local Development

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Twilio account (SMS / WhatsApp / Voice)
- SendGrid account (Email)
- OpenRouter account (AI assistant)

### 1. Clone & install

```bash
git clone <repo-url>
cd medreminder

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/medreminder
JWT_SECRET=any_long_random_string
PORT=3001
```

> Twilio, SendGrid, and OpenRouter credentials are configured **per doctor** via the Settings page — not in `.env`.

### 3. Create the database & run migrations

```bash
createdb medreminder
cd backend && npx ts-node src/db/migrate.ts
```

### 4. Start

```bash
# Backend (port 3001)
cd backend && npm run dev

# Frontend (port 5173) — in a separate terminal
cd frontend && npm run dev
```

Open [http://localhost:5173](http://localhost:5173), register an account, then go to **Settings** to add your Twilio / SendGrid / OpenRouter credentials.

---

## Production Deployment

### Recommended Stack (Free Tier)

| Layer | Service | Why |
|-------|---------|-----|
| Database | [Neon](https://neon.tech) | Free serverless Postgres |
| Backend | [Railway](https://railway.app) | Persistent process — scheduler works natively |
| Frontend | [Vercel](https://vercel.com) | Free static hosting + CDN |

---

### Option A — Windows Local (PM2)

Keep the app running after closing your terminal using PM2.

```bash
# 1. Build the backend
cd backend
npm run build

# 2. Install PM2
npm install -g pm2 pm2-windows-startup

# 3. Start backend
pm2 start dist/index.js --name medreminder-backend

# 4. Build and serve frontend
cd ../frontend
npm run build
npm install -g serve
pm2 start "serve -s dist -l 5173" --name medreminder-frontend

# 5. Auto-start on Windows reboot
pm2-windows-startup install
pm2 save
```

Useful PM2 commands:

```bash
pm2 status                      # check running processes
pm2 logs medreminder-backend    # live backend logs
pm2 restart medreminder-backend # restart after code changes
pm2 stop all                    # stop everything
```

---

### Option B — Neon + Railway + Vercel (Recommended)

#### Step 1 — Database (Neon)

1. Sign up at [neon.tech](https://neon.tech) → create a project
2. Copy the connection string (looks like `postgresql://user:pass@ep-xxx.neon.tech/medreminder`)
3. Run migrations from your local machine:

```bash
cd backend
set DATABASE_URL=postgresql://...your-neon-url...
npx ts-node src/db/migrate.ts
```

#### Step 2 — Backend (Railway)

1. Push your repo to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub → select your repo
3. Set **Root Directory** to `backend`
4. Set **Build Command** to `npm run build`
5. Set **Start Command** to `node dist/index.js`
6. Add environment variables:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | your Neon connection string |
| `JWT_SECRET` | any random 32+ character string |
| `PORT` | `3001` |

7. Deploy — Railway keeps the process alive so the `setInterval` scheduler runs normally every 60 seconds
8. Copy your Railway backend URL (e.g. `https://medreminder-backend.railway.app`)

#### Step 3 — Frontend (Vercel)

1. Go to [vercel.com](https://vercel.com) → New Project → import your repo
2. Set **Root Directory** to `frontend`
3. Add environment variable:

| Key | Value |
|-----|-------|
| `VITE_API_URL` | `https://medreminder-backend.railway.app/api` |

4. Deploy

#### Step 4 — Configure credentials

Open your live frontend URL → go to **Settings** → enter your Twilio, SendGrid, and OpenRouter keys.

---

### Option C — Single VPS (Ubuntu/Debian)

#### 1. Install dependencies

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs postgresql nginx

sudo systemctl start postgresql
sudo -u postgres createuser --superuser medreminder
sudo -u postgres createdb -O medreminder medreminder
```

#### 2. Clone & build

```bash
git clone <repo-url> /opt/medreminder
cd /opt/medreminder

cd backend && npm install && npm run build
cd ../frontend && npm install && npm run build
```

#### 3. Backend environment

```bash
cp backend/.env.example backend/.env
nano backend/.env
```

```env
DATABASE_URL=postgresql://medreminder:password@localhost:5432/medreminder
JWT_SECRET=your_long_random_secret_here
PORT=3001
```

#### 4. Run migrations

```bash
cd /opt/medreminder/backend
node dist/db/migrate.js
```

#### 5. Run backend with PM2

```bash
npm install -g pm2

pm2 start /opt/medreminder/backend/dist/index.js --name medreminder-backend
pm2 save
pm2 startup   # follow the printed command to auto-start on reboot
```

#### 6. Serve frontend with Nginx

```bash
sudo nano /etc/nginx/sites-available/medreminder
```

```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Frontend (static files)
    root /opt/medreminder/frontend/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Backend API (proxy)
    location /api/ {
        proxy_pass http://localhost:3001/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/medreminder /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

#### 7. HTTPS with Let's Encrypt

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

### Option D — Docker Compose

Create `docker-compose.yml` at the repo root:

```yaml
version: '3.8'

services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: medreminder
      POSTGRES_USER: medreminder
      POSTGRES_PASSWORD: secret
    volumes:
      - pgdata:/var/lib/postgresql/data

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://medreminder:secret@db:5432/medreminder
      JWT_SECRET: your_long_random_secret_here
      PORT: 3001
    ports:
      - "3001:3001"
    depends_on:
      - db

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  pgdata:
```

Create `backend/Dockerfile`:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
RUN node dist/db/migrate.js || true
CMD ["node", "dist/index.js"]
```

Create `frontend/Dockerfile`:

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

Create `frontend/nginx.conf`:

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://backend:3001/;
    }
}
```

Deploy:

```bash
docker compose up -d --build
```

---

### Option C — Vercel (Frontend + Backend)

> **Important:** Vercel is serverless — functions shut down between requests, so the background `setInterval` scheduler can't run. Instead, a **Vercel Cron Job** calls `/api/cron/process-reminders` every minute to replace it. This works identically but requires a **Vercel Pro plan** (Hobby plan only supports daily crons).

#### Deploy the Backend

1. Push the repo to GitHub.

2. In [vercel.com](https://vercel.com), click **Add New Project** → import your repo → set **Root Directory** to `backend`.

3. Add these **Environment Variables** in the Vercel dashboard:

   | Key | Value |
   |-----|-------|
   | `DATABASE_URL` | `postgresql://user:pass@host:5432/medreminder` |
   | `JWT_SECRET` | any long random string |
   | `CRON_SECRET` | any long random string (protects the cron endpoint) |
   | `FRONTEND_URL` | your frontend Vercel URL (for CORS) |

4. Deploy. Note the backend URL (e.g. `https://medreminder-api.vercel.app`).

5. Vercel will automatically run the cron job every minute based on `vercel.json`.

#### Deploy the Frontend

1. In Vercel, click **Add New Project** → same repo → set **Root Directory** to `frontend`.

2. Add this **Environment Variable**:

   | Key | Value |
   |-----|-------|
   | `VITE_API_URL` | `https://medreminder-api.vercel.app/api` |

3. Deploy.

#### Database

Vercel doesn't include a database. Use one of:
- **[Neon](https://neon.tech)** — free serverless Postgres, best for Vercel
- **[Supabase](https://supabase.com)** — free managed Postgres
- **[Railway](https://railway.app)** — managed Postgres with a free tier

After creating the DB, run migrations once from your local machine:

```bash
DATABASE_URL=<your-prod-db-url> npx ts-node backend/src/db/migrate.ts
```

---

### Option E — Railway / Render / Fly.io

These platforms auto-detect Node.js apps. Key points:

1. **Backend** — set the build command to `npm run build` and start command to `node dist/index.js`. Add environment variables `DATABASE_URL` and `JWT_SECRET` in the dashboard.
2. **Frontend** — set build command to `npm run build` and publish directory to `dist`. Set the environment variable `VITE_API_URL=https://your-backend-url.com`.
3. **Database** — use the platform's managed PostgreSQL add-on, copy the connection string to `DATABASE_URL`.
4. After first deploy, run migrations manually via the platform's shell: `node dist/db/migrate.js`

---

### Frontend API URL

By default the frontend calls `/api` (relative, assumes same-origin via Nginx proxy). For deployments where frontend and backend are on different domains, set in `frontend/.env.production`:

```env
VITE_API_URL=https://your-backend-domain.com
```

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
