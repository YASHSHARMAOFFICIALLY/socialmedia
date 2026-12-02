-- Which registered OAuth client a grant belongs to (NULL for PATs, device grants and grants made before this column).
-- Housekeeping keeps a client while it is in use; it used to match by client NAME alone, which anyone can register.
-- Older grants are not backfilled: several clients can share a name, so housekeeping still matches those by name.
ALTER TABLE mcp_grants ADD COLUMN client_id text REFERENCES mcp_clients(client_id) ON DELETE SET NULL;
CREATE INDEX mcp_grants_client_idx ON mcp_grants(client_id) WHERE client_id IS NOT NULL;
-- Last time a user authorized through this client. Existing clients start their 90 days now.
ALTER TABLE mcp_clients ADD COLUMN last_used_at timestamptz NOT NULL DEFAULT now();
