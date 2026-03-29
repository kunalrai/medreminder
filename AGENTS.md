# AGENTS.md - Agentic Coding Guidelines

This document provides guidelines for agents working on the MedReminder codebase.

## Project Overview

- **Backend**: Express.js + TypeScript + PostgreSQL (port 3001)
- **Frontend**: React 19 + Vite + TypeScript + Tailwind CSS (port 5173)

## Commands

### Setup
```bash
npm run install:all   # Install all dependencies
npm run migrate      # Run database migrations
```

### Backend
```bash
cd backend && npm run dev    # Start dev server (hot reload)
cd backend && npm run build  # Build for production
cd backend && npm run start  # Start production server
```

### Frontend
```bash
cd frontend && npm run dev        # Start dev server
cd frontend && npm run build      # Build for production
cd frontend && npm run lint      # Run linter
cd frontend && npm run lint -- --fix  # Lint with auto-fix
cd frontend && npm run preview    # Preview production build
```

### Running a Single Test
No test framework is currently configured. To add tests:
- **Backend**: Install Jest/Jest-TS
- **Frontend**: Install Vitest (`npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom`)

## Code Style Guidelines

### TypeScript
- Backend uses strict mode (`backend/tsconfig.json`)
- Avoid `any` - use proper types
- Enable strict null checks

### Imports (order: external → internal)
```typescript
// Backend
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db';

// Frontend
import React from 'react';
import { useAuth } from './AuthContext';
import Layout from './pages/Layout';
```

### Naming Conventions
- Files: `camelCase.ts`, `PascalCase.tsx`
- Variables/functions: camelCase
- React components: PascalCase
- Database tables/columns: snake_case (prefix `ar_`)

### React Patterns
- Use functional components with hooks
- Use TypeScript interfaces for props
- Destructure props in function signature
- Use React Query for server state
```typescript
interface Props {
  title: string;
  onSubmit: () => void;
}

export default function MyComponent({ title, onSubmit }: Props) {
  // ...
}
```

### Error Handling

**Backend**:
- Return appropriate HTTP status codes (400, 401, 404, 409, 500)
- Catch specific errors (e.g., `err.code === '23505'`)
- Never expose internal error details to clients

```typescript
try {
  // operation
} catch (err: any) {
  if (err.code === '23505') return res.status(409).json({ error: 'Email already registered' });
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}
```

**Frontend**:
```typescript
try {
  await login(email, password);
  navigate('/dashboard');
} catch (err: any) {
  setError(err.response?.data?.error || 'Login failed');
} finally {
  setLoading(false);
}
```

### API Patterns
- Backend: Express Router, validate required fields, consistent JSON responses
- Frontend: Use axios, create API service module (`frontend/src/api.ts`), use React Query

### Styling
- Uses Tailwind CSS for styling
- Consistent spacing and border radius (6px inputs/buttons, 12px cards)

### Security
- Never commit secrets - use `.env` files
- Hash passwords with bcryptjs
- Use JWT for authentication
- Parameterized queries for SQL

### ESLint (Frontend)
Uses @eslint/js, typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh.
Run `npm run lint` before committing.

## File Structure
```
medreminder/
├── backend/
│   ├── src/
│   │   ├── db/           # Database connection and migrations
│   │   ├── routes/       # Express route handlers
│   │   ├── middleware/   # Auth middleware
│   │   ├── notifications/# Reminder scheduling
│   │   └── index.ts     # Entry point
├── frontend/
│   ├── src/
│   │   ├── api.ts        # API service
│   │   ├── AuthContext.tsx
│   │   ├── App.tsx
│   │   └── pages/        # Page components
└── package.json
```

## Development Workflow
1. Create `.env` in `backend/` with `JWT_SECRET`, `DATABASE_URL`, `PORT`
2. Run `npm run migrate`
3. Start servers: `npm run backend` and `npm run frontend`
4. Run `npm run lint` before committing

## Common Issues
- **CORS**: Ensure backend CORS is configured for frontend origin
- **Database**: Verify `DATABASE_URL` in `.env`
- **JWT**: Token expires in 7 days
