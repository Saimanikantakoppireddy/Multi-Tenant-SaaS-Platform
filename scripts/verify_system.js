const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

// Credentials from submission.json / seed
const SUPER_ADMIN = { email: 'superadmin@system.com', password: 'Admin@123', tenantSubdomain: 'system' };
const TENANT_ADMIN = { email: 'admin@demo.com', password: 'Demo@123', tenantSubdomain: 'demo' };
const REGULAR_USER = { email: 'user@demo.com', password: 'User@123', tenantSubdomain: 'demo' };

let tokens = {
    superAdmin: null,
    tenantAdmin: null,
    regularUser: null
};

let data = {
    tenantId: null,
    userId: null,
    projectId: null,
    taskId: null
};

const login = async (creds, roleName) => {
    try {
        console.log(`Logging in as ${roleName}...`);
        const res = await axios.post(`${API_URL}/auth/login`, creds);
        if (res.data.success && res.data.token) {
            tokens[roleName] = res.data.token;
            console.log(`✅ ${roleName} Login Success`);
            return res.data; // Return full response to inspect user object
        } else {
            console.error(`❌ ${roleName} Login Failed: No token`);
        }
    } catch (err) {
        console.error(`❌ ${roleName} Login Failed:`, err.response?.data || err.message);
    }
};

const apiCall = async (method, endpoint, token, body = null) => {
    try {
        const config = {
            headers: { Authorization: `Bearer ${token}` }
        };
        let res;
        if (method === 'GET') res = await axios.get(`${API_URL}${endpoint}`, config);
        if (method === 'POST') res = await axios.post(`${API_URL}${endpoint}`, body, config);
        if (method === 'PUT') res = await axios.put(`${API_URL}${endpoint}`, body, config);
        if (method === 'PATCH') res = await axios.patch(`${API_URL}${endpoint}`, body, config);
        if (method === 'DELETE') res = await axios.delete(`${API_URL}${endpoint}`, config);

        return { status: res.status, data: res.data };
    } catch (err) {
        return { status: err.response?.status || 500, error: err.response?.data || err.message };
    }
};

