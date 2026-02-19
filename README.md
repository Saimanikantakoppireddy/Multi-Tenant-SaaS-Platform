# Multi‑Tenant SaaS Platform

## 🌟 Project Overview
This is a production‑grade, scalable **B2B SaaS application** I built to demonstrate my expertise in advanced multi‑tenancy, secure role‑based access control (RBAC), and tenant data isolation.

I designed this project as a complete "SaaS‑in‑a‑Box" solution featuring a **React 19** frontend, **Node.js/Express** backend, **PostgreSQL** database, and full **Docker** orchestration. My focus was on simulating a real‑world Enterprise application where data security and tenant separation are paramount.

---

## 🏗️ Architecture Diagram

```ascii
     [ Browser (Client) ]
            │
            ▼
    [ React Frontend (User UI) ]
            │
            │ (JWT Auth Header)
            ▼
  [ Node.js + Express API Gateway ] ───▶ [ Auth Middleware (RBAC Check) ]
            │                                   │
            │ (SQL Queries + Tenant ID)         │
            ▼                                   │
      [ PostgreSQL Database ] ◀─────────────────┘
      (Data Isolated by tenant_id)
```

**Workflow:**
1.  **User logs in**, generating a secure **JWT** containing their `tenant_id` and `role`.
2.  **Frontend requests** attach this token to the `Authorization` header.
3.  **Backend Middleware** verifies the signature and extracts the `tenant_id`.
4.  **Controllers** automatically inject this `tenant_id` into every SQL query (`WHERE tenant_id = $1`), ensuring a user can **never** access another organization's data.

---

## 🚀 Features

### 🛡️ Security & Isolation
*   **True Multi‑Tenancy:** Logical separation of data using a single shared database strategy with `tenant_id` enforcement.
*   **Secure Authentication:** Stateless **JWT** (JSON Web Token) authentication with auto‑logout on expiry.
*   **Leak‑Proof API:** Backend middleware blocks cross‑tenant requests even if a malicious user manipulates their frontend ID.

### 👤 Role‑Based Access Control (RBAC)
The platform enforces a strict hierarchy:
*   **Tenant Admin:** Full control. Can invite users, manage subscription limits, and delete projects.
*   **Project Manager:** Can create/delete specific projects and tasks but cannot manage users.
*   **Member:** Read‑only access to projects; strictly blocked from creating data.

### ⚡ Core Functionality
*   **Project & Task Management:** Create, track, and update project status with real‑time UI feedback.
*   **Team Management:** Admins can invite new members (password auto‑generated).
*   **Subscription Enforcement:** Hard limits on maximum users (5) and projects (3) per tenant to simulate pricing tiers.
*   **Sleek UI:** Built with **React 19**, featuring a modern "Enterprise Hybrid" theme, Glassmorphism effects, and Loading Skeletons.

---

## 🔐 Roles & Permissions Table

| Permission | 👑 Tenant Admin | 👔 Project Manager | 👤 Member |
| :--- | :---: | :---: | :---: |
| **Invite Users** | ✅ | ❌ | ❌ |
| **Create Project** | ✅ | ❌ | ❌ |
| **Delete Project** | ✅ | ✅ | ❌ |
| **Create Task** | ✅ | ✅ | ❌ |
| **Delete Task** | ✅ | ✅ | ❌ |
| **View Dashboard** | ✅ | ✅ | ✅ |

---

## 🗂️ Folder Structure

```text
multi-tenant-saas/
├── backend/
│   ├── src/
│   │   ├── config/         # Database connection & env setup
│   │   ├── controllers/    # Logic for Auth, Projects, Tasks, Users
│   │   ├── middleware/     # JWT Auth & Role Validation Layer
│   │   ├── routes/         # API Endpoint definitions
│   │   └── index.js        # Server Entry Point
│   └── Dockerfile          # Backend Container Config
├── frontend/
│   ├── src/
│   │   ├── components/     # Reusable UI (Sidebar, Cards)
│   │   ├── layouts/        # Dashboard Shell Layout
│   │   ├── pages/          # Login, Dashboard, TaskBoard, Users
│   │   └── services/       # ISO Axios instance with Interceptors
│   └── Dockerfile          # Frontend Container Config
├── database/               # SQL Init Scripts (Allocated Volumes)
├── docker-compose.yml      # Orchestration for App + DB
└── .env.example            # Template for environment variables
```

---

## ⚙️ Environment Setup

