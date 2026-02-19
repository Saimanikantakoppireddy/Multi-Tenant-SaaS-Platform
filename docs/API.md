# API Documentation

Base URL: `http://localhost:5000/api`

## Authentication

### POST /auth/register-tenant
Register a new tenant organization and its first admin.
*   **Body**: `{ "tenantName": "Acme", "subdomain": "acme", "adminEmail": "admin@acme.com", "adminPassword": "password", "adminFullName": "Admin Acme" }`
*   **Response**: `{ "success": true, "data": { "tenantId": "...", "subdomain": "acme" } }`

### POST /auth/login
Login to the system.
*   **Body**: `{ "email": "admin@acme.com", "password": "password", "tenantSubdomain": "acme" }`
*   **Response**: `{ "success": true, "token": "jwt_token..." }`

### GET /auth/me
Get current user info.
*   **Headers**: `Authorization: Bearer <token>`
*   **Response**: `{ "success": true, "user": { ... } }`

### POST /auth/logout
Logout user (logs audit event).

## Tenants

### GET /tenants/:tenantId
Get tenant details.
*   **Response**: `{ "success": true, "data": { "id": "...", "name": "...", "plan": "..." } }`

### PUT /tenants/:tenantId
Update tenant details.

## Users

### POST /tenants/:tenantId/users
Create a new user in the tenant.
*   **Body**: `{ "email": "emp@acme.com", "fullName": "Employee", "role": "user", "password": "password" }`

### GET /tenants/:tenantId/users
List users.
*   **Query**: `?page=1&limit=10&search=emp`

### PUT /users/:userId
Update user details.

### DELETE /users/:userId
Delete a user.

## Projects

### POST /projects
Create a project.
*   **Body**: `{ "name": "Project X", "description": "..." }`

### GET /projects?search=...
List projects.

### PUT /projects/:projectId
Update project.

### DELETE /projects/:projectId
Delete project.

## Tasks

### POST /projects/:projectId/tasks
Create a task.
*   **Body**: `{ "title": "Task 1", "priority": "high", "assigned_to": "userId" }`

### GET /projects/:projectId/tasks
List tasks.

### PUT /tasks/:taskId
Update task details.

### PATCH /tasks/:taskId/status
Update task status.
*   **Body**: `{ "status": "in_progress" }`

## Health Check

### GET /health
Check system status.
*   **Response**: `{ "status": "ok", "database": "connected" }`
