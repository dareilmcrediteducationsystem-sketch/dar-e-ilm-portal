// Dar-e-Ilm Credit Education System portal API.
// Cloudflare Worker, plain JavaScript, no npm dependencies.
// D1 binding: DB. Auth: Bearer session token. Roles: admin, teacher, parent.
// School: Dar-e-Ilm Credit Education System, Depalpur Campus, Pepli Pahar Road,
// Royal City, Depalpur, District Okara, Punjab, Pakistan.
// A project of Saadat School System and Colleges, Faisalabad.
// Phone/WhatsApp 0346-7969310. Email dareilmcrediteducationsystem@gmail.com.
// Principal Ahmad Hassan. Admin Jameela Sadaf.
// Timings 8:00-1:30, Friday 8:00-12:00. Classes Playgroup, Nursery, Prep, Class 1 to Class 5.
// Motto: Nurturing Faith, Building Future.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "86400",
};

const SCHOOL = {
  name: "Dar-e-Ilm Credit Education System",
  campus: "Depalpur Campus",
  address: "Pepli Pahar Road, Royal City, Depalpur, District Okara, Punjab, Pakistan",
  projectOf: "Saadat School System and Colleges, Faisalabad",
  phone: "0346-7969310",
  email: "dareilmcrediteducationsystem@gmail.com",
  principal: "Ahmad Hassan",
  admin: "Jameela Sadaf",
  timings: "8:00-1:30, Friday 8:00-12:00",
  classes: ["Playgroup", "Nursery", "Prep", "Class 1", "Class 2", "Class 3", "Class 4", "Class 5"],
  motto: "Nurturing Faith, Building Future",
};

const ATTENDANCE_STATUSES = ["Present", "Absent", "Late", "Leave"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function err(message, status = 400, code) {
  return json(code ? { error: message, code } : { error: message }, status);
}

function textResponse(text, status = 200, contentType = "text/csv") {
  return new Response(text, {
    status,
    headers: { "Content-Type": contentType, ...CORS_HEADERS },
  });
}

async function readBody(request) {
  try {
    const text = await request.text();
    if (!text) return {};
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function isNonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0;
}

function isValidDate(v) {
  if (typeof v !== "string") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  // School dates live in 2000..2100. Year 0 and year 9999 used to pass
  // validation and land in registers forever.
  const y = Number(v.slice(0, 4));
  if (y < 2000 || y > 2100) return false;
  const d = new Date(v + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function isValidMonth(v) {
  if (typeof v !== "string") return false;
  if (!/^\d{4}-\d{2}$/.test(v)) return false;
  const y = Number(v.slice(0, 4));
  if (y < 2000 || y > 2100) return false;
  const m = Number(v.slice(5, 7));
  return m >= 1 && m <= 12;
}

function isValidTime(v) {
  return typeof v === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
}

// Short fields (names, titles, subjects, labels): at most 200 chars.
// A 5000-char class name used to be stored and break every list it
// appeared in. Free text (details, body, notes, diary, messages):
// at most 10000 chars.
const MAX_SHORT_TEXT = 200;
const MAX_LONG_TEXT = 10000;
function tooLong(v, max) {
  return typeof v === "string" && v.length > max;
}

// An id from JSON: absent (undefined/null/"") means "not given" (null);
// a whole number is that id; anything else (for example "abc") is
// invalid (NaN). Number("abc") used to slip through truthiness checks
// and either crash a write with a 500 or silently null out a relation
// (a mistyped teacher became a broadcast instruction).
function optionalId(v) {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : NaN;
}

// Money and marks: real JSON numbers only (a string like "50" is not a
// number), whole, inside a sane bound. A fee of 1e21 or 2^63 used to be
// stored as a float (9223372036854776000), corrupting every total.
const MAX_FEE_RUPEES = 10000000;
const MAX_TOTAL_MARKS = 100000;
function isSafeMoney(n) {
  return typeof n === "number" && Number.isInteger(n) && n > 0 && n <= MAX_FEE_RUPEES;
}

// A ?classId= / ?teacherId= filter: absent means no filter; otherwise
// it must be a positive whole number, or the request is rejected.
function queryIdParam(url, name) {
  const v = url.searchParams.get(name);
  if (v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) return NaN;
  return n;
}

function todayInPKT() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
}

function currentMonthInPKT() {
  return todayInPKT().slice(0, 7);
}

function weekdayInPKT() {
  return new Date().toLocaleDateString("en-US", { timeZone: "Asia/Karachi", weekday: "long" });
}

function gradeFor(percentage) {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B";
  if (percentage >= 60) return "C";
  if (percentage >= 50) return "D";
  return "F";
}

function bytesToBase64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function base64ToBytes(str) {
  const s = atob(str);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password) {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const salt = bytesToBase64(saltBytes);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  return { salt, hash: bytesToBase64(new Uint8Array(bits)) };
}

async function verifyPassword(password, salt, hash) {
  const saltBytes = base64ToBytes(salt);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  return bytesToBase64(new Uint8Array(bits)) === hash;
}

function publicUser(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, phone: u.phone, email: u.email || null, role: u.role, status: u.status, created_at: u.created_at };
}

function isValidEmail(v) {
  return typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

// Password reset codes: 6 digits, 15 minute expiry, 5 wrong attempts,
// at most 1 new code per minute per account.
const RESET_CODE_TTL_MS = 15 * 60 * 1000;
const RESET_CODE_MAX_ATTEMPTS = 5;
const RESET_CODE_RESEND_SECONDS = 60;
const RESET_EMAIL_FROM = "Dar-e-Ilm <noreply@dareilmcrediteducationsystem.com>";
const RESET_EMAIL_SUBJECT = "Your Dar-e-Ilm password reset code";

// Same login-ID rule as POST /api/login: an email finds the admin,
// a phone number finds a teacher or parent.
async function findUserByLoginId(env, loginId) {
  const id = String(loginId || "").trim();
  if (!id) return null;
  if (id.indexOf("@") !== -1) {
    return env.DB.prepare("SELECT * FROM users WHERE LOWER(email) = ?").bind(id.toLowerCase()).first();
  }
  return env.DB.prepare("SELECT * FROM users WHERE phone = ?").bind(normalizePhone(id)).first();
}

function generateResetCode() {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 900000;
  return String(100000 + n);
}

// Sends a reset code through Resend (plain fetch, no binding, no npm
// dependency). The API key is the Worker secret RESEND_API_KEY. The
// code is never logged. Returns { ok: true } on success, otherwise
// { ok: false, reason } where reason is "not-configured" (no key),
// "resend-error" (Resend refused, e.g. domain not verified or quota),
// or "network-error".
async function sendResetCodeEmail(env, toEmail, code) {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) return { ok: false, reason: "not-configured" };
  const text =
    "Your Dar-e-Ilm password reset code is " + code + ". " +
    "It expires in 15 minutes. If you did not ask for this, please ignore this email.";
  const html =
    "<p>Your Dar-e-Ilm password reset code is:</p>" +
    "<p style=\"font-size:28px;font-weight:bold;letter-spacing:4px;\">" + code + "</p>" +
    "<p>It expires in 15 minutes. If you did not ask for this, please ignore this email.</p>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ from: RESET_EMAIL_FROM, to: [toEmail], subject: RESET_EMAIL_SUBJECT, text, html }),
    });
    if (!res.ok) return { ok: false, reason: "resend-error", status: res.status };
    const data = await res.json().catch(() => ({}));
    if (data && data.id) console.log("Resend password reset email sent, id: " + data.id);
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: "network-error" };
  }
}

// Message used whenever a reset code cannot be emailed, whatever the
// cause (no key, Resend refused, network failure). It never claims a
// code was sent, and it points the person at the school office.
const EMAIL_UNAVAILABLE_MESSAGE = "Email sending is not set up right now. Please ask the school office (admin) to reset your password.";

async function getAuthUser(request, env) {
  const header = request.headers.get("Authorization") || "";
  if (!header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  const row = await env.DB.prepare(
    "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND datetime(s.expires_at) > datetime('now')"
  ).bind(token).first();
  return row || null;
}

function requireAuth(user) {
  // Genuine session failure only: no token, unknown token, or expired token.
  // The code lets the frontend tell a dead session apart from any other error.
  if (!user) return err("Not logged in. Please log in first.", 401, "SESSION_EXPIRED");
  return null;
}

function requireRole(user, roles) {
  const authErr = requireAuth(user);
  if (authErr) return authErr;
  if (!roles.includes(user.role)) return err("You are not allowed to do this.", 403);
  return null;
}

async function teacherClassIds(env, teacherId) {
  const rows = await env.DB.prepare("SELECT class_id FROM teacher_classes WHERE teacher_id = ?").bind(teacherId).all();
  return (rows.results || []).map((r) => r.class_id);
}

async function parentStudentIds(env, parentId) {
  const rows = await env.DB.prepare("SELECT student_id FROM parent_links WHERE parent_id = ?").bind(parentId).all();
  return (rows.results || []).map((r) => r.student_id);
}

async function parentClassIds(env, parentId) {
  const rows = await env.DB.prepare(
    "SELECT DISTINCT s.class_id AS class_id FROM parent_links pl JOIN students s ON s.id = pl.student_id WHERE pl.parent_id = ?"
  ).bind(parentId).all();
  return (rows.results || []).map((r) => r.class_id);
}

async function canAccessClass(env, user, classId) {
  if (user.role === "admin") return true;
  if (user.role === "teacher") return (await teacherClassIds(env, user.id)).includes(Number(classId));
  if (user.role === "parent") return (await parentClassIds(env, user.id)).includes(Number(classId));
  return false;
}

async function canAccessStudent(env, user, studentId) {
  if (user.role === "admin") return true;
  const student = await env.DB.prepare("SELECT * FROM students WHERE id = ?").bind(studentId).first();
  if (!student) return false;
  if (user.role === "teacher") return (await teacherClassIds(env, user.id)).includes(student.class_id);
  if (user.role === "parent") return (await parentStudentIds(env, user.id)).includes(Number(studentId));
  return false;
}

// ---- v4 helpers: attendance time, courses, teaching logs, notes files ----
function attendanceRow(r) {
  if (!r) return null;
  return { ...r, markedAt: r.marked_at || null, marked_at: r.marked_at || null, markedByName: r.marked_by_name || null, marked_by_name: r.marked_by_name || null };
}

function teachingLogRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    teacherId: r.teacher_id, teacher_id: r.teacher_id,
    classId: r.class_id, class_id: r.class_id,
    courseId: r.course_id, course_id: r.course_id,
    date: r.date, subject: r.subject, topic: r.topic || null, notes: r.notes || null,
    createdAt: r.created_at, created_at: r.created_at,
  };
}

function notesFileRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    teacherId: r.teacher_id, teacher_id: r.teacher_id,
    classId: r.class_id, class_id: r.class_id,
    courseId: r.course_id, course_id: r.course_id,
    title: r.title, filename: r.filename,
    r2Key: r.r2_key, r2_key: r.r2_key,
    mime: r.mime || null, size: r.size,
    createdAt: r.created_at, created_at: r.created_at,
  };
}

const NOTES_ALLOWED_EXTS = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
const NOTES_MAX_BYTES = 10 * 1024 * 1024;

function sanitizeFilename(name) {
  const base = String(name || "file").split(/[\\/]/).pop();
  const clean = base.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^\.+/, "").slice(0, 120);
  return clean || "file";
}

async function courseJson(env, row) {
  const topics = await env.DB.prepare("SELECT * FROM syllabus_topics WHERE course_id = ? ORDER BY position ASC, id ASC").bind(row.id).all();
  return {
    id: row.id, name: row.name, subject: row.subject,
    classId: row.class_id, class_id: row.class_id,
    className: row.class_name || null, class_name: row.class_name || null,
    teacherId: row.teacher_id, teacher_id: row.teacher_id,
    teacherName: row.teacher_name || null, teacher_name: row.teacher_name || null,
    description: row.description || null,
    createdBy: row.created_by, created_by: row.created_by,
    createdAt: row.created_at, created_at: row.created_at,
    topics: (topics.results || []).map((t) => ({ id: t.id, courseId: t.course_id, course_id: t.course_id, position: t.position, title: t.title, details: t.details || null })),
  };
}

async function fetchCourse(env, courseId) {
  return env.DB.prepare(
    "SELECT c.*, cl.name AS class_name, u.name AS teacher_name FROM courses c JOIN classes cl ON cl.id = c.class_id LEFT JOIN users u ON u.id = c.teacher_id WHERE c.id = ?"
  ).bind(courseId).first();
}

async function computeReportCard(env, studentId) {
  const student = await env.DB.prepare(
    "SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?"
  ).bind(studentId).first();
  if (!student) return null;
  const exams = await env.DB.prepare(
    "SELECT e.*, m.marks_obtained AS marks_obtained FROM exams e LEFT JOIN marks m ON m.exam_id = e.id AND m.student_id = ? WHERE e.class_id = ? ORDER BY e.date ASC, e.id ASC"
  ).bind(studentId, student.class_id).all();
  const list = (exams.results || []).map((e) => ({
    examId: e.id,
    exam_id: e.id,
    title: e.title,
    date: e.date,
    totalMarks: e.total_marks,
    total_marks: e.total_marks,
    marksObtained: e.marks_obtained === null ? null : e.marks_obtained,
    marks_obtained: e.marks_obtained,
  }));
  const attempted = list.filter((e) => e.marksObtained !== null);
  const totalObtained = attempted.reduce((a, e) => a + Number(e.marksObtained), 0);
  const totalMarks = attempted.reduce((a, e) => a + Number(e.totalMarks), 0);
  // No attempted exams yet: no percentage and no grade (never 0% / F).
  const percentage = totalMarks > 0 ? Math.round((totalObtained / totalMarks) * 10000) / 100 : null;
  return {
    student: { id: student.id, name: student.name, classId: student.class_id, class_id: student.class_id, className: student.class_name, class_name: student.class_name },
    exams: list,
    totalObtained,
    total_obtained: totalObtained,
    totalMarks,
    total_marks: totalMarks,
    percentage,
    grade: totalMarks > 0 ? gradeFor(percentage) : null,
  };
}

function csvEscape(v) {
  if (v === null || v === undefined) return "";
  const s = String(v);
  if (s.includes(",") || s.includes('"') || s.includes("\n")) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function toCsv(rows) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const lines = [keys.map(csvEscape).join(",")];
  for (const r of rows) lines.push(keys.map((k) => csvEscape(r[k])).join(","));
  return lines.join("\n") + "\n";
}

// ---- Fees helpers: all money is PKR, integer rupees. ----
function feeStatusFor(paid, due) {
  if (paid <= 0) return "unpaid";
  if (paid >= due) return "paid";
  return "partial";
}

function feeRecordRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    studentId: r.student_id, student_id: r.student_id,
    period: r.period_key, period_key: r.period_key,
    amountDue: r.amount_due, amount_due: r.amount_due,
    amountPaid: r.amount_paid, amount_paid: r.amount_paid,
    due: r.amount_due, paid: r.amount_paid,
    status: r.status,
    paidAt: r.paid_at || null, paid_at: r.paid_at || null,
    method: r.method || null,
    receiptNo: r.receipt_no || null, receipt_no: r.receipt_no || null,
    note: r.note || null,
    recordedBy: r.recorded_by || null, recorded_by: r.recorded_by || null,
    createdAt: r.created_at, created_at: r.created_at,
    updatedAt: r.updated_at, updated_at: r.updated_at,
  };
}

function feeSettingRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    classId: r.class_id, class_id: r.class_id,
    className: r.class_name || null, class_name: r.class_name || null,
    amount: r.amount,
    periodLabel: r.period_label || "Monthly", period_label: r.period_label || "Monthly",
    updatedBy: r.updated_by || null, updated_by: r.updated_by || null,
    updatedAt: r.updated_at, updated_at: r.updated_at,
  };
}

// One fee row per student for a period. due is the class fee setting when
// set, else the existing record amount_due, else 0 with feeSet false.
// Nothing here invents a fee amount: an unset class shows due 0.
async function feeRowsForStudents(env, students, period) {
  const studentIds = students.map((s) => s.id);
  const recordsByStudent = {};
  if (studentIds.length) {
    const ph = studentIds.map(() => "?").join(",");
    const recs = await env.DB.prepare(
      "SELECT * FROM fee_records WHERE student_id IN (" + ph + ") AND period_key = ?"
    ).bind(...studentIds, period).all();
    for (const r of recs.results || []) recordsByStudent[r.student_id] = r;
  }
  const classIds = [...new Set(students.map((s) => s.class_id))];
  const settingsByClass = {};
  if (classIds.length) {
    const ph = classIds.map(() => "?").join(",");
    const sets = await env.DB.prepare(
      "SELECT * FROM fee_settings WHERE class_id IN (" + ph + ")"
    ).bind(...classIds).all();
    for (const s of sets.results || []) settingsByClass[s.class_id] = s;
  }
  return students.map((s) => {
    const setting = settingsByClass[s.class_id] || null;
    const rec = recordsByStudent[s.id] || null;
    const due = setting ? Number(setting.amount) : rec ? Number(rec.amount_due) : 0;
    const paid = rec ? Number(rec.amount_paid) : 0;
    return {
      id: rec ? rec.id : null,
      studentId: s.id,
      studentName: s.name,
      classId: s.class_id,
      className: s.class_name || null,
      period,
      due,
      paid,
      status: feeStatusFor(paid, due),
      paidAt: rec ? rec.paid_at || null : null,
      method: rec ? rec.method || null : null,
      receiptNo: rec ? rec.receipt_no || null : null,
      feeSet: !!setting,
    };
  });
}

async function fetchFeeSetting(env, classId) {
  return env.DB.prepare(
    "SELECT fs.*, c.name AS class_name FROM fee_settings fs JOIN classes c ON c.id = fs.class_id WHERE fs.class_id = ?"
  ).bind(classId).first();
}

// ---- Admissions helpers ----
function normalizePhone(v) {
  var s = String(v || "").replace(/[\s\-()]/g, "");
  /* Accept the country-code forms parents actually type: +92 346 7969310
     and 923467969310 both become 03467969310. */
  if (/^\+?92\d{10}$/.test(s)) s = "0" + s.replace(/^\+?92/, "");
  return s;
}

function admissionRow(r) {
  if (!r) return null;
  return {
    id: r.id,
    studentName: r.student_name || null, student_name: r.student_name || null,
    fatherName: r.father_name || null, father_name: r.father_name || null,
    dob: r.dob || null,
    contact: r.contact || null,
    className: r.class_name || null, class_name: r.class_name || null,
    previousSchool: r.previous_school || null, previous_school: r.previous_school || null,
    source: r.source,
    status: r.status,
    receivedAt: r.received_at, received_at: r.received_at,
    decidedBy: r.decided_by || null, decided_by: r.decided_by || null,
    decidedAt: r.decided_at || null, decided_at: r.decided_at || null,
  };
}

// Stable fingerprint of a submission, so a re-send never duplicates it.
async function admissionRowKey(row) {
  const parts = [row.studentName, row.fatherName, row.dob, row.contact, row.className].map(
    (v) => String(v || "").trim().toLowerCase()
  );
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(parts.join("|")));
  return bytesToHex(new Uint8Array(digest));
}

// Insert a new pending row, refresh a pending row, or skip a decided row.
async function upsertAdmission(env, row, source) {
  const rowKey = (row.rowKey && String(row.rowKey).trim()) || (await admissionRowKey(row));
  const existing = await env.DB.prepare("SELECT * FROM admissions WHERE row_key = ?").bind(rowKey).first();
  const values = [
    row.studentName ? String(row.studentName).trim() : null,
    row.fatherName ? String(row.fatherName).trim() : null,
    row.dob ? String(row.dob).trim() : null,
    row.contact ? String(row.contact).trim() : null,
    row.className ? String(row.className).trim() : null,
    row.previousSchool ? String(row.previousSchool).trim() : null,
  ];
  if (!existing) {
    await env.DB.prepare(
      "INSERT INTO admissions (student_name, father_name, dob, contact, class_name, previous_school, source, row_key, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')"
    ).bind(...values, source, rowKey).run();
    return "created";
  }
  if (existing.status !== "pending") return "skipped";
  await env.DB.prepare(
    "UPDATE admissions SET student_name = ?, father_name = ?, dob = ?, contact = ?, class_name = ?, previous_school = ?, source = ? WHERE id = ?"
  ).bind(...values, source, existing.id).run();
  return "updated";
}

// Minimal CSV parser: quoted fields, embedded commas and quotes, CRLF.
function parseCsvText(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  let i = 0;
  const s = String(text || "").replace(/^\uFEFF/, "");
  while (i < s.length) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false; i += 1; continue;
      }
      field += ch; i += 1; continue;
    }
    if (ch === '"') { inQuotes = true; i += 1; continue; }
    if (ch === ",") { row.push(field); field = ""; i += 1; continue; }
    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && s[i + 1] === "\n") i += 1;
      row.push(field); field = "";
      rows.push(row); row = [];
      i += 1; continue;
    }
    field += ch; i += 1;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ""));
}

