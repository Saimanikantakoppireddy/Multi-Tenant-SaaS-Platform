import express from "express";
import { createProject, getProjects, updateProject, deleteProject } from "../controllers/projectController.js";
import { createTask, getTasks } from "../controllers/taskController.js"; // Import Task methods
import authMiddleware from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Project Routes
router.post("/", authMiddleware, allowRoles("tenant_admin", "project_manager"), createProject);
router.get("/", authMiddleware, getProjects);
router.put("/:projectId", authMiddleware, allowRoles("tenant_admin", "project_manager"), updateProject);
router.delete("/:projectId", authMiddleware, allowRoles("tenant_admin", "project_manager"), deleteProject);

// Nested Task Routes: /api/projects/:projectId/tasks
router.post("/:projectId/tasks", authMiddleware, allowRoles("tenant_admin", "project_manager", "user"), createTask); // Users can create tasks? Spec doesn't forbid. Assuming yes.
router.get("/:projectId/tasks", authMiddleware, getTasks);

export default router;
