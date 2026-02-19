import { v4 as uuidv4 } from "uuid";
import pool from "../config/db.js";
import { logAudit } from "../utils/auditLogger.js";

// POST /api/projects
export const createProject = async (req, res) => {
  try {
    const { name, description } = req.body;
    const { tenantId, userId } = req.user;

    if (!name) return res.status(400).json({ success: false, message: "Project name required" });

    // SUBSCRIPTION LIMIT CHECK
    const tenantRes = await pool.query("SELECT max_projects FROM tenants WHERE id=$1", [tenantId]);
    if (!tenantRes.rows.length) return res.status(404).json({ success: false, message: "Tenant not found" });

    const maxProjects = tenantRes.rows[0].max_projects || 3;

    const projectCountRes = await pool.query("SELECT count(*) FROM projects WHERE tenant_id=$1", [tenantId]);
    const currentProjectCount = parseInt(projectCountRes.rows[0].count);

    if (currentProjectCount >= maxProjects) {
      return res.status(403).json({
        success: false,
        message: `Subscription limit reached. Max projects: ${maxProjects}`
      });
    }

    const id = uuidv4();

    const newProject = await pool.query(
      `INSERT INTO projects(id, tenant_id, name, description, created_by, status)
       VALUES($1,$2,$3,$4,$5, 'active')
       RETURNING id, name, description, status, created_at`,
      [id, tenantId, name, description || null, userId]
    );

    await logAudit(tenantId, userId, "CREATE", "project", id);

    res.status(201).json({ success: true, data: newProject.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/projects
export const getProjects = async (req, res) => {
  try {
    const tenantId = req.user.tenantId;
    const { page = 1, limit = 10, search, status } = req.query;
    const offset = (page - 1) * limit;

    let query = "SELECT * FROM projects WHERE tenant_id = $1";
    let countQuery = "SELECT COUNT(*) FROM projects WHERE tenant_id = $1";
    let params = [tenantId];
    let countParams = [tenantId];

    if (search) {
      query += ` AND (name ILIKE $${params.length + 1} OR description ILIKE $${params.length + 1})`;
      countQuery += ` AND (name ILIKE $${countParams.length + 1} OR description ILIKE $${countParams.length + 1})`;
      params.push(`%${search}%`);
      countParams.push(`%${search}%`);
    }

    if (status) {
      query += ` AND status = $${params.length + 1}`;
      countQuery += ` AND status = $${countParams.length + 1}`;
      params.push(status);
      countParams.push(status);
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const projects = await pool.query(query, params);
    const totalResult = await pool.query(countQuery, countParams);
    const total = parseInt(totalResult.rows[0].count);

    // Get counts per status (optional but nice)
    const activeCount = await pool.query("SELECT COUNT(*) FROM projects WHERE tenant_id=$1 AND status='active'", [tenantId]);
    const completedCount = await pool.query("SELECT COUNT(*) FROM projects WHERE tenant_id=$1 AND status='completed'", [tenantId]);

    res.json({
      success: true,
      data: projects.rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      },
      counts: {
        active: parseInt(activeCount.rows[0].count),
        completed: parseInt(completedCount.rows[0].count)
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


// PUT /api/projects/:projectId
export const updateProject = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { projectId } = req.params;
    const { name, description, status } = req.body;

    const check = await pool.query("SELECT id FROM projects WHERE id=$1 AND tenant_id=$2", [projectId, tenantId]);
    if (check.rowCount === 0) return res.status(404).json({ success: false, message: "Project not found" });

    await pool.query(
      "UPDATE projects SET name=COALESCE($1, name), description=COALESCE($2, description), status=COALESCE($3, status), updated_at=NOW() WHERE id=$4",
      [name, description, status, projectId]
    );

    await logAudit(tenantId, req.user.userId, "UPDATE", "project", projectId);

    res.json({ success: true, message: "Project updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// DELETE /api/projects/:projectId
export const deleteProject = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { projectId } = req.params;

    const check = await pool.query("SELECT id FROM projects WHERE id=$1 AND tenant_id=$2", [projectId, tenantId]);
    if (check.rowCount === 0) return res.status(404).json({ success: false, message: "Project not found" });

    await pool.query("DELETE FROM projects WHERE id=$1", [projectId]);

    await logAudit(tenantId, req.user.userId, "DELETE", "project", projectId);

    res.json({ success: true, message: "Project deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
