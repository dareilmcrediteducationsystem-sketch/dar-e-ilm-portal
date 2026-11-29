-- Dar-e-Ilm portal fees module.
-- Money is in PKR (integer rupees). No fee amount is invented here:
-- the admin sets the fee once per class through the portal, and until
-- it is set the class simply has no fee setting.

CREATE TABLE IF NOT EXISTS fee_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER UNIQUE NOT NULL REFERENCES classes(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  period_label TEXT NOT NULL DEFAULT 'Monthly',
  updated_by INTEGER REFERENCES users(id),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_fee_settings_class_id ON fee_settings(class_id);

CREATE TABLE IF NOT EXISTS fee_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  period_key TEXT NOT NULL,
  amount_due INTEGER NOT NULL CHECK (amount_due >= 0),
  amount_paid INTEGER NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'partial', 'paid')),
  paid_at TEXT,
  method TEXT CHECK (method IS NULL OR method IN ('cash', 'bank', 'online', 'other')),
  receipt_no TEXT,
  note TEXT,
  recorded_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (student_id, period_key)
);
CREATE INDEX IF NOT EXISTS idx_fee_records_student_period ON fee_records(student_id, period_key);
CREATE INDEX IF NOT EXISTS idx_fee_records_period ON fee_records(period_key);
