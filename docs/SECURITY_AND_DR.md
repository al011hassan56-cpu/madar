# MADAR — Security, Incident Response & Disaster Recovery Runbook

## 1. Architecture Summary
- **Hosting:** Vercel (Production URL: `https://madar-psi-swart.vercel.app`)
- **Database:** Neon Managed PostgreSQL (TLS enforced via `sslmode=require`)
- **Authentication:** Custom revocable DB-backed sessions (`madar_session`, `httpOnly`, `sameSite: lax`, `secure` in prod, HMAC-SHA256 hashed with `SESSION_SECRET`, passwords hashed with `crypto.scryptSync` + 16-byte salt and `timingSafeEqual`).
- **Health Probe:** `GET /api/health` (checks live DB `SELECT 1`, returns latency ms or `503 degraded`).

## 2. Backup & Disaster Recovery Strategy
- **Local Snapshots (gitignored):** `backups/db-backup-*.json` created before schema upgrades.
- **Neon Automated Backups / PITR:** Verify automated backup window & retention inside the Neon Console (Project → Branches / Restore).
- **Target Objectives (to be confirmed per Neon plan):**
  - **RPO:** <= 15 minutes (with Neon PITR enabled) / <= 24 hours (daily snapshots).
  - **RTO:** <= 30 minutes (Vercel instant rollback + Neon branch restore).
- **Restoration Drill (Non-Destructive):**
  1. Create a separate Neon branch from target timestamp (never overwrite `main` directly).
  2. Run `DATABASE_URL=<branch-url> npx prisma db push --skip-generate` check or read-only count checks.
  3. Validate critical counts (`users`, `orders`, `order_participations`, `trade_inquiries`, `order_documents`).
  4. Document drill result and date.

## 3. Vercel Production Rollback
1. Open Vercel Dashboard → `madar` → Deployments.
2. Identify the last known-good `READY` deployment.
3. Click `Promote to Production` (zero rebuild delay) or run `npx vercel rollback`.
4. Verify `GET /api/health`, `/`, `/orders`, and `/auth/login`.

## 4. Incident Response Procedure (8 Phases)
1. **Detection:** Alerts from `/admin/security`, `/api/health`, Vercel Runtime Logs, or Neon Console.
2. **Classification:** Security / Availability / Data Exposure / Authentication / Database / Infrastructure.
3. **Containment:** Enable Vercel Attack Challenge Mode / Firewall rule for abusive IPs; revoke compromised sessions (`DELETE FROM sessions WHERE "userId" = '<id>'`); disable compromised user (`isActive = false`).
4. **Investigation:** Inspect `activity_logs` (`AUTH_LOGIN_FAILED`, `AUTH_RATE_LIMITED`, `ROLE_UPDATED`, `BI_REPORT_EXPORTED`) and Vercel logs.
5. **Eradication:** Rotate affected credentials in Vercel Env Vars & Neon Console; patch vulnerable code path.
6. **Recovery:** Redeploy verified fix; verify `/api/health` returns `200`.
7. **Validation:** Confirm zero unauthorized access and normal customer/admin flows.
8. **Post-Incident Review:** Record root cause, timeline, and preventive action without storing secrets.

## 5. Secret Rotation Protocol
- **Never commit `.env`, `DATABASE_URL`, or `SESSION_SECRET`.**
- To rotate `SESSION_SECRET`: update in Vercel Env Vars + redeploy (invalidates all active cookies cleanly; users re-login).
- To rotate Neon DB credentials: create new role/password in Neon, update `DATABASE_URL` in Vercel Env Vars, redeploy, then revoke old credential.

## 6. External Edge Hardening Checklist (Requires Cloud Console)
- Enable **Vercel Firewall / Attack Challenge Mode** or **Cloudflare WAF** in front of the custom domain for distributed L3/L4/L7 DDoS protection & edge rate limiting.
- Configure external uptime monitoring (e.g., BetterStack / UptimeRobot) pinging `https://madar-psi-swart.vercel.app/api/health` every 1–5 minutes.
- Plan breaking major dependency upgrades (`next@16`, `zod@4`) in a dedicated staging branch with explicit human approval.
