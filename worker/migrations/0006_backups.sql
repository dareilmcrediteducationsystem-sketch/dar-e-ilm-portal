-- Dar-e-Ilm portal automated daily backups.
-- One row per snapshot. tables_json holds the full contents of every
-- table as {tableName: [rows]}. Password hashes and salts are stripped
-- from users and access_requests rows before storing, so no credential
-- material ever lands in a snapshot. Only the newest 30 snapshots are
-- kept; older ones are pruned on every snapshot run.

CREATE TABLE IF NOT EXISTS backups (
  id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL,
  tables_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_backups_created_at ON backups(created_at);
