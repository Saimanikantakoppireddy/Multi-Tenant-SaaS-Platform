import express from "express";
import { updateUser, deleteUser } from "../controllers/userController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Update/Delete User (by ID)
// These routes do NOT have :tenantId in URL, so isolation is handled in controller
router.put("/:userId", authMiddleware, allowRoles("tenant_admin"), updateUser);
router.delete("/:userId", authMiddleware, allowRoles("tenant_admin"), deleteUser);

export default router;
