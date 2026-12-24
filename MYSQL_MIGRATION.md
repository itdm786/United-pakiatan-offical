# MySQL database setup

The application now uses **MySQL 8+ / MariaDB-compatible MySQL driver** through Drizzle ORM.
The website UI, pages, CMS features, API routes and seed content are kept unchanged.

## 1. Create a database

Create a MySQL database with UTF-8 support:

```sql
CREATE DATABASE united_pakistan
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

## 2. Set the environment variable

Set `DATABASE_URL` in your hosting provider (for example Vercel Project Settings → Environment Variables):

```env
DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/united_pakistan
```

Use the connection string supplied by your MySQL host. Do not commit real credentials to GitHub.

## 3. Install dependencies

```bash
npm install
```

The project uses `mysql2` and `drizzle-orm/mysql2`; PostgreSQL driver dependencies have been removed.

## 4. Create the MySQL tables

After configuring `DATABASE_URL`, run:

```bash
npx drizzle-kit push
```

Then seed the existing site content:

```bash
npx tsx src/db/seed.ts
```

## 5. Deploy

Redeploy the project after adding `DATABASE_URL`. Ensure the MySQL database accepts connections from the deployment environment.

## Notes

- `src/db/schema.ts` now uses Drizzle's MySQL column types. Unique text columns use bounded `varchar` lengths for MySQL index compatibility.
- All existing Drizzle queries, CMS routes, content, and frontend components are retained.
- Switching the driver does not copy records from an existing PostgreSQL database. If the live PostgreSQL database already contains admin accounts or CMS edits, export/import those records into MySQL before switching production traffic.
- The repository does not contain database credentials. Add the real MySQL URL in hosting settings, not in source control.
