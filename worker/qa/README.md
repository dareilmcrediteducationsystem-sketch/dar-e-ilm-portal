# Fuzz harness (Phase 3)

Re-runnable fuzz + long-term-bug hunt for the Dar-e-Ilm portal Worker API.

## Run

```bash
# Full run (needs an admin session token; mint one for the run, delete it after).
# The token is passed by environment only and is never written to a file.
FUZZ_ADMIN_TOKEN=<admin session token> \
CLOUDFLARE_API_TOKEN=<cloudflare api token> \
python3 qa/fuzz.py

# Public endpoints only (no admin token needed).
python3 qa/fuzz.py --public-only

# Delete only this run's test rows (uses the state file from the run).
python3 qa/fuzz.py --cleanup-only --state /tmp/fuzz-state-<run>.json
```

Exit code 0 = clean run (no bugs; notes may still be listed).
Exit code 1 = at least one bug finding.

## What it does

- Public endpoints: setup, signup, login, forgot/reset password,
  admissions sync — wrong types, malformed JSON, empty bodies, SQL
  metacharacters, unicode, very long strings.
- Every authenticated endpoint with no token, a garbage token, a huge
  token, and the wrong role (teacher on admin routes, parent on
  teacher routes, and cross-user access to real data).
- Wrong-type / missing / extra fields on every write endpoint
  (fees, attendance, marks, homework, admissions, users, classes,
  timetable, diary, notices, messages, courses, logs, instructions).
- Time edges: 2028-02-29 (leap day, valid), 2027-02-29 / 2026-02-30
  (invalid), months 2026-13 / 2026-00, bad period formats, far-future
  dates.
- Random sequences of valid operations, then a read-back sweep.
- Drive endpoints (unconfigured: expect clean 503s), backup CSV
  registers, snapshot list/restore with invalid ids.
- Notes upload (R2 not configured: expect exactly the designed 500
  message).

## What counts as a finding

Any 500, any wrong 200 (an invalid action that succeeded), any silent
data corruption, any leaked internal detail (stack traces, SQL, table
names), any lying error message. `note` severity is an observation,
not a bug, and does not fail the run.

By design (asserted, not bugs): admissions sync 503 until its secret
is stored; notes upload/download 500 "File storage is not configured."
until R2 is enabled; Drive 503 until Google secrets exist;
forgot-password 200 generic message for unknown logins.

## Safety

- Polite: a few requests per second at most, short sleeps between calls.
- Test data only: one fuzz class, one fuzz teacher, one fuzz parent,
  one fuzz student, all tracked in `/tmp/fuzz-state-<run>.json` and
  deleted afterwards (API deletes first, then single-statement D1
  deletes of only this run's row ids, with D1 fallbacks for every
  content table in case the admin token dies mid-cleanup). Cleanup
  ends with two gates that report instead of passing silently: a
  per-table leftover check for every tracked id, and a live-count
  comparison against the known baseline (users 3, classes 9,
  students 1, sessions recorded live at run start minus the minted
  token, access_requests 4, fee_settings 0,
  fee_records 0, admissions 0, backups 6, pending 0). Real data is never touched:
  admin id 29, teacher id 30, parent id 33, classes 11-19, student
  hassan id 10. No wipe script is ever run; snapshot restore is never
  called with a real id.
- The admin session token used for the run is deleted in cleanup.

## Results

See `fuzz-findings.md` in this directory: one section per run, then a
fixed list with the code change for each bug.