function csvHeaderIndex(headerCells) {
  const norm = (v) => String(v || "").trim().toLowerCase().replace(/['"]/g, "").replace(/\s+/g, " ");
  const wanted = {
    studentName: "student name",
    fatherName: "fathers name",
    dob: "date of birth",
    contact: "contact number",
    className: "class",
    previousSchool: "previous school",
  };
  const idx = {};
  headerCells.forEach((cell, i) => {
    const n = norm(cell);
    for (const [key, label] of Object.entries(wanted)) {
      if (n === label && idx[key] === undefined) idx[key] = i;
    }
  });
  return idx;
}

// ---- Automated daily backups (D1 snapshots) ----
// One snapshot holds the full contents of every table as
// {tableName: [rows]}. Password hashes and salts are stripped from
// users and access_requests rows before storing, so no credential
// material ever lands in a snapshot. Only the newest 30 snapshots
// are kept; older ones are pruned on every run.
const BACKUP_TABLES = ["users", "access_requests", "classes", "students", "teacher_classes", "parent_links", "attendance", "staff_attendance", "homework", "exams", "marks", "diary", "notices", "timetable", "instructions", "instruction_acks", "messages", "sessions", "courses", "syllabus_topics", "teaching_logs", "notes_files", "fee_settings", "fee_records", "admissions"];

// Restore order: parents first, so foreign keys always point at rows
// that already exist. sessions and backups are never restored:
// sessions are live logins and must survive a restore, and backups
// is the snapshot store itself, which a restore must never wipe.
const RESTORE_INSERT_ORDER = ["users", "classes", "access_requests", "students", "courses", "teacher_classes", "parent_links", "attendance", "staff_attendance", "homework", "exams", "marks", "diary", "notices", "timetable", "instructions", "instruction_acks", "messages", "syllabus_topics", "teaching_logs", "notes_files", "fee_settings", "fee_records", "admissions"];
const RESTORE_DELETE_ORDER = [...RESTORE_INSERT_ORDER].reverse();

function backupSummary(id, createdAt, tables) {
  const counts = {};
  for (const t of Object.keys(tables)) counts[t] = (tables[t] || []).length;
  return { id, createdAt, tables: counts };
}

async function createSnapshot(env) {
  const tables = {};
  for (const t of BACKUP_TABLES) {
    const rows = await env.DB.prepare("SELECT * FROM " + t).all();
    let list = rows.results || [];
    if (t === "users" || t === "access_requests") {
      list = list.map((r) => {
        const copy = { ...r };
        delete copy.password_hash;
        delete copy.salt;
        return copy;
      });
    }
    tables[t] = list;
  }
  const createdAt = new Date().toISOString();
  const res = await env.DB.prepare(
    "INSERT INTO backups (created_at, tables_json) VALUES (?, ?)"
  ).bind(createdAt, JSON.stringify(tables)).run();
  const keep = await env.DB.prepare("SELECT id FROM backups ORDER BY id DESC LIMIT 30").all();
  const keepIds = (keep.results || []).map((r) => r.id);
  if (keepIds.length) {
    const placeholders = keepIds.map(() => "?").join(", ");
    await env.DB.prepare("DELETE FROM backups WHERE id NOT IN (" + placeholders + ")").bind(...keepIds).run();
  }
  return backupSummary(res.meta.last_row_id, createdAt, tables);
}

async function restoreTables(env, tables) {
  // Users and access_requests rows carry no password material,
  // so keep the live hash and salt for each row id. A row that no
  // longer exists live gets an unusable placeholder and cannot log
  // in until an admin resets its password.
  const liveUsers = await env.DB.prepare("SELECT id, password_hash, salt FROM users").all();
  const liveUserSecrets = new Map((liveUsers.results || []).map((r) => [r.id, r]));
  const liveRequests = await env.DB.prepare("SELECT id, password_hash, salt FROM access_requests").all();
  const liveRequestSecrets = new Map((liveRequests.results || []).map((r) => [r.id, r]));
  // Live sessions must survive the restore, but deleting users cascades
  // into sessions (D1 enforces foreign keys), so hold the live rows
  // here and put them back after the restore. Snapshot sessions are
  // never used: the live logins win.
  const liveSessions = await env.DB.prepare("SELECT * FROM sessions").all();
  const liveSessionRows = liveSessions.results || [];
  for (const t of RESTORE_DELETE_ORDER) {
    if (tables[t] !== undefined) await env.DB.prepare("DELETE FROM " + t).run();
  }
  const restored = {};
  for (const t of RESTORE_INSERT_ORDER) {
    const rows = tables[t] || [];
    for (const row of rows) {
      const r = { ...row };
      if (t === "users") {
        const live = liveUserSecrets.get(r.id);
        r.password_hash = live ? live.password_hash : "RESTORED-NO-PASSWORD";
        r.salt = live ? live.salt : "RESTORED-NO-PASSWORD";
      }
      if (t === "access_requests") {
        const live = liveRequestSecrets.get(r.id);
        r.password_hash = live ? live.password_hash : "RESTORED-NO-PASSWORD";
        r.salt = live ? live.salt : "RESTORED-NO-PASSWORD";
      }
      const cols = Object.keys(r);
      const placeholders = cols.map(() => "?").join(", ");
      await env.DB.prepare(
        "INSERT INTO " + t + " (" + cols.join(", ") + ") VALUES (" + placeholders + ")"
      ).bind(...cols.map((c) => r[c])).run();
    }
    restored[t] = rows.length;
  }
  for (const s of liveSessionRows) {
    const cols = Object.keys(s);
    const placeholders = cols.map(() => "?").join(", ");
    await env.DB.prepare(
      "INSERT OR REPLACE INTO sessions (" + cols.join(", ") + ") VALUES (" + placeholders + ")"
    ).bind(...cols.map((c) => s[c])).run();
  }
  return restored;
}

async function restoreSnapshot(env, snapshot) {
  return restoreTables(env, JSON.parse(snapshot.tables_json));
}

// ---- Google Drive one-click backup (admin only) ----
// OAuth 2.0 with a Web application client and the drive.file scope
// only (https://www.googleapis.com/auth/drive.file). That scope is
// non-sensitive and lets the app see only files it created itself,
// which is why the Worker creates the backup folder itself instead
// of expecting the user to pre-create it. Three Worker secrets hold
// the credentials and are never stored in code:
// GOOGLE_DRIVE_CLIENT_ID, GOOGLE_DRIVE_CLIENT_SECRET,
// GOOGLE_DRIVE_REFRESH_TOKEN. Tokens are never logged.
// A fresh access token is minted for every Drive operation, so no
// expiry is ever assumed or hard-coded.
const DRIVE_FOLDER_NAME = "Dar-e-Ilm Portal Backups";
const DRIVE_NOT_CONNECTED = "Google Drive is not connected yet. Ask Muse to finish the one-time Drive setup.";
const DRIVE_RECONNECT = "Google Drive needs reconnecting. Please repeat the one-time Drive setup.";
const DRIVE_MAX_RESTORE_BYTES = 10 * 1024 * 1024;

// Tables in a Drive backup file: the same set as the daily snapshot,
// except sessions. Sessions are live login tokens, they are never
// restored, and they expire on their own, so they do not belong in a
// portable backup file. password_resets is also left out, same as the
// snapshots: reset codes are short lived. Cloudflare internal tables
// (_cf_KV, d1_migrations) are not application data and are left out.
const DRIVE_DUMP_TABLES = BACKUP_TABLES.filter((t) => t !== "sessions");

function driveConfigured(env) {
  return Boolean(
    env.GOOGLE_DRIVE_CLIENT_ID && env.GOOGLE_DRIVE_CLIENT_SECRET && env.GOOGLE_DRIVE_REFRESH_TOKEN
  );
}

function driveErrorMessage(data, status) {
  if (data && typeof data.error === "object" && data.error.message) return String(data.error.message);
  if (data && typeof data.error === "string") return data.error_description ? String(data.error_description) : String(data.error);
  if (data && data.error_description) return String(data.error_description);
  return "Google Drive returned an error (HTTP " + status + "). Please try again.";
}

async function driveJson(res) {
  try { return await res.json(); } catch { return {}; }
}

async function driveAccessToken(env) {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: env.GOOGLE_DRIVE_CLIENT_ID,
    client_secret: env.GOOGLE_DRIVE_CLIENT_SECRET,
    refresh_token: env.GOOGLE_DRIVE_REFRESH_TOKEN,
  });
  let res;
  try {
    res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
  } catch {
    throw new Error("Could not reach Google Drive. Please try again.");
  }
  const data = await driveJson(res);
  if (!res.ok) {
    // invalid_grant means the refresh token is revoked or expired.
    // Never retry or loop: the admin must repeat the one-time setup.
    if (data && data.error === "invalid_grant") throw new Error(DRIVE_RECONNECT);
    throw new Error(driveErrorMessage(data, res.status));
  }
  if (!data.access_token) throw new Error("Google Drive did not return an access token. Please try again.");
  return data.access_token;
}

async function driveFetchWithToken(accessToken, url, init) {
  const headers = new Headers(init.headers || {});
  headers.set("Authorization", "Bearer " + accessToken);
  try {
    return await fetch(url, { ...init, headers });
  } catch {
    throw new Error("Could not reach Google Drive. Please try again.");
  }
}

// One Drive call. On a 401 the token is refreshed once and the call
// is retried once, then the real result is returned to the caller.
async function driveCall(env, url, init) {
  let token = await driveAccessToken(env);
  let res = await driveFetchWithToken(token, url, init);
  if (res.status === 401) {
    token = await driveAccessToken(env);
    res = await driveFetchWithToken(token, url, init);
  }
  return res;
}

async function driveClearFolderId(env) {
  try {
    await env.DB.prepare("DELETE FROM drive_settings WHERE key = 'folder_id'").run();
  } catch { /* the stored id is best effort; a missing table must not block a retry */ }
}

async function driveStoreFolderId(env, folderId) {
  await env.DB.prepare(
    "INSERT OR REPLACE INTO drive_settings (key, value) VALUES ('folder_id', ?)"
  ).bind(folderId).run();
}

// Resolve the backup folder id: the stored id first, verified with
// one cheap lookup so a folder deleted from Drive is noticed and
// re-created instead of failing every backup. Otherwise find the
// folder by name, or create it when it does not exist yet.
async function driveFolderId(env) {
  const stored = await env.DB.prepare("SELECT value FROM drive_settings WHERE key = 'folder_id'").first();
  if (stored && stored.value) {
    const check = await driveCall(env, "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(stored.value) + "?fields=id");
    if (check.ok) return stored.value;
    if (check.status === 404) {
      await driveClearFolderId(env);
    } else {
      const data = await driveJson(check);
      throw new Error(driveErrorMessage(data, check.status));
    }
  }
  const q = "name = '" + DRIVE_FOLDER_NAME + "' and mimeType = 'application/vnd.google-apps.folder' and trashed = false";
  const found = await driveCall(env, "https://www.googleapis.com/drive/v3/files?q=" + encodeURIComponent(q) + "&fields=files(id,name)&pageSize=10");
  const foundData = await driveJson(found);
  if (!found.ok) throw new Error(driveErrorMessage(foundData, found.status));
  if (foundData.files && foundData.files.length) {
    await driveStoreFolderId(env, foundData.files[0].id);
    return foundData.files[0].id;
  }
  const created = await driveCall(env, "https://www.googleapis.com/drive/v3/files?fields=id", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: DRIVE_FOLDER_NAME, mimeType: "application/vnd.google-apps.folder" }),
  });
  const createdData = await driveJson(created);
  if (!created.ok) throw new Error(driveErrorMessage(createdData, created.status));
  if (!createdData.id) throw new Error("Google Drive did not return a folder id. Please try again.");
  await driveStoreFolderId(env, createdData.id);
  return createdData.id;
}

// PKT stamp for file names: YYYY-MM-DD-HHmm, e.g. 2026-12-02-2240.
function driveStampPKT() {
  const now = new Date();
  const date = now.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  const hm = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hour12: false }).replace(":", "");
  return date + "-" + hm;
}

function sqlLiteral(value) {
  if (value === null || value === undefined) return "NULL";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "NULL";
  if (typeof value === "boolean") return value ? "1" : "0";
  if (value instanceof Uint8Array) return "X'" + bytesToHex(value) + "'";
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function sqlIdentifier(name) {
  return '"' + String(name).replace(/"/g, '""') + '"';
}

// Build the backup file: a SQLite dump in the same shape as the
// offsite D1 export, schema plus rows, one INSERT per row. Password
// hashes and salts are NOT included for users and access_requests,
// by the same rule as the daily snapshots and the JSON backup: no
// credential material ever leaves the portal in a backup file. A
// restore keeps each row's live password, and a user that only exists
// in the file cannot log in until an admin resets the password.
// The file is a complete data backup: every application table and
// every row in it, with its schema, so it can also be applied to an
// empty database with sqlite3.
async function buildSqlDump(env) {
  const lines = [];
  const stamp = new Date().toLocaleString("en-CA", { timeZone: "Asia/Karachi", hour12: false }).replace(",", "");
  lines.push("-- Dar-e-Ilm portal backup");
  lines.push("-- School: Dar-e-Ilm Credit Education System, Depalpur Campus");
  lines.push("-- Exported: " + stamp + " PKT");
  lines.push("-- Format: SQLite dump (schema plus rows), one INSERT per row.");
  lines.push("-- Password hashes and salts are NOT included for users and access_requests,");
  lines.push("-- by the same rule as the daily snapshots: no credential material ever");
  lines.push("-- leaves the portal in a backup file. A restore keeps each live password;");
  lines.push("-- a user that only exists in this file cannot log in until an admin resets");
  lines.push("-- the password. Sessions are not included: they are live logins and are");
  lines.push("-- never restored. Cloudflare internal tables (_cf_KV, d1_migrations) and");
  lines.push("-- short lived password reset codes are not included.");
  lines.push("-- Restore: apply this file with sqlite3, or restore it from the portal");
  lines.push("-- Records tab (Google Drive restore) or from a daily snapshot.");
  lines.push("PRAGMA foreign_keys=OFF;");
  lines.push("BEGIN TRANSACTION;");
  const schema = await env.DB.prepare(
    "SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type, name"
  ).all();
  for (const row of schema.results || []) {
    if (row.type === "table" && !DRIVE_DUMP_TABLES.includes(row.name)) continue;
    if (row.type === "index" && !DRIVE_DUMP_TABLES.includes(row.tbl_name)) continue;
    if (row.type !== "table" && row.type !== "index") continue;
    lines.push(row.sql + ";");
  }
  const counts = {};
  for (const t of DRIVE_DUMP_TABLES) {
    const rows = await env.DB.prepare("SELECT * FROM " + t).all();
    let list = rows.results || [];
    if (t === "users" || t === "access_requests") {
      list = list.map((r) => {
        const copy = { ...r };
        delete copy.password_hash;
        delete copy.salt;
        return copy;
      });
    }
    counts[t] = list.length;
    for (const row of list) {
      const cols = Object.keys(row);
      lines.push(
        "INSERT INTO " + sqlIdentifier(t) + " (" + cols.map(sqlIdentifier).join(", ") + ") VALUES (" +
        cols.map((c) => sqlLiteral(row[c])).join(", ") + ");"
      );
    }
  }
  lines.push("COMMIT;");
  return { sql: lines.join("\n") + "\n", counts };
}

// Parse a backup file produced by buildSqlDump back into
// {tableName: [rows]}. Only INSERT statements are read; schema lines,
// comments and transaction lines are ignored. The parser tracks
// quoted strings, so quotes, newlines and commas inside values are
// safe. Anything that is not one of our files, or that is missing
// the users table, is rejected before any row is touched.
function parseSqlDump(text) {
  if (typeof text !== "string" || !text.startsWith("-- Dar-e-Ilm portal backup")) {
    throw new Error("This file is not a Dar-e-Ilm portal backup.");
  }
  const tables = {};
  let i = 0;
  while (true) {
    const at = text.indexOf("INSERT INTO ", i);
    if (at === -1) break;
    i = at + 12;
    i = skipSqlSpaces(text, i);
    if (text[i] !== '"') throw new Error("This file is not a valid Dar-e-Ilm portal backup.");
    const table = readSqlQuotedName(text, i);
    i = table.next;
    if (!RESTORE_INSERT_ORDER.includes(table.name)) throw new Error("This file is not a valid Dar-e-Ilm portal backup.");
    i = skipSqlSpaces(text, i);
    if (text[i] !== "(") throw new Error("This file is not a valid Dar-e-Ilm portal backup.");
    const colsEnd = findSqlClosingParen(text, i);
    const colsRaw = text.slice(i + 1, colsEnd);
    const cols = colsRaw.split(",").map((c) => {
      const name = c.trim();
      if (!/^"[A-Za-z_][A-Za-z0-9_]*"$/.test(name)) throw new Error("This file is not a valid Dar-e-Ilm portal backup.");
      return name.slice(1, -1);
    });
    i = colsEnd + 1;
    i = skipSqlSpaces(text, i);
    if (text.slice(i, i + 6).toUpperCase() !== "VALUES") throw new Error("This file is not a valid Dar-e-Ilm portal backup.");
    i += 6;
    i = skipSqlSpaces(text, i);
    if (text[i] !== "(") throw new Error("This file is not a valid Dar-e-Ilm portal backup.");
    const valsEnd = findSqlClosingParen(text, i);
    const valsRaw = text.slice(i + 1, valsEnd);
    const values = splitSqlValues(valsRaw).map(parseSqlLiteral);
    i = valsEnd + 1;
    if (cols.length !== values.length) throw new Error("This file is not a valid Dar-e-Ilm portal backup.");
    const row = {};
    cols.forEach((c, idx) => { row[c] = values[idx]; });
    if (!tables[table.name]) tables[table.name] = [];
    tables[table.name].push(row);
  }
  if (!tables.users || !tables.users.length) {
    throw new Error("This file is not a valid Dar-e-Ilm portal backup: no users found.");
  }
  return tables;
}

function skipSqlSpaces(text, i) {
  while (i < text.length && /\s/.test(text[i])) i += 1;
  return i;
}

function readSqlQuotedName(text, i) {
  let name = "";
  i += 1;
  while (i < text.length) {
    if (text[i] === '"') {
      if (text[i + 1] === '"') { name += '"'; i += 2; continue; }
      return { name, next: i + 1 };
    }
    name += text[i];
    i += 1;
  }
  throw new Error("This file is not a valid Dar-e-Ilm portal backup.");
}

// Find the index of the ")" matching the "(" at position open,
// tracking single-quoted strings ('' is an escaped quote).
function findSqlClosingParen(text, open) {
  let depth = 0;
  let inSingle = false;
  for (let i = open; i < text.length; i += 1) {
    const ch = text[i];
    if (inSingle) {
      if (ch === "'") {
        if (text[i + 1] === "'") { i += 1; continue; }
        inSingle = false;
      }
      continue;
    }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === "(") depth += 1;
    if (ch === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  throw new Error("This file is not a valid Dar-e-Ilm portal backup.");
}

// Split a VALUES tuple on top-level commas, tracking quoted strings.
function splitSqlValues(raw) {
  const parts = [];
  let inSingle = false;
  let start = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (inSingle) {
      if (ch === "'") {
        if (raw[i + 1] === "'") { i += 1; continue; }
        inSingle = false;
      }
      continue;
    }
    if (ch === "'") { inSingle = true; continue; }
    if (ch === ",") { parts.push(raw.slice(start, i)); start = i + 1; }
  }
  parts.push(raw.slice(start));
  return parts.map((p) => p.trim());
}

function parseSqlLiteral(token) {
  if (/^NULL$/i.test(token)) return null;
  if (/^X'[0-9a-fA-F]*'$/.test(token)) {
    const hex = token.slice(2, -1);
    const bytes = new Uint8Array(hex.length / 2);
    for (let k = 0; k < bytes.length; k += 1) bytes[k] = parseInt(hex.slice(k * 2, k * 2 + 2), 16);
    return bytes;
  }
  if (token.startsWith("'") && token.endsWith("'") && token.length >= 2) {
    return token.slice(1, -1).replace(/''/g, "'");
  }
  if (/^-?\d+(\.\d+)?$/.test(token)) return Number(token);
  throw new Error("This file is not a valid Dar-e-Ilm portal backup.");
}

function driveMultipartBody(name, folderId, content, mimeType) {
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify({ name, mimeType, parents: [folderId] })], { type: "application/json" }));
  form.append("file", new Blob([content], { type: mimeType }));
  return form;
}

async function driveUploadFile(env, folderId, name, content, mimeType) {
  const url = "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,webViewLink,createdTime,size";
  let res = await driveCall(env, url, { method: "POST", body: driveMultipartBody(name, folderId, content, mimeType) });
  let data = await driveJson(res);
  if (!res.ok && res.status === 400 && mimeType === "application/sql") {
    // Drive sometimes rejects application/sql. Retry once as text/plain.
    res = await driveCall(env, url, { method: "POST", body: driveMultipartBody(name, folderId, content, "text/plain") });
    data = await driveJson(res);
  }
  if (!res.ok) throw new Error(driveErrorMessage(data, res.status));
  if (!data.id) throw new Error("Google Drive did not return a file id. Please try again.");
  return { id: data.id, name: data.name, size: data.size, createdTime: data.createdTime, webViewLink: data.webViewLink };
}

async function driveUploadBackup(env) {
  const { sql } = await buildSqlDump(env);
  const folderId = await driveFolderId(env);
  const name = "dar-e-ilm-portal-backup-" + driveStampPKT() + ".sql";
  return driveUploadFile(env, folderId, name, sql, "application/sql");
}

async function driveListBackups(env) {
  const folderId = await driveFolderId(env);
  const q = "'" + folderId + "' in parents and trashed = false";
  const url = "https://www.googleapis.com/drive/v3/files?q=" + encodeURIComponent(q) +
    "&orderBy=createdTime desc&pageSize=100&fields=nextPageToken,files(id,name,mimeType,size,createdTime,webViewLink)";
  const res = await driveCall(env, url, { method: "GET" });
  const data = await driveJson(res);
  if (!res.ok) throw new Error(driveErrorMessage(data, res.status));
  return (data.files || []).map((f) => ({ id: f.id, name: f.name, size: f.size, createdTime: f.createdTime }));
}

async function driveRestoreBackup(env, fileId) {
  const url = "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(fileId) + "?alt=media";
  const res = await driveCall(env, url, { method: "GET" });
  if (res.status === 404) throw new Error("Backup file not found on Google Drive.");
  if (!res.ok) {
    const data = await driveJson(res);
    throw new Error(driveErrorMessage(data, res.status));
  }
  const buf = await res.arrayBuffer();
  if (buf.byteLength > DRIVE_MAX_RESTORE_BYTES) throw new Error("This Drive file is too large to restore.");
  const text = new TextDecoder().decode(buf);
  const tables = parseSqlDump(text);
  return restoreTables(env, tables);
}

// Map a Drive failure to the response: a revoked refresh token is a
// setup problem (503 with the reconnect message), anything else is an
// upstream failure (502 with the real message).
function driveErrResponse(e) {
  const message = e && e.message ? e.message : "Google Drive failed. Please try again.";
  if (message === DRIVE_RECONNECT) return err(message, 503);
  return err(message, 502);
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(createSnapshot(env));
  },

  async fetch(request, env, ctx) {
    try {
      return await handleFetch(request, env, ctx);
    } catch (e) {
      console.error("WORKER 500:", e && e.stack ? e.stack : e);
      return err("Something went wrong on the server. Please try again.", 500);
    }
  },
};

