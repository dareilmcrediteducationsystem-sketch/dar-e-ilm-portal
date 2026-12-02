# Dar-e-Ilm Credit Education System Portal API

## School

Dar-e-Ilm Credit Education System, Depalpur Campus, Pepli Pahar Road, Royal City, Depalpur, District Okara, Punjab, Pakistan. A project of Saadat School System and Colleges, Faisalabad. Phone/WhatsApp 0346-7969310. Email dareilmcrediteducationsystem@gmail.com. Principal Ahmad Hassan. Admin Jameela Sadaf. Timings 8:00-1:30, Friday 8:00-12:00. Classes Playgroup, Nursery, Prep, Class 1 to Class 5. Motto: Nurturing Faith, Building Future.

## Base, auth, and conventions

- Worker name: `dar-e-ilm-portal-api`. D1 database: `dar-e-ilm-portal-db` (`99079429-293c-4bf1-b361-06e19d74d93c`), binding `DB`. R2 bucket: `dar-e-ilm-portal-files`, binding `FILES` (teacher notes files only). See `wrangler.toml` and `migrations/0001_init.sql`, `migrations/0002_admin_email.sql`, `migrations/0003_v4.sql`, `migrations/0004_fees.sql`, `migrations/0005_admissions.sql`, `migrations/0006_backups.sql`, `migrations/0007_password_resets.sql`, `migrations/0008_drive_settings.sql`.
- Base URL (after deploy): the Worker URL, for example `https://dar-e-ilm-portal-api.<subdomain>.workers.dev`. The frontend is on a different Cloudflare Pages origin, so CORS allows all origins, allows `Authorization` and `Content-Type` headers, and answers `OPTIONS` preflight with status 204.
- Auth: `Authorization: Bearer <token>`. A session token is created on login, stored server side, and expires after 30 days.
- Roles: `admin`, `teacher`, `parent`. Every endpoint checks the caller role server side. Never trust a role sent by the client.
- All responses are JSON, except the CSV backup endpoints, which return `text/csv`.
- Success responses use 200, or 201 for a created record. Error responses use this shape and a proper HTTP status:
  ```json
  { "error": "short message" }
  ```
- Error statuses: 400 bad input (missing field, invalid date, marks above the total, wrong login password, wrong current password, invalid id or time, amount or total outside its bound, text too long, invalid list filter), 401 not logged in (missing, expired or unknown session token; body also carries `code: "SESSION_EXPIRED"`), 403 wrong role or not allowed (including pending, rejected or inactive login), 404 not found, 409 conflict (phone already used, setup already done, request already decided, class already exists, class cannot be deleted because it has students or records).
- Dates are `YYYY-MM-DD` in the years 2000-2100. Months are `YYYY-MM` in the years 2000-2100. Times are `HH:MM` in 24 hour format, and a timetable end time must be after its start time. Weekdays are full names: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday. Attendance status is one of `Present`, `Absent`, `Late`, `Leave`.
- Validation (added in the Phase 3 fuzz pass): names, titles, subjects and labels are at most 200 characters; free text (details, body, notes, diary text, messages) is at most 10000 characters. Money is integer PKR from 1 to 10000000; an exam total is a whole number from 1 to 100000; marks are real JSON numbers (a string like "50" is rejected). Ids in bodies and in `?classId=` / `?teacherId=` / `?studentId=` filters must be whole numbers; a garbage id is a 400, and a well-formed id that does not exist is a 404. A notice scope must be `all`, `teachers` or `parents` (an unknown scope is a 400, never silently `all`); an instruction target, a course teacher and a teaching-log course must be valid ids (a mistyped one is a 400, never silently dropped). A wrong-typed value (a number where text is expected, a null list entry) is a clean 400, never a 500.
- Every attendance mark, student and staff, records `marked_at` (UTC `YYYY-MM-DD HH:MM:SS`) at the moment it is marked, and re-marking updates it to the latest marking time. Every attendance GET returns `markedAt`/`marked_at` and `markedByName`/`marked_by_name` (the name of the user who marked it, or null).
- Notes files are stored in the R2 bucket `dar-e-ilm-portal-files` under `notes/<teacherId>/<epoch>-<filename>`. Uploads are at most 10 MB, teachers only, and only `pdf`, `png`, `jpg`, `jpeg`, `webp`, `doc`, `docx` files are allowed.
- Passwords are at least 6 characters. Passwords are hashed with PBKDF2-SHA-256, 100,000 iterations, a random 16 byte salt per password, using Web Crypto. Salt and hash are stored, plain passwords are never stored.
- The shipped database starts EMPTY. There are no demo accounts and no demo data.

## Signup and login flow (confirmed design)

1. A teacher or parent signs up with `POST /api/request-access`, giving name, phone number, a password they choose, role, and class/subject (teacher) or child name and class (parent). The phone number is the login ID. An email address is optional at signup; when given it is saved on the request and copied onto the user at approval, and it is what password reset codes are sent to.
2. Signup creates a PENDING access request. The person cannot log in yet. Login with a pending phone number fails with: "Your request is waiting for admin approval. Please wait for approval before logging in." A rejected request fails with: "Your access request was rejected. Please contact the school office."
3. The admin approves with one tap, `POST /api/admin/requests/:id/approve`. At approval the admin assigns the class for a teacher. For a parent the admin picks the child from the existing student list, or creates the student if not present. On approval the account becomes active and the person logs in with their phone number and the password they chose at signup. No passwords are set by the admin, no passwords are sent by WhatsApp, nothing for the office to remember.
4. ONLY the admin can approve, reject, deactivate or reactivate an account. Teachers and parents have no endpoint that lets them approve, reject or remove any account. They can only change their OWN password with `POST /api/change-password`. The admin can also set a teacher or parent password directly with `POST /api/admin/users/:id/reset-password` (for example when the person has no email saved); admins themselves reset by email code, see "Forgot password" below.
5. When an admin deactivates an account, that person's sessions are deleted at once, so they are logged out immediately and login fails with: "Your account is inactive. Please contact the school office."
6. Forgot password: anyone who forgot their password asks for a 6-digit code with `POST /api/forgot-password` (login ID is an email for the admin, a phone number for a teacher or parent). The code is emailed to the address saved on the account and expires in 15 minutes. The person then sets a new password with `POST /api/reset-password`. Both steps always answer 200 for an unknown login ID, so nobody can probe which accounts exist. A code is only stored after the email is actually sent. After a successful reset every session for that user is deleted, so they log in fresh everywhere.

## Endpoints

### Health and setup

#### GET /api/health
Auth: none.
Response 200:
```json
{ "ok": true, "school": "Dar-e-Ilm Credit Education System", "campus": "Depalpur Campus" }
```

#### GET /api/status
Auth: none. Reports whether first-run setup is done.
Response 200:
```json
{ "setup_done": false, "setupDone": false, "school": { "name": "Dar-e-Ilm Credit Education System", "campus": "Depalpur Campus", "address": "Pepli Pahar Road, Royal City, Depalpur, District Okara, Punjab, Pakistan", "projectOf": "Saadat School System and Colleges, Faisalabad", "phone": "0346-7969310", "email": "dareilmcrediteducationsystem@gmail.com", "principal": "Ahmad Hassan", "admin": "Jameela Sadaf", "timings": "8:00-1:30, Friday 8:00-12:00", "classes": ["Playgroup", "Nursery", "Prep", "Class 1", "Class 2", "Class 3", "Class 4", "Class 5"], "motto": "Nurturing Faith, Building Future" } }
```

#### POST /api/setup
Auth: none. Creates the first admin account. Only works when no users exist yet, otherwise 409 "Setup is already done."
Request:
```json
{ "name": "Ahmad Hassan", "email": "dareilmcrediteducationsystem@gmail.com", "phone": "03467969310", "password": "chosen-password" }
```
Response 201:
```json
{ "user": { "id": 1, "name": "Ahmad Hassan", "phone": "03467969310", "role": "admin", "status": "active", "created_at": "2026-11-26 00:00:00" } }
```

### Access requests and login

#### POST /api/request-access
Auth: none. Role must be `teacher` or `parent`. Phone must be unique across users and pending requests, otherwise 409. Phone numbers are normalized (spaces, dashes and brackets removed) before the duplicate check and before login, so the same number in another format cannot register or log in twice. `email` is optional; when given it must be a valid email address, it is saved on the request, and approval copies it onto the user so password reset codes can be emailed to it.
Request, teacher:
```json
{ "name": "Fatima Ali", "phone": "03001234567", "password": "chosen-password", "role": "teacher", "className": "Class 3", "subject": "English", "email": "fatima@example.com" }
```
Request, parent:
```json
{ "name": "Bilal Ahmed", "phone": "03007654321", "password": "chosen-password", "role": "parent", "childName": "Ayesha Bilal", "childClass": "Class 2", "email": "bilal@example.com" }
```
Response 201:
```json
{ "message": "Your request is waiting for admin approval. You can log in after the admin approves it.", "request": { "id": 1, "name": "Fatima Ali", "phone": "03001234567", "email": "fatima@example.com", "role": "teacher", "className": "Class 3", "subject": "English", "childName": null, "childClass": null, "status": "pending", "created_at": "2026-11-26 00:00:00" } }
```

