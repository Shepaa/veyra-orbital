-- Least-privilege runtime role for the API (see SECURITY.md). Run once as the owner, after migrations:
--   psql "$DATABASE_URL_UNPOOLED" -v app_password='<strong password>' -f db/roles.sql
-- then point DATABASE_URL (pooled host) at veyra_app.

SELECT format('CREATE ROLE veyra_app LOGIN PASSWORD %L', :'app_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'veyra_app') \gexec

-- One transaction, so re-running it never leaves the live app without rights mid-way.
BEGIN;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM veyra_app;
GRANT CONNECT ON DATABASE neondb TO veyra_app;
GRANT USAGE ON SCHEMA public TO veyra_app;

-- Read the schedule; never change it.
GRANT SELECT ON missions TO veyra_app;
-- Create bookings; never update or delete them.
GRANT SELECT, INSERT ON reservations TO veyra_app;
-- Rate-limit counters (upsert + cleanup of old windows).
GRANT SELECT, INSERT, UPDATE, DELETE ON rate_limits TO veyra_app;
COMMIT;
