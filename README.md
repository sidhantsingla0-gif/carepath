# Carepath

Carepath is a full-stack TypeScript learning project for coordinating clinic-to-patient follow-up workflows. It uses **fictional data only** and is strictly a portfolio/learning demo—it is **not** a clinical product and must not be used for real patient records, diagnosis, prescribing, or medical decisions.

## Features

- **Clinic Staff Auth (`/login`)**: Email/password registration and login with `bcryptjs` + JWT, plus a 1-click **Demo Staff (Sam Carter)** login.
- **Staff Dashboard (`/`)**: Summary KPI cards, follow-up queue with search and status filters (`All`, `Active`, `Needs review`, `Due today`, `Overdue`, `Completed`), overdue badges, and full create/edit/delete workflows.
- **Dedicated Patient Checklist (`/patient/:id`)**: Shareable patient-facing checklist view where users can mark steps complete and download care instruction documents without logging in as staff.
- **Document Attachments**: Upload, preview, download, and delete PDF, PNG, and JPEG instruction files (≤ 5 MB) behind a `StorageService` adapter backed by **MongoDB GridFS** (persists across restarts with zero AWS setup required, and cleanly swappable for S3 in the future).
- **In-App Notifications**: MongoDB-backed staff notification feed and header bell badge triggered when steps/plans are completed, plans are flagged for review, or documents are attached.
- **Validation & Safety**: Zod request and environment validation on the API, magic-byte file verification, atomic checklist step updates, and automated unit/integration tests on both client and server.

## Stack

- **Client**: React 19, TypeScript, React Router, Vite, Tailwind CSS v4, Vitest + React Testing Library
- **Server**: Node.js, Express 5, TypeScript, Zod, Multer, `bcryptjs`, `jsonwebtoken`, Vitest + Supertest
- **Database & File Storage**: MongoDB with Mongoose + GridFS (`StorageService` adapter)

## Run locally

Prerequisites: Node.js and a local MongoDB server or MongoDB Atlas connection string.

1. Copy `server/.env.example` to `server/.env` and configure:
   - `PORT=3000`
   - `CLIENT_ORIGIN=http://localhost:5173`
   - `MONGODB_URI=<your MongoDB connection string>`
   - `JWT_SECRET=<random string of at least 16 characters>` (required when `NODE_ENV=production`)
2. Copy `client/.env.example` to `client/.env` if your API is not at `http://localhost:3000/api`:
   - `VITE_API_URL=http://localhost:3000/api`
3. Install dependencies, optionally seed fictional sample data, and start the API:

   ```powershell
   cd server
   npm install
   npm run seed
   npm run dev
   ```

   *(Use `npm run seed -- --reset` to replace existing sample follow-ups.)*

4. In a second terminal, start the client:

   ```powershell
   cd client
   npm install
   npm run dev
   ```

Open `http://localhost:5173` in your browser. The API health check is at `http://localhost:3000/api/health`.

## Deploy (Render + Vercel)

1. **MongoDB Atlas**: Ensure your cluster is active and Network Access allows your Render service (`0.0.0.0/0` or Render outbound IPs).
2. **API on Render** (configured via [`render.yaml`](render.yaml)):
   - Connect this repository to Render (or create a Web Service with **Root Directory** `server`).
   - Build command: `npm install --include=dev && npm run build` · Start command: `npm start` · Health check: `/api/health`.
   - Set environment variables: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (≥ 16 characters), and `CLIENT_ORIGIN` (your Vercel URL, e.g., `https://carepath.vercel.app`).
3. **Frontend on Vercel** (SPA rewrites configured via [`client/vercel.json`](client/vercel.json)):
   - Import this repository in Vercel with **Root Directory** `client`.
   - Set `VITE_API_URL=https://<your-render-service>.onrender.com/api` and deploy.
   - Confirm `CLIENT_ORIGIN` on Render matches your final Vercel domain (comma-separated if using preview/custom domains).

## Testing & Verification

Run from inside each package directory:

```powershell
# Server tests & TypeScript build
cd server
npm test
npm run build

# Client tests, TypeScript/Vite build & ESLint
cd client
npm test
npm run build
npm run lint
```

## API Overview

### Public / Patient-Facing Endpoints
- `GET /api/health` — API health check
- `POST /api/auth/register` — Register a clinic staff account
- `POST /api/auth/login` — Sign in with email and password
- `POST /api/auth/demo` — Sign in as demo staff (`sam@carepath.demo`)
- `GET /api/follow-ups/:id` — Fetch a single follow-up plan for `/patient/:id`
- `PATCH /api/follow-ups/:id/steps/:stepId` — Toggle checklist step completion
- `GET /api/follow-ups/:id/attachments/:attachmentId` — View or download (`?download=1`) an attached file

### Protected Staff Endpoints (`Authorization: Bearer <token>`)
- `GET /api/auth/me` — Verify session and return current staff user
- `GET /api/follow-ups?status=&search=` — List and filter follow-ups
- `POST /api/follow-ups` — Create a follow-up plan
- `PATCH /api/follow-ups/:id` — Update plan details, review flag, or steps
- `DELETE /api/follow-ups/:id` — Delete a plan (cascades GridFS files and notifications)
- `POST /api/follow-ups/:id/attachments` — Upload a PDF/PNG/JPEG attachment (`file` field, ≤ 5 MB)
- `DELETE /api/follow-ups/:id/attachments/:attachmentId` — Remove an attachment
- `GET /api/notifications` — List recent notifications and `unreadCount`
- `PATCH /api/notifications/:id/read` — Mark a notification as read
- `POST /api/notifications/read-all` — Mark all notifications as read

## Disclaimer

Use made-up names and sample instructions only. Carepath is a learning-stage demo and must never be used for real patient data or clinical decision-making.
