# Technical Specification

## 1. Directory Structure

```
/
├── backend/
│   ├── migrations/       # SQL Migration files
│   ├── seeds/            # Seed data
│   ├── src/
│   │   ├── config/       # DB config
│   │   ├── controllers/  # API Logic
│   │   ├── middleware/   # Auth, Role, Tenant Isolation
│   │   ├── models/       # (Optional, using direct SQL)
│   │   ├── routes/       # Express Routes
│   │   ├── utils/        # Helpers (auditLogger, runSeeds)
│   │   └── index.js      # Entry Point
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.js
│   │   └── index.js
│   ├── Dockerfile
│   └── package.json
├── database/             # (Optional DB scripts)
├── docs/                 # Documentation
├── docker-compose.yml
└── README.md
```

## 2. Setup Guide

### Prerequisites
*   Docker & Docker Compose
*   Node.js v18+ (for local dev)

### Docker Deployment (Recommended)
1.  Run `docker-compose up --build`
2.  Access Backend at `http://localhost:5000`
3.  Access Frontend at `http://localhost:3000`
4.  Database is exposed at port `5432`

### Local Development
1.  **Backend**:
    *   `cd backend`
    *   `npm install`
    *   `cp .env.example .env` (Configure DB credentials)
    *   `npm start` (or `node src/index.js`)
2.  **Frontend**:
    *   `cd frontend`
    *   `npm install`
    *   `npm start`

## 3. Environment Variables

### Backend (.env)
*   `PORT=5000`
*   `DB_HOST=localhost` (or `database` in docker)
*   `DB_USER=postgres`
*   `DB_PASSWORD=postgres`
*   `DB_NAME=saas_db`
*   `JWT_SECRET=your_secret_key`

### Frontend (.env)
*   `REACT_APP_API_URL=http://localhost:5000/api`