#### POST /api/login
Auth: none. Only active users can log in.
Request:
```json
{ "phone": "03001234567", "password": "chosen-password" }
```
Response 200:
```json
{ "token": "<32 byte random session token, hex>", "user": { "id": 2, "name": "Fatima Ali", "phone": "03001234567", "role": "teacher", "status": "active", "created_at": "2026-11-26 00:00:00" }, "expires_at": "2026-12-26T00:00:00.000Z" }
```
Errors: 400 "Invalid phone number or password." for a wrong phone or password; 403 with the pending, rejected or inactive message above for those states.

#### POST /api/logout
Auth: any logged in user. Deletes the current session token.
Request: no body. Response 200: `{ "ok": true }`

#### POST /api/change-password
Auth: any logged in user. Own password only. After a successful change every other session for the user is deleted, so they stay logged in on this device and are logged out everywhere else.
Request:
```json
{ "currentPassword": "old-password", "newPassword": "new-password" }
```
Response 200: `{ "ok": true }`. Errors: 400 "Current password is wrong."; 400 if a field is missing or the new password is under 6 characters.

#### GET /api/me
Auth: any logged in user.
Response 200:
```json
{ "user": { "id": 2, "name": "Fatima Ali", "phone": "03001234567", "role": "teacher", "status": "active", "created_at": "2026-11-26 00:00:00" } }
```

#### PUT /api/me/email
Auth: any logged in user. Sets or clears the signed-in user's own email. An empty string clears it. The email is what password reset codes are sent to. It must be a valid email address when given, and must not belong to another account (409).
Request:
```json
{ "email": "fatima@example.com" }
```
Response 200:
```json
{ "user": { "id": 2, "name": "Fatima Ali", "phone": "03001234567", "email": "fatima@example.com", "role": "teacher", "status": "active", "created_at": "2026-11-26 00:00:00" } }
```

### Forgot password

Reset codes are sent by email through Resend (free plan), plain `fetch()` to `https://api.resend.com/emails`, no wrangler binding and no npm dependency. The API key is the Worker secret `RESEND_API_KEY` (set with `wrangler secret put RESEND_API_KEY`). Sender is `Dar-e-Ilm <noreply@dareilmcrediteducationsystem.com>`, subject is "Your Dar-e-Ilm password reset code". A code is 6 digits, expires in 15 minutes, and is invalidated after 5 wrong attempts. Only the PBKDF2 hash of a code is ever stored (table `password_resets`, migration `0007_password_resets.sql`); a code is never stored in plain text, never logged, and never returned in a response. The Resend email id is logged on success, never the code.

When email sending is not available (no `RESEND_API_KEY` set, or Resend refuses the send, for example the domain is not verified, 403, or the quota is used up, 429), the endpoint still answers 200 with `channel: "email"` and the message "Email sending is not set up right now. Please ask the school office (admin) to reset your password." No code is created in that case, so the message never claims a code was sent when it was not. The admin can then reset the password directly with `POST /api/admin/users/:id/reset-password`.

#### POST /api/forgot-password
Auth: none. `loginId` is an admin email or a teacher/parent phone number. At most 1 new code per minute per account; a too-soon repeat still answers 200 with "Please wait a minute before requesting a new code." An unknown login ID still answers 200 with a generic message, so nobody can probe which accounts exist. An account with no email saved answers 200 with `channel: "none"` and "No email is saved for this account. Please ask the school office (admin) to reset your password, or add an email to your profile after logging in."
Request:
```json
{ "loginId": "03001234567" }
```
Response 200, code emailed:
```json
{ "message": "We sent a 6-digit reset code to your email. It expires in 15 minutes.", "channel": "email" }
```
Response 200, email sending unavailable:
```json
{ "message": "Email sending is not set up right now. Please ask the school office (admin) to reset your password.", "channel": "email" }
```

#### POST /api/reset-password
Auth: none. Sets a new password with the emailed code. The code must be the latest unused code for the account and unexpired. A wrong code adds one attempt; at 5 wrong attempts the code is invalidated. On success the password is changed, the code is marked used, and ALL sessions for the user are deleted, so the person logs in fresh everywhere.
Request:
```json
{ "loginId": "03001234567", "code": "123456", "newPassword": "new-password" }
```
Response 200: `{ "ok": true }`. Errors: 400 "Incorrect code."; 400 "Too many wrong attempts. Please request a new code."; 400 "This code has expired. Please request a new one."; 400 if a field is missing or the new password is under 6 characters.

### Admin: access requests

#### GET /api/admin/requests
Auth: admin only. Optional query `?status=pending`, `approved` or `rejected`; any other value returns 400. Without it, all requests are listed, newest first.
Response 200:
```json
{ "requests": [ { "id": 1, "name": "Fatima Ali", "phone": "03001234567", "email": "fatima@example.com", "role": "teacher", "className": "Class 3", "subject": "English", "childName": null, "childClass": null, "status": "pending", "created_at": "2026-11-26 00:00:00", "decided_at": null, "decided_by": null } ] }
```

#### POST /api/admin/requests/:id/approve
Auth: admin only. Only a pending request can be approved, otherwise 409 "This request is already decided." Creates the active user from the request stored phone and password hash, so the person logs in with the password they chose at signup. The email saved on the request, if any, is copied onto the new user.
Request, teacher (classId is required, must be an existing class):
```json
{ "classId": 4 }
```
Request, parent, link an existing student:
```json
{ "studentId": 7 }
```
Request, parent, create the student then link it:
```json
{ "newStudentName": "Ayesha Bilal", "newStudentClassId": 3 }
```
Response 200:
```json
{ "user": { "id": 3, "name": "Bilal Ahmed", "phone": "03007654321", "role": "parent", "status": "active", "created_at": "2026-11-26 00:00:00" }, "student": { "id": 7, "name": "Ayesha Bilal", "class_id": 3, "created_at": "2026-11-26 00:00:00" } }
```
For a teacher, `student` is null. Errors: 400 if a parent gives neither a student nor a new student name and class; 404 if the class or student is not found; 409 if the phone is already registered.

#### POST /api/admin/requests/:id/reject
Auth: admin only. Only a pending request can be rejected, otherwise 409.
Request: no body. Response 200: `{ "ok": true }`

### Admin: users

#### GET /api/admin/users
Auth: admin only. Optional query `?role=admin`, `teacher` or `parent`.
Response 200: `{ "users": [ { "id": 1, "name": "Ahmad Hassan", "phone": "03467969310", "role": "admin", "status": "active", "created_at": "2026-11-26 00:00:00" } ] }`
Teachers also carry `classes` (array of assigned class names) and parents carry `children` (array of linked student names), so the admin Users tab can show each account's links.

#### POST /api/admin/users/:id/deactivate
Auth: admin only. Sets status to `inactive` and deletes that user sessions, so they are logged out at once. An admin cannot deactivate their own account (400).
Request: no body. Response 200: `{ "user": { "id": 2, "name": "Fatima Ali", "phone": "03001234567", "role": "teacher", "status": "inactive", "created_at": "2026-11-26 00:00:00" } }`

#### POST /api/admin/users/:id/reactivate
Auth: admin only. Sets status back to `active`.
Request: no body. Response 200: same shape as deactivate, with `"status": "active"`.

#### PUT /api/admin/users/:id
Auth: admin only. Edits a user. Only the fields sent are changed. An empty email string clears the saved email. Phone is normalized before saving. Phone and email must stay unique across accounts (409 if taken).
Request:
```json
{ "name": "Fatima Ali", "phone": "03001234567", "email": "fatima@example.com" }
```
Response 200: `{ "user": { "id": 2, "name": "Fatima Ali", "phone": "03001234567", "email": "fatima@example.com", "role": "teacher", "status": "active", "created_at": "2026-11-26 00:00:00" } }`. Errors: 404 if the user is not found; 400 if a sent name or phone is empty, the email is invalid, or nothing is sent.

#### POST /api/admin/users/:id/reset-password
Auth: admin only. Sets a teacher or parent password directly, no email needed. No email is sent. On success ALL sessions for that user are deleted, so they log in fresh with the new password. Admins cannot be reset this way (403); an admin who forgot their password uses the email code flow (`POST /api/forgot-password`).
Request:
```json
{ "newPassword": "new-password" }
```
Response 200: `{ "ok": true }`. Errors: 404 if the user is not found; 400 if the new password is missing or under 6 characters.

### Admin: overview and staff report

#### GET /api/admin/overview
Auth: admin only. Totals and today attendance summary, for the admin dashboard stat cards.
Response 200:
```json
{ "date": "2026-11-26", "totals": { "students": 12, "teachers": 3, "parents": 8, "pendingRequests": 1 }, "today": { "date": "2026-11-26", "classes": [ { "classId": 4, "class_id": 4, "className": "Class 3", "class_name": "Class 3", "students": 12, "present": 10, "absent": 1, "late": 1, "leave": 0, "notMarked": 0 } ], "overall": { "students": 12, "present": 10, "absent": 1, "late": 1, "leave": 0, "notMarked": 0 } } }
```
`notMarked` is the number of students in the class with no attendance row for today. A class with no students is listed with all counts 0.

