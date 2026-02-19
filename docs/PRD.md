# Product Requirements Document (PRD)

## 1. Introduction
The **Multi-Tenant SaaS Platform** is a robust Project & Task management tool I designed. My goal was to build a system where organizations can manage their work in completely isolated environments, ensuring that data never leaks between tenants.

## 2. Personas

I designed the system to cater to three specific user roles:

*   **Super Admin**: The system owner (me/you). I have the power to view all tenants and manage global settings.
*   **Tenant Admin**: The customer (Organization owner). They can manage their own users, projects, and billing, but cannot see other tenants.
*   **Regular User**: The employee. They can only view projects/tasks assigned to them within their organization.

## 3. Functional Requirements (FR)

### Auth & Tenants
1.  Register a new Tenant (creates Tenant + Admin).
2.  Login with Email/Password + Subdomain.
3.  Support multiple tenants with data isolation.

### User Management
4.  Tenant Admin can invite/create users.
5.  Users can be listed with pagination/search.
6.  Max user limit per tenant plan.

### Projects
7.  Create Projects (Max project limit per plan).
8.  View Projects (Filter by status).
9.  Update/Delete Projects.

### Tasks
10. Create tasks within a project.
11. Assign tasks to users.
12. Update task status (ToDo -> In Progress -> Done).
13. Filter tasks by priority/status.

### Audit
14. Log usage (Login/Logout).
15. Log critical mutations (Create/Update/Delete).

## 4. Non-Functional Requirements (NFR)

1.  **Performance**: APIs should respond < 200ms.
2.  **Security**: Passwords hashed, JWT for sessions, HTTPS (in prod).
3.  **Scalability**: Dockerized for horizontal scaling.
4.  **Reliability**: 99.9% uptime goal.
5.  **Maintainability**: Clean code, standard middleware pattern.
