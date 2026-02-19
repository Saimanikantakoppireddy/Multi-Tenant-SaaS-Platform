import bcrypt from "bcrypt";
import { v4 as uuidv4 } from "uuid";
import pool from "../config/db.js";

export const runSeeds = async () => {
  const client = await pool.connect();
  try {
    console.log("Starting database seeding...");

    // Check if superadmin exists
    const adminCheck = await client.query(
      "SELECT id FROM users WHERE email='superadmin@system.com'"
    );

    if (adminCheck.rowCount > 0) {
      console.log("Seeds already applied. Skipping.");
      return;
    }

    // Passwords
    const superAdminPass = await bcrypt.hash("Admin@123", 10);
    const demoAdminPass = await bcrypt.hash("Demo@123", 10);
    const userPass = await bcrypt.hash("User@123", 10);

    // 1. Super Admin
    const superAdminId = uuidv4();
    await client.query(`
      INSERT INTO users(id, tenant_id, email, password_hash, full_name, role)
      VALUES($1, NULL, 'superadmin@system.com', $2, 'Super Admin', 'super_admin')
    `, [superAdminId, superAdminPass]);

    console.log("Seeded Super Admin");

    // 2. Tenant: demo
    const tenantId = uuidv4();
    await client.query(`
      INSERT INTO tenants(id, name, subdomain, status, subscription_plan, max_users, max_projects)
      VALUES($1, 'Demo Tenant', 'demo', 'active', 'pro', 20, 20)
    `, [tenantId]);

    console.log("Seeded Demo Tenant");

    // 3. Tenant Admin
    const tenantAdminId = uuidv4();
    await client.query(`
      INSERT INTO users(id, tenant_id, email, password_hash, full_name, role)
      VALUES($1, $2, 'admin@demo.com', $3, 'Demo Admin', 'tenant_admin')
    `, [tenantAdminId, tenantId, demoAdminPass]);

    console.log("Seeded Tenant Admin");

    // 4. Regular User
    const userId = uuidv4();
    await client.query(`
      INSERT INTO users(id, tenant_id, email, password_hash, full_name, role)
      VALUES($1, $2, 'user@demo.com', $3, 'Regular User', 'user')
    `, [userId, tenantId, userPass]);

    console.log("Seeded Regular User");

    // 5. Project
    const projectId = uuidv4();
    await client.query(`
      INSERT INTO projects(id, tenant_id, name, description, status, created_by)
      VALUES($1, $2, 'Alpha Project', 'Initial demo project', 'active', $3)
    `, [projectId, tenantId, tenantAdminId]);

    console.log("Seeded Project");

    // 6. Task
    const taskId = uuidv4();
    await client.query(`
      INSERT INTO tasks(id, project_id, tenant_id, title, description, status, priority, assigned_to, due_date)
      VALUES($1, $2, $3, 'Setup Environment', 'Install dependencies and config', 'in_progress', 'high', $4, NOW() + INTERVAL '3 days')
    `, [taskId, projectId, tenantId, userId]);

    console.log("Seeded Task");
    console.log("All seeds completed successfully!");

  } catch (err) {
    console.error("Seed error:", err);
  } finally {
    client.release();
  }
};