#### GET /api/admin/staff-report?month=YYYY-MM
Auth: admin only. Complete monthly staff report: one row per teacher with Present, Absent, Late and Leave counts, days marked and attendance percentage, plus the list of teachers absent today. `month` defaults to the current month in Asia/Karachi. `percent` is the present share of days marked, rounded to a whole number, or null when nothing is marked yet. `absentToday` lists active teachers with no staff attendance marked today (`reason` is `not-marked`) and active teachers marked Absent today (`reason` is `absent`).
Response 200:
```json
{ "month": "2026-11", "today": "2026-11-26", "teachers": [ { "teacherId": 2, "teacher_id": 2, "name": "Fatima Ali", "phone": "03001234567", "status": "active", "present": 20, "absent": 1, "late": 0, "leave": 0, "total": 21, "daysMarked": 21, "days_marked": 21, "percent": 95 } ], "absentToday": [ { "teacherId": 3, "teacher_id": 3, "name": "Ayesha Khan", "phone": "03009876543", "reason": "not-marked", "todayStatus": null, "today_status": null } ] }
```
The frontend builds the CSV export for this report from this JSON and triggers the download in the browser.

### Classes and students

#### GET /api/classes
Auth: any logged in user.
Response 200: `{ "classes": [ { "id": 1, "name": "Playgroup" }, { "id": 2, "name": "Nursery" } ] }`

#### POST /api/classes
Auth: admin only.
Request: `{ "name": "Class 1" }`
Response 201: `{ "class": { "id": 5, "name": "Class 1" } }`. Error 409 if a class with this name already exists.

#### PUT /api/classes/:id
Auth: admin only. Renames the class.
Request: `{ "name": "Class 1 A" }`
Response 200: `{ "class": { "id": 5, "name": "Class 1 A" } }`

#### DELETE /api/classes/:id
Auth: admin only. Refused with 409 if the class has students or records in attendance, homework, exams, diary or timetable, for example "This class cannot be deleted because it has students."
Response 200: `{ "ok": true }`

#### GET /api/students
Auth: any logged in user. Optional query `?classId=5`. A teacher sees students in their own classes, a parent sees only their linked children, an admin sees all. The list is sorted by class name, then student name, so the My Students list and the attendance screen use the same order.
For a teacher or admin, each student also includes `parent_name` (the linked parent name, or null when no parent is linked), `parent_phone` (the linked parent phone number, or null when no parent is linked), and `attendance`, a summary for the current month in Asia/Karachi. The parent is found by joining `parent_links` to `users` where the role is `parent`; if a student has more than one linked parent, the first linked parent is used (lowest `parent_links` row id). `attendance.total` is present plus absent plus late plus leave, and `attendance.percent` is the present share of the total rounded to a whole number, or null when the total is 0. For a parent, the response is unchanged: only their linked children, with the original fields and no new fields.
Response 200, teacher or admin:
```json
{ "students": [ { "id": 7, "name": "Ayesha Bilal", "class_id": 3, "class_name": "Class 2", "created_at": "2026-11-26 00:00:00", "parent_name": "Bilal Ahmed", "parent_phone": "03007654321", "attendance": { "month": "2026-11", "present": 20, "absent": 1, "late": 0, "leave": 0, "total": 21, "percent": 95 } } ] }
```
Response 200, parent (unchanged): `{ "students": [ { "id": 7, "name": "Ayesha Bilal", "class_id": 3, "class_name": "Class 2", "created_at": "2026-11-26 00:00:00" } ] }`

#### POST /api/students
Auth: admin only.
Request: `{ "name": "Ayesha Bilal", "classId": 3 }`
Response 201: `{ "student": { "id": 7, "name": "Ayesha Bilal", "class_id": 3, "created_at": "2026-11-26 00:00:00" } }`

#### PUT /api/students/:id
Auth: admin only. Edits details and moves the student between classes.
Request: `{ "name": "Ayesha Bilal", "classId": 4 }` (either field may be omitted, the other is kept).
Response 200: `{ "student": { "id": 7, "name": "Ayesha Bilal", "class_id": 4, "created_at": "2026-11-26 00:00:00" } }`

#### DELETE /api/students/:id
Auth: admin only. Also removes that student parent links, attendance rows and marks.
Response 200: `{ "ok": true }`

#### POST /api/admin/assign-teacher
Auth: admin only.
Request: `{ "teacherId": 2, "classId": 4 }`
Response 200: `{ "ok": true }`

#### POST /api/admin/link-parent
Auth: admin only.
Request: `{ "parentId": 3, "studentId": 7 }`
Response 200: `{ "ok": true }`

### Attendance

#### POST /api/attendance
Auth: teacher for their own classes, admin for any class. Marks one student, a whole class list at once, or all present.
Request, one student:
```json
{ "classId": 4, "date": "2026-11-26", "studentId": 7, "status": "Present" }
```
Request, whole class list:
```json
{ "classId": 4, "date": "2026-11-26", "entries": [ { "studentId": 7, "status": "Present" }, { "studentId": 8, "status": "Absent" } ] }
```
Request, mark all present (date defaults to today in Asia/Karachi if omitted):
```json
{ "classId": 4, "date": "2026-11-26", "markAllPresent": true }
```
Marking the same student on the same date again replaces the earlier status. Response 200:
```json
{ "ok": true, "date": "2026-11-26", "classId": 4, "marked": 2, "entries": [ { "studentId": 7, "status": "Present", "date": "2026-11-26", "markedAt": "2026-11-26 04:00:00", "marked_at": "2026-11-26 04:00:00" } ] }
```

#### GET /api/attendance?classId=&date=
Auth: teacher for their own classes, admin for any, parent for their linked child class. `date` defaults to today. `studentId` may be used instead of `classId`.
Response 200: `{ "attendance": [ { "id": 1, "student_id": 7, "student_name": "Ayesha Bilal", "class_id": 4, "date": "2026-11-26", "status": "Present", "marked_by": 2, "marked_at": "2026-11-26 04:00:00", "markedAt": "2026-11-26 04:00:00", "marked_by_name": "Fatima Ali", "markedByName": "Fatima Ali", "created_at": "2026-11-26 00:00:00" } ], "date": "2026-11-26" }`

#### DELETE /api/attendance/:id
Auth: admin only.
Response 200: `{ "ok": true }`. Error 404 if the record does not exist.

#### GET /api/attendance/monthly?classId=&month=YYYY-MM
Auth: teacher for their own classes, admin for any, parent for their linked child class. `month` defaults to the current month.
Response 200:
```json
{ "month": "2026-11", "classId": 4, "attendance": [ { "id": 1, "student_id": 7, "student_name": "Ayesha Bilal", "class_id": 4, "date": "2026-11-26", "status": "Present", "marked_by": 2, "marked_at": "2026-11-26 04:00:00", "markedAt": "2026-11-26 04:00:00", "marked_by_name": "Fatima Ali", "markedByName": "Fatima Ali", "created_at": "2026-11-26 00:00:00" } ], "summary": [ { "studentId": 7, "name": "Ayesha Bilal", "Present": 20, "Absent": 1, "Late": 0, "Leave": 0, "total": 21 } ] }
```

#### GET /api/attendance/student/:studentId?month=YYYY-MM
Auth: admin, the class teacher, or the linked parent. Returns today record plus the monthly list and counts, for the parent view.
Response 200:
```json
{ "studentId": 7, "today": { "id": 1, "student_id": 7, "class_id": 4, "date": "2026-11-26", "status": "Present", "marked_by": 2, "marked_at": "2026-11-26 04:00:00", "markedAt": "2026-11-26 04:00:00", "marked_by_name": "Fatima Ali", "markedByName": "Fatima Ali", "created_at": "2026-11-26 00:00:00" }, "todayDate": "2026-11-26", "month": "2026-11", "attendance": [ ], "counts": { "Present": 20, "Absent": 1, "Late": 0, "Leave": 0, "total": 21 } }
```
`today` is null if no record exists for today.

### Staff attendance

#### POST /api/staff-attendance
Auth: admin marks any teacher, a teacher can check in for self only (403 otherwise).
Request: `{ "teacherId": 2, "date": "2026-11-26", "status": "Present" }` (`date` defaults to today).
Response 200: `{ "ok": true, "teacherId": 2, "date": "2026-11-26", "status": "Present", "markedAt": "2026-11-26 04:00:00", "marked_at": "2026-11-26 04:00:00" }`. Re-marking the same teacher on the same date updates the status and `marked_at` to the latest marking time.

#### DELETE /api/staff-attendance/:id
Auth: admin only.
Response 200: `{ "ok": true }`. Error 404 if the record does not exist.

#### GET /api/staff-attendance?month=YYYY-MM
Auth: admin sees all teachers, a teacher sees only their own rows. Parents get 403.
Response 200: `{ "month": "2026-11", "staffAttendance": [ { "id": 1, "teacher_id": 2, "teacher_name": "Fatima Ali", "date": "2026-11-26", "status": "Present", "marked_by": 1, "marked_at": "2026-11-26 04:00:00", "markedAt": "2026-11-26 04:00:00", "marked_by_name": "Ahmad Hassan", "markedByName": "Ahmad Hassan", "created_at": "2026-11-26 00:00:00" } ] }`

#### GET /api/staff-attendance/teacher/:teacherId?month=YYYY-MM
Auth: admin, or the teacher themself. Monthly report for one teacher.
Response 200:
```json
{ "teacherId": 2, "month": "2026-11", "staffAttendance": [ ], "counts": { "Present": 20, "Absent": 1, "Late": 0, "Leave": 0, "total": 21 } }
```

#### GET /api/staff-attendance/teacher/:teacherId/day/:date
Auth: admin, or the teacher themself. Day by day view for the Principal.
Response 200: `{ "teacherId": 2, "date": "2026-11-26", "record": { "id": 1, "teacher_id": 2, "teacher_name": "Fatima Ali", "date": "2026-11-26", "status": "Present", "marked_by": 1, "marked_at": "2026-11-26 04:00:00", "markedAt": "2026-11-26 04:00:00", "marked_by_name": "Ahmad Hassan", "markedByName": "Ahmad Hassan", "created_at": "2026-11-26 00:00:00" } }`. `record` is null if no record exists for that day.

