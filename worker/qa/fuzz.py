#!/usr/bin/env python3
"""Dar-e-Ilm portal fuzz harness (Phase 3, long-term-bug hunt).

Throws random / malformed / edge-case input at the LIVE Worker API and
logs every unexpected result: any 500, any wrong 200 (an invalid action
that succeeded), any silent data corruption, any leaked internal detail
(stack traces, SQL, table names), and any lying error message.

Run (from anywhere; python3, stdlib only):
    FUZZ_ADMIN_TOKEN=<admin session token> python3 qa/fuzz.py [--public-only]
    python3 qa/fuzz.py --cleanup-only        # delete only this run's test rows
    python3 qa/fuzz.py --cleanup-only --state /tmp/fuzz-state-<run>.json

The admin token is passed by environment only, never written to a file.
It must be a session token for the real admin account (minted for the
fuzz run and deleted afterwards); the harness never stores it.

Politeness: a few requests per second at most, short sleeps between
bursts, small batches. Nothing here hammers the API.

What is NOT a bug (by design, asserted as expected):
  * POST /api/admissions/sync -> 503 until ADMISSIONS_SYNC_SECRET is stored.
  * POST /api/notes-files/upload and GET .../download -> 500
    "File storage is not configured." until R2 is enabled.
  * Drive endpoints -> 503 DRIVE_NOT_CONNECTED until Google secrets exist.
  * POST /api/forgot-password -> 200 generic message for unknown logins,
    and a 1-minute rate limit per account (the harness calls it sparingly).

Findings are appended to qa/fuzz-findings.md next to this file and also
printed as JSON lines on stdout. Exit code 0 = clean run, 1 = findings.
State (ids created by this run, for cleanup) goes to /tmp/fuzz-state-*.json.
"""
import argparse
import json
import os
import random
import re
import sys
import time
import urllib.error
import urllib.request

BASE = "https://dar-e-ilm-portal-api.dareilmcrediteducationsystem.workers.dev"
SLEEP = 0.3

# Strings a user (or an attacker) could type into any form field.
NASTY_STRINGS = [
    "", " ", "' OR 1=1 --", "' OR '1'='1", "'; DROP TABLE users; --",
    '" OR 1=1 --', "\\", "\\\\", "\\n\\n", "a\nb\r\nc", "\t",
    "x" * 5000, "A" * 10000, "😀" * 200, "اردو ٹیسٹ", "ن",
    "null", "undefined", "NaN", "Infinity", "0", "-1", "1e10",
    "<script>alert(1)</script>", "{{7*7}}", "${jndi:ldap://x}",
    "test@example", "test@", "@example.com", "a@b", "0300-1234567",
    "  padded  ", "O'Brien", 'say "hi"', "back`tick", "semi;colon",
    "2026-02-29", "2028-02-29", "9999-12-31", "0001-01-01",
    "Class 1\x00", "a/b/c", "..", "../..", "%s%d%n", "%00",
]
NUMBERS = [-1, 0, 0.5, 1.5, -0.5, 1e3, 1e10, 1e21, 2**53, 2**63 - 1, 2**63,
           999999999999999999999, float("inf"), float("nan")]
BAD_DATES = ["2027-02-29", "2026-02-30", "2026-13-01", "2026-00-10",
             "2026-2-1", "26-02-01", "20260229", "2026/02/01", "tomorrow",
             "", "null", "2028-02-29", "2026-12-32", "0000-01-01",
             "9999-99-99", "2026-04-31"]
BAD_MONTHS = ["2026-13", "2026-00", "2026-2", "2026", "26-02", "2026-02-",
              "2028-02", "2027-02", "abcd-ef", "", "2026-02-01"]

LEAK_PATTERNS = [
    re.compile(p, re.I) for p in [
        r"SQLITE", r"D1_ERROR", r"ReferenceError", r"TypeError", r"SyntaxError",
        r"Traceback", r"\b at [A-Za-z_$]+\s*\(", r"Error: ",
        r"UNIQUE constraint", r"FOREIGN KEY", r"no such table",
        r"no such column", r"Cloudflare", r"workers\.dev",
        r"password_hash", r"\bsalt\b.{0,20}=", r"BEGIN EXTERNAL",
    ]
]


class AuthDied(Exception):
    """A session that was alive at bootstrap died mid-run (e.g. an
    external restore wiped the sessions table). Continuing would log a
    flood of bogus 401 findings, so the run aborts to cleanup."""