async function handleFetch(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "") || "/";
  const method = request.method;
  const seg = path.split("/").filter(Boolean);

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  // Public: health and status
  if (method === "GET" && path === "/api/health") {
    return json({ ok: true, school: SCHOOL.name, campus: SCHOOL.campus });
  }

  if (method === "GET" && path === "/api/status") {
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM users").first();
    return json({ setup_done: (row?.n || 0) > 0, setupDone: (row?.n || 0) > 0, school: SCHOOL });
  }

  // First-run admin setup. Only when no users exist yet.
  // The admin authenticates by email, not by phone.
  if (method === "POST" && path === "/api/setup") {
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const { name, email, phone, password } = body;
    if (!isNonEmptyString(name) || !isNonEmptyString(email) || !isNonEmptyString(password)) {
      return err("Name, email and password are required.", 400);
    }
    if (tooLong(name, MAX_SHORT_TEXT)) return err("Name is too long.", 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return err("Enter a valid email address.", 400);
    }
    if (password.length < 6) return err("Password must be at least 6 characters.", 400);
    const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM users").first();
    if ((count?.n || 0) > 0) return err("Setup is already done.", 409);
    const { salt, hash } = await hashPassword(password);
    const res = await env.DB.prepare(
      "INSERT INTO users (name, phone, email, password_hash, salt, role, status) VALUES (?, ?, ?, ?, ?, 'admin', 'active')"
    ).bind(name.trim(), normalizePhone(phone || ""), email.trim().toLowerCase(), hash, salt).run();
    const classCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM classes").first();
    if ((classCount?.n || 0) === 0) {
      for (const className of SCHOOL.classes) {
        await env.DB.prepare("INSERT INTO classes (name) VALUES (?)").bind(className).run();
      }
    }
    const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ user: publicUser(user) }, 201);
  }

  // Public signup: creates a PENDING access request. No login yet.
  if (method === "POST" && path === "/api/request-access") {
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const { name, phone, password, role, className, subject, childName, childClass, email } = body;
    if (!isNonEmptyString(name) || !isNonEmptyString(phone) || !isNonEmptyString(password)) {
      return err("Name, phone and password are required.", 400);
    }
    if (tooLong(name, MAX_SHORT_TEXT) || tooLong(className, MAX_SHORT_TEXT) ||
        tooLong(subject, MAX_SHORT_TEXT) || tooLong(childName, MAX_SHORT_TEXT) ||
        tooLong(childClass, MAX_SHORT_TEXT)) {
      return err("One of the fields is too long.", 400);
    }
    if (password.length < 6) return err("Password must be at least 6 characters.", 400);
    let normEmail = null;
    if (email !== undefined && email !== null && String(email).trim() !== "") {
      if (!isValidEmail(email)) return err("Enter a valid email address.", 400);
      normEmail = String(email).trim().toLowerCase();
    }
    if (role !== "teacher" && role !== "parent") return err("Role must be teacher or parent.", 400);
    if (role === "teacher" && !isNonEmptyString(className)) return err("Class is required for a teacher.", 400);
    if (role === "parent" && (!isNonEmptyString(childName) || !isNonEmptyString(childClass))) {
      return err("Child name and child class are required for a parent.", 400);
    }
    const normPhone = normalizePhone(phone);
    const existingUser = await env.DB.prepare("SELECT id FROM users WHERE phone = ?").bind(normPhone).first();
    if (existingUser) return err("This phone number is already registered.", 409);
    const pending = await env.DB.prepare(
      "SELECT id FROM access_requests WHERE phone = ? AND status = 'pending'"
    ).bind(normPhone).first();
    if (pending) return err("A request for this phone number is already waiting for approval.", 409);
    const { salt, hash } = await hashPassword(password);
    const res = await env.DB.prepare(
      "INSERT INTO access_requests (name, phone, email, password_hash, salt, role, class_name, subject, child_name, child_class, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')"
    ).bind(
      name.trim(), normPhone, normEmail, hash, salt, role,
      className ? String(className).trim() : null,
      subject ? String(subject).trim() : null,
      childName ? String(childName).trim() : null,
      childClass ? String(childClass).trim() : null
    ).run();
    const reqRow = await env.DB.prepare("SELECT * FROM access_requests WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({
      message: "Your request is waiting for admin approval. You can log in after the admin approves it.",
      request: {
        id: reqRow.id, name: reqRow.name, phone: reqRow.phone, email: reqRow.email || null, role: reqRow.role,
        className: reqRow.class_name, subject: reqRow.subject,
        childName: reqRow.child_name, childClass: reqRow.child_class,
        status: reqRow.status, created_at: reqRow.created_at,
      },
    }, 201);
  }

  // Login: only active users. Pending, rejected and inactive fail with a clear message.
  // The login ID is an email for the admin and a phone number for teachers and parents.
  if (method === "POST" && path === "/api/login") {
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    // The login ID must be text. A number, object or array used to
    // crash on .trim() and answer a 500.
    const loginId = String(body.login ?? body.phone ?? "").trim();
    const { password } = body;
    if (!isNonEmptyString(loginId) || !isNonEmptyString(password)) {
      return err("Email or phone number and password are required.", 400);
    }
    const byEmail = loginId.indexOf("@") !== -1;
    const user = byEmail
      ? await env.DB.prepare("SELECT * FROM users WHERE LOWER(email) = ?").bind(loginId.toLowerCase()).first()
      : await env.DB.prepare("SELECT * FROM users WHERE phone = ?").bind(normalizePhone(loginId)).first();
    if (!user) {
      if (!byEmail) {
        const reqRow = await env.DB.prepare(
          "SELECT status FROM access_requests WHERE phone = ? ORDER BY id DESC LIMIT 1"
        ).bind(normalizePhone(loginId)).first();
        if (reqRow && reqRow.status === "pending") {
          return err("Your request is waiting for admin approval. Please wait for approval before logging in.", 403);
        }
        if (reqRow && reqRow.status === "rejected") {
          return err("Your access request was rejected. Please contact the school office.", 403);
        }
      }
      return err(byEmail ? "Invalid email or password." : "Invalid phone number or password.", 400);
    }
    if (user.status !== "active") {
      return err("Your account is inactive. Please contact the school office.", 403);
    }
    const ok = await verifyPassword(password, user.salt, user.password_hash);
    if (!ok) return err(byEmail ? "Invalid email or password." : "Invalid phone number or password.", 400);
    const tokenBytes = crypto.getRandomValues(new Uint8Array(32));
    const token = bytesToHex(tokenBytes);
    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)").bind(token, user.id, expires).run();
    return json({ token, user: publicUser(user), expires_at: expires });
  }

  // Forgot password: email a 6-digit reset code. The login ID is an
  // email for the admin and a phone number for teachers and parents.
  // Always 200: an unknown login ID gets the same generic message, so
  // nobody can probe which accounts exist. A code is only stored after
  // the email is actually sent, so a failed send never leaves behind
  // a code the person can never receive.
  if (method === "POST" && path === "/api/forgot-password") {
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const loginId = String(body.loginId || body.login || body.phone || body.email || "").trim();
    if (!loginId) return err("Email or phone number is required.", 400);
    const genericMessage = "If an account exists for this email or phone number, a reset code was sent to the email saved on the account.";
    const foundUser = await findUserByLoginId(env, loginId);
    if (!foundUser) return json({ message: genericMessage, channel: "email" });
    const recent = await env.DB.prepare(
      "SELECT * FROM password_resets WHERE user_id = ? AND used = 0 AND datetime(expires_at) > datetime('now') AND datetime(created_at) > datetime('now', '-" + RESET_CODE_RESEND_SECONDS + " seconds') ORDER BY id DESC LIMIT 1"
    ).bind(foundUser.id).first();
    if (recent) {
      return json({ message: "Please wait a minute before requesting a new code.", channel: "email", sent: false });
    }
    if (!foundUser.email) {
      return json({
        message: "No email is saved for this account. Please ask the school office (admin) to reset your password, or add an email to your profile after logging in.",
        channel: "none",
      });
    }
    const code = generateResetCode();
    const sent = await sendResetCodeEmail(env, foundUser.email, code);
    if (!sent.ok) {
      return json({ message: EMAIL_UNAVAILABLE_MESSAGE, channel: "email", sent: false });
    }
    await env.DB.prepare(
      "UPDATE password_resets SET used = 1 WHERE user_id = ? AND used = 0"
    ).bind(foundUser.id).run();
    const { salt, hash } = await hashPassword(code);
    const expiresAt = new Date(Date.now() + RESET_CODE_TTL_MS).toISOString();
    await env.DB.prepare(
      "INSERT INTO password_resets (user_id, code_hash, salt, expires_at) VALUES (?, ?, ?, ?)"
    ).bind(foundUser.id, hash, salt, expiresAt).run();
    return json({ message: "We sent a 6-digit reset code to your email. It expires in 15 minutes.", channel: "email", sent: true });
  }

  // Reset password with the emailed code. On success the password is
  // changed and every session for the user is deleted, so the person
  // logs in fresh everywhere.
  if (method === "POST" && path === "/api/reset-password") {
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const loginId = String(body.loginId || body.login || body.phone || body.email || "").trim();
    const code = String(body.code || "").trim();
    const { newPassword } = body;
    if (!loginId || !code || !isNonEmptyString(newPassword)) {
      return err("Email or phone number, code and new password are required.", 400);
    }
    if (newPassword.length < 6) return err("New password must be at least 6 characters.", 400);
    const foundUser = await findUserByLoginId(env, loginId);
    if (!foundUser) return err("Incorrect code.", 400);
    const resetRow = await env.DB.prepare(
      "SELECT * FROM password_resets WHERE user_id = ? AND used = 0 ORDER BY id DESC LIMIT 1"
    ).bind(foundUser.id).first();
    if (!resetRow) return err("This code has expired. Please request a new one.", 400);
    if (new Date(resetRow.expires_at).getTime() <= Date.now()) {
      await env.DB.prepare("UPDATE password_resets SET used = 1 WHERE id = ?").bind(resetRow.id).run();
      return err("This code has expired. Please request a new one.", 400);
    }
    const codeOk = await verifyPassword(code, resetRow.salt, resetRow.code_hash);
    if (!codeOk) {
      const attempts = Number(resetRow.attempts || 0) + 1;
      if (attempts >= RESET_CODE_MAX_ATTEMPTS) {
        await env.DB.prepare("UPDATE password_resets SET attempts = ?, used = 1 WHERE id = ?").bind(attempts, resetRow.id).run();
        return err("Too many wrong attempts. Please request a new code.", 400);
      }
      await env.DB.prepare("UPDATE password_resets SET attempts = ? WHERE id = ?").bind(attempts, resetRow.id).run();
      return err("Incorrect code.", 400);
    }
    const { salt, hash } = await hashPassword(newPassword);
    await env.DB.prepare("UPDATE users SET password_hash = ?, salt = ? WHERE id = ?").bind(hash, salt, foundUser.id).run();
    await env.DB.prepare("UPDATE password_resets SET used = 1 WHERE id = ?").bind(resetRow.id).run();
    await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(foundUser.id).run();
    return json({ ok: true });
  }

  // Admissions sync from the Google Admission Form sheet.
  // No user login. Auth is the shared secret in X-Sync-Secret.
  // The secret is set with: wrangler secret put ADMISSIONS_SYNC_SECRET
  if (method === "POST" && path === "/api/admissions/sync") {
    const secret = env.ADMISSIONS_SYNC_SECRET;
    if (!secret) return err("Admissions sync is not configured yet.", 503);
    const provided = request.headers.get("X-Sync-Secret") || "";
    if (provided !== secret) return err("Unauthorized.", 401);
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    let rows = null;
    if (Array.isArray(body.rows)) rows = body.rows;
    else if (body && typeof body === "object" && (body.studentName || body.contact)) rows = [body];
    if (!rows) return err("rows is required.", 400);
    let created = 0, updated = 0, skipped = 0;
    for (const row of rows) {
      if (!row || typeof row !== "object") { skipped += 1; continue; }
      if (!isNonEmptyString(row.studentName) && !isNonEmptyString(row.contact)) { skipped += 1; continue; }
      const outcome = await upsertAdmission(env, row, "sheet");
      if (outcome === "created") created += 1;
      else if (outcome === "updated") updated += 1;
      else skipped += 1;
    }
    return json({ received: rows.length, created, updated, skipped });
  }

  // Authenticated routes below.
  const user = await getAuthUser(request, env);

  if (method === "POST" && path === "/api/logout") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const header = request.headers.get("Authorization") || "";
    const token = header.slice(7).trim();
    await env.DB.prepare("DELETE FROM sessions WHERE token = ?").bind(token).run();
    return json({ ok: true });
  }

  if (method === "POST" && path === "/api/change-password") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const { currentPassword, newPassword } = body;
    if (!isNonEmptyString(currentPassword) || !isNonEmptyString(newPassword)) {
      return err("Current password and new password are required.", 400);
    }
    if (newPassword.length < 6) return err("New password must be at least 6 characters.", 400);
    const full = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(user.id).first();
    const ok = await verifyPassword(currentPassword, full.salt, full.password_hash);
    if (!ok) return err("Current password is wrong.", 400);
    const { salt, hash } = await hashPassword(newPassword);
    await env.DB.prepare("UPDATE users SET password_hash = ?, salt = ? WHERE id = ?").bind(hash, salt, user.id).run();
    // Log the user out everywhere else, but keep this device logged in.
    const currentHeader = request.headers.get("Authorization") || "";
    const currentToken = currentHeader.slice(7).trim();
    if (currentToken) {
      await env.DB.prepare("DELETE FROM sessions WHERE user_id = ? AND token != ?").bind(user.id, currentToken).run();
    } else {
      await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(user.id).run();
    }
    return json({ ok: true });
  }

  if (method === "GET" && path === "/api/me") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    return json({ user: publicUser(user) });
  }

  // Change or clear the signed-in user's own email. An empty string
  // clears it. The email is what password reset codes are sent to.
  if (method === "PUT" && path === "/api/me/email") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const { email } = body;
    if (email === undefined || email === null) return err("Email is required.", 400);
    let normEmail = null;
    if (String(email).trim() !== "") {
      if (!isValidEmail(email)) return err("Enter a valid email address.", 400);
      normEmail = String(email).trim().toLowerCase();
      const taken = await env.DB.prepare(
        "SELECT id FROM users WHERE LOWER(email) = ? AND id != ?"
      ).bind(normEmail, user.id).first();
      if (taken) return err("This email address is already used by another account.", 409);
    }
    await env.DB.prepare("UPDATE users SET email = ? WHERE id = ?").bind(normEmail, user.id).run();
    const updated = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(user.id).first();
    return json({ user: publicUser(updated) });
  }

  // ---- Admin: access requests ----
  if (method === "GET" && path === "/api/admin/requests") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const status = url.searchParams.get("status");
    if (status && !["pending", "approved", "rejected"].includes(status)) {
      return err("Status must be pending, approved or rejected.", 400);
    }
    let rows;
    if (status && ["pending", "approved", "rejected"].includes(status)) {
      rows = await env.DB.prepare("SELECT * FROM access_requests WHERE status = ? ORDER BY created_at DESC, id DESC").bind(status).all();
    } else {
      rows = await env.DB.prepare("SELECT * FROM access_requests ORDER BY created_at DESC, id DESC").all();
    }
    const list = (rows.results || []).map((r) => ({
      id: r.id, name: r.name, phone: r.phone, email: r.email || null, role: r.role,
      className: r.class_name, subject: r.subject, childName: r.child_name, childClass: r.child_class,
      status: r.status, created_at: r.created_at, decided_at: r.decided_at, decided_by: r.decided_by,
    }));
    return json({ requests: list });
  }

  if (method === "POST" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "requests" && seg[4] === "approve") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const requestId = Number(seg[3]);
    if (!Number.isInteger(requestId)) return err("Request not found.", 404);
    const reqRow = await env.DB.prepare("SELECT * FROM access_requests WHERE id = ?").bind(requestId).first();
    if (!reqRow) return err("Request not found.", 404);
    if (reqRow.status !== "pending") return err("This request is already decided.", 409);
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const { classId, studentId, newStudentName, newStudentClassId } = body;
    const existing = await env.DB.prepare("SELECT id FROM users WHERE phone = ?").bind(normalizePhone(reqRow.phone)).first();
    if (existing) return err("This phone number is already registered.", 409);
    let studentToLink = null;
    let approveClassId = null;
    if (reqRow.role === "teacher") {
      const classIdNum = optionalId(classId);
      if (classIdNum === null || Number.isNaN(classIdNum) || classIdNum <= 0) {
        return err("Class is required to approve a teacher.", 400);
      }
      approveClassId = classIdNum;
      const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classIdNum).first();
      if (!cls) return err("Class not found.", 404);
    }
    if (reqRow.role === "parent") {
      if (studentId !== undefined && studentId !== null && studentId !== "") {
        const studentIdNum = optionalId(studentId);
        if (Number.isNaN(studentIdNum) || studentIdNum <= 0) return err("Student not found.", 404);
        studentToLink = await env.DB.prepare("SELECT * FROM students WHERE id = ?").bind(studentIdNum).first();
        if (!studentToLink) return err("Student not found.", 404);
      } else if (isNonEmptyString(newStudentName) && newStudentClassId) {
        const newClassNum = optionalId(newStudentClassId);
        if (Number.isNaN(newClassNum) || newClassNum <= 0) return err("Class not found.", 404);
        const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(newClassNum).first();
        if (!cls) return err("Class not found.", 404);
        const created = await env.DB.prepare("INSERT INTO students (name, class_id) VALUES (?, ?)")
          .bind(newStudentName.trim(), newClassNum).run();
        studentToLink = await env.DB.prepare("SELECT * FROM students WHERE id = ?").bind(created.meta.last_row_id).first();
      } else {
        return err("Pick an existing student, or give a new student name and class.", 400);
      }
    }
    const createdUser = await env.DB.prepare(
      "INSERT INTO users (name, phone, email, password_hash, salt, role, status) VALUES (?, ?, ?, ?, ?, ?, 'active')"
    ).bind(reqRow.name, reqRow.phone, reqRow.email || null, reqRow.password_hash, reqRow.salt, reqRow.role).run();
    const newUserId = createdUser.meta.last_row_id;
    if (reqRow.role === "teacher") {
      await env.DB.prepare("INSERT OR IGNORE INTO teacher_classes (teacher_id, class_id) VALUES (?, ?)")
        .bind(newUserId, approveClassId).run();
    }
    if (reqRow.role === "parent" && studentToLink) {
      await env.DB.prepare("INSERT OR IGNORE INTO parent_links (parent_id, student_id) VALUES (?, ?)")
        .bind(newUserId, studentToLink.id).run();
    }
    await env.DB.prepare("UPDATE access_requests SET status = 'approved', decided_at = datetime('now'), decided_by = ? WHERE id = ?")
      .bind(user.id, requestId).run();
    const newUser = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(newUserId).first();
    return json({ user: publicUser(newUser), student: studentToLink || null });
  }

  if (method === "POST" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "requests" && seg[4] === "reject") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const requestId = Number(seg[3]);
    if (!Number.isInteger(requestId)) return err("Request not found.", 404);
    const reqRow = await env.DB.prepare("SELECT * FROM access_requests WHERE id = ?").bind(requestId).first();
    if (!reqRow) return err("Request not found.", 404);
    if (reqRow.status !== "pending") return err("This request is already decided.", 409);
    await env.DB.prepare("UPDATE access_requests SET status = 'rejected', decided_at = datetime('now'), decided_by = ? WHERE id = ?")
      .bind(user.id, requestId).run();
    return json({ ok: true });
  }

  // ---- Admin: users ----
  if (method === "GET" && path === "/api/admin/users") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const role = url.searchParams.get("role");
    if (role !== null && role !== "" && !["admin", "teacher", "parent"].includes(role)) {
      return err("Role must be admin, teacher or parent.", 400);
    }
    let rows;
    if (role && ["admin", "teacher", "parent"].includes(role)) {
      rows = await env.DB.prepare("SELECT * FROM users WHERE role = ? ORDER BY name ASC").bind(role).all();
    } else {
      rows = await env.DB.prepare("SELECT * FROM users ORDER BY name ASC").all();
    }
    const users = (rows.results || []).map(publicUser);
    // Assignments, so the admin can see at a glance what each account is
    // linked to (F16): classes for teachers, children for parents.
    const tc = await env.DB.prepare(
      "SELECT tc.teacher_id AS teacher_id, c.name AS name FROM teacher_classes tc JOIN classes c ON c.id = tc.class_id ORDER BY c.name ASC"
    ).all();
    const pl = await env.DB.prepare(
      "SELECT pl.parent_id AS parent_id, s.name AS name FROM parent_links pl JOIN students s ON s.id = pl.student_id ORDER BY s.name ASC"
    ).all();
    const classByTeacher = {};
    (tc.results || []).forEach(function (r) { (classByTeacher[r.teacher_id] = classByTeacher[r.teacher_id] || []).push(r.name); });
    const childrenByParent = {};
    (pl.results || []).forEach(function (r) { (childrenByParent[r.parent_id] = childrenByParent[r.parent_id] || []).push(r.name); });
    users.forEach(function (u) {
      if (u.role === "teacher") u.classes = classByTeacher[u.id] || [];
      if (u.role === "parent") u.children = childrenByParent[u.id] || [];
    });
    return json({ users: users });
  }

  if (method === "POST" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "users" && (seg[4] === "deactivate" || seg[4] === "reactivate")) {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const targetId = Number(seg[3]);
    if (!Number.isInteger(targetId)) return err("User not found.", 404);
    const target = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(targetId).first();
    if (!target) return err("User not found.", 404);
    if (target.id === user.id) return err("You cannot deactivate your own account.", 400);
    const status = seg[4] === "deactivate" ? "inactive" : "active";
    await env.DB.prepare("UPDATE users SET status = ? WHERE id = ?").bind(status, targetId).run();
    if (status === "inactive") {
      await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(targetId).run();
    }
    const updated = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(targetId).first();
    return json({ user: publicUser(updated) });
  }

  // Admin: edit a user (name, phone, email). Only the fields sent are
  // changed. An empty email string clears the saved email. Phone and
  // email must stay unique across accounts.
  if (method === "PUT" && seg.length === 4 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "users") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const targetId = Number(seg[3]);
    if (!Number.isInteger(targetId)) return err("User not found.", 404);
    const target = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(targetId).first();
    if (!target) return err("User not found.", 404);
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const { name, phone, email } = body;
    const sets = [];
    const values = [];
    if (name !== undefined) {
      if (!isNonEmptyString(name)) return err("Name must not be empty.", 400);
      if (tooLong(name, MAX_SHORT_TEXT)) return err("Name is too long.", 400);
      sets.push("name = ?");
      values.push(name.trim());
    }
    if (phone !== undefined) {
      if (!isNonEmptyString(phone)) return err("Phone must not be empty.", 400);
      const normPhone = normalizePhone(phone);
      const taken = await env.DB.prepare("SELECT id FROM users WHERE phone = ? AND id != ?").bind(normPhone, targetId).first();
      if (taken) return err("This phone number is already used by another account.", 409);
      sets.push("phone = ?");
      values.push(normPhone);
    }
    if (email !== undefined) {
      if (email === null || String(email).trim() === "") {
        sets.push("email = ?");
        values.push(null);
      } else {
        if (!isValidEmail(email)) return err("Enter a valid email address.", 400);
        const normEmail = String(email).trim().toLowerCase();
        const taken = await env.DB.prepare("SELECT id FROM users WHERE LOWER(email) = ? AND id != ?").bind(normEmail, targetId).first();
        if (taken) return err("This email address is already used by another account.", 409);
        sets.push("email = ?");
        values.push(normEmail);
      }
    }
    if (!sets.length) return err("Nothing to update.", 400);
    await env.DB.prepare("UPDATE users SET " + sets.join(", ") + " WHERE id = ?").bind(...values, targetId).run();
    const updated = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(targetId).first();
    return json({ user: publicUser(updated) });
  }

  // Admin: set a teacher or parent password directly, no email needed.
  // The person is logged out everywhere and logs in fresh with the new
  // password. Admins cannot be reset this way; they use the email code
  // flow (POST /api/forgot-password).
  if (method === "POST" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "users" && seg[4] === "reset-password") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const targetId = Number(seg[3]);
    if (!Number.isInteger(targetId)) return err("User not found.", 404);
    const target = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(targetId).first();
    if (!target) return err("User not found.", 404);
    if (target.role === "admin") return err("Admin passwords are reset with the email code flow, not from here.", 403);
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const { newPassword } = body;
    if (!isNonEmptyString(newPassword)) return err("New password is required.", 400);
    if (newPassword.length < 6) return err("New password must be at least 6 characters.", 400);
    const { salt, hash } = await hashPassword(newPassword);
    await env.DB.prepare("UPDATE users SET password_hash = ?, salt = ? WHERE id = ?").bind(hash, salt, targetId).run();
    await env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(targetId).run();
    return json({ ok: true });
  }

  // ---- Admin: overview stats (v5) ----
  if (method === "GET" && path === "/api/admin/overview") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const today = todayInPKT();
    const studentCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM students").first();
    const teacherCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'teacher' AND status = 'active'").first();
    const parentCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'parent' AND status = 'active'").first();
    const pendingCount = await env.DB.prepare("SELECT COUNT(*) AS n FROM access_requests WHERE status = 'pending'").first();
    const classRows = await env.DB.prepare("SELECT id, name FROM classes ORDER BY name ASC").all();
    const classes = [];
    const overall = { students: 0, present: 0, absent: 0, late: 0, leave: 0, notMarked: 0 };
    for (const c of classRows.results || []) {
      const totalRow = await env.DB.prepare("SELECT COUNT(*) AS n FROM students WHERE class_id = ?").bind(c.id).first();
      const attRows = await env.DB.prepare(
        "SELECT status, COUNT(*) AS n FROM attendance WHERE class_id = ? AND date = ? GROUP BY status"
      ).bind(c.id, today).all();
      const counts = { present: 0, absent: 0, late: 0, leave: 0 };
      for (const r of attRows.results || []) {
        if (r.status === "Present") counts.present += Number(r.n);
        else if (r.status === "Absent") counts.absent += Number(r.n);
        else if (r.status === "Late") counts.late += Number(r.n);
        else if (r.status === "Leave") counts.leave += Number(r.n);
      }
      const total = totalRow?.n || 0;
      const marked = counts.present + counts.absent + counts.late + counts.leave;
      const row = {
        classId: c.id, class_id: c.id,
        className: c.name, class_name: c.name,
        students: total,
        present: counts.present, absent: counts.absent, late: counts.late, leave: counts.leave,
        notMarked: Math.max(0, total - marked),
      };
      classes.push(row);
      overall.students += total;
      overall.present += counts.present;
      overall.absent += counts.absent;
      overall.late += counts.late;
      overall.leave += counts.leave;
      overall.notMarked += row.notMarked;
    }
    return json({
      date: today,
      totals: {
        students: studentCount?.n || 0,
        teachers: teacherCount?.n || 0,
        parents: parentCount?.n || 0,
        pendingRequests: pendingCount?.n || 0,
      },
      today: { date: today, classes, overall },
    });
  }

  // ---- Admin: monthly staff report (v5) ----
  if (method === "GET" && path === "/api/admin/staff-report") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const month = url.searchParams.get("month") || currentMonthInPKT();
    if (!isValidMonth(month)) return err("Month must be YYYY-MM.", 400);
    const today = todayInPKT();
    const teachers = await env.DB.prepare("SELECT id, name, phone, status FROM users WHERE role = 'teacher' ORDER BY name ASC").all();
    const rows = await env.DB.prepare(
      "SELECT teacher_id, status, COUNT(*) AS n FROM staff_attendance WHERE substr(date, 1, 7) = ? GROUP BY teacher_id, status"
    ).bind(month).all();
    const countsByTeacher = {};
    for (const r of rows.results || []) {
      if (!countsByTeacher[r.teacher_id]) countsByTeacher[r.teacher_id] = { present: 0, absent: 0, late: 0, leave: 0 };
      const c = countsByTeacher[r.teacher_id];
      if (r.status === "Present") c.present += Number(r.n);
      else if (r.status === "Absent") c.absent += Number(r.n);
      else if (r.status === "Late") c.late += Number(r.n);
      else if (r.status === "Leave") c.leave += Number(r.n);
    }
    const todayRows = await env.DB.prepare("SELECT teacher_id, status FROM staff_attendance WHERE date = ?").bind(today).all();
    const todayByTeacher = {};
    for (const r of todayRows.results || []) todayByTeacher[r.teacher_id] = r.status;
    const report = [];
    const absentToday = [];
    for (const t of teachers.results || []) {
      const c = countsByTeacher[t.id] || { present: 0, absent: 0, late: 0, leave: 0 };
      const total = c.present + c.absent + c.late + c.leave;
      report.push({
        teacherId: t.id, teacher_id: t.id,
        name: t.name, phone: t.phone, status: t.status,
        present: c.present, absent: c.absent, late: c.late, leave: c.leave,
        total,
        daysMarked: total, days_marked: total,
        percent: total > 0 ? Math.round((c.present / total) * 100) : null,
      });
      const todayStatus = todayByTeacher[t.id];
      if (t.status === "active" && todayStatus === undefined) {
        absentToday.push({ teacherId: t.id, teacher_id: t.id, name: t.name, phone: t.phone, reason: "not-marked", todayStatus: null, today_status: null });
      } else if (t.status === "active" && todayStatus === "Absent") {
        absentToday.push({ teacherId: t.id, teacher_id: t.id, name: t.name, phone: t.phone, reason: "absent", todayStatus: "Absent", today_status: "Absent" });
      }
    }
    return json({ month, today, teachers: report, absentToday });
  }

  // ---- Admin: teacher preview and message threads (v4) ----
  if (method === "GET" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "teachers" && seg[4] === "preview") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const teacherId = Number(seg[3]);
    if (!Number.isInteger(teacherId)) return err("Teacher not found.", 404);
    const teacher = await env.DB.prepare("SELECT * FROM users WHERE id = ? AND role = 'teacher'").bind(teacherId).first();
    if (!teacher) return err("Teacher not found.", 404);
    const classRows = await env.DB.prepare(
      "SELECT c.* FROM teacher_classes tc JOIN classes c ON c.id = tc.class_id WHERE tc.teacher_id = ? ORDER BY c.name ASC"
    ).bind(teacherId).all();
    const classes = classRows.results || [];
    const month = currentMonthInPKT();
    let students = [];
    if (classes.length) {
      const classIds = classes.map((c) => c.id);
      const ph = classIds.map(() => "?").join(",");
      const studentRows = await env.DB.prepare(
        "SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.class_id IN (" + ph + ") ORDER BY c.name ASC, s.name ASC"
      ).bind(...classIds).all();
      const list = studentRows.results || [];
      const studentIds = list.map((s) => s.id);
      const parentsByStudent = {};
      const attCounts = {};
      if (studentIds.length) {
        const sph = studentIds.map(() => "?").join(",");
        const parentRows = await env.DB.prepare(
          "SELECT pl.student_id AS student_id, u.name AS parent_name, u.phone AS parent_phone FROM parent_links pl JOIN users u ON u.id = pl.parent_id WHERE u.role = 'parent' AND pl.student_id IN (" + sph + ") ORDER BY pl.rowid ASC"
        ).bind(...studentIds).all();
        for (const r of parentRows.results || []) {
          if (!parentsByStudent[r.student_id]) parentsByStudent[r.student_id] = { name: r.parent_name, phone: r.parent_phone };
        }
        const attRows = await env.DB.prepare(
          "SELECT student_id, status, COUNT(*) AS n FROM attendance WHERE student_id IN (" + sph + ") AND substr(date, 1, 7) = ? GROUP BY student_id, status"
        ).bind(...studentIds, month).all();
        for (const r of attRows.results || []) {
          if (!attCounts[r.student_id]) attCounts[r.student_id] = { present: 0, absent: 0, late: 0, leave: 0 };
          const c = attCounts[r.student_id];
          if (r.status === "Present") c.present += Number(r.n);
          else if (r.status === "Absent") c.absent += Number(r.n);
          else if (r.status === "Late") c.late += Number(r.n);
          else if (r.status === "Leave") c.leave += Number(r.n);
        }
      }
      students = list.map((s) => {
        const parent = parentsByStudent[s.id] || null;
        return {
          id: s.id, name: s.name,
          classId: s.class_id, class_id: s.class_id,
          className: s.class_name, class_name: s.class_name,
          parentName: parent ? parent.name : null, parent_name: parent ? parent.name : null,
          parentPhone: parent ? parent.phone : null, parent_phone: parent ? parent.phone : null,
          attendanceThisMonth: attCounts[s.id] || { present: 0, absent: 0, late: 0, leave: 0 },
          attendance_this_month: attCounts[s.id] || { present: 0, absent: 0, late: 0, leave: 0 },
        };
      });
    }
    const attRows = await env.DB.prepare(
      "SELECT a.*, s.name AS student_name, mb.name AS marked_by_name FROM attendance a JOIN students s ON s.id = a.student_id LEFT JOIN users mb ON mb.id = a.marked_by WHERE a.marked_by = ? ORDER BY a.date DESC, a.id DESC"
    ).bind(teacherId).all();
    const attendance = (attRows.results || []).map((r) => ({
      id: r.id,
      studentId: r.student_id, student_id: r.student_id,
      studentName: r.student_name, student_name: r.student_name,
      classId: r.class_id, class_id: r.class_id,
      date: r.date, status: r.status,
      markedAt: r.marked_at || null, marked_at: r.marked_at || null,
      markedByName: r.marked_by_name || null, marked_by_name: r.marked_by_name || null,
    }));
    const homeworkRows = await env.DB.prepare("SELECT * FROM homework WHERE teacher_id = ? ORDER BY created_at DESC, id DESC").bind(teacherId).all();
    const diaryRows = await env.DB.prepare("SELECT * FROM diary WHERE teacher_id = ? ORDER BY date DESC, id DESC").bind(teacherId).all();
    const timetableRows = await env.DB.prepare(
      "SELECT t.*, c.name AS class_name FROM timetable t JOIN classes c ON c.id = t.class_id WHERE t.teacher_id = ? ORDER BY t.start_time ASC"
    ).bind(teacherId).all();
    const logRows = await env.DB.prepare("SELECT * FROM teaching_logs WHERE teacher_id = ? ORDER BY date DESC, id DESC").bind(teacherId).all();
    const fileRows = await env.DB.prepare("SELECT * FROM notes_files WHERE teacher_id = ? ORDER BY created_at DESC, id DESC").bind(teacherId).all();
    const threadRows = await env.DB.prepare(
      "SELECT m.*, u.name AS other_name, u.role AS other_role, u.phone AS other_phone FROM messages m JOIN users u ON u.id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END WHERE m.sender_id = ? OR m.receiver_id = ? ORDER BY m.created_at DESC, m.id DESC"
    ).bind(teacherId, teacherId, teacherId).all();
    const seenThreads = new Map();
    for (const r of threadRows.results || []) {
      const otherId = r.sender_id === teacherId ? r.receiver_id : r.sender_id;
      if (!seenThreads.has(otherId)) {
        seenThreads.set(otherId, { otherUserId: otherId, other_user_id: otherId, otherName: r.other_name, other_name: r.other_name, otherRole: r.other_role, other_role: r.other_role, lastMessage: r.body, last_message: r.body, lastAt: r.created_at, last_at: r.created_at });
      }
    }
    return json({
      teacher: { id: teacher.id, name: teacher.name, phone: teacher.phone, email: teacher.email || null },
      classes,
      students,
      attendance,
      homework: homeworkRows.results || [],
      diary: diaryRows.results || [],
      timetable: timetableRows.results || [],
      teachingLogs: (logRows.results || []).map(teachingLogRow),
      teaching_logs: (logRows.results || []).map(teachingLogRow),
      notesFiles: (fileRows.results || []).map(notesFileRow),
      notes_files: (fileRows.results || []).map(notesFileRow),
      threads: [...seenThreads.values()],
    });
  }

  if (method === "GET" && path === "/api/admin/threads") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const rows = await env.DB.prepare(
      "SELECT m.*, s.name AS sender_name, s.role AS sender_role, r.name AS receiver_name, r.role AS receiver_role FROM messages m JOIN users s ON s.id = m.sender_id JOIN users r ON r.id = m.receiver_id WHERE (s.role = 'teacher' AND r.role = 'parent') OR (s.role = 'parent' AND r.role = 'teacher') ORDER BY m.created_at DESC, m.id DESC"
    ).all();
    const seen = new Map();
    for (const m of rows.results || []) {
      const isTeacherSender = m.sender_role === "teacher";
      const teacherId = isTeacherSender ? m.sender_id : m.receiver_id;
      const teacherName = isTeacherSender ? m.sender_name : m.receiver_name;
      const parentId = isTeacherSender ? m.receiver_id : m.sender_id;
      const parentName = isTeacherSender ? m.receiver_name : m.sender_name;
      const key = teacherId + ":" + parentId;
      if (!seen.has(key)) {
        seen.set(key, { teacherId, teacher_id: teacherId, teacherName, teacher_name: teacherName, parentId, parent_id: parentId, parentName, parent_name: parentName, lastMessage: m.body, last_message: m.body, lastAt: m.created_at, last_at: m.created_at });
      }
    }
    return json({ threads: [...seen.values()] });
  }

  if (method === "GET" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "threads") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const teacherId = Number(seg[3]);
    const parentId = Number(seg[4]);
    if (!Number.isInteger(teacherId) || !Number.isInteger(parentId)) return err("Teacher or parent not found.", 404);
    const teacher = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'").bind(teacherId).first();
    const parent = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role = 'parent'").bind(parentId).first();
    if (!teacher || !parent) return err("Teacher or parent not found.", 404);
    const rows = await env.DB.prepare(
      "SELECT m.*, u.name AS sender_name FROM messages m JOIN users u ON u.id = m.sender_id WHERE (m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?) ORDER BY m.created_at ASC, m.id ASC"
    ).bind(teacherId, parentId, parentId, teacherId).all();
    const messages = (rows.results || []).map((m) => ({
      id: m.id,
      senderId: m.sender_id, sender_id: m.sender_id,
      senderName: m.sender_name, sender_name: m.sender_name,
      body: m.body,
      createdAt: m.created_at, created_at: m.created_at,
    }));
    return json({ messages });
  }

  // ---- Classes and students (admin only for writes) ----
  if (method === "GET" && path === "/api/classes") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const rows = await env.DB.prepare("SELECT * FROM classes ORDER BY name ASC").all();
    return json({ classes: rows.results || [] });
  }

  if (method === "POST" && path === "/api/classes") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    if (!isNonEmptyString(body.name)) return err("Class name is required.", 400);
    if (tooLong(body.name, MAX_SHORT_TEXT)) return err("Class name is too long.", 400);
    try {
      const res = await env.DB.prepare("INSERT INTO classes (name) VALUES (?)").bind(body.name.trim()).run();
      const cls = await env.DB.prepare("SELECT * FROM classes WHERE id = ?").bind(res.meta.last_row_id).first();
      return json({ class: cls }, 201);
    } catch {
      return err("A class with this name already exists.", 409);
    }
  }

  if ((method === "PUT" || method === "DELETE") && seg.length === 3 && seg[0] === "api" && seg[1] === "classes") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const classId = Number(seg[2]);
    if (!Number.isInteger(classId)) return err("Class not found.", 404);
    const cls = await env.DB.prepare("SELECT * FROM classes WHERE id = ?").bind(classId).first();
    if (!cls) return err("Class not found.", 404);
    if (method === "PUT") {
      const body = await readBody(request);
      if (body === null) return err("Invalid JSON.", 400);
      if (!isNonEmptyString(body.name)) return err("Class name is required.", 400);
      if (tooLong(body.name, MAX_SHORT_TEXT)) return err("Class name is too long.", 400);
      try {
        await env.DB.prepare("UPDATE classes SET name = ? WHERE id = ?").bind(body.name.trim(), classId).run();
      } catch {
        return err("A class with this name already exists.", 409);
      }
      const updated = await env.DB.prepare("SELECT * FROM classes WHERE id = ?").bind(classId).first();
      return json({ class: updated });
    }
    const checks = [
      ["students", "SELECT COUNT(*) AS n FROM students WHERE class_id = ?"],
      ["attendance", "SELECT COUNT(*) AS n FROM attendance WHERE class_id = ?"],
      ["homework", "SELECT COUNT(*) AS n FROM homework WHERE class_id = ?"],
      ["exams", "SELECT COUNT(*) AS n FROM exams WHERE class_id = ?"],
      ["diary", "SELECT COUNT(*) AS n FROM diary WHERE class_id = ?"],
      ["timetable", "SELECT COUNT(*) AS n FROM timetable WHERE class_id = ?"],
    ];
    for (const [label, sql] of checks) {
      const r = await env.DB.prepare(sql).bind(classId).first();
      if ((r?.n || 0) > 0) return err("This class cannot be deleted because it has " + label + ".", 409);
    }
    await env.DB.prepare("DELETE FROM teacher_classes WHERE class_id = ?").bind(classId).run();
    await env.DB.prepare("DELETE FROM classes WHERE id = ?").bind(classId).run();
    return json({ ok: true });
  }

  if (method === "GET" && path === "/api/students") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const classId = queryIdParam(url, "classId");
    if (Number.isNaN(classId)) return err("Class must be valid.", 400);
    let rows;
    if (classId) {
      if (user.role !== "admin" && !(await canAccessClass(env, user, Number(classId)))) {
        return err("You are not allowed to see this class.", 403);
      }
      rows = await env.DB.prepare(
        "SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.class_id = ? ORDER BY c.name ASC, s.name ASC"
      ).bind(Number(classId)).all();
    } else if (user.role === "teacher") {
      const ids = await teacherClassIds(env, user.id);
      if (!ids.length) return json({ students: [] });
      const placeholders = ids.map(() => "?").join(",");
      rows = await env.DB.prepare(
        "SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.class_id IN (" + placeholders + ") ORDER BY c.name ASC, s.name ASC"
      ).bind(...ids).all();
    } else if (user.role === "parent") {
      const ids = await parentStudentIds(env, user.id);
      if (!ids.length) return json({ students: [] });
      const placeholders = ids.map(() => "?").join(",");
      rows = await env.DB.prepare(
        "SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id IN (" + placeholders + ") ORDER BY s.name ASC"
      ).bind(...ids).all();
    } else {
      rows = await env.DB.prepare(
        "SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id ORDER BY c.name ASC, s.name ASC"
      ).all();
    }
    const list = rows.results || [];
    // Parent responses stay exactly as before: only their linked children,
    // no parent or attendance fields.
    if (user.role === "parent") return json({ students: list });
    if (!list.length) return json({ students: [] });
    const month = currentMonthInPKT();
    const studentIds = list.map((s) => s.id);
    const placeholders = studentIds.map(() => "?").join(",");
    // First linked parent per student. parent_links has no id column, so
    // the lowest rowid is the first link created for that student. Only
    // users with role parent count.
    const parentRows = await env.DB.prepare(
      "SELECT pl.student_id AS student_id, u.name AS parent_name, u.phone AS parent_phone FROM parent_links pl JOIN users u ON u.id = pl.parent_id WHERE u.role = 'parent' AND pl.student_id IN (" + placeholders + ") ORDER BY pl.rowid ASC"
    ).bind(...studentIds).all();
    const parentsByStudent = {};
    for (const r of parentRows.results || []) {
      if (!parentsByStudent[r.student_id]) {
        parentsByStudent[r.student_id] = { name: r.parent_name, phone: r.parent_phone };
      }
    }
    // Current month attendance counts per student, in one grouped query.
    const attRows = await env.DB.prepare(
      "SELECT student_id, status, COUNT(*) AS n FROM attendance WHERE student_id IN (" + placeholders + ") AND substr(date, 1, 7) = ? GROUP BY student_id, status"
    ).bind(...studentIds, month).all();
    const countsByStudent = {};
    for (const r of attRows.results || []) {
      if (!countsByStudent[r.student_id]) countsByStudent[r.student_id] = { present: 0, absent: 0, late: 0, leave: 0 };
      const c = countsByStudent[r.student_id];
      if (r.status === "Present") c.present += Number(r.n);
      else if (r.status === "Absent") c.absent += Number(r.n);
      else if (r.status === "Late") c.late += Number(r.n);
      else if (r.status === "Leave") c.leave += Number(r.n);
    }
    const students = list.map((s) => {
      const parent = parentsByStudent[s.id] || null;
      const c = countsByStudent[s.id] || { present: 0, absent: 0, late: 0, leave: 0 };
      const total = c.present + c.absent + c.late + c.leave;
      return {
        id: s.id,
        name: s.name,
        class_id: s.class_id,
        class_name: s.class_name,
        created_at: s.created_at,
        parent_name: parent ? parent.name : null,
        parent_phone: parent ? parent.phone : null,
        attendance: {
          month,
          present: c.present,
          absent: c.absent,
          late: c.late,
          leave: c.leave,
          total,
          percent: total > 0 ? Math.round((c.present / total) * 100) : null,
        },
      };
    });
    return json({ students });
  }

  if (method === "POST" && path === "/api/students") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    if (!isNonEmptyString(body.name) || !body.classId) return err("Student name and class are required.", 400);
    if (tooLong(body.name, MAX_SHORT_TEXT)) return err("Student name is too long.", 400);
    const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(Number(body.classId)).first();
    if (!cls) return err("Class not found.", 404);
    const res = await env.DB.prepare("INSERT INTO students (name, class_id) VALUES (?, ?)")
      .bind(body.name.trim(), Number(body.classId)).run();
    const student = await env.DB.prepare("SELECT * FROM students WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ student }, 201);
  }

  if ((method === "PUT" || method === "DELETE") && seg.length === 3 && seg[0] === "api" && seg[1] === "students") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const studentId = Number(seg[2]);
    if (!Number.isInteger(studentId)) return err("Student not found.", 404);
    const student = await env.DB.prepare("SELECT * FROM students WHERE id = ?").bind(studentId).first();
    if (!student) return err("Student not found.", 404);
    if (method === "PUT") {
      const body = await readBody(request);
      if (body === null) return err("Invalid JSON.", 400);
      const name = isNonEmptyString(body.name) ? body.name.trim() : student.name;
      if (tooLong(body.name, MAX_SHORT_TEXT)) return err("Student name is too long.", 400);
      const classId = body.classId ? Number(body.classId) : student.class_id;
      if (!Number.isInteger(classId)) return err("Class not found.", 404);
      const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classId).first();
      if (!cls) return err("Class not found.", 404);
      await env.DB.prepare("UPDATE students SET name = ?, class_id = ? WHERE id = ?").bind(name, classId, studentId).run();
      const updated = await env.DB.prepare("SELECT * FROM students WHERE id = ?").bind(studentId).first();
      return json({ student: updated });
    }
    await env.DB.prepare("DELETE FROM parent_links WHERE student_id = ?").bind(studentId).run();
    await env.DB.prepare("DELETE FROM attendance WHERE student_id = ?").bind(studentId).run();
    await env.DB.prepare("DELETE FROM marks WHERE student_id = ?").bind(studentId).run();
    await env.DB.prepare("DELETE FROM students WHERE id = ?").bind(studentId).run();
    return json({ ok: true });
  }

  // ---- Admin: assign teacher, link parent ----
  if (method === "POST" && path === "/api/admin/assign-teacher") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const { teacherId, classId } = body;
    if (!teacherId || !classId) return err("Teacher and class are required.", 400);
    const teacherIdNum = optionalId(teacherId);
    const classIdNum = optionalId(classId);
    if (Number.isNaN(teacherIdNum) || Number.isNaN(classIdNum) || teacherIdNum <= 0 || classIdNum <= 0) {
      return err("Teacher and class are required.", 400);
    }
    const teacher = await env.DB.prepare("SELECT * FROM users WHERE id = ? AND role = 'teacher'").bind(teacherIdNum).first();
    if (!teacher) return err("Teacher not found.", 404);
    const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classIdNum).first();
    if (!cls) return err("Class not found.", 404);
    await env.DB.prepare("INSERT OR IGNORE INTO teacher_classes (teacher_id, class_id) VALUES (?, ?)")
      .bind(teacherIdNum, classIdNum).run();
    return json({ ok: true });
  }

  if (method === "POST" && path === "/api/admin/link-parent") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const { parentId, studentId } = body;
    if (!parentId || !studentId) return err("Parent and student are required.", 400);
    const parentIdNum = optionalId(parentId);
    const studentIdNum = optionalId(studentId);
    if (Number.isNaN(parentIdNum) || Number.isNaN(studentIdNum) || parentIdNum <= 0 || studentIdNum <= 0) {
      return err("Parent and student are required.", 400);
    }
    const parent = await env.DB.prepare("SELECT * FROM users WHERE id = ? AND role = 'parent'").bind(parentIdNum).first();
    if (!parent) return err("Parent not found.", 404);
    const student = await env.DB.prepare("SELECT id FROM students WHERE id = ?").bind(studentIdNum).first();
    if (!student) return err("Student not found.", 404);
    await env.DB.prepare("INSERT OR IGNORE INTO parent_links (parent_id, student_id) VALUES (?, ?)")
      .bind(parentIdNum, studentIdNum).run();
    return json({ ok: true });
  }

  // ---- Attendance ----
  if (method === "POST" && path === "/api/attendance") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const classId = Number(body.classId);
    const date = body.date || todayInPKT();
    if (!classId || !isValidDate(date)) return err("Class and a valid date are required.", 400);
    // Attendance is a record of a day that happened. A future date can only
    // be a typo, and it would silently file marks under a month that has
    // not happened yet.
    if (date > todayInPKT()) return err("Attendance date cannot be in the future.", 400);
    if (user.role === "teacher" && !(await teacherClassIds(env, user.id)).includes(classId)) {
      return err("You are not allowed to mark attendance for this class.", 403);
    }
    let entries = [];
    if (body.markAllPresent === true || body.allPresent === true) {
      const students = await env.DB.prepare("SELECT id FROM students WHERE class_id = ?").bind(classId).all();
      entries = (students.results || []).map((s) => ({ studentId: s.id, status: "Present" }));
    } else if (Array.isArray(body.entries) && body.entries.length) {
      entries = body.entries;
    } else if (Array.isArray(body.students) && body.students.length) {
      entries = body.students;
    } else if (body.studentId && body.status) {
      entries = [{ studentId: body.studentId, status: body.status }];
    } else {
      return err("Give one student, a list of entries, or markAllPresent.", 400);
    }
    const saved = [];
    for (const e of entries) {
      // A null or non-object entry used to crash on e.studentId with a 500.
      if (!e || typeof e !== "object") {
        return err("Each entry needs a valid student and status.", 400);
      }
      const studentId = Number(e.studentId || e.student_id);
      const status = e.status;
      if (!Number.isInteger(studentId) || !ATTENDANCE_STATUSES.includes(status)) {
        return err("Each entry needs a valid student and status.", 400);
      }
      const student = await env.DB.prepare("SELECT id FROM students WHERE id = ? AND class_id = ?").bind(studentId, classId).first();
      if (!student) return err("Student " + studentId + " is not in this class.", 400);
      await env.DB.prepare(
        "INSERT INTO attendance (student_id, class_id, date, status, marked_by, marked_at) VALUES (?, ?, ?, ?, ?, datetime('now')) ON CONFLICT(student_id, date) DO UPDATE SET status = excluded.status, class_id = excluded.class_id, marked_by = excluded.marked_by, marked_at = datetime('now')"
      ).bind(studentId, classId, date, status, user.id).run();
      const markedRow = await env.DB.prepare("SELECT marked_at FROM attendance WHERE student_id = ? AND date = ?").bind(studentId, date).first();
      saved.push({ studentId, status, date, markedAt: markedRow?.marked_at || null, marked_at: markedRow?.marked_at || null });
    }
    return json({ ok: true, date, classId, marked: saved.length, entries: saved });
  }

  if (method === "GET" && path === "/api/attendance") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const classId = queryIdParam(url, "classId");
    const date = url.searchParams.get("date") || todayInPKT();
    const studentId = queryIdParam(url, "studentId");
    if (Number.isNaN(classId) || Number.isNaN(studentId)) {
      return err("Class and student must be valid.", 400);
    }
    if (!isValidDate(date)) return err("Date must be YYYY-MM-DD.", 400);
    let rows;
    if (studentId) {
      if (!(await canAccessStudent(env, user, Number(studentId)))) return err("You are not allowed to see this student.", 403);
      rows = await env.DB.prepare(
        "SELECT a.*, s.name AS student_name, mb.name AS marked_by_name FROM attendance a JOIN students s ON s.id = a.student_id LEFT JOIN users mb ON mb.id = a.marked_by WHERE a.student_id = ? AND a.date = ?"
      ).bind(Number(studentId), date).all();
    } else if (classId) {
      if (!(await canAccessClass(env, user, Number(classId)))) return err("You are not allowed to see this class.", 403);
      rows = await env.DB.prepare(
        "SELECT a.*, s.name AS student_name, mb.name AS marked_by_name FROM attendance a JOIN students s ON s.id = a.student_id LEFT JOIN users mb ON mb.id = a.marked_by WHERE a.class_id = ? AND a.date = ? ORDER BY s.name ASC"
      ).bind(Number(classId), date).all();
    } else {
      return err("classId or studentId is required.", 400);
    }
    return json({ attendance: (rows.results || []).map(attendanceRow), date });
  }

  if (method === "GET" && path === "/api/attendance/monthly") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const classId = queryIdParam(url, "classId");
    const month = url.searchParams.get("month") || currentMonthInPKT();
    if (!classId) return err("classId is required.", 400);
    if (!isValidMonth(month)) return err("Month must be YYYY-MM.", 400);
    if (!(await canAccessClass(env, user, Number(classId)))) return err("You are not allowed to see this class.", 403);
    const rows = await env.DB.prepare(
      "SELECT a.*, s.name AS student_name, mb.name AS marked_by_name FROM attendance a JOIN students s ON s.id = a.student_id LEFT JOIN users mb ON mb.id = a.marked_by WHERE a.class_id = ? AND substr(a.date, 1, 7) = ? ORDER BY a.date ASC, s.name ASC"
    ).bind(Number(classId), month).all();
    const students = await env.DB.prepare("SELECT id, name FROM students WHERE class_id = ? ORDER BY name ASC").bind(Number(classId)).all();
    const summary = {};
    for (const s of students.results || []) summary[s.id] = { studentId: s.id, name: s.name, Present: 0, Absent: 0, Late: 0, Leave: 0, total: 0 };
    for (const r of rows.results || []) {
      if (summary[r.student_id]) { summary[r.student_id][r.status] += 1; summary[r.student_id].total += 1; }
    }
    return json({ month, classId: Number(classId), attendance: (rows.results || []).map(attendanceRow), summary: Object.values(summary) });
  }

  if (method === "GET" && seg.length === 4 && seg[0] === "api" && seg[1] === "attendance" && seg[2] === "student") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const studentId = Number(seg[3]);
    if (!Number.isInteger(studentId)) return err("Student not found.", 404);
    // A missing student used to answer 200 with empty data.
    const studentRow = await env.DB.prepare("SELECT id FROM students WHERE id = ?").bind(studentId).first();
    if (!studentRow) return err("Student not found.", 404);
    if (!(await canAccessStudent(env, user, studentId))) return err("You are not allowed to see this student.", 403);
    const month = url.searchParams.get("month") || currentMonthInPKT();
    if (!isValidMonth(month)) return err("Month must be YYYY-MM.", 400);
    const today = todayInPKT();
    const todayRows = await env.DB.prepare("SELECT a.*, mb.name AS marked_by_name FROM attendance a LEFT JOIN users mb ON mb.id = a.marked_by WHERE a.student_id = ? AND a.date = ?").bind(studentId, today).all();
    const monthRows = await env.DB.prepare(
      "SELECT a.*, mb.name AS marked_by_name FROM attendance a LEFT JOIN users mb ON mb.id = a.marked_by WHERE a.student_id = ? AND substr(a.date, 1, 7) = ? ORDER BY a.date ASC"
    ).bind(studentId, month).all();
    const counts = { Present: 0, Absent: 0, Late: 0, Leave: 0, total: 0 };
    for (const r of monthRows.results || []) { counts[r.status] += 1; counts.total += 1; }
    return json({ studentId, today: attendanceRow(todayRows.results?.[0] || null), todayDate: today, month, attendance: (monthRows.results || []).map(attendanceRow), counts });
  }

  // ---- Staff attendance ----
  if (method === "POST" && path === "/api/staff-attendance") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const teacherId = Number(body.teacherId);
    const date = body.date || todayInPKT();
    const status = body.status;
    if (!teacherId || !isValidDate(date) || !ATTENDANCE_STATUSES.includes(status)) {
      return err("Teacher, a valid date and a valid status are required.", 400);
    }
    if (user.role === "teacher" && teacherId !== user.id) {
      return err("You can only check in for yourself.", 403);
    }
    const teacher = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'").bind(teacherId).first();
    if (!teacher && user.role === "admin") {
      // Admin may also mark an admin account, but the register is for teachers.
      const anyUser = await env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(teacherId).first();
      if (!anyUser) return err("Teacher not found.", 404);
    } else if (!teacher) {
      return err("Teacher not found.", 404);
    }
    await env.DB.prepare(
      "INSERT INTO staff_attendance (teacher_id, date, status, marked_by, marked_at) VALUES (?, ?, ?, ?, datetime('now')) ON CONFLICT(teacher_id, date) DO UPDATE SET status = excluded.status, marked_by = excluded.marked_by, marked_at = datetime('now')"
    ).bind(teacherId, date, status, user.id).run();
    const markedRow = await env.DB.prepare("SELECT marked_at FROM staff_attendance WHERE teacher_id = ? AND date = ?").bind(teacherId, date).first();
    return json({ ok: true, teacherId, date, status, markedAt: markedRow?.marked_at || null, marked_at: markedRow?.marked_at || null });
  }

  if (method === "GET" && path === "/api/staff-attendance") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const month = url.searchParams.get("month") || currentMonthInPKT();
    if (!isValidMonth(month)) return err("Month must be YYYY-MM.", 400);
    let rows;
    if (user.role === "admin") {
      rows = await env.DB.prepare(
        "SELECT sa.*, u.name AS teacher_name, mb.name AS marked_by_name FROM staff_attendance sa JOIN users u ON u.id = sa.teacher_id LEFT JOIN users mb ON mb.id = sa.marked_by WHERE substr(sa.date, 1, 7) = ? ORDER BY sa.date ASC, u.name ASC"
      ).bind(month).all();
    } else if (user.role === "teacher") {
      rows = await env.DB.prepare(
        "SELECT sa.*, u.name AS teacher_name, mb.name AS marked_by_name FROM staff_attendance sa JOIN users u ON u.id = sa.teacher_id LEFT JOIN users mb ON mb.id = sa.marked_by WHERE sa.teacher_id = ? AND substr(sa.date, 1, 7) = ? ORDER BY sa.date ASC"
      ).bind(user.id, month).all();
    } else {
      return err("You are not allowed to see staff attendance.", 403);
    }
    return json({ month, staffAttendance: (rows.results || []).map(attendanceRow) });
  }

  if (method === "GET" && seg.length === 6 && seg[0] === "api" && seg[1] === "staff-attendance" && seg[2] === "teacher" && seg[4] === "day") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const teacherId = Number(seg[3]);
    const date = seg[5];
    if (!Number.isInteger(teacherId) || !isValidDate(date)) return err("Valid teacher and date are required.", 400);
    const dayTeacher = await env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(teacherId).first();
    if (!dayTeacher) return err("Teacher not found.", 404);
    if (user.role === "teacher" && teacherId !== user.id) return err("You can only see your own attendance.", 403);
    if (user.role === "parent") return err("You are not allowed to see staff attendance.", 403);
    const row = await env.DB.prepare(
      "SELECT sa.*, u.name AS teacher_name, mb.name AS marked_by_name FROM staff_attendance sa JOIN users u ON u.id = sa.teacher_id LEFT JOIN users mb ON mb.id = sa.marked_by WHERE sa.teacher_id = ? AND sa.date = ?"
    ).bind(teacherId, date).first();
    return json({ teacherId, date, record: attendanceRow(row) });
  }

  if (method === "GET" && seg.length === 4 && seg[0] === "api" && seg[1] === "staff-attendance" && seg[2] === "teacher") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const teacherId = Number(seg[3]);
    if (!Number.isInteger(teacherId)) return err("Teacher not found.", 404);
    const monthTeacher = await env.DB.prepare("SELECT id FROM users WHERE id = ?").bind(teacherId).first();
    if (!monthTeacher) return err("Teacher not found.", 404);
    if (user.role === "teacher" && teacherId !== user.id) return err("You can only see your own attendance.", 403);
    if (user.role === "parent") return err("You are not allowed to see staff attendance.", 403);
    const month = url.searchParams.get("month") || currentMonthInPKT();
    if (!isValidMonth(month)) return err("Month must be YYYY-MM.", 400);
    const rows = await env.DB.prepare(
      "SELECT sa.*, u.name AS teacher_name, mb.name AS marked_by_name FROM staff_attendance sa JOIN users u ON u.id = sa.teacher_id LEFT JOIN users mb ON mb.id = sa.marked_by WHERE sa.teacher_id = ? AND substr(sa.date, 1, 7) = ? ORDER BY sa.date ASC"
    ).bind(teacherId, month).all();
    const counts = { Present: 0, Absent: 0, Late: 0, Leave: 0, total: 0 };
    for (const r of rows.results || []) { counts[r.status] += 1; counts.total += 1; }
    return json({ teacherId, month, staffAttendance: (rows.results || []).map(attendanceRow), counts });
  }

  // ---- Homework ----
  if (method === "POST" && path === "/api/homework") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const classId = Number(body.classId);
    if (!classId || !isNonEmptyString(body.title)) return err("Class and title are required.", 400);
    if (tooLong(body.title, MAX_SHORT_TEXT)) return err("Title is too long.", 400);
    if (tooLong(body.details, MAX_LONG_TEXT)) return err("Details are too long.", 400);
    if (body.dueDate && !isValidDate(body.dueDate)) return err("Due date must be YYYY-MM-DD.", 400);
    if (user.role === "teacher" && !(await teacherClassIds(env, user.id)).includes(classId)) {
      return err("You are not allowed to set homework for this class.", 403);
    }
    const res = await env.DB.prepare(
      "INSERT INTO homework (class_id, teacher_id, title, details, due_date) VALUES (?, ?, ?, ?, ?)"
    ).bind(classId, user.id, body.title.trim(), body.details ? String(body.details) : null, body.dueDate || null).run();
    const row = await env.DB.prepare("SELECT * FROM homework WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ homework: row }, 201);
  }

  if (method === "GET" && path === "/api/homework") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const classId = queryIdParam(url, "classId");
    if (Number.isNaN(classId)) return err("Class must be valid.", 400);
    let rows;
    if (classId) {
      if (!(await canAccessClass(env, user, Number(classId)))) return err("You are not allowed to see this class.", 403);
      rows = await env.DB.prepare("SELECT * FROM homework WHERE class_id = ? ORDER BY created_at DESC").bind(Number(classId)).all();
    } else if (user.role === "teacher") {
      const ids = await teacherClassIds(env, user.id);
      if (!ids.length) return json({ homework: [] });
      const ph = ids.map(() => "?").join(",");
      rows = await env.DB.prepare("SELECT * FROM homework WHERE class_id IN (" + ph + ") ORDER BY created_at DESC").bind(...ids).all();
    } else if (user.role === "parent") {
      const ids = await parentClassIds(env, user.id);
      if (!ids.length) return json({ homework: [] });
      const ph = ids.map(() => "?").join(",");
      rows = await env.DB.prepare("SELECT * FROM homework WHERE class_id IN (" + ph + ") ORDER BY created_at DESC").bind(...ids).all();
    } else {
      rows = await env.DB.prepare("SELECT * FROM homework ORDER BY created_at DESC").all();
    }
    return json({ homework: rows.results || [] });
  }

  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "homework") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    const row = await env.DB.prepare("SELECT * FROM homework WHERE id = ?").bind(id).first();
    if (!row) return err("Homework not found.", 404);
    if (user.role === "teacher" && row.teacher_id !== user.id) return err("You can only delete homework you set.", 403);
    await env.DB.prepare("DELETE FROM homework WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  // ---- Exams, marks, report card ----
  if (method === "POST" && path === "/api/exams") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const classId = Number(body.classId);
    const totalMarks = body.totalMarks ?? body.total_marks;
    if (!classId || !isNonEmptyString(body.title) || typeof totalMarks !== "number" ||
        !Number.isInteger(totalMarks) || totalMarks <= 0 || totalMarks > MAX_TOTAL_MARKS) {
      return err("Class, title and whole-number total marks between 1 and 100000 are required.", 400);
    }
    if (tooLong(body.title, MAX_SHORT_TEXT)) return err("Title is too long.", 400);
    if (body.date && !isValidDate(body.date)) return err("Date must be YYYY-MM-DD.", 400);
    if (user.role === "teacher" && !(await teacherClassIds(env, user.id)).includes(classId)) {
      return err("You are not allowed to create exams for this class.", 403);
    }
    const res = await env.DB.prepare(
      "INSERT INTO exams (class_id, teacher_id, title, total_marks, date) VALUES (?, ?, ?, ?, ?)"
    ).bind(classId, user.id, body.title.trim(), totalMarks, body.date || null).run();
    const row = await env.DB.prepare("SELECT * FROM exams WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ exam: row }, 201);
  }

  if (method === "GET" && path === "/api/exams") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const classId = queryIdParam(url, "classId");
    if (Number.isNaN(classId)) return err("Class must be valid.", 400);
    let rows;
    if (classId) {
      if (!(await canAccessClass(env, user, Number(classId)))) return err("You are not allowed to see this class.", 403);
      rows = await env.DB.prepare("SELECT * FROM exams WHERE class_id = ? ORDER BY date DESC, id DESC").bind(Number(classId)).all();
    } else if (user.role === "teacher") {
      const ids = await teacherClassIds(env, user.id);
      if (!ids.length) return json({ exams: [] });
      const ph = ids.map(() => "?").join(",");
      rows = await env.DB.prepare("SELECT * FROM exams WHERE class_id IN (" + ph + ") ORDER BY date DESC, id DESC").bind(...ids).all();
    } else if (user.role === "parent") {
      const ids = await parentClassIds(env, user.id);
      if (!ids.length) return json({ exams: [] });
      const ph = ids.map(() => "?").join(",");
      rows = await env.DB.prepare("SELECT * FROM exams WHERE class_id IN (" + ph + ") ORDER BY date DESC, id DESC").bind(...ids).all();
    } else {
      rows = await env.DB.prepare("SELECT * FROM exams ORDER BY date DESC, id DESC").all();
    }
    return json({ exams: rows.results || [] });
  }

  // Marks for one exam, so the marks form can prefill what was saved.
  if (method === "GET" && seg.length === 4 && seg[0] === "api" && seg[1] === "exams" && seg[3] === "marks") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const examId = Number(seg[2]);
    const exam = await env.DB.prepare("SELECT * FROM exams WHERE id = ?").bind(examId).first();
    if (!exam) return err("Exam not found.", 404);
    if (!(await canAccessClass(env, user, exam.class_id))) return err("You are not allowed to see this exam.", 403);
    const rows = await env.DB.prepare(
      "SELECT m.student_id, m.marks_obtained AS obtained, s.name AS student_name FROM marks m JOIN students s ON s.id = m.student_id WHERE m.exam_id = ? ORDER BY s.name ASC"
    ).bind(examId).all();
    return json({ exam, marks: rows.results || [] });
  }

  if (method === "POST" && seg.length === 4 && seg[0] === "api" && seg[1] === "exams" && seg[3] === "marks") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const examId = Number(seg[2]);
    const exam = await env.DB.prepare("SELECT * FROM exams WHERE id = ?").bind(examId).first();
    if (!exam) return err("Exam not found.", 404);
    if (user.role === "teacher" && exam.teacher_id !== user.id && !(await teacherClassIds(env, user.id)).includes(exam.class_id)) {
      return err("You are not allowed to enter marks for this exam.", 403);
    }
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const list = Array.isArray(body.marks) ? body.marks : Array.isArray(body.entries) ? body.entries : null;
    if (!list || !list.length) return err("A list of marks is required.", 400);
    for (const e of list) {
      // A null entry used to crash on e.studentId with a 500, and a
      // string like "50" used to be accepted as marks. Marks are real
      // JSON numbers only.
      if (!e || typeof e !== "object") {
        return err("Marks must be a whole number between 0 and the exam total.", 400);
      }
      const studentId = Number(e.studentId ?? e.student_id);
      const obtainedRaw = e.marksObtained ?? e.marks_obtained;
      const obtained = typeof obtainedRaw === "number" ? obtainedRaw : NaN;
      if (!Number.isInteger(studentId) || !Number.isInteger(obtained) || obtained < 0 || obtained > Number(exam.total_marks)) {
        return err("Marks must be a whole number between 0 and the exam total.", 400);
      }
      const student = await env.DB.prepare("SELECT id FROM students WHERE id = ? AND class_id = ?").bind(studentId, exam.class_id).first();
      if (!student) return err("Student " + studentId + " is not in this exam class.", 400);
      await env.DB.prepare(
        "INSERT INTO marks (exam_id, student_id, marks_obtained) VALUES (?, ?, ?) ON CONFLICT(exam_id, student_id) DO UPDATE SET marks_obtained = excluded.marks_obtained"
      ).bind(examId, studentId, obtained).run();
    }
    const rows = await env.DB.prepare("SELECT * FROM marks WHERE exam_id = ? ORDER BY student_id ASC").bind(examId).all();
    return json({ ok: true, examId, marks: rows.results || [] });
  }

  if (method === "GET" && seg.length === 3 && seg[0] === "api" && seg[1] === "report-card") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const studentId = Number(seg[2]);
    if (!Number.isInteger(studentId)) return err("Student not found.", 404);
    if (!(await canAccessStudent(env, user, studentId))) return err("You are not allowed to see this student.", 403);
    const card = await computeReportCard(env, studentId);
    if (!card) return err("Student not found.", 404);
    return json({ reportCard: card, report_card: card });
  }

  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "exams") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const examId = Number(seg[2]);
    const exam = await env.DB.prepare("SELECT * FROM exams WHERE id = ?").bind(examId).first();
    if (!exam) return err("Exam not found.", 404);
    if (user.role === "teacher" && exam.teacher_id !== user.id) return err("You can only delete exams you created.", 403);
    await env.DB.prepare("DELETE FROM marks WHERE exam_id = ?").bind(examId).run();
    await env.DB.prepare("DELETE FROM exams WHERE id = ?").bind(examId).run();
    return json({ ok: true });
  }

  // ---- Diary ----
  if (method === "POST" && path === "/api/diary") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const classId = Number(body.classId);
    const date = body.date || todayInPKT();
    if (!classId || !isNonEmptyString(body.text) || !isValidDate(date)) {
      return err("Class, text and a valid date are required.", 400);
    }
    if (tooLong(body.text, MAX_LONG_TEXT)) return err("Diary text is too long.", 400);
    if (user.role === "teacher" && !(await teacherClassIds(env, user.id)).includes(classId)) {
      return err("You are not allowed to write diary notes for this class.", 403);
    }
    const res = await env.DB.prepare("INSERT INTO diary (class_id, teacher_id, text, date) VALUES (?, ?, ?, ?)")
      .bind(classId, user.id, body.text.trim(), date).run();
    const row = await env.DB.prepare("SELECT * FROM diary WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ diary: row }, 201);
  }

  if (method === "GET" && path === "/api/diary") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const classId = queryIdParam(url, "classId");
    if (Number.isNaN(classId)) return err("Class must be valid.", 400);
    let rows;
    if (classId) {
      if (!(await canAccessClass(env, user, Number(classId)))) return err("You are not allowed to see this class.", 403);
      rows = await env.DB.prepare("SELECT * FROM diary WHERE class_id = ? ORDER BY date DESC, id DESC").bind(Number(classId)).all();
    } else if (user.role === "teacher") {
      const ids = await teacherClassIds(env, user.id);
      if (!ids.length) return json({ diary: [] });
      const ph = ids.map(() => "?").join(",");
      rows = await env.DB.prepare("SELECT * FROM diary WHERE class_id IN (" + ph + ") ORDER BY date DESC, id DESC").bind(...ids).all();
    } else if (user.role === "parent") {
      const ids = await parentClassIds(env, user.id);
      if (!ids.length) return json({ diary: [] });
      const ph = ids.map(() => "?").join(",");
      rows = await env.DB.prepare("SELECT * FROM diary WHERE class_id IN (" + ph + ") ORDER BY date DESC, id DESC").bind(...ids).all();
    } else {
      rows = await env.DB.prepare("SELECT * FROM diary ORDER BY date DESC, id DESC").all();
    }
    return json({ diary: rows.results || [] });
  }

  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "diary") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    const row = await env.DB.prepare("SELECT * FROM diary WHERE id = ?").bind(id).first();
    if (!row) return err("Diary note not found.", 404);
    if (user.role === "teacher" && row.teacher_id !== user.id) return err("You can only delete diary notes you wrote.", 403);
    await env.DB.prepare("DELETE FROM diary WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  // ---- Notices ----
  if (method === "POST" && path === "/api/notices") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    if (!isNonEmptyString(body.title) || !isNonEmptyString(body.body)) return err("Title and body are required.", 400);
    if (tooLong(body.title, MAX_SHORT_TEXT)) return err("Title is too long.", 400);
    if (tooLong(body.body, MAX_LONG_TEXT)) return err("Body is too long.", 400);
    // An unknown scope used to be silently stored as "all", so a
    // teachers-only notice could leak to parents on a typo.
    if (body.scope !== undefined && body.scope !== null &&
        !["all", "teachers", "parents"].includes(body.scope)) {
      return err("Scope must be all, teachers or parents.", 400);
    }
    const scope = ["all", "teachers", "parents"].includes(body.scope) ? body.scope : "all";
    const res = await env.DB.prepare("INSERT INTO notices (author_id, title, body, scope) VALUES (?, ?, ?, ?)")
      .bind(user.id, body.title.trim(), body.body.trim(), scope).run();
    const row = await env.DB.prepare("SELECT * FROM notices WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ notice: row }, 201);
  }

  if (method === "GET" && path === "/api/notices") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    let rows;
    if (user.role === "admin") {
      rows = await env.DB.prepare("SELECT * FROM notices ORDER BY created_at DESC, id DESC").all();
    } else if (user.role === "teacher") {
      rows = await env.DB.prepare("SELECT * FROM notices WHERE scope IN ('all', 'teachers') ORDER BY created_at DESC, id DESC").all();
    } else {
      rows = await env.DB.prepare("SELECT * FROM notices WHERE scope IN ('all', 'parents') ORDER BY created_at DESC, id DESC").all();
    }
    return json({ notices: rows.results || [] });
  }

  // ---- Timetable ----
  if (method === "GET" && path === "/api/timetable/my-day") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const day = weekdayInPKT();
    const rows = await env.DB.prepare(
      "SELECT t.*, c.name AS class_name FROM timetable t JOIN classes c ON c.id = t.class_id WHERE t.teacher_id = ? AND t.day = ? ORDER BY t.start_time ASC"
    ).bind(user.id, day).all();
    return json({ day, date: todayInPKT(), lectures: rows.results || [] });
  }

  if (method === "GET" && seg.length === 4 && seg[0] === "api" && seg[1] === "timetable" && seg[2] === "teacher") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const teacherId = Number(seg[3]);
    if (!Number.isInteger(teacherId)) return err("Teacher not found.", 404);
    // A missing teacher used to answer 200 with an empty week.
    const teacherRow = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'").bind(teacherId).first();
    if (!teacherRow) return err("Teacher not found.", 404);
    if (user.role === "teacher" && teacherId !== user.id) {
      return err("You can only see your own timetable.", 403);
    }
    if (user.role === "parent") {
      const parentIds = await parentClassIds(env, user.id);
      const shared = parentIds.length
        ? await env.DB.prepare(
            "SELECT 1 AS ok FROM timetable WHERE teacher_id = ? AND class_id IN (" + parentIds.map(() => "?").join(",") + ") LIMIT 1"
          ).bind(teacherId, ...parentIds).first()
        : null;
      if (!shared) return err("You are not allowed to see this teacher.", 403);
    }
    const rows = await env.DB.prepare(
      "SELECT t.*, c.name AS class_name FROM timetable t JOIN classes c ON c.id = t.class_id WHERE t.teacher_id = ? ORDER BY t.start_time ASC"
    ).bind(teacherId).all();
    const byDay = {};
    for (const d of DAYS) byDay[d] = [];
    for (const r of rows.results || []) {
      if (byDay[r.day]) byDay[r.day].push(r);
      else byDay[r.day] = [r];
    }
    return json({ teacherId, timetable: rows.results || [], byDay });
  }

  if (method === "GET" && path === "/api/timetable") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const classId = queryIdParam(url, "classId");
    const teacherId = queryIdParam(url, "teacherId");
    if (Number.isNaN(classId) || Number.isNaN(teacherId)) {
      return err("Class and teacher must be valid.", 400);
    }
    // Scope reads by role, like homework/exams/diary: admin sees all,
    // teachers see their own classes, parents see only their child's class.
    let allowedClassIds = null;
    if (user.role === "teacher") allowedClassIds = await teacherClassIds(env, user.id);
    else if (user.role === "parent") allowedClassIds = await parentClassIds(env, user.id);
    const conditions = [];
    const binds = [];
    if (classId) {
      if (allowedClassIds && !allowedClassIds.includes(Number(classId))) {
        return err("You are not allowed to see this class.", 403);
      }
      conditions.push("t.class_id = ?");
      binds.push(Number(classId));
    } else if (allowedClassIds) {
      if (!allowedClassIds.length) return json({ timetable: [] });
      conditions.push("t.class_id IN (" + allowedClassIds.map(() => "?").join(",") + ")");
      binds.push(...allowedClassIds);
    }
    if (teacherId) {
      if (user.role === "teacher" && Number(teacherId) !== user.id) {
        return err("You can only see your own timetable.", 403);
      }
      conditions.push("t.teacher_id = ?");
      binds.push(Number(teacherId));
    }
    const where = conditions.length ? " WHERE " + conditions.join(" AND ") : "";
    const rows = await env.DB.prepare(
      "SELECT t.*, c.name AS class_name, u.name AS teacher_name FROM timetable t JOIN classes c ON c.id = t.class_id JOIN users u ON u.id = t.teacher_id" + where + " ORDER BY t.start_time ASC"
    ).bind(...binds).all();
    return json({ timetable: rows.results || [] });
  }

  if (method === "POST" && path === "/api/timetable") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const classId = Number(body.classId);
    const teacherId = Number(body.teacherId || user.id);
    if (!classId || !teacherId || !isNonEmptyString(body.day) || !isNonEmptyString(body.subject) || !isNonEmptyString(body.startTime) || !isNonEmptyString(body.endTime)) {
      return err("Class, teacher, day, subject, start time and end time are required.", 400);
    }
    if (!DAYS.includes(body.day)) return err("Day must be a weekday name, for example Monday.", 400);
    if (tooLong(body.subject, MAX_SHORT_TEXT)) return err("Subject is too long.", 400);
    // Times were never validated: "25:00", "abc" and an end before the
    // start all used to be stored, and the day view then sorted nonsense.
    if (!isValidTime(body.startTime) || !isValidTime(body.endTime)) {
      return err("Start and end times must be HH:MM, for example 09:00.", 400);
    }
    if (body.endTime <= body.startTime) {
      return err("End time must be after start time.", 400);
    }
    if (user.role === "teacher") {
      if (teacherId !== user.id) return err("You can only add your own lectures.", 403);
      if (!(await teacherClassIds(env, user.id)).includes(classId)) {
        return err("You are not allowed to edit the timetable for this class.", 403);
      }
    }
    const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classId).first();
    if (!cls) return err("Class not found.", 404);
    const teacher = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'").bind(teacherId).first();
    if (!teacher) return err("Teacher not found.", 404);
    const res = await env.DB.prepare(
      "INSERT INTO timetable (class_id, teacher_id, day, subject, start_time, end_time) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(classId, teacherId, body.day, body.subject.trim(), body.startTime, body.endTime).run();
    const row = await env.DB.prepare("SELECT * FROM timetable WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ timetable: row }, 201);
  }

  if ((method === "PUT" || method === "DELETE") && seg.length === 3 && seg[0] === "api" && seg[1] === "timetable") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    const row = await env.DB.prepare("SELECT * FROM timetable WHERE id = ?").bind(id).first();
    if (!row) return err("Timetable entry not found.", 404);
    if (user.role === "teacher" && !(await teacherClassIds(env, user.id)).includes(row.class_id)) {
      return err("You are not allowed to edit the timetable for this class.", 403);
    }
    if (method === "DELETE") {
      await env.DB.prepare("DELETE FROM timetable WHERE id = ?").bind(id).run();
      return json({ ok: true });
    }
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const classId = body.classId ? Number(body.classId) : row.class_id;
    const teacherId = body.teacherId ? Number(body.teacherId) : row.teacher_id;
    const day = body.day || row.day;
    const subject = isNonEmptyString(body.subject) ? body.subject.trim() : row.subject;
    const startTime = body.startTime || row.start_time;
    const endTime = body.endTime || row.end_time;
    if (!DAYS.includes(day)) return err("Day must be a weekday name, for example Monday.", 400);
    // A mistyped id used to crash the update with a 500 (NaN in the
    // bind), and bad times were stored unchecked, same as on create.
    if (!Number.isInteger(classId) || classId <= 0 || !Number.isInteger(teacherId) || teacherId <= 0) {
      return err("Class and teacher must be valid.", 400);
    }
    if (tooLong(subject, MAX_SHORT_TEXT)) return err("Subject is too long.", 400);
    if (!isValidTime(startTime) || !isValidTime(endTime)) {
      return err("Start and end times must be HH:MM, for example 09:00.", 400);
    }
    if (endTime <= startTime) {
      return err("End time must be after start time.", 400);
    }
    const editCls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classId).first();
    if (!editCls) return err("Class not found.", 404);
    const editTeacher = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'").bind(teacherId).first();
    if (!editTeacher) return err("Teacher not found.", 404);
    if (user.role === "teacher" && !(await teacherClassIds(env, user.id)).includes(classId)) {
      return err("You are not allowed to edit the timetable for this class.", 403);
    }
    await env.DB.prepare(
      "UPDATE timetable SET class_id = ?, teacher_id = ?, day = ?, subject = ?, start_time = ?, end_time = ? WHERE id = ?"
    ).bind(classId, teacherId, day, subject, startTime, endTime, id).run();
    const updated = await env.DB.prepare("SELECT * FROM timetable WHERE id = ?").bind(id).first();
    return json({ timetable: updated });
  }

  // ---- Instructions ----
  if (method === "POST" && path === "/api/instructions") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    if (!isNonEmptyString(body.title) || !isNonEmptyString(body.body)) return err("Title and body are required.", 400);
    if (tooLong(body.title, MAX_SHORT_TEXT)) return err("Title is too long.", 400);
    if (tooLong(body.body, MAX_LONG_TEXT)) return err("Body is too long.", 400);
    if (body.dueDate && !isValidDate(body.dueDate)) return err("Due date must be YYYY-MM-DD.", 400);
    // A mistyped target used to become a broadcast to every teacher.
    const targetId = optionalId(body.targetTeacherId);
    if (Number.isNaN(targetId) || (targetId !== null && targetId <= 0)) {
      return err("Teacher must be valid.", 400);
    }
    if (targetId) {
      const teacher = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'").bind(targetId).first();
      if (!teacher) return err("Teacher not found.", 404);
    }
    const res = await env.DB.prepare(
      "INSERT INTO instructions (target_teacher_id, title, body, due_date, created_by) VALUES (?, ?, ?, ?, ?)"
    ).bind(targetId, body.title.trim(), body.body.trim(), body.dueDate || null, user.id).run();
    const row = await env.DB.prepare("SELECT * FROM instructions WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ instruction: row }, 201);
  }

  if (method === "GET" && path === "/api/instructions") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    let rows;
    if (user.role === "admin") {
      rows = await env.DB.prepare(
        "SELECT i.*, u.name AS teacher_name FROM instructions i LEFT JOIN users u ON u.id = i.target_teacher_id ORDER BY i.created_at DESC, i.id DESC"
      ).all();
    } else if (user.role === "teacher") {
      rows = await env.DB.prepare(
        "SELECT i.*, (SELECT COUNT(*) FROM instruction_acks a WHERE a.instruction_id = i.id AND a.teacher_id = ?) AS acknowledged FROM instructions i WHERE i.target_teacher_id IS NULL OR i.target_teacher_id = ? ORDER BY i.created_at DESC, i.id DESC"
      ).bind(user.id, user.id).all();
    } else {
      return json({ instructions: [] });
    }
    return json({ instructions: rows.results || [] });
  }

  // Admin: retract an instruction. Acks for it are cleaned up too.
  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "instructions") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    const row = await env.DB.prepare("SELECT id FROM instructions WHERE id = ?").bind(id).first();
    if (!row) return err("Instruction not found.", 404);
    await env.DB.prepare("DELETE FROM instruction_acks WHERE instruction_id = ?").bind(id).run();
    await env.DB.prepare("DELETE FROM instructions WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  if (method === "POST" && seg.length === 4 && seg[0] === "api" && seg[1] === "instructions" && seg[3] === "ack") {
    const roleErr = requireRole(user, ["teacher"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    const row = await env.DB.prepare("SELECT * FROM instructions WHERE id = ?").bind(id).first();
    if (!row) return err("Instruction not found.", 404);
    if (row.target_teacher_id && row.target_teacher_id !== user.id) {
      return err("This instruction is not for you.", 403);
    }
    await env.DB.prepare("INSERT OR IGNORE INTO instruction_acks (instruction_id, teacher_id) VALUES (?, ?)")
      .bind(id, user.id).run();
    return json({ ok: true, instructionId: id });
  }

  // ---- Messages ----
  if (method === "POST" && path === "/api/messages") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const receiverId = Number(body.receiverId);
    if (!receiverId || !isNonEmptyString(body.body)) return err("Receiver and message text are required.", 400);
    if (tooLong(body.body, MAX_LONG_TEXT)) return err("Message is too long.", 400);
    const receiver = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(receiverId).first();
    if (!receiver) return err("Receiver not found.", 404);
    if (receiver.id === user.id) return err("You cannot message yourself.", 400);
    if (user.role !== "admin") {
      let allowed = false;
      if (user.role === "teacher" && receiver.role === "parent") {
        const classIds = await teacherClassIds(env, user.id);
        const linked = await env.DB.prepare(
          "SELECT s.class_id AS class_id FROM parent_links pl JOIN students s ON s.id = pl.student_id WHERE pl.parent_id = ?"
        ).bind(receiverId).all();
        allowed = (linked.results || []).some((r) => classIds.includes(r.class_id));
      } else if (user.role === "parent" && receiver.role === "teacher") {
        const classIds = await parentClassIds(env, user.id);
        const taught = await teacherClassIds(env, receiverId);
        allowed = classIds.some((c) => taught.includes(c));
      }
      if (!allowed) return err("You can only message the teacher or parent linked to your class or child.", 403);
    }
    const res = await env.DB.prepare("INSERT INTO messages (sender_id, receiver_id, body) VALUES (?, ?, ?)")
      .bind(user.id, receiverId, body.body.trim()).run();
    const row = await env.DB.prepare("SELECT * FROM messages WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ message: row }, 201);
  }

  if (method === "GET" && path === "/api/messages/threads") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const rows = await env.DB.prepare(
      "SELECT m.*, u.name AS other_name, u.role AS other_role, u.phone AS other_phone FROM messages m JOIN users u ON u.id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END WHERE m.sender_id = ? OR m.receiver_id = ? ORDER BY m.created_at DESC, m.id DESC"
    ).bind(user.id, user.id, user.id).all();
    const unreadRows = await env.DB.prepare(
      "SELECT sender_id, COUNT(*) AS n FROM messages WHERE receiver_id = ? AND read_at IS NULL GROUP BY sender_id"
    ).bind(user.id).all();
    const unreadBySender = {};
    let unreadTotal = 0;
    for (const r of unreadRows.results || []) {
      unreadBySender[r.sender_id] = Number(r.n);
      unreadTotal += Number(r.n);
    }
    const seen = new Map();
    for (const r of rows.results || []) {
      const otherId = r.sender_id === user.id ? r.receiver_id : r.sender_id;
      if (!seen.has(otherId)) {
        seen.set(otherId, { userId: otherId, name: r.other_name, role: r.other_role, phone: r.other_phone, lastMessage: r.body, lastAt: r.created_at, lastMessageId: r.id, unreadCount: unreadBySender[otherId] || 0 });
      }
    }
    return json({ threads: [...seen.values()], unreadTotal });
  }

  if (method === "GET" && path === "/api/messages") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const withUserId = Number(url.searchParams.get("withUserId"));
    if (!withUserId) return err("withUserId is required.", 400);
    const rows = await env.DB.prepare(
      "SELECT * FROM messages WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?) ORDER BY created_at ASC, id ASC"
    ).bind(user.id, withUserId, withUserId, user.id).all();
    await env.DB.prepare("UPDATE messages SET read_at = datetime('now') WHERE receiver_id = ? AND sender_id = ? AND read_at IS NULL")
      .bind(user.id, withUserId).run();
    return json({ messages: rows.results || [], withUserId });
  }

  // ---- v4: admin deletes ----
  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "attendance") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    const row = await env.DB.prepare("SELECT id FROM attendance WHERE id = ?").bind(id).first();
    if (!row) return err("Attendance record not found.", 404);
    await env.DB.prepare("DELETE FROM attendance WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "staff-attendance") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    const row = await env.DB.prepare("SELECT id FROM staff_attendance WHERE id = ?").bind(id).first();
    if (!row) return err("Staff attendance record not found.", 404);
    await env.DB.prepare("DELETE FROM staff_attendance WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "messages") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    const row = await env.DB.prepare("SELECT id FROM messages WHERE id = ?").bind(id).first();
    if (!row) return err("Message not found.", 404);
    await env.DB.prepare("DELETE FROM messages WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "notices") {
    const roleErr = requireRole(user, ["admin", "teacher"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    const row = await env.DB.prepare("SELECT id, author_id FROM notices WHERE id = ?").bind(id).first();
    if (!row) return err("Notice not found.", 404);
    // A teacher may only delete a notice they wrote themselves.
    if (user.role === "teacher" && row.author_id !== user.id) return err("You can only delete your own notices.", 403);
    await env.DB.prepare("DELETE FROM notices WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  // ---- v4: courses and syllabus topics ----
  if (method === "POST" && path === "/api/courses") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const classId = Number(body.classId ?? body.class_id);
    const teacherId = optionalId(body.teacherId ?? body.teacher_id);
    if (!isNonEmptyString(body.name) || !isNonEmptyString(body.subject) || !classId) {
      return err("Name, subject and class are required.", 400);
    }
    if (Number.isNaN(teacherId) || (teacherId !== null && teacherId <= 0)) {
      return err("Teacher must be valid.", 400);
    }
    if (tooLong(body.name, MAX_SHORT_TEXT) || tooLong(body.subject, MAX_SHORT_TEXT)) {
      return err("Name or subject is too long.", 400);
    }
    if (tooLong(body.description, MAX_LONG_TEXT)) return err("Description is too long.", 400);
    const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classId).first();
    if (!cls) return err("Class not found.", 404);
    if (teacherId) {
      const teacher = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'").bind(teacherId).first();
      if (!teacher) return err("Teacher not found.", 404);
    }
    const res = await env.DB.prepare(
      "INSERT INTO courses (name, subject, class_id, teacher_id, description, created_by) VALUES (?, ?, ?, ?, ?, ?)"
    ).bind(body.name.trim(), body.subject.trim(), classId, teacherId, body.description ? String(body.description) : null, user.id).run();
    const row = await fetchCourse(env, res.meta.last_row_id);
    return json({ course: await courseJson(env, row) }, 201);
  }

  if (method === "GET" && path === "/api/courses") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    if (user.role === "parent") return err("You are not allowed to see courses.", 403);
    let rows;
    if (user.role === "admin") {
      rows = await env.DB.prepare(
        "SELECT c.*, cl.name AS class_name, u.name AS teacher_name FROM courses c JOIN classes cl ON cl.id = c.class_id LEFT JOIN users u ON u.id = c.teacher_id ORDER BY c.name ASC"
      ).all();
    } else {
      const classIds = await teacherClassIds(env, user.id);
      if (!classIds.length) {
        rows = await env.DB.prepare(
          "SELECT c.*, cl.name AS class_name, u.name AS teacher_name FROM courses c JOIN classes cl ON cl.id = c.class_id LEFT JOIN users u ON u.id = c.teacher_id WHERE c.teacher_id = ? ORDER BY c.name ASC"
        ).bind(user.id).all();
      } else {
        const ph = classIds.map(() => "?").join(",");
        rows = await env.DB.prepare(
          "SELECT c.*, cl.name AS class_name, u.name AS teacher_name FROM courses c JOIN classes cl ON cl.id = c.class_id LEFT JOIN users u ON u.id = c.teacher_id WHERE c.teacher_id = ? OR c.class_id IN (" + ph + ") ORDER BY c.name ASC"
        ).bind(user.id, ...classIds).all();
      }
    }
    const courses = [];
    for (const r of rows.results || []) courses.push(await courseJson(env, r));
    return json({ courses });
  }

  if (method === "GET" && seg.length === 3 && seg[0] === "api" && seg[1] === "courses") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    if (user.role === "parent") return err("You are not allowed to see courses.", 403);
    const courseId = Number(seg[2]);
    if (!Number.isInteger(courseId)) return err("Course not found.", 404);
    const row = await fetchCourse(env, courseId);
    if (!row) return err("Course not found.", 404);
    if (user.role === "teacher") {
      const classIds = await teacherClassIds(env, user.id);
      if (row.teacher_id !== user.id && !classIds.includes(row.class_id)) {
        return err("You are not allowed to see this course.", 403);
      }
    }
    return json({ course: await courseJson(env, row) });
  }

  if (method === "PUT" && seg.length === 3 && seg[0] === "api" && seg[1] === "courses") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const courseId = Number(seg[2]);
    if (!Number.isInteger(courseId)) return err("Course not found.", 404);
    const row = await env.DB.prepare("SELECT * FROM courses WHERE id = ?").bind(courseId).first();
    if (!row) return err("Course not found.", 404);
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const name = isNonEmptyString(body.name) ? body.name.trim() : row.name;
    const subject = isNonEmptyString(body.subject) ? body.subject.trim() : row.subject;
    const classId = (body.classId ?? body.class_id) ? Number(body.classId ?? body.class_id) : row.class_id;
    const teacherIdRaw = body.teacherId ?? body.teacher_id;
    const teacherId = teacherIdRaw === undefined || teacherIdRaw === null || teacherIdRaw === ""
      ? row.teacher_id : optionalId(teacherIdRaw);
    const description = body.description !== undefined ? (body.description ? String(body.description) : null) : row.description;
    if (!Number.isInteger(classId) || classId <= 0) return err("Class not found.", 404);
    if (Number.isNaN(teacherId) || (teacherId !== null && teacherId <= 0)) {
      return err("Teacher must be valid.", 400);
    }
    if (tooLong(body.name, MAX_SHORT_TEXT) || tooLong(body.subject, MAX_SHORT_TEXT)) {
      return err("Name or subject is too long.", 400);
    }
    if (tooLong(body.description, MAX_LONG_TEXT)) return err("Description is too long.", 400);
    const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classId).first();
    if (!cls) return err("Class not found.", 404);
    if (teacherId) {
      const teacher = await env.DB.prepare("SELECT id FROM users WHERE id = ? AND role = 'teacher'").bind(teacherId).first();
      if (!teacher) return err("Teacher not found.", 404);
    }
    await env.DB.prepare("UPDATE courses SET name = ?, subject = ?, class_id = ?, teacher_id = ?, description = ? WHERE id = ?")
      .bind(name, subject, classId, teacherId, description, courseId).run();
    const updated = await fetchCourse(env, courseId);
    return json({ course: await courseJson(env, updated) });
  }

  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "courses") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const courseId = Number(seg[2]);
    if (!Number.isInteger(courseId)) return err("Course not found.", 404);
    const row = await env.DB.prepare("SELECT id FROM courses WHERE id = ?").bind(courseId).first();
    if (!row) return err("Course not found.", 404);
    await env.DB.prepare("DELETE FROM syllabus_topics WHERE course_id = ?").bind(courseId).run();
    await env.DB.prepare("DELETE FROM courses WHERE id = ?").bind(courseId).run();
    return json({ ok: true });
  }

  if (method === "POST" && seg.length === 4 && seg[0] === "api" && seg[1] === "courses" && seg[3] === "topics") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const courseId = Number(seg[2]);
    if (!Number.isInteger(courseId)) return err("Course not found.", 404);
    const course = await env.DB.prepare("SELECT id FROM courses WHERE id = ?").bind(courseId).first();
    if (!course) return err("Course not found.", 404);
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    if (!isNonEmptyString(body.title)) return err("Topic title is required.", 400);
    if (tooLong(body.title, MAX_SHORT_TEXT)) return err("Topic title is too long.", 400);
    if (tooLong(body.details, MAX_LONG_TEXT)) return err("Topic details are too long.", 400);
    const maxRow = await env.DB.prepare("SELECT MAX(position) AS m FROM syllabus_topics WHERE course_id = ?").bind(courseId).first();
    const position = (maxRow?.m === null || maxRow?.m === undefined) ? 0 : Number(maxRow.m) + 1;
    const res = await env.DB.prepare("INSERT INTO syllabus_topics (course_id, position, title, details) VALUES (?, ?, ?, ?)")
      .bind(courseId, position, body.title.trim(), body.details ? String(body.details) : null).run();
    const topic = await env.DB.prepare("SELECT * FROM syllabus_topics WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ topic: { id: topic.id, courseId: topic.course_id, course_id: topic.course_id, position: topic.position, title: topic.title, details: topic.details || null } }, 201);
  }

  if (method === "DELETE" && seg.length === 5 && seg[0] === "api" && seg[1] === "courses" && seg[3] === "topics") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const courseId = Number(seg[2]);
    const topicId = Number(seg[4]);
    if (!Number.isInteger(courseId) || !Number.isInteger(topicId)) return err("Topic not found.", 404);
    const topic = await env.DB.prepare("SELECT id FROM syllabus_topics WHERE id = ? AND course_id = ?").bind(topicId, courseId).first();
    if (!topic) return err("Topic not found.", 404);
    await env.DB.prepare("DELETE FROM syllabus_topics WHERE id = ?").bind(topicId).run();
    return json({ ok: true });
  }

  // ---- v4: teaching logs ----
  if (method === "POST" && path === "/api/teaching-logs") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const classId = Number(body.classId ?? body.class_id);
    const courseId = optionalId(body.courseId ?? body.course_id);
    const date = body.date || todayInPKT();
    if (!classId || !isValidDate(date) || !isNonEmptyString(body.subject)) {
      return err("Class, a valid date and subject are required.", 400);
    }
    if (Number.isNaN(courseId) || (courseId !== null && courseId <= 0)) {
      return err("Course must be valid.", 400);
    }
    if (tooLong(body.subject, MAX_SHORT_TEXT) || tooLong(body.topic, MAX_SHORT_TEXT)) {
      return err("Subject or topic is too long.", 400);
    }
    if (tooLong(body.notes, MAX_LONG_TEXT)) return err("Notes are too long.", 400);
    const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classId).first();
    if (!cls) return err("Class not found.", 404);
    if (user.role === "teacher" && !(await teacherClassIds(env, user.id)).includes(classId)) {
      return err("You are not allowed to log teaching for this class.", 403);
    }
    if (courseId) {
      const course = await env.DB.prepare("SELECT * FROM courses WHERE id = ?").bind(courseId).first();
      if (!course) return err("Course not found.", 404);
      if (course.class_id !== classId) return err("This course does not belong to this class.", 400);
    }
    const res = await env.DB.prepare(
      "INSERT INTO teaching_logs (teacher_id, class_id, course_id, date, subject, topic, notes) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(user.id, classId, courseId, date, body.subject.trim(), body.topic ? String(body.topic) : null, body.notes ? String(body.notes) : null).run();
    const row = await env.DB.prepare("SELECT * FROM teaching_logs WHERE id = ?").bind(res.meta.last_row_id).first();
    return json({ teachingLog: teachingLogRow(row), teaching_log: teachingLogRow(row) }, 201);
  }

  if (method === "GET" && path === "/api/teaching-logs") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    if (user.role === "parent") return err("You are not allowed to see teaching logs.", 403);
    const teacherIdParam = queryIdParam(url, "teacherId");
    const classIdParam = queryIdParam(url, "classId");
    if (Number.isNaN(teacherIdParam) || Number.isNaN(classIdParam)) {
      return err("Teacher and class must be valid.", 400);
    }
    const dateParam = url.searchParams.get("date");
    if (dateParam && !isValidDate(dateParam)) return err("Date must be YYYY-MM-DD.", 400);
    let rows;
    if (user.role === "teacher") {
      if (teacherIdParam && Number(teacherIdParam) !== user.id) {
        return err("You can only see your own teaching logs.", 403);
      }
      if (classIdParam && !(await teacherClassIds(env, user.id)).includes(Number(classIdParam))) {
        return err("You are not allowed to see this class.", 403);
      }
      let sql = "SELECT * FROM teaching_logs WHERE teacher_id = ?";
      const binds = [user.id];
      if (classIdParam) { sql += " AND class_id = ?"; binds.push(Number(classIdParam)); }
      if (dateParam) { sql += " AND date = ?"; binds.push(dateParam); }
      sql += " ORDER BY date DESC, id DESC";
      rows = await env.DB.prepare(sql).bind(...binds).all();
    } else {
      let sql = "SELECT * FROM teaching_logs WHERE 1 = 1";
      const binds = [];
      if (teacherIdParam) { sql += " AND teacher_id = ?"; binds.push(Number(teacherIdParam)); }
      if (classIdParam) { sql += " AND class_id = ?"; binds.push(Number(classIdParam)); }
      if (dateParam) { sql += " AND date = ?"; binds.push(dateParam); }
      sql += " ORDER BY date DESC, id DESC";
      rows = await env.DB.prepare(sql).bind(...binds).all();
    }
    const logs = (rows.results || []).map(teachingLogRow);
    return json({ teachingLogs: logs, teaching_logs: logs });
  }

  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "teaching-logs") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    if (!Number.isInteger(id)) return err("Teaching log not found.", 404);
    const row = await env.DB.prepare("SELECT * FROM teaching_logs WHERE id = ?").bind(id).first();
    if (!row) return err("Teaching log not found.", 404);
    if (user.role === "teacher" && row.teacher_id !== user.id) return err("You can only delete your own teaching logs.", 403);
    await env.DB.prepare("DELETE FROM teaching_logs WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  // ---- v4: notes files (R2) ----
  if (method === "POST" && path === "/api/notes-files/upload") {
    const roleErr = requireRole(user, ["teacher"]);
    if (roleErr) return roleErr;
    if (!env.FILES) return err("File storage is not configured.", 500);
    let form;
    try {
      form = await request.formData();
    } catch {
      return err("Upload must be multipart form data with a file.", 400);
    }
    const file = form.get("file");
    if (!file || typeof file.arrayBuffer !== "function" || !file.name) {
      return err("A file is required.", 400);
    }
    if (file.size > NOTES_MAX_BYTES) return err("File is too large. Maximum size is 10 MB.", 413);
    if (file.size <= 0) return err("The uploaded file is empty.", 400);
    const ext = String(file.name).split(".").pop().toLowerCase();
    if (!NOTES_ALLOWED_EXTS[ext]) {
      return err("Only pdf, png, jpg, jpeg, webp, doc and docx files are allowed.", 400);
    }
    const mime = NOTES_ALLOWED_EXTS[ext];
    const title = form.get("title") ? String(form.get("title")).trim() : "";
    const classIdRaw = form.get("classId");
    const courseIdRaw = form.get("courseId");
    const classId = classIdRaw ? Number(classIdRaw) : null;
    const courseId = courseIdRaw ? Number(courseIdRaw) : null;
    if (!classId) return err("A class is required.", 400);
    if (classId) {
      const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classId).first();
      if (!cls) return err("Class not found.", 404);
      if (!(await teacherClassIds(env, user.id)).includes(classId)) {
        return err("You are not allowed to upload notes for this class.", 403);
      }
    }
    if (courseId) {
      const course = await env.DB.prepare("SELECT * FROM courses WHERE id = ?").bind(courseId).first();
      if (!course) return err("Course not found.", 404);
      if (classId && course.class_id !== classId) return err("This course does not belong to this class.", 400);
    }
    const filename = sanitizeFilename(file.name);
    const r2Key = "notes/" + user.id + "/" + Date.now() + "-" + filename;
    const bytes = await file.arrayBuffer();
    try {
      await env.FILES.put(r2Key, bytes, { httpMetadata: { contentType: mime } });
    } catch {
      return err("Could not save the file. Please try again.", 500);
    }
    let res;
    try {
      res = await env.DB.prepare(
        "INSERT INTO notes_files (teacher_id, class_id, course_id, title, filename, r2_key, mime, size) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(user.id, classId, courseId, title || filename, filename, r2Key, mime, file.size).run();
    } catch {
      try { await env.FILES.delete(r2Key); } catch { /* best effort cleanup */ }
      return err("Could not save the file record. Please try again.", 500);
    }
    const row = await env.DB.prepare("SELECT * FROM notes_files WHERE id = ?").bind(res.meta.last_row_id).first();
    const pub = notesFileRow(row);
    return json({ file: { id: pub.id, title: pub.title, filename: pub.filename, mime: pub.mime, size: pub.size, createdAt: pub.createdAt, created_at: pub.created_at, classId: pub.classId, class_id: pub.class_id, courseId: pub.courseId, course_id: pub.course_id } }, 201);
  }

  if (method === "GET" && path === "/api/notes-files") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    if (user.role === "parent") return err("You are not allowed to see notes files.", 403);
    const teacherIdParam = queryIdParam(url, "teacherId");
    const classIdParam = queryIdParam(url, "classId");
    if (Number.isNaN(teacherIdParam) || Number.isNaN(classIdParam)) {
      return err("Teacher and class must be valid.", 400);
    }
    let rows;
    if (user.role === "teacher") {
      if (teacherIdParam && Number(teacherIdParam) !== user.id) {
        return err("You can only see your own notes files.", 403);
      }
      if (classIdParam && !(await teacherClassIds(env, user.id)).includes(Number(classIdParam))) {
        return err("You are not allowed to see this class.", 403);
      }
      let sql = "SELECT * FROM notes_files WHERE teacher_id = ?";
      const binds = [user.id];
      if (classIdParam) { sql += " AND class_id = ?"; binds.push(Number(classIdParam)); }
      sql += " ORDER BY created_at DESC, id DESC";
      rows = await env.DB.prepare(sql).bind(...binds).all();
    } else {
      let sql = "SELECT * FROM notes_files WHERE 1 = 1";
      const binds = [];
      if (teacherIdParam) { sql += " AND teacher_id = ?"; binds.push(Number(teacherIdParam)); }
      if (classIdParam) { sql += " AND class_id = ?"; binds.push(Number(classIdParam)); }
      sql += " ORDER BY created_at DESC, id DESC";
      rows = await env.DB.prepare(sql).bind(...binds).all();
    }
    const files = (rows.results || []).map(notesFileRow);
    return json({ files });
  }

  if (method === "GET" && seg.length === 4 && seg[0] === "api" && seg[1] === "notes-files" && seg[3] === "download") {
    const authErr = requireAuth(user);
    if (authErr) return authErr;
    const id = Number(seg[2]);
    if (!Number.isInteger(id)) return err("File not found.", 404);
    const row = await env.DB.prepare("SELECT * FROM notes_files WHERE id = ?").bind(id).first();
    if (!row) return err("File not found.", 404);
    if (user.role === "teacher" && row.teacher_id !== user.id) return err("You can only download your own notes files.", 403);
    if (user.role === "parent") return err("You are not allowed to download notes files.", 403);
    if (!env.FILES) return err("File storage is not configured.", 500);
    const obj = await env.FILES.get(row.r2_key);
    if (!obj) return err("File not found in storage.", 404);
    const safeName = String(row.filename).replace(/["\r\n]/g, "_");
    return new Response(obj.body, {
      status: 200,
      headers: {
        "Content-Type": obj.httpMetadata?.contentType || row.mime || "application/octet-stream",
        "Content-Disposition": 'attachment; filename="' + safeName + '"',
        ...CORS_HEADERS,
      },
    });
  }

  if (method === "DELETE" && seg.length === 3 && seg[0] === "api" && seg[1] === "notes-files") {
    const roleErr = requireRole(user, ["teacher", "admin"]);
    if (roleErr) return roleErr;
    const id = Number(seg[2]);
    if (!Number.isInteger(id)) return err("File not found.", 404);
    const row = await env.DB.prepare("SELECT * FROM notes_files WHERE id = ?").bind(id).first();
    if (!row) return err("File not found.", 404);
    if (user.role === "teacher" && row.teacher_id !== user.id) return err("You can only delete your own notes files.", 403);
    if (env.FILES) {
      try { await env.FILES.delete(row.r2_key); } catch { /* keep deleting the record */ }
    }
    await env.DB.prepare("DELETE FROM notes_files WHERE id = ?").bind(id).run();
    return json({ ok: true });
  }

  // ---- Backup (admin only) ----
  if (method === "GET" && path === "/api/admin/backup") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const tables = ["users", "access_requests", "classes", "students", "teacher_classes", "parent_links", "attendance", "staff_attendance", "homework", "exams", "marks", "diary", "notices", "timetable", "instructions", "instruction_acks", "messages", "sessions", "courses", "syllabus_topics", "teaching_logs", "notes_files", "fee_settings", "fee_records", "admissions"];
    const dump = { school: SCHOOL, exported_at: new Date().toISOString() };
    for (const t of tables) {
      const rows = await env.DB.prepare("SELECT * FROM " + t).all();
      if (t === "users") {
        dump[t] = (rows.results || []).map((r) => {
          const copy = { ...r };
          delete copy.password_hash;
          delete copy.salt;
          return copy;
        });
      } else if (t === "sessions" || t === "access_requests") {
        dump[t] = (rows.results || []).map((r) => {
          const copy = { ...r };
          delete copy.password_hash;
          delete copy.salt;
          return copy;
        });
      } else {
        dump[t] = rows.results || [];
      }
    }
    return json(dump);
  }

  if (method === "GET" && seg.length === 4 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "backup") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const file = seg[3];
    if (!file.endsWith(".csv")) return err("Register not found.", 404);
    const register = file.slice(0, -4);
    const allowed = ["users", "students", "attendance", "staff_attendance", "homework", "exams", "marks", "diary", "notices", "timetable", "courses", "syllabus_topics", "teaching_logs", "notes_files", "fee_settings", "fee_records", "admissions"];
    if (!allowed.includes(register)) return err("Register not found.", 404);
    let rows;
    if (register === "users") {
      rows = await env.DB.prepare("SELECT id, name, phone, role, status, created_at FROM users ORDER BY id ASC").all();
    } else if (register === "students") {
      rows = await env.DB.prepare("SELECT s.id, s.name, s.class_id, c.name AS class_name, s.created_at FROM students s JOIN classes c ON c.id = s.class_id ORDER BY s.id ASC").all();
    } else {
      rows = await env.DB.prepare("SELECT * FROM " + register + " ORDER BY id ASC").all();
    }
    const list = rows.results || [];
    if (!list.length) return textResponse("", 200);
    return textResponse(toCsv(list), 200);
  }

  // ---- Automated daily snapshots (admin only) ----
  // Stored in the backups table by the daily cron and by a manual run.
  // A restore replaces table contents from a snapshot. sessions is
  // never restored, so nobody is logged out by a restore, and the
  // backups table itself is never wiped by a restore.
  if (method === "GET" && path === "/api/admin/backups") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const rows = await env.DB.prepare("SELECT id, created_at, tables_json FROM backups ORDER BY id DESC").all();
    const backups = (rows.results || []).map((r) => {
      let tables = {};
      try { tables = JSON.parse(r.tables_json || "{}"); } catch { tables = {}; }
      return backupSummary(r.id, r.created_at, tables);
    });
    return json({ backups });
  }

  if (method === "POST" && path === "/api/admin/backups/run") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const backup = await createSnapshot(env);
    return json({ backup }, 201);
  }

  if (method === "POST" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "backups" && seg[4] === "restore") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const id = Number(seg[3]);
    if (!Number.isInteger(id)) return err("Snapshot not found.", 404);
    const snapshot = await env.DB.prepare("SELECT * FROM backups WHERE id = ?").bind(id).first();
    if (!snapshot) return err("Snapshot not found.", 404);
    const restored = await restoreSnapshot(env, snapshot);
    return json({ ok: true, restored });
  }

  // ---- Google Drive one-click backup (admin only) ----
  // The list endpoint never errors for the not-connected state: it
  // returns an empty list with connected false, so the Records tab
  // shows a calm note instead of a raw error.
  if (method === "GET" && path === "/api/admin/drive/status") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    return json({ connected: driveConfigured(env) });
  }

  if (method === "GET" && path === "/api/admin/drive/backups") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    if (!driveConfigured(env)) return json({ files: [], connected: false });
    try {
      const files = await driveListBackups(env);
      return json({ files, connected: true });
    } catch (e) {
      return driveErrResponse(e);
    }
  }

  if (method === "POST" && path === "/api/admin/drive/backup") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    if (!driveConfigured(env)) return err(DRIVE_NOT_CONNECTED, 503);
    try {
      const file = await driveUploadBackup(env);
      return json({ file });
    } catch (e) {
      return driveErrResponse(e);
    }
  }

  if (method === "POST" && path === "/api/admin/drive/restore") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    if (!driveConfigured(env)) return err(DRIVE_NOT_CONNECTED, 503);
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const fileId = body.fileId;
    if (!isNonEmptyString(fileId) || !/^[A-Za-z0-9_-]{1,200}$/.test(fileId.trim())) {
      return err("Choose a Drive backup file to restore.", 400);
    }
    try {
      const restored = await driveRestoreBackup(env, fileId.trim());
      return json({ ok: true, restored });
    } catch (e) {
      return driveErrResponse(e);
    }
  }

  // ---- Fees: admin settings, report, payments, export ----
  if (method === "GET" && path === "/api/admin/fees/settings") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const rows = await env.DB.prepare(
      "SELECT fs.*, c.name AS class_name FROM fee_settings fs JOIN classes c ON c.id = fs.class_id ORDER BY c.name ASC"
    ).all();
    return json({ settings: (rows.results || []).map(feeSettingRow) });
  }

  if (method === "PUT" && path === "/api/admin/fees/settings") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const classId = Number(body.classId);
    const amount = body.amount;
    const periodLabel = body.periodLabel ? String(body.periodLabel).trim() : "Monthly";
    if (!Number.isInteger(classId) || classId <= 0) return err("A class is required.", 400);
    if (!isSafeMoney(amount)) return err("Amount must be a whole number of rupees between 1 and 10000000.", 400);
    if (!isNonEmptyString(periodLabel)) return err("Period label is required.", 400);
    if (tooLong(periodLabel, MAX_SHORT_TEXT)) return err("Period label is too long.", 400);
    const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classId).first();
    if (!cls) return err("Class not found.", 404);
    await env.DB.prepare(
      "INSERT INTO fee_settings (class_id, amount, period_label, updated_by, updated_at) VALUES (?, ?, ?, ?, datetime('now')) ON CONFLICT(class_id) DO UPDATE SET amount = excluded.amount, period_label = excluded.period_label, updated_by = excluded.updated_by, updated_at = datetime('now')"
    ).bind(classId, amount, periodLabel, user.id).run();
    const setting = await fetchFeeSetting(env, classId);
    return json({ setting: feeSettingRow(setting) });
  }

  // Admin: remove a fee setting (and its payment records) for a class.
  if (method === "DELETE" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "fees" && seg[3] === "settings") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const classId = Number(seg[4]);
    if (!Number.isInteger(classId) || classId <= 0) return err("A class is required.", 400);
    const setting = await fetchFeeSetting(env, classId);
    if (!setting) return err("No fee is set for this class.", 404);
    // fee_records has no class_id column; it links through the student.
    await env.DB.prepare("DELETE FROM fee_records WHERE student_id IN (SELECT id FROM students WHERE class_id = ?)").bind(classId).run();
    await env.DB.prepare("DELETE FROM fee_settings WHERE class_id = ?").bind(classId).run();
    return json({ ok: true });
  }

  if (method === "GET" && path === "/api/admin/fees/report") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const period = url.searchParams.get("period") || currentMonthInPKT();
    if (!isValidMonth(period)) return err("Period must be YYYY-MM.", 400);
    const classIdParam = url.searchParams.get("classId");
    const classId = classIdParam ? Number(classIdParam) : null;
    if (classIdParam && (!Number.isInteger(classId) || classId <= 0)) return err("Class not found.", 404);
    if (classId) {
      const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classId).first();
      if (!cls) return err("Class not found.", 404);
    }
    const studentRows = classId
      ? await env.DB.prepare("SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.class_id = ? ORDER BY c.name ASC, s.name ASC").bind(classId).all()
      : await env.DB.prepare("SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id ORDER BY c.name ASC, s.name ASC").all();
    const rows = await feeRowsForStudents(env, studentRows.results || [], period);
    const totals = {
      due: 0, collected: 0, pending: 0, students: rows.length,
      paidCount: 0, partialCount: 0, unpaidCount: 0,
    };
    for (const r of rows) {
      totals.due += r.due;
      totals.collected += r.paid;
      if (!r.feeSet) continue;
      if (r.status === "paid") totals.paidCount += 1;
      else if (r.status === "partial") totals.partialCount += 1;
      else totals.unpaidCount += 1;
    }
    totals.pending = totals.due - totals.collected;
    return json({ period, totals, rows });
  }

  if (method === "POST" && path === "/api/admin/fees/payments") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const studentId = Number(body.studentId);
    const period = body.period ? String(body.period).trim() : currentMonthInPKT();
    const amountPaid = body.amountPaid;
    const method = body.method ? String(body.method).trim() : "";
    if (!Number.isInteger(studentId) || studentId <= 0) return err("A student is required.", 400);
    if (!isValidMonth(period)) return err("Period must be YYYY-MM.", 400);
    if (!isSafeMoney(amountPaid)) return err("Amount paid must be a whole number of rupees between 1 and 10000000.", 400);
    if (!["cash", "bank", "online", "other"].includes(method)) return err("Method must be cash, bank, online or other.", 400);
    const student = await env.DB.prepare("SELECT * FROM students WHERE id = ?").bind(studentId).first();
    if (!student) return err("Student not found.", 404);
    const setting = await fetchFeeSetting(env, student.class_id);
    const existing = await env.DB.prepare("SELECT * FROM fee_records WHERE student_id = ? AND period_key = ?").bind(studentId, period).first();
    const due = setting ? Number(setting.amount) : existing ? Number(existing.amount_due) : null;
    if (due === null) return err("Fee not set for this class", 400);
    const totalPaid = (existing ? Number(existing.amount_paid) : 0) + amountPaid;
    if (totalPaid > due) return err("Payment is more than the amount due.", 400);
    const status = feeStatusFor(totalPaid, due);
    const receiptNo = body.receiptNo ? String(body.receiptNo).trim() : null;
    const note = body.note ? String(body.note).trim() : null;
    await env.DB.prepare(
      "INSERT INTO fee_records (student_id, period_key, amount_due, amount_paid, status, paid_at, method, receipt_no, note, recorded_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'), ?, ?, ?, ?, datetime('now'), datetime('now')) ON CONFLICT(student_id, period_key) DO UPDATE SET amount_due = excluded.amount_due, amount_paid = fee_records.amount_paid + excluded.amount_paid, status = excluded.status, paid_at = excluded.paid_at, method = excluded.method, receipt_no = excluded.receipt_no, note = excluded.note, recorded_by = excluded.recorded_by, updated_at = datetime('now')"
    ).bind(studentId, period, due, amountPaid, status, method, receiptNo, note, user.id).run();
    const record = await env.DB.prepare("SELECT * FROM fee_records WHERE student_id = ? AND period_key = ?").bind(studentId, period).first();
    return json({ record: feeRecordRow(record) }, 201);
  }

  if (method === "PUT" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "fees" && seg[3] === "records") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const recordId = Number(seg[4]);
    if (!Number.isInteger(recordId)) return err("Fee record not found.", 404);
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const record = await env.DB.prepare("SELECT * FROM fee_records WHERE id = ?").bind(recordId).first();
    if (!record) return err("Fee record not found.", 404);
    const amountPaid = body.amountPaid === undefined ? Number(record.amount_paid) : body.amountPaid;
    if (typeof amountPaid !== "number" || !Number.isInteger(amountPaid) || amountPaid < 0) return err("Amount paid must be a whole number of rupees, 0 or more.", 400);
    const editStudent = await env.DB.prepare("SELECT class_id FROM students WHERE id = ?").bind(record.student_id).first();
    const editSetting = editStudent ? await fetchFeeSetting(env, editStudent.class_id) : null;
    const editDue = editSetting ? Number(editSetting.amount) : Number(record.amount_due);
    if (body.amountPaid !== undefined && amountPaid > editDue) return err("Payment is more than the amount due.", 400);
    const method = body.method === undefined ? record.method : (body.method ? String(body.method).trim() : null);
    if (method !== null && !["cash", "bank", "online", "other"].includes(method)) return err("Method must be cash, bank, online or other.", 400);
    const receiptNo = body.receiptNo === undefined ? record.receipt_no : (body.receiptNo ? String(body.receiptNo).trim() : null);
    const note = body.note === undefined ? record.note : (body.note ? String(body.note).trim() : null);
    const status = feeStatusFor(amountPaid, editDue);
    await env.DB.prepare(
      "UPDATE fee_records SET amount_due = ?, amount_paid = ?, status = ?, paid_at = CASE WHEN ? > 0 THEN COALESCE(paid_at, datetime('now')) ELSE NULL END, method = ?, receipt_no = ?, note = ?, recorded_by = ?, updated_at = datetime('now') WHERE id = ?"
    ).bind(editDue, amountPaid, status, amountPaid, method, receiptNo, note, user.id, recordId).run();
    const updated = await env.DB.prepare("SELECT * FROM fee_records WHERE id = ?").bind(recordId).first();
    return json({ record: feeRecordRow(updated) });
  }

  if (method === "DELETE" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "fees" && seg[3] === "records") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const recordId = Number(seg[4]);
    if (!Number.isInteger(recordId)) return err("Fee record not found.", 404);
    const record = await env.DB.prepare("SELECT id FROM fee_records WHERE id = ?").bind(recordId).first();
    if (!record) return err("Fee record not found.", 404);
    await env.DB.prepare("DELETE FROM fee_records WHERE id = ?").bind(recordId).run();
    return json({ ok: true });
  }

  if (method === "GET" && path === "/api/admin/fees/export") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const period = url.searchParams.get("period") || currentMonthInPKT();
    if (!isValidMonth(period)) return err("Period must be YYYY-MM.", 400);
    const classIdParam = url.searchParams.get("classId");
    const classId = classIdParam ? Number(classIdParam) : null;
    if (classIdParam && (!Number.isInteger(classId) || classId <= 0)) return err("Class not found.", 404);
    if (classId) {
      const cls = await env.DB.prepare("SELECT id FROM classes WHERE id = ?").bind(classId).first();
      if (!cls) return err("Class not found.", 404);
    }
    const studentRows = classId
      ? await env.DB.prepare("SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.class_id = ? ORDER BY c.name ASC, s.name ASC").bind(classId).all()
      : await env.DB.prepare("SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id ORDER BY c.name ASC, s.name ASC").all();
    const feeRows = await feeRowsForStudents(env, studentRows.results || [], period);
    const csvRows = feeRows.map((r) => ({
      student: r.studentName,
      class: r.className,
      period: r.period,
      due: r.due,
      paid: r.paid,
      pending: r.due - r.paid,
      status: r.status,
      fee_set: r.feeSet ? "yes" : "no",
      method: r.method || "",
      receipt_no: r.receiptNo || "",
      paid_at: r.paidAt || "",
    }));
    let totalDue = 0, totalPaid = 0;
    for (const r of feeRows) { totalDue += r.due; totalPaid += r.paid; }
    csvRows.push({
      student: "TOTAL", class: "", period,
      due: totalDue, paid: totalPaid, pending: totalDue - totalPaid,
      status: "", fee_set: "", method: "", receipt_no: "", paid_at: "",
    });
    const header = "student,class,period,due,paid,pending,status,fee_set,method,receipt_no,paid_at\n";
    return textResponse(csvRows.length > 1 ? toCsv(csvRows) : header, 200);
  }

  // Teacher: the classes assigned to them (ordered by name). Used by the
  // teacher's forms so they only ever see their own classes.
  if (method === "GET" && path === "/api/teacher/classes") {
    const roleErr = requireRole(user, ["teacher"]);
    if (roleErr) return roleErr;
    const rows = await env.DB.prepare(
      "SELECT c.id, c.name FROM teacher_classes tc JOIN classes c ON c.id = tc.class_id WHERE tc.teacher_id = ? ORDER BY c.name ASC"
    ).bind(user.id).all();
    return json({ classes: rows.results || [] });
  }

  // Teacher: the parents of the teacher's own students, so the teacher can
  // start a message thread with a parent who has no thread yet.
  if (method === "GET" && path === "/api/teacher/parents") {
    const roleErr = requireRole(user, ["teacher"]);
    if (roleErr) return roleErr;
    const rows = await env.DB.prepare(
      "SELECT DISTINCT u.id, u.name, u.phone FROM parent_links pl " +
      "JOIN students s ON s.id = pl.student_id JOIN users u ON u.id = pl.parent_id " +
      "JOIN teacher_classes tc ON tc.class_id = s.class_id " +
      "WHERE tc.teacher_id = ? ORDER BY u.name ASC"
    ).bind(user.id).all();
    const parents = [];
    for (const p of (rows.results || [])) {
      const kids = await env.DB.prepare(
        "SELECT s.name AS name FROM parent_links pl JOIN students s ON s.id = pl.student_id " +
        "JOIN teacher_classes tc ON tc.class_id = s.class_id " +
        "WHERE pl.parent_id = ? AND tc.teacher_id = ? ORDER BY s.name ASC"
      ).bind(p.id, user.id).all();
      parents.push({
        id: p.id, name: p.name, phone: p.phone,
        studentNames: (kids.results || []).map((k) => k.name),
      });
    }
    return json({ parents });
  }

  // ---- Fees: teacher view (own classes only) ----
  if (method === "GET" && path === "/api/teacher/fees") {
    const roleErr = requireRole(user, ["teacher"]);
    if (roleErr) return roleErr;
    const period = url.searchParams.get("period") || currentMonthInPKT();
    if (!isValidMonth(period)) return err("Period must be YYYY-MM.", 400);
    const classIds = await teacherClassIds(env, user.id);
    const classes = [];
    for (const classId of classIds) {
      const cls = await env.DB.prepare("SELECT * FROM classes WHERE id = ?").bind(classId).first();
      if (!cls) continue;
      const studentRows = await env.DB.prepare(
        "SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.class_id = ? ORDER BY s.name ASC"
      ).bind(classId).all();
      const feeRows = await feeRowsForStudents(env, studentRows.results || [], period);
      const totals = { due: 0, collected: 0, pending: 0, students: feeRows.length };
      for (const r of feeRows) { totals.due += r.due; totals.collected += r.paid; }
      totals.pending = totals.due - totals.collected;
      classes.push({
        classId: cls.id, class_id: cls.id,
        className: cls.name, class_name: cls.name,
        totals,
        students: feeRows.map((r) => ({
          studentId: r.studentId, student_id: r.studentId,
          name: r.studentName,
          due: r.due, paid: r.paid, status: r.status, feeSet: r.feeSet,
        })),
      });
    }
    return json({ period, classes });
  }

  // ---- Fees: teacher records a payment (own classes only) ----
  // Same payment logic as the admin endpoint, plus the student must belong
  // to one of the calling teacher's own classes. Teachers do not get
  // edit or delete of fee records, that stays admin only.
  if (method === "POST" && path === "/api/teacher/fees/payments") {
    const roleErr = requireRole(user, ["teacher"]);
    if (roleErr) return roleErr;
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const studentId = Number(body.studentId);
    const period = body.period ? String(body.period).trim() : currentMonthInPKT();
    const amountPaid = body.amountPaid;
    const method = body.method ? String(body.method).trim() : "";
    if (!Number.isInteger(studentId) || studentId <= 0) return err("A student is required.", 400);
    if (!isValidMonth(period)) return err("Period must be YYYY-MM.", 400);
    if (!isSafeMoney(amountPaid)) return err("Amount paid must be a whole number of rupees between 1 and 10000000.", 400);
    if (!["cash", "bank", "online", "other"].includes(method)) return err("Method must be cash, bank, online or other.", 400);
    const student = await env.DB.prepare("SELECT * FROM students WHERE id = ?").bind(studentId).first();
    if (!student) return err("Student not found.", 404);
    const own = await env.DB.prepare(
      "SELECT 1 AS ok FROM teacher_classes tc JOIN students s ON s.class_id = tc.class_id WHERE tc.teacher_id = ? AND s.id = ?"
    ).bind(user.id, studentId).first();
    if (!own) return err("You can only record fees for students in your own classes.", 403);
    const setting = await fetchFeeSetting(env, student.class_id);
    const existing = await env.DB.prepare("SELECT * FROM fee_records WHERE student_id = ? AND period_key = ?").bind(studentId, period).first();
    const due = setting ? Number(setting.amount) : existing ? Number(existing.amount_due) : null;
    if (due === null) return err("Fee not set for this class", 400);
    const totalPaid = (existing ? Number(existing.amount_paid) : 0) + amountPaid;
    if (totalPaid > due) return err("Payment is more than the amount due.", 400);
    const status = feeStatusFor(totalPaid, due);
    const receiptNo = body.receiptNo ? String(body.receiptNo).trim() : null;
    const note = body.note ? String(body.note).trim() : null;
    await env.DB.prepare(
      "INSERT INTO fee_records (student_id, period_key, amount_due, amount_paid, status, paid_at, method, receipt_no, note, recorded_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, datetime('now'), ?, ?, ?, ?, datetime('now'), datetime('now')) ON CONFLICT(student_id, period_key) DO UPDATE SET amount_due = excluded.amount_due, amount_paid = fee_records.amount_paid + excluded.amount_paid, status = excluded.status, paid_at = excluded.paid_at, method = excluded.method, receipt_no = excluded.receipt_no, note = excluded.note, recorded_by = excluded.recorded_by, updated_at = datetime('now')"
    ).bind(studentId, period, due, amountPaid, status, method, receiptNo, note, user.id).run();
    const record = await env.DB.prepare("SELECT * FROM fee_records WHERE student_id = ? AND period_key = ?").bind(studentId, period).first();
    return json({ record: feeRecordRow(record) }, 201);
  }

  // ---- Fees: parent view (own children only) ----
  if (method === "GET" && path === "/api/parent/fees") {
    const roleErr = requireRole(user, ["parent"]);
    if (roleErr) return roleErr;
    const period = url.searchParams.get("month") || currentMonthInPKT();
    if (!isValidMonth(period)) return err("Month must be YYYY-MM.", 400);
    const studentIds = await parentStudentIds(env, user.id);
    const children = [];
    for (const studentId of studentIds) {
      const student = await env.DB.prepare(
        "SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?"
      ).bind(studentId).first();
      if (!student) continue;
      const current = (await feeRowsForStudents(env, [student], period))[0];
      const historyRows = await env.DB.prepare(
        "SELECT * FROM fee_records WHERE student_id = ? ORDER BY period_key DESC, id DESC"
      ).bind(studentId).all();
      children.push({
        studentId: student.id, student_id: student.id,
        name: student.name,
        className: student.class_name, class_name: student.class_name,
        period,
        due: current.due,
        paid: current.paid,
        status: current.status,
        feeSet: current.feeSet,
        history: (historyRows.results || []).map((r) => ({
          period: r.period_key, period_key: r.period_key,
          due: r.amount_due, paid: r.amount_paid,
          status: r.status,
          paidAt: r.paid_at || null, paid_at: r.paid_at || null,
          method: r.method || null,
          receiptNo: r.receipt_no || null, receipt_no: r.receipt_no || null,
        })),
      });
    }
    return json({ children });
  }

  // ---- Admissions: admin list, add as student, dismiss, CSV import ----
  if (method === "GET" && path === "/api/admin/admissions") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const status = url.searchParams.get("status") || "";
    if (status !== "" && !["pending", "added", "dismissed"].includes(status)) {
      return err("Status must be pending, added or dismissed.", 400);
    }
    const q = (url.searchParams.get("q") || "").trim();
    const conditions = [];
    const binds = [];
    if (["pending", "added", "dismissed"].includes(status)) {
      conditions.push("status = ?");
      binds.push(status);
    }
    if (q) {
      conditions.push("(student_name LIKE ? OR father_name LIKE ? OR contact LIKE ?)");
      binds.push("%" + q + "%", "%" + q + "%", "%" + q + "%");
    }
    const where = conditions.length ? " WHERE " + conditions.join(" AND ") : "";
    const rows = await env.DB.prepare(
      "SELECT * FROM admissions" + where + " ORDER BY received_at DESC, id DESC"
    ).bind(...binds).all();
    return json({ admissions: (rows.results || []).map(admissionRow) });
  }

  if (method === "POST" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "admissions" && seg[4] === "add-student") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const admissionId = Number(seg[3]);
    if (!Number.isInteger(admissionId)) return err("Admission not found.", 404);
    const body = await readBody(request);
    if (body === null) return err("Invalid JSON.", 400);
    const classId = Number(body.classId);
    if (!Number.isInteger(classId) || classId <= 0) return err("A class is required.", 400);
    const admission = await env.DB.prepare("SELECT * FROM admissions WHERE id = ?").bind(admissionId).first();
    if (!admission) return err("Admission not found.", 404);
    if (admission.status !== "pending") return err("This admission has already been decided.", 400);
    const cls = await env.DB.prepare("SELECT * FROM classes WHERE id = ?").bind(classId).first();
    if (!cls) return err("Class not found.", 404);
    const studentName = (admission.student_name || "").trim() || "Unnamed";
    const res = await env.DB.prepare("INSERT INTO students (name, class_id) VALUES (?, ?)").bind(studentName, classId).run();
    const student = await env.DB.prepare(
      "SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?"
    ).bind(res.meta.last_row_id).first();
    let parentLinked = false;
    let parentName = null;
    const contactDigits = normalizePhone(admission.contact);
    if (contactDigits) {
      const parents = await env.DB.prepare("SELECT * FROM users WHERE role = 'parent'").all();
      for (const p of parents.results || []) {
        if (normalizePhone(p.phone) === contactDigits) {
          await env.DB.prepare("INSERT OR IGNORE INTO parent_links (parent_id, student_id) VALUES (?, ?)").bind(p.id, student.id).run();
          parentLinked = true;
          parentName = p.name;
          break;
        }
      }
    }
    await env.DB.prepare(
      "UPDATE admissions SET status = 'added', decided_by = ?, decided_at = datetime('now') WHERE id = ?"
    ).bind(user.id, admissionId).run();
    return json({
      student: { id: student.id, name: student.name, classId: student.class_id, class_id: student.class_id, className: student.class_name, class_name: student.class_name },
      parentLinked,
      parentName,
    }, 201);
  }

  if (method === "POST" && seg.length === 5 && seg[0] === "api" && seg[1] === "admin" && seg[2] === "admissions" && seg[4] === "dismiss") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const admissionId = Number(seg[3]);
    if (!Number.isInteger(admissionId)) return err("Admission not found.", 404);
    const admission = await env.DB.prepare("SELECT * FROM admissions WHERE id = ?").bind(admissionId).first();
    if (!admission) return err("Admission not found.", 404);
    if (admission.status !== "pending") return err("This admission has already been decided.", 400);
    await env.DB.prepare(
      "UPDATE admissions SET status = 'dismissed', decided_by = ?, decided_at = datetime('now') WHERE id = ?"
    ).bind(user.id, admissionId).run();
    return json({ ok: true });
  }

  if (method === "POST" && path === "/api/admin/admissions/import") {
    const roleErr = requireRole(user, ["admin"]);
    if (roleErr) return roleErr;
    const rawText = await request.text();
    let csvText = rawText;
    const contentType = request.headers.get("Content-Type") || "";
    if (contentType.includes("application/json")) {
      try {
        const parsed = JSON.parse(rawText);
        csvText = parsed.csv || "";
      } catch {
        return err("Invalid JSON.", 400);
      }
    }
    if (!csvText || !String(csvText).trim()) return err("CSV text is required.", 400);
    const parsedRows = parseCsvText(csvText);
    if (parsedRows.length < 2) return err("CSV must have a header row and at least one data row.", 400);
    const headerIdx = csvHeaderIndex(parsedRows[0]);
    if (headerIdx.studentName === undefined) return err("CSV header is missing: Student Name.", 400);
    let created = 0, updated = 0, skipped = 0;
    let received = 0;
    for (const dataRow of parsedRows.slice(1)) {
      const cell = (key) => (dataRow[headerIdx[key]] || "").trim();
      const row = {
        studentName: cell("studentName"),
        fatherName: cell("fatherName"),
        dob: cell("dob"),
        contact: cell("contact"),
        className: cell("className"),
        previousSchool: cell("previousSchool"),
      };
      received += 1;
      if (!row.studentName && !row.contact) { skipped += 1; continue; }
      const outcome = await upsertAdmission(env, row, "csv");
      if (outcome === "created") created += 1;
      else if (outcome === "updated") updated += 1;
      else skipped += 1;
    }
    return json({ received, created, updated, skipped });
  }

  // ---- Parent view ----
  if (method === "GET" && (path === "/api/parent/child" || path === "/api/parent/overview")) {
    const roleErr = requireRole(user, ["parent"]);
    if (roleErr) return roleErr;
    const studentIds = await parentStudentIds(env, user.id);
    const month = url.searchParams.get("month") || currentMonthInPKT();
    if (!isValidMonth(month)) return err("Month must be YYYY-MM.", 400);
    const today = todayInPKT();
    const children = [];
    for (const studentId of studentIds) {
      const student = await env.DB.prepare(
        "SELECT s.*, c.name AS class_name FROM students s JOIN classes c ON c.id = s.class_id WHERE s.id = ?"
      ).bind(studentId).first();
      if (!student) continue;
      const todayRows = await env.DB.prepare("SELECT a.*, mb.name AS marked_by_name FROM attendance a LEFT JOIN users mb ON mb.id = a.marked_by WHERE a.student_id = ? AND a.date = ?").bind(studentId, today).all();
      const monthRows = await env.DB.prepare(
        "SELECT a.*, mb.name AS marked_by_name FROM attendance a LEFT JOIN users mb ON mb.id = a.marked_by WHERE a.student_id = ? AND substr(a.date, 1, 7) = ? ORDER BY a.date ASC"
      ).bind(studentId, month).all();
      const counts = { Present: 0, Absent: 0, Late: 0, Leave: 0, total: 0 };
      for (const r of monthRows.results || []) { counts[r.status] += 1; counts.total += 1; }
      const homework = await env.DB.prepare("SELECT * FROM homework WHERE class_id = ? ORDER BY created_at DESC LIMIT 20").bind(student.class_id).all();
      const diary = await env.DB.prepare("SELECT * FROM diary WHERE class_id = ? ORDER BY date DESC, id DESC LIMIT 20").bind(student.class_id).all();
      const reportCard = await computeReportCard(env, studentId);
      const timetable = await env.DB.prepare(
        "SELECT t.*, u.name AS teacher_name FROM timetable t JOIN users u ON u.id = t.teacher_id WHERE t.class_id = ? ORDER BY CASE t.day WHEN 'Monday' THEN 0 WHEN 'Tuesday' THEN 1 WHEN 'Wednesday' THEN 2 WHEN 'Thursday' THEN 3 WHEN 'Friday' THEN 4 WHEN 'Saturday' THEN 5 WHEN 'Sunday' THEN 6 ELSE 7 END, t.start_time ASC"
      ).bind(student.class_id).all();
      children.push({
        student: { id: student.id, name: student.name, classId: student.class_id, className: student.class_name },
        className: student.class_name,
        todayAttendance: attendanceRow(todayRows.results?.[0] || null),
        todayDate: today,
        monthlyAttendance: (monthRows.results || []).map(attendanceRow),
        attendanceCounts: counts,
        month,
        homework: homework.results || [],
        diary: diary.results || [],
        reportCard,
        timetable: timetable.results || [],
        timings: SCHOOL.timings,
      });
    }
    const notices = await env.DB.prepare("SELECT * FROM notices WHERE scope IN ('all', 'parents') ORDER BY created_at DESC, id DESC LIMIT 20").all();
    const data = { children, notices: notices.results || [], school: SCHOOL, timings: SCHOOL.timings };
    if (path === "/api/parent/overview") return json({ overview: data, ...data });
    return json(data);
  }

  return err("Not found.", 404);
}