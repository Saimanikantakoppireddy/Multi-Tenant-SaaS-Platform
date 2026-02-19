import { v4 as uuidv4 } from "uuid";
import pool from "../config/db.js";
import { logAudit } from "../utils/auditLogger.js";

// POST /api/projects/:projectId/tasks
export const createTask = async (req, res) => {
  try {
    const { title, description, priority, due_date, assigned_to } = req.body;
    const { projectId } = req.params; // From URL
    const { tenantId, userId } = req.user;

    if (!title || !projectId)
      return res.status(400).json({ success: false, message: "Missing fields" });

    // Verify Project belongs to Tenant
    const project = await pool.query(
      `SELECT id FROM projects WHERE id=$1 AND tenant_id=$2`,
      [projectId, tenantId]
    );

    if (project.rowCount === 0)
      return res.status(403).json({ success: false, message: "Invalid project access" });

    const id = uuidv4();

    // Use tenant_id from JWT (which matches project's tenant_id because of the check above)
    const newTask = await pool.query(
      `INSERT INTO tasks(id, tenant_id, project_id, title, description, status, priority, assigned_to, due_date, created_at) 
       VALUES($1,$2,$3,$4,$5,'todo', $6, $7, $8, NOW()) 
       RETURNING id, title, status, project_id, created_at`,
      [id, tenantId, projectId, title, description || null, priority || 'medium', assigned_to || null, due_date || null]
    );

    await logAudit(tenantId, userId, "CREATE", "task", id);

    res.status(201).json({ success: true, data: newTask.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/projects/:projectId/tasks
export const getTasks = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { projectId } = req.params;
    const { page = 1, limit = 10, search, status, priority } = req.query;
    const offset = (page - 1) * limit;

    // Verify Project Access
    const projectCheck = await pool.query("SELECT id FROM projects WHERE id=$1 AND tenant_id=$2", [projectId, tenantId]);
    if (projectCheck.rowCount === 0) return res.status(404).json({ success: false, message: "Project not found" });

    let query = `SELECT t.*, u.full_name as assigned_user_name 
                 FROM tasks t 
                 LEFT JOIN users u ON t.assigned_to = u.id 
                 WHERE t.project_id=$1 AND t.tenant_id=$2`;
    let countQuery = "SELECT COUNT(*) FROM tasks WHERE project_id=$1 AND tenant_id=$2";
    let params = [projectId, tenantId];
    let countParams = [projectId, tenantId];

    if (search) {
      query += ` AND (t.title ILIKE $${params.length + 1})`;
      countQuery += ` AND (title ILIKE $${countParams.length + 1})`;
      params.push(`%${search}%`);
      countParams.push(`%${search}%`);
    }

    if (status) {
      query += ` AND t.status = $${params.length + 1}`;
      countQuery += ` AND status = $${countParams.length + 1}`;
      params.push(status);
      countParams.push(status);
    }

    if (priority) {
      query += ` AND t.priority = $${params.length + 1}`;
      countQuery += ` AND priority = $${countParams.length + 1}`;
      params.push(priority);
      countParams.push(priority);
    }

    query += ` ORDER BY t.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const tasks = await pool.query(query, params);
    const totalResult = await pool.query(countQuery, countParams);
    const total = parseInt(totalResult.rows[0].count);

    res.json({
      success: true,
      data: tasks.rows,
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

// PUT /api/tasks/:taskId
export const updateTask = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { taskId } = req.params;
    const { title, description, priority, assigned_to, due_date, status } = req.body;

    const check = await pool.query("SELECT id FROM tasks WHERE id=$1 AND tenant_id=$2", [taskId, tenantId]);
    if (check.rowCount === 0) return res.status(404).json({ success: false, message: "Task not found" });

    await pool.query(
      `UPDATE tasks SET 
        title=COALESCE($1, title), 
        description=COALESCE($2, description), 
        priority=COALESCE($3, priority),
        assigned_to=COALESCE($4, assigned_to),
        due_date=COALESCE($5, due_date),
        status=COALESCE($6, status),
        updated_at=NOW() 
       WHERE id=$7`,
      [title, description, priority, assigned_to, due_date, status, taskId]
    );

    await logAudit(tenantId, req.user.userId, "UPDATE", "task", taskId);

    res.json({ success: true, message: "Task updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// PATCH /api/tasks/:taskId/status
export const updateTaskStatus = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { taskId } = req.params;
    const { status } = req.body; // Expect { status: '...' }

    if (!status) return res.status(400).json({ success: false, message: "Status required" });

    const check = await pool.query("SELECT id FROM tasks WHERE id=$1 AND tenant_id=$2", [taskId, tenantId]);
    if (check.rowCount === 0) return res.status(404).json({ success: false, message: "Task not found" });

    await pool.query(
      "UPDATE tasks SET status=$1, updated_at=NOW() WHERE id=$2",
      [status, taskId]
    );

    await logAudit(tenantId, req.user.userId, "UPDATE_STATUS", "task", taskId);

    res.json({ success: true, message: "Task status updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// DELETE /api/tasks/:taskId
export const deleteTask = async (req, res) => {
  try {
    const { tenantId } = req.user;
    const { taskId } = req.params;

    const check = await pool.query("SELECT id FROM tasks WHERE id=$1 AND tenant_id=$2", [taskId, tenantId]);
    if (check.rowCount === 0) return res.status(404).json({ success: false, message: "Task not found" });

    await pool.query("DELETE FROM tasks WHERE id=$1", [taskId]);

    await logAudit(tenantId, req.user.userId, "DELETE", "task", taskId);

    res.json({ success: true, message: "Task deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Server error" });
  }
};
