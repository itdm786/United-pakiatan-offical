# United Pakistan

Official United Pakistan website and content management system, built with Next.js, React, TypeScript, Drizzle ORM, and MySQL.

## Features

- Public website pages for the movement, history, ideology, manifesto, roadmap, publications, news, events, gallery, and contact information.
- CMS and administrative features backed by a relational database.
- Seed data for the initial website content.
- MySQL database access through Drizzle ORM and the `mysql2` driver.

## Tech stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Drizzle ORM
- MySQL 8+ (or compatible MariaDB setup)

## Requirements

- Node.js 22 or a version supported by the installed Next.js release
- npm
- A reachable MySQL database

## Getting started

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/itdm786/United-pakiatan-offical.git
   cd United-pakiatan-offical
   npm install
   ```

2. Create a MySQL database (example):

   ```sql
   CREATE DATABASE united_pakistan
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```

3. Create a local `.env` file in the project root and set the database connection string:

   ```env
   DATABASE_URL=mysql://USER:PASSWORD@HOST:3306/united_pakistan
   ```

   Replace the placeholders with the credentials supplied by your database host. Keep `.env` private; never commit database credentials.

4. Create or update the database tables and load the initial content:

   ```bash
   npx drizzle-kit push
   npx tsx src/db/seed.ts
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript type checker |

## Deploying to Vercel

1. Import this GitHub repository into Vercel.
2. Add `DATABASE_URL` under **Project Settings → Environment Variables** for the required deployment environments.
3. Ensure the MySQL server allows connections from the deployment environment.
4. Deploy or redeploy the project.

The database must be provisioned and reachable before database-backed pages and API routes can work in production.

## Database migration note

The application code is configured for MySQL. Changing the database driver does **not** automatically copy records from a previous PostgreSQL database. Export and import existing admin accounts, CMS edits, and other production records before switching traffic if you need to preserve them.

For the detailed MySQL setup notes, see [MYSQL_MIGRATION.md](./MYSQL_MIGRATION.md).

## Security

- Do not commit `.env` files, database passwords, API keys, or other secrets.
- Replace any sample or initial administrator credentials with strong, unique passwords before production use.
- Use HTTPS and restrict database access to trusted hosts wherever possible.

## License

No license is specified in this repository. Contact the repository owner for permission before reusing or redistributing the project.
