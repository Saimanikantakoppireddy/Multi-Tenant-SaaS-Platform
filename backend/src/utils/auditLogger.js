import { v4 as uuidv4 } from "uuid";
import pool from "../config/db.js";

export const logAudit = async (tenantId, userId, action, entityType, entityId, ipAddress = null) => {
  try {
    const id = uuidv4();
    await pool.query(
      `INSERT INTO audit_logs(id, tenant_id, user_id, action, entity_type, entity_id, ip_address)
       VALUES($1, $2, $3, $4, $5, $6, $7)`,
      [id, tenantId, userId, action, entityType, entityId, ipAddress]
    );
  } catch (err) {
    console.error("Audit log error:", err.message);
  }
};