### Prerequisites
*   **Node.js** (v18+)
*   **Docker** & **Docker Compose**
*   **PostgreSQL** (if running locally without Docker)

### Configuration
1.  **Clone the repository**.
2.  **Create your env file**:
    ```bash
    cp .env.example .env
    ```
3.  **Update `.env`** (optional, defaults work out-of-the-box):
    ```env
    # Backend
    PORT=5000
    JWT_SECRET=super_secure_production_key_2024
    
    # Database
    POSTGRES_USER=postgres
    POSTGRES_PASSWORD=postgres
    POSTGRES_DB=saas_db
    DB_HOST=database
    ```

---

## ▶️ How To Run

Get the entire stack running in one command. This builds the images, sets up the database, and connects the network.

```bash
docker-compose up -d --build
```

*   **Frontend:** Open [http://localhost:3000](http://localhost:3000)
*   **Backend API:** Running at [http://localhost:5000](http://localhost:5000)
*   **Database:** Port `5432` exposed locally.

To stop the app:
```bash
docker-compose down
```

---

## 🔑 API Authentication Flow

### 1. Login Request
**POST** `/api/auth/login`
```json
{
  "email": "admin@alpha.com",
  "password": "password123"
}
```

### 2. Standardized Response
**200 OK**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsIn...",
    "user": {
      "id": "u-123",
      "email": "admin@alpha.com",
      "role": "tenant_admin",
      "tenantId": "t-alpha"
    }
  }
}
```

The frontend stores this **token** in `localStorage` and attaches it to every subsequent request:
`Authorization: Bearer <token>`

---

## 🔍 Tenant Isolation Logic

This is the "Secret Sauce" of the platform. We **never** trust the frontend to tell us which tenant data to fetch. Instead, we extract the trusted `tenantId` from the verified JWT.

**Insecure (Bad Practice):**
```javascript
// ❌ Dangerous: User can change 'tenantId' in the body
const { tenantId } = req.body;
db.query("SELECT * FROM projects WHERE tenant_id = $1", [tenantId]);
```

**Secure (Our Implementation):**
```javascript
// ✅ Secure: 'tenantId' comes from the signed JWT
const { tenantId } = req.user; 
db.query("SELECT * FROM projects WHERE tenant_id = $1", [tenantId]);
```
This forces a hard boundary. Even if a user knows a Project ID from another company, the query returns nothing because the `tenant_id` mismatch filters it out at the database level.

---

## 🧪 Test Cases

We have verified the following critical scenarios:

1.  **Cross-Tenant Access:**
    *   *Action:* Logged in as **Alpha Admin**, manually tried to fetch a **Beta Project** by ID.
    *   *Result:* **404 Not Found** (Filtered out by SQL). ✅
2.  **Member Restrictions:**
    *   *Action:* Logged in as **Member**, tried to send a `POST /tasks` request.
    *   *Result:* **403 Forbidden** (Blocked by Role Middleware). ✅
3.  **Admin Privileges:**
    *   *Action:* Logged in as **Tenant Admin**, deleted a project.
    *   *Result:* **200 OK** (Resource removed). ✅
4.  **Data Persistence:**
    *   *Action:* Restarted Docker containers.
    *   *Result:* Data remained intact (Volume mapping verified). ✅

---

## 🧠 What I Learned

*   **SaaS Architecture:** Designing for multi-tenancy is mostly about **discipline** in the data layer. Every single query must be scoped.
*   **RBAC Security:** Role checks belong in the **Backend Middleware**, not just hidden buttons on the Frontend.
*   **PostgreSQL Isolation:** A "Shared Database, Shared Schema" approach is the most cost-effective and scalable way to handle thousands of tenants compared to "One DB per Tenant".
*   **Docker Orchestration:** Networking between containers (`depends_on`, generic hostnames like `database`) simplifies the "works on my machine" problem drastically.

---

## 🏁 Resume Section

*   **Architected a Multi-Tenant SaaS Platform:** Built a secure, scalable B2B solution using **React**, **Node.js**, and **PostgreSQL**.
*   **Implemented Secure Auth & RBAC:** Designed a custom JWT authentication system with strict Role-Based Access Control and middleware-level permission enforcement.
*   **Enforced Data Isolation:** Engineered robust SQL patterns to ensure strict tenant data segregation, preventing critical cross-tenant data leaks.
*   **Orchestration & DevOps:** Containerized the full stack using **Docker Compose** for consistent development and deployment environments.
