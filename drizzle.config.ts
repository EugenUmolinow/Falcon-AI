import { defineConfig } from "drizzle-kit";
import fs from "fs";
import path from "path";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL, ensure the database is provisioned");
}

const certPath = process.env.PGSSLROOTCERT
  ? path.resolve(process.cwd(), process.env.PGSSLROOTCERT)
  : path.join(process.cwd(), "ca.crt");
const ssl = fs.existsSync(certPath)
  ? { ca: fs.readFileSync(certPath, "utf8"), rejectUnauthorized: true }
  : true;

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
    ssl,
  },
});
