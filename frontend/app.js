/* Dar-e-Ilm Credit Education System Portal, public frontend.
   Plain JavaScript, no frameworks, no build step.
   Hash based views: #/login, #/signup, #/setup, #/forgot-password, #/admin, #/teacher, #/parent.
   Every fetch reads window.API_BASE from config.js.
   Dates are YYYY-MM-DD, months are YYYY-MM, times are HH:MM.
   The server enforces all permissions. UI hiding is only for clarity. */

(function () {
  "use strict";

  var API_BASE = (window.API_BASE || "").replace(/\/$/, "");
  var API_CONFIGURED = API_BASE && API_BASE !== "__API_BASE__";
  var TOKEN_KEY = "dil_portal_token";
  var USER_KEY = "dil_portal_user";
  var LANG_KEY = "dil_portal_lang";
  var DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  var CLASSES = ["Playgroup", "Nursery", "Prep", "Class 1", "Class 2", "Class 3", "Class 4", "Class 5"];
  var ATTENDANCE = ["Present", "Absent", "Late", "Leave"];
  var STATUSES = ["Present", "Absent", "Late", "Leave"];
  var BACKUP_REGISTERS = ["users", "students", "attendance", "staff_attendance", "homework", "exams", "marks", "diary", "notices", "timetable"];

  var viewEl = document.getElementById("view");
  var bannerEl = document.getElementById("setupBanner");
  var toastEl = document.getElementById("toast");
  var logoutBtn = document.getElementById("logoutBtn");
  var headerLoginBtn = document.getElementById("headerLoginBtn");
  var langBtn = document.getElementById("langToggle");

  /* Language: English and Urdu toggle for the main labels. */
  var I18N = {
    en: {
      schoolName: "Dar-e-Ilm Credit Education System",
      motto: "Nurturing Faith, Building Future",
      loginTitle: "Log in to the school portal",
      loginSub: "Admins log in with their email. Teachers and parents log in with the phone number and password from their approved request.",
      loginId: "Email or phone number",
      phone: "Phone number", password: "Password", login: "Log in",
      requestAccess: "Request access / Sign up",
      show: "Show", hide: "Hide",
      myStudents: "My Students",
      myStudentsSub: "These children are with me.",
      tch_dashTitle: "Teacher dashboard",
      tch_dashSub: "Your classes and your day, in one place.",
      tch_myDay: "My Day",
      tch_checkIn: "Check in for today",
      tch_checkInHint: "Marks your staff attendance as Present for today.",
      tch_noLectures: "No lectures today.",
      tch_noLecturesNext: "Add a lecture from the Timetable tab.",
      tch_staffMonth: "My attendance this month",
      tch_attTitle: "Class attendance, one tap per student",
      tch_loadStudents: "Load students",
      tch_markAllPresent: "Mark all present",
      tch_saveAttendance: "Save attendance",
      tch_pickClassLoad: "Pick a class and load the students.",
      tch_pickClassFirst: "Pick a class first.",
      tch_loadFirst: "Load the students first.",
      tch_noStudentsClass: "No students in this class yet.",
      tch_monthlySummary: "Monthly summary",
      tch_viewMonth: "View month",
      tch_noAttMonth: "No attendance in this month yet.",
      tch_addHomework: "Add homework",
      tch_title: "Title",
      tch_details: "Details",
      tch_dueDate: "Due date",
      tch_myHomework: "My homework",
      tch_noHomework: "No homework yet.",
      tch_noHwNext: "Add the first homework from the form above.",
      tch_due: "Due",
      tch_noDueDate: "no due date",
      tch_createExam: "Create an exam",
      tch_totalMarks: "Total marks",
      tch_date: "Date",
      tch_exams: "Exams",
      tch_noExams: "No exams yet.",
      tch_noExamsNext: "Create the first exam from the form above.",
      tch_enterMarks: "Enter marks",
      tch_deleteExam: "Delete exam",
      tch_viewReportCard: "View report card",
      tch_reportHint: "Pick a student to see their report card with percentage and grade.",
      tch_selectStudent: "Select a student",
      tch_enterMarksHead: "Enter marks, total",
      tch_saveMarks: "Save marks",
      tch_diaryTitle: "Daily diary",
      tch_note: "Note",
      tch_addNote: "Add note",
      tch_myDiary: "My diary notes",
      tch_noDiary: "No diary notes yet.",
      tch_noDiaryNext: "Add the first note from the form above.",
      tch_logHint: "Log what you taught each day, so the office and the principal can see the classwork.",
      tch_pastEntries: "Past entries",
      tch_notesHint: "Upload notes for your class, PDF, image or Word document, maximum 10 MB.",
      tch_uploadedNotes: "Uploaded notes",
      tch_coursesHint: "Courses assigned to you, with their syllabus topics in order.",
      tch_noticesTitle: "Notices",
      tch_allNotices: "All notices",
      tch_noticeBody: "Notice",
      tch_showTo: "Show to",
      tch_everyone: "Everyone",
      tch_teachersOnly: "Teachers only",
      tch_parentsOnly: "Parents only",
      tch_postNotice: "Post notice",
      tch_myTimetable: "My timetable, whole week",
      tch_addLecture: "Add one of my lectures",
      tch_day: "Day",
      tch_startTime: "Start time",
      tch_endTime: "End time",
      tch_addLectureBtn: "Add lecture",
      tch_myLectures: "My lectures",
      tch_instructions: "Instructions from the office",
      tch_messages: "Messages with parents of my class",
      tch_msgHint: "Two way thread with the parent of each child in your class.",
      tch_noThreads: "No conversations yet. Parents appear here once they message you, or after the admin links them.",
      tch_open: "Open",
      tch_examExample: "For example, English Test 1",
      tch_subjectExample: "For example, English",
      tch_topicExample: "For example, Alphabet sounds",
      tch_taughtPlaceholder: "What was taught in this lesson",
      tch_fileExample: "For example, English notes, week 1",
      par_dashTitle: "Parent dashboard",
      par_dashSub: "This is your child's portal. You only ever see your own linked child.",
      par_noChild: "No child linked yet",
      par_noChildText: "Your account is approved, but no child is linked to it yet. Please contact the school office, phone",
      par_noChildText2: "and the admin will link your child.",
      par_month: "Month",
      par_changeMonth: "Change month",
      par_view: "View",
      par_attendance: "Attendance",
      par_today: "Today",
      par_notMarkedYet: "Not marked yet.",
      par_monthly: "Monthly",
      par_totalWord: "total",
      par_noAttRows: "No attendance rows for this month yet.",
      par_homework: "Homework",
      par_report: "Report Card",
      par_diary: "Diary",
      par_notices: "Notices",
      par_timings: "Class timings",
      par_timetable: "Class timetable",
      par_messages: "Messages with the class teacher",
      par_msgHint: "Send a message to the class teacher and read their replies here.",
      par_noReport: "No report card yet. Marks appear here once the teacher enters them.",
      par_noHwNext: "Your child's teacher has not added homework yet.",
      par_noDiaryNext: "Your child's teacher has not added a diary note yet.",
      par_noTtNext: "Your child's teacher has not added a timetable yet.",
      par_noThread: "No conversation yet. Ask the school office for the class teacher name, or wait for the teacher first message. The admin can also start the thread.",
      par_grade: "Grade",
      par_totalObtained: "Total obtained",
      par_outOf: "out of",
      par_pctNote: "Percentage is calculated over attempted exams only.",
      par_notMarked: "Not marked",
      par_noExams: "No exams yet.",
      par_exam: "Exam",
      par_date: "Date",
      par_marks: "Marks",
      par_totalMarks: "Total",
      par_open: "Open",
      classLabel: "Class",
      parent: "Parent",
      noParentLinked: "No parent linked yet",
      noPhone: "No phone number",
      attendanceThisMonth: "Attendance this month",
      attPresent: "Present", attAbsent: "Absent", attLate: "Late", attLeave: "Leave",
      noAttendanceYet: "No attendance yet",
      noStudentsYet: "No students in your classes yet.",
      sameAsMyStudents: "Same children as My Students, in the same order.",
      courses: "Courses",
      teacherPreview: "Teacher preview",
      whatITaught: "What I taught",
      myNotes: "My notes",
      myCourses: "My courses",
      previewBanner: "Admin preview: you are viewing this teacher's portal. Read-only.",
      marked: "Marked",
      byWord: "by",
      noCoursesYet: "No courses yet.",
      courseName: "Course name",
      subjectLabel: "Subject",
      descriptionLabel: "Description",
      addCourse: "Add course",
      addTopic: "Add topic",
      topicTitle: "Topic title",
      topicDetails: "Topic details",
      editCourse: "Edit course",
      saveChanges: "Save changes",
      deleteCourse: "Delete course",
      deleteTopic: "Delete topic",
      topicsLabel: "Syllabus topics",
      noTopicsYet: "No topics yet.",
      teachingDate: "Date",
      topicLabel: "Topic",
      whatWasTaught: "What was taught",
      addLog: "Add log entry",
      noLogsYet: "No teaching log entries yet.",
      uploadNotes: "Upload notes",
      fileTitle: "File title",
      chooseFile: "Choose a file",
      noFilesYet: "No notes files yet.",
      downloadFile: "Download",
      allThreads: "All message threads",
      noThreadsYet: "No message threads yet.",
      deleteLabel: "Delete",
      confirmDelete: "Delete this record? This cannot be undone.",
      attendanceHistory: "Attendance history",
      noAttendanceRows: "No attendance rows yet.",
      noAttendanceSaved: "No attendance saved for this date yet.",
      totalStudents: "Students",
      totalTeachers: "Teachers",
      totalParents: "Parents",
      pendingRequests: "Pending requests",
      presentToday: "Present today",
      notMarkedToday: "Not marked today",
      todayAttendanceTitle: "Today attendance by class",
      notMarked: "Not marked",
      noClassesYet: "No classes yet.",
      staffReport: "Monthly staff report",
      adm_overviewTitle: "School overview",
      adm_overviewSub: "School at a glance for today.",
      adm_requestsTitle: "Access requests",
      adm_requestsSub: "Approve teachers and parents, or reject a request.",
      adm_requestsEmpty: "No access requests yet.",
      adm_requestsEmptySub: "New teacher and parent requests will appear here for approval.",
      adm_usersTitle: "Users",
      adm_usersSub: "Manage accounts, assign teachers to classes, and link parents to children.",
      adm_usersEmpty: "No users yet.",
      adm_usersEmptySub: "Approved teachers and parents will appear here.",
      adm_classesTitle: "Classes",
      adm_classesSub: "Add a class, rename it, or remove a class that is empty.",
      adm_classesEmpty: "No classes yet.",
      adm_classesEmptySub: "Add the first class with the form above.",
      adm_studentsTitle: "Students",
      adm_studentsSub: "Add students, move them between classes, or remove them.",
      adm_studentsEmpty: "No students yet.",
      adm_studentsEmptySub: "Add the first student with the form above.",
      adm_staffTitle: "Staff attendance",
      adm_staffSub: "Mark teachers daily and check the monthly report.",
      adm_staffEmpty: "No staff attendance rows for this month yet.",
      adm_staffEmptySub: "Mark the first teacher above to start this month.",
      adm_dayTitle: "Day by day view",
      adm_daySub: "Pick a teacher and a date to see that day record, for the Principal.",
      adm_noDayRecord: "No record for that day.",
      adm_insTitle: "Office instructions and duties",
      adm_insSub: "Send to one teacher or to all teachers. Teacher acknowledgement is shown below.",
      adm_insEmpty: "No instructions yet.",
      adm_insEmptySub: "Send the first instruction with the form above.",
      adm_sentTitle: "Sent instructions",
      adm_ttTitle: "Class timetable",
      adm_ttSub: "Add lectures and see the whole week by teacher.",
      adm_lecturesTitle: "All lectures",
      adm_lecturesEmpty: "No timetable entries yet.",
      adm_lecturesEmptySub: "Add the first lecture with the form above.",
      adm_lecturesEmptyReadonly: "No lectures scheduled yet.",
      adm_byTeacherTitle: "By teacher view",
      adm_byTeacherSub: "Pick a teacher to see the whole week of lectures with class, day and time.",
      adm_noLectures: "No lectures.",
      adm_noticesTitle: "Notices",
      adm_noticesSub: "Post a notice for everyone, for teachers only, or for parents only.",
      adm_allNoticesTitle: "All notices",
      adm_noticesEmpty: "No notices yet.",
      adm_noticesEmptySub: "Post the first notice with the form above.",
      adm_msgsSub: "Every teacher and parent conversation, read-only. Open a thread to read the full conversation or delete a message.",
      adm_msgsEmptySub: "When teachers and parents start messaging, their conversations will appear here.",
      adm_noThreadMsgs: "No messages in this thread yet.",
      adm_feesSub: "Set the fee once per class, record payments, and check the monthly report.",
      adm_admissionsSub: "Admission forms from the Google Sheet, ready to add as students.",
      adm_feeReportSub: "Totals for the selected month and class, with every student.",
      adm_feeNoRowsSub: "Record a payment above and it will appear here.",
      adm_feeNoSettingsSub: "Set the fee for a class with the form above.",
      adm_coursesSub: "Create a course, link it to a class and a teacher, then add its syllabus topics in order.",
      adm_coursesEmptySub: "Create the first course with the form above.",
      adm_previewSub: "Pick a teacher to see their whole portal exactly as they see it. This view is read-only.",
      adm_previewEmpty: "Pick a teacher above to see their portal.",
      adm_backupSub: "The portal saves a full copy of all records every day automatically. Download a copy any time, or restore a snapshot.",
      adm_manualTitle: "Records backup",
      adm_manualSub: "Download the full backup of everything, or a spreadsheet (CSV) per register. Records are never lost if the backup is saved regularly. Passwords are excluded from the backup.",
      adm_csvTitle: "Spreadsheet per register (CSV)",
      adm_pendingReq: "Pending access requests",
      adm_activeTeachers: "Active teachers",
      adm_activeParents: "Active parents",
      adm_totalUsers: "Total users",
      adm_assignClass: "Assign class",
      adm_pickChild: "Pick the child from the student list",
      adm_createHere: "Or create the student right here",
      adm_newStuClass: "Class for the new student",
      adm_approve: "Approve with one tap",
      adm_reject: "Reject",
      adm_approved: "approved",
      adm_rejected: "rejected",
      adm_pending: "pending",
      adm_active: "active",
      adm_inactive: "inactive",
      adm_noClassesSub: "Add a class first, then attendance will appear here.",
      adm_admNoRowsSub: "New admission form entries will appear here.",
      adm_selectTeacher: "Select a teacher",
      adm_markStaff: "Mark staff attendance",
      adm_sendIns: "Send instruction",
      adm_addLecture: "Add lecture",
      adm_postNotice: "Post notice",
      adm_open: "Open",
      adm_save: "Save",
      adm_rename: "Rename",
      adm_addClass: "Add class",
      adm_addStudent: "Add student",
      adm_assignTeacher: "Assign teacher",
      adm_linkParent: "Link parent",
      adm_deactivate: "Deactivate",
      adm_reactivate: "Reactivate",
      adm_viewDay: "View day",
      absentToday: "Who is absent today",
      notMarkedReason: "Not marked today",
      markedAbsentReason: "Marked Absent today",
      allMarkedToday: "Everyone is marked for today.",
      daysMarked: "Days marked",
      exportCsv: "Download report as CSV",
      printReportCard: "Print report card",
      overdue: "Overdue",
      unread: "unread",
      youLabel: "You",
      searchPlaceholder: "Search by name or phone",
      searchStudents: "Search students",
      searchUsers: "Search users",
      searchThreads: "Search conversations",
      searchLogs: "Search teaching logs",
      noSearchResults: "No matches for this search.",
      reportNotAvailable: "Monthly report is not available yet.",
      noTeachersYet: "No teachers yet.",
      loginTimings: "Timings: 8:00-1:30, Friday 8:00-12:00. Phone / WhatsApp:",
      loginWaitingHint: "If your request is still waiting, the login message will say so. You cannot log in before the admin approves your request.",
      loginLoggingIn: "Logging in, please wait.",
      sessionEnded: "Your session ended. Please log in again.",
      aboutSchool: "About the school",
      aboutAddress: "Dar-e-Ilm Credit Education System, Depalpur Campus, Pepli Pahar Road, Royal City, Depalpur, District Okara, Punjab, Pakistan.",
      aboutProject: "A project of Saadat School System and Colleges, Faisalabad.",
      aboutClasses: "Classes: Playgroup, Nursery, Prep, Class 1 to Class 5.",
      aboutStaff: "Principal: Ahmad Hassan. Admin: Jameela Sadaf.",
      aboutEmail: "Email: dareilmcrediteducationsystem@gmail.com",
      aboutParents: "Parents: this portal is your child's portal. Children are too young for their own logins, so you log in and see only your own linked child.",
      land_heroEyebrow: "Parent and teacher portal",
      land_heroSub: "Attendance, homework, report cards, fees and messages for every child, all in one place.",
      land_depalpurCampus: "Depalpur Campus",
      land_project: "A project of Saadat School System and Colleges, Faisalabad",
      land_entryTitle: "Choose how to enter",
      land_adminLogin: "Admin login",
      land_adminSub: "School office, with email",
      land_teacherLogin: "Teacher login",
      land_teacherSub: "Phone number and password",
      land_parentLogin: "Parent login",
      land_parentSub: "Your child portal, with phone number",
      land_requestTitle: "Request access",
      land_requestSub: "New teachers and parents sign up here",
      land_featuresTitle: "Everything in one place",
      land_featureAttendance: "Attendance",
      land_featureAttendanceSub: "Marked every day, by class",
      land_featureHomework: "Homework",
      land_featureHomeworkSub: "Class work, set and seen",
      land_featureReport: "Report cards",
      land_featureReportSub: "Marks and grades, by term",
      land_featureFees: "Fees",
      land_featureFeesSub: "Monthly fee and payments",
      land_featureMessaging: "Messaging",
      land_featureMessagingSub: "Teachers and parents, in touch",
      land_featureCourses: "Courses",
      land_featureCoursesSub: "Syllabus topics, in order",
      land_statClasses: "Playgroup to Class 5",
      land_statCampuses: "2 campuses",
      land_statPtm: "Monthly PTM",
      land_statSession: "Session 2026-27",
      land_contactTitle: "Visit or call the school",
      land_contactTimings: "Timings: 8:00-1:30, Friday 8:00-12:00",
      land_contactPrincipal: "Principal: Ahmad Hassan",
      land_contactAdmin: "Admin: Jameela Sadaf",
      land_contactPhone: "Phone / WhatsApp",
      auth_backHome: "Back to home",
      signupIntro: "Fill in this form and the school office will approve it. You can log in after approval, with the phone number and password you choose here. You cannot log in before approval.",
      signupFullName: "Full name",
      signupRole: "Role",
      signupTeacher: "Teacher",
      signupParent: "Parent",
      signupChildName: "Child name",
      signupChildClass: "Child class",
      signupChoosePassword: "Choose a password (at least 6 characters)",
      signupConfirmPassword: "Confirm password",
      signupSendRequest: "Send request",
      signupSending: "Sending, please wait.",
      signupSubjectExample: "For example, English",
      signupAlreadyApproved: "Already approved?",
      signupPasswordsMismatch: "The two passwords do not match.",
      signupSent: "Your request is sent. The admin will approve it, and login will work after approval.",
      setupTitle: "First run setup",
      setupIntro: "Welcome to the Dar-e-Ilm portal. The database starts empty, so the school office creates the first admin account here. This screen only appears once.",
      setupAdminName: "Admin name",
      setupAdminEmail: "Admin email (this is the admin login)",
      setupAdminPhone: "Admin phone number (optional)",
      setupChoosePassword: "Choose a password (at least 6 characters)",
      setupCreateAdmin: "Create admin account",
      setupCreating: "Creating, please wait.",
      setupHint: "After setup, log in with this email and password, then approve teacher and parent requests from the admin dashboard. Teachers and parents log in with their phone number.",
      setupCreated: "Admin account created. Please log in now.",
      requestDecisionApprovedTeacher: "Teacher approved.",
      requestDecisionApprovedParent: "Parent approved and linked to the child.",
      requestDecisionRejected: "Request rejected.",
      fees: "Fees",
      admissions: "Admissions",
      feePerClass: "Monthly fee per class",
      feeSetHint: "Set the fee once per class. The amount is shown to teachers and parents. No fee is shown until you set it here.",
      tch_feeHint: "The admin sets the fee once per class. Until then, no fee is shown here. You can record payments for your classes below.",
      feeAmount: "Fee amount (PKR)",
      feePeriodLabel: "Period label",
      feePeriodLabelHint: "For example, Monthly",
      feeSave: "Save fee",
      feeSaved: "Fee saved.",
      feeNotSet: "Fee not set",
      feeNotSetHint: "The admin has not set a fee for this class yet.",
      feeCurrent: "Current fees",
      feeNoSettings: "No fee is set for any class yet.",
      recordPayment: "Record a payment",
      feeStudent: "Student",
      feeSelectStudent: "Select a student",
      feeSelectClass: "Select a class",
      feePeriod: "Month",
      feeAmountPaid: "Amount paid (PKR)",
      feeMethod: "Payment method",
      feeMethodCash: "Cash",
      feeMethodBank: "Bank",
      feeMethodOnline: "Online",
      feeMethodOther: "Other",
      feeReceiptNo: "Receipt number",
      feeNote: "Note",
      feeSavePayment: "Save payment",
      feePaymentSaved: "Payment recorded.",
      feeMarkPaidFull: "Mark paid in full",
      feeTeacherPayHint: "Record a payment for a student in your own classes. The fee list updates right away.",
      feeReport: "Fee report",
      feeDue: "Due",
      feeCollected: "Collected",
      feePending: "Pending",
      feePaid: "Paid",
      feePartial: "Partial",
      feeUnpaid: "Unpaid",
      feeOverdue: "Overdue",
      feeSearch: "Search fee records",
      feeNoRows: "No fee records for this month yet.",
      feeEditPayment: "Edit payment",
      feeDeletePayment: "Delete payment",
      feeDeleteSetting: "Remove fee",
      feeDeleteSettingConfirm: "Remove the fee for this class? Students in this class will show as fee not set.",
      feeDeleteConfirm: "Delete this payment record? This cannot be undone.",
      feePaymentDeleted: "Payment deleted.",
      feePaymentUpdated: "Payment updated.",
      feeExport: "Export fees CSV",
      feeExported: "Fees CSV downloaded.",
      feePickClassFirst: "Pick a class first.",
      feePickStudentFirst: "Pick a student first.",
      feeEnterAmount: "Enter a fee amount greater than zero.",
      feeAllClasses: "All classes",
      feeStatus: "Status",
      feePaidAmount: "Paid amount",
      feePaidAt: "Paid on",
      feeCancel: "Cancel",
      feeHistory: "Payment history",
      feeNoHistory: "No payment history yet.",
      feeNoFeeInfo: "No fee information yet.",
      skeletonLoading: "Loading, please wait.",
      admTitle: "Admissions",
      admHint: "New admission form entries arrive here automatically once the Apps Script is installed in the school Google account. Until then, import the sheet as CSV below.",
      admStudent: "Student",
      admFather: "Father",
      admDob: "Date of birth",
      admContact: "Contact",
      admPreviousSchool: "Previous school",
      admSource: "Source",
      admStatus: "Status",
      admReceived: "Received",
      admPending: "Pending",
      admAdded: "Added",
      admDismissed: "Dismissed",
      admAddAsStudent: "Add as student",
      admDismiss: "Dismiss",
      admDismissConfirm: "Dismiss this admission? The application will be marked dismissed.",
      admDismissedMsg: "Admission dismissed.",
      admAddedParent: "Student added and parent linked.",
      admAddedNoParent: "Student added. No parent was linked.",
      admNoRows: "No admission applications yet.",
      admSearch: "Search admissions",
      admAllStatuses: "All statuses",
      admImport: "Import CSV",
      admImportHint: "Choose the admissions CSV file from the Google Sheet. The file is read in your browser and sent to the portal.",
      admImportDone: "Import done.",
      admImporting: "Importing, please wait.",
      admCreated: "created",
      admUpdated: "updated",
      admSkipped: "skipped",
      admChooseFile: "Choose a CSV file first.",
      admPickClass: "Pick a class for the new student.",
      autoBackupTitle: "Automatic daily backup",
      autoBackupHint: "The portal saves a full copy of all records every day automatically at 2:00 AM PKT and keeps the last 30 days.",
      autoBackupNow: "Back up now",
      autoBackupNowDone: "Backup saved:",
      autoBackupLatest: "Latest snapshot",
      autoBackupNone: "No automatic backup yet.",
      autoBackupNoneSub: "The first automatic backup runs at 2:00 AM PKT tonight, or press Back up now to save one right away.",
      autoBackupList: "Saved snapshots",
      autoBackupRecords: "records",
      autoBackupRestore: "Restore",
      autoBackupRestoreConfirm: "Restore this snapshot? All current data will be replaced by the snapshot. This cannot be undone.",
      autoBackupRestored: "Snapshot restored.",
      driveTitle: "Back up to Google Drive",
      driveSub: "Save a full copy of the portal database to the school's Google Drive.",
      driveHint: "One click uploads a full copy of the portal database to the school's Google Drive folder \"Dar-e-Ilm Portal Backups\".",
      driveButton: "Back up to Google Drive",
      driveWorking: "Uploading to Google Drive, please wait.",
      driveDone: "Backup saved to Google Drive:",
      driveView: "View in Google Drive",
      driveList: "Drive backups",
      driveNone: "No Drive backups yet.",
      driveNotConnected: "Google Drive is not connected yet. Ask Muse to finish the one-time Drive setup, then one-click backup will work here.",
      driveRestore: "Restore",
      driveRestoreConfirm: "Restore will replace current portal data with this backup. Continue?",
      driveRestored: "Backup restored from Google Drive.",
      /* Round 2 fixes: toasts, confirms, tabs, change password, errors. */
      retry: "Retry",
      sessionCheckTitle: "Could not check your session",
      sessionCheckError: "The portal could not be reached. Check your connection and try again.",
      feesLoadError: "The fee details could not be loaded. Please try again later.",
      networkError: "Could not reach the server. Check your connection and try again.",
      pwChanged: "Your password has been changed.",
      changePwTitle: "Change my password",
      changePwHint: "Only your own password can be changed here. Passwords are at least 6 characters.",
      changePwCurrent: "Current password",
      changePwNew: "New password",
      changePwButton: "Change password",
      tabOverview: "Overview",
      tabRequests: "Access requests",
      tabUsers: "Users",
      tabClasses: "Classes",
      tabStudents: "Students",
      tabStaff: "Staff attendance",
      tabInstructions: "Instructions",
      tabTimetable: "Timetable",
      tabNotices: "Notices",
      tabMessages: "Messages",
      tabBackup: "Records backup",
      tabMyDay: "My Day",
      tabAttendance: "Attendance",
      tabHomework: "Homework",
      tabExams: "Exams and marks",
      tabDiary: "Diary",
      deleted: "Deleted.",
      loggedOut: "You are logged out.",
      welcomeUser: "Welcome, {name}.",
      requestRejected: "Request rejected.",
      parentApproved: "Parent approved and linked to the child.",
      teacherAssigned: "Teacher assigned to the class.",
      parentLinked: "Parent linked to the child.",
      accountDeactivated: "Account deactivated.",
      accountReactivated: "Account reactivated.",
      classAdded: "Class added.",
      classRenamed: "Class renamed.",
      classDeleted: "Class deleted.",
      studentAdded: "Student added.",
      studentUpdated: "Student updated. The student is moved to the chosen class.",
      studentDeleted: "Student deleted.",
      staffAttendanceMarked: "Staff attendance marked.",
      staffReportDownloaded: "Staff report downloaded.",
      instructionSent: "Instruction sent.",
      lectureAdded: "Lecture added.",
      lectureDeleted: "Lecture deleted.",
      noticePosted: "Notice posted.",
      messageSent: "Message sent.",
      courseAdded: "Course added.",
      topicAdded: "Topic added.",
      pickTeacherClass: "Pick a teacher and a class.",
      courseUpdated: "Course updated.",
      topicDeleted: "Topic deleted.",
      courseDeleted: "Course deleted.",
      fullBackupDownloaded: "Full backup downloaded.",
      homeworkAdded: "Homework added.",
      homeworkDeleted: "Homework deleted.",
      examCreated: "Exam created.",
      examDeleted: "Exam and its marks deleted.",
      diaryNoteAdded: "Diary note added.",
      diaryNoteDeleted: "Diary note deleted.",
      logEntryAdded: "Log entry added.",
      logEntryDeleted: "Log entry deleted.",
      notesUploaded: "Notes uploaded.",
      uploading: "Uploading, please wait.",
      msgNewConversation: "Start a new conversation",
      msgPickParent: "Pick a parent",
      msgPickTeacher: "Pick a teacher",
      msgStart: "Start",
      fileDeleted: "File deleted.",
      acknowledged: "Acknowledged.",
      checkedIn: "Checked in for today.",
      checkedInToday: "Checked in today, {time}.",
      staffMonthUnavailable: "Monthly attendance could not be loaded.",
      tch_goAttendance: "Mark attendance",
      allPresent: "All students marked present.",
      attendanceSaved: "Attendance saved for {n} students.",
      marksSaved: "Marks saved.",
      confirmRejectRequest: "Reject this request? The person will not be able to log in.",
      confirmDeactivate: "Deactivate this account? The person will be logged out at once and cannot log in.",
      confirmDeleteClass: "Delete this class? It can only be deleted when it is empty.",
      confirmDeleteStudent: "Delete this student? Their parent links, attendance rows and marks are also removed.",
      confirmDeleteLecture: "Delete this lecture?",
      confirmDeleteHomework: "Delete this homework?",
      confirmDeleteExam: "Delete this exam? Its marks are deleted too. Use this for a mistaken exam.",
      confirmDeleteDiary: "Delete this diary note?",
      /* QA round: new keys for translated errors, labels and confirms. */
      requestFailed: "Something went wrong. Please try again.",
      downloadFailed: "Download failed. Please try again.",
      uploadFailed: "Upload failed. Please try again.",
      setupNotReady: "The portal is being set up. The school office is connecting it to the school system. Please try again later.",
      loggedInAs: "Logged in as",
      roleAdmin: "Admin",
      roleTeacher: "Teacher",
      roleParent: "Parent",
      changePwConfirm: "Confirm new password",
      pwMismatch: "The two passwords do not match.",
      pwSameAsCurrent: "The new password must be different from the current password.",
      invalidPhone: "Enter a valid mobile number, for example 03001234567.",
      childNameRequired: "Enter the child name.",
      timeEndAfterStart: "End time must be after start time.",
      feeAmountTooLarge: "Amount is too large. Enter an amount up to 10,000,000.",
      nameRequired: "Enter a name.",
      alreadyExists: "This name already exists.",
      topicTitleRequired: "Enter a topic title.",
      admReadFileFailed: "Could not read this file. Please try another file.",
      confirmMarkAllPresent: "Mark all students in this class present for this date?",
      confirmMarkPaidFull: "Record the full remaining fee as paid in cash?",
      pickStudentOrNew: "Pick an existing student, or enter a new student name and class.",
      fileTooLarge: "The file is larger than 10 MB. Please pick a smaller file.",
      par_myChildren: "My children",
      quickJump: "Quick jump",
      par_timingsText: "8:00-1:30, Friday 8:00-12:00",
      selectCourseOptional: "Select a course (optional)",
      teacherLabel: "Teacher",
      dayLabel: "Day",
      dateLabel: "Date",
      statusLabel: "Status",
      monthLabel: "Month",
      addClassLabel: "Add a class",
      classExample: "For example, Class 6",
      renameLabel: "Rename",
      classDeleteHint: "A class can only be deleted when it is empty. If it has students or records, the delete is refused and the reason is shown.",
      addStudentLabel: "Add a student",
      studentNamePh: "Student name",
      filterByClass: "Filter by class",
      allClasses: "All classes",
      staffHint: "The office marks teachers daily. Pick a teacher in the monthly report to see a day by day view.",
      staffMarksAll: "All staff marks",
      thMarked: "Marked",
      thStudent: "Student",
      instSendTo: "Send to",
      instAllTeachers: "All teachers",
      instTo: "To",
      yesWord: "Yes",
      noWord: "Not yet",
      acknowledgeBtn: "Acknowledge",
      noticeLabel: "Notice",
      noticeShowTo: "Show to",
      noticeAll: "Everyone",
      noticeTeachers: "Teachers only",
      noticeParents: "Parents only",
      msgConversation: "Conversation",
      msgConversationWith: "Conversation with",
      msgTitle: "Messages",
      msgAdminHint: "The admin can message anyone. Pick a conversation to open it.",
      msgNoConv: "No conversations yet.",
      msgNoMessages: "No messages in this thread yet.",
      msgReply: "Reply",
      msgSend: "Send message",
      backupDownloadFull: "Download full backup (JSON)",
      regDownloaded: "{reg} spreadsheet downloaded.",
      marksRange: "(0 to {total})",
      adm_deactivateHint: "Deactivating an account stops its login at once. The person is logged out immediately.",
      adm_assignTitle: "Assign a teacher to a class",
      adm_linkTitle: "Link a parent to a child",
      adm_classesLabel: "Classes", adm_childrenLabel: "Children",
      filterRole: "Filter by role",
      allRoles: "All roles",
      sinceWord: "since",
      thisIsYou: "this is you",
      childLabel: "Child",
      adm_pickStudentCreate: "Select a student, or create one below",
      adm_newNamePh: "Student name, for example {name}",
      logout: "Log out",
      campusName: "Depalpur Campus",
      footAddress: "Pepli Pahar Road, Royal City, Depalpur, District Okara, Punjab, Pakistan",
      footProject: "A project of Saadat School System and Colleges, Faisalabad",
      footPrincipal: "Principal: Ahmad Hassan",
      footAdmin: "Admin: Jameela Sadaf",
      footTimings: "Timings: 8:00-1:30, Friday 8:00-12:00",
      footPhone: "Phone / WhatsApp",
      footEmail: "Email",
      srvInvalidPhone: "Invalid phone number or password.",
      srvInvalidEmail: "Invalid email or password.",
      srvWrongCurrent: "Current password is wrong.",
      srvStorageNotConfigured: "File storage is not configured.",
      srvNotLoggedIn: "Not logged in. Please log in first.",
      srvSessionEnded: "Your session ended. Please log in again.",
      srvSyncNotConfigured: "Admissions sync is not configured yet.",
      /* Forgot password, profile email, admin password reset, polish. */
      fpTitle: "Forgot password?",
      fpIntro: "Enter your email (admin) or phone number (teacher or parent). If an email is saved for your account, a 6-digit code will be sent to it.",
      fpSendCode: "Send code",
      fpSending: "Sending, please wait.",
      fpStep2Hint: "Enter the 6-digit code from your email, then choose a new password. The code expires in 15 minutes.",
      fpCode: "6-digit code",
      fpReset: "Reset password",
      fpResetting: "Resetting, please wait.",
      fpResetDone: "Your password has been reset. Please log in with your new password.",
      fpResend: "Resend code",
      fpCodeInvalid: "Enter the 6-digit code from your email.",
      fpNoEmail: "No email is saved for this account. Please ask the school office (admin) to reset your password, or add an email to your profile after logging in.",
      fpBackToLogin: "Back to login",
      fpLoginIdRequired: "Enter your email or phone number.",
      fpPwTooShort: "Password must be at least 6 characters.",
      fpChangeLoginId: "Use a different email or phone number",
      fpResendWait: "Resend code ({s}s)",
      fpCodePlaceholder: "••••••",
      fpLoginNow: "Log in now",
      loginAsAdmin: "Logging in as Admin. Use your email address.",
      loginAsTeacher: "Logging in as Teacher. Use your phone number.",
      loginAsParent: "Logging in as Parent. Use your phone number.",
      chooseClass: "Choose a class",
      classRequired: "Please choose a class.",
      fpInvalidLoginId: "Check your email or phone number.",
      pickOneStudentOrNew: "Pick an existing student or type a new name, not both.",
      pickParentStudent: "Pick a parent and a student first.",
      tch_pickStudentFirst: "Pick a student first.",
      topicDetailsPh: "Short details for the teacher",
      admFileTooLarge: "That file is too large. Choose a file under 1 MB.",
      langToggleLabel: "Switch language",
      logoutFirstReset: "You are already logged in. Log out first to reset your password.",
      pageNotFound: "Page not found",
      pageNotFoundSub: "The link you followed does not exist.",
      srvPendingApproval: "Your request is waiting for admin approval. Please wait for approval before logging in.",
      srvRequestRejected: "Your access request was rejected. Please contact the school office.",
      srvAccountInactive: "Your account is inactive. Please contact the school office.",
      srvLoginRequired: "Email or phone number and password are required.",
      srvNamePhonePwRequired: "Name, phone and password are required.",
      srvFieldTooLong: "One of the fields is too long.",
      srvPwMin6: "Password must be at least 6 characters.",
      srvValidEmail: "Enter a valid email address.",
      srvRoleTeacherParent: "Role must be teacher or parent.",
      srvClassRequired: "Class is required for a teacher.",
      srvChildRequired: "Child name and child class are required for a parent.",
      srvPhoneRegistered: "This phone number is already registered.",
      srvRequestPending: "A request for this phone number is already waiting for approval.",
      srvCodeGeneric: "If an account exists for this email or phone number, a reset code was sent to the email saved on the account.",
      srvWaitMinute: "Please wait a minute before requesting a new code.",
      srvNoEmailSaved: "No email is saved for this account. Please ask the school office (admin) to reset your password, or add an email to your profile after logging in.",
      srvCodeSent: "We sent a 6-digit reset code to your email. It expires in 15 minutes.",
      srvEmailNotSetup: "Email sending is not set up right now. Please ask the school office (admin) to reset your password.",
      srvResetFieldsRequired: "Email or phone number, code and new password are required.",
      srvNewPwMin6: "New password must be at least 6 characters.",
      srvIncorrectCode: "Incorrect code.",
      srvCodeExpired: "This code has expired. Please request a new one.",
      srvTooManyAttempts: "Too many wrong attempts. Please request a new code.",
      srvClassNotFound: "Class not found.",
      srvStudentNotFound: "Student not found.",
      srvTeacherNotFound: "Teacher not found.",
      srvOverpayment: "Payment is more than the amount due.",
      srvFeeNotSet: "Fee not set for this class.",
      srvRequestDecided: "This request is already decided.",
      srvAdmissionDecided: "This admission has already been decided.",
      srvTeacherClassRequired: "Teacher and class are required.",
      srvParentStudentRequired: "Parent and student are required.",
      srvNotAllowedClass: "You are not allowed to see this class.",
      srvTeacherParentNotFound: "Teacher or parent not found.",
      srvSignupSent: "Your request is waiting for admin approval. You can log in after the admin approves it.",
      srvClassHasStudents: "This class cannot be deleted because it has students.",
      srvAttendanceFuture: "Attendance date cannot be in the future.",
      emailLabel: "Email",
      signupEmail: "Email (optional, for password reset)",
      signupEmailHint: "If you add an email, you can reset your password by email if you forget it.",
      invalidEmail: "Enter a valid email address.",
      myEmailTitle: "My email",
      myEmailHint: "Your email is used only to reset your password if you forget it.",
      myEmailSaved: "Your email has been saved.",
      myEmailSave: "Save email",
      admResetPw: "Reset password",
      admResetPwTitle: "Reset password for {name}",
      admResetPwConfirm: "This sets a new password for {name} immediately. Tell them the new password.",
      admResetPwDone: "Password reset for {name}.",
      admEditEmail: "Edit email",
      admEditEmailTitle: "Edit email for {name}",
      admEditEmailHint: "Leave it empty to remove the saved email. The email is only used to reset the password.",
      admEditEmailSaved: "Email updated for {name}.",
      adm_dashTitle: "Admin dashboard",
      timeTo: "to",
      teacherFallback: "Teacher {id}",
      andWord: "and",
      withWord: "with"
    },
    ur: {
      schoolName: "دارالعلم کریڈٹ ایجوکیشن سسٹم",
      motto: "ایمان کی پرورش، مستقبل کی تعمیر",
      loginTitle: "اسکول پورٹل میں لاگ ان کریں",
      loginSub: "ایڈمن اپنے ای میل سے لاگ ان کریں۔ اساتذہ اور والدین اپنی منظور شدہ درخواست والے فون نمبر اور پاس ورڈ سے لاگ ان کریں۔",
      loginId: "ای میل یا فون نمبر",
      phone: "فون نمبر", password: "پاس ورڈ", login: "لاگ ان",
      requestAccess: "رسائی کی درخواست دیں / سائن اپ",
      show: "دکھائیں", hide: "چھپائیں",
      myStudents: "میرے طلبہ",
      myStudentsSub: "یہ بچے میرے پاس ہیں۔",
      tch_dashTitle: "استاد ڈیش بورڈ",
      tch_dashSub: "آپ کی کلاسیں اور آپ کا دن، ایک جگہ۔",
      tch_myDay: "میرا دن",
      tch_checkIn: "آج کے لیے حاضری لگائیں",
      tch_checkInHint: "آج کی آپ کی اسٹاف حاضری حاضر لگ جائے گی۔",
      tch_noLectures: "آج کوئی لیکچر نہیں ہے۔",
      tch_noLecturesNext: "ٹائم ٹیبل ٹیب سے لیکچر شامل کریں۔",
      tch_staffMonth: "اس مہینے میری حاضری",
      tch_attTitle: "کلاس کی حاضری، ہر طالب علم کے لیے ایک ٹیپ",
      tch_loadStudents: "طلبہ لوڈ کریں",
      tch_markAllPresent: "سب کو حاضر لگائیں",
      tch_saveAttendance: "حاضری محفوظ کریں",
      tch_pickClassLoad: "کلاس منتخب کریں اور طلبہ لوڈ کریں۔",
      tch_pickClassFirst: "پہلے کلاس منتخب کریں۔",
      tch_loadFirst: "پہلے طلبہ لوڈ کریں۔",
      tch_noStudentsClass: "اس کلاس میں ابھی کوئی طالب علم نہیں ہے۔",
      tch_monthlySummary: "ماہانہ خلاصہ",
      tch_viewMonth: "مہینہ دیکھیں",
      tch_noAttMonth: "اس مہینے میں ابھی کوئی حاضری نہیں ہے۔",
      tch_addHomework: "ہوم ورک شامل کریں",
      tch_title: "عنوان",
      tch_details: "تفصیل",
      tch_dueDate: "آخری تاریخ",
      tch_myHomework: "میرا ہوم ورک",
      tch_noHomework: "ابھی کوئی ہوم ورک نہیں ہے۔",
      tch_noHwNext: "اوپر والے فارم سے پہلا ہوم ورک شامل کریں۔",
      tch_due: "آخری تاریخ",
      tch_noDueDate: "کوئی آخری تاریخ نہیں",
      tch_createExam: "امتحان بنائیں",
      tch_totalMarks: "کل نمبر",
      tch_date: "تاریخ",
      tch_exams: "امتحانات",
      tch_noExams: "ابھی کوئی امتحان نہیں ہے۔",
      tch_noExamsNext: "اوپر والے فارم سے پہلا امتحان بنائیں۔",
      tch_enterMarks: "نمبر درج کریں",
      tch_deleteExam: "امتحان حذف کریں",
      tch_viewReportCard: "رپورٹ کارڈ دیکھیں",
      tch_reportHint: "رپورٹ کارڈ دیکھنے کے لیے طالب علم منتخب کریں، جس میں فیصد اور گریڈ ہوگا۔",
      tch_selectStudent: "طالب علم منتخب کریں",
      tch_enterMarksHead: "نمبر درج کریں، کل",
      tch_saveMarks: "نمبر محفوظ کریں",
      tch_diaryTitle: "روزانہ ڈائری",
      tch_note: "نوٹ",
      tch_addNote: "نوٹ شامل کریں",
      tch_myDiary: "میرے ڈائری نوٹ",
      tch_noDiary: "ابھی کوئی ڈائری نوٹ نہیں ہے۔",
      tch_noDiaryNext: "اوپر والے فارم سے پہلا نوٹ شامل کریں۔",
      tch_logHint: "ہر دن جو پڑھایا وہ درج کریں، تاکہ دفتر اور پرنسپل کلاس کا کام دیکھ سکیں۔",
      tch_pastEntries: "پچھلی اندراجات",
      tch_notesHint: "اپنی کلاس کے لیے نوٹ اپ لوڈ کریں، پی ڈی ایف، تصویر یا ورڈ دستاویز، زیادہ سے زیادہ 10 ایم بی۔",
      tch_uploadedNotes: "اپ لوڈ شدہ نوٹ",
      tch_coursesHint: "آپ کو دیے گئے کورسز، ان کے نصاب کے موضوعات ترتیب سے۔",
      tch_noticesTitle: "نوٹسز",
      tch_allNotices: "تمام نوٹسز",
      tch_noticeBody: "نوٹس",
      tch_showTo: "کس کو دکھائیں",
      tch_everyone: "سب کو",
      tch_teachersOnly: "صرف اساتذہ",
      tch_parentsOnly: "صرف والدین",
      tch_postNotice: "نوٹس لگائیں",
      tch_myTimetable: "میرا ٹائم ٹیبل، پورا ہفتہ",
      tch_addLecture: "اپنا ایک لیکچر شامل کریں",
      tch_day: "دن",
      tch_startTime: "شروع ہونے کا وقت",
      tch_endTime: "ختم ہونے کا وقت",
      tch_addLectureBtn: "لیکچر شامل کریں",
      tch_myLectures: "میرے لیکچرز",
      tch_instructions: "دفتر کی ہدایات",
      tch_messages: "میری کلاس کے والدین سے پیغامات",
      tch_msgHint: "آپ کی کلاس کے ہر بچے کے والدین سے دو طرفہ گفتگو۔",
      tch_noThreads: "ابھی کوئی گفتگو نہیں ہے۔ والدین یہاں تب آئیں گے جب وہ آپ کو پیغام بھیجیں گے، یا جب ایڈمن انہیں منسلک کرے گا۔",
      tch_open: "کھولیں",
      tch_examExample: "مثال کے طور پر، انگریزی ٹیسٹ 1",
      tch_subjectExample: "مثال کے طور پر، انگریزی",
      tch_topicExample: "مثال کے طور پر، حروف کی آوازیں",
      tch_taughtPlaceholder: "اس سبق میں کیا پڑھایا گیا",
      tch_fileExample: "مثال کے طور پر، انگریزی نوٹ، ہفتہ 1",
      par_dashTitle: "والدین ڈیش بورڈ",
      par_dashSub: "یہ آپ کے بچے کا پورٹل ہے۔ آپ کو صرف اپنا منسلک بچہ نظر آتا ہے۔",
      par_noChild: "ابھی کوئی بچہ منسلک نہیں ہے",
      par_noChildText: "آپ کا اکاؤنٹ منظور شدہ ہے، لیکن ابھی کوئی بچہ منسلک نہیں ہے۔ براہ کرم اسکول دفتر سے رابطہ کریں، فون",
      par_noChildText2: "اور ایڈمن آپ کے بچے کو منسلک کر دے گا۔",
      par_month: "مہینہ",
      par_changeMonth: "مہینہ تبدیل کریں",
      par_view: "دیکھیں",
      par_attendance: "حاضری",
      par_today: "آج",
      par_notMarkedYet: "ابھی نشان نہیں لگایا گیا۔",
      par_monthly: "ماہانہ",
      par_totalWord: "کل",
      par_noAttRows: "اس مہینے کی ابھی کوئی حاضری نہیں ہے۔",
      par_homework: "ہوم ورک",
      par_report: "رپورٹ کارڈ",
      par_diary: "ڈائری",
      par_notices: "نوٹسز",
      par_timings: "کلاس کے اوقات",
      par_timetable: "کلاس ٹائم ٹیبل",
      par_messages: "کلاس ٹیچر سے پیغامات",
      par_msgHint: "کلاس ٹیچر کو پیغام بھیجیں اور ان کے جوابات یہیں پڑھیں۔",
      par_noReport: "ابھی کوئی رپورٹ کارڈ نہیں ہے۔ ٹیچر کے نمبر درج کرتے ہی نمبر یہاں نظر آئیں گے۔",
      par_noHwNext: "آپ کے بچے کے استاد نے ابھی ہوم ورک شامل نہیں کیا ہے۔",
      par_noDiaryNext: "آپ کے بچے کے استاد نے ابھی کوئی ڈائری نوٹ شامل نہیں کیا ہے۔",
      par_noTtNext: "آپ کے بچے کے استاد نے ابھی ٹائم ٹیبل شامل نہیں کیا ہے۔",
      par_noThread: "ابھی کوئی گفتگو نہیں ہے۔ کلاس ٹیچر کا نام اسکول دفتر سے پوچھیں، یا ٹیچر کے پہلے پیغام کا انتظار کریں۔ ایڈمن بھی گفتگو شروع کر سکتا ہے۔",
      par_grade: "گریڈ",
      par_totalObtained: "حاصل کردہ کل نمبر",
      par_outOf: "میں سے",
      par_pctNote: "فیصد صرف ان امتحانات پر نکالا جاتا ہے جن میں نمبر ملے ہیں۔",
      par_notMarked: "نمبر نہیں ملے",
      par_noExams: "ابھی کوئی امتحان نہیں ہے۔",
      par_exam: "امتحان",
      par_date: "تاریخ",
      par_marks: "نمبر",
      par_totalMarks: "کل",
      par_open: "کھولیں",
      classLabel: "کلاس",
      parent: "والدین",
      noParentLinked: "ابھی کوئی والدین منسلک نہیں ہیں",
      noPhone: "فون نمبر نہیں ہے",
      attendanceThisMonth: "اس مہینے کی حاضری",
      attPresent: "حاضر", attAbsent: "غیر حاضر", attLate: "دیر سے", attLeave: "چھٹی",
      noAttendanceYet: "ابھی کوئی حاضری نہیں ہے",
      noStudentsYet: "آپ کی کلاسوں میں ابھی کوئی بچہ نہیں ہے۔",
      sameAsMyStudents: "وہی بچے جو میرے طلبہ میں ہیں، اسی ترتیب میں۔",
      courses: "کورسز",
      teacherPreview: "استاد کا جائزہ",
      whatITaught: "میں نے کیا پڑھایا",
      myNotes: "میرے نوٹس",
      myCourses: "میرے کورسز",
      previewBanner: "ایڈمن جائزہ: آپ اس استاد کا پورٹل دیکھ رہے ہیں۔ صرف دیکھنے کے لیے۔",
      marked: "نشان زدہ",
      byWord: "بذریعہ",
      noCoursesYet: "ابھی کوئی کورس نہیں ہے۔",
      courseName: "کورس کا نام",
      subjectLabel: "مضمون",
      descriptionLabel: "تفصیل",
      addCourse: "کورس شامل کریں",
      addTopic: "موضوع شامل کریں",
      topicTitle: "موضوع کا عنوان",
      topicDetails: "موضوع کی تفصیل",
      editCourse: "کورس میں ترمیم کریں",
      saveChanges: "تبدیلیاں محفوظ کریں",
      deleteCourse: "کورس حذف کریں",
      deleteTopic: "موضوع حذف کریں",
      topicsLabel: "نصاب کے موضوعات",
      noTopicsYet: "ابھی کوئی موضوع نہیں ہے۔",
      teachingDate: "تاریخ",
      topicLabel: "موضوع",
      whatWasTaught: "کیا پڑھایا گیا",
      addLog: "لاگ شامل کریں",
      noLogsYet: "ابھی کوئی تدریسی لاگ نہیں ہے۔",
      uploadNotes: "نوٹس اپ لوڈ کریں",
      fileTitle: "فائل کا عنوان",
      chooseFile: "فائل منتخب کریں",
      noFilesYet: "ابھی کوئی نوٹس فائل نہیں ہے۔",
      downloadFile: "ڈاؤن لوڈ",
      allThreads: "تمام پیغامات",
      noThreadsYet: "ابھی کوئی پیغام نہیں ہے۔",
      deleteLabel: "حذف کریں",
      confirmDelete: "کیا یہ ریکارڈ حذف کر دیا جائے؟ یہ واپس نہیں ہوگا۔",
      attendanceHistory: "حاضری کی تاریخ",
      noAttendanceRows: "ابھی کوئی حاضری نہیں ہے۔",
      noAttendanceSaved: "اس تاریخ کے لیے ابھی کوئی حاضری محفوظ نہیں ہوئی ہے۔",
      totalStudents: "طلبہ",
      totalTeachers: "اساتذہ",
      totalParents: "والدین",
      pendingRequests: "زیر التواء درخواستیں",
      presentToday: "آج حاضر",
      notMarkedToday: "آج نشان زد نہیں ہوا",
      todayAttendanceTitle: "آج کی حاضری، کلاس کے حساب سے",
      notMarked: "نشان زد نہیں ہوا",
      noClassesYet: "ابھی کوئی کلاس نہیں ہے۔",
      staffReport: "ماہانہ عملے کی رپورٹ",
      adm_overviewTitle: "اسکول کا جائزہ",
      adm_overviewSub: "آج کے لیے اسکول کا جائزہ۔",
      adm_requestsTitle: "رسائی کی درخواستیں",
      adm_requestsSub: "اساتذہ اور والدین کی منظوری دیں، یا درخواست مسترد کریں۔",
      adm_requestsEmpty: "ابھی کوئی رسائی کی درخواست نہیں ہے۔",
      adm_requestsEmptySub: "اساتذہ اور والدین کی نئی درخواستیں منظوری کے لیے یہاں نظر آئیں گی۔",
      adm_usersTitle: "صارفین",
      adm_usersSub: "اکاؤنٹس کا انتظام کریں، اساتذہ کو کلاسیں دیں، اور والدین کو بچوں سے جوڑیں۔",
      adm_usersEmpty: "ابھی کوئی صارف نہیں ہے۔",
      adm_usersEmptySub: "منظور شدہ اساتذہ اور والدین یہاں نظر آئیں گے۔",
      adm_classesTitle: "کلاسیں",
      adm_classesSub: "کلاس شامل کریں، نام بدلیں، یا خالی کلاس ہٹا دیں۔",
      adm_classesEmpty: "ابھی کوئی کلاس نہیں ہے۔",
      adm_classesEmptySub: "اوپر والے فارم سے پہلی کلاس شامل کریں۔",
      adm_studentsTitle: "طلبہ",
      adm_studentsSub: "طلبہ شامل کریں، انہیں کلاسوں کے درمیان منتقل کریں، یا ہٹا دیں۔",
      adm_studentsEmpty: "ابھی کوئی طالب علم نہیں ہے۔",
      adm_studentsEmptySub: "اوپر والے فارم سے پہلا طالب علم شامل کریں۔",
      adm_staffTitle: "عملے کی حاضری",
      adm_staffSub: "روزانہ اساتذہ کی حاضری نشان زد کریں اور ماہانہ رپورٹ دیکھیں۔",
      adm_staffEmpty: "اس مہینے کے لیے عملے کی حاضری کی ابھی کوئی قطار نہیں ہے۔",
      adm_staffEmptySub: "اس مہینے کا آغاز اوپر سے پہلے استاد کی حاضری نشان زد کر کے کریں۔",
      adm_dayTitle: "دن بہ دن جائزہ",
      adm_daySub: "اس دن کا ریکارڈ دیکھنے کے لیے استاد اور تاریخ منتخب کریں، پرنسپل کے لیے۔",
      adm_noDayRecord: "اس دن کا کوئی ریکارڈ نہیں ہے۔",
      adm_insTitle: "دفتر کی ہدایات اور ذمہ داریاں",
      adm_insSub: "ایک استاد یا تمام اساتذہ کو بھیجیں۔ اساتذہ کی تصدیق نیچے دکھائی جاتی ہے۔",
      adm_insEmpty: "ابھی کوئی ہدایات نہیں ہیں۔",
      adm_insEmptySub: "اوپر والے فارم سے پہلی ہدایت بھیجیں۔",
      adm_sentTitle: "بھیجی گئی ہدایات",
      adm_ttTitle: "کلاس کا ٹائم ٹیبل",
      adm_ttSub: "لیکچر شامل کریں اور استاد کے حساب سے پورا ہفتہ دیکھیں۔",
      adm_lecturesTitle: "تمام لیکچر",
      adm_lecturesEmpty: "ابھی ٹائم ٹیبل کی کوئی اندراج نہیں ہے۔",
      adm_lecturesEmptySub: "اوپر والے فارم سے پہلا لیکچر شامل کریں۔",
      adm_lecturesEmptyReadonly: "ابھی کوئی لیکچر مقرر نہیں ہے۔",
      adm_byTeacherTitle: "استاد کے حساب سے جائزہ",
      adm_byTeacherSub: "کلاس، دن اور وقت کے ساتھ پورے ہفتے کے لیکچر دیکھنے کے لیے استاد منتخب کریں۔",
      adm_noLectures: "کوئی لیکچر نہیں ہے۔",
      adm_noticesTitle: "نوٹس",
      adm_noticesSub: "سب کے لیے، صرف اساتذہ کے لیے، یا صرف والدین کے لیے نوٹس لگائیں۔",
      adm_allNoticesTitle: "تمام نوٹس",
      adm_noticesEmpty: "ابھی کوئی نوٹس نہیں ہے۔",
      adm_noticesEmptySub: "اوپر والے فارم سے پہلا نوٹس لگائیں۔",
      adm_msgsSub: "اساتذہ اور والدین کی ہر گفتگو، صرف پڑھنے کے لیے۔ مکمل گفتگو پڑھنے یا پیغام حذف کرنے کے لیے تھریڈ کھولیں۔",
      adm_msgsEmptySub: "جب اساتذہ اور والدین پیغام بھیجنا شروع کریں گے تو ان کی گفتگو یہاں نظر آئے گی۔",
      adm_noThreadMsgs: "اس تھریڈ میں ابھی کوئی پیغام نہیں ہے۔",
      adm_feesSub: "ہر کلاس کی فیس ایک بار مقرر کریں، ادائیگیاں درج کریں، اور ماہانہ رپورٹ دیکھیں۔",
      adm_admissionsSub: "گوگل شیٹ سے داخلہ فارم، طالب علم کے طور پر شامل کرنے کے لیے تیار۔",
      adm_feeReportSub: "منتخب مہینے اور کلاس کے کل حساب، ہر طالب علم کے ساتھ۔",
      adm_feeNoRowsSub: "اوپر ادائیگی درج کریں اور وہ یہاں نظر آئے گی۔",
      adm_feeNoSettingsSub: "اوپر والے فارم سے کلاس کی فیس مقرر کریں۔",
      adm_coursesSub: "کورس بنائیں، اسے کلاس اور استاد سے جوڑیں، پھر اس کے نصاب کے موضوعات ترتیب سے شامل کریں۔",
      adm_coursesEmptySub: "اوپر والے فارم سے پہلا کورس بنائیں۔",
      adm_previewSub: "استاد کا پورا پورٹل بالکل ویسا ہی دیکھنے کے لیے استاد منتخب کریں جیسا وہ دیکھتے ہیں۔ یہ جائزہ صرف پڑھنے کے لیے ہے۔",
      adm_previewEmpty: "ان کا پورٹل دیکھنے کے لیے اوپر سے استاد منتخب کریں۔",
      adm_backupSub: "پورٹل ہر روز خود بخود تمام ریکارڈ کی مکمل کاپی محفوظ کرتا ہے۔ کسی بھی وقت کاپی ڈاؤن لوڈ کریں، یا سنیپ شاٹ بحال کریں۔",
      adm_manualTitle: "ریکارڈ کا بیک اپ",
      adm_manualSub: "ہر چیز کا مکمل بیک اپ ڈاؤن لوڈ کریں، یا ہر رجسٹر کے لیے اسپریڈ شیٹ (CSV)۔ اگر بیک اپ باقاعدگی سے محفوظ کیا جائے تو ریکارڈ کبھی ضائع نہیں ہوں گے۔ بیک اپ میں پاس ورڈ شامل نہیں ہوتے۔",
      adm_csvTitle: "ہر رجسٹر کے لیے اسپریڈ شیٹ (CSV)",
      adm_pendingReq: "زیر التواء رسائی کی درخواستیں",
      adm_activeTeachers: "فعال اساتذہ",
      adm_activeParents: "فعال والدین",
      adm_totalUsers: "کل صارفین",
      adm_assignClass: "کلاس دیں",
      adm_pickChild: "طلبہ کی فہرست سے بچہ منتخب کریں",
      adm_createHere: "یا طالب علم یہیں بنائیں",
      adm_newStuClass: "نئے طالب علم کی کلاس",
      adm_approve: "ایک ٹیپ سے منظوری دیں",
      adm_reject: "مسترد کریں",
      adm_approved: "منظور شدہ",
      adm_rejected: "مسترد شدہ",
      adm_pending: "زیر التواء",
      adm_active: "فعال",
      adm_inactive: "غیر فعال",
      adm_noClassesSub: "پہلے کلاس شامل کریں، پھر حاضری یہاں نظر آئے گی۔",
      adm_admNoRowsSub: "داخلہ فارم کی نئی درخواستیں یہاں نظر آئیں گی۔",
      adm_selectTeacher: "استاد منتخب کریں",
      adm_markStaff: "عملے کی حاضری نشان زد کریں",
      adm_sendIns: "ہدایت بھیجیں",
      adm_addLecture: "لیکچر شامل کریں",
      adm_postNotice: "نوٹس لگائیں",
      adm_open: "کھولیں",
      adm_save: "محفوظ کریں",
      adm_rename: "نام بدلیں",
      adm_addClass: "کلاس شامل کریں",
      adm_addStudent: "طالب علم شامل کریں",
      adm_assignTeacher: "استاد دیں",
      adm_linkParent: "والدین جوڑیں",
      adm_deactivate: "غیر فعال کریں",
      adm_reactivate: "فعال کریں",
      adm_viewDay: "دن دیکھیں",
      absentToday: "آج کون غیر حاضر ہے",
      notMarkedReason: "آج نشان زد نہیں ہوا",
      markedAbsentReason: "آج غیر حاضر نشان زد ہوا",
      allMarkedToday: "آج سب کی حاضری نشان زد ہو گئی ہے۔",
      daysMarked: "نشان زدہ دن",
      exportCsv: "رپورٹ CSV کے طور پر ڈاؤن لوڈ کریں",
      printReportCard: "رپورٹ کارڈ پرنٹ کریں",
      overdue: "تاخیر شدہ",
      unread: "نہ پڑھا ہوا",
      youLabel: "آپ",
      searchPlaceholder: "نام یا فون نمبر سے تلاش کریں",
      searchStudents: "طلبہ تلاش کریں",
      searchUsers: "صارفین تلاش کریں",
      searchThreads: "گفتگو تلاش کریں",
      searchLogs: "تدریسی لاگ تلاش کریں",
      noSearchResults: "اس تلاش کے لیے کوئی نتیجہ نہیں ملا۔",
      reportNotAvailable: "ماہانہ رپورٹ ابھی دستیاب نہیں ہے۔",
      noTeachersYet: "ابھی کوئی استاد نہیں ہے۔",
      loginTimings: "اوقات: صبح 8:00 تا دوپہر 1:30، جمعہ صبح 8:00 تا دوپہر 12:00۔ فون / واٹس ایپ:",
      loginWaitingHint: "اگر آپ کی درخواست ابھی زیر التواء ہے تو لاگ ان کا پیغام بتا دے گا۔ ایڈمن کی منظوری سے پہلے آپ لاگ ان نہیں کر سکتے۔",
      loginLoggingIn: "لاگ ان ہو رہا ہے، براہ کرم انتظار کریں۔",
      sessionEnded: "آپ کا سیشن ختم ہو گیا ہے۔ براہ کرم دوبارہ لاگ ان کریں۔",
      aboutSchool: "اسکول کے بارے میں",
      aboutAddress: "دارالعلم کریڈٹ ایجوکیشن سسٹم، دیپالپور کیمپس، پیپلی پہاڑ روڈ، رائل سٹی، دیپالپور، ضلع اوکاڑہ، پنجاب، پاکستان۔",
      aboutProject: "سعادت اسکول سسٹم اینڈ کالجز، فیصل آباد کا ایک منصوبہ۔",
      aboutClasses: "کلاسیں: پلے گروپ، نرسری، پریپ، کلاس 1 تا کلاس 5۔",
      aboutStaff: "پرنسپل: احمد حسن۔ ایڈمن: جمیلہ صدف۔",
      aboutEmail: "ای میل: dareilmcrediteducationsystem@gmail.com",
      aboutParents: "والدین: یہ پورٹل آپ کے بچے کا پورٹل ہے۔ بچے اپنے لاگ ان کے لیے بہت چھوٹے ہیں، اس لیے آپ لاگ ان کریں اور صرف اپنے منسلک بچے کو دیکھیں۔",
      land_heroEyebrow: "والدین اور اساتذہ کا پورٹل",
      land_heroSub: "ہر بچے کی حاضری، ہوم ورک، رپورٹ کارڈ، فیس اور پیغامات، سب ایک ہی جگہ۔",
      land_depalpurCampus: "دیپالپور کیمپس",
      land_project: "سعادت اسکول سسٹم اینڈ کالجز، فیصل آباد کا ایک منصوبہ",
      land_entryTitle: "داخلے کا طریقہ منتخب کریں",
      land_adminLogin: "ایڈمن لاگ ان",
      land_adminSub: "اسکول کا دفتر، ای میل سے",
      land_teacherLogin: "استاد لاگ ان",
      land_teacherSub: "فون نمبر اور پاس ورڈ سے",
      land_parentLogin: "والدین لاگ ان",
      land_parentSub: "آپ کے بچے کا پورٹل، فون نمبر سے",
      land_requestTitle: "رسائی کی درخواست",
      land_requestSub: "نئے اساتذہ اور والدین یہاں سائن اپ کریں",
      land_featuresTitle: "سب کچھ ایک ہی جگہ",
      land_featureAttendance: "حاضری",
      land_featureAttendanceSub: "ہر روز، کلاس کے حساب سے",
      land_featureHomework: "ہوم ورک",
      land_featureHomeworkSub: "کلاس کا کام، مقرر اور دیکھا گیا",
      land_featureReport: "رپورٹ کارڈ",
      land_featureReportSub: "نمبر اور گریڈ، ہر مدت کے",
      land_featureFees: "فیس",
      land_featureFeesSub: "ماہانہ فیس اور ادائیگیاں",
      land_featureMessaging: "پیغامات",
      land_featureMessagingSub: "اساتذہ اور والدین، رابطے میں",
      land_featureCourses: "کورسز",
      land_featureCoursesSub: "نصاب کے موضوعات، ترتیب سے",
      land_statClasses: "پلے گروپ تا کلاس 5",
      land_statCampuses: "2 کیمپس",
      land_statPtm: "ماہانہ پی ٹی ایم",
      land_statSession: "سیشن 2026-27",
      land_contactTitle: "اسکول آئیں یا کال کریں",
      land_contactTimings: "اوقات: صبح 8:00 تا دوپہر 1:30، جمعہ صبح 8:00 تا دوپہر 12:00",
      land_contactPrincipal: "پرنسپل: احمد حسن",
      land_contactAdmin: "ایڈمن: جمیلہ صدف",
      land_contactPhone: "فون / واٹس ایپ",
      auth_backHome: "ہوم پیج پر واپس جائیں",
      signupIntro: "یہ فارم بھریں اور اسکول کا دفتر اس کی منظوری دے گا۔ منظوری کے بعد آپ یہاں منتخب کردہ فون نمبر اور پاس ورڈ سے لاگ ان کر سکتے ہیں۔ منظوری سے پہلے آپ لاگ ان نہیں کر سکتے۔",
      signupFullName: "پورا نام",
      signupRole: "کردار",
      signupTeacher: "استاد",
      signupParent: "والدین",
      signupChildName: "بچے کا نام",
      signupChildClass: "بچے کی کلاس",
      signupChoosePassword: "پاس ورڈ منتخب کریں (کم از کم 6 حروف)",
      signupConfirmPassword: "پاس ورڈ کی تصدیق کریں",
      signupSendRequest: "درخواست بھیجیں",
      signupSending: "بھیجا جا رہا ہے، براہ کرم انتظار کریں۔",
      signupSubjectExample: "مثال کے طور پر، انگریزی",
      signupAlreadyApproved: "کیا منظوری مل چکی ہے؟",
      signupPasswordsMismatch: "دونوں پاس ورڈ ایک جیسے نہیں ہیں۔",
      signupSent: "آپ کی درخواست بھیج دی گئی ہے۔ ایڈمن اس کی منظوری دے گا، اور منظوری کے بعد لاگ ان کام کرے گا۔",
      setupTitle: "پہلی بار کی سیٹ اپ",
      setupIntro: "دارالعلم پورٹل میں خوش آمدید۔ ڈیٹا بیس خالی سے شروع ہوتا ہے، اس لیے اسکول کا دفتر یہاں پہلا ایڈمن اکاؤنٹ بناتا ہے۔ یہ اسکرین صرف ایک بار نظر آتی ہے۔",
      setupAdminName: "ایڈمن کا نام",
      setupAdminEmail: "ایڈمن کا ای میل (یہی ایڈمن لاگ ان ہے)",
      setupAdminPhone: "ایڈمن کا فون نمبر (اختیاری)",
      setupChoosePassword: "پاس ورڈ منتخب کریں (کم از کم 6 حروف)",
      setupCreateAdmin: "ایڈمن اکاؤنٹ بنائیں",
      setupCreating: "بنایا جا رہا ہے، براہ کرم انتظار کریں۔",
      setupHint: "سیٹ اپ کے بعد، اس ای میل اور پاس ورڈ سے لاگ ان کریں، پھر ایڈمن ڈیش بورڈ سے اساتذہ اور والدین کی درخواستوں کی منظوری دیں۔ اساتذہ اور والدین اپنے فون نمبر سے لاگ ان کرتے ہیں۔",
      setupCreated: "ایڈمن اکاؤنٹ بن گیا ہے۔ براہ کرم اب لاگ ان کریں۔",
      requestDecisionApprovedTeacher: "استاد کی منظوری دے دی گئی۔",
      requestDecisionApprovedParent: "والدین کی منظوری دے دی گئی اور بچے سے منسلک کر دیا گیا۔",
      requestDecisionRejected: "درخواست مسترد کر دی گئی۔",
      fees: "فیس",
      admissions: "داخلے",
      feePerClass: "ہر کلاس کی ماہانہ فیس",
      feeSetHint: "ہر کلاس کی فیس ایک بار مقرر کریں۔ رقم اساتذہ اور والدین کو دکھائی جائے گی۔ جب تک آپ یہاں فیس مقرر نہ کریں، کوئی فیس نہیں دکھائی جائے گی۔",
      tch_feeHint: "ایڈمن ہر کلاس کی فیس ایک بار مقرر کرتا ہے۔ اس وقت تک یہاں کوئی فیس نظر نہیں آئے گی۔ آپ اپنی کلاسوں کی ادائیگیاں نیچے درج کر سکتے ہیں۔",
      feeAmount: "فیس کی رقم (روپے)",
      feePeriodLabel: "مدت کا لیبل",
      feePeriodLabelHint: "مثال کے طور پر، ماہانہ",
      feeSave: "فیس محفوظ کریں",
      feeSaved: "فیس محفوظ ہو گئی۔",
      feeNotSet: "فیس مقرر نہیں ہوئی",
      feeNotSetHint: "ایڈمن نے ابھی اس کلاس کی فیس مقرر نہیں کی ہے۔",
      feeCurrent: "موجودہ فیس",
      feeNoSettings: "ابھی کسی کلاس کی فیس مقرر نہیں ہوئی ہے۔",
      recordPayment: "ادائیگی درج کریں",
      feeStudent: "طالب علم",
      feeSelectStudent: "طالب علم منتخب کریں",
      feeSelectClass: "کلاس منتخب کریں",
      feePeriod: "مہینہ",
      feeAmountPaid: "ادا شدہ رقم (روپے)",
      feeMethod: "ادائیگی کا طریقہ",
      feeMethodCash: "نقد",
      feeMethodBank: "بینک",
      feeMethodOnline: "آن لائن",
      feeMethodOther: "دیگر",
      feeReceiptNo: "رسید نمبر",
      feeNote: "نوٹ",
      feeSavePayment: "ادائیگی محفوظ کریں",
      feePaymentSaved: "ادائیگی درج ہو گئی۔",
      feeMarkPaidFull: "مکمل ادا شدہ نشان زد کریں",
      feeTeacherPayHint: "اپنی کلاسوں کے کسی طالب علم کی ادائیگی درج کریں۔ فیس کی فہرست فورا اپ ڈیٹ ہو جائے گی۔",
      feeReport: "فیس رپورٹ",
      feeDue: "واجب الادا",
      feeCollected: "وصول شدہ",
      feePending: "باقی",
      feePaid: "ادا شدہ",
      feePartial: "جزوی",
      feeUnpaid: "غیر ادا شدہ",
      feeOverdue: "تاخیر شدہ",
      feeSearch: "فیس ریکارڈ تلاش کریں",
      feeNoRows: "اس مہینے کے لیے ابھی کوئی فیس ریکارڈ نہیں ہے۔",
      feeEditPayment: "ادائیگی میں ترمیم کریں",
      feeDeletePayment: "ادائیگی حذف کریں",
      feeDeleteSetting: "فیس ہٹائیں",
      feeDeleteSettingConfirm: "اس کلاس کی فیس ہٹا دیں؟ اس کلاس کے طالب علموں کو فیس مقرر نہیں دکھائی دے گی۔",
      feeDeleteConfirm: "کیا یہ ادائیگی کا ریکارڈ حذف کر دیا جائے؟ یہ واپس نہیں ہوگا۔",
      feePaymentDeleted: "ادائیگی حذف ہو گئی۔",
      feePaymentUpdated: "ادائیگی اپ ڈیٹ ہو گئی۔",
      feeExport: "فیس CSV ڈاؤن لوڈ کریں",
      feeExported: "فیس CSV ڈاؤن لوڈ ہو گئی۔",
      feePickClassFirst: "پہلے کلاس منتخب کریں۔",
      feePickStudentFirst: "پہلے طالب علم منتخب کریں۔",
      feeEnterAmount: "صفر سے زیادہ فیس کی رقم درج کریں۔",
      feeAllClasses: "تمام کلاسیں",
      feeStatus: "حالت",
      feePaidAmount: "ادا شدہ رقم",
      feePaidAt: "ادائیگی کی تاریخ",
      feeCancel: "منسوخ کریں",
      feeHistory: "ادائیگی کی تاریخ",
      feeNoHistory: "ابھی کوئی ادائیگی کی تاریخ نہیں ہے۔",
      feeNoFeeInfo: "ابھی فیس کی کوئی معلومات نہیں ہے۔",
      skeletonLoading: "لوڈ ہو رہا ہے، براہ کرم انتظار کریں۔",
      admTitle: "داخلے",
      admHint: "اسکول کے گوگل اکاؤنٹ میں ایپس اسکرپٹ انسٹال ہونے کے بعد نئے داخلہ فارم کی درخواستیں یہاں خود بخود آ جائیں گی۔ اس وقت تک شیٹ کو نیچے CSV کے طور پر درآمد کریں۔",
      admStudent: "طالب علم",
      admFather: "والد",
      admDob: "تاریخ پیدائش",
      admContact: "رابطہ",
      admPreviousSchool: "پچھلا اسکول",
      admSource: "ذریعہ",
      admStatus: "حالت",
      admReceived: "موصول ہوا",
      admPending: "زیر التواء",
      admAdded: "شامل کر دیا گیا",
      admDismissed: "مسترد",
      admAddAsStudent: "طالب علم کے طور پر شامل کریں",
      admDismiss: "مسترد کریں",
      admDismissConfirm: "کیا یہ داخلہ مسترد کر دیا جائے؟ درخواست مسترد نشان زد ہو جائے گی۔",
      admDismissedMsg: "داخلہ مسترد کر دیا گیا۔",
      admAddedParent: "طالب علم شامل کر دیا گیا اور والدین منسلک کر دیے گئے۔",
      admAddedNoParent: "طالب علم شامل کر دیا گیا۔ کوئی والدین منسلک نہیں ہوئے۔",
      admNoRows: "ابھی کوئی داخلہ درخواست نہیں ہے۔",
      admSearch: "داخلے تلاش کریں",
      admAllStatuses: "تمام حالتیں",
      admImport: "CSV درآمد کریں",
      admImportHint: "گوگل شیٹ سے داخلوں کی CSV فائل منتخب کریں۔ فائل آپ کے براؤزر میں پڑھی جاتی ہے اور پورٹل کو بھیجی جاتی ہے۔",
      admImportDone: "درآمد مکمل ہو گئی۔",
      admImporting: "درآمد ہو رہی ہے، براہ کرم انتظار کریں۔",
      admCreated: "بنائے گئے",
      admUpdated: "اپ ڈیٹ ہوئے",
      admSkipped: "چھوڑے گئے",
      admChooseFile: "پہلے CSV فائل منتخب کریں۔",
      admPickClass: "نئے طالب علم کے لیے کلاس منتخب کریں۔",
      autoBackupTitle: "خودکار روزانہ بیک اپ",
      autoBackupHint: "پورٹل ہر روز خود بخود صبح 2 بجے (PKT) تمام ریکارڈ کی مکمل کاپی محفوظ کرتا ہے اور پچھلے 30 دن کی کاپیاں رکھتا ہے۔",
      autoBackupNow: "ابھی بیک اپ بنائیں",
      autoBackupNowDone: "بیک اپ محفوظ ہو گیا:",
      autoBackupLatest: "تازہ ترین کاپی",
      autoBackupNone: "ابھی کوئی خودکار بیک اپ نہیں ہے۔",
      autoBackupNoneSub: "پہلا خودکار بیک اپ آج رات 2 بجے (PKT) بنے گا، یا ابھی کاپی بنانے کے لیے 'ابھی بیک اپ بنائیں' دبائیں۔",
      autoBackupList: "محفوظ کاپیاں",
      autoBackupRecords: "ریکارڈ",
      autoBackupRestore: "بحال کریں",
      autoBackupRestoreConfirm: "کیا یہ کاپی بحال کر دی جائے؟ موجودہ تمام ڈیٹا اس کاپی سے بدل دیا جائے گا۔ یہ واپس نہیں ہو سکتا۔",
      autoBackupRestored: "کاپی بحال کر دی گئی۔",
      driveTitle: "گوگل ڈرائیو پر بیک اپ بنائیں",
      driveSub: "پورٹل ڈیٹا بیس کی مکمل کاپی اسکول کی گوگل ڈرائیو پر محفوظ کریں۔",
      driveHint: "ایک کلک سے پورٹل ڈیٹا بیس کی مکمل کاپی اسکول کی گوگل ڈرائیو کے فولڈر \"Dar-e-Ilm Portal Backups\" میں اپ لوڈ ہو جائے گی۔",
      driveButton: "گوگل ڈرائیو پر بیک اپ بنائیں",
      driveWorking: "گوگل ڈرائیو پر اپ لوڈ ہو رہا ہے، براہ کرم انتظار کریں۔",
      driveDone: "بیک اپ گوگل ڈرائیو پر محفوظ ہو گیا:",
      driveView: "گوگل ڈرائیو میں دیکھیں",
      driveList: "ڈرائیو بیک اپ",
      driveNone: "ابھی گوگل ڈرائیو پر کوئی بیک اپ نہیں ہے۔",
      driveNotConnected: "گوگل ڈرائیو ابھی منسلک نہیں ہے۔ میوز سے ایک بار کی ڈرائیو سیٹ اپ مکمل کرنے کو کہیں، پھر ایک کلک بیک اپ یہاں کام کرے گا۔",
      driveRestore: "بحال کریں",
      driveRestoreConfirm: "بحال کرنے سے موجودہ پورٹل ڈیٹا اس بیک اپ سے بدل جائے گا۔ جاری رکھیں؟",
      driveRestored: "بیک اپ گوگل ڈرائیو سے بحال کر دیا گیا۔",
      /* Round 2 fixes: toasts, confirms, tabs, change password, errors. */
      retry: "دوبارہ کوشش کریں",
      sessionCheckTitle: "آپ کا سیشن چیک نہیں ہو سکا",
      sessionCheckError: "پورٹل تک نہیں پہنچ سکا۔ اپنا کنکشن چیک کریں اور دوبارہ کوشش کریں۔",
      feesLoadError: "فیس کی تفصیلات لوڈ نہیں ہو سکیں۔ براہ کرم بعد میں دوبارہ کوشش کریں۔",
      networkError: "سرور تک نہیں پہنچ سکا۔ اپنا کنکشن چیک کریں اور دوبارہ کوشش کریں۔",
      pwChanged: "آپ کا پاس ورڈ تبدیل کر دیا گیا ہے۔",
      changePwTitle: "میرا پاس ورڈ تبدیل کریں",
      changePwHint: "یہاں صرف اپنا پاس ورڈ تبدیل کیا جا سکتا ہے۔ پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔",
      changePwCurrent: "موجودہ پاس ورڈ",
      changePwNew: "نیا پاس ورڈ",
      changePwButton: "پاس ورڈ تبدیل کریں",
      tabOverview: "جائزہ",
      tabRequests: "رسائی کی درخواستیں",
      tabUsers: "صارفین",
      tabClasses: "کلاسیں",
      tabStudents: "طلبہ",
      tabStaff: "عملے کی حاضری",
      tabInstructions: "ہدایات",
      tabTimetable: "ٹائم ٹیبل",
      tabNotices: "نوٹس",
      tabMessages: "پیغامات",
      tabBackup: "ریکارڈ بیک اپ",
      tabMyDay: "میرا دن",
      tabAttendance: "حاضری",
      tabHomework: "ہوم ورک",
      tabExams: "امتحانات اور نمبر",
      tabDiary: "ڈائری",
      deleted: "حذف کر دیا گیا۔",
      loggedOut: "آپ لاگ آؤٹ ہو گئے ہیں۔",
      welcomeUser: "خوش آمدید، {name}۔",
      requestRejected: "درخواست مسترد کر دی گئی۔",
      parentApproved: "والدین منظور کر لیے گئے اور بچے سے منسلک کر دیے گئے۔",
      teacherAssigned: "استاد کلاس کو تفویض کر دیا گیا۔",
      parentLinked: "والدین بچے سے منسلک کر دیے گئے۔",
      accountDeactivated: "اکاؤنٹ غیر فعال کر دیا گیا۔",
      accountReactivated: "اکاؤنٹ دوبارہ فعال کر دیا گیا۔",
      classAdded: "کلاس شامل کر دی گئی۔",
      classRenamed: "کلاس کا نام بدل دیا گیا۔",
      classDeleted: "کلاس حذف کر دی گئی۔",
      studentAdded: "طالب علم شامل کر دیا گیا۔",
      studentUpdated: "طالب علم اپ ڈیٹ کر دیا گیا۔ طالب علم منتخب کلاس میں منتقل کر دیا گیا ہے۔",
      studentDeleted: "طالب علم حذف کر دیا گیا۔",
      staffAttendanceMarked: "عملے کی حاضری لگا دی گئی۔",
      staffReportDownloaded: "عملے کی رپورٹ ڈاؤن لوڈ کر لی گئی۔",
      instructionSent: "ہدایت بھیج دی گئی۔",
      lectureAdded: "لیکچر شامل کر دیا گیا۔",
      lectureDeleted: "لیکچر حذف کر دیا گیا۔",
      noticePosted: "نوٹس لگا دیا گیا۔",
      messageSent: "پیغام بھیج دیا گیا۔",
      courseAdded: "کورس شامل کر دیا گیا۔",
      topicAdded: "موضوع شامل کر دیا گیا۔",
      pickTeacherClass: "ایک استاد اور ایک کلاس منتخب کریں۔",
      courseUpdated: "کورس اپ ڈیٹ کر دیا گیا۔",
      topicDeleted: "موضوع حذف کر دیا گیا۔",
      courseDeleted: "کورس حذف کر دیا گیا۔",
      fullBackupDownloaded: "مکمل بیک اپ ڈاؤن لوڈ کر لیا گیا۔",
      homeworkAdded: "ہوم ورک شامل کر دیا گیا۔",
      homeworkDeleted: "ہوم ورک حذف کر دیا گیا۔",
      examCreated: "امتحان بنا دیا گیا۔",
      examDeleted: "امتحان اور اس کے نمبر حذف کر دیے گئے۔",
      diaryNoteAdded: "ڈائری نوٹ شامل کر دیا گیا۔",
      diaryNoteDeleted: "ڈائری نوٹ حذف کر دیا گیا۔",
      logEntryAdded: "لاگ اندراج شامل کر دیا گیا۔",
      logEntryDeleted: "لاگ اندراج حذف کر دیا گیا۔",
      notesUploaded: "نوٹس اپ لوڈ کر دیے گئے۔",
      uploading: "اپ لوڈ ہو رہا ہے، براہ کرم انتظار کریں۔",
      msgNewConversation: "نئی گفتگو شروع کریں",
      msgPickParent: "والدین منتخب کریں",
      msgPickTeacher: "استاد منتخب کریں",
      msgStart: "شروع کریں",
      fileDeleted: "فائل حذف کر دی گئی۔",
      acknowledged: "تسلیم کر لیا گیا۔",
      checkedIn: "آج کی حاضری لگ گئی۔",
      checkedInToday: "آج حاضری لگ گئی ہے، {time}۔",
      staffMonthUnavailable: "ماہانہ حاضری لوڈ نہیں ہو سکی۔",
      tch_goAttendance: "حاضری لگائیں",
      allPresent: "تمام طلبہ حاضر لگا دیے گئے۔",
      attendanceSaved: "{n} طلبہ کی حاضری محفوظ کر دی گئی۔",
      marksSaved: "نمبر محفوظ کر دیے گئے۔",
      confirmRejectRequest: "کیا یہ درخواست مسترد کر دی جائے؟ یہ شخص لاگ ان نہیں کر سکے گا۔",
      confirmDeactivate: "کیا یہ اکاؤنٹ غیر فعال کر دیا جائے؟ یہ شخص فوراً لاگ آؤٹ ہو جائے گا اور لاگ ان نہیں کر سکے گا۔",
      confirmDeleteClass: "کیا یہ کلاس حذف کر دی جائے؟ یہ صرف اس وقت حذف ہو سکتی ہے جب خالی ہو۔",
      confirmDeleteStudent: "کیا یہ طالب علم حذف کر دیا جائے؟ اس کے والدین کے لنک، حاضری اور نمبر بھی ہٹا دیے جائیں گے۔",
      confirmDeleteLecture: "کیا یہ لیکچر حذف کر دیا جائے؟",
      confirmDeleteHomework: "کیا یہ ہوم ورک حذف کر دیا جائے؟",
      confirmDeleteExam: "کیا یہ امتحان حذف کر دیا جائے؟ اس کے نمبر بھی حذف کر دیے جائیں گے۔ غلطی سے بنے امتحان کے لیے استعمال کریں۔",
      confirmDeleteDiary: "کیا یہ ڈائری نوٹ حذف کر دیا جائے؟",
      /* QA round: new keys for translated errors, labels and confirms. */
      requestFailed: "کچھ غلط ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔",
      downloadFailed: "ڈاؤن لوڈ ناکام ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔",
      uploadFailed: "اپ لوڈ ناکام ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔",
      setupNotReady: "پورٹل تیار کیا جا رہا ہے۔ اسکول کا دفتر اسے اسکول کے نظام سے جوڑ رہا ہے۔ براہ کرم بعد میں دوبارہ کوشش کریں۔",
      loggedInAs: "لاگ ان بطور",
      roleAdmin: "ایڈمن",
      roleTeacher: "استاد",
      roleParent: "والدین",
      changePwConfirm: "نیا پاس ورڈ دوبارہ لکھیں",
      pwMismatch: "دونوں پاس ورڈ ایک جیسے نہیں ہیں۔",
      pwSameAsCurrent: "نیا پاس ورڈ موجودہ پاس ورڈ سے مختلف ہونا چاہیے۔",
      invalidPhone: "صحیح موبائل نمبر درج کریں، مثلاً 03001234567۔",
      childNameRequired: "بچے کا نام درج کریں۔",
      timeEndAfterStart: "ختم ہونے کا وقت شروع ہونے کے وقت سے بعد میں ہونا چاہیے۔",
      feeAmountTooLarge: "رقم بہت زیادہ ہے۔ 10,000,000 تک کی رقم درج کریں۔",
      nameRequired: "نام درج کریں۔",
      alreadyExists: "یہ نام پہلے سے موجود ہے۔",
      topicTitleRequired: "موضوع کا عنوان درج کریں۔",
      admReadFileFailed: "یہ فائل پڑھی نہیں جا سکی۔ براہ کرم دوسری فائل آزمائیں۔",
      confirmMarkAllPresent: "کیا اس تاریخ کے لیے اس کلاس کے تمام طلبہ کو حاضر لگا دیا جائے؟",
      confirmMarkPaidFull: "کیا باقی پوری فیس نقد کے طور پر ادا شدہ درج کر دی جائے؟",
      pickStudentOrNew: "موجودہ طالب علم منتخب کریں، یا نیا نام اور کلاس درج کریں۔",
      fileTooLarge: "فائل 10 MB سے بڑی ہے۔ براہ کرم چھوٹی فائل منتخب کریں۔",
      par_myChildren: "میرے بچے",
      quickJump: "فوری رسائی",
      par_timingsText: "8:00-1:30، جمعہ 8:00-12:00",
      selectCourseOptional: "کورس منتخب کریں (اختیاری)",
      teacherLabel: "استاد",
      dayLabel: "دن",
      dateLabel: "تاریخ",
      statusLabel: "حالت",
      monthLabel: "مہینہ",
      addClassLabel: "کلاس شامل کریں",
      classExample: "مثلاً، کلاس 6",
      renameLabel: "نام تبدیل کریں",
      classDeleteHint: "کلاس صرف اس وقت حذف ہو سکتی ہے جب خالی ہو۔ اگر اس میں طلبہ یا ریکارڈ ہوں تو حذف نہیں ہو گا اور وجہ دکھائی جائے گی۔",
      addStudentLabel: "طالب علم شامل کریں",
      studentNamePh: "طالب علم کا نام",
      filterByClass: "کلاس کے حساب سے فلٹر کریں",
      allClasses: "تمام کلاسیں",
      staffHint: "دفتر روزانہ اساتذہ کی حاضری لگاتا ہے۔ دن بہ دن دیکھنے کے لیے ماہانہ رپورٹ میں استاد منتخب کریں۔",
      staffMarksAll: "عملے کی تمام حاضریاں",
      thMarked: "لگائی گئی",
      thStudent: "طالب علم",
      instSendTo: "بھیجیں",
      instAllTeachers: "تمام اساتذہ",
      instTo: "کو",
      yesWord: "جی ہاں",
      noWord: "ابھی نہیں",
      acknowledgeBtn: "تسلیم کریں",
      noticeLabel: "نوٹس",
      noticeShowTo: "دکھائیں",
      noticeAll: "سب کو",
      noticeTeachers: "صرف اساتذہ",
      noticeParents: "صرف والدین",
      msgConversation: "گفتگو",
      msgConversationWith: "گفتگو بمع",
      msgTitle: "پیغامات",
      msgAdminHint: "ایڈمن کسی کو بھی پیغام بھیج سکتا ہے۔ گفتگو کھولنے کے لیے منتخب کریں۔",
      msgNoConv: "ابھی کوئی گفتگو نہیں ہے۔",
      msgNoMessages: "اس گفتگو میں ابھی کوئی پیغام نہیں ہے۔",
      msgReply: "جواب",
      msgSend: "پیغام بھیجیں",
      backupDownloadFull: "مکمل بیک اپ ڈاؤن لوڈ کریں (JSON)",
      regDownloaded: "{reg} اسپریڈ شیٹ ڈاؤن لوڈ کر دی گئی۔",
      marksRange: "(0 سے {total} تک)",
      adm_deactivateHint: "اکاؤنٹ غیر فعال کرنے سے اس کا لاگ ان فوراً بند ہو جاتا ہے۔ وہ شخص فوراً لاگ آؤٹ ہو جاتا ہے۔",
      adm_assignTitle: "استاد کو کلاس دیں",
      adm_linkTitle: "والدین کو بچے سے جوڑیں",
      adm_classesLabel: "کلاسیں", adm_childrenLabel: "بچے",
      filterRole: "کردار کے حساب سے فلٹر کریں",
      allRoles: "تمام کردار",
      sinceWord: "سے",
      thisIsYou: "یہ آپ ہیں",
      childLabel: "بچہ",
      adm_pickStudentCreate: "طالب علم منتخب کریں، یا نیچے نیا بنائیں",
      adm_newNamePh: "طالب علم کا نام، مثلاً {name}",
      logout: "لاگ آؤٹ",
      campusName: "دیپالپور کیمپس",
      footAddress: "پیپلی پہاڑ روڈ، رائل سٹی، دیپالپور، ضلع اوکاڑہ، پنجاب، پاکستان",
      footProject: "سعادت اسکول سسٹم اینڈ کالجز، فیصل آباد کا ایک منصوبہ",
      footPrincipal: "پرنسپل: احمد حسن",
      footAdmin: "ایڈمن: جمیلہ صدف",
      footTimings: "اوقات: 8:00-1:30، جمعہ 8:00-12:00",
      footPhone: "فون / واٹس ایپ",
      footEmail: "ای میل",
      srvInvalidPhone: "غلط فون نمبر یا پاس ورڈ۔",
      srvInvalidEmail: "غلط ای میل یا پاس ورڈ۔",
      srvWrongCurrent: "موجودہ پاس ورڈ غلط ہے۔",
      srvStorageNotConfigured: "فائل اسٹوریج ترتیب نہیں دی گئی۔",
      srvNotLoggedIn: "آپ لاگ ان نہیں ہیں۔ براہ کرم پہلے لاگ ان کریں۔",
      srvSessionEnded: "آپ کا سیشن ختم ہو گیا۔ براہ کرم دوبارہ لاگ ان کریں۔",
      srvSyncNotConfigured: "داخلہ ہم آہنگی ابھی ترتیب نہیں دی گئی۔",
      /* Forgot password, profile email, admin password reset, polish. */
      fpTitle: "پاس ورڈ بھول گئے؟",
      fpIntro: "اپنا ای میل (ایڈمن) یا فون نمبر (استاد یا والدین) درج کریں۔ اگر آپ کے اکاؤنٹ کے لیے ای میل محفوظ ہے تو اس پر 6 ہندسوں کا کوڈ بھیجا جائے گا۔",
      fpSendCode: "کوڈ بھیجیں",
      fpSending: "بھیجا جا رہا ہے، براہ کرم انتظار کریں۔",
      fpStep2Hint: "اپنے ای میل سے 6 ہندسوں کا کوڈ درج کریں، پھر نیا پاس ورڈ منتخب کریں۔ کوڈ 15 منٹ میں ختم ہو جائے گا۔",
      fpCode: "6 ہندسوں کا کوڈ",
      fpReset: "پاس ورڈ دوبارہ ترتیب دیں",
      fpResetting: "دوبارہ ترتیب دیا جا رہا ہے، براہ کرم انتظار کریں۔",
      fpResetDone: "آپ کا پاس ورڈ دوبارہ ترتیب دے دیا گیا ہے۔ براہ کرم اپنے نئے پاس ورڈ سے لاگ ان کریں۔",
      fpResend: "کوڈ دوبارہ بھیجیں",
      fpCodeInvalid: "اپنے ای میل سے 6 ہندسوں کا کوڈ درج کریں۔",
      fpNoEmail: "اس اکاؤنٹ کے لیے کوئی ای میل محفوظ نہیں ہے۔ براہ کرم اسکول دفتر (ایڈمن) سے پاس ورڈ دوبارہ ترتیب دینے کو کہیں، یا لاگ ان کے بعد اپنی پروفائل میں ای میل شامل کریں۔",
      fpBackToLogin: "لاگ ان پر واپس جائیں",
      fpLoginIdRequired: "اپنا ای میل یا فون نمبر درج کریں۔",
      fpPwTooShort: "پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔",
      fpChangeLoginId: "کوئی اور ای میل یا فون نمبر استعمال کریں",
      fpResendWait: "کوڈ دوبارہ بھیجیں ({s} سیکنڈ)",
      fpCodePlaceholder: "••••••",
      fpLoginNow: "ابھی لاگ ان کریں",
      loginAsAdmin: "ایڈمن کے طور پر لاگ ان کر رہے ہیں۔ اپنا ای میل استعمال کریں۔",
      loginAsTeacher: "استاد کے طور پر لاگ ان کر رہے ہیں۔ اپنا فون نمبر استعمال کریں۔",
      loginAsParent: "والدین کے طور پر لاگ ان کر رہے ہیں۔ اپنا فون نمبر استعمال کریں۔",
      chooseClass: "کلاس منتخب کریں",
      classRequired: "براہ کرم کلاس منتخب کریں۔",
      fpInvalidLoginId: "اپنا ای میل یا فون نمبر چیک کریں۔",
      pickOneStudentOrNew: "موجودہ طالب علم منتخب کریں یا نیا نام لکھیں، دونوں نہیں۔",
      pickParentStudent: "پہلے والدین اور طالب علم منتخب کریں۔",
      tch_pickStudentFirst: "پہلے طالب علم منتخب کریں۔",
      topicDetailsPh: "استاد کے لیے مختصر تفصیل",
      admFileTooLarge: "یہ فائل بہت بڑی ہے۔ 1 MB سے چھوٹی فائل منتخب کریں۔",
      langToggleLabel: "زبان تبدیل کریں",
      logoutFirstReset: "آپ پہلے سے لاگ ان ہیں۔ پاس ورڈ دوبارہ ترتیب دینے سے پہلے لاگ آؤٹ کریں۔",
      pageNotFound: "صفحہ نہیں ملا",
      pageNotFoundSub: "آپ نے جو لنک کھولا وہ موجود نہیں ہے۔",
      srvPendingApproval: "آپ کی درخواست ایڈمن کی منظوری کی منتظر ہے۔ لاگ ان کرنے سے پہلے منظوری کا انتظار کریں۔",
      srvRequestRejected: "آپ کی درخواست مسترد کر دی گئی ہے۔ براہ کرم اسکول دفتر سے رابطہ کریں۔",
      srvAccountInactive: "آپ کا اکاؤنٹ غیر فعال ہے۔ براہ کرم اسکول دفتر سے رابطہ کریں۔",
      srvLoginRequired: "ای میل یا فون نمبر اور پاس ورڈ ضروری ہیں۔",
      srvNamePhonePwRequired: "نام، فون اور پاس ورڈ ضروری ہیں۔",
      srvFieldTooLong: "کوئی فیلڈ بہت لمبی ہے۔",
      srvPwMin6: "پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔",
      srvValidEmail: "صحیح ای میل درج کریں۔",
      srvRoleTeacherParent: "کردار استاد یا والدین ہونا چاہیے۔",
      srvClassRequired: "استاد کے لیے کلاس ضروری ہے۔",
      srvChildRequired: "والدین کے لیے بچے کا نام اور کلاس ضروری ہے۔",
      srvPhoneRegistered: "یہ فون نمبر پہلے سے رجسٹر ہے۔",
      srvRequestPending: "اس فون نمبر کے لیے درخواست پہلے سے منظوری کی منتظر ہے۔",
      srvCodeGeneric: "اگر اس ای میل یا فون نمبر کے لیے اکاؤنٹ موجود ہے تو محفوظ کردہ ای میل پر ری سیٹ کوڈ بھیجا گیا ہے۔",
      srvWaitMinute: "نیا کوڈ مانگنے سے پہلے ایک منٹ انتظار کریں۔",
      srvNoEmailSaved: "اس اکاؤنٹ کے لیے کوئی ای میل محفوظ نہیں ہے۔ براہ کرم اسکول دفتر (ایڈمن) سے پاس ورڈ دوبارہ ترتیب دینے کو کہیں، یا لاگ ان کے بعد اپنی پروفائل میں ای میل شامل کریں۔",
      srvCodeSent: "ہم نے آپ کے ای میل پر 6 ہندسوں کا ری سیٹ کوڈ بھیجا ہے۔ یہ 15 منٹ میں ختم ہو جائے گا۔",
      srvEmailNotSetup: "ای میل بھیجنا ابھی ترتیب نہیں دیا گیا۔ براہ کرم اسکول دفتر (ایڈمن) سے پاس ورڈ دوبارہ ترتیب دینے کو کہیں۔",
      srvResetFieldsRequired: "ای میل یا فون نمبر، کوڈ اور نیا پاس ورڈ ضروری ہیں۔",
      srvNewPwMin6: "نیا پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔",
      srvIncorrectCode: "کوڈ غلط ہے۔",
      srvCodeExpired: "یہ کوڈ ختم ہو گیا ہے۔ براہ کرم نیا کوڈ مانگیں۔",
      srvTooManyAttempts: "بہت زیادہ غلط کوششیں ہو گئیں۔ براہ کرم نیا کوڈ مانگیں۔",
      srvClassNotFound: "کلاس نہیں ملی۔",
      srvStudentNotFound: "طالب علم نہیں ملا۔",
      srvTeacherNotFound: "استاد نہیں ملا۔",
      srvOverpayment: "ادائیگی واجب رقم سے زیادہ ہے۔",
      srvFeeNotSet: "اس کلاس کے لیے فیس مقرر نہیں ہے۔",
      srvRequestDecided: "اس درخواست کا فیصلہ پہلے سے ہو چکا ہے۔",
      srvAdmissionDecided: "اس داخلے کا فیصلہ پہلے سے ہو چکا ہے۔",
      srvTeacherClassRequired: "استاد اور کلاس ضروری ہیں۔",
      srvParentStudentRequired: "والدین اور طالب علم ضروری ہیں۔",
      srvNotAllowedClass: "آپ کو یہ کلاس دیکھنے کی اجازت نہیں ہے۔",
      srvTeacherParentNotFound: "استاد یا والدین نہیں ملے۔",
      srvSignupSent: "آپ کی درخواست ایڈمن کی منظوری کی منتظر ہے۔ منظوری کے بعد آپ لاگ ان کر سکیں گے۔",
      srvClassHasStudents: "اس کلاس کو حذف نہیں کیا جا سکتا کیونکہ اس میں طالب علم ہیں۔",
      srvAttendanceFuture: "حاضری کی تاریخ مستقبل کی نہیں ہو سکتی۔",
      emailLabel: "ای میل",
      signupEmail: "ای میل (اختیاری، پاس ورڈ دوبارہ ترتیب دینے کے لیے)",
      signupEmailHint: "اگر آپ ای میل شامل کریں تو پاس ورڈ بھولنے پر اس سے دوبارہ ترتیب دے سکیں گے۔",
      invalidEmail: "صحیح ای میل درج کریں۔",
      myEmailTitle: "میری ای میل",
      myEmailHint: "آپ کا ای میل صرف اس وقت استعمال ہوتا ہے جب آپ پاس ورڈ بھول جائیں اور اسے دوبارہ ترتیب دینا چاہیں۔",
      myEmailSaved: "آپ کا ای میل محفوظ کر دیا گیا ہے۔",
      myEmailSave: "ای میل محفوظ کریں",
      admResetPw: "پاس ورڈ دوبارہ ترتیب دیں",
      admResetPwTitle: "پاس ورڈ دوبارہ ترتیب دیں، {name}",
      admResetPwConfirm: "اس سے {name} کا نیا پاس ورڈ فوراً مقرر ہو جائے گا۔ نیا پاس ورڈ انہیں بتا دیں۔",
      admResetPwDone: "{name} کا پاس ورڈ دوبارہ ترتیب دے دیا گیا۔",
      admEditEmail: "ای میل میں ترمیم کریں",
      admEditEmailTitle: "{name} کی ای میل میں ترمیم کریں",
      admEditEmailHint: "محفوظ شدہ ای میل ہٹانے کے لیے اسے خالی چھوڑ دیں۔ ای میل صرف پاس ورڈ دوبارہ ترتیب دینے کے لیے استعمال ہوتی ہے۔",
      admEditEmailSaved: "{name} کی ای میل اپ ڈیٹ کر دی گئی۔",
      adm_dashTitle: "ایڈمن ڈیش بورڈ",
      timeTo: "تا",
      teacherFallback: "استاد {id}",
      andWord: "اور",
      withWord: "کے ساتھ"
    }
  };
  var lang = localStorage.getItem(LANG_KEY) || "en";
  var parentChildIdx = 0;
  /* Forgot-password login id, kept at module scope so a language toggle
     (which re-renders the view) does not lose step 2 halfway through. */
  var fpLoginId = "";
  /* t(key, vars) looks up the key in the current language, falling back to
     English. vars replaces {name} style placeholders, so one key can carry
     a dynamic value such as a student count. */
  function t(key, vars) {
    var s = (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{" + k + "}").join(String(vars[k])); });
    return s;
  }
  function applyLang() {
    document.documentElement.lang = lang === "ur" ? "ur" : "en";
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
    document.title = t("schoolName") + ", Depalpur Campus";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (I18N[lang][key]) el.textContent = I18N[lang][key];
    });
    langBtn.textContent = lang === "ur" ? "English / اردو" : "اردو / English";
    langBtn.setAttribute("aria-label", t("langToggleLabel"));
  }
  /* Snapshot the live form fields so a language toggle (which re-renders
     the view) does not wipe what the user already typed. */
  function saveFormState() {
    var state = { fields: [], fpStep2: false };
    var fp2 = document.getElementById("fpStep2");
    if (fp2) state.fpStep2 = !fp2.classList.contains("hidden");
    document.querySelectorAll("#view input, #view select, #view textarea").forEach(function (el) {
      if (!el.id) return;
      state.fields.push({ id: el.id, value: el.value, checked: el.checked });
    });
    return state;
  }
  function restoreFormState(state) {
    if (!state) return;
    state.fields.forEach(function (f) {
      var el = document.getElementById(f.id);
      if (!el) return;
      if (el.type === "checkbox" || el.type === "radio") el.checked = f.checked;
      else el.value = f.value;
      /* Re-run change handlers (e.g. signup role visibility) for selects. */
      if (el.tagName === "SELECT") el.dispatchEvent(new Event("change"));
    });
    /* Resume the forgot-password second step if that is where the user was. */
    if (state.fpStep2 && fpLoginId) {
      var s1 = document.getElementById("fpStep1"), s2 = document.getElementById("fpStep2");
      if (s1 && s2) { s1.classList.add("hidden"); s2.classList.remove("hidden"); }
    }
  }
  langBtn.addEventListener("click", async function () {
    lang = lang === "en" ? "ur" : "en";
    localStorage.setItem(LANG_KEY, lang);
    applyLang();
    var saved = saveFormState();
    await route();
    restoreFormState(saved);
  });
  applyLang();

  /* Accept the phone formats parents actually type: +92 346 7969310,
     923467969310, 0346-796-9310, 0346 796 9310, all become 03… . */
  function normalizeLoginId(v) {
    var s = String(v || "").trim().replace(/[\s\-()]/g, "");
    if (/^\+?92\d{10}$/.test(s)) s = "0" + s.replace(/^\+?92/, "");
    return s;
  }
  function isPhoneLike(v) { return /^03\d{9}$/.test(normalizeLoginId(v)); }
  /* Small helpers */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(v) {
    if (v === null || v === undefined) return "";
    return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function todayStr() {
    /* School dates are PKT dates, matching the worker. A device clock or
       timezone must never move "today" to another day. */
    return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  }
  function monthStr() { return todayStr().slice(0, 7); }
  function weekdayName(dateStr) {
    var d = new Date(dateStr + "T12:00:00");
    return dayLabel(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()]);
  }
  /* Server messages arrive in English. Map the common ones to the current
     language so Urdu users see Urdu, not raw English. Anything unmapped
     passes through unchanged. */
  var SERVER_MESSAGES = {
    "Invalid phone number or password.": "srvInvalidPhone",
    "Invalid email or password.": "srvInvalidEmail",
    "Current password is wrong.": "srvWrongCurrent",
    "File storage is not configured.": "srvStorageNotConfigured",
    "Not logged in. Please log in first.": "srvNotLoggedIn",
    "Your session ended. Please log in again.": "srvSessionEnded",
    "Admissions sync is not configured yet.": "srvSyncNotConfigured",
    "Your request is waiting for admin approval. Please wait for approval before logging in.": "srvPendingApproval",
    "Your access request was rejected. Please contact the school office.": "srvRequestRejected",
    "Your account is inactive. Please contact the school office.": "srvAccountInactive",
    "Email or phone number and password are required.": "srvLoginRequired",
    "Name, phone and password are required.": "srvNamePhonePwRequired",
    "One of the fields is too long.": "srvFieldTooLong",
    "Password must be at least 6 characters.": "srvPwMin6",
    "Enter a valid email address.": "srvValidEmail",
    "Role must be teacher or parent.": "srvRoleTeacherParent",
    "Class is required for a teacher.": "srvClassRequired",
    "Child name and child class are required for a parent.": "srvChildRequired",
    "This phone number is already registered.": "srvPhoneRegistered",
    "A request for this phone number is already waiting for approval.": "srvRequestPending",
    "If an account exists for this email or phone number, a reset code was sent to the email saved on the account.": "srvCodeGeneric",
    "Please wait a minute before requesting a new code.": "srvWaitMinute",
    "No email is saved for this account. Please ask the school office (admin) to reset your password, or add an email to your profile after logging in.": "srvNoEmailSaved",
    "We sent a 6-digit reset code to your email. It expires in 15 minutes.": "srvCodeSent",
    "Email sending is not set up right now. Please ask the school office (admin) to reset your password.": "srvEmailNotSetup",
    "Email or phone number, code and new password are required.": "srvResetFieldsRequired",
    "New password must be at least 6 characters.": "srvNewPwMin6",
    "Incorrect code.": "srvIncorrectCode",
    "This code has expired. Please request a new one.": "srvCodeExpired",
    "Too many wrong attempts. Please request a new code.": "srvTooManyAttempts",
    "Class not found.": "srvClassNotFound",
    "Student not found.": "srvStudentNotFound",
    "Teacher not found.": "srvTeacherNotFound",
    "Payment is more than the amount due.": "srvOverpayment",
    "Fee not set for this class.": "srvFeeNotSet",
    "Fee not set for this class": "srvFeeNotSet",
    "This request is already decided.": "srvRequestDecided",
    "This admission has already been decided.": "srvAdmissionDecided",
    "Teacher and class are required.": "srvTeacherClassRequired",
    "Parent and student are required.": "srvParentStudentRequired",
    "You are not allowed to see this class.": "srvNotAllowedClass",
    "Teacher or parent not found.": "srvTeacherParentNotFound",
    "Your request is waiting for admin approval. You can log in after the admin approves it.": "srvSignupSent",
    "Attendance date cannot be in the future.": "srvAttendanceFuture"
  };
  /* Some worker errors carry a dynamic tail (e.g. a count). Match those by prefix. */
  var SERVER_MESSAGE_PREFIXES = [
    ["This class cannot be deleted because it has ", "srvClassHasStudents"]
  ];
  function humanError(msg) {
    var m = String(msg || "");
    if (SERVER_MESSAGES[m]) return t(SERVER_MESSAGES[m]);
    for (var i = 0; i < SERVER_MESSAGE_PREFIXES.length; i++) {
      if (m.indexOf(SERVER_MESSAGE_PREFIXES[i][0]) === 0) return t(SERVER_MESSAGE_PREFIXES[i][1]);
    }
    return m;
  }
  var DAYS_UR = ["پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ", "اتوار"];
  function dayLabel(enDay) {
    var i = DAYS.indexOf(enDay);
    if (i === -1) return enDay;
    return lang === "ur" ? DAYS_UR[i] : enDay;
  }
  /* Class names are canonical English DB values; show the Urdu name in
     Urdu mode while the option value stays English. */
  var CLASS_UR = { "Playgroup": "پلے گروپ", "Nursery": "نرسری", "Prep": "پریپ", "Class 1": "کلاس 1", "Class 2": "کلاس 2", "Class 3": "کلاس 3", "Class 4": "کلاس 4", "Class 5": "کلاس 5" };
  function classLabel(name) {
    if (lang === "ur" && CLASS_UR[name]) return CLASS_UR[name];
    return name;
  }
  function classNameOptions() {
    return '<option value="">' + esc(t("chooseClass")) + "</option>" + CLASSES.map(function (c) { return '<option value="' + esc(c) + '">' + esc(classLabel(c)) + "</option>"; }).join("");
  }
  function toast(msg) {
    toastEl.textContent = humanError(msg);
    toastEl.classList.remove("hidden");
    setTimeout(function () { toastEl.classList.add("hidden"); }, 4000);
  }
  function getToken() { return localStorage.getItem(TOKEN_KEY); }
  function getUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch (e) { return null; }
  }
  function setSession(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
  function showSetupBanner(msg) {
    bannerEl.textContent = msg;
    bannerEl.classList.remove("hidden");
  }
  function hideSetupBanner() { bannerEl.classList.add("hidden"); bannerEl.textContent = ""; }

  /* A 401 only ends the session when the server says the session itself is
     dead: code SESSION_EXPIRED, or a message about the session expiring,
     ending or being invalid, not being logged in, or a bad token. Any other
     401, such as a wrong current password, is an ordinary error carrying
     the server's real message, and the user stays logged in. */
  function isSessionExpired(body) {
    if (!body) return false;
    if (body.code === "SESSION_EXPIRED") return true;
    var msg = body.error || body.message || "";
    return /session (expired|ended|invalid)|not logged in|invalid token|token expired/i.test(String(msg));
  }
  /* Clear the session and send the user to login. Returns the error to
     throw, marked so callers such as the router can tell a dead session
     apart from any other failure. */
  function sessionExpiredError() {
    clearSession();
    /* Clear the view first: an in-flight caller could otherwise render
       into the old dashboard for a moment before the redirect lands. */
    var view = document.getElementById("view");
    if (view) view.innerHTML = "";
    location.hash = "#/login";
    var err = new Error(t("sessionEnded"));
    err.sessionExpired = true;
    return err;
  }

  /* API helper. Returns parsed JSON, or throws an Error with the server message, word for word. */
  async function api(path, options) {
    options = options || {};
    if (!API_CONFIGURED) throw new Error(t("setupNotReady"));
    var headers = { "Content-Type": "application/json" };
    var token = getToken();
    if (token) headers["Authorization"] = "Bearer " + token;
    var res;
    try {
      res = await fetch(API_BASE + path, {
        method: options.method || "GET",
        headers: headers,
        body: options.body ? JSON.stringify(options.body) : undefined
      });
    } catch (e) {
      /* A fetch rejection means the network or the server could not be
         reached at all. Show a friendly message, not the browser's raw
         "Failed to fetch". Real server errors still come back as responses
         and are handled below. */
      throw new Error(t("networkError"));
    }
    /* Read the body first. A 401 only means "session ended" when a token
       was actually sent AND the body says the session itself is dead. A
       public call such as login has no token, so its 401 falls through to
       the normal error path below and shows the server's real message.
       Any other 401 with a token, such as a wrong current password, does
       the same, and the user stays logged in on the same page. */
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (res.status === 401 && token && isSessionExpired(data)) throw sessionExpiredError();
    if (!res.ok) {
      var msg = (data && data.error) || t("requestFailed");
      throw new Error(msg);
    }
    return data;
  }
  /* CSV download helper, for the backup registers. */
  async function apiCsv(path, filename) {
    if (!API_CONFIGURED) throw new Error(t("setupNotReady"));
    var token = getToken();
    var res;
    try {
      res = await fetch(API_BASE + path, { headers: { "Authorization": "Bearer " + token } });
    } catch (e) {
      throw new Error(t("networkError"));
    }
    /* Read the body first: a 401 ends the session only when it says the
       session itself is dead. Any other 401 falls through as a normal
       download error with the server's real message. */
    if (res.status === 401) {
      var errData = null;
      try { errData = await res.json(); } catch (e) { errData = null; }
      if (token && isSessionExpired(errData)) throw sessionExpiredError();
      throw new Error(humanError((errData && errData.error) || t("downloadFailed")));
    }
    if (!res.ok) {
      var data = null;
      try { data = await res.json(); } catch (e) { data = null; }
      throw new Error(humanError((data && data.error) || t("downloadFailed")));
    }
    var text = await res.text();
    var blob = new Blob([text], { type: "text/csv" });
    downloadBlob(blob, filename);
  }
  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }
  function downloadJson(obj, filename) {
    downloadBlob(new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }), filename);
  }
  function fieldError(container, err) {
    if (container) container.innerHTML = '<div class="error" role="alert">' + esc(humanError(err.message || String(err))) + "</div>";
  }
  function fieldSuccess(container, msg) {
    if (container) container.innerHTML = '<div class="success">' + esc(humanError(msg)) + "</div>";
  }
  function loadingHtml(msg) {
    return '<div class="skeleton" role="status" aria-label="' + esc(msg || t("skeletonLoading")) + '">' +
      '<div class="skeleton-line"></div><div class="skeleton-line"></div><div class="skeleton-line"></div>' +
      '<span class="muted">' + esc(msg || t("skeletonLoading")) + "</span></div>";
  }
  /* Money is integer PKR. Never invent a fee amount: callers show the
     fee not set state instead of a number when feeSet is false. */
  function formatRs(n) {
    var v = Number(n);
    if (isNaN(v)) return "Rs 0";
    return "Rs " + v.toLocaleString("en-US");
  }
  /* File sizes in KB under 1 MB, otherwise MB with one decimal. */
  function fmtFileSize(bytes) {
    var n = Number(bytes);
    if (!n || n <= 0) return "";
    if (n < 1024 * 1024) return Math.round(n / 1024) + " KB";
    return (n / (1024 * 1024)).toFixed(1) + " MB";
  }
  function feeStatusBadge(status) {
    var s = String(status || "unpaid").toLowerCase();
    if (s === "paid") return '<span class="badge-paid">' + esc(t("feePaid")) + "</span>";
    if (s === "partial") return '<span class="badge-partial">' + esc(t("feePartial")) + "</span>";
    return '<span class="badge-unpaid">' + esc(t("feeUnpaid")) + "</span>";
  }
  function feeMethodLabel(method) {
    var m = String(method || "").toLowerCase();
    if (m === "cash") return t("feeMethodCash");
    if (m === "bank") return t("feeMethodBank");
    if (m === "online") return t("feeMethodOnline");
    if (m === "other") return t("feeMethodOther");
    return method || "";
  }
  function admStatusBadge(status) {
    var s = String(status || "pending").toLowerCase();
    if (s === "added") return '<span class="badge-paid">' + esc(t("admAdded")) + "</span>";
    if (s === "dismissed") return '<span class="badge-unpaid">' + esc(t("admDismissed")) + "</span>";
    return '<span class="badge-pending">' + esc(t("admPending")) + "</span>";
  }
  function classOptions(selectedId, classes) {
    var opts = '<option value="">' + esc(t("feeSelectClass")) + "</option>";
    (classes || []).forEach(function (c) {
      opts += '<option value="' + c.id + '"' + (String(c.id) === String(selectedId) ? " selected" : "") + ">" + esc(classLabel(c.name)) + "</option>";
    });
    return opts;
  }
  function dayOptions(selected) {
    return DAYS.map(function (d) { return '<option value="' + d + '"' + (d === selected ? " selected" : "") + ">" + esc(dayLabel(d)) + "</option>"; }).join("");
  }
  function statusOptions(selected) {
    return STATUSES.map(function (s) { return '<option' + (s === selected ? " selected" : "") + ">" + esc(attLabel(s)) + "</option>"; }).join("");
  }
  function confirmAction(msg) { return window.confirm(msg); }
  /* Stored datetimes are UTC in "YYYY-MM-DD HH:MM:SS" form. Parse such a
     string as UTC (space becomes "T", "Z" is appended) so the browser then
     renders it in the user's own local time, not as raw UTC. */
  function parseUtcDatetime(v) {
    if (!v) return null;
    var str = String(v).trim();
    if (!str) return null;
    if (str.indexOf(" ") !== -1) str = str.replace(" ", "T");
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?$/.test(str)) str += "Z";
    var d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
  }
  /* Render a stored UTC datetime in the user's local time. */
  function fmtDateTime(v) {
    if (!v) return "";
    var d = parseUtcDatetime(v);
    if (!d) return String(v);
    return d.toLocaleString();
  }
  /* Render a plain date (YYYY-MM-DD) as a local date only, never a datetime. */
  function fmtDate(v) {
    if (!v) return "";
    var str = String(v).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      var d = new Date(str + "T12:00:00");
      if (!isNaN(d.getTime())) return d.toLocaleDateString();
    }
    var d2 = parseUtcDatetime(str);
    if (d2) return d2.toLocaleDateString();
    return str;
  }
  /* Format a marking time in the user's local time. */
  function formatMarkedAt(ts) {
    if (!ts) return "";
    return fmtDateTime(ts);
  }
  /* "Marked 09:12, 26 Nov 2026 by Miss Ayesha". Accepts camelCase or snake_case fields. */
  function markedLine(row) {
    if (!row) return "";
    var ts = row.markedAt || row.marked_at || null;
    var by = row.markedByName || row.marked_by_name || row.markedBy || row.marked_by || "";
    var when = ts ? formatMarkedAt(ts) : (row.date ? String(row.date) : "");
    if (!when && !by) return "";
    var s = t("marked") + (when ? " " + when : "");
    if (by) s += " " + t("byWord") + " " + by;
    return s;
  }
  function markedLineHtml(row) {
    var s = markedLine(row);
    return s ? '<span class="marked-line">' + esc(s) + "</span>" : "";
  }
  /* Multipart upload helper, for notes files. No JSON content type here. */
  async function apiUpload(path, formData) {
    if (!API_CONFIGURED) throw new Error(t("setupNotReady"));
    var headers = {};
    var token = getToken();
    if (token) headers["Authorization"] = "Bearer " + token;
    var res;
    try {
      res = await fetch(API_BASE + path, { method: "POST", headers: headers, body: formData });
    } catch (e) {
      throw new Error(t("networkError"));
    }
    /* Read the body first: only a dead session clears the session and sends
       the user to login. Any other 401 falls through as a normal upload
       error with the server's real message. */
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (res.status === 401 && token && isSessionExpired(data)) throw sessionExpiredError();
    if (!res.ok) throw new Error(humanError((data && data.error) || t("uploadFailed")));
    return data;
  }
  /* Download a file that needs the login token, using a blob, so the token never appears in a link. */
  async function downloadAuthFile(path, filename) {
    if (!API_CONFIGURED) throw new Error(t("setupNotReady"));
    var token = getToken();
    var res;
    try {
      res = await fetch(API_BASE + path, { headers: { "Authorization": "Bearer " + token } });
    } catch (e) {
      throw new Error(t("networkError"));
    }
    /* Read the body first: a 401 ends the session only when it says the
       session itself is dead. Any other 401 falls through as a normal
       download error with the server's real message. */
    if (res.status === 401) {
      var errData = null;
      try { errData = await res.json(); } catch (e) { errData = null; }
      if (token && isSessionExpired(errData)) throw sessionExpiredError();
      throw new Error(humanError((errData && errData.error) || t("downloadFailed")));
    }
    if (!res.ok) {
      var data = null;
      try { data = await res.json(); } catch (e) { data = null; }
      throw new Error(humanError((data && data.error) || t("downloadFailed")));
    }
    var blob = await res.blob();
    downloadBlob(blob, filename);
  }
  function courseOptions(courses, selectedId) {
    var opts = '<option value="">' + esc(t("selectCourseOptional")) + "</option>";
    (courses || []).forEach(function (c) {
      opts += '<option value="' + c.id + '"' + (String(c.id) === String(selectedId) ? " selected" : "") + ">" + esc(c.name) + (c.className ? " (" + esc(c.className) + ")" : "") + "</option>";
    });
    return opts;
  }
  function teacherOptions(users, selectedId) {
    var opts = '<option value="">' + esc(t("adm_selectTeacher")) + "</option>";
    (users || []).forEach(function (u) {
      opts += '<option value="' + u.id + '"' + (String(u.id) === String(selectedId) ? " selected" : "") + ">" + esc(u.name) + "</option>";
    });
    return opts;
  }
  /* Admin delete with a confirm step, then refresh through reloadFn. */
  async function adminDelete(path, reloadFn, msgEl) {
    if (!confirmAction(t("confirmDelete"))) return;
    try { await api(path, { method: "DELETE" }); toast(t("deleted")); if (reloadFn) reloadFn(); }
    catch (e) { if (msgEl) fieldError(msgEl, e); else toast(humanError(e.message)); }
  }
  function bindAdminDeletes(root, reloadFn, msgEl) {
    var map = [
      ["data-del-att", function (id) { return "/api/attendance/" + id; }],
      ["data-del-staff-att", function (id) { return "/api/staff-attendance/" + id; }],
      ["data-del-hw", function (id) { return "/api/homework/" + id; }],
      ["data-del-diary", function (id) { return "/api/diary/" + id; }],
      ["data-del-notice", function (id) { return "/api/notices/" + id; }],
      ["data-del-log", function (id) { return "/api/teaching-logs/" + id; }],
      ["data-del-file", function (id) { return "/api/notes-files/" + id; }],
      ["data-del-msg", function (id) { return "/api/messages/" + id; }],
      ["data-del-ins", function (id) { return "/api/instructions/" + id; }]
    ];
    map.forEach(function (pair) {
      root.querySelectorAll("[" + pair[0] + "]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          adminDelete(pair[1](btn.getAttribute(pair[0])), reloadFn, msgEl);
        });
      });
    });
  }
  function bindDownloadButtons(root) {
    root.querySelectorAll("[data-dl-file]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        try { await downloadAuthFile("/api/notes-files/" + btn.getAttribute("data-dl-file") + "/download", btn.getAttribute("data-dl-name")); }
        catch (e) { toast(e.message); }
      });
    });
  }
  /* Client side search: hides list rows whose text does not match the query.
     The input lives outside the list container, so re-rendering the list
     never loses the binding. Call reapplySearch(input) after a re-render. */
  function attachListSearch(input, container) {
    if (!input || !container) return;
    input.addEventListener("input", function () { applyListSearch(input, container); });
  }
  function applyListSearch(input, container) {
    if (!input || !container) return;
    var q = input.value.trim().toLowerCase();
    var rows = container.querySelectorAll(".list-row");
    var visible = 0;
    rows.forEach(function (row) {
      var hit = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
      row.style.display = hit ? "" : "none";
      if (hit) visible += 1;
    });
    var empty = container.querySelector(".search-empty");
    if (!visible && rows.length) {
      if (!empty) {
        empty = document.createElement("p");
        empty.className = "muted search-empty";
        empty.textContent = t("noSearchResults");
        container.appendChild(empty);
      }
    } else if (empty) {
      empty.remove();
    }
  }
  /* One CSV cell, quoted when it needs quoting. */
  function csvCell(v) {
    if (v === null || v === undefined) return "";
    var s = String(v);
    if (s.indexOf(",") !== -1 || s.indexOf('"') !== -1 || s.indexOf("\n") !== -1) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function searchBoxHtml(id, labelKey) {
    return '<label for="' + id + '">' + esc(t(labelKey)) + '</label><input id="' + id + '" type="search" class="search-box" placeholder="' + esc(t("searchPlaceholder")) + '" autocomplete="off">';
  }
  function unreadBadgeHtml(count) {
    if (!count) return "";
    return ' <span class="badge" title="' + esc(count) + " " + esc(t("unread")) + '">' + esc(count) + " " + esc(t("unread")) + "</span>";
  }
  /* Refresh the Messages tab badge after a thread is opened (opening marks
     its messages as read on the server). */
  function refreshUnreadBadge(total) {
    var tab = document.querySelector('.tab[data-tab="messages"]');
    if (!tab) return;
    var badge = tab.querySelector(".badge");
    if (!total) { if (badge) badge.remove(); return; }
    if (badge) badge.textContent = total;
    else { var s = document.createElement("span"); s.className = "badge"; s.textContent = total; tab.appendChild(s); }
  }

  /* Router */
  function parseHash() {
    var raw = (location.hash || "#/").replace(/^#/, "");
    var parts = raw.split("?");
    var path = parts[0] || "/";
    var query = {};
    (parts[1] || "").split("&").forEach(function (kv) {
      if (!kv) return;
      var pair = kv.split("=");
      query[decodeURIComponent(pair[0])] = decodeURIComponent(pair[1] || "");
    });
    return { path: path, query: query };
  }
  function go(hash) { location.hash = hash; }
  function dashboardHash(role) { return role === "admin" ? "#/admin" : role === "teacher" ? "#/teacher" : "#/parent"; }
  window.addEventListener("hashchange", route);
  /* Route guard: only the newest route() run may render. An older run that
     is still awaiting /api/status or /api/me (for example a language toggle
     tapped while the first load was still checking) aborts instead of
     overwriting the newer view with a stale one. Once setup is confirmed
     done it is cached, so later routes, including language toggles, render
     synchronously in the same tick as the header and footer switch. */
  var routeSeq = 0;
  var setupKnownDone = false;

  async function route() {
    var mySeq = ++routeSeq;
    var r = parseHash();
    var user = getUser();
    var token = getToken();
    logoutBtn.classList.toggle("hidden", !token);
    if (headerLoginBtn) headerLoginBtn.classList.toggle("hidden", !!token || r.path === "/login");
    hideSetupBanner();

    if (!API_CONFIGURED) {
      showSetupBanner(t("setupNotReady"));
    }

    /* First run setup check, only on the public pages and only when configured.
       Skipped once setup is confirmed done, so toggles render at once. */
    if (API_CONFIGURED && !setupKnownDone && (r.path === "/login" || r.path === "/signup" || r.path === "/setup" || r.path === "/forgot-password" || r.path === "/")) {
      try {
        var st = await api("/api/status");
        if (mySeq !== routeSeq) return;
        if (st && (st.setup_done === false || st.setupDone === false)) {
          if (r.path !== "/setup") { go("#/setup"); return; }
        } else {
          setupKnownDone = true;
          if (r.path === "/setup") { go("#/login"); return; }
        }
      } catch (e) {
        if (mySeq !== routeSeq) return;
        /* If status cannot be reached, show the public page with the error, not a blank screen. */
        if (r.path === "/setup") { viewEl.innerHTML = '<div class="card"><h2>' + esc(t("setupTitle")) + '</h2><div class="error" role="alert">' + esc(humanError(e.message)) + "</div></div>"; return; }
      }
    }

    /* Verify the stored session with GET /api/me on protected pages, so a
       deactivated account is sent back to login at once. */
    if (API_CONFIGURED && token && (r.path === "/admin" || r.path === "/teacher" || r.path === "/parent")) {
      try {
        var meData = await api("/api/me");
        if (mySeq !== routeSeq) return;
        if (meData && meData.user) { user = meData.user; localStorage.setItem(USER_KEY, JSON.stringify(user)); }
      } catch (e) {
        if (mySeq !== routeSeq) return;
        /* A dead session already cleared itself and went to login inside
           api(). Any other failure, such as a network error or a server
           error, is shown as an error card with a retry button instead of
           silently leaving a skeleton or the previous view. */
        if (e && e.sessionExpired) return;
        viewEl.innerHTML = '<div class="card"><h2>' + esc(t("sessionCheckTitle")) + '</h2><div class="error" role="alert">' + esc(humanError(e.message || t("sessionCheckError"))) + '</div><p><button class="btn" id="sessionRetryBtn">' + esc(t("retry")) + "</button></p></div>";
        var retryBtn = $("#sessionRetryBtn");
        if (retryBtn) retryBtn.addEventListener("click", function () { route(); });
        return;
      }
    }

    /* Signed in users never see a blank public page: send them to their dashboard. */
    if (user && token && (r.path === "/signup" || r.path === "/login" || r.path === "/forgot-password" || r.path === "/")) {
      if (r.path === "/forgot-password") toast(t("logoutFirstReset"));
      go(user.role === "admin" ? "#/admin" : user.role === "teacher" ? "#/teacher" : "#/parent");
      return;
    }
    if (r.path === "/setup") return renderSetup();
    if (r.path === "/signup") return renderSignup();
    if (r.path === "/forgot-password") return renderForgotPassword();
    if (r.path === "/admin") {
      if (!user) { go("#/login"); return; }
      if (user.role !== "admin") { go(dashboardHash(user.role)); return; }
      return renderAdmin(r.query.tab || "overview");
    }
    if (r.path === "/teacher") {
      if (!user) { go("#/login"); return; }
      if (user.role !== "teacher") { go(dashboardHash(user.role)); return; }
      return renderTeacher(r.query.tab || "myday");
    }
    if (r.path === "/parent") {
      if (!user) { go("#/login"); return; }
      if (user.role !== "parent") { go(dashboardHash(user.role)); return; }
      return renderParent(r.query.month || monthStr());
    }
    /* Default: the landing page for logged out users. If already logged in,
       send the user to their dashboard. */
    if (user && token) {
      go(user.role === "admin" ? "#/admin" : user.role === "teacher" ? "#/teacher" : "#/parent");
      return;
    }
    if (r.path === "/") return renderLanding();
    if (r.path === "/login") return renderLogin(r.query.role);
    return renderNotFound();
  }

  /* Unknown link: say so and point home, instead of silently showing login. */
  function renderNotFound() {
    viewEl.innerHTML =
      '<div class="card"><div class="card-head"><h2 class="card-title">' + esc(t("pageNotFound")) + '</h2></div>' +
      '<p>' + esc(t("pageNotFoundSub")) + '</p>' +
      '<p><a class="btn btn-gold" href="#/">' + esc(t("auth_backHome")) + '</a> <a class="btn btn-outline" href="#/login">' + esc(t("login")) + '</a></p></div>';
  }

  /* Delegated clicks, so they work after every re-render: sticky chips scroll
     without changing the hash (a plain #anchor would break hash routing),
     and the change password button scrolls to the password card. */
  document.addEventListener("click", function (e) {
    var jump = e.target.closest ? e.target.closest("[data-jump]") : null;
    if (jump) { var el = document.getElementById(jump.getAttribute("data-jump")); if (el) el.scrollIntoView({ behavior: "smooth" }); return; }
    var printBtn = e.target.closest ? e.target.closest("[data-print-report]") : null;
    if (printBtn) { window.print(); return; }
    if (e.target && e.target.id === "changePwLink") { var pw = document.getElementById("changePassword"); if (pw) pw.scrollIntoView({ behavior: "smooth" }); }
  });

  logoutBtn.addEventListener("click", function () {
    /* Clear at once, so no dashboard content lingers while logging out. */
    viewEl.innerHTML = "";
    logoutBtn.classList.add("hidden");
    clearSession();
    api("/api/logout", { method: "POST" }).catch(function () { /* Logout locally even if the call fails. */ });
    go("#/login");
    toast(t("loggedOut"));
  });

  /* Shared page head for dashboards */
  function dashHead(title, sub) {
    var user = getUser() || {};
    var roleText = roleLabel(user.role);
    return '<div class="card"><h2>' + esc(title) + '</h2>' +
      '<p class="muted">' + esc(t("loggedInAs")) + ' <strong>' + esc(user.name || "") + '</strong> (' + esc(roleText) + ", " + esc(user.email || user.phone || "") + "). " + esc(sub || "") + '</p>' +
      '<p><button type="button" class="btn btn-outline btn-small" id="changePwLink">' + esc(t("changePwTitle")) + '</button></p></div>';
  }
  function tabsHtml(base, tabs, active) {
    return '<div class="tabs tabs-sticky" role="tablist">' + tabs.map(function (tb) {
      return '<button type="button" class="tab' + (tb.id === active ? " active" : "") + '" data-tab="' + tb.id + '">' + esc(tb.label) + (tb.badge ? ' <span class="badge">' + esc(tb.badge) + "</span>" : "") + "</button>";
    }).join("") + "</div>";
  }
  function bindTabs(base) {
    document.querySelectorAll(".tab").forEach(function (btn) {
      btn.addEventListener("click", function () { go("#" + base + "?tab=" + btn.getAttribute("data-tab")); });
    });
  }
  function changePasswordCard() {
    return '<div class="card" id="changePassword"><h3>' + esc(t("changePwTitle")) + '</h3>' +
      '<p class="hint">' + esc(t("changePwHint")) + '</p>' +
      '<div id="pwMsg"></div>' +
      '<form id="pwForm"><label for="pwCurrent">' + esc(t("changePwCurrent")) + '</label><div class="field-row"><input id="pwCurrent" type="password" required autocomplete="current-password"><button type="button" class="btn btn-outline" id="pwCurrentToggle">' + esc(t("show")) + '</button></div>' +
      '<label for="pwNew">' + esc(t("changePwNew")) + '</label><div class="field-row"><input id="pwNew" type="password" required minlength="6" autocomplete="new-password"><button type="button" class="btn btn-outline" id="pwNewToggle">' + esc(t("show")) + '</button></div>' +
      '<label for="pwConfirm">' + esc(t("changePwConfirm")) + '</label><div class="field-row"><input id="pwConfirm" type="password" required minlength="6" autocomplete="new-password"><button type="button" class="btn btn-outline" id="pwConfirmToggle">' + esc(t("show")) + '</button></div>' +
      '<p><button class="btn" type="submit">' + esc(t("changePwButton")) + '</button></p></form></div>';
  }
  function bindChangePassword() {
    var form = $("#pwForm");
    if (!form) return;
    togglePassword($("#pwCurrentToggle"), $("#pwCurrent"));
    togglePassword($("#pwNewToggle"), $("#pwNew"));
    togglePassword($("#pwConfirmToggle"), $("#pwConfirm"));
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = $("#pwMsg");
      var currentPw = $("#pwCurrent").value;
      var nextPw = $("#pwNew").value;
      if (nextPw !== $("#pwConfirm").value) { fieldError(msg, new Error(t("pwMismatch"))); return; }
      if (nextPw === currentPw) { fieldError(msg, new Error(t("pwSameAsCurrent"))); return; }
      try {
        await api("/api/change-password", { method: "POST", body: { currentPassword: currentPw, newPassword: nextPw } });
        fieldSuccess(msg, t("pwChanged"));
        form.reset();
      } catch (err) { fieldError(msg, err); }
    });
  }
  /* Own email card for teachers and parents. The saved email is only used
     to send a password reset code. Prefilled from the stored session user,
     which route() refreshes from GET /api/me on every protected page. */
  function myEmailCardHtml() {
    var me = getUser() || {};
    return '<div class="card" id="myEmail"><h3>' + esc(t("myEmailTitle")) + '</h3>' +
      '<p class="hint">' + esc(t("myEmailHint")) + '</p>' +
      '<div id="myEmailMsg"></div>' +
      '<form id="myEmailForm"><label for="myEmailInput">' + esc(t("emailLabel")) + '</label><input id="myEmailInput" type="email" autocomplete="email" value="' + esc(me.email || "") + '">' +
      '<p><button class="btn" type="submit">' + esc(t("myEmailSave")) + '</button></p></form></div>';
  }
  function bindMyEmailCard() {
    var form = $("#myEmailForm");
    if (!form) return;
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = $("#myEmailMsg");
      var email = $("#myEmailInput").value.trim();
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fieldError(msg, new Error(t("invalidEmail"))); return; }
      try {
        await api("/api/me/email", { method: "PUT", body: { email: email } });
        var u = getUser() || {};
        u.email = email;
        localStorage.setItem(USER_KEY, JSON.stringify(u));
        fieldSuccess(msg, t("myEmailSaved"));
      } catch (err) { fieldError(msg, err); }
    });
  }
  function togglePassword(btn, input) {
    btn.addEventListener("click", function () {
      var show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? t("hide") : t("show");
    });
  }


  /* Shared login form, used by the landing page and the login page alike.
     Same IDs, same endpoint, same error handling in both places. */
  function loginFormHtml() {
    return '<div id="loginMsg"></div>' +
      '<form id="loginForm">' +
      '<label for="loginPhone">' + esc(t("loginId")) + '</label>' +
      '<input id="loginPhone" type="text" required autocomplete="username" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="' + esc(t("loginId")) + '">' +
      '<label for="loginPassword">' + esc(t("password")) + '</label>' +
      '<div class="field-row"><input id="loginPassword" type="password" required autocomplete="current-password" enterkeyhint="go">' +
      '<button type="button" class="btn btn-outline" id="loginPwToggle">' + esc(t("show")) + '</button></div>' +
      '<p><button class="btn btn-gold" type="submit" id="loginBtn">' + esc(t("login")) + '</button></p>' +
      '</form>' +
      '<p><a href="#/forgot-password">' + esc(t("fpTitle")) + '</a></p>';
  }
  function bindLoginForm() {
    var form = $("#loginForm");
    if (!form) return;
    togglePassword($("#loginPwToggle"), $("#loginPassword"));
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = $("#loginMsg");
      var btn = $("#loginBtn");
      if (btn.disabled) return;
      var rawId = $("#loginPhone").value.trim();
      var loginId = rawId.indexOf("@") === -1 ? normalizeLoginId(rawId) : rawId;
      if (loginId.indexOf("@") === -1 && !isPhoneLike(loginId)) {
        /* A typo'd email (letters or a dot, no @) is an email mistake, not a phone one. */
        fieldError(msg, new Error(/[A-Za-z.]/.test(rawId) ? t("invalidEmail") : t("invalidPhone")));
        return;
      }
      btn.disabled = true; btn.setAttribute("aria-busy", "true"); btn.textContent = t("loginLoggingIn");
      try {
        var data = await api("/api/login", { method: "POST", body: { login: loginId, password: $("#loginPassword").value } });
        setSession(data.token, data.user);
        toast(t("welcomeUser", { name: data.user.name }));
        go(data.user.role === "admin" ? "#/admin" : data.user.role === "teacher" ? "#/teacher" : "#/parent");
      } catch (err) {
        fieldError(msg, err);
      } finally {
        btn.disabled = false; btn.removeAttribute("aria-busy"); btn.textContent = t("login");
      }
    });
  }

  /* Forgot password: step 1 asks for the login id (email for admins, phone
     for teachers and parents) and the server emails a 6-digit code. Step 2
     takes the code plus the new password. The server always answers 200
     and never reveals whether the account exists; a channel of "none"
     means no email is saved, so the office message is shown instead.
     Every server message is shown word for word (translated where known). */
  function renderForgotPassword() {
    viewEl.innerHTML =
      '<div class="card"><div class="card-head"><h2 class="card-title">' + esc(t("fpTitle")) + '</h2></div>' +
      '<p>' + esc(t("fpIntro")) + '</p>' +
      '<div id="fpMsg"></div>' +
      '<div id="fpStep1">' +
      '<form id="fpForm1"><label for="fpLoginId">' + esc(t("loginId")) + '</label><input id="fpLoginId" type="text" required autocomplete="username" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="' + esc(t("loginId")) + '">' +
      '<p><button class="btn btn-gold" type="submit" id="fpSendBtn">' + esc(t("fpSendCode")) + '</button></p></form></div>' +
      '<div id="fpStep2" class="hidden">' +
      '<p class="hint">' + esc(t("fpStep2Hint")) + '</p>' +
      '<form id="fpForm2"><label for="fpCode">' + esc(t("fpCode")) + '</label><input id="fpCode" type="text" inputmode="numeric" maxlength="6" required autocomplete="one-time-code" placeholder="' + esc(t("fpCodePlaceholder")) + '">' +
      '<label for="fpNew">' + esc(t("changePwNew")) + '</label><div class="field-row"><input id="fpNew" type="password" required minlength="6" autocomplete="new-password"><button type="button" class="btn btn-outline" id="fpNewToggle">' + esc(t("show")) + '</button></div>' +
      '<label for="fpConfirm">' + esc(t("changePwConfirm")) + '</label><div class="field-row"><input id="fpConfirm" type="password" required minlength="6" autocomplete="new-password"><button type="button" class="btn btn-outline" id="fpConfirmToggle">' + esc(t("show")) + '</button></div>' +
      '<p><button class="btn btn-gold" type="submit" id="fpResetBtn">' + esc(t("fpReset")) + '</button></p></form>' +
      '<p><button type="button" class="btn btn-outline btn-small" id="fpResendBtn">' + esc(t("fpResend")) + '</button> <button type="button" class="btn btn-outline btn-small" id="fpChangeIdBtn">' + esc(t("fpChangeLoginId")) + '</button></p></div>' +
      '<p><a href="#/login">' + esc(t("fpBackToLogin")) + '</a></p></div>';
    togglePassword($("#fpNewToggle"), $("#fpNew"));
    togglePassword($("#fpConfirmToggle"), $("#fpConfirm"));
    var resendTimer = null;
    /* 60-second resend cooldown with a countdown label. */
    function startResendCooldown() {
      var btn = $("#fpResendBtn");
      if (!btn) return;
      var left = 60;
      btn.disabled = true;
      btn.textContent = t("fpResendWait", { s: left });
      if (resendTimer) clearInterval(resendTimer);
      resendTimer = setInterval(function () {
        left -= 1;
        if (left <= 0) { clearInterval(resendTimer); resendTimer = null; btn.disabled = false; btn.textContent = t("fpResend"); return; }
        btn.textContent = t("fpResendWait", { s: left });
      }, 1000);
    }
    async function requestCode(btn, idleLabel) {
      var msg = $("#fpMsg");
      if (btn.disabled) return "error";
      btn.disabled = true; btn.textContent = t("fpSending");
      try {
        var data = await api("/api/forgot-password", { method: "POST", body: { loginId: fpLoginId } });
        if (data && data.channel === "none") {
          var note = (data.message ? humanError(data.message) + " " : "") + t("fpNoEmail");
          msg.innerHTML = '<div class="info">' + esc(note) + "</div>";
          return "none";
        }
        /* Only advance when a code was actually sent. A failed send
           (email not configured) or a rate limit is an error, never a
           green success. An unknown login id answers with the generic
           message and no sent flag: show it neutrally and still advance,
           so nobody can probe which accounts exist. */
        if (data && data.sent === true) {
          fieldSuccess(msg, humanError(data.message));
          startResendCooldown();
          return "email";
        }
        if (data && data.sent === false) {
          fieldError(msg, new Error(data.message || t("fpLoginIdRequired")));
          return "error";
        }
        if (data && data.message) msg.innerHTML = '<div class="info">' + esc(humanError(data.message)) + "</div>";
        else msg.innerHTML = "";
        return "email";
      } catch (err) {
        fieldError(msg, err);
        return "error";
      } finally {
        btn.disabled = false; btn.textContent = idleLabel;
      }
    }
    $("#fpForm1").addEventListener("submit", async function (e) {
      e.preventDefault();
      if ($("#fpSendBtn").disabled) return;
      fpLoginId = $("#fpLoginId").value.trim();
      if (!fpLoginId) { fieldError($("#fpMsg"), new Error(t("fpLoginIdRequired"))); return; }
      if (fpLoginId.indexOf("@") === -1) {
        if (!isPhoneLike(fpLoginId)) { fieldError($("#fpMsg"), new Error(/[A-Za-z.]/.test(fpLoginId) ? t("invalidEmail") : t("invalidPhone"))); return; }
        fpLoginId = normalizeLoginId(fpLoginId);
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fpLoginId)) {
        fieldError($("#fpMsg"), new Error(t("invalidEmail"))); return;
      }
      var channel = await requestCode($("#fpSendBtn"), t("fpSendCode"));
      if (channel === "email") {
        $("#fpStep1").classList.add("hidden");
        $("#fpStep2").classList.remove("hidden");
      }
    });
    $("#fpResendBtn").addEventListener("click", async function () {
      await requestCode($("#fpResendBtn"), t("fpResend"));
    });
    $("#fpChangeIdBtn").addEventListener("click", function () {
      fpLoginId = "";
      $("#fpStep2").classList.add("hidden");
      $("#fpStep1").classList.remove("hidden");
      $("#fpMsg").innerHTML = "";
      var input = $("#fpLoginId");
      if (input) { input.value = ""; input.focus(); }
    });
    $("#fpForm2").addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = $("#fpMsg");
      var btn = $("#fpResetBtn");
      if (btn.disabled) return;
      var code = $("#fpCode").value.trim();
      if (!/^\d{6}$/.test(code)) { fieldError(msg, new Error(t("fpCodeInvalid"))); return; }
      var npw = $("#fpNew").value;
      if (npw.length < 6) { fieldError(msg, new Error(t("fpPwTooShort"))); return; }
      if (npw !== $("#fpConfirm").value) { fieldError(msg, new Error(t("pwMismatch"))); return; }
      btn.disabled = true; btn.textContent = t("fpResetting");
      try {
        await api("/api/reset-password", { method: "POST", body: { loginId: fpLoginId, code: code, newPassword: npw } });
        $("#fpStep2").classList.add("hidden");
        fieldSuccess(msg, t("fpResetDone"));
        msg.innerHTML += '<p><a class="btn btn-gold" href="#/login">' + esc(t("fpLoginNow")) + "</a></p>";
      } catch (err) { fieldError(msg, err); }
      finally { btn.disabled = false; btn.textContent = t("fpReset"); }
    });
  }

  /* Public landing page: hero, entry points, features, stats, contact, and
     the same login form as the login page. */
  function renderLanding() {
    viewEl.innerHTML =
      '<section class="landing-hero"><div class="landing-hero-inner">' +
      '<div class="hero-mark" aria-hidden="true">DI</div>' +
      '<p class="hero-eyebrow">' + esc(t("land_heroEyebrow")) + '</p>' +
      '<h2 class="hero-title">' + esc(t("schoolName")) + '</h2>' +
      '<p class="hero-tagline">' + esc(t("motto")) + '</p>' +
      '<p>' + esc(t("land_depalpurCampus")) + '</p>' +
      '<p>' + esc(t("land_project")) + '</p>' +
      '<p>' + esc(t("land_heroSub")) + '</p>' +
      '<div class="hero-actions">' +
      '<a class="btn btn-gold" href="#/login">' + esc(t("login")) + '</a>' +
      '<a class="btn btn-outline" href="#/signup">' + esc(t("requestAccess")) + '</a>' +
      '</div>' +
      '<div class="stat-row">' +
      '<span class="stat-chip">' + esc(t("land_statClasses")) + '</span>' +
      '<span class="stat-chip">' + esc(t("land_statCampuses")) + '</span>' +
      '<span class="stat-chip">' + esc(t("land_statPtm")) + '</span>' +
      '<span class="stat-chip">' + esc(t("land_statSession")) + '</span>' +
      '</div></div></section>' +
      '<section class="landing-section"><h2 class="landing-section-title">' + esc(t("land_entryTitle")) + '</h2>' +
      '<div class="entry-grid">' +
      '<a class="entry-card" href="#/login?role=admin"><span class="entry-icon" aria-hidden="true">&#9733;</span><span class="entry-title">' + esc(t("land_adminLogin")) + '</span><span class="entry-sub">' + esc(t("land_adminSub")) + '</span></a>' +
      '<a class="entry-card" href="#/login?role=teacher"><span class="entry-icon" aria-hidden="true">&#9998;</span><span class="entry-title">' + esc(t("land_teacherLogin")) + '</span><span class="entry-sub">' + esc(t("land_teacherSub")) + '</span></a>' +
      '<a class="entry-card" href="#/login?role=parent"><span class="entry-icon" aria-hidden="true">&#10084;</span><span class="entry-title">' + esc(t("land_parentLogin")) + '</span><span class="entry-sub">' + esc(t("land_parentSub")) + '</span></a>' +
      '<a class="entry-card" href="#/signup"><span class="entry-icon" aria-hidden="true">+</span><span class="entry-title">' + esc(t("land_requestTitle")) + '</span><span class="entry-sub">' + esc(t("land_requestSub")) + '</span></a>' +
      '</div></section>' +
      '<section class="landing-section"><h2 class="landing-section-title">' + esc(t("land_featuresTitle")) + '</h2>' +
      '<div class="features-strip">' +
      '<div class="feature-item"><span class="feature-icon" aria-hidden="true">&#10003;</span><span>' + esc(t("land_featureAttendance")) + '</span><span class="muted">' + esc(t("land_featureAttendanceSub")) + '</span></div>' +
      '<div class="feature-item"><span class="feature-icon" aria-hidden="true">&#9998;</span><span>' + esc(t("land_featureHomework")) + '</span><span class="muted">' + esc(t("land_featureHomeworkSub")) + '</span></div>' +
      '<div class="feature-item"><span class="feature-icon" aria-hidden="true">&#9733;</span><span>' + esc(t("land_featureReport")) + '</span><span class="muted">' + esc(t("land_featureReportSub")) + '</span></div>' +
      '<div class="feature-item"><span class="feature-icon" aria-hidden="true">&#8360;</span><span>' + esc(t("land_featureFees")) + '</span><span class="muted">' + esc(t("land_featureFeesSub")) + '</span></div>' +
      '<div class="feature-item"><span class="feature-icon" aria-hidden="true">&#9993;</span><span>' + esc(t("land_featureMessaging")) + '</span><span class="muted">' + esc(t("land_featureMessagingSub")) + '</span></div>' +
      '<div class="feature-item"><span class="feature-icon" aria-hidden="true">&#9646;</span><span>' + esc(t("land_featureCourses")) + '</span><span class="muted">' + esc(t("land_featureCoursesSub")) + '</span></div>' +
      '</div></section>' +
      '<section class="landing-section"><div class="landing-login card">' +
      '<div class="card-head"><h2 class="card-title">' + esc(t("loginTitle")) + '</h2></div>' +
      '<p>' + esc(t("loginSub")) + '</p>' +
      loginFormHtml() +
      '<p><a href="#/signup">' + esc(t("requestAccess")) + '</a></p>' +
      '<p class="hint">' + esc(t("loginWaitingHint")) + '</p>' +
      '</div></section>' +
      '<section class="landing-section"><h2 class="landing-section-title">' + esc(t("land_contactTitle")) + '</h2>' +
      '<div class="landing-foot">' +
      '<p>' + esc(t("aboutAddress")) + '</p>' +
      '<p>' + esc(t("land_contactTimings")) + '</p>' +
      '<p>' + esc(t("land_contactPrincipal")) + '</p>' +
      '<p>' + esc(t("land_contactAdmin")) + '</p>' +
      '<p><span class="nowrap">' + esc(t("footEmail")) + ': <span dir="ltr"><a href="mailto:dareilmcrediteducationsystem@gmail.com" class="nowrap">dareilmcrediteducationsystem@gmail.com</a></span></span></p>' +
      '<p>' + esc(t("land_contactPhone")) + ': <a href="tel:03467969310"><span class="nowrap">0346-7969310</span></a></p>' +
      '</div></section>';
    bindLoginForm();
  }

  /* Public login page. Login errors are shown word for word from the API. */
  function renderLogin(role) {
    var roleHint = role === "admin" ? t("loginAsAdmin") : role === "teacher" ? t("loginAsTeacher") : role === "parent" ? t("loginAsParent") : "";
    viewEl.innerHTML =
      '<div class="grid grid-2">' +
      '<div class="card"><div class="card-head"><h2 class="card-title">' + esc(t("loginTitle")) + '</h2></div>' +
      '<p>' + esc(t("loginSub")) + '</p>' +
      (roleHint ? '<p class="hint">' + esc(roleHint) + '</p>' : '') +
      '<p class="muted">' + esc(t("loginTimings")) + ' <span class="nowrap">0346-7969310</span>.</p>' +
      loginFormHtml() +
      '<p><a href="#/signup">' + esc(t("requestAccess")) + '</a></p>' +
      '<p class="hint">' + esc(t("loginWaitingHint")) + '</p>' +
      '<p><a href="#/">' + esc(t("auth_backHome")) + '</a></p>' +
      '</div>' +
      '<div class="card"><div class="card-head"><h2 class="card-title">' + esc(t("aboutSchool")) + '</h2></div>' +
      '<p>' + esc(t("aboutAddress")) + '</p>' +
      '<p>' + esc(t("aboutProject")) + '</p>' +
      '<p>' + esc(t("aboutClasses")) + '</p>' +
      '<p>' + esc(t("aboutStaff")) + '</p>' +
      '<p><span class="nowrap">' + esc(t("footEmail")) + ': <span dir="ltr"><a href="mailto:dareilmcrediteducationsystem@gmail.com" class="nowrap">dareilmcrediteducationsystem@gmail.com</a></span></span></p>' +
      '<p>' + esc(t("aboutParents")) + '</p>' +
      '</div></div>';
    bindLoginForm();
  }

  /* Request access / sign up. Role decides the extra fields. */
  function renderSignup() {
    viewEl.innerHTML =
      '<div class="card"><div class="card-head"><h2 class="card-title">' + esc(t("requestAccess")) + '</h2></div>' +
      '<p>' + esc(t("signupIntro")) + '</p>' +
      '<div id="signupMsg"></div>' +
      '<form id="signupForm">' +
      '<label for="suName">' + esc(t("signupFullName")) + '</label><input id="suName" required maxlength="100" autocomplete="name">' +
      '<label for="suPhone">' + esc(t("phone")) + '</label><input id="suPhone" type="tel" required autocomplete="tel" inputmode="tel" placeholder="03xx-xxxxxxx">' +
      '<label for="suEmail">' + esc(t("signupEmail")) + '</label><input id="suEmail" type="email" autocomplete="email">' +
      '<p class="hint">' + esc(t("signupEmailHint")) + '</p>' +
      '<label for="suRole">' + esc(t("signupRole")) + '</label><select id="suRole"><option value="teacher">' + esc(t("signupTeacher")) + '</option><option value="parent">' + esc(t("signupParent")) + '</option></select>' +
      '<div id="teacherFields">' +
      '<label for="suClass">' + esc(t("classLabel")) + '</label><select id="suClass">' + classNameOptions() + "</select>" +
      '<label for="suSubject">' + esc(t("subjectLabel")) + '</label><input id="suSubject" maxlength="100" placeholder="' + esc(t("signupSubjectExample")) + '">' +
      '</div>' +
      '<div id="parentFields" class="hidden">' +
      '<label for="suChild">' + esc(t("signupChildName")) + '</label><input id="suChild" maxlength="100">' +
      '<label for="suChildClass">' + esc(t("signupChildClass")) + '</label><select id="suChildClass">' + classNameOptions() + "</select>" +
      '</div>' +
      '<label for="suPassword">' + esc(t("signupChoosePassword")) + '</label>' +
      '<div class="field-row"><input id="suPassword" type="password" required minlength="6" autocomplete="new-password">' +
      '<button type="button" class="btn btn-outline" id="suPwToggle">' + esc(t("show")) + '</button></div>' +
      '<label for="suConfirm">' + esc(t("signupConfirmPassword")) + '</label><div class="field-row"><input id="suConfirm" type="password" required minlength="6" autocomplete="new-password">' +
      '<button type="button" class="btn btn-outline" id="suConfirmToggle">' + esc(t("show")) + '</button></div>' +
      '<p><button class="btn btn-gold" type="submit" id="suBtn">' + esc(t("signupSendRequest")) + '</button></p>' +
      '</form>' +
      '<p>' + esc(t("signupAlreadyApproved")) + ' <a href="#/login">' + esc(t("login")) + '</a></p>' +
      '<p><a href="#/">' + esc(t("auth_backHome")) + '</a></p></div>';
    togglePassword($("#suPwToggle"), $("#suPassword"));
    togglePassword($("#suConfirmToggle"), $("#suConfirm"));
    $("#suRole").addEventListener("change", function () {
      var isTeacher = $("#suRole").value === "teacher";
      $("#teacherFields").classList.toggle("hidden", !isTeacher);
      $("#parentFields").classList.toggle("hidden", isTeacher);
    });
    var suBtn = $("#suBtn");
    /* After a successful request the form is locked until the user edits
       something, so a duplicate submit cannot fail with a raw 409. */
    $("#signupForm").addEventListener("input", function () { suBtn.disabled = false; });
    $("#signupForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = $("#signupMsg");
      var btn = suBtn;
      if (btn.disabled) return;
      if ($("#suPassword").value !== $("#suConfirm").value) { fieldError(msg, new Error(t("signupPasswordsMismatch"))); return; }
      var suPhoneRaw = $("#suPhone").value.trim();
      if (!isPhoneLike(suPhoneRaw)) { fieldError(msg, new Error(t("invalidPhone"))); return; }
      var suPhone = normalizeLoginId(suPhoneRaw);
      var suEmail = $("#suEmail").value.trim();
      if (suEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(suEmail)) { fieldError(msg, new Error(t("invalidEmail"))); return; }
      var role = $("#suRole").value;
      if (role === "teacher" && !$("#suClass").value) { fieldError(msg, new Error(t("classRequired"))); return; }
      if (role === "parent" && !$("#suChild").value.trim()) { fieldError(msg, new Error(t("childNameRequired"))); return; }
      if (role === "parent" && !$("#suChildClass").value) { fieldError(msg, new Error(t("classRequired"))); return; }
      var body = { name: $("#suName").value.trim(), phone: suPhone, password: $("#suPassword").value, role: role };
      if (suEmail) body.email = suEmail;
      if (role === "teacher") { body.className = $("#suClass").value; body.subject = $("#suSubject").value.trim(); }
      else { body.childName = $("#suChild").value.trim(); body.childClass = $("#suChildClass").value; }
      btn.disabled = true; btn.textContent = t("signupSending");
      try {
        await api("/api/request-access", { method: "POST", body: body });
        fieldSuccess(msg, t("signupSent"));
        e.target.reset();
        /* reset() restores the role select to Teacher without firing
           change, so re-sync the teacher/parent field visibility. */
        $("#suRole").dispatchEvent(new Event("change"));
        btn.disabled = true;
      } catch (err) { fieldError(msg, err); btn.disabled = false; }
      finally { btn.textContent = t("signupSendRequest"); }
    });
  }

  /* First run setup. Only shown when GET /api/status says setup is not done. */
  function renderSetup() {
    viewEl.innerHTML =
      '<div class="card"><div class="card-head"><h2 class="card-title">' + esc(t("setupTitle")) + '</h2></div>' +
      '<p>' + esc(t("setupIntro")) + '</p>' +
      '<div id="setupMsg"></div>' +
      '<form id="setupForm">' +
      '<label for="setupName">' + esc(t("setupAdminName")) + '</label><input id="setupName" required placeholder="Ahmad Hassan">' +
      '<label for="setupEmail">' + esc(t("setupAdminEmail")) + '</label><input id="setupEmail" type="email" required autocomplete="username" placeholder="dareilmcrediteducationsystem@gmail.com">' +
      '<label for="setupPhone">' + esc(t("setupAdminPhone")) + '</label><input id="setupPhone" type="tel" placeholder="03467969310">' +
      '<label for="setupPassword">' + esc(t("setupChoosePassword")) + '</label>' +
      '<div class="field-row"><input id="setupPassword" type="password" required minlength="6" autocomplete="new-password">' +
      '<button type="button" class="btn btn-outline" id="setupPwToggle">' + esc(t("show")) + '</button></div>' +
      '<p><button class="btn btn-gold" type="submit" id="setupBtn">' + esc(t("setupCreateAdmin")) + '</button></p>' +
      '</form>' +
      '<p class="hint">' + esc(t("setupHint")) + '</p>' +
      '<p><a href="#/">' + esc(t("auth_backHome")) + '</a></p></div>';
    togglePassword($("#setupPwToggle"), $("#setupPassword"));
    $("#setupForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = $("#setupMsg");
      var btn = $("#setupBtn");
      btn.disabled = true; btn.textContent = t("setupCreating");
      try {
        await api("/api/setup", { method: "POST", body: { name: $("#setupName").value.trim(), email: $("#setupEmail").value.trim(), phone: $("#setupPhone").value.trim(), password: $("#setupPassword").value } });
        fieldSuccess(msg, t("setupCreated"));
        setTimeout(function () { go("#/login"); }, 1200);
      } catch (err) { fieldError(msg, err); }
      finally { btn.disabled = false; btn.textContent = t("setupCreateAdmin"); }
    });
  }


  /* ADMIN DASHBOARD */
  /* Last approve/reject decision, kept so the requests tab can show a
     persistent success message after the re-render, not only a toast. */
  var lastRequestDecision = "";

  async function renderAdmin(tab) {
    function adminTabsDef(pendingCount, unreadTotal) {
      return [
        { id: "overview", label: t("tabOverview") },
        { id: "requests", label: t("tabRequests"), badge: pendingCount || null },
        { id: "users", label: t("tabUsers") },
        { id: "classes", label: t("tabClasses") },
        { id: "students", label: t("tabStudents") },
        { id: "fees", label: t("fees") },
        { id: "admissions", label: t("admissions") },
        { id: "courses", label: t("courses") },
        { id: "preview", label: t("teacherPreview") },
        { id: "staff", label: t("tabStaff") },
        { id: "instructions", label: t("tabInstructions") },
        { id: "timetable", label: t("tabTimetable") },
        { id: "notices", label: t("tabNotices") },
        { id: "messages", label: t("tabMessages"), badge: unreadTotal || null },
        { id: "backup", label: t("tabBackup") }
      ];
    }
    function renderAdminTabs(pendingCount, unreadTotal) {
      var tabsEl = $("#adminTabs");
      if (!tabsEl) return;
      tabsEl.innerHTML = tabsHtml("#/admin", adminTabsDef(pendingCount, unreadTotal), tab);
      bindTabs("/admin");
    }
    /* The tab bar renders at once and stays visible; only the tab body shows
       loading while its data loads. The change password card sits under
       every tab, so the header button always has somewhere to go. */
    var adminTabSubs = { overview: "adm_overviewSub", requests: "adm_requestsSub", users: "adm_usersSub", classes: "adm_classesSub", students: "adm_studentsSub", fees: "adm_feesSub", admissions: "adm_admissionsSub", courses: "adm_coursesSub", preview: "adm_previewSub", staff: "adm_staffSub", instructions: "adm_insSub", timetable: "adm_ttSub", notices: "adm_noticesSub", messages: "adm_msgsSub", backup: "adm_backupSub" };
    viewEl.innerHTML = dashHead(t("adm_dashTitle"), t(adminTabSubs[tab] || "adm_overviewSub")) +
      '<div id="adminTabs" class="tabbar"></div><div id="adminBody">' + loadingHtml() + "</div>" + changePasswordCard();
    bindChangePassword();
    /* A decision banner belongs to the requests tab only; leaving it clears it. */
    if (tab !== "requests") lastRequestDecision = "";
    renderAdminTabs(null, null);
    var body = $("#adminBody");
    /* Badge counts load in the background and only refresh the tab bar. */
    (async function () {
      try {
        var pending = await api("/api/admin/requests?status=pending");
        var unreadTotal = 0;
        try { var th = await api("/api/messages/threads"); unreadTotal = th.unreadTotal || 0; } catch (e) { unreadTotal = 0; }
        renderAdminTabs((pending.requests || []).length, unreadTotal);
      } catch (e) { /* Tabs stay visible without badges. */ }
    })();
    try {
      if (tab === "overview") await adminOverview(body);
      else if (tab === "requests") await adminRequests(body);
      else if (tab === "users") await adminUsers(body);
      else if (tab === "classes") await adminClasses(body);
      else if (tab === "students") await adminStudents(body);
      else if (tab === "fees") await adminFees(body);
      else if (tab === "admissions") await adminAdmissions(body);
      else if (tab === "courses") await adminCourses(body);
      else if (tab === "preview") await adminTeacherPreview(body);
      else if (tab === "staff") await adminStaff(body);
      else if (tab === "instructions") await adminInstructions(body);
      else if (tab === "timetable") await adminTimetable(body);
      else if (tab === "notices") await adminNotices(body);
      else if (tab === "messages") await adminMessages(body);
      else if (tab === "backup") await adminBackup(body);
      else await adminOverview(body);
    } catch (e) {
      body.innerHTML = '<div class="card"><div class="card-body"><div class="error">' + esc(e.message) + "</div></div></div>";
    }
  }

  async function adminOverview(body) {
    var data = null;
    try { data = await api("/api/admin/overview"); } catch (e) { data = null; }
    if (!data) return adminOverviewFallback(body);
    var totals = data.totals || {};
    var today = data.today || { classes: [], overall: {} };
    var ov = today.overall || {};
    var pending = totals.pendingRequests || 0;
    body.innerHTML =
      '<div class="section-head"><h3 class="card-title">' + esc(t("adm_overviewTitle")) + '</h3><p class="card-sub">' + esc(t("adm_overviewSub")) + '</p></div>' +
      '<div class="stat-grid">' +
      '<div class="stat-card"><span class="stat-num">' + (totals.students || 0) + '</span><span class="stat-label">' + esc(t("totalStudents")) + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + (totals.teachers || 0) + '</span><span class="stat-label">' + esc(t("totalTeachers")) + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + (totals.parents || 0) + '</span><span class="stat-label">' + esc(t("totalParents")) + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + pending + '</span><span class="stat-label">' + esc(t("pendingRequests")) + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + (ov.present || 0) + " / " + (ov.students || 0) + '</span><span class="stat-label">' + esc(t("presentToday")) + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + (ov.notMarked || 0) + '</span><span class="stat-label">' + esc(t("notMarkedToday")) + '</span></div></div>' +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("todayAttendanceTitle")) + ", " + fmtDate(today.date || "") + '</h3></div><div class="card-body">' +
      ((today.classes || []).length ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t("classLabel")) + '</th><th>' + esc(t("attPresent")) + '</th><th>' + esc(t("attAbsent")) + '</th><th>' + esc(t("attLate")) + '</th><th>' + esc(t("attLeave")) + '</th><th>' + esc(t("notMarked")) + '</th><th>' + esc(t("totalStudents")) + '</th></tr></thead><tbody>' +
        (today.classes || []).map(function (c) {
          return "<tr><td>" + esc(c.className || c.class_name || "") + "</td><td>" + (c.present || 0) + "</td><td>" + (c.absent || 0) + "</td><td>" + (c.late || 0) + "</td><td>" + (c.leave || 0) + "</td><td>" + (c.notMarked || 0) + "</td><td>" + (c.students || 0) + "</td></tr>";
        }).join("") + "</tbody></table></div>"
        : '<div class="empty-state"><strong>' + esc(t("noClassesYet")) + '</strong><p>' + esc(t("adm_noClassesSub")) + "</p></div>") + "</div></div>";
  }
  /* Fallback for the overview, used only if the new overview endpoint is not live yet. */
  async function adminOverviewFallback(body) {
    var reqs = await api("/api/admin/requests");
    var users = await api("/api/admin/users");
    var classes = await api("/api/classes");
    var students = await api("/api/students");
    var pending = (reqs.requests || []).filter(function (r) { return r.status === "pending"; }).length;
    var teachers = (users.users || []).filter(function (u) { return u.role === "teacher" && u.status === "active"; }).length;
    var parents = (users.users || []).filter(function (u) { return u.role === "parent" && u.status === "active"; }).length;
    body.innerHTML =
      '<div class="section-head"><h3 class="card-title">' + esc(t("adm_overviewTitle")) + '</h3><p class="card-sub">' + esc(t("adm_overviewSub")) + '</p></div>' +
      '<div class="stat-grid">' +
      '<div class="stat-card"><span class="stat-num">' + pending + '</span><span class="stat-label">' + esc(t("adm_pendingReq")) + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + teachers + '</span><span class="stat-label">' + esc(t("adm_activeTeachers")) + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + parents + '</span><span class="stat-label">' + esc(t("adm_activeParents")) + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + (classes.classes || []).length + '</span><span class="stat-label">' + esc(t("adm_classesTitle")) + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + (students.students || []).length + '</span><span class="stat-label">' + esc(t("adm_studentsTitle")) + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + (users.users || []).length + '</span><span class="stat-label">' + esc(t("adm_totalUsers")) + '</span></div></div>';
  }

  async function adminRequests(body) {
    var classes = await api("/api/classes");
    var students = await api("/api/students");
    var data = await api("/api/admin/requests");
    var list = data.requests || [];
    if (!list.length) { body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_requestsTitle")) + '</h3><p class="card-sub">' + esc(t("adm_requestsSub")) + '</p></div><div class="card-body">' + (lastRequestDecision ? '<div class="success">' + esc(lastRequestDecision) + "</div>" : "") + '<div class="empty-state"><strong>' + esc(t("adm_requestsEmpty")) + '</strong><p>' + esc(t("adm_requestsEmptySub")) + "</p></div></div></div>"; return; }
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_requestsTitle")) + '</h3><p class="card-sub">' + esc(t("adm_requestsSub")) + '</p></div><div class="card-body">' + (lastRequestDecision ? '<div class="success">' + esc(lastRequestDecision) + "</div>" : "") + '<div id="reqMsg"></div>' +
      list.map(function (r) {
        var detail = r.role === "teacher"
          ? esc(t("roleTeacher")) + ", " + esc(t("classLabel")) + " " + esc(r.className || "") + (r.subject ? ", " + esc(t("subjectLabel")) + " " + esc(r.subject) : "")
          : esc(t("roleParent")) + ", " + esc(t("childLabel")) + " " + esc(r.childName || "") + ", " + esc(t("classLabel")) + " " + esc(r.childClass || "");
        var approveBox = "";
        if (r.status === "pending") {
          if (r.role === "teacher") {
            approveBox = '<div class="form-grid"><label>' + esc(t("adm_assignClass")) + '</label><select id="approveClass-' + r.id + '">' + classOptions(null, classes.classes) + "</select></div>" +
              '<p><button class="btn btn-gold btn-small" data-approve-teacher="' + r.id + '">' + esc(t("adm_approve")) + '</button> ' +
              '<button class="btn btn-danger btn-small" data-reject="' + r.id + '">' + esc(t("adm_reject")) + "</button></p>";
          } else {
            approveBox = '<div class="form-grid"><label>' + esc(t("adm_pickChild")) + '</label><select id="approveStudent-' + r.id + '"><option value="">' + esc(t("adm_pickStudentCreate")) + '</option>' +
              (students.students || []).map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + " (" + esc(s.class_name || "") + ")</option>"; }).join("") + "</select>" +
              '<label>' + esc(t("adm_createHere")) + '</label><input id="approveNewName-' + r.id + '" placeholder="' + esc(t("adm_newNamePh", { name: r.childName || "" })) + '">' +
              '<label>' + esc(t("adm_newStuClass")) + '</label><select id="approveNewClass-' + r.id + '">' + classOptions(null, classes.classes) + "</select></div>" +
              '<p><button class="btn btn-gold btn-small" data-approve-parent="' + r.id + '">' + esc(t("adm_approve")) + '</button> ' +
              '<button class="btn btn-danger btn-small" data-reject="' + r.id + '">' + esc(t("adm_reject")) + "</button></p>";
          }
        }
        var statusLabel = r.status === "pending" ? t("adm_pending") : r.status === "approved" ? t("adm_approved") : t("adm_rejected");
        return '<div class="list-row"><div><strong>' + esc(r.name) + '</strong> <span class="pill ' + (r.status === "pending" ? "pill-gold" : r.status === "approved" ? "pill-green" : "pill-red") + '">' + esc(statusLabel) + "</span><br>" +
          '<span class="muted">' + '<span class="nowrap">' + esc(r.phone) + '</span>' + " | " + detail + " | " + fmtDateTime(r.created_at) + "</span><br>" + approveBox + "</div></div>";
      }).join("") + "</div></div>";
    body.querySelectorAll("[data-reject]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (btn.disabled) return;
        if (!confirmAction(t("confirmRejectRequest"))) return;
        btn.disabled = true;
        try { await api("/api/admin/requests/" + btn.getAttribute("data-reject") + "/reject", { method: "POST" }); lastRequestDecision = t("requestDecisionRejected"); toast(t("requestRejected")); renderAdmin("requests"); }
        catch (e) { fieldError($("#reqMsg"), e); btn.disabled = false; }
      });
    });
    body.querySelectorAll("[data-approve-teacher]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (btn.disabled) return;
        var id = btn.getAttribute("data-approve-teacher");
        var classId = $("#approveClass-" + id).value;
        if (!classId) { fieldError($("#reqMsg"), new Error(t("tch_pickClassFirst"))); return; }
        btn.disabled = true;
        try { await api("/api/admin/requests/" + id + "/approve", { method: "POST", body: { classId: Number(classId) } }); lastRequestDecision = t("requestDecisionApprovedTeacher"); toast(t("requestDecisionApprovedTeacher")); renderAdmin("requests"); }
        catch (e) { fieldError($("#reqMsg"), e); btn.disabled = false; }
      });
    });
    body.querySelectorAll("[data-approve-parent]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (btn.disabled) return;
        var id = btn.getAttribute("data-approve-parent");
        var studentId = $("#approveStudent-" + id).value;
        var newName = $("#approveNewName-" + id).value.trim();
        var newClassId = $("#approveNewClass-" + id).value;
        if (studentId && newName) { fieldError($("#reqMsg"), new Error(t("pickOneStudentOrNew"))); return; }
        var payload = {};
        if (studentId) payload.studentId = Number(studentId);
        else if (newName && newClassId) { payload.newStudentName = newName; payload.newStudentClassId = Number(newClassId); }
        else { fieldError($("#reqMsg"), new Error(t("pickStudentOrNew"))); return; }
        btn.disabled = true;
        try { await api("/api/admin/requests/" + id + "/approve", { method: "POST", body: payload }); lastRequestDecision = t("requestDecisionApprovedParent"); toast(t("parentApproved")); renderAdmin("requests"); }
        catch (e) { fieldError($("#reqMsg"), e); btn.disabled = false; }
      });
    });
  }

  async function adminUsers(body) {
    var data = await api("/api/admin/users");
    var classes = await api("/api/classes");
    var students = await api("/api/students");
    var me = getUser();
    var list = data.users || [];
    var teachers = list.filter(function (u) { return u.role === "teacher"; });
    var parents = list.filter(function (u) { return u.role === "parent"; });
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_usersTitle")) + '</h3><p class="card-sub">' + esc(t("adm_usersSub")) + '</p></div><div class="card-body"><p class="hint">' + esc(t("adm_deactivateHint")) + '</p><div id="userMsg"></div><div id="resetPwBox"></div><div id="editEmailBox"></div>' +
      '<div class="grid-2"><div><h3 class="card-title">' + esc(t("adm_assignTitle")) + '</h3><form id="assignForm"><div class="form-grid"><label for="assignTeacher">' + esc(t("teacherLabel")) + '</label><select id="assignTeacher">' + teachers.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + '</select><label for="assignClass">' + esc(t("classLabel")) + '</label><select id="assignClass">' + classOptions(null, classes.classes) + '</select></div><p><button class="btn btn-gold" type="submit">' + esc(t("adm_assignTeacher")) + '</button></p></form></div>' +
      '<div><h3 class="card-title">' + esc(t("adm_linkTitle")) + '</h3><form id="linkForm"><div class="form-grid"><label for="linkParent">' + esc(t("roleParent")) + '</label><select id="linkParent">' + parents.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + '</select><label for="linkStudent">' + esc(t("thStudent")) + '</label><select id="linkStudent">' + (students.students || []).map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + " (" + esc(s.class_name || "") + ")</option>"; }).join("") + '</select></div><p><button class="btn btn-gold" type="submit">' + esc(t("adm_linkParent")) + '</button></p></form></div></div>' +
      '<label for="userRoleFilter">' + esc(t("filterRole")) + '</label><select id="userRoleFilter"><option value="">' + esc(t("allRoles")) + '</option><option value="admin">' + esc(t("roleAdmin")) + '</option><option value="teacher">' + esc(t("roleTeacher")) + '</option><option value="parent">' + esc(t("roleParent")) + '</option></select>' +
      searchBoxHtml("userSearch", "searchUsers") +
      '<div id="userList">' + userRows(list, me) + "</div></div></div>";
    $("#assignForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var teacherId = Number($("#assignTeacher").value);
      var classId = Number($("#assignClass").value);
      if (!teacherId || !classId) { fieldError($("#userMsg"), new Error(t("pickTeacherClass"))); return; }
      try { await api("/api/admin/assign-teacher", { method: "POST", body: { teacherId: teacherId, classId: classId } }); toast(t("teacherAssigned")); renderAdmin("users"); }
      catch (err) { fieldError($("#userMsg"), err); }
    });
    $("#linkForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var parentId = Number($("#linkParent").value);
      var studentId = Number($("#linkStudent").value);
      if (!parentId || !studentId) { fieldError($("#userMsg"), new Error(t("pickParentStudent"))); return; }
      try { await api("/api/admin/link-parent", { method: "POST", body: { parentId: parentId, studentId: studentId } }); toast(t("parentLinked")); renderAdmin("users"); }
      catch (err) { fieldError($("#userMsg"), err); }
    });
    $("#userRoleFilter").addEventListener("change", async function (e) {
      var role = e.target.value;
      try {
        var d = await api("/api/admin/users" + (role ? "?role=" + role : ""));
        $("#userList").innerHTML = userRows(d.users || [], me);
        applyListSearch($("#userSearch"), $("#userList"));
        bindUserButtons();
      } catch (err) { fieldError($("#userMsg"), err); }
    });
    attachListSearch($("#userSearch"), $("#userList"));
    bindUserButtons();
    function bindUserButtons() {
      body.querySelectorAll("[data-deactivate]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          if (!confirmAction(t("confirmDeactivate"))) return;
          try { await api("/api/admin/users/" + btn.getAttribute("data-deactivate") + "/deactivate", { method: "POST" }); toast(t("accountDeactivated")); renderAdmin("users"); }
          catch (e) { fieldError($("#userMsg"), e); }
        });
      });
      body.querySelectorAll("[data-reactivate]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          try { await api("/api/admin/users/" + btn.getAttribute("data-reactivate") + "/reactivate", { method: "POST" }); toast(t("accountReactivated")); renderAdmin("users"); }
          catch (e) { fieldError($("#userMsg"), e); }
        });
      });
      /* Admin reset password: opens a small form above the user list. The
         confirm dialog states the new password takes effect at once, so
         the admin can tell the person right away. Admin only, enforced
         by the server. */
      body.querySelectorAll("[data-reset-pw]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-reset-pw");
          var name = btn.getAttribute("data-reset-name") || "";
          var box = $("#resetPwBox");
          if (!box) return;
          box.innerHTML = '<div class="card"><h3>' + esc(t("admResetPwTitle", { name: name })) + '</h3><div id="resetPwMsg"></div>' +
            '<form id="resetPwForm"><label for="resetPwNew">' + esc(t("changePwNew")) + '</label><div class="field-row"><input id="resetPwNew" type="password" required minlength="6" autocomplete="new-password"><button type="button" class="btn btn-outline" id="resetPwNewToggle">' + esc(t("show")) + '</button></div>' +
            '<label for="resetPwConfirm">' + esc(t("changePwConfirm")) + '</label><div class="field-row"><input id="resetPwConfirm" type="password" required minlength="6" autocomplete="new-password"><button type="button" class="btn btn-outline" id="resetPwConfirmToggle">' + esc(t("show")) + '</button></div>' +
            '<p><button class="btn btn-gold" type="submit">' + esc(t("admResetPw")) + '</button> <button class="btn btn-outline" type="button" id="resetPwCancel">' + esc(t("feeCancel")) + '</button></p></form></div>';
          box.scrollIntoView({ behavior: "smooth", block: "nearest" });
          togglePassword($("#resetPwNewToggle"), $("#resetPwNew"));
          togglePassword($("#resetPwConfirmToggle"), $("#resetPwConfirm"));
          $("#resetPwCancel").addEventListener("click", function () { box.innerHTML = ""; });
          $("#resetPwForm").addEventListener("submit", async function (e) {
            e.preventDefault();
            var msg = $("#resetPwMsg");
            var npw = $("#resetPwNew").value;
            if (npw.length < 6) { fieldError(msg, new Error(t("fpPwTooShort"))); return; }
            if (npw !== $("#resetPwConfirm").value) { fieldError(msg, new Error(t("pwMismatch"))); return; }
            if (!confirmAction(t("admResetPwConfirm", { name: name }))) return;
            try {
              await api("/api/admin/users/" + id + "/reset-password", { method: "POST", body: { newPassword: npw } });
              fieldSuccess(msg, t("admResetPwDone", { name: name }));
              $("#resetPwForm").reset();
            } catch (err) { fieldError(msg, err); }
          });
        });
      });
      /* Admin edit email: opens a small form above the user list, reusing
         the reset password form pattern. The email input is prefilled
         with the saved email; saving it empty clears the email. The
         server validates the format and checks conflicts, and its real
         message is shown on error. Admin only, enforced by the server. */
      body.querySelectorAll("[data-edit-email]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-edit-email");
          var name = btn.getAttribute("data-edit-name") || "";
          var currentEmail = btn.getAttribute("data-edit-email-val") || "";
          var box = $("#editEmailBox");
          if (!box) return;
          box.innerHTML = '<div class="card"><h3>' + esc(t("admEditEmailTitle", { name: name })) + '</h3><p class="hint">' + esc(t("admEditEmailHint")) + '</p><div id="editEmailMsg"></div>' +
            '<form id="editEmailForm"><label for="editEmailInput">' + esc(t("emailLabel")) + '</label><input id="editEmailInput" type="email" autocomplete="email" value="' + esc(currentEmail) + '">' +
            '<p><button class="btn btn-gold" type="submit">' + esc(t("adm_save")) + '</button> <button class="btn btn-outline" type="button" id="editEmailCancel">' + esc(t("feeCancel")) + '</button></p></form></div>';
          box.scrollIntoView({ behavior: "smooth", block: "nearest" });
          $("#editEmailCancel").addEventListener("click", function () { box.innerHTML = ""; });
          $("#editEmailForm").addEventListener("submit", async function (e) {
            e.preventDefault();
            var msg = $("#editEmailMsg");
            var email = $("#editEmailInput").value.trim();
            if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fieldError(msg, new Error(t("invalidEmail"))); return; }
            try {
              await api("/api/admin/users/" + id, { method: "PUT", body: { email: email } });
              toast(t("admEditEmailSaved", { name: name }));
              renderAdmin("users");
            } catch (err) { fieldError(msg, err); }
          });
        });
      });
    }
  }
  function userRows(list, me) {
    if (!list.length) return '<div class="empty-state"><strong>' + esc(t("adm_usersEmpty")) + '</strong><p>' + esc(t("adm_usersEmptySub")) + "</p></div>";
    return list.map(function (u) {
      var canToggle = !(me && u.id === me.id);
      var links = u.role === "teacher" && u.classes && u.classes.length
        ? '<br><span class="muted">' + esc(t("adm_classesLabel")) + ": " + esc(u.classes.join(", ")) + "</span>"
        : u.role === "parent" && u.children && u.children.length
          ? '<br><span class="muted">' + esc(t("adm_childrenLabel")) + ": " + esc(u.children.join(", ")) + "</span>"
          : "";
      var btn = u.status === "active"
        ? '<button class="btn btn-danger btn-small" data-deactivate="' + u.id + '"' + (canToggle ? "" : " disabled") + '>' + esc(t("adm_deactivate")) + "</button>"
        : '<button class="btn btn-small" data-reactivate="' + u.id + '">' + esc(t("adm_reactivate")) + "</button>";
      var resetBtn = '<button class="btn btn-outline btn-small" data-reset-pw="' + u.id + '" data-reset-name="' + esc(u.name) + '">' + esc(t("admResetPw")) + "</button>";
      var editEmailBtn = '<button class="btn btn-outline btn-small" data-edit-email="' + u.id + '" data-edit-name="' + esc(u.name) + '" data-edit-email-val="' + esc(u.email || "") + '">' + esc(t("admEditEmail")) + "</button>";
      return '<div class="list-row"><div><strong>' + esc(u.name) + '</strong> <span class="pill ' + (u.status === "active" ? "pill-green" : "pill-grey") + '">' + esc(u.status === "active" ? t("adm_active") : t("adm_inactive")) + "</span><br>" +
        '<span class="muted">' + esc(roleLabel(u.role)) + " | " + '<span class="nowrap">' + esc(u.phone) + '</span>' + (u.email ? " | " + esc(u.email) : "") + " | " + esc(t("sinceWord")) + " " + fmtDateTime(u.created_at) + (canToggle ? "" : " | " + esc(t("thisIsYou"))) + "</span>" + links + "</div>" +
        '<div class="actions">' + editEmailBtn + " " + resetBtn + " " + btn + "</div></div>";
    }).join("");
  }

  async function adminClasses(body) {
    var data = await api("/api/classes");
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_classesTitle")) + '</h3><p class="card-sub">' + esc(t("adm_classesSub")) + '</p></div><div class="card-body"><div id="classMsg"></div>' +
      '<form id="addClassForm"><label for="newClassName">' + esc(t("addClassLabel")) + '</label><div class="field-row"><input id="newClassName" required placeholder="' + esc(t("classExample")) + '"><button class="btn btn-gold" type="submit">' + esc(t("adm_addClass")) + '</button></div></form>' +
      '<div id="classList">' + (data.classes || []).map(function (c) {
        return '<div class="list-row"><div><strong>' + esc(c.name) + '</strong><div class="rename-row">' +
          '<input data-rename="' + c.id + '" value="' + esc(c.name) + '" aria-label="' + esc(t("renameLabel")) + " " + esc(c.name) + '">' +
          '<button class="btn btn-small" data-rename-btn="' + c.id + '">' + esc(t("adm_rename")) + "</button>" +
          '<button class="btn btn-danger btn-small" data-del-class="' + c.id + '">' + esc(t("deleteLabel")) + '</button></div></div></div>';
      }).join("") + ((data.classes || []).length ? "" : '<div class="empty-state"><strong>' + esc(t("adm_classesEmpty")) + '</strong><p>' + esc(t("adm_classesEmptySub")) + "</p></div>") + "</div>" +
      '<p class="hint">' + esc(t("classDeleteHint")) + '</p></div></div>';
    $("#addClassForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var newClassName = $("#newClassName").value.trim();
      if (!newClassName) { fieldError($("#classMsg"), new Error(t("nameRequired"))); return; }
      if ((data.classes || []).some(function (c) { return c.name.toLowerCase() === newClassName.toLowerCase(); })) { fieldError($("#classMsg"), new Error(t("alreadyExists"))); return; }
      try { await api("/api/classes", { method: "POST", body: { name: newClassName } }); toast(t("classAdded")); renderAdmin("classes"); }
      catch (err) { fieldError($("#classMsg"), err); }
    });
    body.querySelectorAll("[data-rename-btn]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var id = btn.getAttribute("data-rename-btn");
        var name = $('input[data-rename="' + id + '"]').value.trim();
        if (!name) { fieldError($("#classMsg"), new Error(t("nameRequired"))); return; }
        try { await api("/api/classes/" + id, { method: "PUT", body: { name: name } }); toast(t("classRenamed")); renderAdmin("classes"); }
        catch (e) { fieldError($("#classMsg"), e); }
      });
    });
    body.querySelectorAll("[data-del-class]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("confirmDeleteClass"))) return;
        try { await api("/api/classes/" + btn.getAttribute("data-del-class"), { method: "DELETE" }); toast(t("classDeleted")); renderAdmin("classes"); }
        catch (e) { fieldError($("#classMsg"), e); }
      });
    });
  }

  async function adminStudents(body) {
    var classes = await api("/api/classes");
    var data = await api("/api/students");
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_studentsTitle")) + '</h3><p class="card-sub">' + esc(t("adm_studentsSub")) + '</p></div><div class="card-body"><div id="stuMsg"></div>' +
      '<form id="addStudentForm"><label for="newStuName">' + esc(t("addStudentLabel")) + '</label><div class="field-row"><input id="newStuName" required placeholder="' + esc(t("studentNamePh")) + '"><select id="newStuClass">' + classOptions(null, classes.classes) + '</select><button class="btn btn-gold" type="submit">' + esc(t("adm_addStudent")) + '</button></div></form>' +
      '<label for="stuClassFilter">' + esc(t("filterByClass")) + '</label><select id="stuClassFilter"><option value="">' + esc(t("allClasses")) + '</option>' + (classes.classes || []).map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + "</option>"; }).join("") + "</select>" +
      searchBoxHtml("stuSearch", "searchStudents") +
      '<div id="stuList">' + studentRows(data.students || [], classes.classes) + "</div></div></div>";
    $("#addStudentForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var classId = $("#newStuClass").value;
      if (!classId) { fieldError($("#stuMsg"), new Error(t("tch_pickClassFirst"))); return; }
      var newStuName = $("#newStuName").value.trim();
      if (!newStuName) { fieldError($("#stuMsg"), new Error(t("nameRequired"))); return; }
      if ((data.students || []).some(function (s) { return String(s.class_id) === String(classId) && s.name.toLowerCase() === newStuName.toLowerCase(); })) { fieldError($("#stuMsg"), new Error(t("alreadyExists"))); return; }
      try { await api("/api/students", { method: "POST", body: { name: newStuName, classId: Number(classId) } }); toast(t("studentAdded")); renderAdmin("students"); }
      catch (err) { fieldError($("#stuMsg"), err); }
    });
    $("#stuClassFilter").addEventListener("change", async function (e) {
      try {
        var d = await api("/api/students" + (e.target.value ? "?classId=" + e.target.value : ""));
        $("#stuList").innerHTML = studentRows(d.students || [], classes.classes);
        applyListSearch($("#stuSearch"), $("#stuList"));
        bindStudentButtons();
      } catch (err) { fieldError($("#stuMsg"), err); }
    });
    attachListSearch($("#stuSearch"), $("#stuList"));
    bindStudentButtons();
    function bindStudentButtons() {
      body.querySelectorAll("[data-save-stu]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          var id = btn.getAttribute("data-save-stu");
          var name = $('input[data-stu-name="' + id + '"]').value.trim();
          if (!name) { fieldError($("#stuMsg"), new Error(t("nameRequired"))); return; }
          var classId = $('select[data-stu-class="' + id + '"]').value;
          try { await api("/api/students/" + id, { method: "PUT", body: { name: name, classId: Number(classId) } }); toast(t("studentUpdated")); renderAdmin("students"); }
          catch (e) { fieldError($("#stuMsg"), e); }
        });
      });
      body.querySelectorAll("[data-del-stu]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          if (!confirmAction(t("confirmDeleteStudent"))) return;
          try { await api("/api/students/" + btn.getAttribute("data-del-stu"), { method: "DELETE" }); toast(t("studentDeleted")); renderAdmin("students"); }
          catch (e) { fieldError($("#stuMsg"), e); }
        });
      });
    }
  }
  function studentRows(list, classes) {
    if (!list.length) return '<div class="empty-state"><strong>' + esc(t("adm_studentsEmpty")) + '</strong><p>' + esc(t("adm_studentsEmptySub")) + "</p></div>";
    return list.map(function (s) {
      return '<div class="list-row"><div><input data-stu-name="' + s.id + '" value="' + esc(s.name) + '" aria-label="' + esc(t("studentNamePh")) + '">' +
        '<select data-stu-class="' + s.id + '" aria-label="' + esc(t("classLabel")) + '">' + classOptions(s.class_id, classes) + "</select></div>" +
        '<div class="actions"><button class="btn btn-small" data-save-stu="' + s.id + '">' + esc(t("adm_save")) + "</button>" +
        '<button class="btn btn-danger btn-small" data-del-stu="' + s.id + '">' + esc(t("deleteLabel")) + '</button></div></div>';
    }).join("");
  }

  async function adminStaff(body) {
    var month = monthStr();
    var teachers = await api("/api/admin/users?role=teacher");
    var data = await api("/api/staff-attendance?month=" + month);
    var rows = data.staffAttendance || [];
    var report = null;
    try { report = await api("/api/admin/staff-report?month=" + month); } catch (e) { report = null; }
    var currentReport = report;
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_staffTitle")) + '</h3><p class="card-sub">' + esc(t("adm_staffSub")) + '</p></div><div class="card-body"><p class="hint">' + esc(t("staffHint")) + '</p><div id="staffMsg"></div>' +
      '<form id="staffForm"><div class="form-grid"><label for="staffTeacher">' + esc(t("teacherLabel")) + '</label><select id="staffTeacher">' + (teachers.users || []).map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + "</select>" +
      '<label for="staffDate">' + esc(t("dateLabel")) + '</label><input id="staffDate" type="date" value="' + todayStr() + '">' +
      '<label for="staffStatus">' + esc(t("statusLabel")) + '</label><select id="staffStatus">' + statusOptions("Present") + "</select></div>" +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("adm_markStaff")) + '</button></p></form></div></div>' +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("staffReport")) + ', ' + esc(month) + '</h3></div><div class="card-body">' +
      '<label for="staffMonth">' + esc(t("monthLabel")) + '</label><input id="staffMonth" type="month" value="' + month + '">' +
      '<p><button class="btn btn-outline" type="button" id="staffCsvBtn">' + esc(t("exportCsv")) + '</button></p>' +
      '<div id="staffReport">' + staffReportHtml(report) + "</div></div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("absentToday")) + ', ' + esc(todayStr()) + '</h3></div><div class="card-body"><div id="absentTodayBox">' + absentTodayHtml(report) + "</div></div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("staffMarksAll")) + ", " + esc(month) + '</h3></div><div class="card-body"><div id="staffRowsBox">' + staffRows(rows, true) + "</div></div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_dayTitle")) + '</h3><p class="card-sub">' + esc(t("adm_daySub")) + '</p></div><div class="card-body">' +
      '<div class="field-row"><select id="dayTeacher">' + (teachers.users || []).map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + '</select>' +
      '<input id="dayDate" type="date" value="' + todayStr() + '"><button class="btn btn-gold" type="button" id="dayBtn">' + esc(t("adm_viewDay")) + '</button></div>' +
      '<div id="dayResult"></div></div></div>';
    $("#staffForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var staffBtn = e.target.querySelector('[type="submit"]');
      if (staffBtn.disabled) return;
      staffBtn.disabled = true;
      try { await api("/api/staff-attendance", { method: "POST", body: { teacherId: Number($("#staffTeacher").value), date: $("#staffDate").value, status: $("#staffStatus").value } }); toast(t("staffAttendanceMarked")); renderAdmin("staff"); }
      catch (err) { fieldError($("#staffMsg"), err); staffBtn.disabled = false; }
    });
    bindAdminDeletes(body, function () { renderAdmin("staff"); });
    $("#staffCsvBtn").addEventListener("click", function () {
      if (!currentReport) { toast(t("reportNotAvailable")); return; }
      downloadBlob(new Blob([staffReportCsv(currentReport)], { type: "text/csv" }), "dar-e-ilm-staff-report-" + (currentReport.month || monthStr()) + ".csv");
      toast(t("staffReportDownloaded"));
    });
    async function loadStaffMonth(m) {
      try {
        var d = await api("/api/staff-attendance?month=" + m);
        $("#staffRowsBox").innerHTML = staffRows(d.staffAttendance || [], true);
        bindAdminDeletes($("#staffRowsBox"), function () { renderAdmin("staff"); });
      } catch (e) { $("#staffRowsBox").innerHTML = '<div class="error" role="alert">' + esc(humanError(e.message)) + "</div>"; }
      try {
        currentReport = await api("/api/admin/staff-report?month=" + m);
        $("#staffReport").innerHTML = staffReportHtml(currentReport);
        $("#absentTodayBox").innerHTML = absentTodayHtml(currentReport);
      } catch (e) {
        currentReport = null;
        $("#staffReport").innerHTML = "<p>" + esc(t("reportNotAvailable")) + "</p>";
        $("#absentTodayBox").innerHTML = "<p>" + esc(t("reportNotAvailable")) + "</p>";
      }
    }
    $("#staffMonth").addEventListener("change", function (e) { loadStaffMonth(e.target.value); });
    $("#dayBtn").addEventListener("click", async function () {
      var tid = $("#dayTeacher").value, date = $("#dayDate").value;
      try {
        var d = await api("/api/staff-attendance/teacher/" + tid + "/day/" + date);
        $("#dayResult").innerHTML = d.record
          ? '<p><strong>' + esc(d.record.teacher_name || "") + '</strong> ' + esc(fmtDate(date)) + ': <span class="status-' + esc(d.record.status) + '">' + esc(attLabel(d.record.status)) + "</span></p>"
          : '<div class="empty-state"><strong>' + esc(t("adm_noDayRecord")) + "</strong></div>";
      } catch (e) { $("#dayResult").innerHTML = '<div class="error" role="alert">' + esc(humanError(e.message)) + "</div>"; }
    });
  }
  function staffRows(rows, canDelete) {
    if (!rows.length) return '<div class="empty-state"><strong>' + esc(t("adm_staffEmpty")) + '</strong><p>' + esc(t("adm_staffEmptySub")) + "</p></div>";
    return '<div class="table-wrap"><table><thead><tr><th>' + esc(t("teacherLabel")) + '</th><th>' + esc(t("dateLabel")) + '</th><th>' + esc(t("statusLabel")) + '</th><th>' + esc(t("thMarked")) + '</th>' + (canDelete ? "<th></th>" : "") + '</tr></thead><tbody>' +
      rows.map(function (r) { return "<tr><td>" + esc(r.teacher_name) + "</td><td>" + fmtDate(r.date) + '</td><td><span class="status-' + esc(r.status) + '">' + esc(attLabel(r.status)) + "</span></td><td>" + markedLineHtml(r) + "</td>" + (canDelete ? '<td><button class="btn btn-danger btn-small" data-del-staff-att="' + r.id + '">' + esc(t("deleteLabel")) + "</button></td>" : "") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  /* Monthly staff report table, from GET /api/admin/staff-report. */
  function staffReportHtml(report) {
    if (!report) return '<div class="empty-state"><strong>' + esc(t("reportNotAvailable")) + "</strong></div>";
    var list = report.teachers || [];
    if (!list.length) return '<div class="empty-state"><strong>' + esc(t("noTeachersYet")) + "</strong></div>";
    return '<div class="table-wrap"><table><thead><tr><th>' + esc(t("teacherLabel")) + '</th><th>' + esc(t("attPresent")) + '</th><th>' + esc(t("attAbsent")) + '</th><th>' + esc(t("attLate")) + '</th><th>' + esc(t("attLeave")) + '</th><th>' + esc(t("daysMarked")) + '</th><th>' + esc(t("attendanceThisMonth")) + '</th></tr></thead><tbody>' +
      list.map(function (r) {
        var pct = (r.percent === null || r.percent === undefined) ? esc(t("noAttendanceYet")) : esc(r.percent) + "%";
        return "<tr><td>" + esc(r.name || "") + "<br><span class='muted'>" + '<span class="nowrap">' + esc(r.phone || "") + '</span>' + "</span></td><td>" + (r.present || 0) + "</td><td>" + (r.absent || 0) + "</td><td>" + (r.late || 0) + "</td><td>" + (r.leave || 0) + "</td><td>" + (r.daysMarked || r.days_marked || r.total || 0) + "</td><td><strong>" + pct + "</strong></td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  /* Teachers with no staff attendance marked today, plus those marked Absent today. */
  function absentTodayHtml(report) {
    if (!report) return '<div class="empty-state"><strong>' + esc(t("reportNotAvailable")) + "</strong></div>";
    var list = report.absentToday || [];
    if (!list.length) return '<div class="empty-state"><strong>' + esc(t("allMarkedToday")) + "</strong></div>";
    return list.map(function (r) {
      var reason = r.reason === "absent" ? t("markedAbsentReason") : t("notMarkedReason");
      return '<div class="list-row"><div><strong>' + esc(r.name || "") + '</strong><br><span class="muted">' + '<span class="nowrap">' + esc(r.phone || "") + '</span>' + "</span></div>" +
        '<div class="actions"><span class="pill ' + (r.reason === "absent" ? "pill-red" : "pill-amber") + '">' + esc(reason) + "</span></div></div>";
    }).join("");
  }
  /* CSV for the monthly staff report, built in the browser from the report JSON. */
  function staffReportCsv(report) {
    var lines = [["Teacher", "Phone", "Status", "Present", "Absent", "Late", "Leave", "Days marked", "Attendance %"].map(csvCell).join(",")];
    (report.teachers || []).forEach(function (r) {
      lines.push([r.name, r.phone, r.status, r.present || 0, r.absent || 0, r.late || 0, r.leave || 0, r.daysMarked || r.days_marked || r.total || 0, (r.percent === null || r.percent === undefined) ? "" : r.percent].map(csvCell).join(","));
    });
    return lines.join("\n") + "\n";
  }

  async function adminInstructions(body) {
    var teachers = await api("/api/admin/users?role=teacher");
    var data = await api("/api/instructions");
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_insTitle")) + '</h3><p class="card-sub">' + esc(t("adm_insSub")) + '</p></div><div class="card-body"><div id="insMsg"></div>' +
      '<form id="insForm"><div class="form-grid"><label for="insTeacher">' + esc(t("instSendTo")) + '</label><select id="insTeacher"><option value="">' + esc(t("instAllTeachers")) + '</option>' + (teachers.users || []).map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + "</select>" +
      '<label for="insTitle">' + esc(t("tch_title")) + '</label><input id="insTitle" required>' +
      '<label for="insBody">' + esc(t("tch_details")) + '</label><textarea id="insBody" required></textarea>' +
      '<label for="insDue">' + esc(t("tch_dueDate")) + '</label><input id="insDue" type="date"></div>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("adm_sendIns")) + '</button></p></form></div></div>' +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_sentTitle")) + '</h3></div><div class="card-body">' + instructionRows(data.instructions || [], teachers.users || [], true) + "</div></div>";
    $("#insForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var insBtn = e.target.querySelector('[type="submit"]');
      if (insBtn.disabled) return;
      var tid = $("#insTeacher").value;
      var payload = { title: $("#insTitle").value.trim(), body: $("#insBody").value.trim(), dueDate: $("#insDue").value || undefined, targetTeacherId: tid ? Number(tid) : null };
      insBtn.disabled = true;
      try { await api("/api/instructions", { method: "POST", body: payload }); toast(t("instructionSent")); renderAdmin("instructions"); }
      catch (err) { fieldError($("#insMsg"), err); insBtn.disabled = false; }
    });
    bindAdminDeletes(body, function () { renderAdmin("instructions"); });
  }
  function instructionRows(list, teachers, isAdmin) {
    if (!list.length) return '<div class="empty-state"><strong>' + esc(t("adm_insEmpty")) + '</strong><p>' + esc(t("adm_insEmptySub")) + "</p></div>";
    function teacherName(id) {
      if (!id) return t("instAllTeachers");
      var found = (teachers || []).find(function (u) { return String(u.id) === String(id); });
      return found ? found.name : t("teacherFallback", { id: id });
    }
    return list.map(function (x) {
      return '<div class="list-row"><div><strong>' + esc(x.title) + '</strong><br>' + esc(x.body) + '<br><span class="muted">' + esc(t("instTo")) + " " + esc(teacherName(x.target_teacher_id)) + " | " + esc(t("tch_due")) + " " + (x.due_date ? fmtDate(x.due_date) : esc(t("tch_noDueDate"))) + " | " + fmtDateTime(x.created_at) + "</span>" +
        (isAdmin ? "" : '<br><span class="muted">' + esc(t("acknowledged")) + ": " + (x.acknowledged ? esc(t("yesWord")) : esc(t("noWord"))) + "</span>") + "</div>" +
        (!isAdmin && !x.acknowledged ? '<div class="actions"><button class="btn btn-small" data-ack="' + x.id + '">' + esc(t("acknowledgeBtn")) + '</button></div>' : "") +
        (isAdmin ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-ins="' + x.id + '">' + esc(t("deleteLabel")) + "</button></div>" : "") + "</div>";
    }).join("");
  }

  async function adminTimetable(body) {
    var classes = await api("/api/classes");
    var teachers = await api("/api/admin/users?role=teacher");
    var data = await api("/api/timetable");
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_ttTitle")) + '</h3><p class="card-sub">' + esc(t("adm_ttSub")) + '</p></div><div class="card-body"><div id="ttMsg"></div>' +
      '<form id="ttForm"><div class="grid-2">' +
      '<div><label for="ttClass">' + esc(t("classLabel")) + '</label><select id="ttClass">' + classOptions(null, classes.classes) + "</select></div>" +
      '<div><label for="ttTeacher">' + esc(t("teacherLabel")) + '</label><select id="ttTeacher">' + (teachers.users || []).map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + "</select></div>" +
      '<div><label for="ttDay">' + esc(t("dayLabel")) + '</label><select id="ttDay">' + dayOptions("Monday") + "</select></div>" +
      '<div><label for="ttSubject">' + esc(t("subjectLabel")) + '</label><input id="ttSubject" required></div>' +
      '<div><label for="ttStart">' + esc(t("tch_startTime")) + '</label><input id="ttStart" type="time" value="08:00" required></div>' +
      '<div><label for="ttEnd">' + esc(t("tch_endTime")) + '</label><input id="ttEnd" type="time" value="08:45" required></div></div>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("adm_addLecture")) + '</button></p></form></div></div>' +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_lecturesTitle")) + '</h3></div><div class="card-body">' + timetableRows(data.timetable || [], true) + "</div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_byTeacherTitle")) + '</h3><p class="card-sub">' + esc(t("adm_byTeacherSub")) + '</p></div><div class="card-body">' +
      '<div class="field-row"><select id="byTeacherSel"><option value="">' + esc(t("adm_selectTeacher")) + '</option>' + (teachers.users || []).map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + '</select></div>' +
      '<div id="byTeacherResult"></div></div></div>';
    $("#ttForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!Number($("#ttClass").value)) { fieldError($("#ttMsg"), new Error(t("tch_pickClassFirst"))); return; }
      if ($("#ttEnd").value <= $("#ttStart").value) { fieldError($("#ttMsg"), new Error(t("timeEndAfterStart"))); return; }
      try {
        await api("/api/timetable", { method: "POST", body: { classId: Number($("#ttClass").value), teacherId: Number($("#ttTeacher").value), day: $("#ttDay").value, subject: $("#ttSubject").value.trim(), startTime: $("#ttStart").value, endTime: $("#ttEnd").value } });
        toast(t("lectureAdded")); renderAdmin("timetable");
      } catch (err) { fieldError($("#ttMsg"), err); }
    });
    bindTimetableButtons(body, "admin");
    $("#byTeacherSel").addEventListener("change", async function (e) {
      if (!e.target.value) { $("#byTeacherResult").innerHTML = ""; return; }
      try {
        var d = await api("/api/timetable/teacher/" + e.target.value);
        $("#byTeacherResult").innerHTML = byDayHtml(d.byDay || {}, d.timetable || []);
      } catch (err) { $("#byTeacherResult").innerHTML = '<div class="error">' + esc(err.message) + "</div>"; }
    });
  }
  function timetableRows(list, canEdit, parentView) {
    if (!list.length) return '<div class="empty-state"><strong>' + esc(t("adm_lecturesEmpty")) + '</strong><p>' + esc(parentView ? t("par_noTtNext") : canEdit ? t("adm_lecturesEmptySub") : t("adm_lecturesEmptyReadonly")) + "</p></div>";
    return list.map(function (x) {
      return '<div class="list-row"><div><strong>' + esc(x.subject) + '</strong> ' + esc(x.class_name || "") + '<br><span class="muted">' + esc(dayLabel(x.day)) + ", " + esc(x.start_time) + " - " + esc(x.end_time) + " | " + esc(x.teacher_name || "") + "</span></div>" +
        (canEdit ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-tt="' + x.id + '">' + esc(t("deleteLabel")) + '</button></div>' : "") + "</div>";
    }).join("");
  }
  function byDayHtml(byDay, flat) {
    /* Always show the whole week, not only days that have lectures. */
    var days = DAYS;
    return '<div class="grid grid-2">' + days.map(function (day) {
      var rows = byDay[day] || flat.filter(function (x) { return x.day === day; });
      return '<div class="day-col"><h3>' + esc(dayLabel(day)) + "</h3>" + (rows.length ? rows.map(function (x) { return "<p><strong>" + esc(x.subject) + "</strong> " + esc(x.class_name || "") + "<br><span class='muted'>" + esc(x.start_time) + " " + esc(t("timeTo")) + " " + esc(x.end_time) + "</span></p>"; }).join("") : '<p class="muted">' + esc(t("adm_noLectures")) + "</p>") + "</div>";
    }).join("") + "</div>";
  }
  function bindTimetableButtons(root, role) {
    root.querySelectorAll("[data-del-tt]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("confirmDeleteLecture"))) return;
        try { await api("/api/timetable/" + btn.getAttribute("data-del-tt"), { method: "DELETE" }); toast(t("lectureDeleted")); if (role === "admin") renderAdmin("timetable"); else renderTeacher("timetable"); }
        catch (e) { toast(e.message); }
      });
    });
  }

  async function adminNotices(body) {
    var data = await api("/api/notices");
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_noticesTitle")) + '</h3><p class="card-sub">' + esc(t("adm_noticesSub")) + '</p></div><div class="card-body"><div id="noticeMsg"></div>' +
      '<form id="noticeForm"><div class="form-grid"><label for="noticeTitle">' + esc(t("tch_title")) + '</label><input id="noticeTitle" required>' +
      '<label for="noticeBody">' + esc(t("noticeLabel")) + '</label><textarea id="noticeBody" required></textarea>' +
      '<label for="noticeScope">' + esc(t("noticeShowTo")) + '</label><select id="noticeScope"><option value="all">' + esc(t("noticeAll")) + '</option><option value="teachers">' + esc(t("noticeTeachers")) + '</option><option value="parents">' + esc(t("noticeParents")) + '</option></select></div>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("adm_postNotice")) + '</button></p></form></div></div>' +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_allNoticesTitle")) + '</h3></div><div class="card-body">' + noticeRows(data.notices || [], true) + "</div></div>";
    $("#noticeForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/notices", { method: "POST", body: { title: $("#noticeTitle").value.trim(), body: $("#noticeBody").value.trim(), scope: $("#noticeScope").value } }); toast(t("noticePosted")); renderAdmin("notices"); }
      catch (err) { fieldError($("#noticeMsg"), err); }
    });
    bindAdminDeletes(body, function () { renderAdmin("notices"); });
  }
  function noticeRows(list, canDelete, myId) {
    if (!list.length) return '<div class="empty-state"><strong>' + esc(t("adm_noticesEmpty")) + '</strong><p>' + esc(t("adm_noticesEmptySub")) + "</p></div>";
    return list.map(function (n) {
      var showDel = canDelete || (myId !== undefined && myId !== null && String(n.author_id) === String(myId));
      return '<div class="list-row"><div><strong>' + esc(n.title) + '</strong> <span class="pill">' + esc(n.scope === "teachers" ? t("noticeTeachers") : n.scope === "parents" ? t("noticeParents") : t("noticeAll")) + "</span><br>" + esc(n.body) + '<br><span class="muted">' + fmtDateTime(n.created_at) + "</span></div>" +
        (showDel ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-notice="' + n.id + '">' + esc(t("deleteLabel")) + "</button></div>" : "") + "</div>";
    }).join("");
  }

  async function adminMessages(body) {
    var threads = null;
    try { threads = await api("/api/admin/threads"); }
    catch (e) { return adminMessagesLegacy(body); }
    var list = threads.threads || [];
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("allThreads")) + '</h3><p class="card-sub">' + esc(t("adm_msgsSub")) + '</p></div><div class="card-body">' +
      searchBoxHtml("adminThreadSearch", "searchThreads") + '<div id="adminThreadList">' +
      (list.length ? list.map(function (th) {
        var sub = esc(th.lastMessage || "") + (th.lastAt ? " | " + fmtDateTime(th.lastAt) : "");
        return '<div class="list-row"><div><strong>' + esc(th.teacherName || "") + '</strong> ' + esc(t("withWord")) + ' <strong>' + esc(th.parentName || "") + '</strong><br><span class="muted">' + sub + '</span></div><div class="actions"><button class="btn btn-small" data-open-admin-thread="' + th.teacherId + ":" + th.parentId + '" data-thread-label="' + esc((th.teacherName || "") + " " + t("andWord") + " " + (th.parentName || "")) + '">' + esc(t("adm_open")) + "</button></div></div>";
      }).join("") : '<div class="empty-state"><strong>' + esc(t("noThreadsYet")) + '</strong><p>' + esc(t("adm_msgsEmptySub")) + "</p></div>") + '</div><div id="adminThreadBox"></div></div></div>';
    attachListSearch($("#adminThreadSearch"), $("#adminThreadList"));
    body.querySelectorAll("[data-open-admin-thread]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var parts = btn.getAttribute("data-open-admin-thread").split(":");
        openAdminThread($("#adminThreadBox"), parts[0], parts[1], btn.getAttribute("data-thread-label"));
      });
    });
  }
  /* Read-only full conversation between one teacher and one parent, with admin delete per message. */
  async function openAdminThread(box, teacherId, parentId, label) {
    try {
      var data = await api("/api/admin/threads/" + teacherId + "/" + parentId);
      var msgs = data.messages || [];
      box.innerHTML = '<h3>' + esc(t("msgConversation")) + ": " + esc(label || "") + '</h3><div id="adminThreadMsgs">' +
        (msgs.length ? msgs.map(function (m) {
          return '<div class="list-row"><div><strong>' + esc(m.senderName || m.sender_name || "") + ':</strong> ' + esc(m.body) + '<br><span class="muted small">' + fmtDateTime(m.createdAt || m.created_at) + "</span></div>" +
            '<div class="actions"><button class="btn btn-danger btn-small" data-del-msg="' + m.id + '">' + esc(t("deleteLabel")) + "</button></div></div>";
        }).join("") : '<div class="empty-state"><strong>' + esc(t("adm_noThreadMsgs")) + "</strong></div>") + "</div>";
      bindAdminDeletes(box, function () { openAdminThread(box, teacherId, parentId, label); });
    } catch (e) { box.innerHTML = '<div class="error">' + esc(e.message) + "</div>"; }
  }
  /* Fallback used only if the new admin threads endpoint is not live yet. */
  async function adminMessagesLegacy(body) {
    var threads = await api("/api/messages/threads");
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("msgTitle")) + '</h3><p class="card-sub">' + esc(t("msgAdminHint")) + '</p></div><div class="card-body">' +
      searchBoxHtml("adminThreadSearch", "searchThreads") + '<div id="threadList">' +
      ((threads.threads || []).length ? (threads.threads || []).map(function (th) {
        var sub = esc(th.lastMessage || "") + (th.lastAt ? " | " + fmtDateTime(th.lastAt) : "");
        return '<div class="list-row"><div><strong>' + esc(th.name) + '</strong> (' + esc(roleLabel(th.role)) + ')' + unreadBadgeHtml(th.unreadCount) + '<br><span class="muted">' + sub + '</span></div><div class="actions"><button class="btn btn-small" data-open-thread="' + th.userId + '" data-thread-name="' + esc(th.name) + '">' + esc(t("adm_open")) + "</button></div></div>";
      }).join("") : '<div class="empty-state"><strong>' + esc(t("msgNoConv")) + '</strong><p>' + esc(t("adm_msgsEmptySub")) + "</p></div>") + "</div>" +
      '<div id="threadBox"></div></div></div>';
    attachListSearch($("#adminThreadSearch"), $("#threadList"));
    body.querySelectorAll("[data-open-thread]").forEach(function (btn) {
      btn.addEventListener("click", function () { openThread($("#threadBox"), Number(btn.getAttribute("data-open-thread")), btn.getAttribute("data-thread-name"), { readOnly: true }); });
    });
  }

  /* Two way thread with one user: read the thread, then send a reply.
     Opening the thread marks their messages to you as read on the server.
     opts.readOnly renders the conversation without a reply box (admin
     reading a teacher-parent thread must never write into it). */
  async function openThread(box, otherUserId, otherName, opts) {
    if (!box) return;
    var readOnly = !!(opts && opts.readOnly);
    box.innerHTML = loadingHtml();
    try {
      var data = await api("/api/messages?withUserId=" + otherUserId);
      var msgs = data.messages || [];
      var me = getUser();
      box.innerHTML = '<h3>' + esc(t("msgConversationWith")) + " " + esc(otherName || "") + '</h3><div id="threadMsgs">' +
        (msgs.length ? msgs.map(function (m) {
          var mine = me && String(m.sender_id) === String(me.id);
          return '<div class="list-row"><div><strong>' + (mine ? esc(t("youLabel")) : esc(otherName || "")) + ':</strong> ' + esc(m.body) + '<br><span class="muted small">' + fmtDateTime(m.created_at) + "</span></div></div>";
        }).join("") : "<p>" + esc(t("msgNoMessages")) + "</p>") + "</div>" +
        (readOnly ? "" : '<form id="threadReplyForm"><label for="threadReplyText">' + esc(t("msgReply")) + '</label><textarea id="threadReplyText" required></textarea><p><button class="btn btn-gold" type="submit">' + esc(t("msgSend")) + '</button></p></form><div id="threadReplyMsg"></div>');
      if (readOnly) return;
      $("#threadReplyForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        try {
          await api("/api/messages", { method: "POST", body: { receiverId: otherUserId, body: $("#threadReplyText").value.trim() } });
          toast(t("messageSent"));
          openThread(box, otherUserId, otherName);
        } catch (err) { fieldError($("#threadReplyMsg"), err); }
      });
    } catch (e) { box.innerHTML = '<div class="error" role="alert">' + esc(humanError(e.message)) + "</div>"; }
  }

  /* ADMIN, Fees: fee per class, record payments, monthly report, CSV export. */
  async function adminFees(body) {
    var period = monthStr();
    var classesData = await api("/api/classes");
    var classes = classesData.classes || [];
    var studentsData = await api("/api/students");
    var allStudents = studentsData.students || [];
    var settingsData = await api("/api/admin/fees/settings");
    var settings = settingsData.settings || [];
    var currentRows = [];
    body.innerHTML =
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("feePerClass")) + '</h3><p class="card-sub">' + esc(t("adm_feesSub")) + '</p></div><div class="card-body"><p class="hint">' + esc(t("feeSetHint")) + '</p><div id="feeSetMsg"></div>' +
      '<form id="feeSetForm" class="fee-form form-grid"><label for="feeSetClass">' + esc(t("classLabel")) + '</label><select id="feeSetClass">' + classOptions(null, classes) + "</select>" +
      '<label for="feeSetAmount">' + esc(t("feeAmount")) + '</label><input id="feeSetAmount" type="number" min="1" step="1" required>' +
      '<label for="feeSetPeriodLabel">' + esc(t("feePeriodLabel")) + '</label><input id="feeSetPeriodLabel" placeholder="' + esc(t("feePeriodLabelHint")) + '">' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("feeSave")) + '</button></p></form>' +
      '<h3 class="card-title">' + esc(t("feeCurrent")) + '</h3><div id="feeSettingsList">' + feeSettingsHtml(settings) + "</div></div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("recordPayment")) + '</h3></div><div class="card-body"><div id="feePayMsg"></div>' +
      '<form id="feePayForm" class="fee-form form-grid"><label for="feePayClass">' + esc(t("classLabel")) + '</label><select id="feePayClass">' + classOptions(null, classes) + "</select>" +
      '<label for="feePayStudent">' + esc(t("feeStudent")) + '</label><select id="feePayStudent"><option value="">' + esc(t("feeSelectStudent")) + "</option></select>" +
      '<label for="feePayPeriod">' + esc(t("feePeriod")) + '</label><input id="feePayPeriod" type="month" value="' + esc(period) + '" required>' +
      '<label for="feePayAmount">' + esc(t("feeAmountPaid")) + '</label><input id="feePayAmount" type="number" min="1" step="1" required>' +
      '<label for="feePayMethod">' + esc(t("feeMethod")) + '</label><select id="feePayMethod"><option value="cash">' + esc(t("feeMethodCash")) + '</option><option value="bank">' + esc(t("feeMethodBank")) + '</option><option value="online">' + esc(t("feeMethodOnline")) + '</option><option value="other">' + esc(t("feeMethodOther")) + "</option></select>" +
      '<label for="feePayReceipt">' + esc(t("feeReceiptNo")) + '</label><input id="feePayReceipt">' +
      '<label for="feePayNote">' + esc(t("feeNote")) + '</label><input id="feePayNote">' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("feeSavePayment")) + '</button></p></form></div>' +
      '<div class="card hidden" id="feeEditBox"><h3>' + esc(t("feeEditPayment")) + '</h3><div id="feeEditMsg"></div>' +
      '<form id="feeEditForm" class="fee-form form-grid"><input type="hidden" id="feeEditId">' +
      '<label for="feeEditAmount">' + esc(t("feeAmountPaid")) + '</label><input id="feeEditAmount" type="number" min="1" step="1" required>' +
      '<label for="feeEditMethod">' + esc(t("feeMethod")) + '</label><select id="feeEditMethod"><option value="cash">' + esc(t("feeMethodCash")) + '</option><option value="bank">' + esc(t("feeMethodBank")) + '</option><option value="online">' + esc(t("feeMethodOnline")) + '</option><option value="other">' + esc(t("feeMethodOther")) + "</option></select>" +
      '<label for="feeEditReceipt">' + esc(t("feeReceiptNo")) + '</label><input id="feeEditReceipt">' +
      '<label for="feeEditNote">' + esc(t("feeNote")) + '</label><input id="feeEditNote">' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("saveChanges")) + '</button> <button class="btn btn-outline" type="button" id="feeEditCancel">' + esc(t("feeCancel")) + "</button></p></form></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("feeReport")) + '</h3><p class="card-sub">' + esc(t("adm_feeReportSub")) + ' ' + esc(period) + '</p></div><div class="card-body"><div id="feeReportMsg"></div>' +
      '<div class="field-row"><div><label for="feeReportClass">' + esc(t("classLabel")) + '</label><select id="feeReportClass"><option value="">' + esc(t("feeAllClasses")) + "</option>" + (classes || []).map(function (c) { return '<option value="' + c.id + '">' + esc(classLabel(c.name)) + "</option>"; }).join("") + "</select></div>" +
      '<div><label for="feeReportPeriod">' + esc(t("feePeriod")) + '</label><input id="feeReportPeriod" type="month" value="' + esc(period) + '"></div></div>' +
      searchBoxHtml("feeSearchInput", "feeSearch") +
      '<p><button class="btn btn-outline" type="button" id="feeExportBtn">' + esc(t("feeExport")) + "</button></p>" +
      '<div id="feeReportBox">' + loadingHtml() + "</div></div></div>";
    function feeSettingsHtml(list) {
      if (!list.length) return '<div class="empty-state"><strong>' + esc(t("feeNoSettings")) + '</strong><p>' + esc(t("adm_feeNoSettingsSub")) + "</p></div>";
      return list.map(function (s) {
        return '<div class="list-row"><div><strong>' + esc(s.className || "") + "</strong><br><span class='muted'>" + formatRs(s.amount) + (s.periodLabel ? " | " + esc(s.periodLabel) : "") + "</span></div><button class=\"btn btn-danger btn-small\" data-del-fee-setting=\"" + s.classId + "\">" + esc(t("feeDeleteSetting")) + "</button></div>";
      }).join("");
    }
    function bindFeeSettingDeletes() {
      body.querySelectorAll("[data-del-fee-setting]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          if (btn.disabled) return;
          if (!confirmAction(t("feeDeleteSettingConfirm"))) return;
          btn.disabled = true;
          try {
            await api("/api/admin/fees/settings/" + btn.getAttribute("data-del-fee-setting"), { method: "DELETE" });
            toast(t("feeSaved"));
            var d = await api("/api/admin/fees/settings");
            settings = d.settings || [];
            $("#feeSettingsList").innerHTML = feeSettingsHtml(settings);
            bindFeeSettingDeletes();
            loadReport();
          } catch (e) { fieldError($("#feeSetMsg"), e); btn.disabled = false; }
        });
      });
    }
    function feeRecordId(row) { return row.id || row.recordId || row.paymentId || row.feeRecordId || null; }
    function feeReportHtml(data) {
      var totals = data.totals || {};
      var rows = data.rows || [];
      currentRows = rows;
      var head = '<div class="stat-grid">' +
        '<div class="stat-card"><span class="stat-num">' + formatRs(totals.due || 0) + '</span><span class="stat-label">' + esc(t("feeDue")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + formatRs(totals.collected || 0) + '</span><span class="stat-label">' + esc(t("feeCollected")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + formatRs(totals.pending || 0) + '</span><span class="stat-label">' + esc(t("feePending")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + (totals.students || 0) + '</span><span class="stat-label">' + esc(t("totalStudents")) + "</span></div></div>" +
        "<p class='muted'>" + esc(t("feePaid")) + " " + (totals.paidCount || 0) + " | " + esc(t("feePartial")) + " " + (totals.partialCount || 0) + " | " + esc(t("feeUnpaid")) + " " + (totals.unpaidCount || 0) + "</p>";
      if (!rows.length) return head + '<div class="empty-state"><strong>' + esc(t("feeNoRows")) + '</strong><p>' + esc(t("adm_feeNoRowsSub")) + "</p></div>";
      return head + '<div class="table-wrap"><table class="fee-table"><thead><tr><th>' + esc(t("feeStudent")) + '</th><th>' + esc(t("classLabel")) + '</th><th>' + esc(t("feeDue")) + '</th><th>' + esc(t("feePaidAmount")) + '</th><th>' + esc(t("feeStatus")) + '</th><th>' + esc(t("feeMethod")) + '</th><th>' + esc(t("feeReceiptNo")) + '</th><th>' + esc(t("feePaidAt")) + '</th><th></th></tr></thead><tbody>' +
        rows.map(function (r) {
          var overdue = String(r.status || "").toLowerCase() === "unpaid" && r.period && r.period < monthStr();
          var rid = feeRecordId(r);
          var actions = rid
            ? '<button class="btn btn-small" data-edit-fee="' + rid + '">' + esc(t("feeEditPayment")) + '</button> ' +
              '<button class="btn btn-danger btn-small" data-del-fee="' + rid + '">' + esc(t("feeDeletePayment")) + "</button>"
            : "";
          return "<tr><td>" + esc(r.studentName || "") + "</td><td>" + esc(r.className || "") + "</td><td>" + (r.feeSet === false ? esc(t("feeNotSet")) : formatRs(r.due || 0)) + "</td><td>" + formatRs(r.paid || 0) + "</td><td>" + feeStatusBadge(r.status) + (overdue ? ' <span class="badge-overdue">' + esc(t("feeOverdue")) + "</span>" : "") + "</td><td>" + esc(feeMethodLabel(r.method)) + "</td><td>" + esc(r.receiptNo || r.receipt_no || "") + "</td><td>" + (r.paidAt ? fmtDateTime(r.paidAt) : "") + "</td><td>" + actions + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }
    async function loadReport() {
      var box = $("#feeReportBox");
      if (!box) return;
      box.innerHTML = loadingHtml();
      var p = $("#feeReportPeriod").value || period;
      var c = $("#feeReportClass").value;
      try {
        var data = await api("/api/admin/fees/report?period=" + encodeURIComponent(p) + (c ? "&classId=" + encodeURIComponent(c) : ""));
        box.innerHTML = feeReportHtml(data);
        bindReportButtons(box);
        applyFeeSearch();
      } catch (e) { box.innerHTML = '<div class="error">' + esc(e.message) + "</div>"; }
    }
    function applyFeeSearch() {
      var input = $("#feeSearchInput");
      var box = $("#feeReportBox");
      if (!input || !box) return;
      var q = input.value.trim().toLowerCase();
      box.querySelectorAll("tbody tr").forEach(function (row) {
        row.style.display = !q || row.textContent.toLowerCase().indexOf(q) !== -1 ? "" : "none";
      });
    }
    function bindReportButtons(box) {
      box.querySelectorAll("[data-edit-fee]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-edit-fee");
          var row = currentRows.find(function (r) { return String(feeRecordId(r)) === String(id); });
          if (!row) return;
          $("#feeEditId").value = id;
          $("#feeEditAmount").value = row.paid || 0;
          $("#feeEditMethod").value = String(row.method || "cash").toLowerCase();
          $("#feeEditReceipt").value = row.receiptNo || row.receipt_no || "";
          $("#feeEditNote").value = row.note || "";
          $("#feeEditBox").classList.remove("hidden");
          $("#feeEditBox").scrollIntoView({ behavior: "smooth" });
        });
      });
      box.querySelectorAll("[data-del-fee]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          if (!confirmAction(t("feeDeleteConfirm"))) return;
          try { await api("/api/admin/fees/records/" + btn.getAttribute("data-del-fee"), { method: "DELETE" }); toast(t("feePaymentDeleted")); loadReport(); }
          catch (e) { fieldError($("#feeReportMsg"), e); }
        });
      });
    }
    $("#feeSetClass").addEventListener("change", function (e) {
      var found = settings.find(function (s) { return String(s.classId) === String(e.target.value); });
      if (found) { $("#feeSetAmount").value = found.amount; $("#feeSetPeriodLabel").value = found.periodLabel || ""; }
    });
    $("#feeSetForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var setBtn = e.target.querySelector('[type="submit"]');
      if (setBtn.disabled) return;
      var classId = $("#feeSetClass").value;
      if (!classId) { fieldError($("#feeSetMsg"), new Error(t("feePickClassFirst"))); return; }
      var amount = Number($("#feeSetAmount").value);
      if (!amount || amount <= 0) { fieldError($("#feeSetMsg"), new Error(t("feeEnterAmount"))); return; }
      if (amount > 10000000) { fieldError($("#feeSetMsg"), new Error(t("feeAmountTooLarge"))); return; }
      setBtn.disabled = true;
      try {
        await api("/api/admin/fees/settings", { method: "PUT", body: { classId: Number(classId), amount: amount, periodLabel: $("#feeSetPeriodLabel").value.trim() || undefined } });
        toast(t("feeSaved"));
        var d = await api("/api/admin/fees/settings");
        settings = d.settings || [];
        $("#feeSettingsList").innerHTML = feeSettingsHtml(settings);
        bindFeeSettingDeletes();
        loadReport();
      } catch (err) { fieldError($("#feeSetMsg"), err); }
      finally { setBtn.disabled = false; }
    });
    $("#feePayClass").addEventListener("change", function (e) {
      var classId = e.target.value;
      var list = classId ? allStudents.filter(function (s) { return String(s.class_id) === String(classId); }) : [];
      $("#feePayStudent").innerHTML = '<option value="">' + esc(t("feeSelectStudent")) + "</option>" + list.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + "</option>"; }).join("");
    });
    $("#feePayForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var payBtn = e.target.querySelector('[type="submit"]');
      if (payBtn.disabled) return;
      var studentId = $("#feePayStudent").value;
      if (!studentId) { fieldError($("#feePayMsg"), new Error(t("feePickStudentFirst"))); return; }
      var amount = Number($("#feePayAmount").value);
      if (!amount || amount <= 0) { fieldError($("#feePayMsg"), new Error(t("feeEnterAmount"))); return; }
      if (amount > 10000000) { fieldError($("#feePayMsg"), new Error(t("feeAmountTooLarge"))); return; }
      payBtn.disabled = true;
      try {
        await api("/api/admin/fees/payments", { method: "POST", body: { studentId: Number(studentId), period: $("#feePayPeriod").value || monthStr(), amountPaid: amount, method: $("#feePayMethod").value, receiptNo: $("#feePayReceipt").value.trim() || undefined, note: $("#feePayNote").value.trim() || undefined } });
        toast(t("feePaymentSaved"));
        e.target.reset();
        $("#feePayPeriod").value = $("#feeReportPeriod").value || monthStr();
        loadReport();
      } catch (err) { fieldError($("#feePayMsg"), err); }
      finally { payBtn.disabled = false; }
    });
    $("#feeEditCancel").addEventListener("click", function () { $("#feeEditBox").classList.add("hidden"); });
    $("#feeEditForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var editBtn = e.target.querySelector('[type="submit"]');
      if (editBtn.disabled) return;
      var id = $("#feeEditId").value;
      var editAmount = Number($("#feeEditAmount").value);
      if (!editAmount || editAmount <= 0) { fieldError($("#feeEditMsg"), new Error(t("feeEnterAmount"))); return; }
      if (editAmount > 10000000) { fieldError($("#feeEditMsg"), new Error(t("feeAmountTooLarge"))); return; }
      editBtn.disabled = true;
      try {
        await api("/api/admin/fees/records/" + id, { method: "PUT", body: { amountPaid: editAmount, method: $("#feeEditMethod").value, receiptNo: $("#feeEditReceipt").value.trim() || undefined, note: $("#feeEditNote").value.trim() || undefined } });
        toast(t("feePaymentUpdated"));
        $("#feeEditBox").classList.add("hidden");
        loadReport();
      } catch (err) { fieldError($("#feeEditMsg"), err); }
      finally { editBtn.disabled = false; }
    });
    $("#feeReportClass").addEventListener("change", loadReport);
    $("#feeReportPeriod").addEventListener("change", loadReport);
    $("#feeSearchInput").addEventListener("input", applyFeeSearch);
    bindFeeSettingDeletes();
    $("#feeExportBtn").addEventListener("click", async function () {
      var p = $("#feeReportPeriod").value || monthStr();
      var expClass = $("#feeReportClass").value;
      try { await apiCsv("/api/admin/fees/export?period=" + encodeURIComponent(p) + (expClass ? "&classId=" + encodeURIComponent(expClass) : ""), "dar-e-ilm-fees-" + p + ".csv"); toast(t("feeExported")); }
      catch (e) { fieldError($("#feeReportMsg"), e); }
    });
    loadReport();
  }

  /* ADMIN, Admissions: applications from the Google Form, add as student or dismiss, CSV import. */
  async function adminAdmissions(body) {
    var classesData = await api("/api/classes");
    var classes = classesData.classes || [];
    var data = await api("/api/admin/admissions");
    var allList = data.admissions || [];
    var list = allList;
    function totalsLine(rows) {
      var p = rows.filter(function (a) { return String(a.status || "").toLowerCase() === "pending"; }).length;
      var ad = rows.filter(function (a) { return String(a.status || "").toLowerCase() === "added"; }).length;
      var d = rows.filter(function (a) { return String(a.status || "").toLowerCase() === "dismissed"; }).length;
      return '<div class="stat-grid">' +
        '<div class="stat-card"><span class="stat-num">' + p + '</span><span class="stat-label">' + esc(t("admPending")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + ad + '</span><span class="stat-label">' + esc(t("admAdded")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + d + '</span><span class="stat-label">' + esc(t("admDismissed")) + "</span></div></div>";
    }
    function admTableHtml(rows) {
      if (!rows.length) return '<div class="empty-state"><strong>' + esc(t("admNoRows")) + '</strong><p>' + esc(t("adm_admNoRowsSub")) + "</p></div>";
      return '<div class="table-wrap"><table class="adm-table"><thead><tr><th>' + esc(t("admStudent")) + '</th><th>' + esc(t("admFather")) + '</th><th>' + esc(t("admDob")) + '</th><th>' + esc(t("admContact")) + '</th><th>' + esc(t("classLabel")) + '</th><th>' + esc(t("admPreviousSchool")) + '</th><th>' + esc(t("admSource")) + '</th><th>' + esc(t("admStatus")) + '</th><th>' + esc(t("admReceived")) + '</th><th></th></tr></thead><tbody>' +
        rows.map(function (a) {
          var pending = String(a.status || "").toLowerCase() === "pending";
          var actions = pending
            ? '<select data-adm-class="' + a.id + '" aria-label="' + esc(t("classLabel")) + '">' + classOptions(null, classes) + "</select> " +
              '<button class="btn btn-gold btn-small" data-add-student="' + a.id + '">' + esc(t("admAddAsStudent")) + "</button> " +
              '<button class="btn btn-danger btn-small" data-dismiss-adm="' + a.id + '">' + esc(t("admDismiss")) + "</button>"
            : "";
          return "<tr><td>" + esc(a.studentName || "") + "</td><td>" + esc(a.fatherName || "") + "</td><td>" + fmtDate(a.dob || "") + "</td><td>" + '<span class="nowrap">' + esc(a.contact || "") + "</span></td><td>" + esc(a.className || "") + "</td><td>" + esc(a.previousSchool || "") + "</td><td>" + esc(a.source || "") + "</td><td>" + admStatusBadge(a.status) + "</td><td>" + fmtDateTime(a.receivedAt || a.received_at || "") + "</td><td>" + actions + "</td></tr>";
        }).join("") + "</tbody></table></div>";
    }
    body.innerHTML =
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("admTitle")) + '</h3><p class="card-sub">' + esc(t("admHint")) + '</p></div><div class="card-body"><div id="admMsg"></div>' +
      '<div id="admTotals">' + totalsLine(list) + "</div>" +
      '<div class="field-row"><div><label for="admStatusFilter">' + esc(t("admStatus")) + '</label><select id="admStatusFilter"><option value="">' + esc(t("admAllStatuses")) + '</option><option value="pending">' + esc(t("admPending")) + '</option><option value="added">' + esc(t("admAdded")) + '</option><option value="dismissed">' + esc(t("admDismissed")) + "</option></select></div></div>" +
      searchBoxHtml("admSearchInput", "admSearch") +
      '<div id="admTableBox">' + admTableHtml(list) + "</div></div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("admImport")) + '</h3><p class="card-sub">' + esc(t("admImportHint")) + '</p></div><div class="card-body"><div id="admImportMsg"></div>' +
      '<form id="admImportForm"><label for="admCsvFile">' + esc(t("chooseFile")) + '</label><input id="admCsvFile" type="file" accept=".csv,text/csv" required>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("admImport")) + "</button></p></form></div></div>";
    function applyAdmSearch() {
      var input = $("#admSearchInput");
      var box = $("#admTableBox");
      if (!input || !box) return;
      var q = input.value.trim().toLowerCase();
      box.querySelectorAll("tbody tr").forEach(function (row) {
        row.style.display = !q || row.textContent.toLowerCase().indexOf(q) !== -1 ? "" : "none";
      });
    }
    function bindAdmButtons() {
      body.querySelectorAll("[data-add-student]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          var id = btn.getAttribute("data-add-student");
          var sel = body.querySelector('select[data-adm-class="' + id + '"]');
          var classId = sel ? sel.value : "";
          if (!classId) { fieldError($("#admMsg"), new Error(t("admPickClass"))); return; }
          try {
            var res = await api("/api/admin/admissions/" + id + "/add-student", { method: "POST", body: { classId: Number(classId) } });
            toast(res && res.parentLinked ? t("admAddedParent") + (res.parentName ? " " + res.parentName : "") : t("admAddedNoParent"));
            renderAdmin("admissions");
          } catch (e) { fieldError($("#admMsg"), e); }
        });
      });
      body.querySelectorAll("[data-dismiss-adm]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          if (!confirmAction(t("admDismissConfirm"))) return;
          try { await api("/api/admin/admissions/" + btn.getAttribute("data-dismiss-adm") + "/dismiss", { method: "POST" }); toast(t("admDismissedMsg")); renderAdmin("admissions"); }
          catch (e) { fieldError($("#admMsg"), e); }
        });
      });
    }
    bindAdmButtons();
    $("#admSearchInput").addEventListener("input", applyAdmSearch);
    $("#admStatusFilter").addEventListener("change", async function (e) {
      var box = $("#admTableBox");
      box.innerHTML = loadingHtml();
      try {
        var d = await api("/api/admin/admissions" + (e.target.value ? "?status=" + encodeURIComponent(e.target.value) : ""));
        list = d.admissions || [];
        /* Totals always describe the whole list, never the filtered view. */
        $("#admTotals").innerHTML = totalsLine(allList);
        box.innerHTML = admTableHtml(list);
        bindAdmButtons();
        applyAdmSearch();
      } catch (err) { box.innerHTML = '<div class="error" role="alert">' + esc(humanError(err.message)) + "</div>"; }
    });
    $("#admImportForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var importBtn = e.target.querySelector('[type="submit"]');
      if (importBtn.disabled) return;
      var file = $("#admCsvFile").files[0];
      if (!file) { fieldError($("#admImportMsg"), new Error(t("admChooseFile"))); return; }
      if (file.size > 1024 * 1024) { fieldError($("#admImportMsg"), new Error(t("admFileTooLarge"))); return; }
      importBtn.disabled = true;
      var idleLabel = importBtn.textContent;
      importBtn.textContent = t("admImporting");
      var reader = new FileReader();
      reader.onload = async function () {
        try {
          var res = await api("/api/admin/admissions/import", { method: "POST", body: { csv: String(reader.result || "") } });
          toast(t("admImportDone") + " " + (res.created || 0) + " " + t("admCreated") + ", " + (res.updated || 0) + " " + t("admUpdated") + ", " + (res.skipped || 0) + " " + t("admSkipped") + ".");
          renderAdmin("admissions");
        } catch (err) { fieldError($("#admImportMsg"), err); importBtn.disabled = false; importBtn.textContent = idleLabel; }
      };
      reader.onerror = function () { fieldError($("#admImportMsg"), new Error(t("admReadFileFailed"))); importBtn.disabled = false; importBtn.textContent = idleLabel; };
      reader.readAsText(file);
    });
  }

  /* ADMIN, Courses: create a course, list it with syllabus topics in order,
     add or delete topics, edit or reassign, delete the course. Admin only. */
  async function adminCourses(body) {
    var classes = await api("/api/classes");
    var teachers = await api("/api/admin/users?role=teacher");
    var data = await api("/api/courses");
    var courses = data.courses || [];
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("courses")) + '</h3><p class="card-sub">' + esc(t("adm_coursesSub")) + '</p></div><div class="card-body"><div id="courseMsg"></div>' +
      '<form id="courseForm"><div class="grid-2">' +
      '<div><label for="courseName">' + esc(t("courseName")) + '</label><input id="courseName" required></div>' +
      '<div><label for="courseSubject">' + esc(t("subjectLabel")) + '</label><input id="courseSubject" required placeholder="' + esc(t("tch_subjectExample")) + '"></div>' +
      '<div><label for="courseClass">' + esc(t("classLabel")) + '</label><select id="courseClass">' + classOptions(null, classes.classes) + '</select></div>' +
      '<div><label for="courseTeacher">' + esc(t("teacherLabel")) + '</label><select id="courseTeacher">' + teacherOptions(teachers.users || [], null) + '</select></div></div>' +
      '<label for="courseDesc">' + esc(t("descriptionLabel")) + '</label><textarea id="courseDesc"></textarea>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("addCourse")) + '</button></p></form></div></div>' +
      '<div id="courseList">' + courseCardsHtml(courses, classes.classes, teachers.users || []) + "</div>";
    $("#courseForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var classId = $("#courseClass").value, teacherId = $("#courseTeacher").value;
      if (!classId || !teacherId) { fieldError($("#courseMsg"), new Error(t("pickTeacherClass"))); return; }
      var courseName = $("#courseName").value.trim();
      if (!courseName) { fieldError($("#courseMsg"), new Error(t("nameRequired"))); return; }
      if ((courses || []).some(function (c) { return c.name.toLowerCase() === courseName.toLowerCase() && String(c.class_id) === String(classId); })) { fieldError($("#courseMsg"), new Error(t("alreadyExists"))); return; }
      try { await api("/api/courses", { method: "POST", body: { name: courseName, subject: $("#courseSubject").value.trim(), classId: Number(classId), teacherId: Number(teacherId), description: $("#courseDesc").value.trim() } }); toast(t("courseAdded")); renderAdmin("courses"); }
      catch (err) { fieldError($("#courseMsg"), err); }
    });
    bindCourseButtons(body, classes.classes, teachers.users || []);
  }
  function courseCardsHtml(courses, classes, teachers) {
    if (!courses.length) return '<div class="card"><div class="card-body"><div class="empty-state"><strong>' + esc(t("noCoursesYet")) + '</strong><p>' + esc(t("adm_coursesEmptySub")) + "</p></div></div></div>";
    return courses.map(function (c) {
      var topics = (c.topics || []).slice().sort(function (a, b) { return (a.position || 0) - (b.position || 0); });
      return '<div class="card course-card"><div class="card-head"><h3 class="card-title">' + esc(c.name) + '</h3></div><div class="card-body">' +
        '<p class="muted">' + esc(c.subject || "") + " | " + esc(c.className || "") + " | " + esc(c.teacherName || "") + "</p>" +
        (c.description ? "<p>" + esc(c.description) + "</p>" : "") +
        '<h4>' + esc(t("topicsLabel")) + " (" + topics.length + ")</h4>" +
        (topics.length ? '<ol class="topic-list">' + topics.map(function (tp) {
          return '<li><strong>' + esc(tp.title) + "</strong>" + (tp.details ? "<br>" + esc(tp.details) : "") +
            ' <button class="btn btn-danger btn-small" data-del-topic="' + c.id + ":" + tp.id + '">' + esc(t("deleteTopic")) + "</button></li>";
        }).join("") + "</ol>" : "<p class='muted'>" + esc(t("noTopicsYet")) + "</p>") +
        '<form class="topic-form" data-topic-form="' + c.id + '"><label>' + esc(t("topicTitle")) + '</label><input data-topic-title required placeholder="' + esc(t("tch_topicExample")) + '">' +
        '<label>' + esc(t("topicDetails")) + '</label><input data-topic-details placeholder="' + esc(t("topicDetailsPh")) + '">' +
        '<p><button class="btn btn-small" type="submit">' + esc(t("addTopic")) + '</button></p></form>' +
        '<details class="edit-course"><summary>' + esc(t("editCourse")) + '</summary>' +
        '<form data-edit-form="' + c.id + '"><div class="grid grid-2">' +
        '<div><label>' + esc(t("teacherLabel")) + '</label><select data-edit-teacher>' + teacherOptions(teachers, c.teacherId) + '</select></div>' +
        '<div><label>' + esc(t("classLabel")) + '</label><select data-edit-class>' + classOptions(c.classId, classes) + '</select></div>' +
        '<div><label>' + esc(t("subjectLabel")) + '</label><input data-edit-subject value="' + esc(c.subject || "") + '"></div>' +
        '<div><label>' + esc(t("descriptionLabel")) + '</label><input data-edit-desc value="' + esc(c.description || "") + '"></div></div>' +
        '<p><button class="btn btn-small" type="submit">' + esc(t("saveChanges")) + '</button></p></form></details>' +
        '<p><button class="btn btn-danger btn-small" data-del-course="' + c.id + '">' + esc(t("deleteCourse")) + "</button></p></div></div>";
    }).join("");
  }
  function bindCourseButtons(body) {
    body.querySelectorAll("[data-topic-form]").forEach(function (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var courseId = form.getAttribute("data-topic-form");
        var title = form.querySelector("[data-topic-title]").value.trim();
        var details = form.querySelector("[data-topic-details]").value.trim();
        if (!title) { toast(t("topicTitleRequired")); return; }
        try { await api("/api/courses/" + courseId + "/topics", { method: "POST", body: { title: title, details: details } }); toast(t("topicAdded")); renderAdmin("courses"); }
        catch (err) { toast(err.message); }
      });
    });
    body.querySelectorAll("[data-edit-form]").forEach(function (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var courseId = form.getAttribute("data-edit-form");
        var teacherId = form.querySelector("[data-edit-teacher]").value;
        var classId = form.querySelector("[data-edit-class]").value;
        if (!teacherId || !classId) { toast(t("pickTeacherClass")); return; }
        try {
          await api("/api/courses/" + courseId, { method: "PUT", body: { teacherId: Number(teacherId), classId: Number(classId), subject: form.querySelector("[data-edit-subject]").value.trim(), description: form.querySelector("[data-edit-desc]").value.trim() } });
          toast(t("courseUpdated")); renderAdmin("courses");
        } catch (err) { toast(err.message); }
      });
    });
    body.querySelectorAll("[data-del-topic]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var parts = btn.getAttribute("data-del-topic").split(":");
        if (!confirmAction(t("confirmDelete"))) return;
        try { await api("/api/courses/" + parts[0] + "/topics/" + parts[1], { method: "DELETE" }); toast(t("topicDeleted")); renderAdmin("courses"); }
        catch (e) { toast(e.message); }
      });
    });
    body.querySelectorAll("[data-del-course]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("confirmDelete"))) return;
        try { await api("/api/courses/" + btn.getAttribute("data-del-course"), { method: "DELETE" }); toast(t("courseDeleted")); renderAdmin("courses"); }
        catch (e) { toast(e.message); }
      });
    });
  }

  /* ADMIN, Teacher preview: the whole teacher portal, exactly as the teacher
     sees it, but read-only. Admin delete buttons are the only actions. */
  async function adminTeacherPreview(body) {
    var teachers = await api("/api/admin/users?role=teacher");
    var list = teachers.users || [];
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("teacherPreview")) + '</h3><p class="card-sub">' + esc(t("adm_previewSub")) + '</p></div><div class="card-body">' +
      '<label for="previewTeacher">' + esc(t("teacherLabel")) + '</label><select id="previewTeacher"><option value="">' + esc(t("adm_selectTeacher")) + "</option>" + list.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + " (" + esc(u.phone || "") + ")</option>"; }).join("") + "</select>" +
      '<div id="previewBox"><div class="empty-state"><strong>' + esc(t("adm_previewEmpty")) + "</strong></div></div></div></div>";
    $("#previewTeacher").addEventListener("change", async function (e) {
      var id = e.target.value;
      var box = $("#previewBox");
      if (!id) { box.innerHTML = '<div class="empty-state"><strong>' + esc(t("adm_previewEmpty")) + "</strong></div>"; return; }
      box.innerHTML = loadingHtml();
      try {
        var data = await api("/api/admin/teachers/" + id + "/preview");
        renderPreview(box, data, id);
      } catch (err) { box.innerHTML = '<div class="error">' + esc(err.message) + "</div>"; }
    });
  }
  function renderPreview(box, data, teacherId) {
    var teacher = data.teacher || {};
    var students = data.students || [];
    var attendance = data.attendance || [];
    var homework = data.homework || [];
    var diary = data.diary || [];
    var timetable = data.timetable || [];
    var logs = data.teachingLogs || data.teaching_logs || [];
    var files = data.notesFiles || data.notes_files || [];
    var threads = data.threads || [];
    async function reload() {
      try { var d = await api("/api/admin/teachers/" + teacherId + "/preview"); renderPreview(box, d, teacherId); }
      catch (e) { box.innerHTML = '<div class="error">' + esc(e.message) + "</div>"; }
    }
    var studentRowsHtml = students.length ? students.map(function (s) {
      var a = s.attendanceThisMonth || s.attendance_this_month || s.attendance || null;
      var att = a ? '<p class="att-summary"><span class="att-label">' + esc(t("attendanceThisMonth")) + ':</span> ' +
        '<span class="att-chip">' + esc(t("attPresent")) + " " + (a.present || 0) + '</span>' +
        '<span class="att-chip">' + esc(t("attAbsent")) + " " + (a.absent || 0) + '</span>' +
        '<span class="att-chip">' + esc(t("attLate")) + " " + (a.late || 0) + '</span>' +
        '<span class="att-chip">' + esc(t("attLeave")) + " " + (a.leave || 0) + "</span></p>" : "";
      return '<div class="student-row"><h4>' + esc(s.name) + "</h4>" +
        '<p class="student-meta">' + esc(t("classLabel")) + ": " + esc(s.className || s.class_name || "") + "<br>" +
        esc(t("parent")) + ": " + (s.parentName ? esc(s.parentName) + ", " + '<span class="nowrap">' + esc(s.parentPhone || t("noPhone")) + '</span>' : esc(t("noParentLinked"))) + "</p>" + att + "</div>";
    }).join("") : '<div class="empty-state"><strong>' + esc(t("noStudentsYet")) + '</strong><p>' + esc(t("adm_studentsEmptySub")) + "</p></div>";
    var attHtml = attendance.length ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t("dateLabel")) + '</th><th>' + esc(t("thStudent")) + '</th><th>' + esc(t("statusLabel")) + '</th><th>' + esc(t("thMarked")) + '</th><th></th></tr></thead><tbody>' +
      attendance.map(function (a) {
        return "<tr><td>" + fmtDate(a.date) + "</td><td>" + esc(a.studentName || a.student_name || "") + '</td><td><span class="status-' + esc(a.status) + '">' + esc(attLabel(a.status)) + "</span></td><td>" + markedLineHtml(a) + "</td>" +
          '<td><button class="btn btn-danger btn-small" data-del-att="' + a.id + '">' + esc(t("deleteLabel")) + "</button></td></tr>";
      }).join("") + "</tbody></table></div>" : '<div class="empty-state"><strong>' + esc(t("noAttendanceRows")) + "</strong></div>";
    var filesHtml = notesFileRows(files, true);
    var threadsHtml = threads.length ? threads.map(function (th) {
      return '<div class="list-row"><div><strong>' + esc(th.otherName || "") + '</strong> (' + esc(roleLabel(th.otherRole)) + ')<br><span class="muted">' + esc(th.lastMessage || "") + " | " + fmtDateTime(th.lastAt) + '</span></div><div class="actions"><button class="btn btn-small" data-preview-thread="' + teacherId + ":" + th.otherUserId + '" data-thread-label="' + esc((teacher.name || "") + " " + t("andWord") + " " + (th.otherName || "")) + '">' + esc(t("adm_open")) + "</button></div></div>";
    }).join("") : '<div class="empty-state"><strong>' + esc(t("noThreadsYet")) + "</strong></div>";
    box.innerHTML =
      '<div class="preview-banner banner" role="status">' + esc(t("previewBanner")) + "</div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(teacher.name || "") + '</h3></div><div class="card-body"><p class="muted">' + '<span class="nowrap">' + esc(teacher.phone || "") + '</span>' + (teacher.email ? " | " + esc(teacher.email) : "") + "</p></div></div>" +
      '<div class="card my-students"><div class="card-head"><h3 class="card-title">' + esc(t("myStudents")) + " (" + students.length + ")</h3></div><div class=\"card-body\">" + studentRowsHtml + "</div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("attendanceHistory")) + '</h3></div><div class="card-body">' + attHtml + "</div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("tabHomework")) + '</h3></div><div class="card-body">' + homeworkRows(homework, undefined, undefined, true) + "</div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("tabDiary")) + '</h3></div><div class="card-body">' + diaryRows(diary, undefined, undefined, true) + "</div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("tabTimetable")) + '</h3></div><div class="card-body">' + timetableRows(timetable, false) + "</div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("whatITaught")) + '</h3></div><div class="card-body">' + teachingLogRows(logs, true) + "</div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("myNotes")) + '</h3></div><div class="card-body">' + filesHtml + "</div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("allThreads")) + '</h3></div><div class="card-body">' + threadsHtml + '<div id="previewThreadBox"></div></div></div>';
    bindAdminDeletes(box, reload);
    bindDownloadButtons(box);
    box.querySelectorAll("[data-preview-thread]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var parts = btn.getAttribute("data-preview-thread").split(":");
        openAdminThread($("#previewThreadBox"), parts[0], parts[1], btn.getAttribute("data-thread-label"));
      });
    });
  }

  /* Records backup: automatic daily snapshots first, then the Google
     Drive one-click backup, then the existing manual full download and
     per-register CSV downloads. The snapshot and Drive lists are fetched
     first so the manual section still renders even if either list fails
     to load. The Drive list endpoint reports connected: false when Drive
     is not set up yet; that shows a calm note, never a raw error. */
  async function adminBackup(body) {
    var auto = null;
    var autoError = null;
    var driveData = null;
    var driveError = null;
    var driveConnected = true;
    var results = await Promise.all([
      api("/api/admin/backups").catch(function (e) { autoError = e; return null; }),
      api("/api/admin/drive/backups").catch(function (e) { driveError = e; return null; })
    ]);
    auto = results[0];
    driveData = results[1];
    var driveFiles = (driveData && driveData.files) || [];
    if (driveData && driveData.connected === false) driveConnected = false;
    if (driveError) {
      /* The list call failed, so ask the status endpoint whether Drive is
         simply not connected yet. A failed status check keeps the real
         error visible instead of guessing. */
      try { var st = await api("/api/admin/drive/status"); driveConnected = !!st.connected; } catch (e2) { driveConnected = true; }
    }
    var backups = (auto && auto.backups) || [];
    var latest = backups.length ? backups[0] : null;
    /* Compact per-snapshot summary: total rows plus the 3 biggest tables. */
    function snapshotSummary(b) {
      var tables = b.tables || {};
      var total = 0;
      var entries = Object.keys(tables).map(function (name) {
        var n = Number(tables[name]) || 0;
        total += n;
        return { name: name, count: n };
      });
      entries.sort(function (a, c) { return c.count - a.count; });
      var top = entries.slice(0, 3).map(function (e2) { return e2.name + " " + e2.count.toLocaleString(); }).join(", ");
      return { total: total, top: top };
    }
    var rowsHtml;
    if (autoError) {
      rowsHtml = "";
    } else if (!backups.length) {
      rowsHtml = '<div class="empty-state"><strong>' + esc(t("autoBackupNone")) + "</strong><p>" + esc(t("autoBackupNoneSub")) + "</p></div>";
    } else {
      rowsHtml = "<h3>" + esc(t("autoBackupList")) + "</h3>" + backups.map(function (b) {
        var s = snapshotSummary(b);
        return '<div class="list-row"><div><strong>' + esc(fmtDateTime(b.createdAt || b.created_at)) + "</strong><br>" +
          '<span class="muted">' + s.total.toLocaleString() + " " + esc(t("autoBackupRecords")) + (s.top ? ": " + esc(s.top) : "") + "</span></div>" +
          '<div class="actions"><button class="btn btn-danger btn-small" type="button" data-restore="' + esc(b.id) + '">' + esc(t("autoBackupRestore")) + "</button></div></div>";
      }).join("");
    }
    /* Drive backup list, newest first as the server returns it. Each file
       has a Restore button that calls POST /api/admin/drive/restore. */
    function driveRowsHtml(files, connected) {
      if (!connected) return '<div class="empty-state"><p>' + esc(t("driveNotConnected")) + "</p></div>";
      if (!files.length) return '<div class="empty-state"><strong>' + esc(t("driveNone")) + "</strong></div>";
      return "<h3>" + esc(t("driveList")) + "</h3>" + files.map(function (f) {
        var size = fmtFileSize(f.size);
        return '<div class="list-row"><div><strong>' + esc(f.name || "") + "</strong><br>" +
          '<span class="muted"><span class="nowrap">' + esc(fmtDateTime(f.createdTime)) + "</span>" + (size ? " " + esc(size) : "") + "</span></div>" +
          '<div class="actions"><button class="btn btn-danger btn-small" type="button" data-drive-restore="' + esc(f.id) + '">' + esc(t("driveRestore")) + "</button></div></div>";
      }).join("");
    }
    /* Restore one Drive backup: confirm first, then disable the button
       while the restore runs, exactly like the snapshot restore below.
       Success shows a toast and re-renders the Records tab; failure shows
       the server's real error above the Drive card. */
    function bindDriveRestoreButtons(scope) {
      scope.querySelectorAll("[data-drive-restore]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          if (!confirmAction(t("driveRestoreConfirm"))) return;
          var fileId = btn.getAttribute("data-drive-restore");
          btn.disabled = true;
          try {
            await api("/api/admin/drive/restore", { method: "POST", body: { fileId: fileId } });
            toast(t("driveRestored"));
            renderAdmin("backup");
          } catch (e) { fieldError($("#driveMsg"), e); }
          finally { btn.disabled = false; }
        });
      });
    }
    /* Re-fetch just the Drive list after a successful upload, so the new
       file appears without wiping the success message above it. */
    async function refreshDriveList() {
      var box = $("#driveList");
      if (!box) return;
      box.innerHTML = loadingHtml();
      try {
        var d = await api("/api/admin/drive/backups");
        box.innerHTML = driveRowsHtml((d && d.files) || [], d ? d.connected !== false : true);
        bindDriveRestoreButtons(box);
      } catch (e) { box.innerHTML = ""; fieldError(box, e); }
    }
    var driveListHtml;
    if (!driveConnected) driveListHtml = driveRowsHtml([], false);
    else if (driveError) driveListHtml = "";
    else driveListHtml = driveRowsHtml(driveFiles, true);
    body.innerHTML = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("autoBackupTitle")) + '</h3><p class="card-sub">' + esc(t("adm_backupSub")) + '</p></div><div class="card-body">' +
      "<p>" + esc(t("autoBackupHint")) + '</p><div id="autoBackupMsg"></div>' +
      '<p><button class="btn btn-gold" type="button" id="backupNowBtn">' + esc(t("autoBackupNow")) + "</button></p>" +
      (latest ? "<p><strong>" + esc(t("autoBackupLatest")) + ":</strong> " + '<span class="nowrap">' + esc(fmtDateTime(latest.createdAt || latest.created_at)) + "</span></p>" : "") +
      rowsHtml + "</div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("driveTitle")) + '</h3><p class="card-sub">' + esc(t("driveSub")) + '</p></div><div class="card-body">' +
      "<p>" + esc(t("driveHint")) + '</p><div id="driveMsg"></div>' +
      '<p><button class="btn btn-gold" type="button" id="driveBackupBtn">' + esc(t("driveButton")) + "</button></p>" +
      '<div id="driveList">' + driveListHtml + "</div></div></div>" +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("adm_manualTitle")) + '</h3><p class="card-sub">' + esc(t("adm_manualSub")) + '</p></div><div class="card-body">' +
      '<div id="backupMsg"></div>' +
      '<p><button class="btn btn-gold" type="button" id="fullBackupBtn">' + esc(t("backupDownloadFull")) + '</button></p>' +
      '<h3 class="card-title">' + esc(t("adm_csvTitle")) + '</h3><div class="actions">' +
      BACKUP_REGISTERS.map(function (r) { return '<button class="btn btn-outline btn-small" data-csv="' + r + '">' + esc(r) + ".csv</button>"; }).join("") +
      "</div></div></div>";
    if (autoError) fieldError($("#autoBackupMsg"), autoError);
    if (driveError && driveConnected) fieldError($("#driveList"), driveError);
    $("#backupNowBtn").addEventListener("click", async function () {
      var btn = $("#backupNowBtn");
      if (btn.disabled) return;
      btn.disabled = true;
      var oldLabel = btn.textContent;
      btn.textContent = t("driveWorking");
      try {
        var result = await api("/api/admin/backups/run", { method: "POST" });
        var snap = (result && result.backup) || {};
        toast(t("autoBackupNowDone") + " " + fmtDateTime(snap.createdAt || snap.created_at));
        renderAdmin("backup");
      } catch (e) { fieldError($("#autoBackupMsg"), e); btn.disabled = false; btn.textContent = oldLabel; }
    });
    /* One-click Drive backup: the button stays disabled with a working
       label until the upload finishes, so it can never look like it
       worked when it did not. On success the file name, time and Drive
       link stay visible above the list, which refreshes in place. */
    $("#driveBackupBtn").addEventListener("click", async function () {
      var btn = $("#driveBackupBtn");
      var oldLabel = btn.textContent;
      btn.disabled = true;
      btn.textContent = t("driveWorking");
      try {
        var driveResult = await api("/api/admin/drive/backup", { method: "POST" });
        var file = (driveResult && driveResult.file) || {};
        var msg = t("driveDone") + (file.name ? " " + file.name : "") + (file.createdTime ? " " + fmtDateTime(file.createdTime) : "");
        $("#driveMsg").innerHTML = '<div class="success">' + esc(msg) +
          (file.webViewLink ? ' <a href="' + esc(file.webViewLink) + '" target="_blank" rel="noopener">' + esc(t("driveView")) + "</a>" : "") + "</div>";
        await refreshDriveList();
      } catch (e) { fieldError($("#driveMsg"), e); }
      finally { btn.disabled = false; btn.textContent = oldLabel; }
    });
    body.querySelectorAll("[data-restore]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("autoBackupRestoreConfirm"))) return;
        var id = btn.getAttribute("data-restore");
        try {
          await api("/api/admin/backups/" + id + "/restore", { method: "POST" });
          toast(t("autoBackupRestored"));
          renderAdmin("backup");
        } catch (e) { fieldError($("#autoBackupMsg"), e); }
      });
    });
    bindDriveRestoreButtons(body);
    $("#fullBackupBtn").addEventListener("click", async function () {
      var btn = $("#fullBackupBtn");
      if (btn.disabled) return;
      btn.disabled = true;
      var oldLabel = btn.textContent;
      btn.textContent = t("driveWorking");
      try { var data = await api("/api/admin/backup"); downloadJson(data, "dar-e-ilm-full-backup-" + todayStr() + ".json"); toast(t("fullBackupDownloaded")); }
      catch (e) { fieldError($("#backupMsg"), e); }
      finally { btn.disabled = false; btn.textContent = oldLabel; }
    });
    body.querySelectorAll("[data-csv]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (btn.disabled) return;
        var reg = btn.getAttribute("data-csv");
        btn.disabled = true;
        try { await apiCsv("/api/admin/backup/" + reg + ".csv", "dar-e-ilm-" + reg + "-" + todayStr() + ".csv"); toast(t("regDownloaded", { reg: reg })); }
        catch (e) { fieldError($("#backupMsg"), e); }
        finally { btn.disabled = false; }
      });
    });
  }


  /* My Students: the one shared student list for a teacher.
     GET /api/students returns, for a teacher, only the students in their
     assigned classes, sorted by class name then student name. This helper
     returns that order exactly, with no extra sorting, and both My Students
     and the attendance screen use it, so both screens show the same
     children in the same order. Each student may also carry parent_name
     and parent_phone (either may be null) and attendance { month, present,
     absent, late, leave, total, percent } (percent may be null). */
  async function fetchMyStudents() {
    var data = await api("/api/students");
    return data.students || [];
  }
  /* A teacher's own assigned classes. The /api/teacher/classes endpoint
     reads teacher_classes; if it is not live yet, fall back to the classes
     of the teacher's own students. */
  async function fetchMyClasses() {
    try {
      var d = await api("/api/teacher/classes");
      if (d && d.classes && d.classes.length) return d.classes;
    } catch (e) { /* fall through to the student-derived list */ }
    var students = await fetchMyStudents();
    var ids = Array.from(new Set(students.map(function (s) { return s.class_id; })));
    var all = await api("/api/classes");
    return (all.classes || []).filter(function (c) { return ids.indexOf(c.id) !== -1; });
  }
  function studentAttendanceHtml(s) {
    var a = s.attendance || null;
    var label = '<span class="att-label">' + esc(t("attendanceThisMonth")) + (a && a.month ? " (" + esc(a.month) + ")" : "") + ":</span> ";
    if (!a || !a.total) {
      return '<p class="att-summary">' + label + '<span class="muted">' + esc(t("noAttendanceYet")) + "</span></p>";
    }
    var pct = (a.percent === null || a.percent === undefined) ? esc(t("noAttendanceYet")) : esc(a.percent) + "%";
    return '<p class="att-summary">' + label +
      '<span class="att-chip">' + esc(t("attPresent")) + " " + (a.present || 0) + "</span>" +
      '<span class="att-chip">' + esc(t("attAbsent")) + " " + (a.absent || 0) + "</span>" +
      '<span class="att-chip">' + esc(t("attLate")) + " " + (a.late || 0) + "</span>" +
      '<span class="att-chip">' + esc(t("attLeave")) + " " + (a.leave || 0) + "</span>" +
      '<span class="att-percent">' + pct + "</span></p>";
  }
  function myStudentsHtml(list) {
    var rows;
    if (!list.length) {
      rows = "<p>" + esc(t("noStudentsYet")) + "</p>";
    } else {
      rows = list.map(function (s) {
        var parentLine = s.parent_name
          ? esc(s.parent_name) + ", " + (s.parent_phone ? '<span class="nowrap">' + esc(s.parent_phone) + '</span>' : esc(t("noPhone")))
          : esc(t("noParentLinked"));
        return '<div class="student-row"><h4>' + esc(s.name) + "</h4>" +
          '<p class="student-meta"><span>' + esc(t("classLabel")) + "</span>: " + esc(s.class_name || "") + "<br>" +
          '<span>' + esc(t("parent")) + "</span>: " + parentLine + "</p>" +
          studentAttendanceHtml(s) + "</div>";
      }).join("");
    }
    return '<div class="card my-students" id="myStudents"><h3 data-i18n="myStudents">' + esc(t("myStudents")) + " (" + list.length + ")</h3>" +
      '<p class="muted">' + esc(t("myStudentsSub")) + "</p>" + rows + "</div>";
  }

  /* TEACHER DASHBOARD */
  /* Design system helpers for teacher and parent screens. Markup only. */
  function sectionHeadHtml(title, sub) {
    return '<div class="section-head"><h3 class="card-title">' + esc(title) + "</h3>" + (sub ? '<p class="card-sub">' + esc(sub) + "</p>" : "") + "</div>";
  }
  /* Translated attendance status and role labels. Use these everywhere a
     status or role is rendered, never the raw English word. */
  function attLabel(status) {
    var s = String(status || "");
    if (s === "Present") return t("attPresent");
    if (s === "Absent") return t("attAbsent");
    if (s === "Late") return t("attLate");
    if (s === "Leave") return t("attLeave");
    return s;
  }
  function roleLabel(role) {
    if (role === "admin") return t("roleAdmin");
    if (role === "teacher") return t("roleTeacher");
    if (role === "parent") return t("roleParent");
    return role || "";
  }
  function attPill(status) {
    var s = String(status || "");
    var cls = s === "Present" ? "pill-green" : s === "Absent" ? "pill-red" : s === "Late" ? "pill-amber" : "pill-grey";
    return '<span class="pill ' + cls + '">' + esc(attLabel(s)) + "</span>";
  }
  function emptyStateHtml(title, next) {
    return '<div class="empty-state"><strong>' + esc(title) + "</strong>" + (next ? "<span>" + esc(next) + "</span>" : "") + "</div>";
  }
  async function renderTeacher(tab) {
    function teacherTabsDef(unreadTotal) {
      return [
        { id: "myday", label: t("tabMyDay") },
        { id: "attendance", label: t("tabAttendance") },
        { id: "fees", label: t("fees") },
        { id: "homework", label: t("tabHomework") },
        { id: "exams", label: t("tabExams") },
        { id: "diary", label: t("tabDiary") },
        { id: "teaching", label: t("whatITaught") },
        { id: "notes", label: t("myNotes") },
        { id: "courses", label: t("myCourses") },
        { id: "notices", label: t("tabNotices") },
        { id: "timetable", label: t("tabTimetable") },
        { id: "instructions", label: t("tabInstructions") },
        { id: "messages", label: t("tabMessages"), badge: unreadTotal || null }
      ];
    }
    function renderTeacherTabs(unreadTotal) {
      var tabsEl = $("#teacherTabs");
      if (!tabsEl) return;
      tabsEl.innerHTML = tabsHtml("#/teacher", teacherTabsDef(unreadTotal), tab);
      bindTabs("/teacher");
    }
    /* The tab bar renders at once and stays visible; only the tab body shows loading. */
    viewEl.innerHTML = dashHead(t("tch_dashTitle"), t("tch_dashSub")) +
      '<div class="tabbar" id="teacherTabs"></div><div id="teacherBody">' + loadingHtml() + "</div>" + (tab === "myday" ? myEmailCardHtml() : "") + changePasswordCard();
    bindChangePassword();
    if (tab === "myday") bindMyEmailCard();
    renderTeacherTabs(null);
    var body = $("#teacherBody");
    /* Unread count loads in the background and only refreshes the tab bar. */
    (async function () {
      try { var th = await api("/api/messages/threads"); renderTeacherTabs(th.unreadTotal || 0); } catch (e) { /* Tabs stay visible without a badge. */ }
    })();
    try {
      if (tab === "myday") await teacherMyDay(body);
      else if (tab === "attendance") await teacherAttendance(body);
      else if (tab === "fees") await teacherFees(body);
      else if (tab === "homework") await teacherHomework(body);
      else if (tab === "exams") await teacherExams(body);
      else if (tab === "diary") await teacherDiary(body);
      else if (tab === "teaching") await teacherTeachingLogs(body);
      else if (tab === "notes") await teacherNotes(body);
      else if (tab === "courses") await teacherCourses(body);
      else if (tab === "notices") await teacherNotices(body);
      else if (tab === "timetable") await teacherTimetable(body);
      else if (tab === "instructions") await teacherInstructions(body);
      else if (tab === "messages") await teacherMessages(body);
      else await teacherMyDay(body);
    } catch (e) {
      body.innerHTML = '<div class="card"><div class="card-body"><div class="error" role="alert">' + esc(humanError(e.message)) + '</div><p><button class="btn" id="teacherRetryBtn">' + esc(t("retry")) + "</button></p></div></div>";
      var teacherRetryBtn = $("#teacherRetryBtn");
      if (teacherRetryBtn) teacherRetryBtn.addEventListener("click", function () { renderTeacher(tab); });
    }
  }

  async function teacherMyDay(body) {
    var me = getUser();
    var data = await api("/api/timetable/my-day");
    var lectures = data.lectures || [];
    var staff = null;
    var staffError = false;
    try { staff = await api("/api/staff-attendance/teacher/" + me.id + "?month=" + monthStr()); } catch (e) { staff = null; staffError = true; }
    /* Today's own check-in, so the button shows its real state. */
    var todayCheckin = null;
    try { var dayData = await api("/api/staff-attendance/teacher/" + me.id + "/day/" + todayStr()); todayCheckin = dayData.record || null; } catch (e) { todayCheckin = null; }
    var myStudents = [];
    var myStudentsError = null;
    try { myStudents = await fetchMyStudents(); } catch (e) { myStudentsError = e; }
    body.innerHTML = (myStudentsError
      ? '<div class="card my-students" id="myStudents"><h3 data-i18n="myStudents">' + esc(t("myStudents")) + '</h3><div class="error" role="alert">' + esc(humanError(myStudentsError.message)) + "</div></div>"
      : myStudentsHtml(myStudents)) +
      '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(t("tch_myDay")) + ", " + esc(data.day || weekdayName(todayStr())) + ", " + fmtDate(data.date || todayStr()) + '</h3></div><div class="card-body">' +
      '<div id="checkinMsg"></div>' +
      (todayCheckin
        ? '<p><button class="btn btn-gold" type="button" id="checkinBtn" disabled>' + esc(t("tch_checkIn")) + '</button> <span class="success-inline">' + esc(t("checkedInToday", { time: fmtDateTime(todayCheckin.markedAt || todayCheckin.marked_at || "") })) + "</span></p>"
        : '<p><button class="btn btn-gold" type="button" id="checkinBtn">' + esc(t("tch_checkIn")) + '</button> <span class="muted">' + esc(t("tch_checkInHint")) + "</span></p>") +
      (lectures.length ? lectures.map(function (l) { return '<div class="list-row"><div><strong>' + esc(l.subject) + '</strong> ' + esc(l.class_name || "") + '<br><span class="muted">' + esc(l.start_time) + " " + esc(t("timeTo")) + " " + esc(l.end_time) + "</span></div></div>"; }).join("") + '<p><a href="#/teacher?tab=attendance">' + esc(t("tch_goAttendance")) + "</a></p>" : emptyStateHtml(t("tch_noLectures"), t("tch_noLecturesNext"))) +
      (staff && staff.counts ? '<div class="section-head"><h3 class="card-title">' + esc(t("tch_staffMonth")) + '</h3></div><div class="stat-grid">' +
        '<div class="stat-card"><span class="stat-num">' + (staff.counts.Present || 0) + '</span><span class="stat-label">' + esc(t("attPresent")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + (staff.counts.Absent || 0) + '</span><span class="stat-label">' + esc(t("attAbsent")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + (staff.counts.Late || 0) + '</span><span class="stat-label">' + esc(t("attLate")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + (staff.counts.Leave || 0) + '</span><span class="stat-label">' + esc(t("attLeave")) + "</span></div></div>" : staffError ? '<p class="muted">' + esc(t("staffMonthUnavailable")) + "</p>" : "") +
      "</div></div>";
    var checkinBtn = $("#checkinBtn");
    if (checkinBtn && !checkinBtn.disabled) checkinBtn.addEventListener("click", async function () {
      if (checkinBtn.disabled) return;
      checkinBtn.disabled = true;
      try { await api("/api/staff-attendance", { method: "POST", body: { teacherId: me.id, date: todayStr(), status: "Present" } }); fieldSuccess($("#checkinMsg"), t("checkedIn")); renderTeacher("myday"); }
      catch (e) { fieldError($("#checkinMsg"), e); checkinBtn.disabled = false; }
    });
  }

  async function teacherAttendance(body) {
    var classes = await api("/api/classes");
    /* Same shared list as My Students, in the same API order. The class
       list below is filtered from this list, never re-fetched or re-sorted,
       so attendance is marked for exactly the children shown in My Students. */
    var myStudents = await fetchMyStudents();
    var students = { students: myStudents };
    /* A teacher only sees their own classes, so filter the class list to classes with students they can see. */
    var myClassIds = Array.from(new Set((students.students || []).map(function (s) { return s.class_id; })));
    var myClasses = (classes.classes || []).filter(function (c) { return myClassIds.indexOf(c.id) !== -1; });
    if (!myClasses.length) {
      body.innerHTML = '<div class="card"><div class="section-head"><h3 class="card-title">' + esc(t("tch_attTitle")) + '</h3><p class="card-sub">' + esc(t("sameAsMyStudents")) + "</p></div>" + emptyStateHtml(t("tch_noStudentsClass")) + "</div>";
      return;
    }
    body.innerHTML = '<div class="card"><div class="section-head"><h3 class="card-title">' + esc(t("tch_attTitle")) + '</h3><p class="card-sub">' + esc(t("sameAsMyStudents")) + "</p></div>" + '<div id="attMsg"></div>' +
      '<div class="form-grid grid-2"><div><label for="attClass">' + esc(t("classLabel")) + '</label><select id="attClass">' + classOptions(null, myClasses) + '</select></div>' +
      '<div><label for="attDate">' + esc(t("tch_date")) + '</label><input id="attDate" type="date" value="' + todayStr() + '"></div></div>' +
      '<p><button class="btn" type="button" id="attLoad">' + esc(t("tch_loadStudents")) + '</button> <button class="btn btn-gold" type="button" id="attAllPresent">' + esc(t("tch_markAllPresent")) + "</button></p>" +
      '<div id="attList">' + emptyStateHtml(t("tch_pickClassLoad")) + "</div>" +
      '<div id="attHistory"></div>' +
      '<p><button class="btn btn-gold" type="button" id="attSave">' + esc(t("tch_saveAttendance")) + "</button></p></div>" +
      '<div class="card">' + sectionHeadHtml(t("tch_monthlySummary")) + '<div id="attMonthMsg"></div><div class="field-row"><input id="attMonth" type="month" value="' + monthStr() + '"><button class="btn" type="button" id="attMonthBtn">' + esc(t("tch_viewMonth")) + '</button></div><div id="attMonthResult"></div></div>';
    var marks = {};
    /* The class and date the list on screen was actually loaded for.
       Save posts this snapshot, never the live selects, so a change
       made while the list was loading cannot file marks under the
       wrong date or class. */
    var loadedClassId = null, loadedDate = null, loadFailed = false;
    async function loadStudents() {
      var classId = $("#attClass").value;
      var date = $("#attDate").value;
      if (!classId) { $("#attList").innerHTML = emptyStateHtml(t("tch_pickClassFirst")); return; }
      $("#attList").innerHTML = loadingHtml();
      /* Filter the shared My Students list, in its original order. No
         separate fetch and no separate sorting, so this is exactly the
         My Students list for this class. */
      var list = myStudents.filter(function (s) { return String(s.class_id) === String(classId); });
      marks = {};
      list.forEach(function (s) { marks[s.id] = "Present"; });
      var existing;
      try {
        existing = await api("/api/attendance?classId=" + classId + "&date=" + date);
      } catch (e) {
        /* Never swallow a failed fetch: the list would look like no marks
           exist and Save would overwrite real marks with all-Present. */
        loadFailed = true;
        loadedClassId = null; loadedDate = null;
        $("#attList").innerHTML = '<div class="error" role="alert">' + esc(humanError(e.message)) + '</div><p><button class="btn" id="attRetryBtn">' + esc(t("retry")) + "</button></p>";
        $("#attHistory").innerHTML = "";
        var retryBtn = $("#attRetryBtn");
        if (retryBtn) retryBtn.addEventListener("click", function () { loadStudents().catch(function (err) { fieldError($("#attMsg"), err); }); });
        return;
      }
      loadFailed = false;
      loadedClassId = classId; loadedDate = date;
      (existing.attendance || []).forEach(function (a) { marks[a.student_id] = a.status; });
      $("#attList").innerHTML = list.length ? list.map(function (s) {
        return '<div class="list-row"><div><strong>' + esc(s.name) + '</strong></div><div class="attendance-btns" data-student="' + s.id + '">' +
          ATTENDANCE.map(function (st) { return '<button type="button" class="btn btn-outline" data-status="' + st + '" aria-pressed="' + (marks[s.id] === st) + '">' + esc(t("att" + st)) + "</button>"; }).join("") + "</div></div>";
      }).join("") : emptyStateHtml(t("tch_noStudentsClass"));
      $("#attList").querySelectorAll(".attendance-btns button").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var sid = btn.parentElement.getAttribute("data-student");
          marks[sid] = btn.getAttribute("data-status");
          btn.parentElement.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        });
      });
      var hist = existing.attendance || [];
      $("#attHistory").innerHTML = hist.length ? '<div class="section-head"><h3 class="card-title">' + esc(t("attendanceHistory")) + '</h3></div><div class="table-wrap"><table><thead><tr><th>' + esc(t("thStudent")) + '</th><th>' + esc(t("statusLabel")) + '</th><th>' + esc(t("thMarked")) + '</th></tr></thead><tbody>' +
        hist.map(function (a) {
          var stu = list.find(function (s) { return String(s.id) === String(a.student_id); });
          return "<tr><td>" + esc(a.studentName || a.student_name || (stu ? stu.name : "")) + "</td><td>" + attPill(a.status) + "</td><td>" + markedLineHtml(a) + "</td></tr>";
        }).join("") + "</tbody></table></div>" : '<div class="section-head"><h3 class="card-title">' + esc(t("attendanceHistory")) + '</h3></div>' + emptyStateHtml(t("noAttendanceSaved"));
    }
    $("#attLoad").addEventListener("click", function () { loadStudents().catch(function (e) { fieldError($("#attMsg"), e); }); });
    /* Changing class or date reloads the list, so the marks on screen
       always belong to the class and date shown above them. */
    $("#attClass").addEventListener("change", function () { loadStudents().catch(function (e) { fieldError($("#attMsg"), e); }); });
    $("#attDate").addEventListener("change", function () { loadStudents().catch(function (e) { fieldError($("#attMsg"), e); }); });
    $("#attAllPresent").addEventListener("click", async function () {
      var btn = $("#attAllPresent");
      if (btn.disabled) return;
      var classId = $("#attClass").value;
      if (!classId) { fieldError($("#attMsg"), new Error(t("tch_pickClassFirst"))); return; }
      if (!confirmAction(t("confirmMarkAllPresent"))) return;
      btn.disabled = true;
      try { await api("/api/attendance", { method: "POST", body: { classId: Number(classId), date: $("#attDate").value, markAllPresent: true } }); fieldSuccess($("#attMsg"), t("allPresent")); await loadStudents(); }
      catch (e) { fieldError($("#attMsg"), e); }
      finally { btn.disabled = false; }
    });
    $("#attSave").addEventListener("click", async function () {
      var btn = $("#attSave");
      if (btn.disabled) return;
      if (loadFailed || !loadedClassId) { fieldError($("#attMsg"), new Error(t("tch_loadFirst"))); return; }
      if (String($("#attClass").value) !== String(loadedClassId) || $("#attDate").value !== loadedDate) { fieldError($("#attMsg"), new Error(t("tch_loadFirst"))); return; }
      var entries = Object.keys(marks).map(function (sid) { return { studentId: Number(sid), status: marks[sid] }; });
      if (!entries.length) { fieldError($("#attMsg"), new Error(t("tch_loadFirst"))); return; }
      btn.disabled = true;
      try { var r = await api("/api/attendance", { method: "POST", body: { classId: Number(loadedClassId), date: loadedDate, entries: entries } }); fieldSuccess($("#attMsg"), t("attendanceSaved", { n: r.marked || entries.length })); await loadStudents(); }
      catch (e) { fieldError($("#attMsg"), e); }
      finally { btn.disabled = false; }
    });
    $("#attMonthBtn").addEventListener("click", async function () {
      var classId = $("#attClass").value;
      if (!classId) { fieldError($("#attMonthMsg"), new Error(t("tch_pickClassFirst"))); return; }
      var d;
      try {
        d = await api("/api/attendance/monthly?classId=" + classId + "&month=" + $("#attMonth").value);
      } catch (e) { fieldError($("#attMonthMsg"), e); return; }
      $("#attMonthResult").innerHTML = (d.summary || []).length
        ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t("thStudent")) + '</th><th>' + esc(t("attPresent")) + '</th><th>' + esc(t("attAbsent")) + '</th><th>' + esc(t("attLate")) + '</th><th>' + esc(t("attLeave")) + '</th><th>' + esc(t("par_totalWord")) + '</th></tr></thead><tbody>' +
          d.summary.map(function (s) { return "<tr><td>" + esc(s.name) + "</td><td>" + s.Present + "</td><td>" + s.Absent + "</td><td>" + s.Late + "</td><td>" + s.Leave + "</td><td>" + s.total + "</td></tr>"; }).join("") + "</tbody></table></div>"
        : emptyStateHtml(t("tch_noAttMonth"));
    });
    if (myClasses.length === 1) { $("#attClass").value = String(myClasses[0].id); loadStudents().catch(function (e) { fieldError($("#attMsg"), e); }); }
  }

  /* TEACHER, Fees: who paid in my classes, per month, plus record payments
     for my own classes. Every payment re-fetches and re-renders at once,
     so the paid/unpaid state and the totals change right away. */
  async function teacherFees(body) {
    var period = monthStr();
    var teacherFeeClasses = [];
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("fees"), t("tch_feeHint")) + '<div id="teacherFeeMsg"></div>' +
      '<label for="teacherFeePeriod">' + esc(t("feePeriod")) + '</label><input id="teacherFeePeriod" type="month" value="' + esc(period) + '">' +
      '<div id="teacherFeeBox">' + loadingHtml() + "</div></div>" +
      '<div class="card">' + sectionHeadHtml(t("recordPayment"), t("feeTeacherPayHint")) + '<div id="teacherFeePayMsg"></div>' +
      '<form id="teacherFeePayForm" class="fee-form form-grid"><label for="teacherFeePayClass">' + esc(t("classLabel")) + '</label><select id="teacherFeePayClass"><option value="">' + esc(t("feeSelectClass")) + "</option></select>" +
      '<label for="teacherFeePayStudent">' + esc(t("feeStudent")) + '</label><select id="teacherFeePayStudent"><option value="">' + esc(t("feeSelectStudent")) + "</option></select>" +
      '<label for="teacherFeePayPeriod">' + esc(t("feePeriod")) + '</label><input id="teacherFeePayPeriod" type="month" value="' + esc(period) + '" required>' +
      '<label for="teacherFeePayAmount">' + esc(t("feeAmountPaid")) + '</label><input id="teacherFeePayAmount" type="number" min="1" step="1" required>' +
      '<label for="teacherFeePayMethod">' + esc(t("feeMethod")) + '</label><select id="teacherFeePayMethod"><option value="cash">' + esc(t("feeMethodCash")) + '</option><option value="bank">' + esc(t("feeMethodBank")) + '</option><option value="online">' + esc(t("feeMethodOnline")) + '</option><option value="other">' + esc(t("feeMethodOther")) + "</option></select>" +
      '<label for="teacherFeePayReceipt">' + esc(t("feeReceiptNo")) + '</label><input id="teacherFeePayReceipt">' +
      '<label for="teacherFeePayNote">' + esc(t("feeNote")) + '</label><input id="teacherFeePayNote">' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("feeSavePayment")) + "</button></p></form></div>";
    function currentPeriod() {
      var input = $("#teacherFeePeriod");
      return (input && input.value) || monthStr();
    }
    function fillTeacherPayClasses() {
      var sel = $("#teacherFeePayClass");
      if (!sel) return;
      var keep = sel.value;
      sel.innerHTML = '<option value="">' + esc(t("feeSelectClass")) + "</option>" + teacherFeeClasses.map(function (c) {
        return '<option value="' + (c.classId || c.class_id) + '">' + esc(c.className || c.class_name || "") + "</option>";
      }).join("");
      if (keep) sel.value = keep;
    }
    function fillTeacherPayStudents() {
      var classSel = $("#teacherFeePayClass");
      var stuSel = $("#teacherFeePayStudent");
      if (!classSel || !stuSel) return;
      var keep = stuSel.value;
      var cls = teacherFeeClasses.find(function (c) { return String(c.classId || c.class_id) === String(classSel.value); });
      var list = cls ? (cls.students || []) : [];
      stuSel.innerHTML = '<option value="">' + esc(t("feeSelectStudent")) + "</option>" + list.map(function (s) {
        return '<option value="' + (s.studentId || s.student_id) + '">' + esc(s.name || "") + "</option>";
      }).join("");
      if (keep) stuSel.value = keep;
    }
    async function loadTeacherFees(p) {
      var box = $("#teacherFeeBox");
      if (!box) return;
      box.innerHTML = loadingHtml();
      try {
        var data = await api("/api/teacher/fees?period=" + encodeURIComponent(p));
        var classes = data.classes || [];
        teacherFeeClasses = classes;
        fillTeacherPayClasses();
        fillTeacherPayStudents();
        if (!classes.length) { box.innerHTML = '<p class="empty-state">' + esc(t("feeNoFeeInfo")) + "</p>"; return; }
        box.innerHTML = classes.map(function (c) {
          var totals = c.totals || {};
          var students = c.students || [];
          var feeSetAny = students.some(function (s) { return s.feeSet === true; });
          var head = '<div class="card"><div class="card-head"><h3 class="card-title">' + esc(c.className || "") + '</h3></div>';
          if (!feeSetAny && students.length && students.every(function (s) { return s.feeSet === false; })) {
            return head + '<p class="empty-state">' + esc(t("feeNotSet")) + ". " + esc(t("feeNotSetHint")) + "</p></div>";
          }
          var totalsHtml = '<div class="fee-cards">' +
            '<div class="fee-total-card"><strong>' + formatRs(totals.due || 0) + "</strong><span>" + esc(t("feeDue")) + "</span></div>" +
            '<div class="fee-total-card"><strong>' + formatRs(totals.collected || 0) + "</strong><span>" + esc(t("feeCollected")) + "</span></div>" +
            '<div class="fee-total-card"><strong>' + formatRs(totals.pending || 0) + "</strong><span>" + esc(t("feePending")) + "</span></div>" +
            '<div class="fee-total-card"><strong>' + (totals.students || students.length || 0) + "</strong><span>" + esc(t("totalStudents")) + "</span></div></div>";
          if (!students.length) return head + totalsHtml + '<p class="empty-state">' + esc(t("noStudentsYet")) + "</p></div>";
          return head + totalsHtml + '<div class="table-wrap"><table class="fee-table"><thead><tr><th>' + esc(t("feeStudent")) + '</th><th>' + esc(t("feeDue")) + '</th><th>' + esc(t("feePaidAmount")) + '</th><th>' + esc(t("feeStatus")) + '</th><th></th></tr></thead><tbody>' +
            students.map(function (s) {
              var remaining = s.feeSet === false ? 0 : Math.max(0, (Number(s.due) || 0) - (Number(s.paid) || 0));
              var status = String(s.status || "").toLowerCase();
              var markBtn = (remaining > 0 && (status === "unpaid" || status === "partial"))
                ? '<button class="btn btn-gold btn-small" type="button" data-mark-paid-full="' + (s.studentId || s.student_id) + '" data-amount="' + remaining + '">' + esc(t("feeMarkPaidFull")) + " (" + formatRs(remaining) + ")</button>"
                : "";
              return "<tr><td>" + esc(s.name || "") + "</td><td>" + (s.feeSet === false ? esc(t("feeNotSet")) : formatRs(s.due || 0)) + "</td><td>" + formatRs(s.paid || 0) + "</td><td>" + (s.feeSet === false ? '<span class="badge badge-muted">' + esc(t("feeNotSet")) + "</span>" : feeStatusBadge(s.status)) + "</td><td>" + markBtn + "</td></tr>";
            }).join("") + "</tbody></table></div></div>";
        }).join("");
        bindMarkPaidButtons(box, p);
      } catch (e) {
        box.innerHTML = '<div class="error" role="alert">' + esc(humanError(e.message)) + '</div><p><button class="btn" id="teacherFeeRetryBtn">' + esc(t("retry")) + "</button></p>";
        var feeRetryBtn = $("#teacherFeeRetryBtn");
        if (feeRetryBtn) feeRetryBtn.addEventListener("click", function () { loadTeacherFees(currentPeriod()); });
      }
    }
    function bindMarkPaidButtons(box, p) {
      box.querySelectorAll("[data-mark-paid-full]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          var remaining = Number(btn.getAttribute("data-amount") || 0);
          var studentId = btn.getAttribute("data-mark-paid-full");
          if (!studentId || !remaining || remaining <= 0) return;
          if (!confirmAction(t("confirmMarkPaidFull"))) return;
          btn.disabled = true;
          try {
            await api("/api/teacher/fees/payments", { method: "POST", body: { studentId: Number(studentId), period: p, amountPaid: remaining, method: "cash" } });
            toast(t("feePaymentSaved"));
            loadTeacherFees(currentPeriod());
          } catch (e) { fieldError($("#teacherFeeMsg"), e); btn.disabled = false; }
        });
      });
    }
    $("#teacherFeePayClass").addEventListener("change", fillTeacherPayStudents);
    $("#teacherFeePayForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var payBtn = e.target.querySelector('[type="submit"]');
      if (payBtn.disabled) return;
      var studentId = $("#teacherFeePayStudent").value;
      if (!studentId) { fieldError($("#teacherFeePayMsg"), new Error(t("feePickStudentFirst"))); return; }
      var amount = Number($("#teacherFeePayAmount").value);
      if (amount > 10000000) { fieldError($("#teacherFeePayMsg"), new Error(t("feeAmountTooLarge"))); return; }
      if (!amount || amount <= 0) { fieldError($("#teacherFeePayMsg"), new Error(t("feeEnterAmount"))); return; }
      payBtn.disabled = true;
      try {
        await api("/api/teacher/fees/payments", { method: "POST", body: { studentId: Number(studentId), period: $("#teacherFeePayPeriod").value || monthStr(), amountPaid: amount, method: $("#teacherFeePayMethod").value, receiptNo: $("#teacherFeePayReceipt").value.trim() || undefined, note: $("#teacherFeePayNote").value.trim() || undefined } });
        toast(t("feePaymentSaved"));
        e.target.reset();
        $("#teacherFeePayPeriod").value = currentPeriod();
        loadTeacherFees(currentPeriod());
      } catch (err) { fieldError($("#teacherFeePayMsg"), err); }
      finally { payBtn.disabled = false; }
    });
    $("#teacherFeePeriod").addEventListener("change", function (e) {
      var p = e.target.value || monthStr();
      var payPeriod = $("#teacherFeePayPeriod");
      if (payPeriod) payPeriod.value = p;
      loadTeacherFees(p);
    });
    loadTeacherFees(period);
  }

  async function teacherHomework(body) {
    var classes = { classes: await fetchMyClasses() };
    var data = await api("/api/homework");
    var me = getUser();
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("tch_addHomework")) + '<div id="hwMsg"></div>' +
      '<form id="hwForm" class="form-grid"><label for="hwClass">' + esc(t("classLabel")) + '</label><select id="hwClass">' + classOptions(null, classes.classes) + "</select>" +
      '<label for="hwTitle">' + esc(t("tch_title")) + '</label><input id="hwTitle" required>' +
      '<label for="hwDetails">' + esc(t("tch_details")) + '</label><textarea id="hwDetails"></textarea>' +
      '<label for="hwDue">' + esc(t("tch_dueDate")) + '</label><input id="hwDue" type="date">' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("tch_addHomework")) + '</button></p></form></div>' +
      '<div class="card">' + sectionHeadHtml(t("tch_myHomework")) + homeworkRows(data.homework || [], me.id) + "</div>";
    $("#hwForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!Number($("#hwClass").value)) { fieldError($("#hwMsg"), new Error(t("tch_pickClassFirst"))); return; }
      try { await api("/api/homework", { method: "POST", body: { classId: Number($("#hwClass").value), title: $("#hwTitle").value.trim(), details: $("#hwDetails").value.trim(), dueDate: $("#hwDue").value || undefined } }); toast(t("homeworkAdded")); renderTeacher("homework"); }
      catch (err) { fieldError($("#hwMsg"), err); }
    });
    bindHomeworkDelete(body, $("#hwMsg"));
  }
  function homeworkRows(list, myId, canDelete, readOnly) {
    if (!list.length) return emptyStateHtml(t("tch_noHomework"), canDelete === false ? t("par_noHwNext") : readOnly ? undefined : t("tch_noHwNext"));
    var today = todayStr();
    return list.map(function (h) {
      var overdue = h.due_date && h.due_date < today;
      return '<div class="list-row' + (overdue ? " homework-overdue" : "") + '"><div><strong>' + esc(h.title) + "</strong>" + (overdue ? ' <span class="pill pill-red">' + esc(t("overdue")) + "</span>" : "") + '<br>' + esc(h.details || "") + '<br><span class="muted">' + esc(t("tch_due")) + " " + (h.due_date ? fmtDate(h.due_date) : esc(t("tch_noDueDate"))) + " | " + fmtDateTime(h.created_at) + "</span></div>" +
        (canDelete === false ? "" : (myId === undefined || h.teacher_id === myId ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-hw="' + h.id + '">' + esc(t("deleteLabel")) + "</button></div>" : "")) + "</div>";
    }).join("");
  }
  function bindHomeworkDelete(root, msgEl) {
    root.querySelectorAll("[data-del-hw]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("confirmDeleteHomework"))) return;
        try { await api("/api/homework/" + btn.getAttribute("data-del-hw"), { method: "DELETE" }); toast(t("homeworkDeleted")); renderTeacher("homework"); }
        catch (e) { if (msgEl) fieldError(msgEl, e); else toast(humanError(e.message)); }
      });
    });
  }

  async function teacherExams(body) {
    var classes = { classes: await fetchMyClasses() };
    var data = await api("/api/exams");
    var me = getUser();
    var classNameById = {};
    (classes.classes || []).forEach(function (c) { classNameById[c.id] = c.name; });
    function examRowHtml(ex) {
      return '<div class="list-row exam-row" data-class="' + ex.class_id + '"><div><strong>' + esc(ex.title) + '</strong><br><span class="muted">' + esc(classLabel(classNameById[ex.class_id] || "")) + " | " + esc(t("tch_totalMarks")) + " " + esc(ex.total_marks) + " | " + fmtDate(ex.date) + "</span></div>" +
        '<div class="actions"><button class="btn btn-small" data-marks="' + ex.id + '" data-total="' + ex.total_marks + '" data-class="' + ex.class_id + '">' + esc(t("tch_enterMarks")) + "</button>" +
        '<button class="btn btn-danger btn-small" data-del-exam="' + ex.id + '">' + esc(t("tch_deleteExam")) + "</button></div></div>";
    }
    function examListHtml(exams) {
      return exams.length ? exams.map(examRowHtml).join("") : emptyStateHtml(t("tch_noExams"), t("tch_noExamsNext"));
    }
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("tch_createExam")) + '<div id="examMsg"></div>' +
      '<form id="examForm" class="form-grid"><label for="examClass">' + esc(t("classLabel")) + '</label><select id="examClass">' + classOptions(null, classes.classes) + "</select>" +
      '<label for="examTitle">' + esc(t("tch_title")) + '</label><input id="examTitle" required placeholder="' + esc(t("tch_examExample")) + '">' +
      '<label for="examTotal">' + esc(t("tch_totalMarks")) + '</label><input id="examTotal" type="number" min="1" required value="50">' +
      '<label for="examDate">' + esc(t("tch_date")) + '</label><input id="examDate" type="date" value="' + todayStr() + '">' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("tch_createExam")) + '</button></p></form></div>' +
      '<div class="card">' + sectionHeadHtml(t("tch_exams")) + '<div class="field-row"><label for="examClassFilter">' + esc(t("classLabel")) + '</label><select id="examClassFilter"><option value="">' + esc(t("allClasses")) + "</option>" + (classes.classes || []).map(function (c) { return '<option value="' + c.id + '">' + esc(classLabel(c.name)) + "</option>"; }).join("") + "</select></div>" +
      '<div id="examList">' + examListHtml(data.exams || []) + '</div><div id="marksBox"></div></div>' +
      '<div class="card">' + sectionHeadHtml(t("tch_viewReportCard"), t("tch_reportHint")) + '<div id="rcMsg"></div>' +
      '<div class="field-row"><select id="rcStudent"><option value="">' + esc(t("tch_selectStudent")) + '</option></select><button class="btn" type="button" id="rcBtn">' + esc(t("tch_viewReportCard")) + '</button></div><div id="rcResult"></div></div>';
    $("#examForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var examBtn = e.target.querySelector('[type="submit"]');
      if (examBtn.disabled) return;
      if (!Number($("#examClass").value)) { fieldError($("#examMsg"), new Error(t("tch_pickClassFirst"))); return; }
      examBtn.disabled = true;
      try { await api("/api/exams", { method: "POST", body: { classId: Number($("#examClass").value), title: $("#examTitle").value.trim(), totalMarks: Number($("#examTotal").value), date: $("#examDate").value } }); toast(t("examCreated")); renderTeacher("exams"); }
      catch (err) { fieldError($("#examMsg"), err); examBtn.disabled = false; }
    });
    $("#examClassFilter").addEventListener("change", function (e) {
      var v = e.target.value;
      body.querySelectorAll(".exam-row").forEach(function (row) {
        row.style.display = !v || String(row.getAttribute("data-class")) === String(v) ? "" : "none";
      });
    });
    /* Marks entry: prefill with the marks already saved for this exam, so
       editing one child's mark does not wipe the others. After saving, the
       box re-renders with the saved values and the report card refreshes. */
    async function renderMarksBox(examId, total, classId) {
      var box = $("#marksBox");
      box.innerHTML = loadingHtml();
      var students;
      try { students = await api("/api/students?classId=" + classId); }
      catch (e) { fieldError($("#examMsg"), e); box.innerHTML = ""; return; }
      var saved = {};
      try {
        var existing = await api("/api/exams/" + examId + "/marks");
        (existing.marks || []).forEach(function (m) { saved[m.student_id] = (m.obtained !== undefined ? m.obtained : m.marks_obtained); });
      } catch (e) { saved = {}; }
      box.innerHTML = '<h3 class="card-title">' + esc(t("tch_enterMarksHead")) + " " + total + '</h3><div id="marksMsg"></div>' +
        '<form id="marksForm">' + (students.students || []).map(function (s) {
          var v = saved[s.id];
          return '<label>' + esc(s.name) + ' ' + esc(t("marksRange", { total: total })) + '</label><input type="number" min="0" max="' + total + '" data-marks-for="' + s.id + '" required value="' + (v === undefined || v === null ? "" : esc(v)) + '">';
        }).join("") + '<p><button class="btn btn-gold" type="submit">' + esc(t("tch_saveMarks")) + "</button></p></form>";
      $("#marksForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        var marksBtn = e.target.querySelector('[type="submit"]');
        if (marksBtn.disabled) return;
        var marks = [];
        box.querySelectorAll("[data-marks-for]").forEach(function (inp) { marks.push({ studentId: Number(inp.getAttribute("data-marks-for")), marksObtained: Number(inp.value) }); });
        marksBtn.disabled = true;
        try {
          await api("/api/exams/" + examId + "/marks", { method: "POST", body: { marks: marks } });
          fieldSuccess($("#marksMsg"), t("marksSaved"));
          renderMarksBox(examId, total, classId);
          var rcSid = $("#rcStudent").value;
          if (rcSid) { try { var d = await api("/api/report-card/" + rcSid); $("#rcResult").innerHTML = reportCardHtml(d.reportCard || d.report_card || {}); } catch (err2) { /* report stays as it was */ } }
        } catch (err) { fieldError($("#marksMsg"), err); marksBtn.disabled = false; }
      });
    }
    body.querySelectorAll("[data-marks]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        renderMarksBox(btn.getAttribute("data-marks"), Number(btn.getAttribute("data-total")), btn.getAttribute("data-class"));
      });
    });
    body.querySelectorAll("[data-del-exam]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("confirmDeleteExam"))) return;
        try { await api("/api/exams/" + btn.getAttribute("data-del-exam"), { method: "DELETE" }); toast(t("examDeleted")); renderTeacher("exams"); }
        catch (e) { fieldError($("#examMsg"), e); }
      });
    });
    var rcStudents = await api("/api/students");
    $("#rcStudent").innerHTML = '<option value="">' + esc(t("tch_selectStudent")) + "</option>" + (rcStudents.students || []).map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + " (" + esc(s.class_name || "") + ")</option>"; }).join("");
    $("#rcBtn").addEventListener("click", async function () {
      var sid = $("#rcStudent").value;
      if (!sid) { fieldError($("#rcMsg"), new Error(t("tch_pickStudentFirst"))); return; }
      try {
        var d = await api("/api/report-card/" + sid);
        var rc = d.reportCard || d.report_card || {};
        $("#rcResult").innerHTML = reportCardHtml(rc);
      } catch (e) { fieldError($("#rcMsg"), e); }
    });
  }

  async function teacherDiary(body) {
    var classes = { classes: await fetchMyClasses() };
    var data = await api("/api/diary");
    var me = getUser();
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("tch_diaryTitle")) + '<div id="diaryMsg"></div>' +
      '<form id="diaryForm" class="form-grid"><label for="diaryClass">' + esc(t("classLabel")) + '</label><select id="diaryClass">' + classOptions(null, classes.classes) + "</select>" +
      '<label for="diaryText">' + esc(t("tch_note")) + '</label><textarea id="diaryText" required></textarea>' +
      '<label for="diaryDate">' + esc(t("tch_date")) + '</label><input id="diaryDate" type="date" value="' + todayStr() + '">' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("tch_addNote")) + '</button></p></form></div>' +
      '<div class="card">' + sectionHeadHtml(t("tch_myDiary")) + diaryRows(data.diary || [], me.id) + "</div>";
    $("#diaryForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!Number($("#diaryClass").value)) { fieldError($("#diaryMsg"), new Error(t("tch_pickClassFirst"))); return; }
      try { await api("/api/diary", { method: "POST", body: { classId: Number($("#diaryClass").value), text: $("#diaryText").value.trim(), date: $("#diaryDate").value } }); toast(t("diaryNoteAdded")); renderTeacher("diary"); }
      catch (err) { fieldError($("#diaryMsg"), err); }
    });
    body.querySelectorAll("[data-del-diary]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("confirmDeleteDiary"))) return;
        try { await api("/api/diary/" + btn.getAttribute("data-del-diary"), { method: "DELETE" }); toast(t("diaryNoteDeleted")); renderTeacher("diary"); }
        catch (e) { fieldError($("#diaryMsg"), e); }
      });
    });
  }
  function diaryRows(list, myId, canDelete, readOnly) {
    if (!list.length) return emptyStateHtml(t("tch_noDiary"), canDelete === false ? t("par_noDiaryNext") : readOnly ? undefined : t("tch_noDiaryNext"));
    return list.map(function (d) {
      return '<div class="list-row"><div>' + esc(d.text) + '<br><span class="muted">' + fmtDate(d.date) + " | " + fmtDateTime(d.created_at) + "</span></div>" +
        (canDelete === false ? "" : (myId === undefined || d.teacher_id === myId ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-diary="' + d.id + '">' + esc(t("deleteLabel")) + "</button></div>" : "")) + "</div>";
    }).join("");
  }

  /* TEACHER, What I taught: daily teaching log with delete-own. */
  async function teacherTeachingLogs(body) {
    var me = getUser();
    var classes = { classes: await fetchMyClasses() };
    var coursesData = await api("/api/courses").catch(function () { return { courses: [] }; });
    var myCourses = (coursesData.courses || []).filter(function (c) { return String(c.teacherId) === String(me.id); });
    var data = await api("/api/teaching-logs?teacherId=" + me.id);
    var logs = data.teachingLogs || data.teaching_logs || data.logs || [];
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("whatITaught"), t("tch_logHint")) + '<div id="logMsg"></div>' +
      '<form id="logForm" class="form-grid"><div class="grid grid-2">' +
      '<div><label for="logDate">' + esc(t("teachingDate")) + '</label><input id="logDate" type="date" value="' + todayStr() + '" required></div>' +
      '<div><label for="logClass">' + esc(t("classLabel")) + '</label><select id="logClass">' + classOptions(null, classes.classes) + '</select></div>' +
      '<div><label for="logCourse">' + esc(t("courses")) + '</label><select id="logCourse">' + courseOptions(myCourses, null) + '</select></div>' +
      '<div><label for="logSubject">' + esc(t("subjectLabel")) + '</label><input id="logSubject" required placeholder="' + esc(t("tch_subjectExample")) + '"></div></div>' +
      '<label for="logTopic">' + esc(t("topicLabel")) + '</label><input id="logTopic" required placeholder="' + esc(t("tch_topicExample")) + '">' +
      '<label for="logNotes">' + esc(t("whatWasTaught")) + '</label><textarea id="logNotes" placeholder="' + esc(t("tch_taughtPlaceholder")) + '"></textarea>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("addLog")) + '</button></p></form></div>' +
      '<div class="card">' + sectionHeadHtml(t("tch_pastEntries")) + searchBoxHtml("logSearch", "searchLogs") + '<div id="logList">' + teachingLogRows(logs, true) + "</div></div>";
    attachListSearch($("#logSearch"), $("#logList"));
    $("#logForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var classId = $("#logClass").value;
      if (!classId) { fieldError($("#logMsg"), new Error(t("tch_pickClassFirst"))); return; }
      var payload = { date: $("#logDate").value, classId: Number(classId), subject: $("#logSubject").value.trim(), topic: $("#logTopic").value.trim(), notes: $("#logNotes").value.trim() };
      var courseId = $("#logCourse").value;
      if (courseId) payload.courseId = Number(courseId);
      try { await api("/api/teaching-logs", { method: "POST", body: payload }); toast(t("logEntryAdded")); renderTeacher("teaching"); }
      catch (err) { fieldError($("#logMsg"), err); }
    });
    body.querySelectorAll("[data-del-log]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("confirmDelete"))) return;
        try { await api("/api/teaching-logs/" + btn.getAttribute("data-del-log"), { method: "DELETE" }); toast(t("logEntryDeleted")); renderTeacher("teaching"); }
        catch (err) { fieldError($("#logMsg"), err); }
      });
    });
  }
  function teachingLogRows(list, canDelete) {
    if (!list.length) return emptyStateHtml(t("noLogsYet"));
    return list.map(function (l) {
      return '<div class="list-row"><div><strong>' + esc(l.topic || "") + '</strong> ' + esc(l.subject || "") + '<br>' + esc(l.notes || "") +
        '<br><span class="muted">' + esc(l.date || "") + " | " + esc(l.className || l.class_name || "") + (l.courseName ? " | " + esc(l.courseName) : "") + "</span></div>" +
        (canDelete ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-log="' + l.id + '">' + esc(t("deleteLabel")) + "</button></div>" : "") + "</div>";
    }).join("");
  }

  /* TEACHER, My notes: upload notes files (max 10 MB) with download and delete-own. */
  async function teacherNotes(body) {
    var me = getUser();
    var classes = { classes: await fetchMyClasses() };
    var coursesData = await api("/api/courses").catch(function () { return { courses: [] }; });
    var myCourses = (coursesData.courses || []).filter(function (c) { return String(c.teacherId) === String(me.id); });
    var data = await api("/api/notes-files?teacherId=" + me.id);
    var files = data.files || data.notesFiles || data.notes_files || [];
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("myNotes"), t("tch_notesHint")) + '<div id="fileMsg"></div>' +
      '<form id="fileForm" class="form-grid"><label for="fileTitle">' + esc(t("fileTitle")) + '</label><input id="fileTitle" required placeholder="' + esc(t("tch_fileExample")) + '">' +
      '<label for="fileClass">' + esc(t("classLabel")) + '</label><select id="fileClass">' + classOptions(null, classes.classes) + '</select>' +
      '<label for="fileCourse">' + esc(t("courses")) + '</label><select id="fileCourse">' + courseOptions(myCourses, null) + '</select>' +
      '<label for="fileInput">' + esc(t("chooseFile")) + '</label><input id="fileInput" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" required>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("uploadNotes")) + '</button></p></form></div>' +
      '<div class="card">' + sectionHeadHtml(t("tch_uploadedNotes")) + notesFileRows(files, true) + "</div>";
    $("#fileForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var uploadBtn = e.target.querySelector('[type="submit"]');
      if (uploadBtn.disabled) return;
      var file = $("#fileInput").files[0];
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) { fieldError($("#fileMsg"), new Error(t("fileTooLarge"))); return; }
      var classId = $("#fileClass").value;
      if (!classId) { fieldError($("#fileMsg"), new Error(t("tch_pickClassFirst"))); return; }
      var fd = new FormData();
      fd.append("file", file);
      fd.append("title", $("#fileTitle").value.trim());
      fd.append("classId", classId);
      var courseId = $("#fileCourse").value;
      if (courseId) fd.append("courseId", courseId);
      uploadBtn.disabled = true;
      var idleLabel = uploadBtn.textContent;
      uploadBtn.textContent = t("uploading");
      try { await apiUpload("/api/notes-files/upload", fd); toast(t("notesUploaded")); renderTeacher("notes"); }
      catch (err) { fieldError($("#fileMsg"), err); uploadBtn.disabled = false; uploadBtn.textContent = idleLabel; }
    });
    bindNotesFileButtons(body, function () { renderTeacher("notes"); });
  }
  function notesFileRows(list, canDelete) {
    if (!list.length) return emptyStateHtml(t("noFilesYet"));
    return list.map(function (f) {
      var size = f.size ? " (" + fmtFileSize(f.size) + ")" : "";
      return '<div class="list-row"><div><strong>' + esc(f.title || f.filename || "") + '</strong><br><span class="muted">' + esc(f.filename || "") + size + " | " + fmtDateTime(f.createdAt || f.created_at) + "</span></div>" +
        '<div class="actions"><button class="btn btn-small" data-dl-file="' + f.id + '" data-dl-name="' + esc(f.filename || "notes") + '">' + esc(t("downloadFile")) + "</button>" +
        (canDelete ? '<button class="btn btn-danger btn-small" data-del-file="' + f.id + '">' + esc(t("deleteLabel")) + "</button>" : "") + "</div></div>";
    }).join("");
  }
  function bindNotesFileButtons(root, reloadFn) {
    bindDownloadButtons(root);
    root.querySelectorAll("[data-del-file]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("confirmDelete"))) return;
        try { await api("/api/notes-files/" + btn.getAttribute("data-del-file"), { method: "DELETE" }); toast(t("fileDeleted")); if (reloadFn) reloadFn(); }
        catch (e) { toast(humanError(e.message)); }
      });
    });
  }

  /* TEACHER, My courses: courses assigned to me, with syllabus topics in order. Read-only here. */
  async function teacherCourses(body) {
    var me = getUser();
    var data = await api("/api/courses");
    var mine = (data.courses || []).filter(function (c) { return String(c.teacherId) === String(me.id); });
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("myCourses"), t("tch_coursesHint")) + "</div>" +
      (mine.length ? mine.map(function (c) {
        var topics = (c.topics || []).slice().sort(function (a, b) { return (a.position || 0) - (b.position || 0); });
        return '<div class="card course-card"><div class="card-head"><h3 class="card-title">' + esc(c.name) + '</h3><p class="card-sub">' + esc(c.subject || "") + " | " + esc(c.className || "") + "</p></div>" +
          (c.description ? "<p>" + esc(c.description) + "</p>" : "") +
          '<h4 class="card-title">' + esc(t("topicsLabel")) + " (" + topics.length + ")</h4>" +
          (topics.length ? '<ol class="topic-list">' + topics.map(function (tp) { return "<li><strong>" + esc(tp.title) + "</strong>" + (tp.details ? "<br>" + esc(tp.details) : "") + "</li>"; }).join("") + "</ol>" : emptyStateHtml(t("noTopicsYet"))) + "</div>";
      }).join("") : '<div class="card">' + emptyStateHtml(t("noCoursesYet")) + "</div>");
  }

  async function teacherNotices(body) {
    var data = await api("/api/notices");
    var me = getUser();
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("tch_noticesTitle")) + '<div id="tnMsg"></div>' +
      '<form id="tnForm" class="form-grid"><label for="tnTitle">' + esc(t("tch_title")) + '</label><input id="tnTitle" required>' +
      '<label for="tnBody">' + esc(t("tch_noticeBody")) + '</label><textarea id="tnBody" required></textarea>' +
      '<label for="tnScope">' + esc(t("tch_showTo")) + '</label><select id="tnScope"><option value="all">' + esc(t("tch_everyone")) + '</option><option value="teachers">' + esc(t("tch_teachersOnly")) + '</option><option value="parents">' + esc(t("tch_parentsOnly")) + "</option></select>" +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("tch_postNotice")) + '</button></p></form></div>' +
      '<div class="card">' + sectionHeadHtml(t("tch_allNotices")) + noticeRows(data.notices || [], false, me ? me.id : null) + "</div>";
    $("#tnForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/notices", { method: "POST", body: { title: $("#tnTitle").value.trim(), body: $("#tnBody").value.trim(), scope: $("#tnScope").value } }); toast(t("noticePosted")); renderTeacher("notices"); }
      catch (err) { fieldError($("#tnMsg"), err); }
    });
    bindAdminDeletes(body, function () { renderTeacher("notices"); }, $("#tnMsg"));
  }

  async function teacherTimetable(body) {
    var me = getUser();
    var data = await api("/api/timetable/teacher/" + me.id);
    var classes = { classes: await fetchMyClasses() };
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("tch_myTimetable")) + byDayHtml(data.byDay || {}, data.timetable || []) + "</div>" +
      '<div class="card">' + sectionHeadHtml(t("tch_addLecture")) + '<div id="ttMsg"></div>' +
      '<form id="myTtForm" class="form-grid"><label for="myTtClass">' + esc(t("classLabel")) + '</label><select id="myTtClass">' + classOptions(null, classes.classes) + "</select>" +
      '<label for="myTtDay">' + esc(t("tch_day")) + '</label><select id="myTtDay">' + dayOptions("Monday") + "</select>" +
      '<label for="myTtSubject">' + esc(t("subjectLabel")) + '</label><input id="myTtSubject" required>' +
      '<div class="grid grid-2"><div><label for="myTtStart">' + esc(t("tch_startTime")) + '</label><input id="myTtStart" type="time" value="08:00" required></div>' +
      '<div><label for="myTtEnd">' + esc(t("tch_endTime")) + '</label><input id="myTtEnd" type="time" value="08:45" required></div></div>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("tch_addLectureBtn")) + '</button></p></form>' +
      '<h3 class="card-title">' + esc(t("tch_myLectures")) + "</h3>" + timetableRows(data.timetable || [], true) + "</div>";
    $("#myTtForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      if (!Number($("#myTtClass").value)) { fieldError($("#ttMsg"), new Error(t("tch_pickClassFirst"))); return; }
      if ($("#myTtEnd").value <= $("#myTtStart").value) { fieldError($("#ttMsg"), new Error(t("timeEndAfterStart"))); return; }
      try { await api("/api/timetable", { method: "POST", body: { classId: Number($("#myTtClass").value), teacherId: me.id, day: $("#myTtDay").value, subject: $("#myTtSubject").value.trim(), startTime: $("#myTtStart").value, endTime: $("#myTtEnd").value } }); toast(t("lectureAdded")); renderTeacher("timetable"); }
      catch (err) { fieldError($("#ttMsg"), err); }
    });
    bindTimetableButtons(body, "teacher");
  }

  async function teacherInstructions(body) {
    var data = await api("/api/instructions");
    var me = getUser();
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("tch_instructions")) + '<div id="tiMsg"></div>' + instructionRows(data.instructions || [], me ? [me] : [], false) + "</div>";
    body.querySelectorAll("[data-ack]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        try { await api("/api/instructions/" + btn.getAttribute("data-ack") + "/ack", { method: "POST" }); toast(t("acknowledged")); renderTeacher("instructions"); }
        catch (e) { fieldError($("#tiMsg"), e); }
      });
    });
  }

  async function teacherMessages(body) {
    var threads = await api("/api/messages/threads");
    var parents = [];
    try { var pd = await api("/api/teacher/parents"); parents = pd.parents || []; } catch (e) { parents = []; }
    var existingIds = {};
    (threads.threads || []).forEach(function (th) { existingIds[th.userId] = true; });
    var newParents = parents.filter(function (p) { return !existingIds[p.id]; });
    body.innerHTML = '<div class="card">' + sectionHeadHtml(t("tch_messages"), t("tch_msgHint")) +
      (newParents.length ? '<div class="field-row"><select id="newThreadParent" aria-label="' + esc(t("msgPickParent")) + '"><option value="">' + esc(t("msgPickParent")) + "</option>" + newParents.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name || "") + (p.studentNames && p.studentNames.length ? " (" + esc(p.studentNames.join(", ")) + ")" : "") + "</option>"; }).join("") + '</select><button class="btn btn-gold" type="button" id="newThreadBtn">' + esc(t("msgNewConversation")) + "</button></div>" : "") +
      searchBoxHtml("teacherThreadSearch", "searchThreads") + '<div id="threadList">' +
      ((threads.threads || []).length ? (threads.threads || []).map(function (th) {
        var sub = esc(th.lastMessage || "") + (th.lastAt ? " | " + fmtDateTime(th.lastAt) : "");
        return '<div class="list-row"><div><strong>' + esc(th.name) + '</strong> (' + esc(roleLabel(th.role)) + ')' + unreadBadgeHtml(th.unreadCount) + '<br><span class="muted">' + sub + '</span></div><div class="actions"><button class="btn btn-small" data-open-thread="' + th.userId + '" data-thread-name="' + esc(th.name) + '">' + esc(t("tch_open")) + "</button></div></div>";
      }).join("") : emptyStateHtml(t("tch_noThreads"))) +
      '</div><div id="threadBox"></div></div>';
    attachListSearch($("#teacherThreadSearch"), $("#threadList"));
    var newThreadBtn = $("#newThreadBtn");
    if (newThreadBtn) newThreadBtn.addEventListener("click", function () {
      var sel = $("#newThreadParent");
      if (!sel || !sel.value) return;
      var name = sel.options[sel.selectedIndex].textContent.split(" (")[0];
      openThread($("#threadBox"), Number(sel.value), name);
    });
    body.querySelectorAll("[data-open-thread]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        await openThread($("#threadBox"), Number(btn.getAttribute("data-open-thread")), btn.getAttribute("data-thread-name"));
        try { var th = await api("/api/messages/threads"); refreshUnreadBadge(th.unreadTotal || 0); } catch (e) { /* badge stays as it was */ }
      });
    });
  }

  /* Parent fees card: current month status per child plus payment history. */
  function parentFeesErrorHtml() {
    return '<div class="card" id="fees">' + sectionHeadHtml(t("fees")) + '<div class="error">' + esc(t("feesLoadError")) + "</div></div>";
  }
  function parentFeesCardHtml(list, month) {
    if (!list || !list.length) return '<div class="card" id="fees">' + sectionHeadHtml(t("fees")) + emptyStateHtml(t("feeNoFeeInfo")) + "</div>";
    return '<div class="card" id="fees">' + sectionHeadHtml(t("fees") + " (" + month + ")") + list.map(function (c) {
      var history = c.history || [];
      var head = '<div class="card-head"><h4 class="card-title">' + esc(c.name || "") + '</h4><p class="card-sub">' + esc(c.className || "") + "</p></div><p>" +
        (c.feeSet === false ? esc(t("feeNotSet")) + ". " + esc(t("feeNotSetHint")) : esc(t("feeDue")) + " " + formatRs(c.due || 0) + " | " + esc(t("feePaidAmount")) + " " + formatRs(c.paid || 0) + " " + feeStatusBadge(c.status)) + "</p>";
      var hist = history.length
        ? '<h4 class="card-title">' + esc(t("feeHistory")) + '</h4><div class="table-wrap"><table class="fee-table"><thead><tr><th>' + esc(t("feePeriod")) + '</th><th>' + esc(t("feeDue")) + '</th><th>' + esc(t("feePaidAmount")) + '</th><th>' + esc(t("feeMethod")) + '</th><th>' + esc(t("feeReceiptNo")) + '</th><th>' + esc(t("feePaidAt")) + '</th><th>' + esc(t("feeStatus")) + '</th></tr></thead><tbody>' +
          history.map(function (h) { return "<tr><td>" + esc(h.period || "") + "</td><td>" + formatRs(h.due || 0) + "</td><td>" + formatRs(h.paid || 0) + "</td><td>" + esc(feeMethodLabel(h.method)) + "</td><td>" + esc(h.receiptNo || h.receipt_no || "") + "</td><td>" + (h.paidAt ? fmtDateTime(h.paidAt) : "") + "</td><td>" + feeStatusBadge(h.status) + "</td></tr>"; }).join("") + "</tbody></table></div>"
        : emptyStateHtml(t("feeNoHistory"));
      return head + hist;
    }).join("") + "</div>";
  }

  /* PARENT DASHBOARD, one screen, sticky quick jump chips. This is the child portal. */
  async function renderParent(month) {
    viewEl.innerHTML = dashHead(t("par_dashTitle"), t("par_dashSub")) +
      '<div id="parentBody">' + loadingHtml() + "</div>" + myEmailCardHtml() + changePasswordCard();
    bindChangePassword();
    bindMyEmailCard();
    var body = $("#parentBody");
    try {
      var data = await api("/api/parent/overview?month=" + month);
      var overview = data.overview || data;
      var children = overview.children || data.children || [];
      var notices = overview.notices || data.notices || [];
      var feeFailed = false;
      var feeData = await api("/api/parent/fees?month=" + month).catch(function () { feeFailed = true; return { children: [] }; });
      var feeChildren = feeData.children || [];
      if (!children.length) {
        body.innerHTML = '<div class="card">' + sectionHeadHtml(t("par_noChild")) + '<p>' + esc(t("par_noChildText")) + ' <span class="nowrap">0346-7969310</span>, ' + esc(t("par_noChildText2")) + "</p></div>";
        return;
      }
      if (parentChildIdx >= children.length) parentChildIdx = 0;
      var child = children[parentChildIdx];
      var student = child.student || {};
      /* Fees show only the child on screen, for the month on screen. */
      var feeForChild = feeChildren.filter(function (fc) { return String(fc.studentId || fc.student_id) === String(student.id); });
      var feeCard = feeFailed ? parentFeesErrorHtml() : parentFeesCardHtml(feeForChild, month);
      var rc = child.reportCard || child.report_card || null;
      var report = rc && (rc.reportCard || rc);
      /* reportCard may be nested once more, handle both shapes from API.md. */
      var reportData = report && report.reportCard ? report.reportCard : report;
      var counts = child.attendanceCounts || {};
      var monogram = (student.name || "?").trim().charAt(0).toUpperCase();
      var switcherHtml = children.length > 1
        ? '<div class="chips" role="tablist" aria-label="' + esc(t("par_myChildren")) + '">' + children.map(function (c, i) {
            var nm = (c.student && c.student.name) || "";
            return '<button type="button" class="chip' + (i === parentChildIdx ? " active" : "") + '" data-parent-child="' + i + '">' + esc(nm) + "</button>";
          }).join("") + "</div>"
        : "";
      body.innerHTML =
        switcherHtml +
        '<div class="chips quick-chips" role="navigation" aria-label="' + esc(t("quickJump")) + '">' +
        '<button type="button" class="chip" data-jump="fees">' + esc(t("fees")) + '</button><button type="button" class="chip" data-jump="attendance">' + esc(t("par_attendance")) + '</button><button type="button" class="chip" data-jump="homework">' + esc(t("par_homework")) + '</button><button type="button" class="chip" data-jump="report">' + esc(t("par_report")) + '</button><button type="button" class="chip" data-jump="diary">' + esc(t("par_diary")) + '</button><button type="button" class="chip" data-jump="notices">' + esc(t("par_notices")) + '</button><button type="button" class="chip" data-jump="timings">' + esc(t("par_timings")) + '</button><button type="button" class="chip" data-jump="messages">' + esc(t("par_messages")) + "</button></div>" +
        '<div class="child-hero"><div class="child-monogram" aria-hidden="true">' + esc(monogram) + '</div><div><h2 class="child-name">' + esc(student.name || "") + '</h2><p class="card-sub">' + esc(t("classLabel")) + ": " + esc(student.className || student.class_name || child.className || "") + " | " + esc(t("par_month")) + ": " + esc(child.month || month) + "</p></div></div>" +
        '<div class="card"><div class="field-row"><label for="parentMonth">' + esc(t("par_changeMonth")) + '</label> <input id="parentMonth" type="month" value="' + esc(child.month || month) + '"> <button class="btn btn-small" type="button" id="parentMonthBtn">' + esc(t("par_view")) + "</button></div></div>" +
        feeCard +
        '<div class="card" id="attendance">' + sectionHeadHtml(t("par_attendance")) +
        '<p>' + esc(t("par_today")) + ", " + esc(child.todayDate || todayStr()) + ": " + (child.todayAttendance ? attPill(child.todayAttendance.status) + " " + markedLineHtml(child.todayAttendance) : esc(t("par_notMarkedYet"))) + '</p>' +
        '<div class="section-head"><h3 class="card-title">' + esc(t("par_monthly")) + '</h3></div><div class="stat-grid">' +
        '<div class="stat-card"><span class="stat-num">' + (counts.Present || 0) + '</span><span class="stat-label">' + esc(t("attPresent")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + (counts.Absent || 0) + '</span><span class="stat-label">' + esc(t("attAbsent")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + (counts.Late || 0) + '</span><span class="stat-label">' + esc(t("attLate")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + (counts.Leave || 0) + '</span><span class="stat-label">' + esc(t("attLeave")) + "</span></div>" +
        '<div class="stat-card"><span class="stat-num">' + (counts.total || 0) + '</span><span class="stat-label">' + esc(t("par_totalWord")) + "</span></div></div>" +
        ((child.monthlyAttendance || []).length ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t("dateLabel")) + '</th><th>' + esc(t("statusLabel")) + '</th><th>' + esc(t("thMarked")) + '</th></tr></thead><tbody>' + (child.monthlyAttendance || []).map(function (a) { return "<tr><td>" + fmtDate(a.date) + "</td><td>" + attPill(a.status) + "</td><td>" + markedLineHtml(a) + "</td></tr>"; }).join("") + "</tbody></table></div>" : emptyStateHtml(t("par_noAttRows"))) + "</div>" +
        '<div class="card" id="homework">' + sectionHeadHtml(t("par_homework")) + homeworkRows(child.homework || [], undefined, false) + "</div>" +
        '<div class="card" id="report">' + sectionHeadHtml(t("par_report")) + (reportData && reportData.exams ? reportCardHtml(reportData) : emptyStateHtml(t("par_noReport"))) + "</div>" +
        '<div class="card" id="diary">' + sectionHeadHtml(t("par_diary")) + diaryRows(child.diary || [], undefined, false) + "</div>" +
        '<div class="card" id="notices">' + sectionHeadHtml(t("par_notices")) + noticeRows(notices) + "</div>" +
        '<div class="card" id="timings">' + sectionHeadHtml(t("par_timings")) + '<p>' + esc(child.timings || overview.timings || t("par_timingsText")) + '</p>' +
        '<h3 class="card-title">' + esc(t("par_timetable")) + "</h3>" + timetableRows(child.timetable || [], false, true) + "</div>" +
        '<div class="card" id="messages">' + sectionHeadHtml(t("par_messages"), t("par_msgHint")) + '<div id="parentThreads"></div><div id="parentThreadBox"></div></div>';
      body.querySelectorAll("[data-parent-child]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          parentChildIdx = Number(btn.getAttribute("data-parent-child")) || 0;
          var m = $("#parentMonth") ? $("#parentMonth").value : month;
          renderParent(m || month);
          window.scrollTo(0, 0);
        });
      });
      $("#parentMonthBtn").addEventListener("click", function () { go("#/parent?month=" + $("#parentMonth").value); });
      /* Message thread: the class teacher comes from the child's timetable,
         so a parent can start a conversation even before any thread exists. */
      var threads = await api("/api/messages/threads").catch(function () { return { threads: [] }; });
      var threadBox = $("#parentThreads");
      function refreshParentUnread() {
        return api("/api/messages/threads").then(function (thd) {
          var unread = 0;
          (thd.threads || []).forEach(function (th) { unread += th.unreadCount || 0; });
          var msgHead = document.querySelector("#messages h3");
          if (!msgHead) return;
          var old = msgHead.querySelector(".badge");
          if (old) old.remove();
          if (unread) msgHead.innerHTML += unreadBadgeHtml(unread);
        }).catch(function () { /* badge stays as it was */ });
      }
      var parentUnread = 0;
      (threads.threads || []).forEach(function (th) { parentUnread += th.unreadCount || 0; });
      if (parentUnread) {
        var msgHead = $("#messages h3");
        if (msgHead) msgHead.innerHTML += unreadBadgeHtml(parentUnread);
      }
      /* Teachers of this child's class, from the timetable, who have no
         thread yet: the parent can start a conversation with them. */
      var existingTeacherIds = {};
      (threads.threads || []).forEach(function (th) { existingTeacherIds[th.userId] = true; });
      var classTeachers = {};
      (child.timetable || []).forEach(function (tt) { if (tt.teacher_id && tt.teacher_name) classTeachers[tt.teacher_id] = tt.teacher_name; });
      var newTeachers = Object.keys(classTeachers).filter(function (id) { return !existingTeacherIds[id]; }).map(function (id) { return { id: Number(id), name: classTeachers[id] }; });
      var newThreadHtml = newTeachers.length
        ? '<div class="field-row"><select id="newThreadTeacher" aria-label="' + esc(t("msgPickTeacher")) + '"><option value="">' + esc(t("msgPickTeacher")) + "</option>" + newTeachers.map(function (tch) { return '<option value="' + tch.id + '">' + esc(tch.name) + "</option>"; }).join("") + '</select><button class="btn btn-gold" type="button" id="newThreadBtn">' + esc(t("msgNewConversation")) + "</button></div>"
        : "";
      if ((threads.threads || []).length) {
        threadBox.innerHTML = newThreadHtml + searchBoxHtml("parentThreadSearch", "searchThreads") + '<div id="parentThreadList">' + (threads.threads || []).map(function (th) {
          var sub = esc(th.lastMessage || "") + (th.lastAt ? " | " + fmtDateTime(th.lastAt) : "");
          return '<div class="list-row"><div><strong>' + esc(th.name) + '</strong> (' + esc(roleLabel(th.role)) + ')' + unreadBadgeHtml(th.unreadCount) + '<br><span class="muted">' + sub + '</span></div><div class="actions"><button class="btn btn-small" data-open-thread="' + th.userId + '" data-thread-name="' + esc(th.name) + '">' + esc(t("par_open")) + "</button></div></div>";
        }).join("") + "</div>";
        attachListSearch($("#parentThreadSearch"), $("#parentThreadList"));
        threadBox.querySelectorAll("[data-open-thread]").forEach(function (btn) {
          btn.addEventListener("click", async function () {
            await openThread($("#parentThreadBox"), Number(btn.getAttribute("data-open-thread")), btn.getAttribute("data-thread-name"));
            refreshParentUnread();
          });
        });
      } else {
        threadBox.innerHTML = newThreadHtml + emptyStateHtml(t("par_noThread"));
      }
      var parentNewThreadBtn = $("#newThreadBtn");
      if (parentNewThreadBtn) parentNewThreadBtn.addEventListener("click", function () {
        var sel = $("#newThreadTeacher");
        if (!sel || !sel.value) return;
        var name = sel.options[sel.selectedIndex].textContent;
        openThread($("#parentThreadBox"), Number(sel.value), name);
      });
    } catch (e) {
      body.innerHTML = '<div class="card"><div class="card-body"><div class="error" role="alert">' + esc(humanError(e.message)) + '</div><p><button class="btn" id="parentRetryBtn">' + esc(t("retry")) + "</button></p></div></div>";
      var parentRetryBtn = $("#parentRetryBtn");
      if (parentRetryBtn) parentRetryBtn.addEventListener("click", function () { renderParent(month); });
    }
  }
  function reportCardHtml(rc) {
    var exams = rc.exams || [];
    var attempted = exams.filter(function (x) { return x.marksObtained !== null && x.marksObtained !== undefined; });
    if (!attempted.length) {
      return '<div class="report-card"><p><strong>' + esc(rc.student ? rc.student.name : "") + '</strong>, ' + esc(rc.student ? (rc.student.className || rc.student.class_name || "") : "") + "</p>" +
        emptyStateHtml(t("par_noReport")) + "</div>";
    }
    return '<div class="report-card report-card-print">' +
      '<p class="muted">' + esc(t("schoolName")) + ", " + esc(t("campusName")) + ". " + esc(t("motto")) + '.</p>' +
      '<p><button class="btn btn-outline no-print" type="button" data-print-report>' + esc(t("printReportCard")) + "</button></p>" +
      '<p><strong>' + esc(rc.student ? rc.student.name : "") + '</strong>, ' + esc(rc.student ? (rc.student.className || rc.student.class_name || "") : "") + '</p>' +
      '<p class="report-grade"><span class="grade-badge">' + esc(t("par_grade")) + " " + esc(rc.grade || "") + '</span> (' + esc(rc.percentage === undefined ? "" : rc.percentage) + '%)</p>' +
      '<p>' + esc(t("par_totalObtained")) + " " + esc(rc.totalObtained === undefined ? rc.total_obtained : rc.totalObtained) + " " + esc(t("par_outOf")) + " " + esc(rc.totalMarks === undefined ? rc.total_marks : rc.totalMarks) + ". " + esc(t("par_pctNote")) + "</p>" +
      (exams.length ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t("par_exam")) + "</th><th>" + esc(t("par_date")) + "</th><th>" + esc(t("par_marks")) + "</th><th>" + esc(t("par_totalMarks")) + "</th></tr></thead><tbody>" +
        exams.map(function (x) { return "<tr><td>" + esc(x.title) + "</td><td>" + fmtDate(x.date || "") + "</td><td>" + (x.marksObtained === null || x.marksObtained === undefined ? (x.marks_obtained === null || x.marks_obtained === undefined ? esc(t("par_notMarked")) : esc(x.marks_obtained)) : esc(x.marksObtained)) + "</td><td>" + esc(x.totalMarks === undefined ? x.total_marks : x.totalMarks) + "</td></tr>"; }).join("") + "</tbody></table></div>" : emptyStateHtml(t("par_noExams"))) +
      "</div>";
  }

  route();
})();
