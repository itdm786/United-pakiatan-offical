# Security hardening – three layers

This project uses defense in depth. These controls reduce common risks; they do not make a website impossible to attack. Review and test them before production rollout.

## Layer 1 – Edge, network and transport

- Serve the site only over HTTPS. The application sends HSTS and baseline browser security headers from `next.config.ts`.
- Enable the hosting provider's managed WAF / firewall (Vercel Firewall, or Cloudflare WAF if DNS is proxied through Cloudflare).
- Configure managed protection for common web exploits and bot traffic. Start in log/challenge mode, review false positives, then block.
- Add rate-limit rules for authentication, admin APIs, contact forms, membership forms and upload endpoints. Do not rely on in-memory limits in serverless functions.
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

## Added monitoring controls

- Admin login attempts are recorded in `security_events`.
- Five failed admin logins from the same IP within 15 minutes trigger an application-level block for 30 minutes. The login endpoint returns HTTP 429 while the block is active.
- Successful admin logins and automatic IP blocks generate alerts when `SECURITY_ALERT_WEBHOOK_URL` is configured.
- Super Admins can inspect the latest security events and active IP blocks through `GET /api/admin/security/events`.
- The GitHub Actions workflow `.github/workflows/security-integrity-monitor.yml` watches changes to security-sensitive repository files on pushes to `main` and checks recent repository changes daily. It sends an alert when `SECURITY_ALERT_WEBHOOK_URL` is configured.

### Required database setup

The application schema now includes `security_events` and `security_ip_blocks`. Apply the schema update once against the production MySQL database using the existing `DATABASE_URL`:

```bash
npm run db:push
```

Take a database backup first and confirm the target `DATABASE_URL` is the intended database.

### Required hosting configuration

Add `SECURITY_ALERT_WEBHOOK_URL` as a secret/environment variable in both the Vercel project and GitHub Actions repository secrets. Use a private Slack, Discord or compatible webhook URL. Never commit the webhook URL to Git.

The application-level IP block protects the admin login endpoint only. Configure Vercel Firewall or Cloudflare WAF separately to block malicious traffic across the whole site. Ensure the hosting platform supplies a trusted client IP header; this implementation prefers `x-real-ip` and falls back to the first `x-forwarded-for` value.

## File integrity limitation

The GitHub workflow provides repository change monitoring and alerts; it is not a runtime file-integrity agent on Vercel's serverless infrastructure. Vercel deployments are immutable, so runtime filesystem monitoring is generally handled through deployment/audit logs and provider controls. For a traditional VPS, add a host-based integrity tool such as AIDE and forward its alerts to the same security monitoring channel.

## Deployment checklist

1. Configure HTTPS and enable the hosting WAF/firewall.
2. Add edge rate limits for login and public form endpoints.
3. Add `SECURITY_ALERT_WEBHOOK_URL` to Vercel and GitHub Actions secrets.
4. Run `npm run db:push` against the intended MySQL database after taking a backup.
5. Confirm every admin API route enforces authentication and role permissions.
6. Confirm production cookies have the Secure, HttpOnly and SameSite attributes.
7. Restrict MySQL network access and use a least-privilege database account.
8. Run dependency/security scans and test login, uploads, admin permissions, forms and backups.
9. Verify headers and security alerts on the deployed domain.

## Important

The HTTP headers added in this change are baseline protections, not a complete Content Security Policy. A strict CSP must be tailored and tested against the site's scripts, styles, images and embedded media before enforcement. No firewall or monitoring setup can guarantee that a website is impossible to hack.
