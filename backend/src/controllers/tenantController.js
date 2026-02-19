import pool from "../config/db.js";
import { logAudit } from "../utils/auditLogger.js";

export const getAllTenants = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const offset = (page - 1) * limit;

    let query = "SELECT * FROM tenants";
    let countQuery = "SELECT COUNT(*) FROM tenants";
    let params = [];
    let countParams = [];

    if (search) {
      query += " WHERE name ILIKE $1 OR subdomain ILIKE $1";
      countQuery += " WHERE name ILIKE $1 OR subdomain ILIKE $1";
      params.push(`%${search}%`);
      countParams.push(`%${search}%`);
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const tenants = await pool.query(query, params);
    const totalResult = await pool.query(countQuery, countParams);
    const total = parseInt(totalResult.rows[0].count);

    res.json({
      success: true,
      data: tenants.rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getTenantById = async (req, res) => {
  try {
    const tenant = await pool.query("SELECT * FROM tenants WHERE id=$1", [req.params.tenantId]);
    if (!tenant.rows.length) {
      return res.status(404).json({ success: false, message: "Tenant not found" });
    }
    res.json({ success: true, data: tenant.rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateTenant = async (req, res) => {
  try {
    const { status, subscription_plan, max_users, max_projects, name } = req.body;
    const tenantId = req.params.tenantId;

    // RBAC for specialized fields
    if (req.user.role !== 'super_admin') {
      if (status || subscription_plan || max_users || max_projects) {
        return res.status(403).json({ success: false, message: "Permission denied to update sensitive fields" });
      }
    }

    await pool.query(
      `UPDATE tenants SET 
        status=COALESCE($1, status), 
        subscription_plan=COALESCE($2, subscription_plan), 
        max_users=COALESCE($3, max_users), 
        max_projects=COALESCE($4, max_projects), 
        name=COALESCE($5, name),
        updated_at=NOW()
       WHERE id=$6`,
      [status, subscription_plan, max_users, max_projects, name, tenantId]
    );

    // Audit Log
    await logAudit(
      tenantId,
      req.user.userId,
      "UPDATE",
      "tenant",
      tenantId,
      req.ip
    );

    res.json({ success: true, message: "Tenant updated successfully" });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
