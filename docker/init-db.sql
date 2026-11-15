-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create read-only role for the Chat/RAG layer (Non-Negotiable Rule 3)
DO
$do$
BEGIN
   IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = 'advisor_ro_user') THEN
      CREATE ROLE advisor_ro_user WITH LOGIN PASSWORD 'advisor_ro_password';
   END IF;
END
$do$;

-- Grant permissions to read-only role
GRANT CONNECT ON DATABASE advisor_db TO advisor_ro_user;
GRANT USAGE ON SCHEMA public TO advisor_ro_user;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO advisor_ro_user;

-- Ensure future tables are readable by read-only user but cannot be written
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO advisor_ro_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLES FROM advisor_ro_user;
