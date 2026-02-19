import express from "express";
import { getAllTenants, getTenantById, updateTenant } from "../controllers/tenantController.js";
import { createUser, getUsers } from "../controllers/userController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { tenantIsolationMiddleware } from "../middleware/tenantIsolationMiddleware.js";

const router = express.Router();

// Super Admin Only
router.get("/", authMiddleware, allowRoles("super_admin"), getAllTenants);

// Tenant specific (protected by isolation)
router.get("/:tenantId", authMiddleware, tenantIsolationMiddleware, getTenantById);
router.put("/:tenantId", authMiddleware, allowRoles("super_admin", "tenant_admin"), tenantIsolationMiddleware, updateTenant);

// User Management under Tenant
router.post("/:tenantId/users", authMiddleware, allowRoles("tenant_admin"), tenantIsolationMiddleware, createUser);
router.get("/:tenantId/users", authMiddleware, tenantIsolationMiddleware, getUsers);

export default router;
