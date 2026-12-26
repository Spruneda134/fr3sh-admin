# Fr3sh FC - Club Analytics Platform

A Next.js club analytics platform for Fr3sh FC, with a public match archive and a protected operations dashboard for the autonomous publishing bot.

## Relationship

The [fr3sh-bot](https://github.com/Spruneda134/fr3sh-bot) is the Railway worker; this separate application reads operational data and offers configuration and billing mutations through club-scoped dashboard RPCs. It does not directly poll EA, publish to X, or call OpenAI or Resend.

## Public analytics routes

- `/` - club overview
- `/matches` and `/matches/[id]` - match archive and match breakdown
- `/squad` and `/players/[id]` - archived player directory and profiles
- `/leaderboards` - club statistical leaderboards
- `/compare` - shareable player comparison entry point
- `/reports` - published session and weekly reports
- `/records`, `/awards`, `/head-to-head`, and `/chemistry` - club history surfaces

Public pages use dedicated, read-only Supabase RPC projections. The projection functions are hard-scoped to `common-gen5:55725` and do not accept public club identifiers. Underlying operational and administrative tables remain protected by RLS and are not publicly readable.

**Deployment gate:** the V1.4 migration chain has been tested with PGlite, not against a production-like Supabase instance containing a copy of the previous schema and data. Validate the real grants, RLS, concurrent transactions, existing data and deployment/rollback procedure in isolated staging before approval. Do not apply production migrations or deploy without an approved change window.

## V1.5 dashboard controls

- Manual session commands are disabled until worker integration is verified; do not deploy this V1.5 work.
- Division output is restricted to verified `currentSeasonLeaderboard/search` observations and marks stale or unverified observations.
- The player performance scoring and report persistence are not yet production-ready.

## V1.6.1 weekly reporting

Normal weekly reports remain automatic. A withheld report can request a worker-generated, read-only review of recorded gaps and cumulative discrepancies; only classified historical completeness issues can be approved. The worker revalidates independent safety checks before queueing. Preview statistics are marked preliminary and incomplete, and rejected reviews explain the blocking issue. For an existing V1.6 database, apply the bot's additive `20261230000000_v161_weekly_coverage.sql` only after verifying migration history and staging roles, concurrency and recovery. No new runtime environment variables are required.

For preview regeneration and the actual team graphic, apply the bot's additive `20261231000000_weekly_preview_regeneration.sql` after V1.6.1 and deploy the matching worker and dashboard together. Regeneration supersedes the old preview and requires a fresh confirmation. Older queued incomplete posts with the former disclosure are held for operational review.

Browser tests start an isolated development server with synthetic demo data and both demo flags enabled. They write test results to a temporary directory unless `PLAYWRIGHT_OUTPUT_DIR` is set.
Run the separately mocked desktop/mobile approval workflow with `PLAYWRIGHT_APPROVAL_MODE=true` and `npx playwright test weekly-approval`; this test-only setting never enables demo mode in production.

## Local demo

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

In development, set `DASHBOARD_DEMO_MODE=true` and `NEXT_PUBLIC_DASHBOARD_DEMO_MODE=true` to display synthetic data without Supabase credentials. The server flag permits development demo access; the public flag only selects synthetic client data. Neither enables demo access in production.

## Phase 1 live integration

The live dashboard reads stored bot state through dedicated, authenticated Supabase RPCs:

- Overview and worker health
- API metric buckets
- Publishing queue and publication history
- Operational incidents
- Notification outbox projections
- Match, session and reconciliation data
- Weekly reports
- Non-sensitive runtime settings

Live requests use `private, no-store` responses and require a verified administrator UUID with explicit club access. The API route does not accept a club ID from the browser. Dashboard RPCs independently enforce authorization and the dashboard uses only the publishable Supabase key.

## Security model

- Supabase Auth with SSR cookie sessions.
- Manually provisioned administrator accounts; public signup disabled.
- Authorization uses a database allowlist keyed by verified Supabase Auth UUID and explicit club ID.
- Dashboard functions verify authorization inside the database and use the publishable key only.
- Dashboard RPC execution is revoked from public and anonymous roles.
- Notification projections omit message bodies and recipients; arbitrary bot settings are not returned. Other diagnostic projections still need a comprehensive sensitive-data review.
- Configuration and manual billing mutations are available through administrator-authorized, club-scoped RPCs. Staging security verification is required before production.

## Database migration

The first migration is in the bot repository:

`fr3sh-bot/supabase/migrations/20261221000000_dashboard_authorization_v140.sql`

It creates `dashboard_administrators` and authorization functions. Three subsequent dashboard migrations are listed below. Their production status must be established from the actual schema, function definitions and operational records before applying anything.

Provision an administrator only after applying the migration:

```sql
insert into dashboard_administrators (auth_user_id, club_id)
values ('<verified-auth-user-uuid>', 'common-gen5:55725');
```

## Environment

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable/anon-capable key |
| `DASHBOARD_CLUB_ID` | Display/default club ID; not authorization |
| `DASHBOARD_TIMEZONE` | Currently not consumed; do not rely on it for date calculations |
| `DASHBOARD_DEMO_MODE` | Synthetic demo data; keep `false` in production |
| `NEXT_PUBLIC_DASHBOARD_DEMO_MODE` | Development-only client demo data; set `false` for production builds |

## Commands

```powershell
npm run dev
npm run build
npm run lint
npm run test
npm run test:e2e
```

## Phase 2 runtime controls

The Management section includes Bot Controls and Audit History. Supported overrides are allowlisted database values; dashboard mutations use authenticated, club-scoped RPCs and are not arbitrary environment-variable edits.

The worker reads runtime configuration on startup and then approximately every 60 seconds. The database stores worker acknowledgements and configuration audit rows. The displayed value is an override, not proof of effective behavior; check the worker acknowledgement. Environment restrictions remain authoritative:

- `BOT_ENABLED=false` cannot be overridden to enable live publication.
- `DRY_RUN=true` cannot be overridden to disable dry-run behavior.
- Pausing retains queue records; an already submitted external request cannot be recalled.
- Notification credentials and private heartbeat URLs are never editable from the dashboard.
- Numeric controls and constructor-bound AI/observability/notification/heartbeat controls are hidden or disabled in live mode. Configure these through the worker environment. Existing overrides marked `restart_required` are not applied by the worker even after a restart; remove those overrides and use the environment instead.

## Phase 3 usage and billing

The Usage & Billing page provides:

- Synthetic demo provider costs.
- Authorized USD manual expense entry/correction and monthly/provider budget records, with database audit records.
- Provider-reported, estimated and manual classifications are retained, but no provider billing integrations are active.
- No automatic budget evaluation or budget notifications. Entered costs are not a complete or reconciled spending total.
- No automatic provider purchases, plan changes, publication changes or service shutdowns.

No provider billing credentials are required. Automatic budget monitoring and notifications, expense reconciliation, spending forecasts, and provider billing integrations are deferred to V1.5. X, OpenAI, Railway, Supabase, Vercel, Resend and Healthchecks.io may be evaluated then where official interfaces and appropriately scoped permissions exist. None currently has an automated billing adapter.

## Migration order

Review these dashboard and public migrations in order alongside the bot's full migration chain; do not apply until outstanding blockers are fixed and production approval is given:

1. `20261221000000_dashboard_authorization_v140.sql`
2. `20261222000000_dashboard_live_v140.sql`
3. `20261223000000_dashboard_runtime_config_v141.sql`
4. `20261224000000_dashboard_billing_v142.sql` (optional: manual billing; without it the billing page reports unavailable and mutations are disabled)
5. `20270101000000_v200_public_platform.sql` (public analytics projections; do not apply until staging security verification is complete)
6. `20270102000000_v200_advanced_public_projections.sql` (comparison, chemistry, head-to-head, records, awards and richer player projections)
7. `20270103000000_v200_public_period_awards_names.sql` (period-aware player profiles, persisted period awards and public lineup player names)
8. `20270104000000_v201_public_accuracy.sql` (V2.0.1 squad aggregation, preferred names, EA/archive overview, report projections and player identity fixes)
9. `20270105000000_v202_ea_cumulative.sql` (EA cumulative snapshots and restricted report projections; backfill requires matching successful endpoint observations and active verified match identities; unrelated validation warnings do not invalidate a poll)

Do not apply production migrations through demo mode or the dashboard.

**V2.0.2 deployment gate:** Rehearse the pending migration on representative staging data with actual Supabase roles and the deployed worker, and verify trusted observations for the expected players. Current members without verified archive-linked identities and unsupported EA metrics are documented limitations, not reasons to invent data. The EA member endpoint scope is not a verified cross-club career; missing or unverified statistics are not replaced with archive values.

## Conditional deployment checklist

These are operator instructions, **not an authorization to deploy**:

1. Back up the database and rehearse the pending migrations and rollback on isolated staging with the actual schema, representative data, Supabase Auth roles and concurrent clients. Previous SQL Editor runs may not appear in migration history: inspect schema, function definitions and grants rather than assuming a migration is absent. Never rewrite applied migrations. Run the existing tests, including `npm test` in both applications.
2. After approval, use the project's established Supabase migration process to apply the SQL files in the exact order above. Apply the fourth only for manual billing. If using the Supabase SQL editor, paste and run each complete file separately in order; record the operation using the team's migration-history process (the SQL editor does not automatically register CLI migration history). Confirm the `common-gen5:55725` club row exists first. Do not run an unrestricted migration push without checking every pending migration.
3. In Supabase Auth, disable public signups, configure the production site URL and allow the exact dashboard `/auth/callback` redirect URL; add `http://localhost:3000/auth/callback` only for local testing. Create/invite the administrator through Supabase Auth and copy the verified user's UUID. As the database owner, manually run:

   ```sql
   insert into public.dashboard_administrators (auth_user_id, club_id)
   values ('<AUTH_USER_UUID>'::uuid, 'common-gen5:55725');
   ```

   Each UUID maps to one club. To revoke access, delete that UUID's allowlist row; do not delete the Auth account unless intended.
4. For local live testing, copy `.env.example` to `.env.local`; set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `DASHBOARD_CLUB_ID=common-gen5:55725`. Set both demo variables to `false`, then run `npm ci` and `npm run dev`. Use a staging project, never a service-role key. Check authorized and unauthorized accounts and club isolation.
5. In Railway, preserve existing credentials and settings. Required for the live worker: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `CLUB_ID=55725`, `CLUB_PLATFORM=common-gen5`, `FC_DATA_PROVIDER=ea`; for X publishing, `X_CLIENT_ID`, `X_CLIENT_SECRET`, `X_REDIRECT_URI`, `X_TOKEN_ENCRYPTION_KEY` and previously authorized tokens. Initially keep `BOT_ENABLED=false`, `DRY_RUN=true`. OpenAI, Resend and Healthchecks credentials are optional and only needed when their integrations are enabled; see the bot's `.env.example` and configuration documentation. Do not change the token-encryption key.
6. After approval, deploy the validated bot revision as a single Railway worker, using its configured build/start commands (`npm ci`, `npm run build`, `npm start`); confirm lock ownership, database connectivity, health and a runtime acknowledgement while publication remains paused.
7. After approval, import/deploy the validated dashboard revision to Vercel. Set the three required dashboard variables above and set both demo variables to `false` for the production build. Configure Supabase Auth URLs for the final Vercel domain. Do not give Vercel a service-role key, X tokens or provider secrets.
8. Verify login, revocation, unauthorized/cross-club RPC rejection, non-sensitive projections and dashboard loading/error states. Verify pause and resume on isolated staging with mocked publication. In production, first inspect the queue and expiration/review states; an already submitted request cannot be recalled. Only after explicit publication approval should the operator change the Railway emergency restrictions and test a permitted live publication.
9. Roll back Vercel through its deployment history if needed. For a Railway rollback, first set `BOT_ENABLED=false` and `DRY_RUN=true`, stop the current worker gracefully, then redeploy the prior tested worker and verify its lock and health. Older workers may ignore dashboard overrides, so keep the environment restrictions in place. Do not drop migrations or restore a database backup without a separately reviewed data-recovery plan; coordinate schema rollback with the worker version and preserve audit/outbox data.
