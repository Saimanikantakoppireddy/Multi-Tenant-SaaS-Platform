import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import pool from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
import taskRoutes from "./routes/taskRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import tenantRoutes from "./routes/tenantRoutes.js";
import { runMigrations } from "./utils/runMigrations.js";
import { runSeeds } from "./utils/runSeeds.js";

const app = express();
app.use(cors({
  origin: true,
  credentials: true
}));
app.use(express.json());

// Health Check
app.get("/api/health", async (req, res) => {
  try {
    // 1. Check DB connection
    await pool.query("SELECT 1");

    // 2. Check Migrations (users table existence)
    const tableCheck = await pool.query("SELECT to_regclass('public.users') as exists");
    if (!tableCheck.rows[0].exists) {
      throw new Error("Migrations not ready");
    }

    // 3. Check Seeds (superadmin existence)
    const seedCheck = await pool.query("SELECT id FROM users WHERE email='superadmin@system.com'");
    if (seedCheck.rowCount === 0) {
      throw new Error("Seeds not loaded");
    }

    res.json({ status: "ok", database: "connected" });
  } catch (err) {
    console.error("Health check failed:", err.message);
    res.status(500).json({ status: "error", database: "disconnected", error: err.message });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/tenants", tenantRoutes); // Add tenant routes
app.use("/api/users", userRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/tasks", taskRoutes);

// Error Handler (must be last)
import { errorHandler } from "./middleware/errorHandler.js";
app.use(errorHandler);

const PORT = 5000;

const startServer = async () => {
  try {
    await runMigrations();
    await runSeeds();

    app.listen(PORT, "0.0.0.0", () => {
      console.log("Backend running on port", PORT);
    });
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
};

startServer();
