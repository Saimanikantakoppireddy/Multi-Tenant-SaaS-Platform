# Research: Multi-Tenant SaaS Architecture

## 1. Multi-Tenancy Approaches

When designing this system, I evaluated three main approaches to multi-tenancy:

### A. Database-per-Tenant
Each tenant has their own database.
*   **Pros**: strict data isolation, easy backups per tenant.
*   **Cons**: hard to maintain, expensive infrastructure as tenants grow.

### B. Schema-per-Tenant
Shared database, but each tenant has a separate schema.
*   **Pros**: good balance of isolation and resource sharing.
*   **Cons**: migration complexity increased.

### C. Shared Database, Shared Schema (Row-Level Security)
All tenants share the same tables, but every table has a `tenant_id` column.
*   **Pros**: most cost-effective, easiest to manage migrations, highly scalable.
*   **Cons**: implementation complexity in application layer (must ensure `tenant_id` filters EVERYWHERE), risk of data leak if filter is missed.

### My Decision
I selected **Shared Database, Shared Schema**.
I chose this because it allows for rapid development and is suitable for a project of this scale. To mitigate the risk of data leaks, I implemented a robust **Middleware** (`tenantIsolationMiddleware`) that automatically injects the tenant ID into queries, ensuring isolation without manual error.

## 2. Technology Stack Selection

### Backend: Node.js + Express
*   **Why**: I prefer Node.js for its non-blocking I/O, which is great for real-time SaaS apps. The ecosystem for JWT auth (`jsonwebtoken`) and hashing (`bcrypt`) is mature and reliable.

### Database: PostgreSQL
*   **Why**: It is reliable, ACID compliant, and supports JSONB if I need flexibility later.

### Frontend: React
*   **Why**: Component-based architecture makes building interactive Dashboards intuitive.

### DevOps: Docker & Docker Compose
*   **Why**: I used Docker to ensure "works on my machine" consistency. It simplifies the deployment of the DB + Backend + Frontend stack significantly.

## 3. Security Considerations

1.  **JWT Authentication**: I implemented stateless JWTs for scalability.
2.  **RBAC**: Defined strict roles (Super Admin vs Tenant Admin vs User).
3.  **Data Isolation**: Every query MUST filter by `tenant_id`.
4.  **Audit Logging**: I added an `audit_logs` table to track critical actions.
5.  **Password Hashing**: Used Bcrypt for secure password storage.
