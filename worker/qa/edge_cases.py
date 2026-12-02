#!/usr/bin/env python3
"""2-year-bar edge-case suite against the LOCAL worker (wrangler dev --local).
Local D1 only. Touches nothing live. Prints PASS/FAIL per case."""
import json, urllib.request, urllib.error

BASE = "http://localhost:8787"
results = []

def call(method, path, body=None, token=None):
    req = urllib.request.Request(BASE + path, method=method)
    if token:
        req.add_header("Authorization", "Bearer " + token)
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, data=data, timeout=15) as r:
            return r.status, json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read().decode() or "{}")
        except Exception:
            return e.code, {}

def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" | " + str(extra)) if extra and not cond else ""))

# --- 1. Setup + admin login ---
s, r = call("POST", "/api/setup", {"name": "Test Admin", "email": "admin@test.local", "phone": "03009998888", "password": "AdminPass1"})
check("setup admin (201)", s == 201, (s, r))
s, r = call("POST", "/api/login", {"login": "admin@test.local", "password": "AdminPass1"})
check("admin login (200)", s == 200 and r.get("token"), (s, r))
ADMIN = r.get("token")

# --- 2. Teacher signup with +92 phone, approve, login with 0-form ---
s, r = call("POST", "/api/request-access", {"name": "Edge Teacher", "phone": "+92 300 1112222", "password": "TeachPass1", "role": "teacher", "className": "Class 1"})
check("teacher signup +92 (201)", s == 201, (s, r))
s, r = call("GET", "/api/admin/requests", token=ADMIN)
reqs = r.get("requests", []) if isinstance(r, dict) else []
tid = None
for q in reqs:
    if q.get("phone") == "03001112222":
        tid = q.get("id")
check("teacher request found normalized to 03001112222", tid is not None, reqs)
s, r = call("POST", "/api/admin/requests/" + str(tid) + "/approve", {"classId": 4}, token=ADMIN) if tid else (0, {})
check("approve teacher (200)", s == 200, (s, r))
s, r = call("POST", "/api/login", {"login": "03001112222", "password": "TeachPass1"})
check("teacher login with 0-form after +92 signup (200)", s == 200 and r.get("token"), (s, r))
TEACHER = r.get("token")
TEACHER_ID = r.get("user", {}).get("id")

# --- 3. Parent signup, approve with new student, login ---
s, r = call("POST", "/api/request-access", {"name": "Edge Parent", "phone": "03003334444", "password": "ParentPass1", "role": "parent", "childName": "Edge Kid", "childClass": "Class 1"})
check("parent signup (201)", s == 201, (s, r))
s, r = call("GET", "/api/admin/requests", token=ADMIN)
pid = None
for q in r.get("requests", []):
    if q.get("phone") == "03003334444":
        pid = q.get("id")
check("parent request found", pid is not None)
s, r = call("POST", "/api/admin/requests/" + str(pid) + "/approve", {"newStudentName": "Edge Kid", "newStudentClassId": 4}, token=ADMIN) if pid else (0, {})
check("approve parent + new student (200)", s == 200, (s, r))
s, r = call("POST", "/api/login", {"login": "03003334444", "password": "ParentPass1"})
check("parent login (200)", s == 200 and r.get("token"), (s, r))
PARENT = r.get("token")

# --- 4. Attendance time edges (teacher, class 1) ---
s, r = call("GET", "/api/students?classId=4", token=TEACHER)
students = r.get("students", [])
check("class 1 has the new student", len(students) >= 1, students)
sid = students[0]["id"] if students else None
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2026-12-04", "entries": [{"studentId": sid, "status": "Present"}]}, token=TEACHER)
check("attendance future date rejected (400)", s == 400 and "future" in str(r.get("error", "")), (s, r))
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2027-02-29", "entries": [{"studentId": sid, "status": "Present"}]}, token=TEACHER)
check("attendance Feb 29 non-leap rejected (400)", s == 400, (s, r))
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2024-02-29", "entries": [{"studentId": sid, "status": "Present"}]}, token=TEACHER)
check("attendance Feb 29 leap year accepted (200)", s == 200, (s, r))
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2026-13-01", "entries": [{"studentId": sid, "status": "Present"}]}, token=TEACHER)
check("attendance month 13 rejected (400)", s == 400, (s, r))
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2026-12-03", "entries": [{"studentId": sid, "status": "Present"}]}, token=TEACHER)
check("attendance today accepted (200)", s == 200, (s, r))
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2026-11-30", "entries": [{"studentId": sid, "status": "Present"}]}, token=TEACHER)
check("attendance Nov 30 accepted (200)", s == 200, (s, r))
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2026-12-01", "entries": [{"studentId": sid, "status": "Present"}]}, token=TEACHER)
check("attendance Dec 1 accepted (200)", s == 200, (s, r))
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2026-12-31", "entries": [{"studentId": sid, "status": "Present"}]}, token=TEACHER)
check("attendance Dec 31 future rejected (400)", s == 400, (s, r))
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2027-01-01", "entries": [{"studentId": sid, "status": "Present"}]}, token=TEACHER)
check("attendance Jan 1 next year future rejected (400)", s == 400, (s, r))
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2026-12-03", "entries": [{"studentId": 99999, "status": "Present"}]}, token=TEACHER)
check("attendance student not in class rejected (400)", s == 400, (s, r))
s, r = call("POST", "/api/attendance", {"classId": 4, "date": "2026-12-03", "entries": [{"studentId": sid, "status": "Flying"}]}, token=TEACHER)
check("attendance bad status rejected (400)", s == 400, (s, r))

