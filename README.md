# Carepath

Carepath is a TypeScript learning project for clinic-to-patient follow-up workflows. It uses fictional data only and is not intended for real patient records or clinical use.

## Stack

- React, TypeScript, Vite, and Tailwind CSS for the client
- Node.js, Express, and TypeScript for the API
- MongoDB with Mongoose for follow-up plans and checklist progress

## Run locally

Prerequisites: Node.js and a local MongoDB server, or a MongoDB Atlas connection string.

1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`.
2. Copy `client/.env.example` to `client/.env` if the API is not at `http://localhost:3000/api`.
3. In one terminal, start the API:

   ```powershell
   cd server
   npm install
   npm run dev
   ```

4. In another terminal, start the client:

   ```powershell
   cd client
   npm install
   npm run dev
   ```

Open the Vite URL shown in the client terminal (usually `http://localhost:5173`). The API health check is at `http://localhost:3000/api/health`.

## Stage 2 workflow

- Clinic staff can create a follow-up with a due date and checklist.
- A patient checklist preview can mark steps complete; updates are stored in MongoDB.
- The dashboard shows live progress and summary counts.

The demo has no authentication or access control. Use made-up names and sample instructions only.
