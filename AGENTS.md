# AGENTS.md - Agentic Coding Guidelines

This document provides guidelines for agents working on the MedReminder codebase.

## Project Overview

MedReminder is a medical appointment reminder platform with:
- **Backend**: Express.js + TypeScript + PostgreSQL (runs on port 3001)
- **Frontend**: React 19 + Vite + TypeScript + React Router (runs on port 5173)

## Commands

### Setup

```bash
# Install all dependencies
npm run install:all

# Run database migrations
npm run migrate
```

### Backend

```bash
# Start dev server (hot reload)
cd backend && npm run dev

# Build for production
cd backend && npm run build

# Start production server
cd backend && npm run start
```

### Frontend

```bash
# Start dev server (hot reload)
cd frontend && npm run dev

# Build for production
cd frontend && npm run build

# Run linter
cd frontend && npm run lint

# Run linter with auto-fix
cd frontend && npm run lint -- --fix

# Preview production build
cd frontend && npm run preview
```

### Running a Single Test

**Note**: This project does not currently have a test framework configured. To add tests:
- Backend: Install Jest/Jest-TS and add test scripts to `backend/package.json`
- Frontend: Install Vitest (works well with Vite) and add test scripts to `frontend/package.json`

Example for frontend with Vitest:
```bash
cd frontend && npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
# Add to frontend/package.json scripts: "test": "vitest", "test:run": "vitest run"
```

## Code Style Guidelines

### TypeScript Configuration

- **Backend**: Strict mode enabled (`backend/tsconfig.json`)
- **Frontend**: Uses TypeScript 5.9 with Vite's built-in TypeScript support
- Enable strict typing - avoid `any` where possible

### Imports

**Backend (Express routes)**:
```typescript
// Order: external libs → internal imports
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../db';
```

**Frontend (React)**:
```typescript
// Order: external libs → internal imports
import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import Layout from './pages/Layout'
```

### Naming Conventions

- **Files**: camelCase for `.ts` files, PascalCase for `.tsx` components
- **Variables/functions**: camelCase
- **React components**: PascalCase
- **Database tables**: snake_case (e.g., `ar_doctors`, `ar_appointments`)
- **Database columns**: snake_case

### React Patterns

- Use functional components with hooks
- Use TypeScript interfaces for component props
- Destructure props in function signature
- Extract reusable logic into custom hooks
- Use React Query (`@tanstack/react-query`) for server state

Example:
```typescript
interface Props {
  title: string;
  onSubmit: () => void;
}

export default function MyComponent({ title, onSubmit }: Props) {
  // component code
}
```

### Error Handling

**Backend**:
- Return appropriate HTTP status codes (400, 401, 404, 409, 500)
- Catch specific errors (e.g., `err.code === '23505'` for unique violations)
- Log errors with `console.error(err)` for debugging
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
- Catch async errors and display user-friendly messages
- Use try/catch with finally for loading states

```typescript
try {
  await login(email, password)
  navigate('/dashboard')
} catch (err: any) {
  setError(err.response?.data?.error || 'Login failed')
} finally {
  setLoading(false)
}
```

### API Patterns

**Backend routes**:
- Use Express Router for route modularity
- Validate required fields at route handler start
- Return consistent JSON response structure

**Frontend API**:
- Use axios for HTTP requests
- Create API service module (`frontend/src/api.ts`)
- Use React Query for data fetching and caching

### Styling

- Currently using inline styles for simplicity
- For new components, consider CSS modules or a styling solution
- Keep consistent spacing and border radius (6px for inputs/buttons, 12px for cards)

### Security

- Never commit secrets or API keys
- Use environment variables (`.env`) for sensitive config
- Hash passwords with bcryptjs
- Use JWT for authentication
- Validate and sanitize all user inputs

### Database

- Use parameterized queries to prevent SQL injection
- Follow existing table naming (prefix `ar_` for appointment reminder tables)
- Run migrations before starting the server

### ESLint (Frontend)

The frontend uses ESLint with:
- @eslint/js
- typescript-eslint
- eslint-plugin-react-hooks
- eslint-plugin-react-refresh

Run `npm run lint` before committing to catch issues.

## File Structure

```
medreminder/
├── backend/
│   ├── src/
│   │   ├── db/           # Database connection and migrations
│   │   ├── routes/       # Express route handlers
│   │   ├── middleware/  # Express middleware (auth)
│   │   ├── notifications/# Reminder scheduling logic
│   │   └── index.ts      # Entry point
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api.ts        # API service
│   │   ├── AuthContext.tsx
│   │   ├── App.tsx       # Main app with routes
│   │   ├── main.tsx      # Entry point
│   │   └── pages/        # Page components
│   ├── package.json
│   └── eslint.config.js
└── package.json          # Root scripts
```

## Development Workflow

1. Create a `.env` file in `backend/` with `JWT_SECRET`, `DATABASE_URL`, and `PORT`
2. Run `npm run migrate` to set up the database
3. Start backend: `npm run backend` (port 3001)
4. Start frontend: `npm run frontend` (port 5173)
5. Make changes and test locally
6. Run `npm run lint` on frontend before committing

## Common Issues

- **CORS errors**: Ensure backend CORS is configured for the frontend origin
- **Database connection**: Verify `DATABASE_URL` is set in backend `.env`
- **Token expiration**: JWT expires in 7 days; implement refresh if needed
