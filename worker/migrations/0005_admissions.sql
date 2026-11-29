-- Dar-e-Ilm portal admissions sync.
-- Rows arrive from the Google Admission Form sheet (Apps Script push),
-- from a CSV import, or from a manual sync call. row_key is a stable
-- fingerprint of the submission so a re-send never creates a duplicate.
-- status is pending until an admin adds the child as a student
-- ('added') or turns the admission away ('dismissed').

CREATE TABLE IF NOT EXISTS admissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_name TEXT,
  father_name TEXT,
  dob TEXT,
  contact TEXT,
  class_name TEXT,
  previous_school TEXT,
  source TEXT NOT NULL DEFAULT 'sheet' CHECK (source IN ('sheet', 'csv', 'manual')),
  row_key TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'added', 'dismissed')),
  received_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_by INTEGER REFERENCES users(id),
  decided_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_admissions_status ON admissions(status);
CREATE INDEX IF NOT EXISTS idx_admissions_contact ON admissions(contact);
CREATE INDEX IF NOT EXISTS idx_admissions_row_key ON admissions(row_key);
