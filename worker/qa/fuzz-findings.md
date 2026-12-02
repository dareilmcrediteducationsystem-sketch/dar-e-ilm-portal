# Fuzz findings — Dar-e-Ilm portal (Phase 3)

Log of everything the fuzz harness (`qa/fuzz.py`) found, per run, with
the fix for each bug. A `note` is an observation, not a bug.

Early shakeout runs (2026-12-02, before the harness was stable) are not
logged here: Cloudflare 1010s on the default Python user-agent, a
retry-duplicate on bootstrap (fixed: POSTs are never retried; bootstrap
recovers a 409 by looking the request up), and silent D1 cleanup
failures when no Cloudflare token was in the environment (fixed: loud
failures). The first real finding from those runs, kept here:

- **F1 — login with a non-string login ID returns HTTP 500.**
  `POST /api/login` with `login` as a number, object, array or boolean
  crashed on `.trim()` and answered the generic 500. A teacher or
  parent pasting a weird value (or a broken client sending a number)
  saw "Something went wrong on the server." instead of a clean
  "Email or phone number and password are required." / invalid
  credentials message. Fix: coerce/validate the login ID before
  `.trim()`.

## Run 3 — 2026-12-02 (pre-fix, live commit d1beed7; ~700 cases)

Full authenticated run (fuzz class/teacher/parent/student). 58 bug
findings, 6 notes; 21 of the 58 were a harness transport artifact
(`HTTP 0` for path segments containing a raw space — curl rejects the
URL before it is sent; fixed in the harness by percent-encoding the
path). The run stopped early in `phase_misc_writes` on a harness bug
(`"/api/instructions/999999/ack" % iid` — fixed), so Drive, account
lifecycle, random-input, sequence and notes-upload phases did not run
this time; they run in the post-fix re-run. Findings below are the
real ones; harness false positives (empty month/date/status meaning
"omitted", no-date attendance defaulting to today, the fee-phase
ordering that let an earlier case set the fee) are noted, not fixed
in the Worker.

- **F1 — login non-string login ID → 500** (cases 0-3: number, object,
  array, boolean). Fix: `String(body.login ?? body.phone ?? "")`.
- **F2 — null entries in attendance / marks → 500.** `entries: [null]`
  and `marks: [null]` crashed on `e.studentId`. Fix: reject a
  non-object entry with a clean 400.
- **F3 — timetable times never validated.** `25:00`, `abc`, `9:00`,
  `09:60`, end before start and end equal to start all stored with
  201, on create and on edit. `PUT /api/timetable` with `teacherId:
  "abc"` also crashed to 500 (NaN in the UPDATE bind); same latent
  500 in PUT courses / PUT students. Fix: `HH:MM` 24-hour check plus
  end-after-start on POST and on PUT (merged values), integer checks
  and existence checks on the merged class/teacher ids.
- **F4 — absurd numbers stored.** Exam `totalMarks: 1e21` stored as
  the float `1e+21`; fee amount `1e21` and `2^63` stored
  (`9223372036854776000`, precision lost). Fix: fee amounts are
  integer PKR 1..10000000, exam totals 1..100000.
- **F5 — invalid notice scope silently became `all`.** `scope:
  "nobody"` and `scope: 123` stored as `all`, so a teachers-only
  notice could leak to parents on a typo. Fix: unknown scope is a 400.
- **F6 — mistyped instruction target silently dropped.** Instructions
  `targetTeacherId: "abc"` became a broadcast to every teacher.
  Fix: a present-but-invalid id is a 400.
- **F7 — mistyped relation ids silently dropped.** Course `teacherId:
  "abc"` and teaching-log `courseId: "abc"` became null. Fix: a
  present-but-invalid id is a 400.
- **F8 — parent overview month not validated.** `?month=2026-13`,
  `garbage`, `2026-00` all answered 200 while every sibling endpoint
  rejects them. Fix: same `YYYY-MM` check as the other endpoints.
- **F9 — missing student/teacher answered 200 with empty data.**
  `GET /api/attendance/student/0|-1|999999`, `GET
  /api/timetable/teacher/0|-1|999999` (and the staff-attendance
  teacher endpoints) returned empty 200s. Fix: 404 when the
  student/teacher does not exist.
- **F10 — invalid list filters silently ignored.** `?role=bogus`,
  `?status=bogus` (admin users/admissions), `?teacherId=abc`
  (teaching-logs, notes-files), `?classId=abc` (students, homework,
  exams, diary, timetable, attendance) all answered 200. Fix: a
  garbage filter id is a 400.
- **F11 — string marks accepted.** `marksObtained: "50"` (a string)
  stored as 50, inconsistent with fees rejecting string amounts.
  Fix: marks and totals must be real JSON numbers.
