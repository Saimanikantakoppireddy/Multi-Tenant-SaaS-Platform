import express from "express";
import { updateTask, updateTaskStatus, deleteTask } from "../controllers/taskController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Direct Task Routes (by Task ID)
// PUT /api/tasks/:taskId
router.put("/:taskId", authMiddleware, updateTask);

// PATCH /api/tasks/:taskId/status
router.patch("/:taskId/status", authMiddleware, updateTaskStatus);

// DELETE /api/tasks/:taskId
router.delete("/:taskId", authMiddleware, deleteTask);

export default router;
