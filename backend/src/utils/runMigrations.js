import path from "path";
import { migrate } from "postgres-migrations";
import pool from "../config/db.js";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const runMigrations = async () => {
  const client = await pool.connect();
  try {
    const migrationsPath = path.join(__dirname, "../../migrations");
    console.log("Running migrations from:", migrationsPath);
    await migrate({ client }, migrationsPath);
    console.log("Migrations completed");
  } finally {
    client.release();
  }
};
