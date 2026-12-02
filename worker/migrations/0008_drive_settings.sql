-- Dar-e-Ilm portal Google Drive one-click backup.
-- drive_settings holds small key/value settings for the Drive
-- integration. Only one key is used today: folder_id, the id of the
-- "Dar-e-Ilm Portal Backups" folder the Worker created in the school's
-- Google Drive. The folder is created by the Worker itself because the
-- drive.file scope only sees files the app created. Storing the id
-- avoids listing the folder by name on every backup. If the folder is
-- ever deleted from Drive, the Worker notices the stored id is gone
-- and finds or re-creates the folder.

CREATE TABLE IF NOT EXISTS drive_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