- **F12 — 5000-character class name accepted.** Stored verbatim and
  breaks every list it appears in. Fix: names/titles/subjects/labels
  capped at 200 chars, free text at 10000.
- **F13 — year-0 / year-9999 dates accepted.** `0000-01-01` passed
  `isValidDate`. Fix: dates and months must be in 2000..2100.
- **Notes (not bugs):** far-future attendance (`9999-12-31`) is
  accepted by policy (now bounded by the 2000..2100 date rule);
  `?classId=abc` on list endpoints returned an empty 200 (now a 400
  per F10); empty `?month=` / `?date=` / `?status=` means "omitted"
  (kept); a payment with no fee set is a clean 400 (the run-3
  FEE-2/6b/8 alarms were harness order pollution, fixed in the
  harness by testing it before any fee-setting case).


## Run 2026-12-02 18:04 PKT (79 cases, 5 bugs, 13 notes)

- **PUB-2** [harness] `POST /api/setup case 3` — input `{'name': 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-3** [harness] `POST /api/setup malformed '{bad json'` — input `{bad json` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-3** [harness] `POST /api/setup malformed '12345'` — input `12345` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-4** [bug] `POST /api/login case 0` — input `{'login': 12345, 'password': 'x'}` — observed: HTTP 500 (generic server error) body={"error":"Something went wrong on the server. Please try again."} — expected: status in [400, 403], clean error
- **PUB-4** [bug] `POST /api/login case 1` — input `{'login': {'a': 1}, 'password': 'x'}` — observed: HTTP 500 (generic server error) body={"error":"Something went wrong on the server. Please try again."} — expected: status in [400, 403], clean error
- **PUB-4** [bug] `POST /api/login case 2` — input `{'login': ['0300'], 'password': 'x'}` — observed: HTTP 500 (generic server error) body={"error":"Something went wrong on the server. Please try again."} — expected: status in [400, 403], clean error
- **PUB-4** [bug] `POST /api/login case 3` — input `{'login': True, 'password': 'x'}` — observed: HTTP 500 (generic server error) body={"error":"Something went wrong on the server. Please try again."} — expected: status in [400, 403], clean error
- **PUB-4** [harness] `POST /api/login case 5` — input `{'login': '03000000000', 'password': 123456}` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-5** [harness] `POST /api/login malformed '[1,2]'` — input `[1,2]` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-5** [harness] `POST /api/login malformed '"str"'` — input `"str"` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-5** [harness] `POST /api/login malformed 'null'` — input `null` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-7** [harness] `POST /api/request-access {'subject': 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx'}` — input `{'subject': 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` — observed: {'harness_error': 'IncompleteRead(3307 bytes read, 2012 more expected)'} — expected: reachable API
- **PUB-8** [harness] `request-access parent no child` — input `parent` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-9** [harness] `request-access SQLi-looking name` — input `' OR 1=1 --` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-10** [harness] `POST /api/forgot-password case 3` — input `{'loginId': {'a': 1}}` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-12** [harness] `POST /api/reset-password case 4` — input `{'loginId': '', 'code': '', 'newPassword': ''}` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **PUB-13** [harness] `POST /api/admissions/sync` — input `` — observed: {'harness_error': 'Remote end closed connection without response'} — expected: reachable API
- **BOOT-2** [bug] `bootstrap teacher request` — input `03009994633` — observed: HTTP NETERR  — expected: 201

## Run 4 — 2026-12-02 (ABORTED, not a bug run)

Full run against the fixed Worker (version 3c820cbe). Bootstrap OK
(fuzz class 24, teacher 45, parent 46, student 26); public,
unauth/role and wrong-type phases clean. At the start of the date
phase every live session (both minted admin tokens, fuzz teacher and
fuzz parent) began returning 401 SESSION_EXPIRED, and the live DB was
found rolled back to exactly the baseline (users 3, classes 9,
students 1, sessions 4, backups 6; all fuzz rows gone). Cause was
external to this run: a full-DB restore (snapshot restores exclude
sessions, so this was a full-SQL restore, e.g. a Drive/offsite
restore test by the parallel Phase 2 work) executed mid-run. The
harness's own restore probes use only invalid ids and cannot trigger
a restore. The ~30 DATE-1/2/3 findings in /tmp/fuzz-full-4.log are
artifacts of the dead sessions, NOT bugs. Harness hardened after
this: an unexpected 401 SESSION_EXPIRED on a live token now raises
AuthDied and aborts the run to cleanup instead of flooding findings.

## Run 2026-12-02 18:42 PKT (80 cases, 0 bugs, 1 notes)

- **AUTH-DIED** [harness] `session died mid-run` — input `GET /api/me: session died mid-run (token garbage-...)` — observed: live session returned 401 SESSION_EXPIRED mid-run — expected: sessions stay alive for the whole run

Correction to the run above (run 5): the AUTH-DIED note was a harness
false positive. The guard fired on the role-matrix case that
deliberately sends token "garbage-token" and expects a 401. No live
session died. Guard fixed to fire only for the harness's own live
tokens (admin/teacher/parent session tokens).

## Run 2026-12-02 19:00 PKT (1107 cases, 2 bugs, 0 notes)

- **NOTE-1** [bug] `notes upload as nobody` — input `nobody` — observed: HTTP 403 error code: 1010
 — expected: status in [401]
- **NOTE-1** [bug] `notes upload as teacher` — input `teacher` — observed: HTTP 403 error code: 1010
 — expected: status in [500]

Correction to the run above (run 6): the 2 NOTE-1 "bugs" were a
harness bug, not a Worker bug. The notes-upload phase used
urllib.request, whose default User-Agent trips Cloudflare's 1010 bot
check, so the Worker never saw the requests. Fixed by sending the
same browser UA the curl transport uses. Run 6 also left one test
row behind (class 26, FuzzClass-7039: the API class delete refused
while a child row was still present, and cleanup stayed silent about
it). Deleted by exact id afterwards; harness hardened with a D1
fallback delete for tracked classes plus a post-cleanup leftover
verifier that reports survivors as harness findings. The run-6
cleanup also showed a second-pass "cleanup error" (AuthDied) because
cleanup runs twice and the second pass uses the already-deleted
admin token; cleanup API deletes now pass allow_dead=True.

## Run 2026-12-02 20:21 PKT (421 cases, 0 bugs, 3 notes)

- **AUTH-DIED** [harness] `session died mid-run` — input `POST /api/admin/fees/payments: session died mid-run (token 98e5a702...)` — observed: live session returned 401 SESSION_EXPIRED mid-run — expected: sessions stay alive for the whole run
- **CLEANUP** [harness] `D1 delete classes.id` — input `[33]` — observed: wrangler D1 delete failed; rows may remain — expected: clean delete of this run's rows
- **BASELINE-UNKNOWN** [harness] `baseline count query` — input `counts` — observed: could not read live counts; baseline unverified — expected: live counts equal BASELINE

Correction to the run above (run 8, ABORTED at 421 cases, NOT a clean
re-run): the AUTH-DIED was caused outside the run. A password_resets
row (id 2, user 29 admin, used=1, expires 2026-12-02T20:33:51Z) shows
an admin forgot-password reset was completed at ~01:18:51 PKT, and a
fresh admin session (7695d7ef8c, expiry 2027-01-01T20:19:27Z) was
created at ~01:19:27 PKT; password change invalidates other sessions,
so the minted token and the 4 pre-existing admin sessions all died at
once. No snapshot restore happened (backups still 1-6, unchanged).
The 421 cases before the abort were clean (0 bugs). The abort exposed
two real harness gaps, fixed in fuzz.py: (1) _d1_select used
json.loads() on the first "{" and always failed with "Extra data" on
this wrangler version, so the leftover verifier and the baseline check
returned [] and silently passed; fixed with raw_decode on the first
"[". (2) Students had no D1 fallback delete, and
students.class_id REFERENCES classes(id) has NO cascade, so with the
token dead the API student delete failed, student 32 survived, and
the class D1 delete failed FOREIGN KEY constraint failed; fixed with
a students D1 fallback before the classes fallback. Run-8 residue
(student 32, class 33) deleted by exact id afterwards; baseline
restored except sessions (now 1 live admin session, the post-reset
one) and password_resets (1, the parent's used admin reset row, left
alone). The sessions baseline is now recorded live at run start.

## Run 2026-12-02 20:53 PKT (1107 cases, 0 bugs, 0 notes)

Clean run. No unexpected results.

## Run 2026-12-03 03:04 PKT (1107 cases, 3 bugs, 2 notes)

- **ATT-LEAP** [bug] `attendance on 2028-02-29` — input `2028-02-29` — observed: HTTP 400 body={"error":"Attendance date cannot be in the future."} — expected: status in [200], clean error
- **ATT-UPSERT** [bug] `re-mark same student/day` — input `Late` — observed: HTTP 400 body={"error":"Attendance date cannot be in the future."} — expected: status in [200], clean error
- **ATT-READB** [bug] `attendance upsert read-back` — input `[]` — observed: expected exactly 1 Late row, got [] — expected: 1 row, status Late
- **BASELINE-MISMATCH** [harness] `baseline backups` — input `7` — observed: live backups=7, baseline 6 — expected: live counts equal BASELINE
- **BASELINE-MISMATCH** [harness] `baseline backups` — input `7` — observed: live backups=7, baseline 6 — expected: live counts equal BASELINE

## Run 2026-12-03 03:33 PKT (1107 cases, 0 bugs, 0 notes)

Clean run. No unexpected results.