### Homework

#### POST /api/homework
Auth: teacher for their own classes, admin for any class.
Request: `{ "classId": 4, "title": "English reading", "details": "Read pages 10 to 12.", "dueDate": "2026-11-28" }`
Response 201: `{ "homework": { "id": 1, "class_id": 4, "teacher_id": 2, "title": "English reading", "details": "Read pages 10 to 12.", "due_date": "2026-11-28", "created_at": "2026-11-26 00:00:00" } }`

#### GET /api/homework?classId=
Auth: any logged in user, scoped to their own classes (teacher), linked children classes (parent), or all (admin). Without `classId`, a teacher sees their classes and a parent sees their children classes.
Response 200: `{ "homework": [ { "id": 1, "class_id": 4, "teacher_id": 2, "title": "English reading", "details": "Read pages 10 to 12.", "due_date": "2026-11-28", "created_at": "2026-11-26 00:00:00" } ] }`

#### DELETE /api/homework/:id
Auth: the teacher who created it, or admin.
Response 200: `{ "ok": true }`. Error 404 if the homework does not exist.

### Exams and marks

#### POST /api/exams
Auth: teacher for their own classes, admin for any class.
Request: `{ "classId": 4, "title": "English Test 1", "totalMarks": 50, "date": "2026-11-27" }`
Response 201: `{ "exam": { "id": 1, "class_id": 4, "teacher_id": 2, "title": "English Test 1", "total_marks": 50, "date": "2026-11-27", "created_at": "2026-11-26 00:00:00" } }`

#### GET /api/exams?classId=
Auth: any logged in user, scoped as homework above.
Response 200: `{ "exams": [ { "id": 1, "class_id": 4, "teacher_id": 2, "title": "English Test 1", "total_marks": 50, "date": "2026-11-27", "created_at": "2026-11-26 00:00:00" } ] }`

#### POST /api/exams/:id/marks
Auth: the teacher who made the exam, a teacher of that class, or admin. Marks and total marks must be whole numbers; marks must be between 0 and the exam total, otherwise 400. Each student must be in the exam class.
Request:
```json
{ "marks": [ { "studentId": 7, "marksObtained": 42 }, { "studentId": 8, "marksObtained": 38 } ] }
```
Response 200: `{ "ok": true, "examId": 1, "marks": [ { "id": 1, "exam_id": 1, "student_id": 7, "marks_obtained": 42 } ] }`

#### GET /api/report-card/:studentId
Auth: admin, the class teacher, or the linked parent. Grade scale: A+ 90 and above, A 80 to 89, B 70 to 79, C 60 to 69, D 50 to 59, F below 50. Percentage is calculated over attempted exams only.
Response 200:
```json
{ "reportCard": { "student": { "id": 7, "name": "Ayesha Bilal", "classId": 3, "class_id": 3, "className": "Class 2", "class_name": "Class 2" }, "exams": [ { "examId": 1, "exam_id": 1, "title": "English Test 1", "date": "2026-11-27", "totalMarks": 50, "total_marks": 50, "marksObtained": 42, "marks_obtained": 42 } ], "totalObtained": 42, "total_obtained": 42, "totalMarks": 50, "total_marks": 50, "percentage": 84, "grade": "A" }, "report_card": { } }
```
`report_card` repeats the same object, for frontend convenience. `marksObtained` is null for an exam with no marks yet. When no exam has marks yet, `percentage` and `grade` are null (the frontend shows "No report card yet"), never 0% / F.

#### DELETE /api/exams/:id
Auth: the teacher who made it, or admin. Deletes its marks too.
Response 200: `{ "ok": true }`

### Diary

#### POST /api/diary
Auth: teacher for their own classes, admin for any class.
Request: `{ "classId": 4, "text": "Revision for the English test tomorrow.", "date": "2026-11-26" }` (`date` defaults to today).
Response 201: `{ "diary": { "id": 1, "class_id": 4, "teacher_id": 2, "text": "Revision for the English test tomorrow.", "date": "2026-11-26", "created_at": "2026-11-26 00:00:00" } }`

#### GET /api/diary?classId=
Auth: any logged in user, scoped as homework above.
Response 200: `{ "diary": [ { "id": 1, "class_id": 4, "teacher_id": 2, "text": "Revision for the English test tomorrow.", "date": "2026-11-26", "created_at": "2026-11-26 00:00:00" } ] }`

#### DELETE /api/diary/:id
Auth: the teacher who created it, or admin.
Response 200: `{ "ok": true }`. Error 404 if the note does not exist.

### Notices

#### POST /api/notices
Auth: teacher or admin. `scope` is `all`, `teachers` or `parents`, and defaults to `all`.
Request: `{ "title": "School closed on Friday", "body": "School timings on Friday are 8:00-12:00.", "scope": "all" }`
Response 201: `{ "notice": { "id": 1, "author_id": 1, "title": "School closed on Friday", "body": "School timings on Friday are 8:00-12:00.", "scope": "all", "created_at": "2026-11-26 00:00:00" } }`

#### GET /api/notices
Auth: any logged in user. Admin sees all, a teacher sees `all` and `teachers`, a parent sees `all` and `parents`.
Response 200: `{ "notices": [ { "id": 1, "author_id": 1, "title": "School closed on Friday", "body": "School timings on Friday are 8:00-12:00.", "scope": "all", "created_at": "2026-11-26 00:00:00" } ] }`

#### DELETE /api/notices/:id
Auth: admin only.
Response 200: `{ "ok": true }`. Error 404 if the notice does not exist.

### Timetable

#### GET /api/timetable?classId=
Auth: any logged in user, scoped by role like homework/exams/diary: admin sees all, a teacher sees only their own classes (and only their own id for `?teacherId=`), a parent sees only their child's class. Optional `?teacherId=` instead of `classId`.
Response 200: `{ "timetable": [ { "id": 1, "class_id": 4, "class_name": "Class 3", "teacher_id": 2, "teacher_name": "Fatima Ali", "day": "Monday", "subject": "English", "start_time": "08:00", "end_time": "08:45" } ] }`

#### POST /api/timetable
Auth: admin, or the class teacher for their own lectures. A teacher can only add their own lectures (`teacherId` must be their own id).
Request: `{ "classId": 4, "teacherId": 2, "day": "Monday", "subject": "English", "startTime": "08:00", "endTime": "08:45" }`
Response 201: `{ "timetable": { "id": 1, "class_id": 4, "teacher_id": 2, "day": "Monday", "subject": "English", "start_time": "08:00", "end_time": "08:45" } }`

#### PUT /api/timetable/:id
Auth: admin, or the class teacher for that class. Any field may be omitted and is kept.
Request: `{ "subject": "Urdu", "startTime": "09:00", "endTime": "09:45" }`
Response 200: `{ "timetable": { "id": 1, "class_id": 4, "teacher_id": 2, "day": "Monday", "subject": "Urdu", "start_time": "09:00", "end_time": "09:45" } }`

#### DELETE /api/timetable/:id
Auth: admin, or the class teacher for that class.
Response 200: `{ "ok": true }`

#### GET /api/timetable/teacher/:teacherId
Auth: any logged in user, scoped by role: admin sees any teacher, a teacher sees only themself, a parent sees only a teacher who teaches their child's class. Whole week of lectures with class, day and time, the "By teacher" view.
Response 200:
```json
{ "teacherId": 2, "timetable": [ { "id": 1, "class_id": 4, "class_name": "Class 3", "teacher_id": 2, "day": "Monday", "subject": "English", "start_time": "08:00", "end_time": "08:45" } ], "byDay": { "Monday": [ ], "Tuesday": [ ], "Wednesday": [ ], "Thursday": [ ], "Friday": [ ], "Saturday": [ ], "Sunday": [ ] } }
```

#### GET /api/timetable/my-day
Auth: teacher or admin. The logged in teacher lectures today, using the weekday in Asia/Karachi.
Response 200: `{ "day": "Thursday", "date": "2026-11-26", "lectures": [ { "id": 1, "class_id": 4, "class_name": "Class 3", "teacher_id": 2, "day": "Thursday", "subject": "English", "start_time": "08:00", "end_time": "08:45" } ] }`

### Instructions

#### POST /api/instructions
Auth: admin only. `targetTeacherId` null means all teachers.
Request: `{ "targetTeacherId": 2, "title": "Submit attendance by 10:00", "body": "Please mark attendance before 10:00 every day.", "dueDate": "2026-11-30" }`
Response 201: `{ "instruction": { "id": 1, "target_teacher_id": 2, "title": "Submit attendance by 10:00", "body": "Please mark attendance before 10:00 every day.", "due_date": "2026-11-30", "created_by": 1, "created_at": "2026-11-26 00:00:00" } }`

#### GET /api/instructions
Auth: any logged in user. Admin sees all, a teacher sees instructions for all teachers plus their own, with an `acknowledged` flag (1 or 0). A parent sees an empty list.
Response 200: `{ "instructions": [ { "id": 1, "target_teacher_id": 2, "title": "Submit attendance by 10:00", "body": "Please mark attendance before 10:00 every day.", "due_date": "2026-11-30", "created_by": 1, "created_at": "2026-11-26 00:00:00", "acknowledged": 0 } ] }`

