export const tenantIsolationMiddleware = (req, res, next) => {
    const { tenantId, role } = req.user || {};

    // Super admin can bypass
    if (role === 'super_admin') {
        return next();
    }

    // If user has no tenant (and not super admin), they are invalid? 
    // Wait, super_admin has tenant_id = NULL. 
    // Any other user SHOULD have a tenant_id.
    if (!tenantId) {
        return res.status(403).json({ success: false, message: "User not associated with a tenant" });
    }

    // If the route requests a specific tenantId, it must match
    if (req.params.tenantId && req.params.tenantId !== tenantId) {
        return res.status(403).json({ success: false, message: "Access denied to this tenant" });
    }

    // Inject tenantId into body/query for safety if needed
    if (typeof req.body === 'object' && req.body !== null) {
        req.body.tenantId = tenantId;
    }

    // Express req.query is usually a getter, so we modify the object it returns
    if (req.query) {
        req.query.tenantId = tenantId;
    }

    next();
};
