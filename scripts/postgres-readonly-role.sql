-- Repeatable. Creates a login role that can read juno_control and juno_organization.
-- Apply inside the Juno Postgres container as the juno superuser:
--   docker exec -i <postgres> psql -U juno -d postgres -v ON_ERROR_STOP=1 < scripts/postgres-readonly-role.sql

SELECT pg_advisory_lock(872451);

DO $$
BEGIN
	IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'juno_readonly') THEN
		CREATE ROLE juno_readonly LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION INHERIT;
	END IF;
END
$$;

ALTER ROLE juno_readonly SET default_transaction_read_only = on;
ALTER ROLE juno_readonly SET statement_timeout = '15s';
ALTER ROLE juno_readonly SET application_name = 'juno-dev-cli';

GRANT CONNECT ON DATABASE juno_control TO juno_readonly;
GRANT CONNECT ON DATABASE juno_organization TO juno_readonly;

\connect juno_control

GRANT USAGE ON SCHEMA public TO juno_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO juno_readonly;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO juno_readonly;
ALTER DEFAULT PRIVILEGES FOR ROLE juno IN SCHEMA public GRANT SELECT ON TABLES TO juno_readonly;
ALTER DEFAULT PRIVILEGES FOR ROLE juno IN SCHEMA public GRANT SELECT ON SEQUENCES TO juno_readonly;

GRANT USAGE ON SCHEMA drizzle TO juno_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA drizzle TO juno_readonly;
ALTER DEFAULT PRIVILEGES FOR ROLE juno IN SCHEMA drizzle GRANT SELECT ON TABLES TO juno_readonly;

\connect juno_organization

GRANT USAGE ON SCHEMA public TO juno_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO juno_readonly;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO juno_readonly;
ALTER DEFAULT PRIVILEGES FOR ROLE juno IN SCHEMA public GRANT SELECT ON TABLES TO juno_readonly;
ALTER DEFAULT PRIVILEGES FOR ROLE juno IN SCHEMA public GRANT SELECT ON SEQUENCES TO juno_readonly;

GRANT USAGE ON SCHEMA drizzle TO juno_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA drizzle TO juno_readonly;
ALTER DEFAULT PRIVILEGES FOR ROLE juno IN SCHEMA drizzle GRANT SELECT ON TABLES TO juno_readonly;

\connect postgres
SELECT pg_advisory_unlock(872451);