# --- 5. Fees: set, pay partial + remainder, overpay, invalid month ---
s, r = call("PUT", "/api/admin/fees/settings", {"classId": 4, "amount": 5000, "periodLabel": "Monthly"}, token=ADMIN)
check("fee set 5000 (200)", s == 200, (s, r))
s, r = call("POST", "/api/teacher/fees/payments", {"studentId": sid, "classId": 4, "period": "2026-12", "amountPaid": 3000, "method": "cash"}, token=TEACHER)
check("fee partial 3000 (201)", s == 201, (s, r))
s, r = call("POST", "/api/teacher/fees/payments", {"studentId": sid, "classId": 4, "period": "2026-12", "amountPaid": 2000, "method": "cash"}, token=TEACHER)
check("fee remainder 2000 adds to 5000 (201)", s == 201, (s, r))
s, r = call("POST", "/api/teacher/fees/payments", {"studentId": sid, "classId": 4, "period": "2026-12", "amountPaid": 1, "method": "cash"}, token=TEACHER)
check("fee overpayment blocked (400)", s == 400, (s, r))
s, r = call("POST", "/api/teacher/fees/payments", {"studentId": sid, "classId": 4, "period": "2026-13", "amountPaid": 100, "method": "cash"}, token=TEACHER)
check("fee invalid month 2026-13 rejected (400)", s == 400, (s, r))
s, r = call("GET", "/api/parent/fees?month=2026-13", token=PARENT)
check("parent fees invalid month rejected (400)", s == 400, (s, r))
s, r = call("GET", "/api/parent/fees?month=2026-12", token=PARENT)
check("parent fees month=2026-12 (200)", s == 200, (s, r))
kids = r.get("children", [])
check("parent fees show paid 5000 for Dec", kids and kids[0].get("paid") == 5000 and kids[0].get("status") == "paid", kids)
s, r = call("GET", "/api/parent/fees?month=2027-01", token=PARENT)
check("parent fees month=2027-01 (200, different month)", s == 200, (s, r))
kids27 = r.get("children", [])
check("parent fees Jan shows 0 paid (month respected)", kids27 and kids27[0].get("paid") == 0 and kids27[0].get("status") == "unpaid", kids27)

# --- 6. Exams + marks prefill ---
s, r = call("POST", "/api/exams", {"classId": 4, "title": "Edge Test", "totalMarks": 100, "date": "2026-12-03"}, token=TEACHER)
check("exam created (201)", s == 201, (s, r))
exam_id = r.get("exam", {}).get("id")
s, r = call("POST", "/api/exams/" + str(exam_id) + "/marks", {"marks": [{"studentId": sid, "marksObtained": 80}]}, token=TEACHER)
check("marks saved (200)", s == 200, (s, r))
s, r = call("GET", "/api/exams/" + str(exam_id) + "/marks", token=TEACHER)
check("marks GET returns saved 80 (200)", s == 200 and r.get("marks") and r["marks"][0].get("obtained") == 80, (s, r))
s, r = call("GET", "/api/exams/" + str(exam_id) + "/marks", token=PARENT)
check("marks GET allowed for parent of the class (200)", s == 200, (s, r))
s, r = call("GET", "/api/report-card/" + str(sid), token=PARENT)
check("report card percentage 80 grade A (200)", s == 200 and r.get("reportCard", {}).get("percentage") == 80, (s, r))

