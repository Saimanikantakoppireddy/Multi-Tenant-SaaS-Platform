import { v4 as uuidv4 } from "uuid";
import bcrypt from "bcrypt";
import pool from "../config/db.js";
import { logAudit } from "../utils/auditLogger.js";

// POST /api/tenants/:tenantId/users
export const createUser = async (req, res) => {
  try {
    const { email, fullName, role, password } = req.body;
    const { tenantId } = req.params; // from URL

    if (!email || !fullName || !role || !password)
      return res.status(400).json({ success: false, message: "Missing fields" });

    // Ensure tenantId in params matches token (unless super_admin)
    // tenantIsolationMiddleware handles this usually, but let's be safe
    if (req.user.role !== 'super_admin' && req.user.tenantId !== tenantId) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    // SUBSCRIPTION LIMIT CHECK
    const tenantRes = await pool.query("SELECT max_users FROM tenants WHERE id=$1", [tenantId]);
    if (!tenantRes.rows.length) return res.status(404).json({ success: false, message: "Tenant not found" });

    const maxUsers = tenantRes.rows[0].max_users || 5;

    const userCountRes = await pool.query("SELECT count(*) FROM users WHERE tenant_id=$1", [tenantId]);
    const currentUserCount = parseInt(userCountRes.rows[0].count);

    if (currentUserCount >= maxUsers) {
      return res.status(403).json({
        success: false,
        message: `Subscription limit reached. Max users: ${maxUsers}`
      });
    }

    // Check if user exists in OTHER tenants? spec says UNIQUE(tenant_id, email)
    // So same email can exist in different tenants.

    const hash = await bcrypt.hash(password, 10);
    const id = uuidv4();

    await pool.query(
      `INSERT INTO users(id, tenant_id, email, password_hash, full_name, role)
       VALUES($1,$2,$3,$4,$5,$6)`,
      [id, tenantId, email.toLowerCase(), hash, fullName, role]
    );

    await logAudit(tenantId, req.user.userId, "CREATE", "user", id);

    res.status(201).json({ success: true, data: { id, email, fullName, role } });
  } catch (err) {
    if (err.code === '23505') { // Unique violation
      return res.status(409).json({ success: false, message: "User already exists in this tenant" });
    }
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/tenants/:tenantId/users
export const getUsers = async (req, res) => {
  try {
    const { tenantId } = req.params;
    const { page = 1, limit = 10, search } = req.query;
    const offset = (page - 1) * limit;

    let query = "SELECT id, email, full_name, role, created_at FROM users WHERE tenant_id=$1";
    let countQuery = "SELECT COUNT(*) FROM users WHERE tenant_id=$1";
    let params = [tenantId];
    let countParams = [tenantId];

    if (search) {
      query += " AND (full_name ILIKE $2 OR email ILIKE $2)";
      countQuery += " AND (full_name ILIKE $2 OR email ILIKE $2)";
      params.push(`%${search}%`);
      countParams.push(`%${search}%`);
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const users = await pool.query(query, params);
    const totalResult = await pool.query(countQuery, countParams);
    const total = parseInt(totalResult.rows[0].count);

    res.json({
      success: true,
      data: users.rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// PUT /api/users/:userId
export const updateUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { fullName, role } = req.body;
    const requesterTenantId = req.user.tenantId;

    // Verify user belongs to tenant (unless super admin)
    const userRes = await pool.query("SELECT * FROM users WHERE id=$1", [userId]);
    if (userRes.rowCount === 0) return res.status(404).json({ success: false, message: "User not found" });

    const targetUser = userRes.rows[0];

    if (req.user.role !== 'super_admin' && targetUser.tenant_id !== requesterTenantId) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    await pool.query(
      "UPDATE users SET full_name=COALESCE($1, full_name), role=COALESCE($2, role), updated_at=NOW() WHERE id=$3",
      [fullName, role, userId]
    );

    await logAudit(requesterTenantId || targetUser.tenant_id, req.user.userId, "UPDATE", "user", userId);

    res.json({ success: true, message: "User updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// DELETE /api/users/:userId
export const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const requesterId = req.user.userId;
    const requesterTenantId = req.user.tenantId;

    if (userId === requesterId) {
      return res.status(400).json({ success: false, message: "Cannot delete yourself" });
    }

    const userRes = await pool.query("SELECT * FROM users WHERE id=$1", [userId]);
    if (userRes.rowCount === 0) return res.status(404).json({ success: false, message: "User not found" });
    const targetUser = userRes.rows[0];

    if (req.user.role !== 'super_admin' && targetUser.tenant_id !== requesterTenantId) {
      return res.status(403).json({ success: false, message: "Access denied" });
    }

    await pool.query("DELETE FROM users WHERE id=$1", [userId]);

    await logAudit(requesterTenantId || targetUser.tenant_id, req.user.userId, "DELETE", "user", userId);

    res.json({ success: true, message: "User deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
