# Club 7 Store — React, Express and MongoDB

## Requirements
Node.js 18+, npm, and MongoDB (local or Atlas).

## Backend
1. Open a terminal in `backend`.
2. Run `npm install`.
3. Copy `.env.example` to `.env`; set `MONGODB_URI` and a long random `JWT_SECRET`.
4. Run `npm run dev`. API: http://localhost:5000

## Frontend
1. Open another terminal in `frontend`.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Run `npm run dev`. Website: http://localhost:5173

## API
- POST `/api/auth/register`
- POST `/api/auth/login`
- GET `/api/auth/me` (Bearer token)
- GET `/api/health`

Registration stores name, email, a bcrypt-hashed password, and membership in MongoDB.
Google/Apple buttons and newsletter form are visual placeholders, not connected integrations.

For production, use HTTPS, secure HttpOnly cookies, CSRF protection, email verification,
password reset, and security review. This learning starter stores JWT in localStorage.
Never commit `.env` or expose database credentials in frontend code.
