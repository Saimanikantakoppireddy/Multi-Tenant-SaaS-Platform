# System Architecture

## 1. High-Level Overview

I structured the system using a typical 3-tier architecture to ensure separation of concerns:

*   **Client (Frontend)**: A React Single Page Application (SPA). I prioritized a clean UI that interacts with the Backend via REST API.
*   **Server (Backend)**: Node.js + Express API. This handles all business logic, authentication, and enforces the critical tenant isolation rules.
*   **Database**: PostgreSQL. I chose this for its robustness and relational data integrity.

## 2. Component Diagram

```mermaid
graph TD
    Client[React Client] -->|HTTP Requests| API_Gateway[Express Backend]
    API_Gateway --> Auth[Auth Controller]
    API_Gateway --> Tenant[Tenant Controller]
    API_Gateway --> User[User Controller]
    API_Gateway --> Project[Project Controller]
    API_Gateway --> Task[Task Controller]
    
    Auth --> DB[(PostgreSQL)]
    Tenant --> DB
    User --> DB
    Project --> DB
    Task --> DB
```

## 3. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    TENANTS ||--o{ USERS : "has many"
    TENANTS ||--o{ PROJECTS : "owns"
    TENANTS ||--o{ TASKS : "owns"
    PROJECTS ||--o{ TASKS : "contains"
    USERS ||--o{ TASKS : "assigned to"
    USERS ||--o{ PROJECTS : "created by"

    TENANTS {
        UUID id PK
        string name
        string subdomain UK
        string status
        string subscription_plan
        int max_users
        int max_projects
    }
    
    USERS {
        UUID id PK
        UUID tenant_id FK
        string email
        string password_hash
        string full_name
        string role
    }

    PROJECTS {
        UUID id PK
        UUID tenant_id FK
        string name
        string description
        string status
        UUID created_by FK
    }

    TASKS {
        UUID id PK
        UUID project_id FK
        UUID tenant_id FK
        string title
        string description
        string status
        string priority
        UUID assigned_to FK
        date due_date
    }

    AUDIT_LOGS {
        UUID id PK
        UUID tenant_id FK
        UUID user_id FK
        string action
        string entity_type
        UUID entity_id
    }
```