# --- 7. Forgot password edges ---
s, r = call("POST", "/api/forgot-password", {"login": "03003334444"})
check("forgot: parent has no email -> no sent flag, channel none (200)", s == 200 and "sent" not in r and r.get("channel") == "none", (s, r))
s, r = call("POST", "/api/forgot-password", {"login": "03009999999"})
check("forgot: unknown login -> no sent flag, generic (200)", s == 200 and "sent" not in r, (s, r))
s, r = call("POST", "/api/forgot-password", {"login": "03001112222"})
check("forgot: teacher no email -> no sent flag (200)", s == 200 and "sent" not in r, (s, r))

# --- 8. New endpoints ---
s, r = call("GET", "/api/teacher/classes", token=TEACHER)
check("teacher classes returns Class 1 (200)", s == 200 and any(c.get("name") == "Class 1" for c in r.get("classes", [])), (s, r))
s, r = call("GET", "/api/teacher/parents", token=TEACHER)
check("teacher parents returns Edge Parent with studentNames (200)", s == 200 and any(p.get("name") == "Edge Parent" and "Edge Kid" in (p.get("studentNames") or []) for p in r.get("parents", [])), (s, r))
s, r = call("GET", "/api/teacher/classes", token=PARENT)
check("teacher classes forbidden for parent (403)", s == 403, (s, r))

# --- 9. Notices: teacher deletes own, not other's ---
s, r = call("POST", "/api/notices", {"title": "Teacher Note", "body": "hello", "classId": 4}, token=TEACHER)
nid = r.get("notice", {}).get("id") if s in (200, 201) else None
check("teacher creates notice (201)", s in (200, 201) and nid, (s, r))
s, r = call("DELETE", "/api/notices/" + str(nid), token=TEACHER)
check("teacher deletes own notice (200)", s == 200, (s, r))
s, r = call("POST", "/api/notices", {"title": "Admin Note", "body": "hi", "classId": 4}, token=ADMIN)
anid = r.get("notice", {}).get("id") if s in (200, 201) else None
s, r = call("DELETE", "/api/notices/" + str(anid), token=TEACHER)
check("teacher cannot delete admin notice (403)", s == 403, (s, r))
s, r = call("DELETE", "/api/notices/" + str(anid), token=ADMIN)
check("admin deletes notice (200)", s == 200, (s, r))

# --- 10. Instructions delete + fee setting delete ---
s, r = call("POST", "/api/instructions", {"title": "Do X", "body": "details", "targetTeacherId": TEACHER_ID}, token=ADMIN)
iid = r.get("instruction", {}).get("id") if s in (200, 201) else None
check("admin creates instruction (201)", s in (200, 201) and iid, (s, r))
s, r = call("DELETE", "/api/instructions/" + str(iid), token=ADMIN)
check("admin deletes instruction (200)", s == 200, (s, r))
s, r = call("DELETE", "/api/admin/fees/settings/4", token=ADMIN)
check("admin deletes fee setting (200)", s == 200, (s, r))
s, r = call("GET", "/api/admin/fees/settings", token=ADMIN)
check("fee settings empty after delete (200)", s == 200 and r.get("settings") == [], (s, r))

# --- 11. Expired session + bad token ---
s, r = call("GET", "/api/teacher/classes", token="deadbeef-not-a-token")
check("bad token rejected (401)", s == 401, (s, r))
s, r = call("GET", "/api/teacher/classes")
check("no token rejected (401)", s == 401, (s, r))

# --- 12. Timetable day ordering (parent) ---
s, r = call("POST", "/api/timetable", {"classId": 4, "teacherId": TEACHER_ID, "day": "Wednesday", "startTime": "09:00", "endTime": "09:40", "subject": "Math"}, token=ADMIN)
check("timetable Wed added (201)", s in (200, 201), (s, r))
s, r = call("POST", "/api/timetable", {"classId": 4, "teacherId": TEACHER_ID, "day": "Monday", "startTime": "08:00", "endTime": "08:40", "subject": "English"}, token=ADMIN)
check("timetable Mon added (201)", s in (200, 201), (s, r))
s, r = call("GET", "/api/parent/overview", token=PARENT)
tt = []
if s == 200:
    for c in r.get("children", []):
        tt = c.get("timetable", [])
days = [t.get("day") for t in tt]
check("parent timetable Monday before Wednesday (day order)", days.index("Monday") < days.index("Wednesday"), days)

fails = [n for n, ok, _ in results if not ok]
print("\n==== %d/%d PASS ====" % (len(results) - len(fails), len(results)))
if fails:
    print("FAILURES:", fails)
