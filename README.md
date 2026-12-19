# Incident & Runbook Tracker

A clean MERN stack monorepo (`server/` + `client/`) for tracking operational incidents, linking remediation runbooks with Markdown previews, and monitoring key reliability metrics.

## Tech Stack

- **Backend (`server/`)**: Node.js (ESM), Express.js, Mongoose, dotenv, cors, bcryptjs, jsonwebtoken
- **Frontend (`client/`)**: React (Vite), Tailwind CSS, React Router, lucide-react, react-markdown

## Project Structure

```text
incident-runbook-tracker/
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js
│   │   │   ├── errorMiddleware.js   # TODO stub
│   │   │   └── validate.js          # TODO stub (zod)
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seed.js
│   │   └── server.js
│   └── tests/
│       └── incidents.test.js        # TODO stub (Jest + Supertest)
└── client/
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── api/client.js
        ├── components/
        ├── context/AuthContext.jsx
        ├── pages/
        ├── App.jsx
        ├── index.css
        └── main.jsx
```

## Getting Started

### 1. Backend Setup

```bash
cd server
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm install
npm run seed
npm run dev
```

The API runs on `http://localhost:5000`. Health check: `GET http://localhost:5000/api/health`.

### 2. Frontend Setup

```bash
cd client
npm install
npm run dev
```

The React app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

## Demo Credentials (after seeding)

- **Email**: `admin@incidenttracker.dev`
- **Password**: `password123`

## Remaining TODO Stubs (for self-implementation)

1. **Request validation (`zod`)**: `server/src/middleware/validate.js` (wire into incident & runbook routes)
2. **Centralized error handler**: `server/src/middleware/errorMiddleware.js` (mount at the bottom of `server/src/server.js`)
3. **Stats aggregation & `resolvedAt`**: `GET /api/incidents/stats` and automatic `resolvedAt` handling in `server/src/controllers/incidentController.js`
4. **Automated API tests**: `server/tests/incidents.test.js` (Jest + Supertest)
