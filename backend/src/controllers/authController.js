import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import pool from "../config/db.js";
import { logAudit } from "../utils/auditLogger.js";

/* =====================================================
   REGISTER TENANT
===================================================== */
export const registerTenant = async (req, res) => {
  const client = await pool.connect();
  try {
    const { tenantName, subdomain, adminEmail, adminPassword, adminFullName } = req.body;

    if (!tenantName || !subdomain || !adminEmail || !adminPassword || !adminFullName) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }

    const tenantCheck = await client.query(
      "SELECT id FROM tenants WHERE subdomain=$1",
      [subdomain.toLowerCase()]
    );

    if (tenantCheck.rowCount > 0) {
      return res.status(409).json({ success: false, message: "Subdomain already exists" });
    }

    const tenantId = uuidv4();
    const adminId = uuidv4();
    const hash = await bcrypt.hash(adminPassword, 10);

    // START TRANSACTION
    await client.query("BEGIN");

    await client.query(
      `INSERT INTO tenants(id,name,subdomain,status,subscription_plan,max_users,max_projects)
       VALUES($1,$2,$3,'active','free',5,3)`,
      [tenantId, tenantName, subdomain.toLowerCase()]
    );

    await client.query(
      `INSERT INTO users(id,tenant_id,email,password_hash,full_name,role)
       VALUES($1,$2,$3,$4,$5,'tenant_admin')`,
      [adminId, tenantId, adminEmail.toLowerCase(), hash, adminFullName]
    );

    await client.query("COMMIT");

    res.status(201).json({
      success: true,
      message: "Tenant registered successfully",
      data: { tenantId, subdomain }
    });

  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  } finally {
    client.release();
  }
};

/* =====================================================
   LOGIN
===================================================== */
export const login = async (req, res) => {
  try {
    const { email, password, tenantSubdomain } = req.body;

    if (!email || !password || !tenantSubdomain) {
      return res.status(400).json({ success: false, message: "Missing credentials" });
    }

    let tenantId = null;

    if (tenantSubdomain !== "system") {
      const tenant = await pool.query(
        "SELECT id,status FROM tenants WHERE subdomain=$1",
        [tenantSubdomain.toLowerCase()]
      );

      if (!tenant.rowCount) {
        return res.status(404).json({ success: false, message: "Tenant not found" });
      }

      tenantId = tenant.rows[0].id;
    }

    const userRes = await pool.query(
      `SELECT * FROM users WHERE email=$1 AND
       (tenant_id=$2 OR (tenant_id IS NULL AND $2 IS NULL))`,
      [email.toLowerCase(), tenantId]
    );

    if (!userRes.rowCount) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const user = userRes.rows[0];
    const match = await bcrypt.compare(password, user.password_hash);

    if (!match) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }

    const token = jwt.sign(
      { userId: user.id, tenantId: user.tenant_id, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenant_id
      },
      expiresIn: "24h"
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

/* =====================================================
   GET CURRENT USER
===================================================== */
export const getMe = async (req, res) => {
  try {
    const user = req.user; // coming from JWT middleware

    res.json({
      success: true,
      user: {
        id: user.userId,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId
      }
    });
  } catch (err) {
    console.error("AUTH ME ERROR:", err);
    res.status(401).json({ success: false, message: "Unauthorized" });
  }
};

/* =====================================================
   LOGOUT
===================================================== */
export const logout = async (req, res) => {
  await logAudit(req.user.tenantId, req.user.userId, "LOGOUT", "user", req.user.userId);
  res.json({ success: true, message: "Logged out successfully" });
};