#### POST /api/instructions/:id/ack
Auth: teacher only, and only for an instruction for all teachers or for themself.
Request: no body. Response 200: `{ "ok": true, "instructionId": 1 }`

### Messages

Messages are two way between a parent and their linked child class teacher, and back. Admin can message anyone.

#### POST /api/messages
Auth: any logged in user.
Request: `{ "receiverId": 3, "body": "Assalam-o-Alaikum, please share the homework for today." }`
Response 201: `{ "message": { "id": 1, "sender_id": 2, "receiver_id": 3, "body": "Assalam-o-Alaikum, please share the homework for today.", "created_at": "2026-11-26 00:00:00", "read_at": null } }`
Errors: 403 "You can only message the teacher or parent linked to your class or child." for a teacher to parent or parent to teacher pair that is not linked; 400 for messaging yourself.

#### GET /api/messages?withUserId=
Auth: any logged in user. Returns the thread with that user, oldest first, and marks their messages to the caller as read.
Response 200: `{ "messages": [ { "id": 1, "sender_id": 2, "receiver_id": 3, "body": "Assalam-o-Alaikum, please share the homework for today.", "created_at": "2026-11-26 00:00:00", "read_at": null } ], "withUserId": 3 }`

#### GET /api/messages/threads
Auth: any logged in user. One entry per conversation partner, with the latest message and the unread count for that thread. `unreadCount` is the number of messages from that partner to the caller that are still unread. `unreadTotal` is the total unread count across all threads. Opening a thread with `GET /api/messages?withUserId=` marks its messages to the caller as read.
Response 200: `{ "threads": [ { "userId": 3, "name": "Bilal Ahmed", "role": "parent", "phone": "03007654321", "lastMessage": "Thank you.", "lastAt": "2026-11-26 00:00:00", "lastMessageId": 4, "unreadCount": 2 } ], "unreadTotal": 2 }`

#### DELETE /api/messages/:id
Auth: admin only.
Response 200: `{ "ok": true }`. Error 404 if the message does not exist.

### Admin: teacher preview and all message threads

#### GET /api/admin/teachers/:id/preview
Auth: admin only. Everything about one teacher on one screen: the teacher, their classes, their students with linked parent name and phone and this month attendance counts, every attendance row they marked (with `markedAt`/`marked_at` and `markedByName`/`marked_by_name`), their homework, diary notes, timetable, teaching logs, notes files, and their message threads.
Response 200:
```json
{ "teacher": { "id": 2, "name": "Fatima Ali", "phone": "03001234567", "email": null }, "classes": [ { "id": 4, "name": "Class 3" } ], "students": [ { "id": 7, "name": "Ayesha Bilal", "classId": 3, "class_id": 3, "className": "Class 2", "class_name": "Class 2", "parentName": "Bilal Ahmed", "parent_name": "Bilal Ahmed", "parentPhone": "03007654321", "parent_phone": "03007654321", "attendanceThisMonth": { "present": 20, "absent": 1, "late": 0, "leave": 0 }, "attendance_this_month": { "present": 20, "absent": 1, "late": 0, "leave": 0 } } ], "attendance": [ { "id": 1, "studentId": 7, "student_id": 7, "studentName": "Ayesha Bilal", "student_name": "Ayesha Bilal", "classId": 4, "class_id": 4, "date": "2026-11-26", "status": "Present", "markedAt": "2026-11-26 04:00:00", "marked_at": "2026-11-26 04:00:00", "markedByName": "Fatima Ali", "marked_by_name": "Fatima Ali" } ], "homework": [ ], "diary": [ ], "timetable": [ ], "teachingLogs": [ ], "teaching_logs": [ ], "notesFiles": [ ], "notes_files": [ ], "threads": [ { "otherUserId": 3, "other_user_id": 3, "otherName": "Bilal Ahmed", "other_name": "Bilal Ahmed", "otherRole": "parent", "other_role": "parent", "lastMessage": "Thank you.", "last_message": "Thank you.", "lastAt": "2026-11-26 00:00:00", "last_at": "2026-11-26 00:00:00" } ] }
```
Error 404 if the teacher does not exist.

#### GET /api/admin/threads
Auth: admin only. One entry per teacher-parent message pair, with the latest message.
Response 200: `{ "threads": [ { "teacherId": 2, "teacher_id": 2, "teacherName": "Fatima Ali", "teacher_name": "Fatima Ali", "parentId": 3, "parent_id": 3, "parentName": "Bilal Ahmed", "parent_name": "Bilal Ahmed", "lastMessage": "Thank you.", "last_message": "Thank you.", "lastAt": "2026-11-26 00:00:00", "last_at": "2026-11-26 00:00:00" } ] }`

#### GET /api/admin/threads/:teacherId/:parentId
Auth: admin only. The full message thread between one teacher and one parent, oldest first.
Response 200: `{ "messages": [ { "id": 1, "senderId": 2, "sender_id": 2, "senderName": "Fatima Ali", "sender_name": "Fatima Ali", "body": "Assalam-o-Alaikum.", "createdAt": "2026-11-26 00:00:00", "created_at": "2026-11-26 00:00:00" } ] }`
Error 404 if the teacher or parent does not exist.

### Courses and syllabus

#### POST /api/courses
Auth: admin only.
Request: `{ "name": "English", "subject": "English", "classId": 4, "teacherId": 2, "description": "Class 3 English course." }` (`teacherId` and `description` may be omitted).
Response 201: `{ "course": { "id": 1, "name": "English", "subject": "English", "classId": 4, "class_id": 4, "className": "Class 3", "class_name": "Class 3", "teacherId": 2, "teacher_id": 2, "teacherName": "Fatima Ali", "teacher_name": "Fatima Ali", "description": "Class 3 English course.", "createdBy": 1, "created_by": 1, "createdAt": "2026-11-26 00:00:00", "created_at": "2026-11-26 00:00:00", "topics": [ ] } }`
Errors: 404 if the class or teacher is not found.

#### GET /api/courses
Auth: admin sees all courses, a teacher sees only their assigned courses (courses they teach, or courses for their classes). Parents get 403. Every course includes its syllabus topics, `className` and `teacherName`.
Response 200: `{ "courses": [ { "id": 1, "name": "English", "subject": "English", "classId": 4, "class_id": 4, "className": "Class 3", "class_name": "Class 3", "teacherId": 2, "teacher_id": 2, "teacherName": "Fatima Ali", "teacher_name": "Fatima Ali", "description": null, "createdBy": 1, "created_by": 1, "createdAt": "2026-11-26 00:00:00", "created_at": "2026-11-26 00:00:00", "topics": [ { "id": 1, "courseId": 1, "course_id": 1, "position": 0, "title": "Reading", "details": "Pages 10 to 12." } ] } ] }`

#### GET /api/courses/:id
Auth: admin any course, a teacher only their assigned courses. Parents get 403.
Response 200: `{ "course": { } }` in the same shape as above. Error 404 if the course does not exist, 403 if a teacher asks for a course that is not theirs.

#### PUT /api/courses/:id
Auth: admin only. Any field may be omitted and is kept.
Request: `{ "name": "English", "subject": "English", "classId": 4, "teacherId": 2, "description": "Updated." }`
Response 200: `{ "course": { } }` in the same shape as above.

#### DELETE /api/courses/:id
Auth: admin only. Deletes the course and its syllabus topics.
Response 200: `{ "ok": true }`. Error 404 if the course does not exist.

#### POST /api/courses/:id/topics
Auth: admin only. Adds a syllabus topic at the end (`position` is one more than the current highest position).
Request: `{ "title": "Reading", "details": "Pages 10 to 12." }`
Response 201: `{ "topic": { "id": 1, "courseId": 1, "course_id": 1, "position": 0, "title": "Reading", "details": "Pages 10 to 12." } }`

#### DELETE /api/courses/:id/topics/:topicId
Auth: admin only.
Response 200: `{ "ok": true }`. Error 404 if the course or topic does not exist.

### Teaching logs

#### POST /api/teaching-logs
Auth: teacher for their own classes, admin for any class.
Request: `{ "date": "2026-11-26", "classId": 4, "courseId": 1, "subject": "English", "topic": "Reading", "notes": "Covered pages 10 to 12." }` (`date` defaults to today, `courseId`, `topic` and `notes` may be omitted). A `courseId` must belong to the given class, otherwise 400.
Response 201: `{ "teachingLog": { "id": 1, "teacherId": 2, "teacher_id": 2, "classId": 4, "class_id": 4, "courseId": 1, "course_id": 1, "date": "2026-11-26", "subject": "English", "topic": "Reading", "notes": "Covered pages 10 to 12.", "createdAt": "2026-11-26 00:00:00", "created_at": "2026-11-26 00:00:00" }, "teaching_log": { } }`

#### GET /api/teaching-logs?teacherId=&classId=&date=
Auth: admin sees any logs, a teacher sees only their own logs. Parents get 403. A teacher asking for another teacher id gets 403.
Response 200: `{ "teachingLogs": [ { "id": 1, "teacherId": 2, "teacher_id": 2, "classId": 4, "class_id": 4, "courseId": 1, "course_id": 1, "date": "2026-11-26", "subject": "English", "topic": "Reading", "notes": "Covered pages 10 to 12.", "createdAt": "2026-11-26 00:00:00", "created_at": "2026-11-26 00:00:00" } ], "teaching_logs": [ ] }`

