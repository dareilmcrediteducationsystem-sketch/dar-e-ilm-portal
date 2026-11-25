-- Dar-e-Ilm portal v4: attendance time, courses + syllabus, teaching logs, notes files.
ALTER TABLE attendance ADD COLUMN marked_at TEXT;
ALTER TABLE staff_attendance ADD COLUMN marked_at TEXT;
UPDATE attendance SET marked_at = created_at WHERE marked_at IS NULL;
UPDATE staff_attendance SET marked_at = created_at WHERE marked_at IS NULL;
CREATE TABLE IF NOT EXISTS courses (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, subject TEXT NOT NULL, class_id INTEGER NOT NULL REFERENCES classes(id), teacher_id INTEGER REFERENCES users(id), description TEXT, created_by INTEGER REFERENCES users(id), created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS syllabus_topics (id INTEGER PRIMARY KEY AUTOINCREMENT, course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE, position INTEGER NOT NULL DEFAULT 0, title TEXT NOT NULL, details TEXT);
CREATE TABLE IF NOT EXISTS teaching_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, class_id INTEGER NOT NULL REFERENCES classes(id), course_id INTEGER REFERENCES courses(id), date TEXT NOT NULL, subject TEXT NOT NULL, topic TEXT, notes TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS notes_files (id INTEGER PRIMARY KEY AUTOINCREMENT, teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, class_id INTEGER REFERENCES classes(id), course_id INTEGER REFERENCES courses(id), title TEXT NOT NULL, filename TEXT NOT NULL, r2_key TEXT NOT NULL, mime TEXT, size INTEGER NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')));
