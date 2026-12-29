# Security hardening – three layers

This project uses defense in depth. These controls reduce common risks; they do not make a website impossible to attack. Review and test them before production rollout.

## Layer 1 – Edge, network and transport

- Serve the site only over HTTPS. The application sends HSTS and baseline browser security headers from `next.config.ts`.
- Enable the hosting provider's managed WAF / firewall (Vercel Firewall, or Cloudflare WAF if DNS is proxied through Cloudflare).
- Configure managed protection for common web exploits and bot traffic. Start in log/challenge mode, review false positives, then block.
- Add rate-limit rules for authentication, admin APIs, contact forms, membership forms and upload endpoints. Use shared edge limits; do not rely on in-memory limits in serverless functions.
- Keep the database private. Allow connections only from the hosting provider's documented outbound IP ranges where supported, or use a private network. Never expose MySQL port 3306 publicly.

## Layer 2 – Application and API

- Validate every request on the server with schemas; reject unexpected fields and invalid values.
- Keep all state-changing admin endpoints behind `requireAdmin` and resource/action permission checks.
- Use parameterized Drizzle queries. Do not concatenate user input into SQL.
- Escape or sanitize user-authored content before rendering HTML. Do not render untrusted HTML directly.
- Add CSRF/origin checks to any cookie-authenticated state-changing endpoint. Keep session cookies HttpOnly, SameSite and Secure in production.
- Restrict uploads by file type, actual content, file size and filename; store uploads outside executable paths.
- Return generic errors to clients; keep detailed diagnostics in server logs without secrets or passwords.

## Layer 3 – Identity, admin and database

- Use unique administrator accounts, strong passwords and least-privilege roles. Remove or disable unused accounts.
- Keep password hashes only; never store plaintext passwords. Require a password reset for any seeded/demo credentials before production.
- Rotate session tokens on login, revoke sessions on logout/password change, and periodically expire old sessions.
- Keep `.env`, `DATABASE_URL`, admin credentials, API tokens and deployment secrets out of Git. Store them only in hosting environment variables and rotate any secret that was ever committed or shared.
- Use a dedicated MySQL user with only the privileges required by the app. Take encrypted backups and test restores.
- Review admin audit logs and hosting/database access logs. Alert on repeated failed logins, privilege changes and unusual traffic.

## Deployment checklist

1. Configure HTTPS and enable the hosting WAF/firewall.
2. Add edge rate limits for login and public form endpoints.
3. Confirm every admin API route enforces authentication and role permissions.
4. Confirm production cookies have the Secure, HttpOnly and SameSite attributes.
5. Restrict MySQL network access and use a least-privilege database account.
6. Run dependency/security scans and test login, uploads, admin permissions, forms and backups.
7. Verify headers on the deployed domain and monitor logs after rollout.

## Important

The HTTP headers added in this change are baseline protections, not a complete Content Security Policy. A strict CSP must be tailored and tested against the site's scripts, styles, images and embedded media before enforcement. Hosting WAF rules, distributed rate limiting, database firewall rules, MFA and alerting require configuration in the hosting, DNS/WAF and database provider dashboards; adding files to GitHub alone does not switch those services on.