#### DELETE /api/teaching-logs/:id
Auth: admin any log, a teacher only their own log.
Response 200: `{ "ok": true }`. Error 404 if the log does not exist.

### Notes files

Notes files live in the R2 bucket `dar-e-ilm-portal-files`, key `notes/<teacherId>/<epoch>-<filename>`. Uploads are at most 10 MB, teachers only, and only `pdf`, `png`, `jpg`, `jpeg`, `webp`, `doc`, `docx` files are allowed.

#### POST /api/notes-files/upload
Auth: teacher only. Multipart form data with fields `file` (the file), `title`, `classId` (required), `courseId`. The class must be one of the teacher own classes, otherwise 403. A `courseId` must exist and belong to the class, otherwise 404 or 400.
Response 201: `{ "file": { "id": 1, "title": "English notes", "filename": "english-notes.pdf", "mime": "application/pdf", "size": 12345, "createdAt": "2026-11-26 00:00:00", "created_at": "2026-11-26 00:00:00", "classId": 4, "class_id": 4, "courseId": 1, "course_id": 1 } }`
Errors: 400 if no file or no class is given, or the file type is not allowed ("Only pdf, png, jpg, jpeg, webp, doc and docx files are allowed."); 413 if the file is over 10 MB ("File is too large. Maximum size is 10 MB.").

#### GET /api/notes-files?teacherId=&classId=
Auth: admin sees any files, a teacher sees only their own files. Parents get 403. A teacher asking for another teacher id gets 403.
Response 200: `{ "files": [ { "id": 1, "teacherId": 2, "teacher_id": 2, "classId": 4, "class_id": 4, "courseId": 1, "course_id": 1, "title": "English notes", "filename": "english-notes.pdf", "r2Key": "notes/2/1795728000000-english-notes.pdf", "r2_key": "notes/2/1795728000000-english-notes.pdf", "mime": "application/pdf", "size": 12345, "createdAt": "2026-11-26 00:00:00", "created_at": "2026-11-26 00:00:00" } ] }`

#### GET /api/notes-files/:id/download
Auth: admin any file, a teacher only their own file. Parents get 403. Streams the file from R2 with its `Content-Type` and a `Content-Disposition: attachment` header.
Response 200: the file bytes. Error 404 if the file record, or the object in storage, does not exist.

#### DELETE /api/notes-files/:id
Auth: admin any file, a teacher only their own file. Also deletes the object from R2.
Response 200: `{ "ok": true }`. Error 404 if the file does not exist.

### Backup (admin only)

#### GET /api/admin/backup
Auth: admin only. Full JSON dump of everything: users, access_requests, classes, students, teacher_classes, parent_links, attendance, staff_attendance, homework, exams, marks, diary, notices, timetable, instructions, instruction_acks, messages, sessions, courses, syllabus_topics, teaching_logs, notes_files, fee_settings, fee_records, admissions, plus `school` and `exported_at`. Password hashes and salts are excluded from the dump.
Response 200: `{ "school": { }, "exported_at": "2026-11-26T00:00:00.000Z", "users": [ ], "students": [ ], "attendance": [ ] }`

#### GET /api/admin/backup/:register.csv
Auth: admin only. One CSV per register. `:register` is one of `users`, `students`, `attendance`, `staff_attendance`, `homework`, `exams`, `marks`, `diary`, `notices`, `timetable`, `courses`, `syllabus_topics`, `teaching_logs`, `notes_files`, `fee_settings`, `fee_records`, `admissions`. Examples: `/api/admin/backup/users.csv`, `/api/admin/backup/attendance.csv`. The users CSV excludes password hash and salt. An unknown register returns 404 "Register not found." An empty register returns an empty body with status 200.
Response 200, `Content-Type: text/csv`:
```csv
id,name,phone,role,status,created_at
1,Ahmad Hassan,03467969310,admin,active,2026-11-26 00:00:00
```

### Automated daily snapshots (admin only)

Every day at 02:00 PKT (21:00 UTC) the Worker cron takes a snapshot of the full database into the `backups` table and keeps only the newest 30 snapshots. A snapshot stores all 25 tables (`users`, `access_requests`, `classes`, `students`, `teacher_classes`, `parent_links`, `attendance`, `staff_attendance`, `homework`, `exams`, `marks`, `diary`, `notices`, `timetable`, `instructions`, `instruction_acks`, `messages`, `sessions`, `courses`, `syllabus_topics`, `teaching_logs`, `notes_files`, `fee_settings`, `fee_records`, `admissions`) as one JSON object of `{tableName: [rows]}`. Password hashes and salts are stripped from `users` and `access_requests` rows before storing, so no credential material ever lands in a snapshot.

#### GET /api/admin/backups
Auth: admin only. Lists snapshots newest first, with a per-table row count for each snapshot. The counts come from the stored snapshot JSON, not from the live tables.
Response 200: `{ "backups": [ { "id": 1, "createdAt": "2026-11-29T19:00:52.292Z", "tables": { "users": 3, "classes": 9, "students": 1 } } ] }`

#### POST /api/admin/backups/run
Auth: admin only. Takes a snapshot now and returns its summary.
Response 201: `{ "backup": { "id": 2, "createdAt": "2026-11-29T19:30:00.000Z", "tables": { "users": 3, "classes": 9, "students": 1 } } }`

#### POST /api/admin/backups/:id/restore
Auth: admin only. Replaces the current contents of every table in the snapshot with the snapshot rows, keeping their original ids, and returns the restored row count per table. Two tables are never restored: `sessions`, so nobody is logged out by a restore, and `backups` itself, so the snapshot store is never wiped. Users and access_requests rows in a snapshot carry no password hash or salt, so a restore keeps each row's live hash and salt; a restored row that no longer exists live gets an unusable placeholder and cannot log in until an admin resets its password.
Response 200: `{ "ok": true, "restored": { "users": 3, "classes": 9, "students": 1 } }`. Error 404 if the snapshot id does not exist.

### Google Drive one-click backup (admin only)

One-click backup to the school's Google Drive, from the Records tab. OAuth 2.0 with a Web application client and the `drive.file` scope only (`https://www.googleapis.com/auth/drive.file`). That scope is non-sensitive and lets the app see only files it created itself, so the Worker creates the folder "Dar-e-Ilm Portal Backups" in Drive itself; the user never pre-creates it. The folder id is stored in the `drive_settings` table (migration `0008_drive_settings.sql`) and reused; if the folder is deleted from Drive the Worker notices the stored id is gone and finds or re-creates the folder.

Setup (one time, by Muse, never in code): store three Worker secrets with `wrangler secret put`: `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`, `GOOGLE_DRIVE_REFRESH_TOKEN`. No secret value is stored in any file, and tokens are never logged. On each Drive operation the Worker exchanges the refresh token at `POST https://oauth2.googleapis.com/token` for a fresh access token, so no expiry is ever assumed. On a 401 from Drive the token is refreshed once and the call is retried once. If the token endpoint answers `invalid_grant`, the Worker stops and returns 503 "Google Drive needs reconnecting. Please repeat the one-time Drive setup."

Grace behavior when unconfigured (no secrets set yet): `GET /api/admin/drive/backups` still answers 200 with `{ "files": [], "connected": false }`, never an error, so the Records tab shows a calm note. `GET /api/admin/drive/status` answers 200 with `{ "connected": false }`. `POST /api/admin/drive/backup` and `POST /api/admin/drive/restore` answer 503 "Google Drive is not connected yet. Ask Muse to finish the one-time Drive setup." Other Drive failures answer 502 with the real Drive error message.

File format: each backup is a SQLite dump (`.sql`), the same complete export as the offsite D1 backup: schema plus rows for all 24 application tables (the same set as the daily snapshot, except `sessions`), one `INSERT` per row, file name `dar-e-ilm-portal-backup-YYYY-MM-DD-HHmm.sql` in PKT time, mimeType `application/sql` (retried once as `text/plain` if Drive rejects it), uploaded multipart into the "Dar-e-Ilm Portal Backups" folder. Password hashes and salts are NOT included for `users` and `access_requests`, by the same rule as the daily snapshots and the JSON backup: no credential material ever leaves the portal in a backup file. The schema still declares the columns, so the file applies cleanly to an empty database with `sqlite3`. Sessions are not included (live login tokens, never restored), nor are Cloudflare internal tables (`_cf_KV`, `d1_migrations`) or short lived password reset codes. A restore keeps each row's live password hash and salt; a user that only exists in the file gets an unusable placeholder and cannot log in until an admin resets the password. Live sessions always survive a restore.

#### GET /api/admin/drive/status
Auth: admin only. Reports whether Drive is configured (all three secrets present).
Response 200: `{ "connected": true }`

#### GET /api/admin/drive/backups
Auth: admin only. Lists the Drive backup files newest first. When Drive is not configured, answers 200 with `{ "files": [], "connected": false }`.
Response 200: `{ "files": [ { "id": "1AbC...", "name": "dar-e-ilm-portal-backup-2026-12-02-2240.sql", "size": "18234", "createdTime": "2026-12-02T17:40:00.000Z" } ], "connected": true }`

#### POST /api/admin/drive/backup
Auth: admin only. Builds the SQLite dump and uploads it to the "Dar-e-Ilm Portal Backups" folder in Drive, creating the folder first if needed.
Response 200: `{ "file": { "id": "1AbC...", "name": "dar-e-ilm-portal-backup-2026-12-02-2240.sql", "size": "18234", "createdTime": "2026-12-02T17:40:00.000Z", "webViewLink": "https://drive.google.com/file/d/1AbC.../view" } }`. Error 503 if Drive is not connected yet, 502 with the real Drive message on upload failure.