const runTests = async () => {
    console.log("🚀 Starting Verification Suite...\n");

    // 1. Auth & Initial Setup
    const superAdminData = await login(SUPER_ADMIN, 'superAdmin');
    const tenantAdminData = await login(TENANT_ADMIN, 'tenantAdmin');
    const regularUserData = await login(REGULAR_USER, 'regularUser');

    if (!tokens.superAdmin || !tokens.tenantAdmin || !tokens.regularUser) {
        console.error("⛔ Critical: Login failed. Aborting tests.");
        return;
    }

    // Capture IDs
    data.tenantId = tenantAdminData.user.tenantId || superAdminData.data?.tenantId; // fallback if structure varies
    // Note: super_admin doesn't have tenantId usually, but let's see. 
    // Wait, seed data says admin@demo.com belongs to 'demo' tenant. We need that ID.
    // The login response might not have it if I didn't verify the structure.
    // Let's fetch /auth/me for tenantAdmin to be sure.

    // 2. Verify /me
    console.log("\n--- Verifying /auth/me ---");
    const meRes = await apiCall('GET', '/auth/me', tokens.tenantAdmin);
    if (meRes.status === 200 && meRes.data.user.email === TENANT_ADMIN.email) {
        console.log("✅ /auth/me correct");
        data.tenantId = meRes.data.user.tenantId;
        data.tenantAdminId = meRes.data.user.id;
    } else {
        console.error("❌ /auth/me failed", meRes);
    }

    if (!data.tenantId) {
        console.error("⛔ Critical: Could not get Tenant ID. Aborting.");
        return;
    }

    // 3. Tenant APIs
    console.log("\n--- Verifying Tenant APIs ---");
    // Tenant Admin viewing own tenant
    const getTenant = await apiCall('GET', `/tenants/${data.tenantId}`, tokens.tenantAdmin);
    if (getTenant.status === 200) console.log("✅ Tenant Admin can view own tenant");
    else console.error("❌ Tenant Admin view tenant failed", getTenant);

    // Tenant Admin updating own tenant name
    const updateTenant = await apiCall('PUT', `/tenants/${data.tenantId}`, tokens.tenantAdmin, { status: 'active' }); // Try updating status (should fail for tenant_admin per spec?)
    // Spec says: "As tenant_admin: Update name -> OK. Try update plan/status -> 403"
    // Let's try update plan
    const updatePlan = await apiCall('PUT', `/tenants/${data.tenantId}`, tokens.tenantAdmin, { subscription_plan: 'enterprise' });
    if (updatePlan.status === 403) console.log("✅ Tenant Admin cannot update plan (403)");
    else console.error("❌ Tenant Admin SHOULD NOT update plan", updatePlan);

    // Super Admin updating plan
    const saUpdatePlan = await apiCall('PUT', `/tenants/${data.tenantId}`, tokens.superAdmin, { subscription_plan: 'enterprise' });
    if (saUpdatePlan.status === 200) console.log("✅ Super Admin can update plan");
    else console.error("❌ Super Admin update plan failed", saUpdatePlan);

    // 4. User APIs
    console.log("\n--- Verifying User APIs ---");
    // Create User (Tenant Admin)
    const newUser = { email: `testuser-${Date.now()}@demo.com`, fullName: 'Test User', role: 'user', password: 'Password@123' };
    const createUser = await apiCall('POST', `/tenants/${data.tenantId}/users`, tokens.tenantAdmin, newUser);

    if (createUser.status === 201) {
        console.log("✅ User created successfully");
        data.userId = createUser.data.data.id;
    } else {
        console.error("❌ Create User failed", createUser);
    }

    // List Users
    const listUsers = await apiCall('GET', `/tenants/${data.tenantId}/users`, tokens.tenantAdmin);
    if (listUsers.status === 200 && listUsers.data.data.length > 0) console.log("✅ List Users success");
    else console.error("❌ List Users failed", listUsers);

    // Delete User (Self) - Tenant Admin
    const deleteSelf = await apiCall('DELETE', `/users/${data.tenantAdminId}`, tokens.tenantAdmin);
    if (deleteSelf.status === 400 || deleteSelf.status === 403) console.log("✅ Tenant Admin cannot delete self");
    else console.error("❌ Tenant Admin SHOULD NOT delete self", deleteSelf);

    // 5. Project APIs
    console.log("\n--- Verifying Project APIs ---");
    // Create Project
    const newProject = { name: 'Test Project', description: 'Test Desc' };
    const createProj = await apiCall('POST', '/projects', tokens.tenantAdmin, newProject);

    if (createProj.status === 201) {
        console.log("✅ Project created");
        data.projectId = createProj.data.data.id;
    } else {
        console.error("❌ Create Project failed", createProj);
    }

    // List Projects
    const listProjs = await apiCall('GET', '/projects', tokens.regularUser);
    if (listProjs.status === 200) console.log("✅ Regular User can list projects");
    else console.error("❌ List Projects failed", listProjs);

    // 6. Task APIs
    console.log("\n--- Verifying Task APIs ---");
    // Create Task
    if (data.projectId) {
        const newTask = { title: 'Test Task', projectId: data.projectId, priority: 'high' };
        // Try creating as regular user (should be allowed per my route config)
        const createTask = await apiCall('POST', `/projects/${data.projectId}/tasks`, tokens.regularUser, newTask);

        if (createTask.status === 201) {
            console.log("✅ Task created");
            data.taskId = createTask.data.data.id;
        } else {
            console.error("❌ Create Task failed", createTask);
        }

        // List Tasks
        const listTasks = await apiCall('GET', `/projects/${data.projectId}/tasks`, tokens.tenantAdmin);
        if (listTasks.status === 200 && listTasks.data.data.length > 0) console.log("✅ List Tasks success");
        else console.error("❌ List Tasks failed", listTasks);

        // Update Task Status
        if (data.taskId) {
            const updateStat = await apiCall('PATCH', `/tasks/${data.taskId}/status`, tokens.regularUser, { status: 'in_progress' });
            if (updateStat.status === 200) console.log("✅ Task status updated");
            else console.error("❌ Task status update failed", updateStat);
        }
    }

    // 7. Health Check
    console.log("\n--- Verifying Health Check ---");
    const health = await axios.get('http://localhost:5000/api/health');
    if (health.status === 200 && health.data.status === 'ok') console.log("✅ Health Check PASS");
    else console.error("❌ Health Check FAIL", health.data);

    console.log("\n--- Done ---");
};

runTests();