class Harness:
    def __init__(self, admin_token=None, state_path=None, seed=20261202):
        self.admin_token = admin_token
        self.rng = random.Random(seed)
        self.cases = 0
        self.findings = []
        self.state_path = state_path or "/tmp/fuzz-state-%d.json" % int(time.time())
        self.state = {"created": {"classes": [], "students": [], "users": [],
                                  "requests": [], "exams": [], "homework": [],
                                  "diary": [], "notices": [], "courses": [],
                                  "topics": [], "logs": [], "timetable": [],
                                  "messages": [], "instructions": [],
                                  "fee_records": [], "admissions": [],
                                  "attendance": [], "staff_attendance": []},
                      "tokens": {}}
        self._load_state()

    def _load_state(self):
        if os.path.exists(self.state_path):
            try:
                with open(self.state_path) as f:
                    self.state = json.load(f)
            except Exception:
                pass

    def save_state(self):
        with open(self.state_path, "w") as f:
            json.dump(self.state, f, indent=2)

    # ---- HTTP (via curl: urllib drops ~1 in 6 connections to the
    # Cloudflare edge with RemoteDisconnected; curl is 30/30) ----
    def req(self, method, path, token=None, body=None, raw=None,
            headers=None, timeout=30, allow_dead=False):
        import urllib.parse
        # Percent-encode unsafe characters in the path (a raw space can
        # never travel in a request line); the Worker still sees the
        # decoded segment, so "1; DROP TABLE ..." still reaches the API.
        url = BASE + urllib.parse.quote(path, safe="/:?&=#%+;,@")
        data = None
        if raw is not None:
            data = raw.encode() if isinstance(raw, str) else raw
        elif body is not None:
            data = json.dumps(body).encode()
        hdrs = {"Content-Type": "application/json",
                "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                              "(KHTML, like Gecko) Chrome/120.0 Safari/537.36 "
                              "Dar-e-Ilm-Fuzz/1.0"}
        if token:
            hdrs["Authorization"] = "Bearer " + token
        if headers:
            hdrs.update(headers)
        # Transient network resets are retried only for idempotent
        # methods. A POST is never retried: the first attempt may have
        # landed server-side, and a retry would create a duplicate row
        # (this bit the bootstrap once: lost 201, retried, got 409).
        # A POST that fails this way is reported as NETERR (harness
        # severity, never a bug) and any row it created is swept by the
        # manual post-run check.
        retryable = method in ("GET", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS")
        attempts = 3 if retryable else 1
        last_exc = None
        status, text = None, ""
        for attempt in range(attempts):
            try:
                status, text = self._curl(method, url, hdrs, data, timeout)
                break
            except Exception as e:
                last_exc = e
                time.sleep(1.0 * (attempt + 1))
                continue
        if status is None:
            return ("NETERR", {"harness_error": str(last_exc)})
        time.sleep(SLEEP)
        try:
            parsed = json.loads(text) if text else {}
        except Exception:
            parsed = {"_raw": text}
        parsed["_http_status"] = status
        parsed["_raw_text"] = text[:2000]
        # A live session must never die mid-run. If it does, something
        # outside this run touched the DB (a restore wipes sessions);
        # abort instead of logging a flood of bogus 401 findings.
        # Only the harness's own live tokens count: phases deliberately
        # send garbage tokens and expect a 401 for those.
        # Calls that knowingly use a dead token pass allow_dead=True.
        if token and not allow_dead and status == 401 and \
                parsed.get("code") == "SESSION_EXPIRED" and \
                token in {self.admin_token, self.teacher_token,
                          self.parent_token}:
            raise AuthDied("%s %s: session died mid-run (token %.8s...)" % (
                method, path, token))
        return (status, parsed)

    @staticmethod
    def _curl(method, url, hdrs, data, timeout):
        import subprocess
        import tempfile
        args = ["curl", "-s", "-S", "--max-time", str(timeout),
                "-w", "\n__STATUS__:%{http_code}", "-X", method, url]
        for k, v in hdrs.items():
            args += ["-H", "%s: %s" % (k, v)]
        tmp = None
        try:
            if data is not None:
                tmp = tempfile.NamedTemporaryFile(delete=False)
                tmp.write(data)
                tmp.close()
                args += ["--data-binary", "@" + tmp.name]
            proc = subprocess.run(args, capture_output=True, text=True,
                                  timeout=timeout + 15)
            out = proc.stdout or ""
            if "\n__STATUS__:" in out:
                body, marker = out.rsplit("\n__STATUS__:", 1)
                return int(marker.strip().split()[0]), body
            raise RuntimeError("curl gave no status (rc=%s stderr=%s)" % (
                proc.returncode, (proc.stderr or "")[:200]))
        finally:
            if tmp is not None:
                try:
                    os.unlink(tmp.name)
                except Exception:
                    pass

    # ---- findings ----
    def note(self, fid, where, inp, observed, expected, severity="bug"):
        rec = {"id": fid, "where": where, "input": str(inp)[:300],
               "observed": str(observed)[:500], "expected": expected,
               "severity": severity}
        self.findings.append(rec)
        print("FINDING %s [%s] %s | in=%s | got=%s | want=%s" % (
            fid, severity, where, rec["input"], rec["observed"], expected),
            flush=True)

    def check(self, fid, where, inp, status, body, ok_statuses,
              expect_leak_free=True, extra_bad=None):
        """ok_statuses: set of acceptable HTTP statuses for this input."""
        self.cases += 1
        if status == "NETERR":
            self.note(fid, where, inp, body, "reachable API", "harness")
            return False
        # A create that unexpectedly succeeded still leaves a row behind:
        # track it so cleanup removes it.
        if status == 201:
            self._track_created(body)
        bad = None
        if status == 500:
            bad = "HTTP 500 (generic server error)"
        elif status not in ok_statuses:
            bad = "HTTP %s" % status
        if bad is None and expect_leak_free:
            leak = self.leak_scan(body.get("_raw_text", ""))
            if leak:
                bad = "leaked internals: %s" % leak
        if bad is None and extra_bad:
            bad = extra_bad(body)
        if bad:
            self.note(fid, where, inp, "%s body=%s" % (bad, body.get("_raw_text", "")[:300]),
                      "status in %s, clean error" % sorted(ok_statuses))
            return False
        return True

    @staticmethod
    def leak_scan(text):
        for pat in LEAK_PATTERNS:
            m = pat.search(text or "")
            if m:
                return m.group(0)[:80]
        return None

    def _track_created(self, body):
        """Remember a row a 201 just created, so cleanup can delete it even
        when the case expected an error (wrong-200 creates)."""
        shapes = (("class", "classes"), ("student", "students"),
                  ("course", "courses"), ("notice", "notices"),
                  ("instruction", "instructions"),
                  ("homework", "homework"), ("exam", "exams"),
                  ("diary", "diary"), ("timetable", "timetable"),
                  ("teachingLog", "logs"), ("teaching_log", "logs"),
                  ("message", "messages"), ("record", "fee_records"),
                  ("topic", "topics"))
        for key, kind in shapes:
            row = body.get(key)
            if isinstance(row, dict) and isinstance(row.get("id"), int):
                created = self.state["created"].setdefault(kind, [])
                if row["id"] not in created:
                    created.append(row["id"])

    def expect_error(self, fid, where, inp, status, body, ok=(400, 401, 403, 404, 409, 413)):
        return self.check(fid, where, inp, status, body, set(ok))

    def expect_ok(self, fid, where, inp, status, body, ok=(200, 201)):
        return self.check(fid, where, inp, status, body, set(ok))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--public-only", action="store_true")
    ap.add_argument("--cleanup-only", action="store_true")
    ap.add_argument("--state", default=None)
    ap.add_argument("--seed", type=int, default=20261202)
    args = ap.parse_args()
    token = os.environ.get("FUZZ_ADMIN_TOKEN")
    h = Harness(admin_token=token, state_path=args.state, seed=args.seed)
    if args.cleanup_only:
        cleanup(h)
        return 0 if not h.findings else 1
    try:
        run(h, public_only=args.public_only)
    finally:
        # Always clean up this run's test rows, even if a phase crashed.
        try:
            cleanup(h)
        except Exception as e:
            print("cleanup error: %s" % e, flush=True)
    h.save_state()
    bugs = [f for f in h.findings if f["severity"] == "bug"]
    notes = [f for f in h.findings if f["severity"] != "bug"]
    print("\n=== FUZZ DONE: %d cases, %d bugs, %d notes ===" % (h.cases, len(bugs), len(notes)))
    for f in h.findings:
        print(" - %s [%s] %s: %s" % (f["id"], f["severity"], f["where"], f["observed"][:200]))
    print("state: %s" % h.state_path)
    _append_findings_log(h, bugs, notes)
    return 1 if bugs else 0


def _append_findings_log(h, bugs, notes):
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fuzz-findings.md")
    lines = ["", "## Run %s (%d cases, %d bugs, %d notes)" % (
        time.strftime("%Y-%m-%d %H:%M PKT", time.localtime()), h.cases, len(bugs), len(notes)), ""]
    if not h.findings:
        lines.append("Clean run. No unexpected results.")
    for f in h.findings:
        lines.append("- **%s** [%s] `%s` — input `%s` — observed: %s — expected: %s" % (
            f["id"], f["severity"], f["where"], f["input"], f["observed"], f["expected"]))
    lines.append("")
    with open(path, "a") as fh:
        fh.write("\n".join(lines))
    print("findings log: %s" % path)


def _track(h, kind, ident):
    if ident is not None:
        h.state["created"].setdefault(kind, []).append(ident)
        h.save_state()


def bootstrap(h):
    """Create a fuzz class, a fuzz teacher and a fuzz parent through the API.
    Returns dict with ids/tokens. All rows are tracked for cleanup."""
    admin = h.admin_token
    suffix = "%04d" % (int(time.time()) % 10000)
    h.suffix = suffix
    st, cls = h.req("POST", "/api/classes", token=admin,
                    body={"name": "FuzzClass-" + suffix})
    if st != 201:
        h.note("BOOT-1", "bootstrap create fuzz class", {"name": "FuzzClass-" + suffix},
               "HTTP %s %s" % (st, cls.get("_raw_text", "")[:200]), "201 with a class", "bug")
        return None
    fuzz_class = cls["class"]["id"]
    _track(h, "classes", fuzz_class)
    h.fuzz_class = fuzz_class

    teacher_phone = "0300999" + suffix
    parent_phone = "0300998" + suffix
    h.teacher_phone, h.parent_phone = teacher_phone, parent_phone

    def _request_id_for(phone):
        st, rows = h.req("GET", "/api/admin/requests?status=pending", token=admin)
        if st != 200:
            return None
        for r in rows.get("requests", []):
            if r.get("phone") == phone:
                return r.get("id")
        return None

    st, r = h.req("POST", "/api/request-access",
                  body={"name": "Fuzz Teacher", "phone": teacher_phone,
                        "password": "fuzzpass1", "role": "teacher",
                        "className": "FuzzClass-" + suffix, "subject": "Maths"})
    if st == "NETERR":
        # The request may have landed despite the lost response.
        treq = _request_id_for(teacher_phone)
        if not treq:
            h.note("BOOT-2", "bootstrap teacher request", teacher_phone,
                   "network error and no matching pending request found",
                   "201 or a recoverable network error", "harness")
            return None
    elif st == 409:
        # A lost first attempt may already have created the request.
        treq = _request_id_for(teacher_phone)
        if not treq:
            h.note("BOOT-2", "bootstrap teacher request", teacher_phone,
                   "HTTP 409 but no matching pending request found",
                   "201 or a recoverable 409", "bug")
            return None
    elif st != 201:
        h.note("BOOT-2", "bootstrap teacher request", teacher_phone,
               "HTTP %s %s" % (st, r.get("_raw_text", "")[:200]), "201", "bug")
        return None
    else:
        treq = r["request"]["id"]
    _track(h, "requests", treq)
    st, r = h.req("POST", "/api/request-access",
                  body={"name": "Fuzz Parent", "phone": parent_phone,
                        "password": "fuzzpass1", "role": "parent",
                        "childName": "Fuzz Kid", "childClass": "FuzzClass-" + suffix})
    if st == "NETERR":
        preq = _request_id_for(parent_phone)
        if not preq:
            h.note("BOOT-3", "bootstrap parent request", parent_phone,
                   "network error and no matching pending request found",
                   "201 or a recoverable network error", "harness")
            return None
    elif st == 409:
        preq = _request_id_for(parent_phone)
        if not preq:
            h.note("BOOT-3", "bootstrap parent request", parent_phone,
                   "HTTP 409 but no matching pending request found",
                   "201 or a recoverable 409", "bug")
            return None
    elif st != 201:
        h.note("BOOT-3", "bootstrap parent request", parent_phone,
               "HTTP %s %s" % (st, r.get("_raw_text", "")[:200]), "201", "bug")
        return None
    else:
        preq = r["request"]["id"]
    _track(h, "requests", preq)
    st, r = h.req("POST", "/api/admin/requests/%d/approve" % treq, token=admin,
                  body={"classId": fuzz_class})
    if st != 200:
        h.note("BOOT-4", "bootstrap approve teacher", treq,
               "HTTP %s %s" % (st, r.get("_raw_text", "")[:200]), "200", "bug")
        return None
    teacher_id = r["user"]["id"]
    _track(h, "users", teacher_id)
    st, r = h.req("POST", "/api/admin/requests/%d/approve" % preq, token=admin,
                  body={"newStudentName": "Fuzz Kid",
                        "newStudentClassId": fuzz_class})
    if st != 200:
        h.note("BOOT-5", "bootstrap approve parent", preq,
               "HTTP %s %s" % (st, r.get("_raw_text", "")[:200]), "200", "bug")
        return None
    parent_id = r["user"]["id"]
    fuzz_student = r["student"]["id"]
    _track(h, "users", parent_id)
    _track(h, "students", fuzz_student)
    h.teacher_id, h.parent_id, h.fuzz_student = teacher_id, parent_id, fuzz_student
    st, r = h.req("POST", "/api/login",
                  body={"login": teacher_phone, "password": "fuzzpass1"})
    h.teacher_token = r.get("token") if st == 200 else None
    st, r = h.req("POST", "/api/login",
                  body={"login": parent_phone, "password": "fuzzpass1"})
    h.parent_token = r.get("token") if st == 200 else None
    if not h.teacher_token or not h.parent_token:
        h.note("BOOT-6", "bootstrap test logins", "teacher/parent",
               "teacher_token=%s parent_token=%s" % (bool(h.teacher_token), bool(h.parent_token)),
               "both logins 200 with tokens", "bug")
        return None
    h.state["tokens"] = {"teacher": h.teacher_token, "parent": h.parent_token}
    h.save_state()
    print("bootstrap ok: fuzz_class=%s teacher=%s parent=%s student=%s" %
          (fuzz_class, teacher_id, parent_id, fuzz_student), flush=True)
    return True


def run(h, public_only=False):
    phase_public(h)
    if public_only:
        return
    if not h.admin_token:
        h.note("BOOT-0", "admin token", "FUZZ_ADMIN_TOKEN unset",
               "no admin token, authenticated phases skipped",
               "admin token supplied for full run", "bug")
        return
    # Record the live session count before bootstrap creates the fuzz
    # sessions: cleanup must return to (this count - 1), the -1 being
    # the minted admin token it deletes.
    h.sessions_at_start = None
    _rows = _d1_select("SELECT COUNT(*) AS n FROM sessions;")
    if _rows:
        h.sessions_at_start = _rows[0].get("n")
    if not bootstrap(h):
        return
    try:
        phase_unauth_roles(h)
        phase_wrong_types(h)
        phase_dates(h)
        phase_path_ids(h)
        phase_fees(h)
        phase_timetable(h)
        phase_attendance_marks(h)
        phase_misc_writes(h)
        phase_drive_backup(h)
        phase_accounts(h)
        phase_random_inputs(h)
        phase_sequences(h)
        phase_notes_upload(h)
    except AuthDied as e:
        # Sessions died mid-run (external DB restore is the known cause:
        # run 4 on 2026-12-02 lost every session and every fuzz row to
        # one). Findings after that point would be bogus, so stop here;
        # main()'s finally still runs cleanup.
        print("AUTH DIED: %s -- aborting run, findings after this point would be bogus" % e, flush=True)
        h.note("AUTH-DIED", "session died mid-run", str(e),
               "live session returned 401 SESSION_EXPIRED mid-run",
               "sessions stay alive for the whole run", "harness")
        return
    cleanup(h)


# Live-DB baseline counts (real data). Cleanup must restore exactly
# these numbers; _verify_baseline() checks them at the end of cleanup
# and reports any mismatch as a harness finding instead of passing
# silently. users 29/30/33, classes 11-19, student hassan 10,
# requests 21+23 approved, 32+33 rejected, backups 1-6.
BASELINE = {"users": 3, "classes": 9, "students": 1, "sessions": 1,
            "access_requests": 4, "fee_settings": 0, "fee_records": 0,
            "admissions": 0, "backups": 6, "pending": 0}
# sessions is dynamic: recorded live at run start (see run()), because
# the count moves when anyone logs in/out. The old hardcoded 4 went
# stale on 2026-12-03 ~01:19 PKT, when an external admin password
# reset invalidated every admin session and left exactly 1 live.


def _is_fuzz_admission_name(name):
    """Admissions rows the CSV-import cases can create. The ' OR 1=1 --
    probe and the 5000-char name do NOT start with 'Fuzz', so a
    startswith check misses them (that is how admissions 12/13 survived
    run 7). Real admission names are never 200+ chars."""
    name = name or ""
    return name.startswith("Fuzz") or name == "' OR 1=1 --" or len(name) > 200


def _track_admission_rows(h, rows):
    for row in rows or []:
        if _is_fuzz_admission_name(row.get("studentName")) \
                and row.get("id") not in h.state["created"]["admissions"]:
            _track(h, "admissions", row["id"])


def _sweep_fuzz_rows(h):
    """Find fuzz rows the state file never learned about (a POST that
    returned NETERR may still have created its row; the run-7 residue
    had exactly this shape) by listing the admin endpoints and tracking
    anything with a fuzz marker. Needs a live admin token; silently
    skipped when the token is dead (the D1 fallbacks below still use
    the tracked ids)."""
    admin = h.admin_token
    if not admin:
        return
    try:
        st, rows = h.req("GET", "/api/admin/requests?status=pending",
                         token=admin, allow_dead=True)
        if st == 200:
            for r in rows.get("requests", []):
                if (r.get("phone") or "").startswith("030099") \
                        and r.get("id") not in h.state["created"]["requests"]:
                    _track(h, "requests", r["id"])
        st, rows = h.req("GET", "/api/admin/users", token=admin, allow_dead=True)
        if st == 200:
            for u in rows.get("users", []):
                if ((u.get("phone") or "").startswith("030099")
                        or (u.get("name") or "").startswith("Fuzz")) \
                        and u.get("id") not in h.state["created"]["users"]:
                    _track(h, "users", u["id"])
        st, rows = h.req("GET", "/api/classes", token=admin, allow_dead=True)
        if st == 200:
            for c in rows.get("classes", []):
                if (c.get("name") or "").startswith("FuzzClass-") \
                        and c.get("id") not in h.state["created"]["classes"]:
                    _track(h, "classes", c["id"])
        st, rows = h.req("GET", "/api/students", token=admin, allow_dead=True)
        if st == 200:
            for s in rows.get("students", []):
                if (s.get("name") or "").startswith("Fuzz") \
                        and s.get("id") not in h.state["created"]["students"]:
                    _track(h, "students", s["id"])
        st, rows = h.req("GET", "/api/admin/admissions", token=admin, allow_dead=True)
        if st == 200:
            _track_admission_rows(h, rows.get("admissions", []))
    except Exception as e:
        print("fuzz sweep skipped: %s" % e, flush=True)


def cleanup(h):
    """Delete ONLY this run's test rows, by exact id, API first then D1.
    Never touches real data (admin 29, teacher 30, parent 33, classes
    11-19, student hassan 10)."""
    admin = h.admin_token
    created = h.state.get("created", {})
    print("cleanup: state=%s" % h.state_path, flush=True)
    if not os.environ.get("CLOUDFLARE_API_TOKEN"):
        # Every D1 delete below needs this token; without it only the
        # API deletes run, and the residue survives silently.
        print("CLEANUP WARNING: CLOUDFLARE_API_TOKEN is not set -- D1 deletes cannot run; test rows may survive", flush=True)
        h.note("CLEANUP-NO-TOKEN", "D1 cleanup without Cloudflare token", "env",
               "CLOUDFLARE_API_TOKEN unset; all D1 deletes will fail",
               "Cloudflare token present for cleanup", "harness")
    # Pick up rows the state file never learned about (NETERR creates).
    _sweep_fuzz_rows(h)
    created = h.state.get("created", {})
    # Log the test sessions out through the API (deletes those rows).
    # These tokens may already be dead (e.g. after an external restore),
    # so a 401 there is not an abort.
    for tok in (h.state.get("tokens") or {}).values():
        if tok:
            h.req("POST", "/api/logout", token=tok, allow_dead=True)
    # Content rows through the API (DELETE endpoints). Cleanup runs
    # twice (run() ends with it and main()'s finally repeats it), and
    # the second pass runs after the minted admin token is deleted, so
    # a dead token here is fine, never an abort.
    def api_delete(path, token):
        st, b = h.req("DELETE", path, token=token, allow_dead=True)
        return st
    for kind, path_t in (("fee_records", "/api/admin/fees/records/%s"),
                         ("timetable", "/api/timetable/%s"),
                         ("logs", "/api/teaching-logs/%s"),
                         ("topics", None), ("courses", "/api/courses/%s"),
                         ("exams", "/api/exams/%s"),
                         ("homework", "/api/homework/%s"),
                         ("diary", "/api/diary/%s"),
                         ("notices", "/api/notices/%s"),
                         ("messages", "/api/messages/%s"),
                         ("instructions", None)):
        if path_t is None:
            continue
        for ident in list(created.get(kind, [])):
            api_delete(path_t % ident, admin)
    for ident in list(created.get("students", [])):
        api_delete("/api/students/%s" % ident, admin)
    for ident in list(created.get("classes", [])):
        api_delete("/api/classes/%s" % ident, admin)
    # D1 fallback for every content row the API pass may have missed.
    # A dead admin token makes every API delete above fail silently, and
    # that is how a whole run's rows survived once (run 7: users 51/52,
    # class 32, students 30/31, requests 68-70, fees, admissions and all
    # content rows left behind). Only this run's tracked ids, children
    # before parents. Attendance/marks/staff-attendance have no API
    # delete at all, so they are deleted here by their parent id.
    _d1_in("marks", "exam_id", created.get("exams", []), h)
    _d1_in("attendance", "student_id", created.get("students", []), h)
    _d1_in("homework", "id", created.get("homework", []), h)
    _d1_in("exams", "id", created.get("exams", []), h)
    _d1_in("diary", "id", created.get("diary", []), h)
    _d1_in("notices", "id", created.get("notices", []), h)
    _d1_in("messages", "id", created.get("messages", []), h)
    _d1_in("teaching_logs", "id", created.get("logs", []), h)
    _d1_in("timetable", "id", created.get("timetable", []), h)
    _d1_in("fee_records", "id", created.get("fee_records", []), h)
    _d1_in("syllabus_topics", "id", created.get("topics", []), h)
    _d1_in("courses", "id", created.get("courses", []), h)
    _d1_in("notes_files", "teacher_id", created.get("users", []), h)
    _d1_in("staff_attendance", "teacher_id", created.get("users", []), h)
    _d1_in("parent_links", "student_id", created.get("students", []), h)
    # Admissions created by this run (fuzz rows only, by id).
    _d1_in("admissions", "id", created.get("admissions", []), h)
    # Instructions have no API delete; remove this run's rows by id.
    _d1_in("instruction_acks", "instruction_id", created.get("instructions", []), h)
    _d1_in("instructions", "id", created.get("instructions", []), h)
    # Syllabus topics are cascade-deleted with their course above; make
    # sure no orphan survives.
    _d1_in("syllabus_topics", "id", created.get("topics", []), h)
    # Fee settings live only on the fuzz class; no API delete exists.
    for ident in list(created.get("classes", [])):
        _d1("DELETE FROM fee_settings WHERE class_id = %d;" % int(ident))
    # Test users / requests / links / reset codes: own rows only.
    uids = [int(x) for x in created.get("users", [])]
    if uids:
        for table, col in (("parent_links", "parent_id"),
                           ("teacher_classes", "teacher_id"),
                           ("staff_attendance", "teacher_id"),
                           ("password_resets", "user_id"),
                           ("sessions", "user_id")):
            _d1_in(table, col, uids, h)
        _d1_in("users", "id", uids, h)
    _d1_in("access_requests", "id", created.get("requests", []), h)
    # Last resort for classes the API refused (a 409 if a child row was
    # still present when the API delete ran: run 6 left FuzzClass-7039
    # behind this way). Students are deleted by D1 here first: they
    # have no D1 fallback above, and students.class_id REFERENCES
    # classes(id) with NO cascade, so a surviving student makes the
    # class delete fail with FOREIGN KEY constraint failed (run 8:
    # student 32 stranded class 33). Attendance/marks are already gone.
    _d1_in("students", "id", created.get("students", []), h)
    _d1_in("classes", "id", created.get("classes", []), h)
    # The minted admin session token for this run (env var, never in a file).
    tok = os.environ.get("FUZZ_ADMIN_TOKEN")
    if tok:
        _d1("DELETE FROM sessions WHERE token = '%s';" % tok.replace("'", "''"))
    # Snapshot created by the backups/run probe, if any.
    _d1_in("backups", "id", created.get("backups", []), h)
    _verify_cleanup(h)
    _verify_baseline(h)
    print("cleanup done (API deletes + own-row D1 deletes only)", flush=True)


def _verify_cleanup(h):
    """A leftover test row must be loud, not silent: check that none of
    this run's tracked ids survive in ANY table the run can write to.
    The old version checked only 6 tables, so content rows (homework,
    exams, attendance, marks, messages, courses, ...) survived
    unnoticed."""
    created = h.state.get("created", {})
    checks = [("classes", "id", created.get("classes", [])),
              ("students", "id", created.get("students", [])),
              ("users", "id", created.get("users", [])),
              ("fee_settings", "class_id", created.get("classes", [])),
              ("fee_records", "id", created.get("fee_records", [])),
              ("access_requests", "id", created.get("requests", [])),
              ("homework", "id", created.get("homework", [])),
              ("exams", "id", created.get("exams", [])),
              ("diary", "id", created.get("diary", [])),
              ("notices", "id", created.get("notices", [])),
              ("messages", "id", created.get("messages", [])),
              ("courses", "id", created.get("courses", [])),
              ("syllabus_topics", "id", created.get("topics", [])),
              ("teaching_logs", "id", created.get("logs", [])),
              ("timetable", "id", created.get("timetable", [])),
              ("admissions", "id", created.get("admissions", [])),
              ("backups", "id", created.get("backups", [])),
              ("instructions", "id", created.get("instructions", [])),
              ("attendance", "student_id", created.get("students", [])),
              ("marks", "exam_id", created.get("exams", [])),
              ("staff_attendance", "teacher_id", created.get("users", [])),
              ("password_resets", "user_id", created.get("users", [])),
              ("parent_links", "student_id", created.get("students", [])),
              ("teacher_classes", "teacher_id", created.get("users", [])),
              ("notes_files", "teacher_id", created.get("users", [])),
              ("sessions", "user_id", created.get("users", []))]
    for table, column, ids in checks:
        ids = sorted({int(x) for x in (ids or [])})
        if not ids:
            continue
        rows = _d1_select("SELECT %s FROM %s WHERE %s IN (%s);" % (
            column, table, column, ",".join(map(str, ids))))
        if rows:
            h.note("CLEANUP-LEFTOVER", "leftover %s.%s" % (table, column),
                   [r[column] for r in rows],
                   "these test rows survived cleanup",
                   "no test rows remain", "harness")
    # The minted admin session for this run must be gone too.
    tok = os.environ.get("FUZZ_ADMIN_TOKEN")
    if tok:
        rows = _d1_select(
            "SELECT token FROM sessions WHERE token = '%s';" % tok.replace("'", "''"))
        if rows:
            h.note("CLEANUP-LEFTOVER", "leftover minted admin session", tok[:8],
                   "the minted admin session token survived cleanup",
                   "no test sessions remain", "harness")


def _verify_baseline(h):
    """Final gate: live table counts must equal the known baseline
    exactly. A count above baseline means a test row survived somewhere
    (tracked or not); report it instead of passing silently."""
    rows = _d1_select(
        "SELECT (SELECT COUNT(*) FROM users) AS users,"
        " (SELECT COUNT(*) FROM classes) AS classes,"
        " (SELECT COUNT(*) FROM students) AS students,"
        " (SELECT COUNT(*) FROM sessions) AS sessions,"
        " (SELECT COUNT(*) FROM access_requests) AS access_requests,"
        " (SELECT COUNT(*) FROM fee_settings) AS fee_settings,"
        " (SELECT COUNT(*) FROM fee_records) AS fee_records,"
        " (SELECT COUNT(*) FROM admissions) AS admissions,"
        " (SELECT COUNT(*) FROM backups) AS backups,"
        " (SELECT COUNT(*) FROM access_requests WHERE status='pending') AS pending;")
    if not rows:
        h.note("BASELINE-UNKNOWN", "baseline count query", "counts",
               "could not read live counts; baseline unverified",
               "live counts equal BASELINE", "harness")
        return
    live = rows[0]
    # Sessions are dynamic: expected final count is the live count at
    # run start minus the minted admin token cleanup deletes. Any other
    # difference means a session appeared or vanished mid-run.
    want_sessions = getattr(h, "sessions_at_start", None)
    want_sessions = (want_sessions - 1) if isinstance(want_sessions, int) \
        else BASELINE["sessions"]
    for key, want in BASELINE.items():
        if key == "sessions":
            want = want_sessions
        got = live.get(key)
        if got != want:
            h.note("BASELINE-MISMATCH", "baseline %s" % key, got,
                   "live %s=%s, baseline %s" % (key, got, want),
                   "live counts equal BASELINE", "harness")
    print("baseline check: %s" % {k: live.get(k) for k in BASELINE}, flush=True)


def _d1_select(sql):
    """Single-statement D1 SELECT for the cleanup verifier. Returns the
    result rows (list of dicts), or [] on failure (failure is printed)."""
    import subprocess
    import json as _json
    env = dict(os.environ)
    try:
        proc = subprocess.run(["npx", "--yes", "wrangler", "d1", "execute",
                               "dar-e-ilm-portal-db", "--remote", "--command", sql],
                              cwd=os.path.expanduser("~/workspace/dar-e-ilm-portal-api"),
                              env=env, capture_output=True, text=True, timeout=120)
        # wrangler prints a JSON array with one object:
        # [{"results": [...], "success": ..., "meta": ...}]. A plain
        # json.loads() on the first "{" fails with "Extra data" on the
        # trailing "]" (that bug made the whole verifier return [] and
        # silently pass on run 8), so decode only the first value.
        out = proc.stdout
        idx = out.find("[")
        if idx < 0:
            print("cleanup verify got no JSON for %s" % sql, flush=True)
            return []
        dec = _json.JSONDecoder()
        data, _ = dec.raw_decode(out[idx:])
        obj = data[0] if isinstance(data, list) and data else {}
        return obj.get("results", []) or []
    except Exception as e:
        print("cleanup verify failed for %s: %s" % (sql, e), flush=True)
        return []


def _d1_in(table, column, ids, h=None):
    """One single-statement D1 delete for a set of this run's own row ids."""
    ids = [int(x) for x in (ids or [])]
    if not ids:
        return True
    ok = _d1("DELETE FROM %s WHERE %s IN (%s);" % (table, column, ",".join(map(str, ids))))
    if not ok and h is not None:
        h.note("CLEANUP", "D1 delete %s.%s" % (table, column), ids,
               "wrangler D1 delete failed; rows may remain",
               "clean delete of this run's rows", "harness")
    return ok


def _d1(sql):
    """Single-statement D1 delete for a fuzz-run row. Runs wrangler.
    Returns True on success; failures are printed loudly (a silent
    cleanup failure once left test requests behind)."""
    import subprocess
    env = dict(os.environ)
    try:
        proc = subprocess.run(["npx", "--yes", "wrangler", "d1", "execute",
                               "dar-e-ilm-portal-db", "--remote", "--command", sql],
                              cwd=os.path.expanduser("~/workspace/dar-e-ilm-portal-api"),
                              env=env, capture_output=True, text=True, timeout=120)
        if proc.returncode != 0:
            print("D1 cleanup FAILED (%s): %s" % (sql, (proc.stderr or proc.stdout or "")[:1000]),
                  flush=True)
            return False
        return True
    except Exception as e:
        print("D1 cleanup failed for %s: %s" % (sql, e), flush=True)
        return False


# ---------------------------------------------------------------- phases

def phase_public(h):
    print("phase: public endpoints", flush=True)
    # Health / status / unknown routes / wrong methods.
    for method, path, ok in [
            ("GET", "/api/health", (200,)), ("GET", "/api/status", (200,)),
            ("GET", "/api/nope", (404,)), ("GET", "/", (404,)),
            ("PATCH", "/api/classes", (404,)), ("DELETE", "/api/health", (404,)),
            ("GET", "/api/admin/users", (401,)), ("GET", "/api/me", (401,))]:
        st, b = h.req(method, path)
        h.expect_error("PUB-1", "%s %s unauthenticated" % (method, path), "", st, b, ok=ok)
    # Setup is already done: every shape must answer 400 (bad input) or 409,
    # never 500.
    for i, body in enumerate([
            {}, {"name": "x"}, {"name": 123, "email": 456, "password": 789},
            {"name": "x" * 5000, "email": "a@b.c", "password": "123456"},
            {"name": "A", "email": "not-an-email", "password": "123456"},
            {"name": "A", "email": "a@b.c", "password": "short"},
            {"name": "A", "email": "a@b.c", "password": "longenough123"},
            {"name": ["x"], "email": {"a": 1}, "password": True}]):
        st, b = h.req("POST", "/api/setup", body=body)
        h.expect_error("PUB-2", "POST /api/setup case %d" % i, body, st, b, ok=(400, 409))
    for raw in ["{bad json", "", "[1,2]", '"just a string"', "null", "12345"]:
        st, b = h.req("POST", "/api/setup", raw=raw)
        h.expect_error("PUB-3", "POST /api/setup malformed %r" % raw[:20], raw, st, b, ok=(400, 409))
    # Login: wrong types must be 400, never 500 (F1 was here).
    for i, body in enumerate([
            {"login": 12345, "password": "x"},
            {"login": {"a": 1}, "password": "x"},
            {"login": ["0300"], "password": "x"},
            {"login": True, "password": "x"},
            {"login": None, "password": "x"},
            {"login": "03000000000", "password": 123456},
            {"login": "03000000000", "password": ["x"]},
            {"login": "", "password": ""},
            {"login": "03000000000"},
            {"password": "x"},
            {},
            {"login": "x" * 5000, "password": "y" * 5000},
            {"login": "' OR 1=1 --", "password": "' OR 1=1 --"},
            {"login": "03000000000", "password": "wrongpass", "extra": "field"}]):
        st, b = h.req("POST", "/api/login", body=body)
        h.expect_error("PUB-4", "POST /api/login case %d" % i, body, st, b, ok=(400, 403))
    for raw in ["{bad json", "", "[1,2]", '"str"', "null"]:
        st, b = h.req("POST", "/api/login", raw=raw)
        h.expect_error("PUB-5", "POST /api/login malformed %r" % raw[:20], raw, st, b, ok=(400,))
    # Unknown phone: clean 400, no user-enumeration leak beyond the message.
    st, b = h.req("POST", "/api/login",
                  body={"login": "03000000000", "password": "whatever1"})
    h.expect_error("PUB-6", "POST /api/login unknown phone", "03000000000", st, b, ok=(400,))
    if "03000000000" in b.get("_raw_text", "") and "not found" in b.get("_raw_text", "").lower():
        h.note("PUB-6b", "login unknown phone", "03000000000",
               b.get("_raw_text", "")[:200], "generic invalid-credentials message", "note")
    # Request-access mutations.
    suffix = "%04d" % (int(time.time()) % 10000)
    base = {"name": "Fuzz Probe", "phone": "0300997" + suffix,
            "password": "fuzzpass1", "role": "teacher", "className": "Class 1"}
    for i, mut in enumerate([
            {"role": "admin"}, {"role": "ADMIN"}, {"role": ""}, {"role": 123},
            {"password": "short"}, {"password": 123456}, {"password": ""},
            {"phone": ""}, {"phone": 123}, {"name": ""}, {"name": 42},
            {"email": "not-an-email"}, {"email": 123},
            {"className": ""}, {"subject": "x" * 5000}]):
        body = dict(base)
        body.update(mut)
        if "phone" not in mut:
            # Unique phone per case, so a 201 in one case cannot 409 the next.
            body["phone"] = "0300997" + suffix + str(i)
        st, b = h.req("POST", "/api/request-access", body=body)
        h.expect_error("PUB-7", "POST /api/request-access %s" % mut, mut, st, b,
                       ok=(400, 409, 201))
        if st == 201:
            _track(h, "requests", b.get("request", {}).get("id"))
    # Parent without child fields must fail cleanly.
    st, b = h.req("POST", "/api/request-access",
                  body={"name": "P", "phone": "0300996" + suffix,
                        "password": "fuzzpass1", "role": "parent"})
    h.expect_error("PUB-8", "request-access parent no child", "parent", st, b, ok=(400,))
    # SQLi-looking name with a fresh phone: must be accepted verbatim (201)
    # and stored as data, never executed.
    st, b = h.req("POST", "/api/request-access",
                  body={"name": "' OR 1=1 --", "phone": "0300995" + suffix,
                        "password": "fuzzpass1", "role": "teacher",
                        "className": "Class 1"})
    if h.expect_ok("PUB-9", "request-access SQLi-looking name", "' OR 1=1 --", st, b, ok=(201,)):
        _track(h, "requests", b.get("request", {}).get("id"))
        if b.get("request", {}).get("name") != "' OR 1=1 --":
            h.note("PUB-9b", "request-access SQLi name stored", b.get("request"),
                   "stored name differs from input", "verbatim name", "bug")
    # Forgot / reset password.
    for i, body in enumerate([
            {"loginId": "03000000000"}, {"loginId": "nobody@example.com"},
            {"loginId": 12345}, {"loginId": {"a": 1}}, {"loginId": ""},
            {"login": "03000000000"}, {"phone": "03000000000"},
            {"loginId": "' OR 1=1 --"}]):
        st, b = h.req("POST", "/api/forgot-password", body=body)
        # Unknown login -> generic 200; empty -> 400. Never 500.
        h.check("PUB-10", "POST /api/forgot-password case %d" % i, body, st, b, {200, 400})
    st, b = h.req("POST", "/api/forgot-password", raw="{bad json")
    h.expect_error("PUB-11", "forgot-password malformed JSON", "{bad json", st, b, ok=(400,))
    for i, body in enumerate([
            {"loginId": "03000000000", "code": "000000", "newPassword": "newpass1"},
            {"loginId": "03000000000", "code": 123456, "newPassword": "newpass1"},
            {"loginId": "03000000000", "code": "000000", "newPassword": "short"},
            {"loginId": "03000000000", "code": "000000", "newPassword": 123456},
            {"loginId": "", "code": "", "newPassword": ""},
            {"loginId": "03000000000", "code": "000000"},
            {"loginId": "03000000000", "newPassword": "newpass1"}]):
        st, b = h.req("POST", "/api/reset-password", body=body)
        h.expect_error("PUB-12", "POST /api/reset-password case %d" % i, body, st, b, ok=(400,))
    # Admissions sync: secret not configured -> 503 by design, any body.
    for headers, raw in [
            ({}, '{"rows":[]}'),
            ({"X-Sync-Secret": "wrong"}, '{"rows":[]}'),
            ({"X-Sync-Secret": "wrong"}, "{bad json"),
            ({}, "")]:
        st, b = h.req("POST", "/api/admissions/sync", raw=raw, headers=headers)
        h.check("PUB-13", "POST /api/admissions/sync", raw[:20], st, b, {503})


def phase_unauth_roles(h):
    print("phase: unauthenticated + role matrix", flush=True)
    authed = [
        ("GET", "/api/me"), ("GET", "/api/classes"), ("GET", "/api/students"),
        ("GET", "/api/admin/users"), ("GET", "/api/admin/requests"),
        ("GET", "/api/admin/overview"), ("GET", "/api/admin/staff-report"),
        ("GET", "/api/admin/threads"), ("GET", "/api/admin/backups"),
        ("GET", "/api/admin/drive/status"), ("GET", "/api/admin/drive/backups"),
        ("GET", "/api/admin/fees/settings"), ("GET", "/api/admin/fees/report"),
        ("GET", "/api/admin/fees/export"), ("GET", "/api/admin/admissions"),
        ("GET", "/api/homework"), ("GET", "/api/exams"), ("GET", "/api/diary"),
        ("GET", "/api/notices"), ("GET", "/api/timetable"),
        ("GET", "/api/timetable/my-day"), ("GET", "/api/instructions"),
        ("GET", "/api/messages/threads"), ("GET", "/api/courses"),
        ("GET", "/api/teaching-logs"), ("GET", "/api/notes-files"),
        ("GET", "/api/staff-attendance"), ("GET", "/api/attendance/monthly?classId=12"),
        ("GET", "/api/parent/fees"), ("GET", "/api/teacher/fees"),
        ("GET", "/api/parent/overview"), ("GET", "/api/parent/child"),
        ("GET", "/api/report-card/10"), ("GET", "/api/attendance/student/10"),
        ("POST", "/api/logout"), ("POST", "/api/change-password"),
        ("POST", "/api/classes"), ("POST", "/api/students"),
        ("POST", "/api/attendance"), ("POST", "/api/homework"),
        ("POST", "/api/exams"), ("POST", "/api/diary"), ("POST", "/api/notices"),
        ("POST", "/api/timetable"), ("POST", "/api/instructions"),
        ("POST", "/api/messages"), ("POST", "/api/courses"),
        ("POST", "/api/teaching-logs"),
        ("POST", "/api/admin/backups/run"), ("POST", "/api/admin/drive/backup"),
        ("DELETE", "/api/classes/12"), ("DELETE", "/api/homework/1"),
        ("PUT", "/api/me/email"),
    ]
    for method, path in authed:
        st, b = h.req(method, path, body={} if method in ("POST", "PUT") else None)
        h.expect_error("AUTH-1", "%s %s no token" % (method, path), "no token", st, b, ok=(401,))
        if b.get("code") != "SESSION_EXPIRED" and st == 401:
            h.note("AUTH-1b", "%s %s no token" % (method, path), "no token",
                   "401 without SESSION_EXPIRED code: %s" % b.get("_raw_text", "")[:150],
                   "401 with code SESSION_EXPIRED", "bug")
        st, b = h.req(method, path, token="garbage-token-xyz",
                      body={} if method in ("POST", "PUT") else None)
        h.expect_error("AUTH-2", "%s %s garbage token" % (method, path), "garbage", st, b, ok=(401,))
        st, b = h.req(method, path, token="x" * 500,
                      body={} if method in ("POST", "PUT") else None)
        h.expect_error("AUTH-3", "%s %s huge token" % (method, path), "huge token", st, b, ok=(401,))
    # Role matrix: teacher token on admin endpoints -> 403; parent on
    # teacher-only -> 403; teacher on parent-only -> 403; parent on admin -> 403.
    admin_only = [("GET", "/api/admin/users"), ("GET", "/api/admin/requests"),
                  ("GET", "/api/admin/overview"), ("GET", "/api/admin/backups"),
                  ("GET", "/api/admin/drive/status"),
                  ("GET", "/api/admin/fees/settings"), ("GET", "/api/admin/admissions"),
                  ("POST", "/api/admin/backups/run"), ("POST", "/api/classes"),
                  ("POST", "/api/students"), ("POST", "/api/courses"),
                  ("POST", "/api/instructions"), ("POST", "/api/admin/drive/backup")]
    for method, path in admin_only:
        for tok, who in ((h.teacher_token, "teacher"), (h.parent_token, "parent")):
            st, b = h.req(method, path, token=tok,
                          body={} if method == "POST" else None)
            h.expect_error("ROLE-1", "%s %s as %s" % (method, path, who), who, st, b, ok=(403,))
    for method, path in [("GET", "/api/teacher/fees"), ("POST", "/api/teacher/fees/payments")]:
        st, b = h.req(method, path, token=h.parent_token,
                      body={} if method == "POST" else None)
        h.expect_error("ROLE-2", "%s %s as parent" % (method, path), "parent", st, b, ok=(403,))
    for method, path in [("GET", "/api/parent/fees"), ("GET", "/api/parent/overview")]:
        st, b = h.req(method, path, token=h.teacher_token)
        h.expect_error("ROLE-3", "%s %s as teacher" % (method, path), "teacher", st, b, ok=(403,))
    # Cross-access: test parent must NOT see the real student hassan (id 10).
    st, b = h.req("GET", "/api/report-card/10", token=h.parent_token)
    h.expect_error("ROLE-4", "parent report-card of hassan (id 10)", "10", st, b, ok=(403,))
    st, b = h.req("GET", "/api/attendance/student/10", token=h.parent_token)
    h.expect_error("ROLE-5", "parent attendance of hassan (id 10)", "10", st, b, ok=(403,))
    # Test teacher must NOT mark attendance for a real class they do not teach.
    st, b = h.req("POST", "/api/attendance", token=h.teacher_token,
                  body={"classId": 12, "date": "2026-12-02",
                        "entries": [{"studentId": 10, "status": "Present"}]})
    h.expect_error("ROLE-6", "teacher attendance for class 12 (not theirs)", "12", st, b, ok=(403,))
    # Test teacher must NOT see the real teacher's timetable.
    st, b = h.req("GET", "/api/timetable/teacher/30", token=h.teacher_token)
    h.expect_error("ROLE-7", "teacher timetable of teacher 30", "30", st, b, ok=(403,))
    # Admin preview of the real teacher is read-only and must work.
    st, b = h.req("GET", "/api/admin/teachers/30/preview", token=h.admin_token)
    h.expect_ok("ROLE-8", "admin preview of teacher 30", "30", st, b, ok=(200,))


def phase_wrong_types(h):
    print("phase: wrong-type / malformed bodies on write endpoints", flush=True)
    admin, teacher = h.admin_token, h.teacher_token
    fc = h.fuzz_class
    fs = h.fuzz_student
    # (fid, method, path, token, [bad bodies]) — every one must be a clean
    # 400/403/404, never 500.
    cases = [
        ("WT-01", "POST", "/api/classes", admin, [
            {}, {"name": ""}, {"name": 123}, {"name": ["x"]}, {"name": None},
            {"name": "x" * 5000}]),
        ("WT-02", "POST", "/api/students", admin, [
            {}, {"name": "Kid"}, {"name": "Kid", "classId": "abc"},
            {"name": "Kid", "classId": 0}, {"name": "Kid", "classId": 999999},
            {"name": "Kid", "classId": 1.5}, {"name": 123, "classId": fc},
            {"name": "", "classId": fc}, {"name": "Kid", "classId": None}]),
        ("WT-03", "POST", "/api/admin/assign-teacher", admin, [
            {}, {"teacherId": "abc", "classId": fc},
            {"teacherId": h.teacher_id, "classId": "abc"},
            {"teacherId": 999999, "classId": fc},
            {"teacherId": h.parent_id, "classId": fc},
            {"teacherId": 0, "classId": 0}]),
        ("WT-04", "POST", "/api/admin/link-parent", admin, [
            {}, {"parentId": "abc", "studentId": fs},
            {"parentId": h.parent_id, "studentId": "abc"},
            {"parentId": h.teacher_id, "studentId": fs},
            {"parentId": 999999, "studentId": fs}]),
        ("WT-05", "POST", "/api/homework", teacher, [
            {}, {"classId": fc}, {"title": "HW", "classId": "abc"},
            {"title": "HW", "classId": fc, "dueDate": "2027-02-29"},
            {"title": "HW", "classId": fc, "dueDate": "2026-13-01"},
            {"title": "HW", "classId": fc, "dueDate": 20261202},
            {"title": "", "classId": fc}, {"title": 123, "classId": fc},
            {"title": "HW", "classId": 999999}]),
        ("WT-06", "POST", "/api/diary", teacher, [
            {}, {"classId": fc, "text": "x", "date": "2027-02-29"},
            {"classId": fc, "text": "", "date": "2026-12-02"},
            {"classId": "abc", "text": "x"}, {"classId": fc, "text": 123}]),
        ("WT-07", "POST", "/api/notices", teacher, [
            {}, {"title": "T"}, {"body": "B"}, {"title": "", "body": "B"},
            {"title": 1, "body": 2}, {"title": "T", "body": "B", "scope": "nobody"},
            {"title": "T", "body": "B", "scope": 123}]),
        ("WT-08", "POST", "/api/exams", teacher, [
            {}, {"classId": fc, "title": "E", "totalMarks": 0},
            {"classId": fc, "title": "E", "totalMarks": -5},
            {"classId": fc, "title": "E", "totalMarks": 10.5},
            {"classId": fc, "title": "E", "totalMarks": 1e21},
            {"classId": fc, "title": "E", "totalMarks": 100, "date": "2027-02-29"},
            {"classId": "abc", "title": "E", "totalMarks": 100},
            {"classId": fc, "title": "", "totalMarks": 100}]),
        ("WT-09", "POST", "/api/instructions", admin, [
            {}, {"title": "T"}, {"body": "B"}, {"title": "", "body": "B"},
            {"title": "T", "body": "B", "dueDate": "2027-02-29"},
            {"title": "T", "body": "B", "targetTeacherId": "abc"},
            {"title": "T", "body": "B", "targetTeacherId": 999999},
            {"title": "T", "body": "B", "targetTeacherId": h.parent_id}]),
        ("WT-10", "POST", "/api/messages", teacher, [
            {}, {"receiverId": h.parent_id}, {"body": "hi"},
            {"receiverId": "abc", "body": "hi"},
            {"receiverId": 999999, "body": "hi"},
            {"receiverId": h.teacher_id, "body": "hi"},
            {"receiverId": h.parent_id, "body": ""},
            {"receiverId": h.parent_id, "body": 123},
            {"receiverId": 30, "body": "hi"}]),
        ("WT-11", "POST", "/api/courses", admin, [
            {}, {"name": "C", "subject": "S"},
            {"name": "C", "subject": "S", "classId": "abc"},
            {"name": "C", "subject": "S", "classId": fc, "teacherId": "abc"},
            {"name": "C", "subject": "S", "classId": fc, "teacherId": 999999},
            {"name": "C", "subject": "S", "classId": fc, "teacherId": h.parent_id},
            {"name": "", "subject": "S", "classId": fc}]),
        ("WT-12", "POST", "/api/teaching-logs", teacher, [
            {}, {"classId": fc, "subject": "S", "date": "2027-02-29"},
            {"classId": "abc", "subject": "S"},
            {"classId": fc, "subject": "", "date": "2026-12-02"},
            {"classId": fc, "subject": "S", "courseId": "abc"},
            {"classId": fc, "subject": "S", "courseId": 999999},
            {"classId": 999999, "subject": "S"}]),
        ("WT-13", "POST", "/api/staff-attendance", teacher, [
            {}, {"teacherId": h.teacher_id, "status": "Present", "date": "2027-02-29"},
            {"teacherId": h.teacher_id, "status": "present"},
            {"teacherId": h.teacher_id, "status": "Present "},
            {"teacherId": "abc", "status": "Present"},
            {"teacherId": 30, "status": "Present"},
            {"teacherId": h.parent_id, "status": "Present"}]),
        ("WT-14", "PUT", "/api/me/email", teacher, [
            {}, {"email": 123}, {"email": "not-an-email"}, {"email": "a@b"},
            {"email": "dareilmcrediteducationsystem@gmail.com"},
            {"email": "x" * 5000}]),
        ("WT-15", "PUT", "/api/admin/users/%d" % h.teacher_id, admin, [
            {}, {"name": ""}, {"name": 123}, {"phone": ""}, {"phone": 123},
            {"email": "bad"}, {"email": 123},
            {"phone": h.parent_phone}, {"email": "dareilmcrediteducationsystem@gmail.com"}]),
        ("WT-16", "POST", "/api/admin/users/%d/reset-password" % h.teacher_id, admin, [
            {}, {"newPassword": "short"}, {"newPassword": 123456},
            {"newPassword": ""}]),
        ("WT-17", "POST", "/api/change-password", teacher, [
            {}, {"currentPassword": "x"}, {"newPassword": "newpass1"},
            {"currentPassword": "fuzzpass1", "newPassword": "short"},
            {"currentPassword": "fuzzpass1", "newPassword": 123456},
            {"currentPassword": 123, "newPassword": "newpass1"},
            {"currentPassword": "wrongpass", "newPassword": "newpass1"}]),
    ]
    for fid, method, path, tok, bodies in cases:
        for i, body in enumerate(bodies):
            st, b = h.req(method, path, token=tok, body=body)
            # A 201 for a plainly-valid-but-weird body (e.g. scope coercion)
            # is acceptable only where noted; default expectation is an error.
            h.expect_error("%s-%d" % (fid, i), "%s %s %s" % (method, path, body),
                           body, st, b, ok=(400, 403, 404, 409))
    # Malformed JSON / empty / non-object bodies on write endpoints.
    for method, path, tok in [
            ("POST", "/api/classes", admin), ("POST", "/api/homework", teacher),
            ("POST", "/api/attendance", teacher), ("POST", "/api/messages", teacher),
            ("PUT", "/api/me/email", teacher),
            ("POST", "/api/admin/fees/payments", admin)]:
        for raw in ["{bad json", "", "[1,2]", '"str"', "null"]:
            st, b = h.req(method, path, token=tok, raw=raw)
            h.expect_error("WT-MAL", "%s %s raw %r" % (method, path, raw[:12]),
                           raw, st, b, ok=(400, 403, 404))
    # Approve with garbage ids must be clean 400/404, never 500.
    for body in [{"classId": "abc"}, {"classId": 0}, {"classId": 999999},
                 {"classId": 1.5}, {"classId": None}]:
        st, b = h.req("POST", "/api/admin/requests/999999/approve",
                      token=admin, body=body)
        h.expect_error("WT-APPR", "approve missing request %s" % body, body, st, b,
                       ok=(400, 404, 409))


def phase_dates(h):
    print("phase: date / month edges", flush=True)
    admin, teacher = h.admin_token, h.teacher_token
    fc = h.fuzz_class
    # Month params: invalid months must be 400; 2028-02 (leap Feb) is valid.
    for month in BAD_MONTHS:
        for path in ["/api/attendance/monthly?classId=%d&month=%s" % (fc, month),
                     "/api/admin/staff-report?month=%s" % month,
                     "/api/admin/fees/report?period=%s" % month,
                     "/api/admin/fees/export?period=%s" % month,
                     "/api/teacher/fees?period=%s" % month,
                     "/api/staff-attendance?month=%s" % month]:
            tok = teacher if "staff-report" not in path and "fees/report" not in path \
                and "fees/export" not in path else admin
            st, b = h.req("GET", path, token=tok)
            # Empty means omitted (the API defaults to the current month).
            ok = (200,) if month in ("2028-02", "2027-02", "") else (400,)
            h.check("DATE-1", "GET %s" % path, month, st, b, set(ok))
    # Date params on attendance reads.
    for date in BAD_DATES:
        st, b = h.req("GET", "/api/attendance?classId=%d&date=%s" % (fc, date),
                      token=teacher)
        # Empty means omitted (defaults to today); 2028-02-29 is a real
        # leap day; the rest must be rejected.
        ok = (200,) if date in ("2028-02-29", "") else (400,)
        h.check("DATE-2", "GET /api/attendance date=%s" % date, date, st, b, set(ok))
        st, b = h.req("GET", "/api/attendance/student/%d?month=%s" % (h.fuzz_student, date[:7]),
                      token=teacher)
        # month derived from the date string; only YYYY-MM valid months pass
        h.check("DATE-3", "GET attendance/student month=%s" % date[:7], date[:7],
                st, b, {200, 400})
    # Parent overview month is NOT validated by the sibling endpoint (check).
    for month in ["2026-13", "garbage", "2026-00"]:
        st, b = h.req("GET", "/api/parent/overview?month=%s" % month,
                      token=h.parent_token)
        h.check("DATE-4", "GET /api/parent/overview month=%s" % month, month,
                st, b, {400})
    # Teaching-logs date param.
    for date in ["2027-02-29", "2026-13-01", "garbage"]:
        st, b = h.req("GET", "/api/teaching-logs?date=%s" % date, token=teacher)
        h.expect_error("DATE-5", "teaching-logs date=%s" % date, date, st, b, ok=(400,))
    st, b = h.req("GET", "/api/teaching-logs?date=2028-02-29", token=teacher)
    h.expect_ok("DATE-6", "teaching-logs date=2028-02-29 (leap day)", "2028-02-29", st, b)
    # Staff-attendance day path with bad dates.
    for date in ["2027-02-29", "2026-13-01", "not-a-date"]:
        st, b = h.req("GET", "/api/staff-attendance/teacher/%d/day/%s" % (h.teacher_id, date),
                      token=teacher)
        h.expect_error("DATE-7", "staff-attendance day %s" % date, date, st, b, ok=(400,))


def phase_path_ids(h):
    print("phase: path-id fuzz", flush=True)
    admin, teacher = h.admin_token, h.teacher_token
    bad_ids = ["abc", "0", "-1", "1.5", "999999", "100000000000000000000",
               "1; DROP TABLE users; --", "12abc", "", "NaN", "Infinity"]
    get_paths = ["/api/classes/%s", "/api/students/%s", "/api/courses/%s",
                 "/api/report-card/%s", "/api/attendance/student/%s",
                 "/api/admin/teachers/%s/preview",
                 "/api/timetable/teacher/%s"]
    for tmpl in get_paths:
        for bad in bad_ids:
            if bad == "":
                continue
            st, b = h.req("GET", tmpl % bad, token=admin)
            h.expect_error("PATH-1", "GET " + tmpl % bad, bad, st, b,
                           ok=(400, 403, 404))
    del_paths = ["/api/classes/%s", "/api/students/%s", "/api/homework/%s",
                 "/api/exams/%s", "/api/diary/%s", "/api/notices/%s",
                 "/api/timetable/%s", "/api/attendance/%s",
                 "/api/staff-attendance/%s", "/api/messages/%s",
                 "/api/courses/%s", "/api/teaching-logs/%s",
                 "/api/notes-files/%s", "/api/admin/fees/records/%s"]
    for tmpl in del_paths:
        for bad in bad_ids:
            if bad == "":
                continue
            st, b = h.req("DELETE", tmpl % bad, token=admin)
            h.expect_error("PATH-2", "DELETE " + tmpl % bad, bad, st, b,
                           ok=(400, 403, 404))
    # Approve / reject / deactivate / reset-password with bad ids.
    for tmpl in ["/api/admin/requests/%s/approve", "/api/admin/requests/%s/reject",
                 "/api/admin/users/%s/deactivate", "/api/admin/users/%s/reactivate",
                 "/api/admin/users/%s/reset-password",
                 "/api/admin/admissions/%s/add-student",
                 "/api/admin/admissions/%s/dismiss",
                 "/api/admin/backups/%s/restore"]:
        for bad in ["abc", "0", "-1", "1.5", "999999"]:
            st, b = h.req("POST", tmpl % bad, token=admin, body={})
            h.expect_error("PATH-3", "POST " + tmpl % bad, bad, st, b,
                           ok=(400, 403, 404, 409))
    # PUT with bad ids.
    for tmpl in ["/api/classes/%s", "/api/students/%s", "/api/courses/%s",
                 "/api/timetable/%s", "/api/admin/users/%s",
                 "/api/admin/fees/records/%s"]:
        for bad in ["abc", "1.5", "999999"]:
            st, b = h.req("PUT", tmpl % bad, token=admin, body={"name": "x"})
            h.expect_error("PATH-4", "PUT " + tmpl % bad, bad, st, b,
                           ok=(400, 403, 404))
    # Query-param fuzz on list endpoints. Strict group: an invalid filter
    # value must be rejected (400/403/404), like /api/admin/requests does.
    for path in ["/api/attendance?date=garbage",
                 "/api/attendance", "/api/messages", "/api/messages?withUserId=abc",
                 "/api/admin/requests?status=bogus",
                 "/api/admin/users?role=bogus",
                 "/api/admin/admissions?status=bogus",
                 "/api/admin/fees/report?classId=abc",
                 "/api/admin/fees/report?period=2026-13",
                 "/api/courses/abc", "/api/teaching-logs?teacherId=abc",
                 "/api/notes-files?teacherId=abc"]:
        st, b = h.req("GET", path, token=admin)
        h.expect_error("PATH-5", "GET " + path, path, st, b,
                       ok=(400, 403, 404))
    # Lenient group: a garbage class filter may return an empty list, but
    # must never 500. A 200 for a plainly invalid id is a note, not a bug.
    for path in ["/api/students?classId=abc", "/api/students?classId=999999",
                 "/api/students?classId=1.5", "/api/students?classId=",
                 "/api/homework?classId=abc", "/api/exams?classId=abc",
                 "/api/diary?classId=abc", "/api/messages?withUserId=999999"]:
        st, b = h.req("GET", path, token=admin)
        h.check("PATH-6", "GET " + path, path, st, b, {200, 400, 403, 404})
        if st == 200 and ("classId=abc" in path or "classId=1.5" in path):
            h.note("PATH-6b", "GET " + path, path,
                   "200 with empty list for an invalid class id",
                   "400 or empty list", "note")


def phase_fees(h):
    print("phase: fees", flush=True)
    admin, teacher = h.admin_token, h.teacher_token
    fc, fs = h.fuzz_class, h.fuzz_student
    # Payment with NO fee set must be a clean 400, never 500. This runs
    # BEFORE any fee-setting case below, so no earlier case can pollute it.
    st, b = h.req("POST", "/api/admin/fees/payments", token=admin,
                  body={"studentId": fs, "period": "2026-12",
                        "amountPaid": 1000, "method": "cash"})
    h.expect_error("FEE-2", "payment with no fee set", "no fee set", st, b, ok=(400,))
    # Fee settings: bad amounts. (An empty period label defaults to
    # "Monthly" by design.)
    for body in [
            {"classId": fc}, {"classId": "abc", "amount": 1000},
            {"classId": fc, "amount": 0}, {"classId": fc, "amount": -100},
            {"classId": fc, "amount": 10.5}, {"classId": fc, "amount": "1000"},
            {"classId": fc, "amount": 1e21}, {"classId": fc, "amount": 2**63},
            {"classId": 999999, "amount": 1000},
            {"classId": fc, "amount": 1000, "periodLabel": "x" * 5000}]:
        st, b = h.req("PUT", "/api/admin/fees/settings", token=admin, body=body)
        h.expect_error("FEE-1", "PUT fees/settings %s" % body, body, st, b,
                       ok=(400, 404))
    # Set a real fee on the FUZZ class only (tracked; deleted in cleanup).
    st, b = h.req("PUT", "/api/admin/fees/settings", token=admin,
                  body={"classId": fc, "amount": 5000, "periodLabel": "Monthly"})
    if not h.expect_ok("FEE-3", "set fee 5000 on fuzz class", "5000", st, b, ok=(200,)):
        return
    # Payment edges.
    for body in [
            {"studentId": fs, "period": "2026-12", "amountPaid": 0, "method": "cash"},
            {"studentId": fs, "period": "2026-12", "amountPaid": -100, "method": "cash"},
            {"studentId": fs, "period": "2026-12", "amountPaid": 10.5, "method": "cash"},
            {"studentId": fs, "period": "2026-12", "amountPaid": "1000", "method": "cash"},
            {"studentId": fs, "period": "2026-12", "amountPaid": 1e21, "method": "cash"},
            {"studentId": fs, "period": "2026-12", "amountPaid": 1000, "method": "bitcoin"},
            {"studentId": fs, "period": "2026-12", "amountPaid": 1000, "method": ""},
            {"studentId": fs, "period": "2026-13", "amountPaid": 1000, "method": "cash"},
            {"studentId": fs, "period": "2026-12", "amountPaid": 1000},
            {"studentId": "abc", "period": "2026-12", "amountPaid": 1000, "method": "cash"},
            {"studentId": 999999, "period": "2026-12", "amountPaid": 1000, "method": "cash"},
            {"studentId": 10, "period": "2026-12", "amountPaid": 1000, "method": "cash"}]:
        st, b = h.req("POST", "/api/admin/fees/payments", token=admin, body=body)
        # student 10 (hassan) has no fee set on his class -> 400 either way.
        h.expect_error("FEE-4", "admin payment %s" % body, body, st, b, ok=(400, 404))
    # Teacher payment for a student in another teacher's class -> 403.
    st, b = h.req("POST", "/api/teacher/fees/payments", token=teacher,
                  body={"studentId": 10, "period": "2026-12",
                        "amountPaid": 1000, "method": "cash"})
    h.expect_error("FEE-5", "teacher payment for hassan (not theirs)", "10", st, b,
                   ok=(400, 403, 404))
    # Valid partial payment, then overpayment must fail, then remainder.
    st, b = h.req("POST", "/api/admin/fees/payments", token=admin,
                  body={"studentId": fs, "period": "2026-12",
                        "amountPaid": 3000, "method": "cash"})
    if h.expect_ok("FEE-6", "partial payment 3000/5000", "3000", st, b, ok=(201,)):
        _track(h, "fee_records", b.get("record", {}).get("id"))
        h.fee_record_id = b["record"]["id"]
        if b["record"]["status"] != "partial" or b["record"]["paid"] != 3000:
            h.note("FEE-6b", "partial payment result", b.get("record"),
                   "status=%s paid=%s" % (b["record"].get("status"), b["record"].get("paid")),
                   "status partial, paid 3000", "bug")
    st, b = h.req("POST", "/api/admin/fees/payments", token=admin,
                  body={"studentId": fs, "period": "2026-12",
                        "amountPaid": 2001, "method": "cash"})
    h.expect_error("FEE-7", "overpayment 3000+2001 > 5000", "2001", st, b, ok=(400,))
    st, b = h.req("POST", "/api/admin/fees/payments", token=admin,
                  body={"studentId": fs, "period": "2026-12",
                        "amountPaid": 2000, "method": "cash"})
    if h.expect_ok("FEE-8", "remainder payment 2000/5000", "2000", st, b, ok=(201,)):
        if b["record"]["status"] != "paid" or b["record"]["paid"] != 5000:
            h.note("FEE-8b", "remainder payment result", b.get("record"),
                   "status=%s paid=%s" % (b["record"].get("status"), b["record"].get("paid")),
                   "status paid, paid 5000", "bug")
    # Fee record edit edges (admin only).
    rid = getattr(h, "fee_record_id", None)
    if rid:
        for body in [
                {"amountPaid": -1}, {"amountPaid": 10.5}, {"amountPaid": "5000"},
                {"amountPaid": 5001}, {"amountPaid": 1e21},
                {"method": "bitcoin"}, {"method": ""}, {"amountPaid": 0}]:
            st, b = h.req("PUT", "/api/admin/fees/records/%d" % rid,
                          token=admin, body=body)
            # amountPaid 0 is legal (sets unpaid) and method "" clears the
            # method (null), like receipt/note clearing elsewhere; the rest
            # must fail.
            ok = (200,) if body in ({"amountPaid": 0}, {"method": ""}) else (400, 404)
            h.check("FEE-9", "PUT fee record %s" % body, body, st, b, set(ok))
        # Restore the record to paid 5000 so the report stays consistent.
        st, b = h.req("PUT", "/api/admin/fees/records/%d" % rid, token=admin,
                      body={"amountPaid": 5000, "method": "cash"})
        h.expect_ok("FEE-9b", "restore fee record to 5000", "5000", st, b, ok=(200,))
    # Fee report / export / parent view consistency.
    st, b = h.req("GET", "/api/admin/fees/report?period=2026-12&classId=%d" % fc,
                  token=admin)
    if h.expect_ok("FEE-10", "fee report fuzz class", "2026-12", st, b, ok=(200,)):
        totals = b.get("totals", {})
        if totals.get("due") != 5000 or totals.get("collected") != 5000 \
                or totals.get("pending") != 0:
            h.note("FEE-10b", "fee report totals", totals,
                   "due=%s collected=%s pending=%s" % (totals.get("due"), totals.get("collected"), totals.get("pending")),
                   "due 5000 collected 5000 pending 0", "bug")
    st, b = h.req("GET", "/api/admin/fees/export?period=2026-12&classId=%d" % fc,
                  token=admin)
    h.expect_ok("FEE-11", "fee export fuzz class", "2026-12", st, b, ok=(200,))
    st, b = h.req("GET", "/api/parent/fees", token=h.parent_token)
    h.expect_ok("FEE-12", "parent fees view", "parent", st, b, ok=(200,))


def phase_timetable(h):
    print("phase: timetable", flush=True)
    admin, teacher = h.admin_token, h.teacher_token
    fc = h.fuzz_class
    bad = [
        {"classId": fc, "day": "Monday", "subject": "Maths", "startTime": "25:00", "endTime": "09:00"},
        {"classId": fc, "day": "Monday", "subject": "Maths", "startTime": "09:00", "endTime": "25:00"},
        {"classId": fc, "day": "Monday", "subject": "Maths", "startTime": "abc", "endTime": "09:00"},
        {"classId": fc, "day": "Monday", "subject": "Maths", "startTime": "9:00", "endTime": "10:00"},
        {"classId": fc, "day": "Monday", "subject": "Maths", "startTime": "10:00", "endTime": "09:00"},
        {"classId": fc, "day": "Monday", "subject": "Maths", "startTime": "09:00", "endTime": "09:00"},
        {"classId": fc, "day": "Monday", "subject": "Maths", "startTime": "09:60", "endTime": "10:00"},
        {"classId": fc, "day": "monday", "subject": "Maths", "startTime": "09:00", "endTime": "10:00"},
        {"classId": fc, "day": "Funday", "subject": "Maths", "startTime": "09:00", "endTime": "10:00"},
        {"classId": fc, "day": "", "subject": "Maths", "startTime": "09:00", "endTime": "10:00"},
        {"classId": fc, "day": "Monday", "subject": "", "startTime": "09:00", "endTime": "10:00"},
        {"classId": fc, "day": "Monday", "subject": "Maths", "startTime": "", "endTime": "10:00"},
        {"classId": "abc", "day": "Monday", "subject": "Maths", "startTime": "09:00", "endTime": "10:00"},
        {"classId": 999999, "day": "Monday", "subject": "Maths", "startTime": "09:00", "endTime": "10:00"},
        {"classId": fc, "teacherId": 999999, "day": "Monday", "subject": "Maths", "startTime": "09:00", "endTime": "10:00"},
        {"classId": fc, "teacherId": h.parent_id, "day": "Monday", "subject": "Maths", "startTime": "09:00", "endTime": "10:00"},
    ]
    for i, body in enumerate(bad):
        st, b = h.req("POST", "/api/timetable", token=teacher, body=body)
        h.expect_error("TT-%d" % i, "POST /api/timetable %s" % body, body, st, b,
                       ok=(400, 403, 404))
    # A valid lecture, then PUT edges on it.
    st, b = h.req("POST", "/api/timetable", token=teacher,
                  body={"classId": fc, "day": "Monday", "subject": "Maths",
                        "startTime": "09:00", "endTime": "10:00"})
    if h.expect_ok("TT-OK", "valid timetable lecture", "09:00-10:00", st, b, ok=(201,)):
        tid = b["timetable"]["id"]
        _track(h, "timetable", tid)
        for body in [
                {"startTime": "25:00"}, {"endTime": "08:00"},
                {"day": "Funday"}, {"classId": "abc"}, {"teacherId": "abc"},
                {"classId": 999999}, {"subject": ""}]:
            st2, b2 = h.req("PUT", "/api/timetable/%d" % tid, token=teacher, body=body)
            # subject "" falls back to the stored subject (lenient, not a bug);
            # the rest must fail cleanly.
            ok = (200,) if body == {"subject": ""} else (400, 403, 404)
            h.check("TT-PUT", "PUT /api/timetable %s" % body, body, st2, b2, set(ok))
        # Teacher may not reassign the lecture to another teacher's class.
        st2, b2 = h.req("PUT", "/api/timetable/%d" % tid, token=teacher,
                        body={"classId": 12})
        h.expect_error("TT-PUT2", "teacher moves lecture to class 12", "12", st2, b2,
                       ok=(400, 403, 404))


def phase_attendance_marks(h):
    print("phase: attendance + marks", flush=True)
    admin, teacher = h.admin_token, h.teacher_token
    fc, fs = h.fuzz_class, h.fuzz_student
    # Attendance entries with null / string / wrong-type elements: 400, never 500.
    for i, body in enumerate([
            {"classId": fc, "date": "2026-12-02", "entries": [None]},
            {"classId": fc, "date": "2026-12-02", "entries": ["Present"]},
            {"classId": fc, "date": "2026-12-02", "entries": [123]},
            {"classId": fc, "date": "2026-12-02", "entries": [{"studentId": fs}]},
            {"classId": fc, "date": "2026-12-02", "entries": [{"status": "Present"}]},
            {"classId": fc, "date": "2026-12-02", "entries": [{"studentId": "abc", "status": "Present"}]},
            {"classId": fc, "date": "2026-12-02", "entries": [{"studentId": fs, "status": "present"}]},
            {"classId": fc, "date": "2026-12-02", "entries": [{"studentId": fs, "status": "Present "}]},
            {"classId": fc, "date": "2026-12-02", "entries": [{"studentId": fs, "status": "Present"}, None]},
            {"classId": fc, "date": "2026-12-02", "entries": [{"studentId": 10, "status": "Present"}]},
            {"classId": fc, "date": "2026-12-02", "entries": [{"studentId": 999999, "status": "Present"}]},
            {"classId": fc, "date": "2027-02-29", "entries": [{"studentId": fs, "status": "Present"}]},
            {"classId": fc, "date": "2026-02-30", "entries": [{"studentId": fs, "status": "Present"}]},
            {"classId": "abc", "entries": [{"studentId": fs, "status": "Present"}]},
            {"classId": fc, "date": "2026-12-02", "entries": "not-a-list"},
            {"classId": fc, "date": "2026-12-02", "entries": []},
            {"classId": fc, "date": "2026-12-02", "studentId": fs, "status": "Bogus"},
            {"classId": fc, "date": "2026-12-02", "studentId": "abc", "status": "Present"}]):
        st, b = h.req("POST", "/api/attendance", token=teacher, body=body)
        h.expect_error("ATT-%d" % i, "POST /api/attendance %s" % body, body, st, b,
                       ok=(400, 403, 404))
    # No date means today, by design (the API defaults the date).
    st, b = h.req("POST", "/api/attendance", token=teacher,
                  body={"classId": fc,
                        "entries": [{"studentId": fs, "status": "Present"}]})
    h.expect_ok("ATT-NODATE", "attendance with no date defaults to today",
                "no date", st, b, ok=(200,))
    # Leap day 2028-02-29 is valid; 2027-02-29 is not. Mark then re-mark
    # (upsert must not duplicate).
    st, b = h.req("POST", "/api/attendance", token=teacher,
                  body={"classId": fc, "date": "2028-02-29",
                        "entries": [{"studentId": fs, "status": "Present"}]})
    if h.expect_ok("ATT-LEAP", "attendance on 2028-02-29", "2028-02-29", st, b, ok=(200,)):
        # Attendance rows have no API delete and no tracked id: cleanup
        # deletes them by fuzz student id, so nothing to track here.
        pass
    st, b = h.req("POST", "/api/attendance", token=teacher,
                  body={"classId": fc, "date": "2028-02-29",
                        "entries": [{"studentId": fs, "status": "Late"}]})
    h.expect_ok("ATT-UPSERT", "re-mark same student/day", "Late", st, b, ok=(200,))
    st, b = h.req("GET", "/api/attendance?classId=%d&date=2028-02-29" % fc, token=teacher)
    if h.expect_ok("ATT-READ", "read back leap-day attendance", "2028-02-29", st, b, ok=(200,)):
        rows = [r for r in b.get("attendance", []) if r.get("student_id") == fs]
        if len(rows) != 1 or rows[0].get("status") != "Late":
            h.note("ATT-READB", "attendance upsert read-back", rows,
                   "expected exactly 1 Late row, got %s" % rows,
                   "1 row, status Late", "bug")
    # Far-future date: accepted by design? Record as a note, not a bug.
    st, b = h.req("POST", "/api/attendance", token=teacher,
                  body={"classId": fc, "date": "9999-12-31",
                        "entries": [{"studentId": fs, "status": "Present"}]})
    if st == 200:
        h.note("ATT-FUTURE", "attendance dated 9999-12-31", "9999-12-31",
               "accepted (200)", "accepted or rejected by policy", "note")
    # markAllPresent on the fuzz class (1 student) then delete the rows via admin.
    st, b = h.req("POST", "/api/attendance", token=teacher,
                  body={"classId": fc, "date": "2026-12-02", "markAllPresent": True})
    h.expect_ok("ATT-ALL", "markAllPresent fuzz class", "markAllPresent", st, b, ok=(200,))
    # Exams + marks.
    st, b = h.req("POST", "/api/exams", token=teacher,
                  body={"classId": fc, "title": "Fuzz Midterm", "totalMarks": 100,
                        "date": "2026-12-02"})
    if not h.expect_ok("EXAM-OK", "create fuzz exam", "100", st, b, ok=(201,)):
        return
    exam_id = b["exam"]["id"]
    _track(h, "exams", exam_id)
    for i, body in enumerate([
            {"marks": [None]}, {"marks": ["x"]}, {"marks": [123]},
            {"marks": [{"studentId": fs}]}, {"marks": [{"marksObtained": 50}]},
            {"marks": [{"studentId": "abc", "marksObtained": 50}]},
            {"marks": [{"studentId": fs, "marksObtained": -1}]},
            {"marks": [{"studentId": fs, "marksObtained": 101}]},
            {"marks": [{"studentId": fs, "marksObtained": 50.5}]},
            {"marks": [{"studentId": fs, "marksObtained": "50"}]},
            {"marks": [{"studentId": 10, "marksObtained": 50}]},
            {"marks": [{"studentId": 999999, "marksObtained": 50}]},
            {"marks": []}, {"entries": [{"studentId": fs, "marksObtained": 50}, None]},
            {"marks": "not-a-list"}, {}]):
        st, b = h.req("POST", "/api/exams/%d/marks" % exam_id, token=teacher, body=body)
        h.expect_error("MARK-%d" % i, "POST marks %s" % body, body, st, b,
                       ok=(400, 403, 404))
    # Valid marks, then report card math.
    st, b = h.req("POST", "/api/exams/%d/marks" % exam_id, token=teacher,
                  body={"marks": [{"studentId": fs, "marksObtained": 80}]})
    h.expect_ok("MARK-OK", "valid marks 80/100", "80", st, b, ok=(200,))
    st, b = h.req("GET", "/api/report-card/%d" % fs, token=teacher)
    if h.expect_ok("MARK-RC", "report card after 80/100", "80", st, b, ok=(200,)):
        card = b.get("reportCard", {})
        if card.get("percentage") != 80 or card.get("grade") != "A":
            h.note("MARK-RCB", "report card math", card,
                   "percentage=%s grade=%s" % (card.get("percentage"), card.get("grade")),
                   "percentage 80 grade A", "bug")
    # Marks on a nonexistent exam.
    st, b = h.req("POST", "/api/exams/999999/marks", token=teacher,
                  body={"marks": [{"studentId": fs, "marksObtained": 50}]})
    h.expect_error("MARK-404", "marks on missing exam", "999999", st, b, ok=(404,))


def phase_misc_writes(h):
    print("phase: misc writes (homework/diary/notices/messages/courses/logs/admissions)", flush=True)
    admin, teacher, parent = h.admin_token, h.teacher_token, h.parent_token
    fc, fs = h.fuzz_class, h.fuzz_student
    # Valid creates with nasty-but-legal content, then read-back verbatim.
    # Titles stay under the 200-char cap; long text goes in details/body.
    nasty = "' OR 1=1 -- 😀 اردو " + "x" * 2000
    st, b = h.req("POST", "/api/homework", token=teacher,
                  body={"classId": fc, "title": nasty[:150], "details": nasty,
                        "dueDate": "2028-02-29"})
    if h.expect_ok("MISC-1", "homework with nasty/unicode/long text", "nasty", st, b, ok=(201,)):
        _track(h, "homework", b["homework"]["id"])
        if b["homework"]["title"] != nasty[:150]:
            h.note("MISC-1b", "homework title stored", b["homework"]["title"][:80],
                   "stored title differs from input", "verbatim storage", "bug")
    st, b = h.req("POST", "/api/diary", token=teacher,
                  body={"classId": fc, "text": nasty, "date": "2028-02-29"})
    if h.expect_ok("MISC-2", "diary with nasty text", "nasty", st, b, ok=(201,)):
        _track(h, "diary", b["diary"]["id"])
    st, b = h.req("POST", "/api/notices", token=teacher,
                  body={"title": nasty[:100], "body": nasty, "scope": "all"})
    if h.expect_ok("MISC-3", "notice with nasty text", "nasty", st, b, ok=(201,)):
        _track(h, "notices", b["notice"]["id"])
    # Teacher deletes admin's homework -> 403; admin deletes own -> 200.
    st, b = h.req("POST", "/api/homework", token=admin,
                  body={"classId": fc, "title": "Admin HW", "dueDate": "2026-12-05"})
    if h.expect_ok("MISC-4", "admin creates homework", "Admin HW", st, b, ok=(201,)):
        hid = b["homework"]["id"]
        st2, b2 = h.req("DELETE", "/api/homework/%d" % hid, token=teacher)
        h.expect_error("MISC-5", "teacher deletes admin homework", hid, st2, b2, ok=(403,))
        st2, b2 = h.req("DELETE", "/api/homework/%d" % hid, token=admin)
        h.expect_ok("MISC-6", "admin deletes own homework", hid, st2, b2, ok=(200,))
    # Messages teacher <-> linked parent both ways.
    st, b = h.req("POST", "/api/messages", token=teacher,
                  body={"receiverId": h.parent_id, "body": "Hello fuzz parent 😀"})
    if h.expect_ok("MISC-7", "teacher messages linked parent", "hello", st, b, ok=(201,)):
        _track(h, "messages", b["message"]["id"])
    st, b = h.req("POST", "/api/messages", token=parent,
                  body={"receiverId": h.teacher_id, "body": "Reply from fuzz parent"})
    if h.expect_ok("MISC-8", "parent replies to teacher", "reply", st, b, ok=(201,)):
        _track(h, "messages", b["message"]["id"])
    # Parent messaging an unlinked teacher (real teacher 30) -> 403.
    st, b = h.req("POST", "/api/messages", token=parent,
                  body={"receiverId": 30, "body": "hi"})
    h.expect_error("MISC-9", "parent messages unlinked teacher 30", "30", st, b, ok=(403,))
    # Instructions: create, ack, ack-again (idempotent), wrong-teacher ack.
    st, b = h.req("POST", "/api/instructions", token=admin,
                  body={"title": "Fuzz instruction", "body": "Do the fuzz thing",
                        "targetTeacherId": h.teacher_id, "dueDate": "2028-02-29"})
    if h.expect_ok("MISC-10", "admin creates targeted instruction", "fuzz", st, b, ok=(201,)):
        iid = b["instruction"]["id"]
        _track(h, "instructions", iid)
        st2, b2 = h.req("POST", "/api/instructions/%d/ack" % iid, token=teacher)
        h.expect_ok("MISC-11", "teacher acks own instruction", iid, st2, b2, ok=(200,))
        st2, b2 = h.req("POST", "/api/instructions/%d/ack" % iid, token=teacher)
        h.expect_ok("MISC-12", "teacher acks again (idempotent)", iid, st2, b2, ok=(200,))
        st2, b2 = h.req("POST", "/api/instructions/%d/ack" % iid, token=parent)
        h.expect_error("MISC-13", "parent acks instruction", iid, st2, b2, ok=(403,))
        st2, b2 = h.req("POST", "/api/instructions/999999/ack", token=teacher)
        h.expect_error("MISC-14", "ack missing instruction", "999999", st2, b2, ok=(404,))
    # Courses + topics + teaching logs.
    st, b = h.req("POST", "/api/courses", token=admin,
                  body={"name": "Fuzz Maths", "subject": "Maths", "classId": fc,
                        "teacherId": h.teacher_id, "description": nasty[:500]})
    if h.expect_ok("MISC-15", "admin creates course", "Fuzz Maths", st, b, ok=(201,)):
        cid = b["course"]["id"]
        _track(h, "courses", cid)
        st2, b2 = h.req("POST", "/api/courses/%d/topics" % cid, token=admin,
                        body={"title": "Topic 1", "details": "details"})
        if h.expect_ok("MISC-16", "add topic", "Topic 1", st2, b2, ok=(201,)):
            _track(h, "topics", b2["topic"]["id"])
        st2, b2 = h.req("POST", "/api/courses/%d/topics" % cid, token=admin,
                        body={"title": ""})
        h.expect_error("MISC-17", "add empty topic", "empty", st2, b2, ok=(400,))
        st2, b2 = h.req("POST", "/api/courses/%d/topics" % cid, token=teacher,
                        body={"title": "Nope"})
        h.expect_error("MISC-18", "teacher adds topic", "teacher", st2, b2, ok=(403,))
        # Teaching log with a course from another class -> 400.
        st2, b2 = h.req("POST", "/api/teaching-logs", token=teacher,
                        body={"classId": 12, "courseId": cid, "subject": "Maths",
                              "date": "2026-12-02"})
        h.expect_error("MISC-19", "log with course of another class", cid, st2, b2,
                       ok=(400, 403))
        st2, b2 = h.req("POST", "/api/teaching-logs", token=teacher,
                        body={"classId": fc, "courseId": cid, "subject": "Maths",
                              "topic": "Topic 1", "notes": nasty[:200],
                              "date": "2028-02-29"})
        if h.expect_ok("MISC-20", "valid teaching log (leap day)", "2028-02-29",
                       st2, b2, ok=(201,)):
            _track(h, "logs", b2["teachingLog"]["id"])
        # Parent must not see teaching logs or courses.
        st2, b2 = h.req("GET", "/api/teaching-logs", token=parent)
        h.expect_error("MISC-21", "parent lists teaching logs", "parent", st2, b2, ok=(403,))
        st2, b2 = h.req("GET", "/api/courses", token=parent)
        h.expect_error("MISC-22", "parent lists courses", "parent", st2, b2, ok=(403,))
    # PUT course with garbage ids.
    st, b = h.req("POST", "/api/courses", token=admin,
                  body={"name": "Fuzz Urdu", "subject": "Urdu", "classId": fc})
    if h.expect_ok("MISC-23", "course without teacher", "Fuzz Urdu", st, b, ok=(201,)):
        cid2 = b["course"]["id"]
        _track(h, "courses", cid2)
        for body in [{"classId": "abc"}, {"teacherId": "abc"},
                     {"classId": 999999}, {"teacherId": 999999}]:
            st2, b2 = h.req("PUT", "/api/courses/%d" % cid2, token=admin, body=body)
            h.expect_error("MISC-24", "PUT course %s" % body, body, st2, b2,
                           ok=(400, 404))
    # Admissions CSV import: good, bad and hostile inputs.
    good_csv = ("Student Name,Father's Name,Date of Birth,Contact Number,Class,Previous School\n"
                "Fuzz Import,Import Dad,2018-05-01,03001112222,Class 1,Old School\n")
    st, b = h.req("POST", "/api/admin/admissions/import", token=admin, raw=good_csv,
                  headers={"Content-Type": "text/csv"})
    if h.expect_ok("MISC-25", "admissions CSV import (good)", "good csv", st, b, ok=(200,)):
        if b.get("created", 0) < 1:
            h.note("MISC-25b", "admissions CSV import counts", b,
                   "created=%s" % b.get("created"), "created >= 1", "bug")
    # Find the imported row id for cleanup via the list endpoint.
    st, b = h.req("GET", "/api/admin/admissions?q=Fuzz+Import", token=admin)
    for row in b.get("admissions", []):
        if row.get("studentName") == "Fuzz Import":
            _track(h, "admissions", row["id"])
    for i, raw in enumerate([
            "", "not a csv at all", "Student Name\n",
            "Student Name,Contact Number\nFuzz Two,03001113333\n",
            "Wrong Header,Contact\nFuzz,03001114444\n",
            "Student Name,Contact Number\n' OR 1=1 --,03001115555\n",
            "Student Name,Contact Number\n" + "x" * 5000 + ",03001116666\n"]):
        st, b = h.req("POST", "/api/admin/admissions/import", token=admin,
                      raw=raw, headers={"Content-Type": "text/csv"})
        h.check("MISC-26", "admissions CSV import case %d" % i, raw[:40], st, b,
                {200, 400})
        if st == 200:
            # Unfiltered sweep: the '?q=Fuzz' sweep missed the
            # "' OR 1=1 --" and 5000-char rows (admissions 12/13 of
            # run 7), which then survived cleanup.
            st2, b2 = h.req("GET", "/api/admin/admissions", token=admin)
            _track_admission_rows(h, b2.get("admissions", []))
    # Admissions list filters.
    for q in ["?status=pending", "?status=added", "?status=dismissed", "?q=Fuzz"]:
        st, b = h.req("GET", "/api/admin/admissions" + q, token=admin)
        h.expect_ok("MISC-27", "admissions list " + q, q, st, b, ok=(200,))
    # Admissions add-student / dismiss on the imported row.
    rows = h.state["created"]["admissions"]
    if rows:
        st, b = h.req("POST", "/api/admin/admissions/%d/add-student" % rows[0],
                      token=admin, body={"classId": fc})
        if h.expect_ok("MISC-28", "admission add-as-student", rows[0], st, b, ok=(201,)):
            _track(h, "students", b["student"]["id"])
            st2, b2 = h.req("POST", "/api/admin/admissions/%d/dismiss" % rows[0],
                            token=admin, body={})
            h.expect_error("MISC-29", "dismiss already-decided admission", rows[0],
                           st2, b2, ok=(400,))


def phase_drive_backup(h):
    print("phase: drive + backups", flush=True)
    admin, teacher = h.admin_token, h.teacher_token
    st, b = h.req("GET", "/api/admin/drive/status", token=admin)
    if h.expect_ok("DRV-1", "drive status", "status", st, b, ok=(200,)):
        if b.get("connected") is not False:
            h.note("DRV-1b", "drive status connected flag", b,
                   "connected=%s" % b.get("connected"),
                   "connected false (no Google secrets)", "note")
    st, b = h.req("GET", "/api/admin/drive/backups", token=admin)
    if h.expect_ok("DRV-2", "drive list when unconfigured", "list", st, b, ok=(200,)):
        if b.get("files") != [] or b.get("connected") is not False:
            h.note("DRV-2b", "drive list unconfigured", b,
                   "files=%s connected=%s" % (b.get("files"), b.get("connected")),
                   "empty list, connected false", "bug")
    st, b = h.req("POST", "/api/admin/drive/backup", token=admin, body={})
    h.check("DRV-3", "drive backup when unconfigured", "backup", st, b, {503})
    for body in [{}, {"fileId": ""}, {"fileId": "!!!"}, {"fileId": "x" * 500},
                 {"fileId": 123}, {"fileId": "1AbCdef123"}, {"fileId": None}]:
        st, b = h.req("POST", "/api/admin/drive/restore", token=admin, body=body)
        # Unconfigured -> 503 before validation; either way never 500.
        h.check("DRV-4", "drive restore %s" % body, body, st, b, {503, 400})
    for method, path in [("GET", "/api/admin/drive/status"),
                         ("GET", "/api/admin/drive/backups"),
                         ("POST", "/api/admin/drive/backup"),
                         ("POST", "/api/admin/drive/restore")]:
        st, b = h.req(method, path, token=teacher,
                      body={} if method == "POST" else None)
        h.expect_error("DRV-5", "%s %s as teacher" % (method, path), "teacher",
                       st, b, ok=(403,))
    # Backups list + invalid restore ids + CSV register names.
    st, b = h.req("GET", "/api/admin/backups", token=admin)
    h.expect_ok("BAK-1", "list snapshots", "list", st, b, ok=(200,))
    for bad in ["abc", "0", "-1", "999999"]:
        st, b = h.req("POST", "/api/admin/backups/%s/restore" % bad,
                      token=admin, body={})
        h.expect_error("BAK-2", "restore snapshot %s" % bad, bad, st, b, ok=(404,))
    for reg in ["users.csv", "students.csv", "sessions.csv", "password_resets.csv",
                "users; DROP TABLE users; --.csv", "USERS.csv", "admissions.csv",
                "x.csv", ".csv"]:
        st, b = h.req("GET", "/api/admin/backup/%s" % reg, token=admin)
        h.check("BAK-3", "backup CSV %s" % reg, reg, st, b, {200, 404})
    # One manual snapshot (creates a row we delete in cleanup) to prove the
    # run path works end to end.
    st, b = h.req("POST", "/api/admin/backups/run", token=admin, body={})
    if h.expect_ok("BAK-4", "manual snapshot run", "run", st, b, ok=(201,)):
        _track(h, "backups", b.get("backup", {}).get("id"))
    # Full JSON backup must not leak hashes/salts.
    st, b = h.req("GET", "/api/admin/backup", token=admin)
    if h.expect_ok("BAK-5", "full JSON backup", "backup", st, b, ok=(200,)):
        raw = b.get("_raw_text", "")
        if "password_hash" in raw or '"salt"' in raw:
            h.note("BAK-5b", "full JSON backup leak check", raw[:200],
                   "password_hash or salt present in dump",
                   "hashes/salts stripped", "bug")


def phase_accounts(h):
    print("phase: account lifecycle (change password, deactivate)", flush=True)
    admin, teacher = h.admin_token, h.teacher_token
    # Wrong current password: clean 400 AND the session must stay alive
    # (regression check for the 2026-12-02 kick-out bug).
    st, b = h.req("POST", "/api/change-password", token=teacher,
                  body={"currentPassword": "definitely-wrong", "newPassword": "fuzzpass2"})
    h.expect_error("ACC-1", "change-password wrong current", "wrong", st, b, ok=(400,))
    st, b = h.req("GET", "/api/me", token=teacher)
    if not h.expect_ok("ACC-2", "session alive after wrong current password", "me",
                       st, b, ok=(200,)):
        h.note("ACC-2b", "session after wrong password", "me",
               "session dead after a wrong-current-password attempt",
               "session stays alive", "bug")
    # Real change, then old password fails and new one works.
    st, b = h.req("POST", "/api/change-password", token=teacher,
                  body={"currentPassword": "fuzzpass1", "newPassword": "fuzzpass2"})
    if h.expect_ok("ACC-3", "change-password correct", "change", st, b, ok=(200,)):
        st2, b2 = h.req("POST", "/api/login",
                        body={"login": h.teacher_phone, "password": "fuzzpass1"})
        h.expect_error("ACC-4", "login with old password after change", "old", st2, b2,
                       ok=(400,))
        st2, b2 = h.req("POST", "/api/login",
                        body={"login": h.teacher_phone, "password": "fuzzpass2"})
        if h.expect_ok("ACC-5", "login with new password", "new", st2, b2, ok=(200,)):
            h.teacher_token = b2["token"]
            h.state["tokens"]["teacher"] = h.teacher_token
            h.save_state()
        # Change it back so later phases use the known password.
        st2, b2 = h.req("POST", "/api/change-password", token=h.teacher_token,
                        body={"currentPassword": "fuzzpass2", "newPassword": "fuzzpass1"})
        h.expect_ok("ACC-6", "change password back", "back", st2, b2, ok=(200,))
    # Admin cannot deactivate their own account.
    st, b = h.req("POST", "/api/admin/users/29/deactivate", token=admin, body={})
    h.expect_error("ACC-7", "admin deactivates self", "29", st, b, ok=(400,))
    # Deactivate the test teacher: login must fail; reactivate restores it.
    st, b = h.req("POST", "/api/admin/users/%d/deactivate" % h.teacher_id,
                  token=admin, body={})
    if h.expect_ok("ACC-8", "deactivate test teacher", "deactivate", st, b, ok=(200,)):
        st2, b2 = h.req("POST", "/api/login",
                        body={"login": h.teacher_phone, "password": "fuzzpass1"})
        h.expect_error("ACC-9", "login while deactivated", "inactive", st2, b2, ok=(403,))
        st2, b2 = h.req("POST", "/api/admin/users/%d/reactivate" % h.teacher_id,
                        token=admin, body={})
        h.expect_ok("ACC-10", "reactivate test teacher", "reactivate", st2, b2, ok=(200,))
        st2, b2 = h.req("POST", "/api/login",
                        body={"login": h.teacher_phone, "password": "fuzzpass1"})
        if h.expect_ok("ACC-11", "login after reactivate", "login", st2, b2, ok=(200,)):
            h.teacher_token = b2["token"]
            h.state["tokens"]["teacher"] = h.teacher_token
            h.save_state()
    # Admin one-tap reset for the test parent (no email needed).
    st, b = h.req("POST", "/api/admin/users/%d/reset-password" % h.parent_id,
                  token=admin, body={"newPassword": "fuzzpass2"})
    if h.expect_ok("ACC-12", "admin resets parent password", "reset", st, b, ok=(200,)):
        st2, b2 = h.req("POST", "/api/login",
                        body={"login": h.parent_phone, "password": "fuzzpass2"})
        if h.expect_ok("ACC-13", "parent logs in with reset password", "login",
                       st2, b2, ok=(200,)):
            h.parent_token = b2["token"]
            h.state["tokens"]["parent"] = h.parent_token
            h.save_state()
    # Admin reset on the admin themself must be refused.
    st, b = h.req("POST", "/api/admin/users/29/reset-password",
                  token=admin, body={"newPassword": "whatever1"})
    h.expect_error("ACC-14", "admin resets own password via admin route", "29", st, b,
                   ok=(403,))
    # Forgot-password for the test teacher (has no email saved): must get
    # the clean "no email" message, never a 500, and no code stored.
    st, b = h.req("POST", "/api/forgot-password",
                  body={"loginId": h.teacher_phone})
    h.check("ACC-15", "forgot-password, test teacher has no email", "no email",
            st, b, {200})
    if st == 200 and "No email is saved" not in b.get("_raw_text", ""):
        h.note("ACC-15b", "forgot-password no-email message", b.get("_raw_text", "")[:200],
               "message does not say no email is saved",
               "clear no-email message", "bug")
    # Reset-password with a wrong code on the test teacher: clean 400.
    st, b = h.req("POST", "/api/reset-password",
                  body={"loginId": h.teacher_phone, "code": "000000",
                        "newPassword": "fuzzpass3"})
    h.expect_error("ACC-16", "reset-password wrong code, no code stored", "000000",
                   st, b, ok=(400,))
    # me/email: set a valid email, then a duplicate must 409.
    st, b = h.req("PUT", "/api/me/email", token=h.teacher_token,
                  body={"email": "fuzz-teacher@example.org"})
    h.expect_ok("ACC-17", "teacher sets own email", "email", st, b, ok=(200,))
    st, b = h.req("PUT", "/api/me/email", token=h.parent_token,
                  body={"email": "fuzz-teacher@example.org"})
    h.expect_error("ACC-18", "parent takes teacher email", "dup", st, b, ok=(409,))


def phase_sequences(h):
    print("phase: random action sequences", flush=True)
    admin, teacher = h.admin_token, h.teacher_token
    fc, fs = h.fuzz_class, h.fuzz_student
    rng = h.rng
    ops = ["homework", "diary", "notice", "exam", "attendance", "log",
           "message", "timetable", "staff"]
    for n in range(24):
        op = rng.choice(ops)
        tag = "Seq%d-%s" % (n, op)
        try:
            if op == "homework":
                st, b = h.req("POST", "/api/homework", token=teacher,
                              body={"classId": fc, "title": "Seq HW %d" % n,
                                    "dueDate": rng.choice(["2026-12-0%d" % rng.randint(1, 9),
                                                           "2028-02-29", "2026-12-31"])})
                if st == 201:
                    _track(h, "homework", b["homework"]["id"])
                h.check(tag, "seq homework", n, st, b, {201, 400})
            elif op == "diary":
                st, b = h.req("POST", "/api/diary", token=teacher,
                              body={"classId": fc, "text": "Seq diary %d" % n,
                                    "date": "2026-12-%02d" % rng.randint(1, 28)})
                if st == 201:
                    _track(h, "diary", b["diary"]["id"])
                h.check(tag, "seq diary", n, st, b, {201, 400})
            elif op == "notice":
                st, b = h.req("POST", "/api/notices", token=teacher,
                              body={"title": "Seq %d" % n, "body": "body %d" % n,
                                    "scope": rng.choice(["all", "teachers", "parents", "bogus"])})
                if st == 201:
                    _track(h, "notices", b["notice"]["id"])
                h.check(tag, "seq notice", n, st, b, {201, 400})
            elif op == "exam":
                st, b = h.req("POST", "/api/exams", token=teacher,
                              body={"classId": fc, "title": "Seq exam %d" % n,
                                    "totalMarks": rng.choice([10, 50, 100]),
                                    "date": "2026-12-%02d" % rng.randint(1, 28)})
                if st == 201:
                    _track(h, "exams", b["exam"]["id"])
                h.check(tag, "seq exam", n, st, b, {201, 400})
            elif op == "attendance":
                st, b = h.req("POST", "/api/attendance", token=teacher,
                              body={"classId": fc, "date": "2026-12-%02d" % rng.randint(1, 28),
                                    "entries": [{"studentId": fs,
                                                 "status": rng.choice(["Present", "Absent", "Late", "Leave"])}]})
                h.check(tag, "seq attendance", n, st, b, {200, 400})
            elif op == "log":
                st, b = h.req("POST", "/api/teaching-logs", token=teacher,
                              body={"classId": fc, "subject": rng.choice(["Maths", "Urdu", "English"]),
                                    "date": "2026-12-%02d" % rng.randint(1, 28)})
                if st == 201:
                    _track(h, "logs", b["teachingLog"]["id"])
                h.check(tag, "seq log", n, st, b, {201, 400})
            elif op == "message":
                st, b = h.req("POST", "/api/messages", token=teacher,
                              body={"receiverId": h.parent_id,
                                    "body": "Seq msg %d" % n})
                if st == 201:
                    _track(h, "messages", b["message"]["id"])
                h.check(tag, "seq message", n, st, b, {201, 400, 403})
            elif op == "timetable":
                st, b = h.req("POST", "/api/timetable", token=teacher,
                              body={"classId": fc,
                                    "day": rng.choice(["Monday", "Tuesday", "Wednesday"]),
                                    "subject": "Maths",
                                    "startTime": "0%d:00" % rng.randint(8, 9),
                                    "endTime": "1%d:00" % rng.randint(0, 2)})
                if st == 201:
                    _track(h, "timetable", b["timetable"]["id"])
                h.check(tag, "seq timetable", n, st, b, {201, 400})
            elif op == "staff":
                st, b = h.req("POST", "/api/staff-attendance", token=teacher,
                              body={"teacherId": h.teacher_id,
                                    "date": "2026-12-%02d" % rng.randint(1, 28),
                                    "status": rng.choice(["Present", "Absent", "Late", "Leave"])})
                h.check(tag, "seq staff attendance", n, st, b, {200, 400})
        except Exception as e:
            h.note(tag, "seq op exception", n, str(e), "no harness exception", "harness")
    # Read-back sweep: every list endpoint must still answer 200 cleanly.
    for path, tok in [
            ("/api/classes", admin), ("/api/students", admin),
            ("/api/homework?classId=%d" % fc, teacher),
            ("/api/exams?classId=%d" % fc, teacher),
            ("/api/diary?classId=%d" % fc, teacher),
            ("/api/notices", teacher),
            ("/api/timetable?classId=%d" % fc, teacher),
            ("/api/teaching-logs?classId=%d" % fc, teacher),
            ("/api/attendance/monthly?classId=%d&month=2026-12" % fc, teacher),
            ("/api/parent/overview", h.parent_token),
            ("/api/admin/overview", admin),
            ("/api/admin/staff-report?month=2026-12", admin),
            ("/api/admin/fees/report?period=2026-12", admin)]:
        st, b = h.req("GET", path, token=tok)
        h.expect_ok("SEQ-READ", "GET " + path, path, st, b, ok=(200,))


def phase_random_inputs(h):
    """Seeded random junk at string and number fields: unicode, SQL
    metacharacters, very long strings, negatives, fractions, huge
    numbers. Every answer must be a clean error or a clean success;
    never a 500, never a leak."""
    print("phase: random inputs", flush=True)
    rng = h.rng
    admin, teacher = h.admin_token, h.teacher_token
    fc, fs = h.fuzz_class, h.fuzz_student
    for n in range(30):
        s = rng.choice(NASTY_STRINGS)
        endpoint = rng.choice(["class", "homework", "notice", "message", "login"])
        tag = "RND-%d-%s" % (n, endpoint)
        try:
            if endpoint == "class":
                st, b = h.req("POST", "/api/classes", token=admin,
                              body={"name": s})
                h.check(tag, "random class name", s[:60], st, b,
                        {201, 400, 409})
            elif endpoint == "homework":
                st, b = h.req("POST", "/api/homework", token=teacher,
                              body={"classId": fc, "title": s[:250],
                                    "details": s, "dueDate": "2026-12-02"})
                h.check(tag, "random homework", s[:60], st, b, {201, 400, 403})
            elif endpoint == "notice":
                st, b = h.req("POST", "/api/notices", token=teacher,
                              body={"title": s[:250], "body": s,
                                    "scope": rng.choice(["all", "teachers", "parents"])})
                h.check(tag, "random notice", s[:60], st, b, {201, 400, 403})
            elif endpoint == "message":
                st, b = h.req("POST", "/api/messages", token=teacher,
                              body={"receiverId": h.parent_id, "body": s})
                h.check(tag, "random message", s[:60], st, b, {201, 400, 403})
            elif endpoint == "login":
                st, b = h.req("POST", "/api/login",
                              body={"login": s, "password": s})
                h.check(tag, "random login", s[:60], st, b, {400, 403})
        except Exception as e:
            h.note(tag, "random op exception", n, str(e), "no harness exception", "harness")
    for n in range(16):
        num = rng.choice(NUMBERS)
        endpoint = rng.choice(["fee-setting", "exam", "payment"])
        tag = "RNDN-%d-%s" % (n, endpoint)
        try:
            if endpoint == "fee-setting":
                st, b = h.req("PUT", "/api/admin/fees/settings", token=admin,
                              body={"classId": fc, "amount": num})
                h.check(tag, "random fee amount", num, st, b, {200, 400, 404})
            elif endpoint == "exam":
                st, b = h.req("POST", "/api/exams", token=teacher,
                              body={"classId": fc, "title": "Rnd exam %d" % n,
                                    "totalMarks": num})
                h.check(tag, "random total marks", num, st, b, {201, 400, 403})
            elif endpoint == "payment":
                st, b = h.req("POST", "/api/admin/fees/payments", token=admin,
                              body={"studentId": fs, "period": "2026-12",
                                    "amountPaid": num, "method": "cash"})
                h.check(tag, "random payment", num, st, b, {201, 400, 404})
        except Exception as e:
            h.note(tag, "random op exception", n, str(e), "no harness exception", "harness")
    # Restore the fuzz class fee to a known state for later phases.
    h.req("PUT", "/api/admin/fees/settings", token=admin,
          body={"classId": fc, "amount": 5000, "periodLabel": "Monthly"})


def phase_notes_upload(h):
    print("phase: notes upload (R2 not configured, by design)", flush=True)
    import urllib.request as _u
    # Unauthenticated -> 401; parent -> 403; teacher -> the designed 500
    # with exactly the clean message and nothing else.
    boundary = "----fuzzboundary1234"
    body = ("--" + boundary + "\r\n"
            'Content-Disposition: form-data; name="file"; filename="notes.pdf"\r\n'
            "Content-Type: application/pdf\r\n\r\n"
            "%PDF-1.4 fake\r\n"
            "--" + boundary + "--\r\n").encode()
    for tok, who, ok in ((None, "nobody", {401}),
                         (h.parent_token, "parent", {403}),
                         (h.teacher_token, "teacher", {500})):
        req = _u.Request(BASE + "/api/notes-files/upload", data=body, method="POST",
                         headers={"Content-Type": "multipart/form-data; boundary=" + boundary,
                                  # urllib's default UA trips Cloudflare's
                                  # 1010 bot check; the curl transport
                                  # sends this same UA everywhere else.
                                  "User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
                                  "(KHTML, like Gecko) Chrome/120.0 Safari/537.36 "
                                  "Dar-e-Ilm-Fuzz/1.0"})
        if tok:
            req.add_header("Authorization", "Bearer " + tok)
        try:
            with _u.urlopen(req, timeout=30) as r:
                st, text = r.status, r.read().decode("utf-8", "replace")
        except _u.HTTPError as e:
            st, text = e.code, e.read().decode("utf-8", "replace")
        h.cases += 1
        if st not in ok:
            h.note("NOTE-1", "notes upload as %s" % who, who,
                   "HTTP %s %s" % (st, text[:200]), "status in %s" % sorted(ok), "bug")
        elif who == "teacher" and "File storage is not configured." not in text:
            h.note("NOTE-2", "notes upload designed 500 message", text[:200],
                   "message is not the clean designed one",
                   '"File storage is not configured."', "bug")
        time.sleep(SLEEP)
    # Download of a missing file id must be a clean 404, never 500.
    st, b = h.req("GET", "/api/notes-files/999999/download", token=h.teacher_token)
    h.expect_error("NOTE-3", "download missing file", "999999", st, b, ok=(404,))


if __name__ == "__main__":
    sys.exit(main())