#### POST /api/admin/drive/restore
Auth: admin only. Body: `{ "fileId": "1AbC..." }`. Downloads the file from Drive, checks it is a Dar-e-Ilm portal backup with at least one user, parses its INSERT rows, and restores them through the same path as a snapshot restore (delete then insert in parent-first order, live passwords and live sessions kept). Files over 10 MB are refused. The frontend has no restore button for Drive files; it is added only once this endpoint is confirmed live.
Response 200: `{ "ok": true, "restored": { "users": 3, "classes": 9, "students": 1 } }`. Error 400 for a missing or malformed `fileId`, 404 if the file is not on Drive, 502 with the real message on download or parse failure.

### Fees

All money is PKR, integer rupees. No fee amount is invented anywhere: the admin sets the fee once per class, and until it is set the class has no fee setting and every student in it shows `feeSet: false` with `due: 0`. A fee record is one student for one month (`period` is `YYYY-MM`). Status is `unpaid` (paid 0), `partial` (paid something but less than due), or `paid` (paid at least the due amount). Status is always recomputed from the current class fee setting against the total paid, so changing the fee re-states every row; report counts only count students whose class has a fee set. Method is one of `cash`, `bank`, `online`, `other`.

#### GET /api/admin/fees/settings
Auth: admin only. All class fee settings.
Response 200: `{ "settings": [ { "id": 1, "classId": 15, "class_id": 15, "className": "Class 1", "class_name": "Class 1", "amount": 5000, "periodLabel": "Monthly", "period_label": "Monthly", "updatedBy": 29, "updated_by": 29, "updatedAt": "2026-11-29 18:51:10", "updated_at": "2026-11-29 18:51:10" } ] }`

#### PUT /api/admin/fees/settings
Auth: admin only. Set or change the fee for one class (upsert). Body: `{ "classId": 15, "amount": 5000, "periodLabel": "Monthly" }`. `periodLabel` is optional and defaults to `Monthly`. `amount` must be a whole number of rupees greater than 0, otherwise 400. Unknown class returns 404.
Response 200: `{ "setting": { } }` (same shape as one settings row).

#### GET /api/admin/fees/report?period=YYYY-MM&classId=
Auth: admin only. Every student in scope appears, one row each. `period` defaults to the current month in PKT. `classId` is optional and filters to one class. `due` is the class fee setting when set, else the existing record `amount_due`, else 0 with `feeSet: false`. `paid`, `status`, `paidAt`, `method` and `receiptNo` come from the fee record for that student and period when one exists. `id` is the `fee_records.id` when a record exists, and `null` when no record exists yet (the frontend only shows Edit/Delete when `id` is present).
Response 200:
```json
{ "period": "2026-11", "totals": { "due": 10000, "collected": 5000, "pending": 5000, "students": 2, "paidCount": 1, "partialCount": 0, "unpaidCount": 1 }, "rows": [ { "id": 1, "studentId": 12, "studentName": "QA-Fee Student", "classId": 15, "className": "Class 1", "period": "2026-11", "due": 5000, "paid": 5000, "status": "paid", "paidAt": "2026-11-29 18:51:11", "method": "cash", "receiptNo": "QA-R1", "feeSet": true } ] }
```

#### POST /api/admin/fees/payments
Auth: admin only. Record a payment for one student for one month. Body: `{ "studentId": 12, "period": "2026-11", "amountPaid": 2500, "method": "cash", "receiptNo": "QA-R1", "note": "" }`. `period` defaults to the current month in PKT when omitted. `amountPaid` must be a whole number of rupees greater than 0 and `method` must be `cash`, `bank`, `online` or `other`, otherwise 400. The due amount is the class fee setting, else the existing record `amount_due`; when neither exists the call fails with 400 "Fee not set for this class". Each call records one more payment: `amountPaid` is ADDED to the total already paid for the student and period, so instalments accumulate. Status is `paid` when the total paid is at least the due amount, else `partial`. A payment that would take the total above the due amount fails with 400 "Payment is more than the amount due." `paid_at` is the latest payment time.
Response 201: `{ "record": { "id": 1, "studentId": 12, "student_id": 12, "period": "2026-11", "period_key": "2026-11", "amountDue": 5000, "amount_due": 5000, "amountPaid": 2500, "amount_paid": 2500, "due": 5000, "paid": 2500, "status": "partial", "paidAt": "2026-11-29 18:51:11", "paid_at": "2026-11-29 18:51:11", "method": "cash", "receiptNo": "QA-R1", "receipt_no": "QA-R1", "note": "QA partial", "recordedBy": 29, "recorded_by": 29, "createdAt": "2026-11-29 18:51:11", "created_at": "2026-11-29 18:51:11", "updatedAt": "2026-11-29 18:51:11", "updated_at": "2026-11-29 18:51:11" } }`

#### PUT /api/admin/fees/records/:id
Auth: admin only. Correct a payment record. Body, all optional: `{ "amountPaid": 5000, "method": "cash", "receiptNo": "QA-R1", "note": "" }`. `amountPaid` must be a whole number of rupees, 0 or more. Status and `amount_due` are recomputed from `amountPaid` against the current class fee setting (falling back to the stored due when no fee is set). Setting `amountPaid` to 0 clears `paid_at` and returns the status to `unpaid`. Unknown record returns 404.
Response 200: `{ "record": { } }` (same shape as the payment record above).

#### DELETE /api/admin/fees/records/:id
Auth: admin only. Deletes one fee record. Unknown record returns 404.
Response 200: `{ "ok": true }`

#### GET /api/admin/fees/export?period=YYYY-MM
Auth: admin only. The full fee report for the period as CSV. `period` defaults to the current month in PKT. `classId` optionally filters to one class. Columns: student,class,period,due,paid,pending,status,fee_set,method,receipt_no,paid_at, plus a final TOTAL row.
Response 200, `Content-Type: text/csv`:
```csv
student,class,period,due,paid,pending,status,fee_set,method,receipt_no,paid_at
QA-Fee Student,Class 1,2026-11,5000,5000,0,paid,yes,cash,QA-R1,2026-11-29 18:51:11
TOTAL,,2026-11,5000,5000,0,,,,,
```

#### GET /api/teacher/fees?period=YYYY-MM
Auth: teacher only. Only the teacher's own classes (from `teacher_classes`). `period` defaults to the current month in PKT.
Response 200:
```json
{ "period": "2026-11", "classes": [ { "classId": 15, "class_id": 15, "className": "Class 1", "class_name": "Class 1", "totals": { "due": 10000, "collected": 5000, "pending": 5000, "students": 2 }, "students": [ { "studentId": 12, "student_id": 12, "name": "QA-Fee Student", "due": 5000, "paid": 5000, "status": "paid", "feeSet": true } ] } ] }
```

#### POST /api/teacher/fees/payments
Auth: teacher only. Record a payment for one student for one month, exactly like `POST /api/admin/fees/payments`, with one extra rule: the student must belong to one of the calling teacher's own classes (checked through `teacher_classes` joined to the student class), otherwise 403 "You can only record fees for students in your own classes." Body: `{ "studentId": 12, "period": "2026-11", "amountPaid": 2500, "method": "cash", "receiptNo": "QA-R1", "note": "" }`. `period` defaults to the current month in PKT when omitted. `amountPaid` must be a whole number of rupees greater than 0 and `method` must be `cash`, `bank`, `online` or `other`, otherwise 400. The due amount is the class fee setting, else the existing record `amount_due`; when neither exists the call fails with 400 "Fee not set for this class". Creates the student and period record or updates the existing one. Status is `paid` when the total paid is at least the due amount, else `partial`. `paid_at` is the latest payment time. `recorded_by` is the teacher id. Teachers do not get edit or delete of fee records, that stays admin only.
Response 201: `{ "record": { } }` (same shape as the admin payment record above).

#### GET /api/parent/fees
Auth: parent only. Only the parent's linked children (from `parent_links`). `period` is always the current month in PKT. Each child carries the current month due, paid and status, plus the full payment history for that child.
Response 200:
```json
{ "children": [ { "studentId": 10, "student_id": 10, "name": "hassan", "className": "Class 1", "class_name": "Class 1", "period": "2026-11", "due": 5000, "paid": 0, "status": "unpaid", "feeSet": true, "history": [ { "period": "2026-11", "period_key": "2026-11", "due": 5000, "paid": 5000, "status": "paid", "paidAt": "2026-11-29 18:51:11", "paid_at": "2026-11-29 18:51:11", "method": "cash", "receiptNo": "QA-R1", "receipt_no": "QA-R1" } ] } ] }
```

### Admissions

Admissions arrive from the Google Admission Form sheet, pushed by the Apps Script in `admissions-apps-script.js` (install steps in `INSTALL.md`), or from a CSV import by the admin. Each admission is `pending` until the admin adds the child as a student (`added`) or dismisses it (`dismissed`). A stable SHA-256 fingerprint of the submission (`row_key`) means a re-send never creates a duplicate: a pending row is refreshed, a decided row is skipped.

