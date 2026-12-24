import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required");
}

const globalForDb = globalThis as typeof globalThis & {
  __unitedPakistanMysqlPool?: mysql.Pool;
};

export const pool =
  globalForDb.__unitedPakistanMysqlPool ??
  mysql.createPool(databaseUrl);

if (process.env.NODE_ENV !== "production") {
  globalForDb.__unitedPakistanMysqlPool = pool;
}

export const db = drizzle(pool, { schema, mode: "default" });
