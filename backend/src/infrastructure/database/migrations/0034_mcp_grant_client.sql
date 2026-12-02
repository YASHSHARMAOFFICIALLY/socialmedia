-- Which registered OAuth client a grant belongs to (NULL for PATs, device grants and grants made before this column).
-- Housekeeping keeps a client while it still has grants; it used to match by client NAME, which anyone can register.
ALTER TABLE mcp_grants ADD COLUMN client_id text REFERENCES mcp_clients(client_id) ON DELETE SET NULL;
CREATE INDEX mcp_grants_client_idx ON mcp_grants(client_id) WHERE client_id IS NOT NULL;
UPDATE mcp_grants g SET client_id = (SELECT k.client_id FROM mcp_clients k WHERE k.name = g.name ORDER BY k.created_at DESC LIMIT 1) WHERE g.kind = 'oauth';
