# MedReminder

A medical appointment reminder platform for healthcare providers. Manage patients, appointments, and send automated reminders to reduce no-shows.

## Features

- **Authentication**: Secure doctor login/registration with JWT
- **Patient Management**: Add and manage patient records
- **Appointment Scheduling**: Create and track appointments
- **Reminder Rules**: Configure automated reminder schedules
- **Analytics**: Track appointment statistics and no-shows

## Tech Stack

- **Backend**: Express.js, TypeScript, PostgreSQL
- **Frontend**: React 19, Vite, TypeScript, React Router
- **Database**: PostgreSQL with uuid for primary keys

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database

### Installation

```bash
# Install all dependencies
npm run install:all
```

### Configuration

Create a `.env` file in `backend/` with:

```
DATABASE_URL=postgresql://user:password@localhost:5432/medreminder
JWT_SECRET=your-secret-key
PORT=3001
```

### Database Setup

```bash
npm run migrate
```

### Running the Application

```bash
# Start backend (port 3001)
npm run backend

# Start frontend (port 5173)
npm run frontend
```

Open http://localhost:5173 in your browser.

## Project Structure

```
medreminder/
├── backend/
│   ├── src/
│   │   ├── db/           # Database connection and migrations
│   │   ├── routes/       # Express route handlers
│   │   ├── middleware/  # Auth middleware
│   │   └── notifications/# Reminder scheduling
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api.ts        # API client
│   │   ├── AuthContext.tsx
│   │   ├── App.tsx
│   │   └── pages/       # React components
│   └── package.json
└── package.json
```

## API Endpoints

- `POST /api/auth/register` - Register new doctor
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current doctor
- `GET/POST /api/patients` - Manage patients
- `GET/POST /api/appointments` - Manage appointments
- `GET/POST /api/reminder-rules` - Configure reminder rules
- `GET /api/reminders` - View scheduled reminders

## License

MIT