#### POST /api/admissions/sync
No user login. Auth is the request header `X-Sync-Secret`, which must equal the Worker secret `ADMISSIONS_SYNC_SECRET` (set with `wrangler secret put ADMISSIONS_SYNC_SECRET`). When the secret is not configured in the Worker, the call fails with 503 "Admissions sync is not configured yet." A missing or wrong header fails with 401. Body is either `{ "rows": [ { "studentName": "", "fatherName": "", "dob": "", "contact": "", "className": "", "previousSchool": "", "rowKey": "" } ] }` or a single row object with the same fields. `rowKey` is optional and defaults to the SHA-256 hex of `studentName|fatherName|dob|contact|className`, lowercased and trimmed. Rows with no student name and no contact are skipped.
Response 200: `{ "received": 1, "created": 1, "updated": 0, "skipped": 0 }`

#### GET /api/admin/admissions?status=&q=
Auth: admin only. Optional `status` filter (`pending`, `added`, `dismissed`) and `q` search, which matches student name, father name, or contact.
Response 200: `{ "admissions": [ { "id": 1, "studentName": "QA-Admit One", "student_name": "QA-Admit One", "fatherName": "QA-Father One", "father_name": "QA-Father One", "dob": "2020-05-01", "contact": "0300-QA-1111", "className": "Class 1", "class_name": "Class 1", "previousSchool": "QA Updated School", "previous_school": "QA Updated School", "source": "sheet", "status": "pending", "receivedAt": "2026-11-29 18:51:49", "received_at": "2026-11-29 18:51:49", "decidedBy": null, "decided_by": null, "decidedAt": null, "decided_at": null } ] }`

#### POST /api/admin/admissions/:id/add-student
Auth: admin only. Body: `{ "classId": 15 }`. Creates the student in that class from the admission. When a parent user exists whose phone equals the admission contact (compared after stripping spaces, dashes and brackets), that parent is linked to the new student through `parent_links`. Sets the admission status to `added` with `decided_by` and `decided_at`. Fails with 400 when `classId` is missing or the admission has already been decided, and 404 for an unknown admission or class.
Response 201: `{ "student": { "id": 14, "name": "QA-Admit One", "classId": 15, "class_id": 15, "className": "Class 1", "class_name": "Class 1" }, "parentLinked": false, "parentName": null }`

#### POST /api/admin/admissions/:id/dismiss
Auth: admin only. Sets the admission status to `dismissed` with `decided_by` and `decided_at`. Fails with 400 when the admission has already been decided, and 404 for an unknown admission.
Response 200: `{ "ok": true }`

#### POST /api/admin/admissions/import
Auth: admin only. Body is either JSON `{ "csv": "..." }` or a raw `text/csv` body. The header row is matched case-insensitively, in any column order, with extra columns tolerated: Student Name, Father's Name, Date of Birth, Contact Number, Class, Previous School. Only Student Name is required; missing other columns import as empty. Quoted fields, embedded commas and quotes, and CRLF line endings are handled. Each row is upserted exactly like the sync, with source `csv`.
Response 200: `{ "received": 2, "created": 2, "updated": 0, "skipped": 0 }`

### Parent view

#### GET /api/parent/child
Auth: parent only. The linked child, or children, with today and monthly attendance, homework, report card, diary, notices, class timetable and class timings.
Response 200:
```json
{ "children": [ { "student": { "id": 7, "name": "Ayesha Bilal", "classId": 3, "className": "Class 2" }, "className": "Class 2", "todayAttendance": { "id": 1, "student_id": 7, "class_id": 3, "date": "2026-11-26", "status": "Present", "marked_by": 2, "marked_at": "2026-11-26 04:00:00", "markedAt": "2026-11-26 04:00:00", "marked_by_name": "Fatima Ali", "markedByName": "Fatima Ali", "created_at": "2026-11-26 00:00:00" }, "todayDate": "2026-11-26", "monthlyAttendance": [ ], "attendanceCounts": { "Present": 20, "Absent": 1, "Late": 0, "Leave": 0, "total": 21 }, "month": "2026-11", "homework": [ ], "diary": [ ], "reportCard": { }, "timetable": [ ], "timings": "8:00-1:30, Friday 8:00-12:00" } ], "notices": [ ], "school": { }, "timings": "8:00-1:30, Friday 8:00-12:00" }
```
`todayAttendance` is null if no record exists for today. Optional query `?month=YYYY-MM` selects the monthly attendance month, defaulting to the current month.

#### GET /api/parent/overview
Auth: parent only. Same data as `GET /api/parent/child`, shaped for one screen, with the same fields repeated under an `overview` key.
Response 200: `{ "overview": { "children": [ ], "notices": [ ], "school": { }, "timings": "8:00-1:30, Friday 8:00-12:00" }, "children": [ ], "notices": [ ], "school": { }, "timings": "8:00-1:30, Friday 8:00-12:00" }`

## Data model

Tables in `migrations/0001_init.sql`: users (id, name, phone UNIQUE, password_hash, salt, role, status active/inactive, created_at), sessions (token, user_id, expires_at), access_requests (id, name, phone, password_hash, salt, role, class_name, subject, child_name, child_class, status pending/approved/rejected, created_at, decided_at, decided_by), classes (id, name), students (id, name, class_id), teacher_classes (teacher_id, class_id), parent_links (parent_id, student_id), attendance (id, student_id, class_id, date, status Present/Absent/Late/Leave, marked_by, marked_at, created_at), staff_attendance (id, teacher_id, date, status, marked_by, marked_at), homework (id, class_id, teacher_id, title, details, due_date, created_at), exams (id, class_id, teacher_id, title, total_marks, date), marks (id, exam_id, student_id, marks_obtained), diary (id, class_id, teacher_id, text, date, created_at), notices (id, author_id, title, body, scope, created_at), timetable (id, class_id, teacher_id, day, subject, start_time, end_time), instructions (id, target_teacher_id NULL means all teachers, title, body, due_date, created_by, created_at), instruction_acks (id, instruction_id, teacher_id, ack_at), messages (id, sender_id, receiver_id, body, created_at, read_at).

Tables in `migrations/0002_admin_email.sql`: users gains `email` (unique where set, admin login id).

Tables in `migrations/0003_v4.sql`: attendance and staff_attendance gain `marked_at` (backfilled from `created_at`); courses (id, name, subject, class_id, teacher_id, description, created_by, created_at), syllabus_topics (id, course_id, position, title, details), teaching_logs (id, teacher_id, class_id, course_id, date, subject, topic, notes, created_at), notes_files (id, teacher_id, class_id, course_id, title, filename, r2_key, mime, size, created_at). Notes file bytes live in the R2 bucket `dar-e-ilm-portal-files`, binding `FILES`, under `notes/<teacherId>/<epoch>-<filename>`.

Tables in `migrations/0004_fees.sql`: fee_settings (id, class_id UNIQUE, amount in PKR, period_label default Monthly, updated_by, updated_at), fee_records (id, student_id, period_key YYYY-MM, amount_due, amount_paid default 0, status unpaid/partial/paid, paid_at, method cash/bank/online/other, receipt_no, note, recorded_by, created_at, updated_at, UNIQUE student_id and period_key).

Tables in `migrations/0005_admissions.sql`: admissions (id, student_name, father_name, dob, contact, class_name, previous_school, source sheet/csv/manual, row_key UNIQUE, status pending/added/dismissed, received_at, decided_by, decided_at).

Tables in `migrations/0006_backups.sql`: backups (id, created_at, tables_json).

Tables in `migrations/0007_password_resets.sql`: password_resets (id, user_id, code_hash, salt, expires_at, attempts default 0, used default 0, created_at). Only the PBKDF2 hash of the 6-digit code is stored, never the code. access_requests gains `email` (saved at signup, copied onto the user at approval).

Tables in `migrations/0008_drive_settings.sql`: drive_settings (key, value). Holds the Google Drive folder id under key `folder_id`.

## Deploy notes

v4 deployed 2026-11-26. To deploy again, create the R2 bucket once if it does not exist, then run the D1 migration and deploy the Worker:
```
npx wrangler r2 bucket create dar-e-ilm-portal-files
npx wrangler d1 migrations apply dar-e-ilm-portal-db --remote
npx wrangler deploy
```
The frontend must call the Worker URL above and send the Bearer token from login on every authenticated request.

v5 (fees and admissions) deployed 2026-11-29, Worker version `3e5986c2-ff3a-4f2e-b807-7441e3dc9616`. R2 is still NOT enabled on the Cloudflare account (bucket create fails 403 code 10042, dashboard-only), so deploys still use the strip-and-restore workaround: temporarily remove the `[[r2_buckets]]` block from `wrangler.toml`, deploy, then restore the file byte-identical (md5 `dc6cbec796f07bef6fd572f0467bb936`). Never enable or create R2 from here. The admissions sync secret is set with `wrangler secret put ADMISSIONS_SYNC_SECRET` and must match the `SYNC_SECRET` Script Property in the Apps Script; see `INSTALL.md` for the install and rotation steps. No secret value is stored in any file.

Forgot password (migration `0007_password_resets.sql`) deploys with the same command, run from this directory:
```
npx wrangler d1 migrations apply dar-e-ilm-portal-db --remote
npx wrangler deploy
```
Email sending needs a Resend account first (manual setup, not done yet): create a free Resend account, verify the domain `dareilmcrediteducationsystem.com` in Resend, create an API key, then store it with `wrangler secret put RESEND_API_KEY`. Until the key is set, forgot-password answers 200 with a friendly "email sending is not set up" message and no code is created; the admin resets passwords directly from the Users tab instead. Cloudflare Email Sending is NOT used: its free plan only sends to verified destination addresses, so arbitrary teacher and parent emails are refused.
