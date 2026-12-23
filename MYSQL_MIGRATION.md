# MySQL migration guide (for a host with a MySQL server)

This sandbox provides **only a local PostgreSQL instance** (`DATABASE_URL=postgresql://…:5432/app_db`).
There is no MySQL/MariaDB server, no `mysql` client and nothing on port 3306; the platform healthcheck
also verifies PostgreSQL through `/api/health`. Switching the live driver here would break the app,
so the running project stays on PostgreSQL. The **entire Drizzle query layer is dialect-agnostic**, so
moving this exact project to MySQL on a host that has MySQL is a small, mechanical change:

## 1. Provision MySQL and set the connection string
```bash
mysql -u root -p -e "CREATE DATABASE united_pakistan CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
# .env
DATABASE_URL="mysql://user:password@127.0.0.1:3306/united_pakistan"
```

## 2. Install the MySQL driver
```bash
npm install -S mysql2
```

## 3. Change `src/db/schema.ts` (only this file's imports/types)
The table/column definitions and every query in `src/lib/cms-data.ts`, `src/lib/auth.ts`,
all API routes and `src/db/seed.ts` stay the same.
```diff
- import { pgTable, serial, text, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
+ import { mysqlTable, int, varchar, text, boolean, timestamp, json } from "drizzle-orm/mysql-core";
```
Mechanical replacements:
| PostgreSQL | MySQL |
| --- | --- |
| `pgTable("name", {…})` | `mysqlTable("name", {…})` |
| `serial("id").primaryKey()` | `int("id").autoincrement().primaryKey()` |
| `text("x")` | `text("x")` (or `varchar("x", { length: 191 })` for indexed/unique columns) |
| `integer("x")` | `int("x")` |
| `jsonb("x").$type<T>()` | `json("x").$type<T>()` |
| `boolean`, `timestamp` | unchanged |
| `.defaultNow()` | `.defaultNow()` (or `sql\`CURRENT_TIMESTAMP\``) |
| `.unique()` on varchar | keep; use ≤191 chars with utf8mb4 |

## 4. Change the Drizzle client (`src/db/index.ts`)
```diff
- import { drizzle } from "drizzle-orm/node-postgres";
- import { Pool } from "pg";
+ import { drizzle } from "drizzle-orm/mysql2";
+ import mysql from "mysql2/promise";
+ const pool = mysql.createPool(process.env.DATABASE_URL!);
- export const db = drizzle(pool, { schema });
+ export const db = drizzle(pool, { schema, mode: "default" });
```
Export a `pool` (used by `src/db/seed.ts` to close the connection) that has `.end()`.

## 5. `drizzle.config.json`
```json
{
  "dialect": "mysql",
  "schema": "./src/db/schema.ts",
  "dbCredentials": { "url": "mysql://user:password@127.0.0.1:3306/united_pakistan" }
}
```

## 6. Create tables and seed the exact same content
```bash
npx drizzle-kit push
npx tsx src/db/seed.ts
```
`src/db/seed.ts` uses Drizzle inserts only, so it works unchanged and still seeds:
13 homepage sections, 13 pages, 5 header groups, statistics, 5 ideologies, 7 history milestones,
4 roadmap phases, 5 manifesto topics, news, events, books, columns, United Times issues,
8 leadership profiles, social links, 30 verified podcast videos, settings and admin accounts.

## 7. Verify
```bash
bash -lc 'set -o pipefail; npx next typegen 2>&1 | tee /tmp/next-typegen.log'
bash -lc 'set -o pipefail; npm exec tsc -- --noEmit --pretty false 2>&1 | tee /tmp/tsc.log'
bash -lc 'set -o pipefail; npm run build 2>&1 | tee /tmp/build.log'
curl -s localhost:3000/api/health   # {"ok":true}
```

## Notes
- Raw SQL used anywhere (`db.execute(sql\`select 1\`)` in `/api/health`) is portable.
- The audit log stores IP, device/browser, user and before/after snapshots as JSON — works with `json()`.
- No application logic, page, route, CMS field or public content changes are required.
