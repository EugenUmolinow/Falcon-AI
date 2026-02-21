import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import fs from "fs";
import path from "path";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// SSL config for Timescale Cloud
export function getSslConfig(): object | boolean {
  const certPath = process.env.PGSSLROOTCERT
    ? path.resolve(process.cwd(), process.env.PGSSLROOTCERT)
    : path.join(process.cwd(), "ca.crt");
  if (fs.existsSync(certPath)) {
    return {
      rejectUnauthorized: true,
      ca: fs.readFileSync(certPath, "utf8"),
    };
  }
  // sslmode=require in URL: encrypt, no custom CA
  return true;
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: getSslConfig(),
});

export const db = drizzle({ client: pool, schema });
