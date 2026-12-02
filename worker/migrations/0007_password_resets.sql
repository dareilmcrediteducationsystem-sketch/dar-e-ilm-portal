-- Dar-e-Ilm portal forgot password (email reset codes).
-- password_resets holds one row per issued code. Only the PBKDF2 hash
-- of the 6-digit code is stored, never the code itself. A code expires
-- 15 minutes after it is created. After 5 wrong attempts the code is
-- invalidated. Reset codes are short lived, so they are not part of
-- the daily snapshot backups.
-- access_requests gains an email column so a teacher or parent can
-- save an email at signup; approval copies it onto the user row.

CREATE TABLE IF NOT EXISTS password_resets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_password_resets_user_id ON password_resets(user_id);
CREATE INDEX IF NOT EXISTS idx_password_resets_created_at ON password_resets(created_at);

ALTER TABLE access_requests ADD COLUMN email TEXT;
