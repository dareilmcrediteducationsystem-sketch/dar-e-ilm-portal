/* Dar-e-Ilm Credit Education System Portal, public frontend.
   Plain JavaScript, no frameworks, no build step.
   Hash based views: #/login, #/signup, #/setup, #/admin, #/teacher, #/parent.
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
      aboutSchool: "About the school",
      aboutAddress: "Dar-e-Ilm Credit Education System, Depalpur Campus, Pepli Pahar Road, Royal City, Depalpur, District Okara, Punjab, Pakistan.",
      aboutProject: "A project of Saadat School System and Colleges, Faisalabad.",
      aboutClasses: "Classes: Playgroup, Nursery, Prep, Class 1 to Class 5.",
      aboutStaff: "Principal: Ahmad Hassan. Admin: Jameela Sadaf.",
      aboutEmail: "Email: dareilmcrediteducationsystem@gmail.com",
      aboutParents: "Parents: this portal is your child portal. Children are too young for their own logins, so you log in and see only your own linked child.",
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
      feeClassTotals: "Fee totals by class",
      feeThisMonth: "This month",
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
      autoBackupRestored: "Snapshot restored."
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
      aboutSchool: "اسکول کے بارے میں",
      aboutAddress: "دارالعلم کریڈٹ ایجوکیشن سسٹم، دیپالپور کیمپس، پیپلی پہاڑ روڈ، رائل سٹی، دیپالپور، ضلع اوکاڑہ، پنجاب، پاکستان۔",
      aboutProject: "سعادت اسکول سسٹم اینڈ کالجز، فیصل آباد کا ایک منصوبہ۔",
      aboutClasses: "کلاسیں: پلے گروپ، نرسری، پریپ، کلاس 1 تا کلاس 5۔",
      aboutStaff: "پرنسپل: احمد حسن۔ ایڈمن: جمیلہ صدف۔",
      aboutEmail: "ای میل: dareilmcrediteducationsystem@gmail.com",
      aboutParents: "والدین: یہ پورٹل آپ کے بچے کا پورٹل ہے۔ بچے اپنے لاگ ان کے لیے بہت چھوٹے ہیں، اس لیے آپ لاگ ان کریں اور صرف اپنے منسلک بچے کو دیکھیں۔",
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
      feeClassTotals: "کلاس کے حساب سے فیس کا حساب",
      feeThisMonth: "اس مہینے",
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
      autoBackupRestored: "کاپی بحال کر دی گئی۔"
    }
  };
  var lang = localStorage.getItem(LANG_KEY) || "en";
  function t(key) { return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key; }
  function applyLang() {
    document.documentElement.lang = lang === "ur" ? "ur" : "en";
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (I18N[lang][key]) el.textContent = I18N[lang][key];
    });
    langBtn.textContent = lang === "ur" ? "English / اردو" : "اردو / English";
  }
  langBtn.addEventListener("click", function () {
    lang = lang === "en" ? "ur" : "en";
    localStorage.setItem(LANG_KEY, lang);
    applyLang();
    route();
  });
  applyLang();

  /* Small helpers */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(v) {
    if (v === null || v === undefined) return "";
    return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function monthStr() { return todayStr().slice(0, 7); }
  function weekdayName(dateStr) {
    var d = new Date(dateStr + "T12:00:00");
    return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()];
  }
  function toast(msg) {
    toastEl.textContent = msg;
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

  /* API helper. Returns parsed JSON, or throws an Error with the server message, word for word. */
  async function api(path, options) {
    options = options || {};
    if (!API_CONFIGURED) throw new Error("The portal is being set up. The school office is connecting it to the school system. Please try again later.");
    var headers = { "Content-Type": "application/json" };
    var token = getToken();
    if (token) headers["Authorization"] = "Bearer " + token;
    var res = await fetch(API_BASE + path, {
      method: options.method || "GET",
      headers: headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    /* A 401 only means "session ended" when a token was actually sent. A
       public call such as login has no token, so its 401 must fall through
       to the normal error path below and show the server's real message. */
    if (res.status === 401 && token) {
      clearSession();
      location.hash = "#/login";
      throw new Error("Your session ended. Please log in again.");
    }
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (!res.ok) {
      var msg = (data && data.error) || ("Request failed, status " + res.status + ".");
      throw new Error(msg);
    }
    return data;
  }
  /* CSV download helper, for the backup registers. */
  async function apiCsv(path, filename) {
    if (!API_CONFIGURED) throw new Error("The portal is being set up. Please try again later.");
    var res = await fetch(API_BASE + path, { headers: { "Authorization": "Bearer " + getToken() } });
    if (res.status === 401) { clearSession(); location.hash = "#/login"; throw new Error("Your session ended. Please log in again."); }
    if (!res.ok) {
      var data = null;
      try { data = await res.json(); } catch (e) { data = null; }
      throw new Error((data && data.error) || ("Download failed, status " + res.status + "."));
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
    if (container) container.innerHTML = '<div class="error">' + esc(err.message || String(err)) + "</div>";
  }
  function fieldSuccess(container, msg) {
    if (container) container.innerHTML = '<div class="success">' + esc(msg) + "</div>";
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
    var opts = '<option value="">Select a class</option>';
    (classes || []).forEach(function (c) {
      opts += '<option value="' + c.id + '"' + (String(c.id) === String(selectedId) ? " selected" : "") + ">" + esc(c.name) + "</option>";
    });
    return opts;
  }
  function dayOptions(selected) {
    return DAYS.map(function (d) { return '<option' + (d === selected ? " selected" : "") + ">" + d + "</option>"; }).join("");
  }
  function statusOptions(selected) {
    return STATUSES.map(function (s) { return '<option' + (s === selected ? " selected" : "") + ">" + s + "</option>"; }).join("");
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
    if (!API_CONFIGURED) throw new Error("The portal is being set up. Please try again later.");
    var headers = {};
    var token = getToken();
    if (token) headers["Authorization"] = "Bearer " + token;
    var res = await fetch(API_BASE + path, { method: "POST", headers: headers, body: formData });
    if (res.status === 401) { clearSession(); location.hash = "#/login"; throw new Error("Your session ended. Please log in again."); }
    var text = await res.text();
    var data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
    if (!res.ok) throw new Error((data && data.error) || ("Upload failed, status " + res.status + "."));
    return data;
  }
  /* Download a file that needs the login token, using a blob, so the token never appears in a link. */
  async function downloadAuthFile(path, filename) {
    var res = await fetch(API_BASE + path, { headers: { "Authorization": "Bearer " + getToken() } });
    if (!res.ok) throw new Error("Download failed, status " + res.status + ".");
    var blob = await res.blob();
    downloadBlob(blob, filename);
  }
  function courseOptions(courses, selectedId) {
    var opts = '<option value="">Select a course (optional)</option>';
    (courses || []).forEach(function (c) {
      opts += '<option value="' + c.id + '"' + (String(c.id) === String(selectedId) ? " selected" : "") + ">" + esc(c.name) + (c.className ? " (" + esc(c.className) + ")" : "") + "</option>";
    });
    return opts;
  }
  function teacherOptions(users, selectedId) {
    var opts = '<option value="">Select a teacher</option>';
    (users || []).forEach(function (u) {
      opts += '<option value="' + u.id + '"' + (String(u.id) === String(selectedId) ? " selected" : "") + ">" + esc(u.name) + "</option>";
    });
    return opts;
  }
  /* Admin delete with a confirm step, then refresh through reloadFn. */
  async function adminDelete(path, reloadFn) {
    if (!confirmAction(t("confirmDelete"))) return;
    try { await api(path, { method: "DELETE" }); toast("Deleted."); if (reloadFn) reloadFn(); }
    catch (e) { toast(e.message); }
  }
  function bindAdminDeletes(root, reloadFn) {
    var map = [
      ["data-del-att", function (id) { return "/api/attendance/" + id; }],
      ["data-del-staff-att", function (id) { return "/api/staff-attendance/" + id; }],
      ["data-del-hw", function (id) { return "/api/homework/" + id; }],
      ["data-del-diary", function (id) { return "/api/diary/" + id; }],
      ["data-del-notice", function (id) { return "/api/notices/" + id; }],
      ["data-del-log", function (id) { return "/api/teaching-logs/" + id; }],
      ["data-del-file", function (id) { return "/api/notes-files/" + id; }],
      ["data-del-msg", function (id) { return "/api/messages/" + id; }]
    ];
    map.forEach(function (pair) {
      root.querySelectorAll("[" + pair[0] + "]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          adminDelete(pair[1](btn.getAttribute(pair[0])), reloadFn);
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

  /* Router */
  function parseHash() {
    var raw = (location.hash || "#/login").replace(/^#/, "");
    var parts = raw.split("?");
    var path = parts[0] || "/login";
    var query = {};
    (parts[1] || "").split("&").forEach(function (kv) {
      if (!kv) return;
      var pair = kv.split("=");
      query[decodeURIComponent(pair[0])] = decodeURIComponent(pair[1] || "");
    });
    return { path: path, query: query };
  }
  function go(hash) { location.hash = hash; }
  window.addEventListener("hashchange", route);

  async function route() {
    var r = parseHash();
    var user = getUser();
    var token = getToken();
    logoutBtn.classList.toggle("hidden", !token);
    hideSetupBanner();

    if (!API_CONFIGURED) {
      showSetupBanner("The portal is being set up. The school office is connecting it to the school system. Please try again later.");
    }

    /* First run setup check, only on the public pages and only when configured. */
    if (API_CONFIGURED && (r.path === "/login" || r.path === "/signup" || r.path === "/setup" || r.path === "/")) {
      try {
        var st = await api("/api/status");
        if (st && (st.setup_done === false || st.setupDone === false)) {
          if (r.path !== "/setup") { go("#/setup"); return; }
        } else if (r.path === "/setup") {
          go("#/login"); return;
        }
      } catch (e) {
        /* If status cannot be reached, show the public page with the error, not a blank screen. */
        if (r.path === "/setup") { viewEl.innerHTML = '<div class="card"><h2>' + esc(t("setupTitle")) + '</h2><div class="error">' + esc(e.message) + "</div></div>"; return; }
      }
    }

    /* Verify the stored session with GET /api/me on protected pages, so a
       deactivated account is sent back to login at once. */
    if (API_CONFIGURED && token && (r.path === "/admin" || r.path === "/teacher" || r.path === "/parent")) {
      try {
        var meData = await api("/api/me");
        if (meData && meData.user) { user = meData.user; localStorage.setItem(USER_KEY, JSON.stringify(user)); }
      } catch (e) { return; }
    }

    /* Signed in users never see a blank public page: send them to their dashboard. */
    if (user && token && (r.path === "/signup" || r.path === "/login")) {
      go(user.role === "admin" ? "#/admin" : user.role === "teacher" ? "#/teacher" : "#/parent");
      return;
    }
    if (r.path === "/setup") return renderSetup();
    if (r.path === "/signup") return renderSignup();
    if (r.path === "/admin") {
      if (!user || user.role !== "admin") { go("#/login"); return; }
      return renderAdmin(r.query.tab || "overview");
    }
    if (r.path === "/teacher") {
      if (!user || user.role !== "teacher") { go("#/login"); return; }
      return renderTeacher(r.query.tab || "myday");
    }
    if (r.path === "/parent") {
      if (!user || user.role !== "parent") { go("#/login"); return; }
      return renderParent(r.query.month || monthStr());
    }
    /* Default, login. If already logged in, send the user to their dashboard. */
    if (user && token) {
      go(user.role === "admin" ? "#/admin" : user.role === "teacher" ? "#/teacher" : "#/parent");
      return;
    }
    return renderLogin();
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
    toast("You are logged out.");
  });

  /* Shared page head for dashboards */
  function dashHead(title, sub) {
    var user = getUser() || {};
    return '<div class="card"><h2>' + esc(title) + '</h2>' +
      '<p class="muted">Logged in as <strong>' + esc(user.name || "") + '</strong> (' + esc(user.role || "") + ", " + esc(user.email || user.phone || "") + "). " + esc(sub || "") + '</p>' +
      '<p><button type="button" class="btn btn-outline btn-small" id="changePwLink">Change my password</button></p></div>';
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
    return '<div class="card" id="changePassword"><h3>Change my password</h3>' +
      '<p class="hint">Only your own password can be changed here. Passwords are at least 6 characters.</p>' +
      '<div id="pwMsg"></div>' +
      '<form id="pwForm"><label for="pwCurrent">Current password</label><input id="pwCurrent" type="password" required autocomplete="current-password">' +
      '<label for="pwNew">New password</label><input id="pwNew" type="password" required minlength="6" autocomplete="new-password">' +
      '<p><button class="btn" type="submit">Change password</button></p></form></div>';
  }
  function bindChangePassword() {
    var form = $("#pwForm");
    if (!form) return;
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = $("#pwMsg");
      try {
        await api("/api/change-password", { method: "POST", body: { currentPassword: $("#pwCurrent").value, newPassword: $("#pwNew").value } });
        fieldSuccess(msg, "Your password is changed.");
        form.reset();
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


  /* Public login page. Login errors are shown word for word from the API. */
  function renderLogin() {
    viewEl.innerHTML =
      '<div class="grid grid-2">' +
      '<div class="card"><h2>' + esc(t("loginTitle")) + '</h2>' +
      '<p>' + esc(t("loginSub")) + '</p>' +
      '<p class="muted">' + esc(t("loginTimings")) + ' <span class="nowrap">0346-7969310</span>.</p>' +
      '<div id="loginMsg"></div>' +
      '<form id="loginForm">' +
      '<label for="loginPhone">' + esc(t("loginId")) + '</label>' +
      '<input id="loginPhone" type="text" required autocomplete="username" placeholder="' + esc(t("loginId")) + '">' +
      '<label for="loginPassword">' + esc(t("password")) + '</label>' +
      '<div class="field-row"><input id="loginPassword" type="password" required autocomplete="current-password" minlength="6">' +
      '<button type="button" class="btn btn-outline" id="loginPwToggle">' + esc(t("show")) + '</button></div>' +
      '<p><button class="btn btn-gold" type="submit" id="loginBtn">' + esc(t("login")) + '</button></p>' +
      '</form>' +
      '<p><a href="#/signup">' + esc(t("requestAccess")) + '</a></p>' +
      '<p class="hint">' + esc(t("loginWaitingHint")) + '</p>' +
      '</div>' +
      '<div class="card"><h2>' + esc(t("aboutSchool")) + '</h2>' +
      '<p>' + esc(t("aboutAddress")) + '</p>' +
      '<p>' + esc(t("aboutProject")) + '</p>' +
      '<p>' + esc(t("aboutClasses")) + '</p>' +
      '<p>' + esc(t("aboutStaff")) + '</p>' +
      '<p>' + esc(t("aboutEmail")) + '</p>' +
      '<p>' + esc(t("aboutParents")) + '</p>' +
      '</div></div>';
    togglePassword($("#loginPwToggle"), $("#loginPassword"));
    $("#loginForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = $("#loginMsg");
      var btn = $("#loginBtn");
      btn.disabled = true; btn.textContent = t("loginLoggingIn");
      try {
        var data = await api("/api/login", { method: "POST", body: { login: $("#loginPhone").value.trim(), password: $("#loginPassword").value } });
        setSession(data.token, data.user);
        toast("Welcome, " + data.user.name + ".");
        go(data.user.role === "admin" ? "#/admin" : data.user.role === "teacher" ? "#/teacher" : "#/parent");
      } catch (err) {
        fieldError(msg, err);
      } finally {
        btn.disabled = false; btn.textContent = t("login");
      }
    });
  }

  /* Request access / sign up. Role decides the extra fields. */
  function renderSignup() {
    viewEl.innerHTML =
      '<div class="card"><h2>' + esc(t("requestAccess")) + '</h2>' +
      '<p>' + esc(t("signupIntro")) + '</p>' +
      '<div id="signupMsg"></div>' +
      '<form id="signupForm">' +
      '<label for="suName">' + esc(t("signupFullName")) + '</label><input id="suName" required>' +
      '<label for="suPhone">' + esc(t("phone")) + '</label><input id="suPhone" type="tel" required placeholder="03xx-xxxxxxx">' +
      '<label for="suRole">' + esc(t("signupRole")) + '</label><select id="suRole"><option value="teacher">' + esc(t("signupTeacher")) + '</option><option value="parent">' + esc(t("signupParent")) + '</option></select>' +
      '<div id="teacherFields">' +
      '<label for="suClass">' + esc(t("classLabel")) + '</label><select id="suClass">' + CLASSES.map(function (c) { return "<option>" + c + "</option>"; }).join("") + "</select>" +
      '<label for="suSubject">' + esc(t("subjectLabel")) + '</label><input id="suSubject" placeholder="' + esc(t("signupSubjectExample")) + '">' +
      '</div>' +
      '<div id="parentFields" class="hidden">' +
      '<label for="suChild">' + esc(t("signupChildName")) + '</label><input id="suChild">' +
      '<label for="suChildClass">' + esc(t("signupChildClass")) + '</label><select id="suChildClass">' + CLASSES.map(function (c) { return "<option>" + c + "</option>"; }).join("") + "</select>" +
      '</div>' +
      '<label for="suPassword">' + esc(t("signupChoosePassword")) + '</label>' +
      '<div class="field-row"><input id="suPassword" type="password" required minlength="6" autocomplete="new-password">' +
      '<button type="button" class="btn btn-outline" id="suPwToggle">' + esc(t("show")) + '</button></div>' +
      '<label for="suConfirm">' + esc(t("signupConfirmPassword")) + '</label><input id="suConfirm" type="password" required minlength="6" autocomplete="new-password">' +
      '<p><button class="btn btn-gold" type="submit" id="suBtn">' + esc(t("signupSendRequest")) + '</button></p>' +
      '</form>' +
      '<p>' + esc(t("signupAlreadyApproved")) + ' <a href="#/login">' + esc(t("login")) + '</a></p></div>';
    togglePassword($("#suPwToggle"), $("#suPassword"));
    $("#suRole").addEventListener("change", function () {
      var isTeacher = $("#suRole").value === "teacher";
      $("#teacherFields").classList.toggle("hidden", !isTeacher);
      $("#parentFields").classList.toggle("hidden", isTeacher);
    });
    $("#signupForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var msg = $("#signupMsg");
      if ($("#suPassword").value !== $("#suConfirm").value) { fieldError(msg, new Error(t("signupPasswordsMismatch"))); return; }
      var role = $("#suRole").value;
      var body = { name: $("#suName").value.trim(), phone: $("#suPhone").value.trim(), password: $("#suPassword").value, role: role };
      if (role === "teacher") { body.className = $("#suClass").value; body.subject = $("#suSubject").value.trim(); }
      else { body.childName = $("#suChild").value.trim(); body.childClass = $("#suChildClass").value; }
      var btn = $("#suBtn");
      btn.disabled = true; btn.textContent = t("signupSending");
      try {
        var data = await api("/api/request-access", { method: "POST", body: body });
        fieldSuccess(msg, (data && data.message) || t("signupSent"));
        e.target.reset();
      } catch (err) { fieldError(msg, err); }
      finally { btn.disabled = false; btn.textContent = t("signupSendRequest"); }
    });
  }

  /* First run setup. Only shown when GET /api/status says setup is not done. */
  function renderSetup() {
    viewEl.innerHTML =
      '<div class="card"><h2>' + esc(t("setupTitle")) + '</h2>' +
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
      '<p class="hint">' + esc(t("setupHint")) + '</p></div>';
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
        { id: "overview", label: "Overview" },
        { id: "requests", label: "Access requests", badge: pendingCount || null },
        { id: "users", label: "Users" },
        { id: "classes", label: "Classes" },
        { id: "students", label: "Students" },
        { id: "fees", label: t("fees") },
        { id: "admissions", label: t("admissions") },
        { id: "courses", label: t("courses") },
        { id: "preview", label: t("teacherPreview") },
        { id: "staff", label: "Staff attendance" },
        { id: "instructions", label: "Instructions" },
        { id: "timetable", label: "Timetable" },
        { id: "notices", label: "Notices" },
        { id: "messages", label: "Messages", badge: unreadTotal || null },
        { id: "backup", label: "Records backup" }
      ];
    }
    function renderAdminTabs(pendingCount, unreadTotal) {
      var tabsEl = $("#adminTabs");
      if (!tabsEl) return;
      tabsEl.innerHTML = tabsHtml("#/admin", adminTabsDef(pendingCount, unreadTotal), tab);
      bindTabs("/admin");
    }
    /* The tab bar renders at once and stays visible; only the tab body shows
       loading while its data loads. The change password card is only on Overview. */
    viewEl.innerHTML = dashHead("Admin dashboard", "Everything for the school day, in one place.") +
      '<div id="adminTabs"></div><div id="adminBody">' + loadingHtml() + "</div>" + (tab === "overview" ? changePasswordCard() : "");
    if (tab === "overview") bindChangePassword();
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
      body.innerHTML = '<div class="error">' + esc(e.message) + "</div>";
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
      '<div class="grid grid-3">' +
      '<div class="stat"><strong>' + (totals.students || 0) + '</strong><span>' + esc(t("totalStudents")) + '</span></div>' +
      '<div class="stat"><strong>' + (totals.teachers || 0) + '</strong><span>' + esc(t("totalTeachers")) + '</span></div>' +
      '<div class="stat"><strong>' + (totals.parents || 0) + '</strong><span>' + esc(t("totalParents")) + '</span></div>' +
      '<div class="stat"><strong>' + pending + '</strong><span>' + esc(t("pendingRequests")) + '</span></div>' +
      '<div class="stat"><strong>' + (ov.present || 0) + " / " + (ov.students || 0) + '</strong><span>' + esc(t("presentToday")) + '</span></div>' +
      '<div class="stat"><strong>' + (ov.notMarked || 0) + '</strong><span>' + esc(t("notMarkedToday")) + '</span></div></div>' +
      '<div class="card"><h3>' + esc(t("todayAttendanceTitle")) + ", " + fmtDate(today.date || "") + '</h3>' +
      ((today.classes || []).length ? '<div class="table-wrap"><table><thead><tr><th>' + esc(t("classLabel")) + '</th><th>' + esc(t("attPresent")) + '</th><th>' + esc(t("attAbsent")) + '</th><th>' + esc(t("attLate")) + '</th><th>' + esc(t("attLeave")) + '</th><th>' + esc(t("notMarked")) + '</th><th>' + esc(t("totalStudents")) + '</th></tr></thead><tbody>' +
        (today.classes || []).map(function (c) {
          return "<tr><td>" + esc(c.className || c.class_name || "") + "</td><td>" + (c.present || 0) + "</td><td>" + (c.absent || 0) + "</td><td>" + (c.late || 0) + "</td><td>" + (c.leave || 0) + "</td><td>" + (c.notMarked || 0) + "</td><td>" + (c.students || 0) + "</td></tr>";
        }).join("") + "</tbody></table></div>"
        : "<p>" + esc(t("noClassesYet")) + "</p>") + "</div>";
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
      '<div class="grid grid-3">' +
      '<div class="stat"><strong>' + pending + '</strong><span>Pending access requests</span></div>' +
      '<div class="stat"><strong>' + teachers + '</strong><span>Active teachers</span></div>' +
      '<div class="stat"><strong>' + parents + '</strong><span>Active parents</span></div>' +
      '<div class="stat"><strong>' + (classes.classes || []).length + '</strong><span>Classes</span></div>' +
      '<div class="stat"><strong>' + (students.students || []).length + '</strong><span>Students</span></div>' +
      '<div class="stat"><strong>' + (users.users || []).length + '</strong><span>Total users</span></div></div>';
  }

  async function adminRequests(body) {
    var classes = await api("/api/classes");
    var students = await api("/api/students");
    var data = await api("/api/admin/requests");
    var list = data.requests || [];
    if (!list.length) { body.innerHTML = '<div class="card">' + (lastRequestDecision ? '<div class="success">' + esc(lastRequestDecision) + "</div>" : "") + "<p>No access requests yet.</p></div>"; return; }
    body.innerHTML = '<div class="card"><h3>Access requests</h3>' + (lastRequestDecision ? '<div class="success">' + esc(lastRequestDecision) + "</div>" : "") + '<div id="reqMsg"></div>' +
      list.map(function (r) {
        var detail = r.role === "teacher"
          ? "Teacher, class " + esc(r.className || "") + (r.subject ? ", subject " + esc(r.subject) : "")
          : "Parent, child " + esc(r.childName || "") + ", class " + esc(r.childClass || "");
        var approveBox = "";
        if (r.status === "pending") {
          if (r.role === "teacher") {
            approveBox = '<label>Assign class</label><select id="approveClass-' + r.id + '">' + classOptions(null, classes.classes) + "</select>" +
              '<p><button class="btn btn-gold btn-small" data-approve-teacher="' + r.id + '">Approve with one tap</button> ' +
              '<button class="btn btn-danger btn-small" data-reject="' + r.id + '">Reject</button></p>';
          } else {
            approveBox = '<label>Pick the child from the student list</label><select id="approveStudent-' + r.id + '"><option value="">Select a student, or create one below</option>' +
              (students.students || []).map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + " (" + esc(s.class_name || "") + ")</option>"; }).join("") + "</select>" +
              '<label>Or create the student right here</label><input id="approveNewName-' + r.id + '" placeholder="Student name, for example ' + esc(r.childName || "") + '">' +
              '<label>Class for the new student</label><select id="approveNewClass-' + r.id + '">' + classOptions(null, classes.classes) + "</select>" +
              '<p><button class="btn btn-gold btn-small" data-approve-parent="' + r.id + '">Approve with one tap</button> ' +
              '<button class="btn btn-danger btn-small" data-reject="' + r.id + '">Reject</button></p>';
          }
        }
        return '<div class="list-row"><div><strong>' + esc(r.name) + '</strong> <span class="badge ' + (r.status === "pending" ? "badge-gold" : r.status === "approved" ? "badge-green" : "badge-grey") + '">' + esc(r.status) + "</span><br>" +
          '<span class="muted">' + '<span class="nowrap">' + esc(r.phone) + '</span>' + " | " + detail + " | " + fmtDateTime(r.created_at) + "</span><br>" + approveBox + "</div></div>";
      }).join("") + "</div>";
    body.querySelectorAll("[data-reject]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction("Reject this request? The person will not be able to log in.")) return;
        try { await api("/api/admin/requests/" + btn.getAttribute("data-reject") + "/reject", { method: "POST" }); lastRequestDecision = t("requestDecisionRejected"); toast("Request rejected."); renderAdmin("requests"); }
        catch (e) { fieldError($("#reqMsg"), e); }
      });
    });
    body.querySelectorAll("[data-approve-teacher]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var id = btn.getAttribute("data-approve-teacher");
        var classId = $("#approveClass-" + id).value;
        if (!classId) { fieldError($("#reqMsg"), new Error("Pick the class to assign before approving.")); return; }
        try { await api("/api/admin/requests/" + id + "/approve", { method: "POST", body: { classId: Number(classId) } }); lastRequestDecision = t("requestDecisionApprovedTeacher"); toast("Teacher approved."); renderAdmin("requests"); }
        catch (e) { fieldError($("#reqMsg"), e); }
      });
    });
    body.querySelectorAll("[data-approve-parent]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var id = btn.getAttribute("data-approve-parent");
        var studentId = $("#approveStudent-" + id).value;
        var newName = $("#approveNewName-" + id).value.trim();
        var newClassId = $("#approveNewClass-" + id).value;
        var payload = {};
        if (studentId) payload.studentId = Number(studentId);
        else if (newName && newClassId) { payload.newStudentName = newName; payload.newStudentClassId = Number(newClassId); }
        else { fieldError($("#reqMsg"), new Error("Pick an existing student, or enter a new student name and class.")); return; }
        try { await api("/api/admin/requests/" + id + "/approve", { method: "POST", body: payload }); lastRequestDecision = t("requestDecisionApprovedParent"); toast("Parent approved and linked to the child."); renderAdmin("requests"); }
        catch (e) { fieldError($("#reqMsg"), e); }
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
    body.innerHTML = '<div class="card"><h3>Users</h3><p class="hint">Deactivating an account stops its login at once. The person is logged out immediately.</p><div id="userMsg"></div>' +
      '<div class="grid grid-2"><div><h3>Assign a teacher to a class</h3><form id="assignForm"><label for="assignTeacher">Teacher</label><select id="assignTeacher">' + teachers.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + '</select><label for="assignClass">Class</label><select id="assignClass">' + classOptions(null, classes.classes) + '</select><p><button class="btn" type="submit">Assign teacher</button></p></form></div>' +
      '<div><h3>Link a parent to a child</h3><form id="linkForm"><label for="linkParent">Parent</label><select id="linkParent">' + parents.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + '</select><label for="linkStudent">Student</label><select id="linkStudent">' + (students.students || []).map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + " (" + esc(s.class_name || "") + ")</option>"; }).join("") + '</select><p><button class="btn" type="submit">Link parent</button></p></form></div></div>' +
      '<label for="userRoleFilter">Filter by role</label><select id="userRoleFilter"><option value="">All roles</option><option value="admin">Admin</option><option value="teacher">Teacher</option><option value="parent">Parent</option></select>' +
      searchBoxHtml("userSearch", "searchUsers") +
      '<div id="userList">' + userRows(list, me) + "</div></div>";
    $("#assignForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/admin/assign-teacher", { method: "POST", body: { teacherId: Number($("#assignTeacher").value), classId: Number($("#assignClass").value) } }); toast("Teacher assigned to the class."); }
      catch (err) { fieldError($("#userMsg"), err); }
    });
    $("#linkForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/admin/link-parent", { method: "POST", body: { parentId: Number($("#linkParent").value), studentId: Number($("#linkStudent").value) } }); toast("Parent linked to the child."); }
      catch (err) { fieldError($("#userMsg"), err); }
    });
    $("#userRoleFilter").addEventListener("change", async function (e) {
      var role = e.target.value;
      var d = await api("/api/admin/users" + (role ? "?role=" + role : ""));
      $("#userList").innerHTML = userRows(d.users || [], me);
      applyListSearch($("#userSearch"), $("#userList"));
      bindUserButtons();
    });
    attachListSearch($("#userSearch"), $("#userList"));
    bindUserButtons();
    function bindUserButtons() {
      body.querySelectorAll("[data-deactivate]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          if (!confirmAction("Deactivate this account? The person will be logged out at once and cannot log in.")) return;
          try { await api("/api/admin/users/" + btn.getAttribute("data-deactivate") + "/deactivate", { method: "POST" }); toast("Account deactivated."); renderAdmin("users"); }
          catch (e) { fieldError($("#userMsg"), e); }
        });
      });
      body.querySelectorAll("[data-reactivate]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          try { await api("/api/admin/users/" + btn.getAttribute("data-reactivate") + "/reactivate", { method: "POST" }); toast("Account reactivated."); renderAdmin("users"); }
          catch (e) { fieldError($("#userMsg"), e); }
        });
      });
    }
  }
  function userRows(list, me) {
    if (!list.length) return "<p>No users yet.</p>";
    return list.map(function (u) {
      var canToggle = !(me && u.id === me.id);
      var btn = u.status === "active"
        ? '<button class="btn btn-danger btn-small" data-deactivate="' + u.id + '"' + (canToggle ? "" : " disabled") + '>Deactivate</button>'
        : '<button class="btn btn-small" data-reactivate="' + u.id + '">Reactivate</button>';
      return '<div class="list-row"><div><strong>' + esc(u.name) + '</strong> <span class="badge ' + (u.status === "active" ? "badge-green" : "badge-grey") + '">' + esc(u.status) + "</span><br>" +
        '<span class="muted">' + esc(u.role) + " | " + '<span class="nowrap">' + esc(u.phone) + '</span>' + " | since " + fmtDateTime(u.created_at) + (canToggle ? "" : " | this is you") + "</span></div>" +
        '<div class="actions">' + btn + "</div></div>";
    }).join("");
  }

  async function adminClasses(body) {
    var data = await api("/api/classes");
    body.innerHTML = '<div class="card"><h3>Classes</h3><div id="classMsg"></div>' +
      '<form id="addClassForm"><label for="newClassName">Add a class</label><div class="field-row"><input id="newClassName" required placeholder="For example, Class 6"><button class="btn" type="submit">Add class</button></div></form>' +
      '<div id="classList">' + (data.classes || []).map(function (c) {
        return '<div class="list-row"><div><strong>' + esc(c.name) + '</strong><div class="rename-row">' +
          '<input data-rename="' + c.id + '" value="' + esc(c.name) + '" aria-label="Rename ' + esc(c.name) + '">' +
          '<button class="btn btn-small" data-rename-btn="' + c.id + '">Rename</button>' +
          '<button class="btn btn-danger btn-small" data-del-class="' + c.id + '">Delete</button></div></div></div>';
      }).join("") + "</div>" +
      '<p class="hint">A class can only be deleted when it is empty. If it has students or records, the delete is refused and the reason is shown.</p></div>';
    $("#addClassForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/classes", { method: "POST", body: { name: $("#newClassName").value.trim() } }); toast("Class added."); renderAdmin("classes"); }
      catch (err) { fieldError($("#classMsg"), err); }
    });
    body.querySelectorAll("[data-rename-btn]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var id = btn.getAttribute("data-rename-btn");
        var name = $('input[data-rename="' + id + '"]').value.trim();
        try { await api("/api/classes/" + id, { method: "PUT", body: { name: name } }); toast("Class renamed."); renderAdmin("classes"); }
        catch (e) { fieldError($("#classMsg"), e); }
      });
    });
    body.querySelectorAll("[data-del-class]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction("Delete this class? It can only be deleted when it is empty.")) return;
        try { await api("/api/classes/" + btn.getAttribute("data-del-class"), { method: "DELETE" }); toast("Class deleted."); renderAdmin("classes"); }
        catch (e) { fieldError($("#classMsg"), e); }
      });
    });
  }

  async function adminStudents(body) {
    var classes = await api("/api/classes");
    var data = await api("/api/students");
    body.innerHTML = '<div class="card"><h3>Students</h3><div id="stuMsg"></div>' +
      '<form id="addStudentForm"><label for="newStuName">Add a student</label><div class="field-row"><input id="newStuName" required placeholder="Student name"><select id="newStuClass">' + classOptions(null, classes.classes) + '</select><button class="btn" type="submit">Add student</button></div></form>' +
      '<label for="stuClassFilter">Filter by class</label><select id="stuClassFilter"><option value="">All classes</option>' + (classes.classes || []).map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + "</option>"; }).join("") + "</select>" +
      searchBoxHtml("stuSearch", "searchStudents") +
      '<div id="stuList">' + studentRows(data.students || [], classes.classes) + "</div></div>";
    $("#addStudentForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var classId = $("#newStuClass").value;
      if (!classId) { fieldError($("#stuMsg"), new Error("Pick a class for the student.")); return; }
      try { await api("/api/students", { method: "POST", body: { name: $("#newStuName").value.trim(), classId: Number(classId) } }); toast("Student added."); renderAdmin("students"); }
      catch (err) { fieldError($("#stuMsg"), err); }
    });
    $("#stuClassFilter").addEventListener("change", async function (e) {
      var d = await api("/api/students" + (e.target.value ? "?classId=" + e.target.value : ""));
      $("#stuList").innerHTML = studentRows(d.students || [], classes.classes);
      applyListSearch($("#stuSearch"), $("#stuList"));
      bindStudentButtons();
    });
    attachListSearch($("#stuSearch"), $("#stuList"));
    bindStudentButtons();
    function bindStudentButtons() {
      body.querySelectorAll("[data-save-stu]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          var id = btn.getAttribute("data-save-stu");
          var name = $('input[data-stu-name="' + id + '"]').value.trim();
          var classId = $('select[data-stu-class="' + id + '"]').value;
          try { await api("/api/students/" + id, { method: "PUT", body: { name: name, classId: Number(classId) } }); toast("Student updated. The student is moved to the chosen class."); renderAdmin("students"); }
          catch (e) { fieldError($("#stuMsg"), e); }
        });
      });
      body.querySelectorAll("[data-del-stu]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          if (!confirmAction("Delete this student? Their parent links, attendance rows and marks are also removed.")) return;
          try { await api("/api/students/" + btn.getAttribute("data-del-stu"), { method: "DELETE" }); toast("Student deleted."); renderAdmin("students"); }
          catch (e) { fieldError($("#stuMsg"), e); }
        });
      });
    }
  }
  function studentRows(list, classes) {
    if (!list.length) return "<p>No students yet.</p>";
    return list.map(function (s) {
      return '<div class="list-row"><div><input data-stu-name="' + s.id + '" value="' + esc(s.name) + '" aria-label="Student name">' +
        '<select data-stu-class="' + s.id + '" aria-label="Student class">' + classOptions(s.class_id, classes) + "</select></div>" +
        '<div class="actions"><button class="btn btn-small" data-save-stu="' + s.id + '">Save</button>' +
        '<button class="btn btn-danger btn-small" data-del-stu="' + s.id + '">Delete</button></div></div>';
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
    body.innerHTML = '<div class="card"><h3>Staff attendance</h3><p class="hint">The office marks teachers daily. Pick a teacher in the monthly report to see a day by day view.</p><div id="staffMsg"></div>' +
      '<form id="staffForm"><label for="staffTeacher">Teacher</label><select id="staffTeacher">' + (teachers.users || []).map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + "</select>" +
      '<label for="staffDate">Date</label><input id="staffDate" type="date" value="' + todayStr() + '">' +
      '<label for="staffStatus">Status</label><select id="staffStatus">' + statusOptions("Present") + "</select>" +
      '<p><button class="btn" type="submit">Mark staff attendance</button></p></form></div>' +
      '<div class="card"><h3>' + esc(t("staffReport")) + ', ' + esc(month) + '</h3>' +
      '<label for="staffMonth">Month</label><input id="staffMonth" type="month" value="' + month + '">' +
      '<p><button class="btn btn-outline" type="button" id="staffCsvBtn">' + esc(t("exportCsv")) + '</button></p>' +
      '<div id="staffReport">' + staffReportHtml(report) + "</div></div>" +
      '<div class="card"><h3>' + esc(t("absentToday")) + ', ' + esc(todayStr()) + '</h3><div id="absentTodayBox">' + absentTodayHtml(report) + "</div></div>" +
      '<div class="card"><h3>All staff marks, ' + esc(month) + '</h3><div id="staffRowsBox">' + staffRows(rows, true) + "</div></div>" +
      '<div class="card"><h3>Day by day view</h3><p class="hint">Pick a teacher and a date to see that day record, for the Principal.</p>' +
      '<div class="field-row"><select id="dayTeacher">' + (teachers.users || []).map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + '</select>' +
      '<input id="dayDate" type="date" value="' + todayStr() + '"><button class="btn" type="button" id="dayBtn">View day</button></div>' +
      '<div id="dayResult"></div></div>';
    $("#staffForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/staff-attendance", { method: "POST", body: { teacherId: Number($("#staffTeacher").value), date: $("#staffDate").value, status: $("#staffStatus").value } }); toast("Staff attendance marked."); renderAdmin("staff"); }
      catch (err) { fieldError($("#staffMsg"), err); }
    });
    bindAdminDeletes(body, function () { renderAdmin("staff"); });
    $("#staffCsvBtn").addEventListener("click", function () {
      if (!currentReport) { toast(t("reportNotAvailable")); return; }
      downloadBlob(new Blob([staffReportCsv(currentReport)], { type: "text/csv" }), "dar-e-ilm-staff-report-" + (currentReport.month || monthStr()) + ".csv");
      toast("Staff report downloaded.");
    });
    async function loadStaffMonth(m) {
      try {
        var d = await api("/api/staff-attendance?month=" + m);
        $("#staffRowsBox").innerHTML = staffRows(d.staffAttendance || [], true);
        bindAdminDeletes($("#staffRowsBox"), function () { renderAdmin("staff"); });
      } catch (e) { $("#staffRowsBox").innerHTML = '<div class="error">' + esc(e.message) + "</div>"; }
      try {
        currentReport = await api("/api/admin/staff-report?month=" + m);
        $("#staffReport").innerHTML = staffReportHtml(currentReport);
        $("#absentTodayBox").innerHTML = absentTodayHtml(currentReport);
      } catch (e) {
        currentReport = null;
        $("#staffReport").innerHTML = "<p>" + esc(t("reportNotAvailable")) + "</p>";
      }
    }
    $("#staffMonth").addEventListener("change", function (e) { loadStaffMonth(e.target.value); });
    $("#dayBtn").addEventListener("click", async function () {
      var tid = $("#dayTeacher").value, date = $("#dayDate").value;
      try {
        var d = await api("/api/staff-attendance/teacher/" + tid + "/day/" + date);
        $("#dayResult").innerHTML = d.record
          ? '<p><strong>' + esc(d.record.teacher_name || "") + '</strong> on ' + esc(date) + ': <span class="status-' + esc(d.record.status) + '">' + esc(d.record.status) + "</span></p>"
          : "<p>No record for that day.</p>";
      } catch (e) { $("#dayResult").innerHTML = '<div class="error">' + esc(e.message) + "</div>"; }
    });
  }
  function staffRows(rows, canDelete) {
    if (!rows.length) return "<p>No staff attendance rows for this month yet.</p>";
    return '<div class="table-wrap"><table><thead><tr><th>Teacher</th><th>Date</th><th>Status</th><th>Marked</th>' + (canDelete ? "<th></th>" : "") + '</tr></thead><tbody>' +
      rows.map(function (r) { return "<tr><td>" + esc(r.teacher_name) + "</td><td>" + fmtDate(r.date) + '</td><td><span class="status-' + esc(r.status) + '">' + esc(r.status) + "</span></td><td>" + markedLineHtml(r) + "</td>" + (canDelete ? '<td><button class="btn btn-danger btn-small" data-del-staff-att="' + r.id + '">' + esc(t("deleteLabel")) + "</button></td>" : "") + "</tr>"; }).join("") + "</tbody></table></div>";
  }
  /* Monthly staff report table, from GET /api/admin/staff-report. */
  function staffReportHtml(report) {
    if (!report) return "<p>" + esc(t("reportNotAvailable")) + "</p>";
    var list = report.teachers || [];
    if (!list.length) return "<p>" + esc(t("noTeachersYet")) + "</p>";
    return '<div class="table-wrap"><table><thead><tr><th>Teacher</th><th>' + esc(t("attPresent")) + '</th><th>' + esc(t("attAbsent")) + '</th><th>' + esc(t("attLate")) + '</th><th>' + esc(t("attLeave")) + '</th><th>' + esc(t("daysMarked")) + '</th><th>' + esc(t("attendanceThisMonth")) + '</th></tr></thead><tbody>' +
      list.map(function (r) {
        var pct = (r.percent === null || r.percent === undefined) ? esc(t("noAttendanceYet")) : esc(r.percent) + "%";
        return "<tr><td>" + esc(r.name || "") + "<br><span class='muted'>" + '<span class="nowrap">' + esc(r.phone || "") + '</span>' + "</span></td><td>" + (r.present || 0) + "</td><td>" + (r.absent || 0) + "</td><td>" + (r.late || 0) + "</td><td>" + (r.leave || 0) + "</td><td>" + (r.daysMarked || r.days_marked || r.total || 0) + "</td><td><strong>" + pct + "</strong></td></tr>";
      }).join("") + "</tbody></table></div>";
  }
  /* Teachers with no staff attendance marked today, plus those marked Absent today. */
  function absentTodayHtml(report) {
    if (!report) return "<p>" + esc(t("reportNotAvailable")) + "</p>";
    var list = report.absentToday || [];
    if (!list.length) return "<p>" + esc(t("allMarkedToday")) + "</p>";
    return list.map(function (r) {
      var reason = r.reason === "absent" ? t("markedAbsentReason") : t("notMarkedReason");
      return '<div class="list-row"><div><strong>' + esc(r.name || "") + '</strong><br><span class="muted">' + '<span class="nowrap">' + esc(r.phone || "") + '</span>' + "</span></div>" +
        '<div class="actions"><span class="badge">' + esc(reason) + "</span></div></div>";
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
    body.innerHTML = '<div class="card"><h3>Office instructions and duties</h3><p class="hint">Send to one teacher or to all teachers. Teacher acknowledgement is shown below.</p><div id="insMsg"></div>' +
      '<form id="insForm"><label for="insTeacher">Send to</label><select id="insTeacher"><option value="">All teachers</option>' + (teachers.users || []).map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + "</select>" +
      '<label for="insTitle">Title</label><input id="insTitle" required>' +
      '<label for="insBody">Details</label><textarea id="insBody" required></textarea>' +
      '<label for="insDue">Due date</label><input id="insDue" type="date">' +
      '<p><button class="btn" type="submit">Send instruction</button></p></form></div>' +
      '<div class="card"><h3>Sent instructions</h3>' + instructionRows(data.instructions || [], teachers.users || [], true) + "</div>";
    $("#insForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var tid = $("#insTeacher").value;
      var payload = { title: $("#insTitle").value.trim(), body: $("#insBody").value.trim(), dueDate: $("#insDue").value || undefined, targetTeacherId: tid ? Number(tid) : null };
      try { await api("/api/instructions", { method: "POST", body: payload }); toast("Instruction sent."); renderAdmin("instructions"); }
      catch (err) { fieldError($("#insMsg"), err); }
    });
  }
  function instructionRows(list, teachers, isAdmin) {
    if (!list.length) return "<p>No instructions yet.</p>";
    function teacherName(id) {
      if (!id) return "All teachers";
      var found = (teachers || []).find(function (u) { return String(u.id) === String(id); });
      return found ? found.name : "Teacher " + id;
    }
    return list.map(function (x) {
      return '<div class="list-row"><div><strong>' + esc(x.title) + '</strong><br>' + esc(x.body) + '<br><span class="muted">To ' + esc(teacherName(x.target_teacher_id)) + " | due " + (x.due_date ? fmtDate(x.due_date) : "no due date") + " | " + fmtDateTime(x.created_at) + "</span>" +
        (isAdmin ? "" : '<br><span class="muted">Acknowledged: ' + (x.acknowledged ? "Yes" : "Not yet") + "</span>") + "</div>" +
        (!isAdmin && !x.acknowledged ? '<div class="actions"><button class="btn btn-small" data-ack="' + x.id + '">Acknowledge</button></div>' : "") + "</div>";
    }).join("");
  }

  async function adminTimetable(body) {
    var classes = await api("/api/classes");
    var teachers = await api("/api/admin/users?role=teacher");
    var data = await api("/api/timetable");
    body.innerHTML = '<div class="card"><h3>Class timetable</h3><div id="ttMsg"></div>' +
      '<form id="ttForm"><div class="grid grid-2">' +
      '<div><label for="ttClass">Class</label><select id="ttClass">' + classOptions(null, classes.classes) + "</select></div>" +
      '<div><label for="ttTeacher">Teacher</label><select id="ttTeacher">' + (teachers.users || []).map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + "</select></div>" +
      '<div><label for="ttDay">Day</label><select id="ttDay">' + dayOptions("Monday") + "</select></div>" +
      '<div><label for="ttSubject">Subject</label><input id="ttSubject" required></div>' +
      '<div><label for="ttStart">Start time</label><input id="ttStart" type="time" value="08:00" required></div>' +
      '<div><label for="ttEnd">End time</label><input id="ttEnd" type="time" value="08:45" required></div></div>' +
      '<p><button class="btn" type="submit">Add lecture</button></p></form></div>' +
      '<div class="card"><h3>All lectures</h3>' + timetableRows(data.timetable || [], true) + "</div>" +
      '<div class="card"><h3>By teacher view</h3><p class="hint">Pick a teacher to see the whole week of lectures with class, day and time.</p>' +
      '<div class="field-row"><select id="byTeacherSel"><option value="">Select a teacher</option>' + (teachers.users || []).map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + "</option>"; }).join("") + '</select></div>' +
      '<div id="byTeacherResult"></div></div>';
    $("#ttForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try {
        await api("/api/timetable", { method: "POST", body: { classId: Number($("#ttClass").value), teacherId: Number($("#ttTeacher").value), day: $("#ttDay").value, subject: $("#ttSubject").value.trim(), startTime: $("#ttStart").value, endTime: $("#ttEnd").value } });
        toast("Lecture added."); renderAdmin("timetable");
      } catch (err) { fieldError($("#ttMsg"), err); }
    });
    bindTimetableButtons(body, "admin");
    $("#byTeacherSel").addEventListener("change", async function (e) {
      if (!e.target.value) { $("#byTeacherResult").innerHTML = ""; return; }
      var d = await api("/api/timetable/teacher/" + e.target.value);
      $("#byTeacherResult").innerHTML = byDayHtml(d.byDay || {}, d.timetable || []);
    });
  }
  function timetableRows(list, canEdit) {
    if (!list.length) return "<p>No timetable entries yet.</p>";
    return list.map(function (x) {
      return '<div class="list-row"><div><strong>' + esc(x.subject) + '</strong> ' + esc(x.class_name || "") + '<br><span class="muted">' + esc(x.day) + ", " + esc(x.start_time) + " to " + esc(x.end_time) + " | " + esc(x.teacher_name || "") + "</span></div>" +
        (canEdit ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-tt="' + x.id + '">Delete</button></div>' : "") + "</div>";
    }).join("");
  }
  function byDayHtml(byDay, flat) {
    var days = Object.keys(byDay);
    if (!days.length) days = DAYS;
    return '<div class="grid grid-2">' + days.map(function (day) {
      var rows = byDay[day] || flat.filter(function (x) { return x.day === day; });
      return '<div class="day-col"><h3>' + esc(day) + "</h3>" + (rows.length ? rows.map(function (x) { return "<p><strong>" + esc(x.subject) + "</strong> " + esc(x.class_name || "") + "<br><span class='muted'>" + esc(x.start_time) + " to " + esc(x.end_time) + "</span></p>"; }).join("") : '<p class="muted">No lectures.</p>') + "</div>";
    }).join("") + "</div>";
  }
  function bindTimetableButtons(root, role) {
    root.querySelectorAll("[data-del-tt]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction("Delete this lecture?")) return;
        try { await api("/api/timetable/" + btn.getAttribute("data-del-tt"), { method: "DELETE" }); toast("Lecture deleted."); if (role === "admin") renderAdmin("timetable"); else renderTeacher("timetable"); }
        catch (e) { toast(e.message); }
      });
    });
  }

  async function adminNotices(body) {
    var data = await api("/api/notices");
    body.innerHTML = '<div class="card"><h3>Notices</h3><div id="noticeMsg"></div>' +
      '<form id="noticeForm"><label for="noticeTitle">Title</label><input id="noticeTitle" required>' +
      '<label for="noticeBody">Notice</label><textarea id="noticeBody" required></textarea>' +
      '<label for="noticeScope">Show to</label><select id="noticeScope"><option value="all">Everyone</option><option value="teachers">Teachers only</option><option value="parents">Parents only</option></select>' +
      '<p><button class="btn" type="submit">Post notice</button></p></form></div>' +
      '<div class="card"><h3>All notices</h3>' + noticeRows(data.notices || [], true) + "</div>";
    $("#noticeForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/notices", { method: "POST", body: { title: $("#noticeTitle").value.trim(), body: $("#noticeBody").value.trim(), scope: $("#noticeScope").value } }); toast("Notice posted."); renderAdmin("notices"); }
      catch (err) { fieldError($("#noticeMsg"), err); }
    });
    bindAdminDeletes(body, function () { renderAdmin("notices"); });
  }
  function noticeRows(list, canDelete) {
    if (!list.length) return "<p>No notices yet.</p>";
    return list.map(function (n) {
      return '<div class="list-row"><div><strong>' + esc(n.title) + '</strong> <span class="pill">' + esc(n.scope || "all") + "</span><br>" + esc(n.body) + '<br><span class="muted">' + fmtDateTime(n.created_at) + "</span></div>" +
        (canDelete ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-notice="' + n.id + '">' + esc(t("deleteLabel")) + "</button></div>" : "") + "</div>";
    }).join("");
  }

  async function adminMessages(body) {
    var threads = null;
    try { threads = await api("/api/admin/threads"); }
    catch (e) { return adminMessagesLegacy(body); }
    var list = threads.threads || [];
    body.innerHTML = '<div class="card"><h3>' + esc(t("allThreads")) + '</h3><p class="hint">Every teacher and parent conversation, read-only. Open a thread to read the full conversation or delete a message.</p>' +
      searchBoxHtml("adminThreadSearch", "searchThreads") + '<div id="adminThreadList">' +
      (list.length ? list.map(function (th) {
        return '<div class="list-row"><div><strong>' + esc(th.teacherName || "") + '</strong> with <strong>' + esc(th.parentName || "") + '</strong><br><span class="muted">' + esc(th.lastMessage || "") + " | " + fmtDateTime(th.lastAt) + '</span></div><div class="actions"><button class="btn btn-small" data-open-admin-thread="' + th.teacherId + ":" + th.parentId + '" data-thread-label="' + esc((th.teacherName || "") + " and " + (th.parentName || "")) + '">Open</button></div></div>';
      }).join("") : "<p>" + esc(t("noThreadsYet")) + "</p>") + '</div><div id="adminThreadBox"></div></div>';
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
      box.innerHTML = '<h3>Conversation: ' + esc(label || "") + '</h3><div id="adminThreadMsgs">' +
        (msgs.length ? msgs.map(function (m) {
          return '<div class="list-row"><div><strong>' + esc(m.senderName || m.sender_name || "") + ':</strong> ' + esc(m.body) + '<br><span class="muted small">' + fmtDateTime(m.createdAt || m.created_at) + "</span></div>" +
            '<div class="actions"><button class="btn btn-danger btn-small" data-del-msg="' + m.id + '">' + esc(t("deleteLabel")) + "</button></div></div>";
        }).join("") : "<p>No messages in this thread yet.</p>") + "</div>";
      bindAdminDeletes(box, function () { openAdminThread(box, teacherId, parentId, label); });
    } catch (e) { box.innerHTML = '<div class="error">' + esc(e.message) + "</div>"; }
  }
  /* Fallback used only if the new admin threads endpoint is not live yet. */
  async function adminMessagesLegacy(body) {
    var threads = await api("/api/messages/threads");
    body.innerHTML = '<div class="card"><h3>Messages</h3><p class="hint">The admin can message anyone. Pick a conversation to open it.</p>' +
      searchBoxHtml("adminThreadSearch", "searchThreads") + '<div id="threadList">' +
      ((threads.threads || []).length ? (threads.threads || []).map(function (th) {
        return '<div class="list-row"><div><strong>' + esc(th.name) + '</strong> (' + esc(th.role) + ')' + unreadBadgeHtml(th.unreadCount) + '<br><span class="muted">' + esc(th.lastMessage || "") + " | " + fmtDateTime(th.lastAt) + '</span></div><div class="actions"><button class="btn btn-small" data-open-thread="' + th.userId + '" data-thread-name="' + esc(th.name) + '">Open</button></div></div>';
      }).join("") : "<p>No conversations yet.</p>") + "</div>" +
      '<div id="threadBox"></div></div>';
    attachListSearch($("#adminThreadSearch"), $("#threadList"));
    body.querySelectorAll("[data-open-thread]").forEach(function (btn) {
      btn.addEventListener("click", function () { openThread($("#threadBox"), Number(btn.getAttribute("data-open-thread")), btn.getAttribute("data-thread-name")); });
    });
  }

  /* Two way thread with one user: read the thread, then send a reply.
     Opening the thread marks their messages to you as read on the server. */
  async function openThread(box, otherUserId, otherName) {
    if (!box) return;
    box.innerHTML = loadingHtml();
    try {
      var data = await api("/api/messages?withUserId=" + otherUserId);
      var msgs = data.messages || [];
      var me = getUser();
      box.innerHTML = '<h3>Conversation with ' + esc(otherName || "") + '</h3><div id="threadMsgs">' +
        (msgs.length ? msgs.map(function (m) {
          var mine = me && String(m.sender_id) === String(me.id);
          return '<div class="list-row"><div><strong>' + (mine ? esc(t("youLabel")) : esc(otherName || "")) + ':</strong> ' + esc(m.body) + '<br><span class="muted small">' + fmtDateTime(m.created_at) + "</span></div></div>";
        }).join("") : "<p>No messages in this thread yet.</p>") + "</div>" +
        '<form id="threadReplyForm"><label for="threadReplyText">Reply</label><textarea id="threadReplyText" required></textarea><p><button class="btn btn-gold" type="submit">Send message</button></p></form><div id="threadReplyMsg"></div>';
      $("#threadReplyForm").addEventListener("submit", async function (e) {
        e.preventDefault();
        try {
          await api("/api/messages", { method: "POST", body: { receiverId: otherUserId, body: $("#threadReplyText").value.trim() } });
          toast("Message sent.");
          openThread(box, otherUserId, otherName);
        } catch (err) { fieldError($("#threadReplyMsg"), err); }
      });
    } catch (e) { box.innerHTML = '<div class="error">' + esc(e.message) + "</div>"; }
  }

  /* ADMIN, Fees: fee per class, record payments, monthly report, CSV export. */
  async function adminFees(body) {
    var period = monthStr();
    var classesData = await api("/api/classes");
    var classes = classesData.classes || [];
    var studentsData = await api("/api/students");
    var allStudents = studentsData.students || [];
    var settingsData = await api("/api/admin/fees/settings").catch(function () { return { settings: [] }; });
    var settings = settingsData.settings || [];
    var currentRows = [];
    body.innerHTML =
      '<div class="card"><h3>' + esc(t("feePerClass")) + '</h3><p class="hint">' + esc(t("feeSetHint")) + '</p><div id="feeSetMsg"></div>' +
      '<form id="feeSetForm" class="fee-form"><label for="feeSetClass">' + esc(t("classLabel")) + '</label><select id="feeSetClass">' + classOptions(null, classes) + "</select>" +
      '<label for="feeSetAmount">' + esc(t("feeAmount")) + '</label><input id="feeSetAmount" type="number" min="1" step="1" required>' +
      '<label for="feeSetPeriodLabel">' + esc(t("feePeriodLabel")) + '</label><input id="feeSetPeriodLabel" placeholder="' + esc(t("feePeriodLabelHint")) + '">' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("feeSave")) + '</button></p></form>' +
      '<h3>' + esc(t("feeCurrent")) + '</h3><div id="feeSettingsList">' + feeSettingsHtml(settings) + "</div></div>" +
      '<div class="card"><h3>' + esc(t("recordPayment")) + '</h3><div id="feePayMsg"></div>' +
      '<form id="feePayForm" class="fee-form"><label for="feePayClass">' + esc(t("classLabel")) + '</label><select id="feePayClass">' + classOptions(null, classes) + "</select>" +
      '<label for="feePayStudent">' + esc(t("feeStudent")) + '</label><select id="feePayStudent"><option value="">' + esc(t("feeSelectStudent")) + "</option></select>" +
      '<label for="feePayPeriod">' + esc(t("feePeriod")) + '</label><input id="feePayPeriod" type="month" value="' + esc(period) + '" required>' +
      '<label for="feePayAmount">' + esc(t("feeAmountPaid")) + '</label><input id="feePayAmount" type="number" min="1" step="1" required>' +
      '<label for="feePayMethod">' + esc(t("feeMethod")) + '</label><select id="feePayMethod"><option value="cash">' + esc(t("feeMethodCash")) + '</option><option value="bank">' + esc(t("feeMethodBank")) + '</option><option value="online">' + esc(t("feeMethodOnline")) + '</option><option value="other">' + esc(t("feeMethodOther")) + "</option></select>" +
      '<label for="feePayReceipt">' + esc(t("feeReceiptNo")) + '</label><input id="feePayReceipt">' +
      '<label for="feePayNote">' + esc(t("feeNote")) + '</label><input id="feePayNote">' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("feeSavePayment")) + '</button></p></form></div>' +
      '<div class="card hidden" id="feeEditBox"><h3>' + esc(t("feeEditPayment")) + '</h3><div id="feeEditMsg"></div>' +
      '<form id="feeEditForm" class="fee-form"><input type="hidden" id="feeEditId">' +
      '<label for="feeEditAmount">' + esc(t("feeAmountPaid")) + '</label><input id="feeEditAmount" type="number" min="0" step="1">' +
      '<label for="feeEditMethod">' + esc(t("feeMethod")) + '</label><select id="feeEditMethod"><option value="cash">' + esc(t("feeMethodCash")) + '</option><option value="bank">' + esc(t("feeMethodBank")) + '</option><option value="online">' + esc(t("feeMethodOnline")) + '</option><option value="other">' + esc(t("feeMethodOther")) + "</option></select>" +
      '<label for="feeEditReceipt">' + esc(t("feeReceiptNo")) + '</label><input id="feeEditReceipt">' +
      '<label for="feeEditNote">' + esc(t("feeNote")) + '</label><input id="feeEditNote">' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("saveChanges")) + '</button> <button class="btn btn-outline" type="button" id="feeEditCancel">' + esc(t("feeCancel")) + "</button></p></form></div>" +
      '<div class="card"><h3>' + esc(t("feeReport")) + '</h3><div id="feeReportMsg"></div>' +
      '<div class="field-row"><div><label for="feeReportClass">' + esc(t("classLabel")) + '</label><select id="feeReportClass"><option value="">' + esc(t("feeAllClasses")) + "</option>" + (classes || []).map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + "</option>"; }).join("") + "</select></div>" +
      '<div><label for="feeReportPeriod">' + esc(t("feePeriod")) + '</label><input id="feeReportPeriod" type="month" value="' + esc(period) + '"></div></div>' +
      searchBoxHtml("feeSearchInput", "feeSearch") +
      '<p><button class="btn btn-outline" type="button" id="feeExportBtn">' + esc(t("feeExport")) + "</button></p>" +
      '<div id="feeReportBox">' + loadingHtml() + "</div></div>";
    function feeSettingsHtml(list) {
      if (!list.length) return '<p class="empty-state">' + esc(t("feeNoSettings")) + "</p>";
      return list.map(function (s) {
        return '<div class="list-row"><div><strong>' + esc(s.className || "") + "</strong><br><span class='muted'>" + formatRs(s.amount) + (s.periodLabel ? " | " + esc(s.periodLabel) : "") + "</span></div></div>";
      }).join("");
    }
    function feeRecordId(row) { return row.id || row.recordId || row.paymentId || row.feeRecordId || null; }
    function feeReportHtml(data) {
      var totals = data.totals || {};
      var rows = data.rows || [];
      currentRows = rows;
      var head = '<div class="fee-cards">' +
        '<div class="fee-total-card"><strong>' + formatRs(totals.due || 0) + "</strong><span>" + esc(t("feeDue")) + "</span></div>" +
        '<div class="fee-total-card"><strong>' + formatRs(totals.collected || 0) + "</strong><span>" + esc(t("feeCollected")) + "</span></div>" +
        '<div class="fee-total-card"><strong>' + formatRs(totals.pending || 0) + "</strong><span>" + esc(t("feePending")) + "</span></div>" +
        '<div class="fee-total-card"><strong>' + (totals.students || 0) + "</strong><span>" + esc(t("totalStudents")) + "</span></div></div>" +
        "<p class='muted'>" + esc(t("feePaid")) + " " + (totals.paidCount || 0) + " | " + esc(t("feePartial")) + " " + (totals.partialCount || 0) + " | " + esc(t("feeUnpaid")) + " " + (totals.unpaidCount || 0) + "</p>";
      if (!rows.length) return head + '<p class="empty-state">' + esc(t("feeNoRows")) + "</p>";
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
      var classId = $("#feeSetClass").value;
      if (!classId) { fieldError($("#feeSetMsg"), new Error(t("feePickClassFirst"))); return; }
      var amount = Number($("#feeSetAmount").value);
      if (!amount || amount <= 0) { fieldError($("#feeSetMsg"), new Error(t("feeEnterAmount"))); return; }
      try {
        await api("/api/admin/fees/settings", { method: "PUT", body: { classId: Number(classId), amount: amount, periodLabel: $("#feeSetPeriodLabel").value.trim() || undefined } });
        toast(t("feeSaved"));
        var d = await api("/api/admin/fees/settings").catch(function () { return { settings: [] }; });
        settings = d.settings || [];
        $("#feeSettingsList").innerHTML = feeSettingsHtml(settings);
        loadReport();
      } catch (err) { fieldError($("#feeSetMsg"), err); }
    });
    $("#feePayClass").addEventListener("change", function (e) {
      var classId = e.target.value;
      var list = classId ? allStudents.filter(function (s) { return String(s.class_id) === String(classId); }) : [];
      $("#feePayStudent").innerHTML = '<option value="">' + esc(t("feeSelectStudent")) + "</option>" + list.map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + "</option>"; }).join("");
    });
    $("#feePayForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var studentId = $("#feePayStudent").value;
      if (!studentId) { fieldError($("#feePayMsg"), new Error(t("feePickStudentFirst"))); return; }
      var amount = Number($("#feePayAmount").value);
      if (!amount || amount <= 0) { fieldError($("#feePayMsg"), new Error(t("feeEnterAmount"))); return; }
      try {
        await api("/api/admin/fees/payments", { method: "POST", body: { studentId: Number(studentId), period: $("#feePayPeriod").value || monthStr(), amountPaid: amount, method: $("#feePayMethod").value, receiptNo: $("#feePayReceipt").value.trim() || undefined, note: $("#feePayNote").value.trim() || undefined } });
        toast(t("feePaymentSaved"));
        e.target.reset();
        $("#feePayPeriod").value = $("#feeReportPeriod").value || monthStr();
        loadReport();
      } catch (err) { fieldError($("#feePayMsg"), err); }
    });
    $("#feeEditCancel").addEventListener("click", function () { $("#feeEditBox").classList.add("hidden"); });
    $("#feeEditForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var id = $("#feeEditId").value;
      try {
        await api("/api/admin/fees/records/" + id, { method: "PUT", body: { amountPaid: Number($("#feeEditAmount").value), method: $("#feeEditMethod").value, receiptNo: $("#feeEditReceipt").value.trim() || undefined, note: $("#feeEditNote").value.trim() || undefined } });
        toast(t("feePaymentUpdated"));
        $("#feeEditBox").classList.add("hidden");
        loadReport();
      } catch (err) { fieldError($("#feeEditMsg"), err); }
    });
    $("#feeReportClass").addEventListener("change", loadReport);
    $("#feeReportPeriod").addEventListener("change", loadReport);
    $("#feeSearchInput").addEventListener("input", applyFeeSearch);
    $("#feeExportBtn").addEventListener("click", async function () {
      var p = $("#feeReportPeriod").value || monthStr();
      try { await apiCsv("/api/admin/fees/export?period=" + encodeURIComponent(p), "dar-e-ilm-fees-" + p + ".csv"); toast(t("feeExported")); }
      catch (e) { fieldError($("#feeReportMsg"), e); }
    });
    loadReport();
  }

  /* ADMIN, Admissions: applications from the Google Form, add as student or dismiss, CSV import. */
  async function adminAdmissions(body) {
    var classesData = await api("/api/classes");
    var classes = classesData.classes || [];
    var data = await api("/api/admin/admissions");
    var list = data.admissions || [];
    function totalsLine(rows) {
      var p = rows.filter(function (a) { return String(a.status || "").toLowerCase() === "pending"; }).length;
      var ad = rows.filter(function (a) { return String(a.status || "").toLowerCase() === "added"; }).length;
      var d = rows.filter(function (a) { return String(a.status || "").toLowerCase() === "dismissed"; }).length;
      return "<p class='muted'>" + esc(t("admPending")) + " " + p + " | " + esc(t("admAdded")) + " " + ad + " | " + esc(t("admDismissed")) + " " + d + "</p>";
    }
    function admTableHtml(rows) {
      if (!rows.length) return '<p class="empty-state">' + esc(t("admNoRows")) + "</p>";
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
      '<div class="card"><h3>' + esc(t("admTitle")) + '</h3><p class="hint">' + esc(t("admHint")) + '</p><div id="admMsg"></div>' +
      '<div id="admTotals">' + totalsLine(list) + "</div>" +
      '<div class="field-row"><div><label for="admStatusFilter">' + esc(t("admStatus")) + '</label><select id="admStatusFilter"><option value="">' + esc(t("admAllStatuses")) + '</option><option value="pending">' + esc(t("admPending")) + '</option><option value="added">' + esc(t("admAdded")) + '</option><option value="dismissed">' + esc(t("admDismissed")) + "</option></select></div></div>" +
      searchBoxHtml("admSearchInput", "admSearch") +
      '<div id="admTableBox">' + admTableHtml(list) + "</div></div>" +
      '<div class="card"><h3>' + esc(t("admImport")) + '</h3><p class="hint">' + esc(t("admImportHint")) + '</p><div id="admImportMsg"></div>' +
      '<form id="admImportForm"><label for="admCsvFile">' + esc(t("chooseFile")) + '</label><input id="admCsvFile" type="file" accept=".csv,text/csv" required>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("admImport")) + "</button></p></form></div>";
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
        $("#admTotals").innerHTML = totalsLine(list);
        box.innerHTML = admTableHtml(list);
        bindAdmButtons();
        applyAdmSearch();
      } catch (err) { box.innerHTML = '<div class="error">' + esc(err.message) + "</div>"; }
    });
    $("#admImportForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var file = $("#admCsvFile").files[0];
      if (!file) { fieldError($("#admImportMsg"), new Error(t("admChooseFile"))); return; }
      var reader = new FileReader();
      reader.onload = async function () {
        try {
          var res = await api("/api/admin/admissions/import", { method: "POST", body: { csv: String(reader.result || "") } });
          toast(t("admImportDone") + " " + (res.created || 0) + " " + t("admCreated") + ", " + (res.updated || 0) + " " + t("admUpdated") + ", " + (res.skipped || 0) + " " + t("admSkipped") + ".");
          renderAdmin("admissions");
        } catch (err) { fieldError($("#admImportMsg"), err); }
      };
      reader.onerror = function () { fieldError($("#admImportMsg"), new Error(t("admChooseFile"))); };
      reader.readAsText(file);
    });
  }

  /* ADMIN, Courses: create a course, list it with syllabus topics in order,
     add or delete topics, edit or reassign, delete the course. Admin only. */
  async function adminCourses(body) {
    var classes = await api("/api/classes");
    var teachers = await api("/api/admin/users?role=teacher");
    var data = await api("/api/courses").catch(function () { return { courses: [] }; });
    var courses = data.courses || [];
    body.innerHTML = '<div class="card"><h3>' + esc(t("courses")) + '</h3><p class="hint">Create a course, link it to a class and a teacher, then add its syllabus topics in order.</p><div id="courseMsg"></div>' +
      '<form id="courseForm"><div class="grid grid-2">' +
      '<div><label for="courseName">' + esc(t("courseName")) + '</label><input id="courseName" required></div>' +
      '<div><label for="courseSubject">' + esc(t("subjectLabel")) + '</label><input id="courseSubject" required placeholder="For example, English"></div>' +
      '<div><label for="courseClass">' + esc(t("classLabel")) + '</label><select id="courseClass">' + classOptions(null, classes.classes) + '</select></div>' +
      '<div><label for="courseTeacher">Teacher</label><select id="courseTeacher">' + teacherOptions(teachers.users || [], null) + '</select></div></div>' +
      '<label for="courseDesc">' + esc(t("descriptionLabel")) + '</label><textarea id="courseDesc"></textarea>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("addCourse")) + '</button></p></form></div>' +
      '<div id="courseList">' + courseCardsHtml(courses, classes.classes, teachers.users || []) + "</div>";
    $("#courseForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var classId = $("#courseClass").value, teacherId = $("#courseTeacher").value;
      if (!classId || !teacherId) { fieldError($("#courseMsg"), new Error("Pick a class and a teacher for the course.")); return; }
      try { await api("/api/courses", { method: "POST", body: { name: $("#courseName").value.trim(), subject: $("#courseSubject").value.trim(), classId: Number(classId), teacherId: Number(teacherId), description: $("#courseDesc").value.trim() } }); toast("Course added."); renderAdmin("courses"); }
      catch (err) { fieldError($("#courseMsg"), err); }
    });
    bindCourseButtons(body, classes.classes, teachers.users || []);
  }
  function courseCardsHtml(courses, classes, teachers) {
    if (!courses.length) return '<div class="card"><p>' + esc(t("noCoursesYet")) + "</p></div>";
    return courses.map(function (c) {
      var topics = (c.topics || []).slice().sort(function (a, b) { return (a.position || 0) - (b.position || 0); });
      return '<div class="card course-card"><h3>' + esc(c.name) + '</h3>' +
        '<p class="muted">' + esc(c.subject || "") + " | " + esc(c.className || "") + " | " + esc(c.teacherName || "") + "</p>" +
        (c.description ? "<p>" + esc(c.description) + "</p>" : "") +
        '<h4>' + esc(t("topicsLabel")) + " (" + topics.length + ")</h4>" +
        (topics.length ? '<ol class="topic-list">' + topics.map(function (tp) {
          return '<li><strong>' + esc(tp.title) + "</strong>" + (tp.details ? "<br>" + esc(tp.details) : "") +
            ' <button class="btn btn-danger btn-small" data-del-topic="' + c.id + ":" + tp.id + '">' + esc(t("deleteTopic")) + "</button></li>";
        }).join("") + "</ol>" : "<p class='muted'>" + esc(t("noTopicsYet")) + "</p>") +
        '<form class="topic-form" data-topic-form="' + c.id + '"><label>' + esc(t("topicTitle")) + '</label><input data-topic-title required placeholder="For example, Alphabet sounds">' +
        '<label>' + esc(t("topicDetails")) + '</label><input data-topic-details placeholder="Short details for the teacher">' +
        '<p><button class="btn btn-small" type="submit">' + esc(t("addTopic")) + '</button></p></form>' +
        '<details class="edit-course"><summary>' + esc(t("editCourse")) + '</summary>' +
        '<form data-edit-form="' + c.id + '"><div class="grid grid-2">' +
        '<div><label>Teacher</label><select data-edit-teacher>' + teacherOptions(teachers, c.teacherId) + '</select></div>' +
        '<div><label>' + esc(t("classLabel")) + '</label><select data-edit-class>' + classOptions(c.classId, classes) + '</select></div>' +
        '<div><label>' + esc(t("subjectLabel")) + '</label><input data-edit-subject value="' + esc(c.subject || "") + '"></div>' +
        '<div><label>' + esc(t("descriptionLabel")) + '</label><input data-edit-desc value="' + esc(c.description || "") + '"></div></div>' +
        '<p><button class="btn btn-small" type="submit">' + esc(t("saveChanges")) + '</button></p></form></details>' +
        '<p><button class="btn btn-danger btn-small" data-del-course="' + c.id + '">' + esc(t("deleteCourse")) + "</button></p></div>";
    }).join("");
  }
  function bindCourseButtons(body) {
    body.querySelectorAll("[data-topic-form]").forEach(function (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var courseId = form.getAttribute("data-topic-form");
        var title = form.querySelector("[data-topic-title]").value.trim();
        var details = form.querySelector("[data-topic-details]").value.trim();
        if (!title) return;
        try { await api("/api/courses/" + courseId + "/topics", { method: "POST", body: { title: title, details: details } }); toast("Topic added."); renderAdmin("courses"); }
        catch (err) { toast(err.message); }
      });
    });
    body.querySelectorAll("[data-edit-form]").forEach(function (form) {
      form.addEventListener("submit", async function (e) {
        e.preventDefault();
        var courseId = form.getAttribute("data-edit-form");
        var teacherId = form.querySelector("[data-edit-teacher]").value;
        var classId = form.querySelector("[data-edit-class]").value;
        if (!teacherId || !classId) { toast("Pick a teacher and a class."); return; }
        try {
          await api("/api/courses/" + courseId, { method: "PUT", body: { teacherId: Number(teacherId), classId: Number(classId), subject: form.querySelector("[data-edit-subject]").value.trim(), description: form.querySelector("[data-edit-desc]").value.trim() } });
          toast("Course updated."); renderAdmin("courses");
        } catch (err) { toast(err.message); }
      });
    });
    body.querySelectorAll("[data-del-topic]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var parts = btn.getAttribute("data-del-topic").split(":");
        if (!confirmAction(t("confirmDelete"))) return;
        try { await api("/api/courses/" + parts[0] + "/topics/" + parts[1], { method: "DELETE" }); toast("Topic deleted."); renderAdmin("courses"); }
        catch (e) { toast(e.message); }
      });
    });
    body.querySelectorAll("[data-del-course]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("confirmDelete"))) return;
        try { await api("/api/courses/" + btn.getAttribute("data-del-course"), { method: "DELETE" }); toast("Course deleted."); renderAdmin("courses"); }
        catch (e) { toast(e.message); }
      });
    });
  }

  /* ADMIN, Teacher preview: the whole teacher portal, exactly as the teacher
     sees it, but read-only. Admin delete buttons are the only actions. */
  async function adminTeacherPreview(body) {
    var teachers = await api("/api/admin/users?role=teacher");
    var list = teachers.users || [];
    body.innerHTML = '<div class="card"><h3>' + esc(t("teacherPreview")) + '</h3><p class="hint">Pick a teacher to see their whole portal exactly as they see it. This view is read-only.</p>' +
      '<label for="previewTeacher">Teacher</label><select id="previewTeacher"><option value="">Select a teacher</option>' + list.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + " (" + esc(u.phone || "") + ")</option>"; }).join("") + "</select>" +
      '<div id="previewBox"></div></div>';
    $("#previewTeacher").addEventListener("change", async function (e) {
      var id = e.target.value;
      var box = $("#previewBox");
      if (!id) { box.innerHTML = ""; return; }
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
    }).join("") : "<p>" + esc(t("noStudentsYet")) + "</p>";
    var attHtml = attendance.length ? '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Student</th><th>Status</th><th>Marked</th><th></th></tr></thead><tbody>' +
      attendance.map(function (a) {
        return "<tr><td>" + fmtDate(a.date) + "</td><td>" + esc(a.studentName || a.student_name || "") + '</td><td><span class="status-' + esc(a.status) + '">' + esc(a.status) + "</span></td><td>" + markedLineHtml(a) + "</td>" +
          '<td><button class="btn btn-danger btn-small" data-del-att="' + a.id + '">' + esc(t("deleteLabel")) + "</button></td></tr>";
      }).join("") + "</tbody></table></div>" : "<p class='muted'>" + esc(t("noAttendanceRows")) + "</p>";
    var filesHtml = notesFileRows(files, true);
    var threadsHtml = threads.length ? threads.map(function (th) {
      return '<div class="list-row"><div><strong>' + esc(th.otherName || "") + '</strong> (' + esc(th.otherRole || "") + ')<br><span class="muted">' + esc(th.lastMessage || "") + " | " + fmtDateTime(th.lastAt) + '</span></div><div class="actions"><button class="btn btn-small" data-preview-thread="' + teacherId + ":" + th.otherUserId + '" data-thread-label="' + esc((teacher.name || "") + " and " + (th.otherName || "")) + '">Open</button></div></div>';
    }).join("") : "<p class='muted'>" + esc(t("noThreadsYet")) + "</p>";
    box.innerHTML =
      '<div class="preview-banner" role="status">' + esc(t("previewBanner")) + "</div>" +
      '<div class="card"><h3>' + esc(teacher.name || "") + '</h3><p class="muted">' + '<span class="nowrap">' + esc(teacher.phone || "") + '</span>' + (teacher.email ? " | " + esc(teacher.email) : "") + "</p></div>" +
      '<div class="card my-students"><h3>' + esc(t("myStudents")) + " (" + students.length + ")</h3>" + studentRowsHtml + "</div>" +
      '<div class="card"><h3>' + esc(t("attendanceHistory")) + "</h3>" + attHtml + "</div>" +
      '<div class="card"><h3>Homework</h3>' + homeworkRows(homework, undefined) + "</div>" +
      '<div class="card"><h3>Diary</h3>' + diaryRows(diary, undefined) + "</div>" +
      '<div class="card"><h3>Timetable</h3>' + timetableRows(timetable, false) + "</div>" +
      '<div class="card"><h3>' + esc(t("whatITaught")) + "</h3>" + teachingLogRows(logs, true) + "</div>" +
      '<div class="card"><h3>' + esc(t("myNotes")) + "</h3>" + filesHtml + "</div>" +
      '<div class="card"><h3>' + esc(t("allThreads")) + "</h3>" + threadsHtml + '<div id="previewThreadBox"></div></div>';
    bindAdminDeletes(box, reload);
    bindDownloadButtons(box);
    box.querySelectorAll("[data-preview-thread]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var parts = btn.getAttribute("data-preview-thread").split(":");
        openAdminThread($("#previewThreadBox"), parts[0], parts[1], btn.getAttribute("data-thread-label"));
      });
    });
  }

  /* Records backup: automatic daily snapshots first, then the existing
     manual full download and per-register CSV downloads. The snapshot
     list is fetched first so the manual section still renders even if
     the automatic list fails to load. */
  async function adminBackup(body) {
    var auto = null;
    var autoError = null;
    try { auto = await api("/api/admin/backups"); } catch (e) { autoError = e; }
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
      rowsHtml = '<div class="empty-state"><strong>' + esc(t("autoBackupNone")) + "</strong>" + esc(t("autoBackupNoneSub")) + "</div>";
    } else {
      rowsHtml = "<h3>" + esc(t("autoBackupList")) + "</h3>" + backups.map(function (b) {
        var s = snapshotSummary(b);
        return '<div class="list-row"><div><strong>' + esc(fmtDateTime(b.createdAt || b.created_at)) + "</strong><br>" +
          '<span class="muted">' + s.total.toLocaleString() + " " + esc(t("autoBackupRecords")) + (s.top ? ": " + esc(s.top) : "") + "</span></div>" +
          '<div class="actions"><button class="btn btn-danger btn-small" type="button" data-restore="' + esc(b.id) + '">' + esc(t("autoBackupRestore")) + "</button></div></div>";
      }).join("");
    }
    body.innerHTML = '<div class="card"><h3>' + esc(t("autoBackupTitle")) + "</h3>" +
      "<p>" + esc(t("autoBackupHint")) + '</p><div id="autoBackupMsg"></div>' +
      '<p><button class="btn btn-gold" type="button" id="backupNowBtn">' + esc(t("autoBackupNow")) + "</button></p>" +
      (latest ? "<p><strong>" + esc(t("autoBackupLatest")) + ":</strong> " + '<span class="nowrap">' + esc(fmtDateTime(latest.createdAt || latest.created_at)) + "</span></p>" : "") +
      rowsHtml + "</div>" +
      '<div class="card"><h3>Records backup</h3>' +
      '<p>Download the full backup of everything, or a spreadsheet (CSV) per register. Records are never lost if the backup is saved regularly. Passwords are excluded from the backup.</p>' +
      '<div id="backupMsg"></div>' +
      '<p><button class="btn btn-gold" type="button" id="fullBackupBtn">Download full backup (JSON)</button></p>' +
      '<h3>Spreadsheet per register (CSV)</h3><div class="actions">' +
      BACKUP_REGISTERS.map(function (r) { return '<button class="btn btn-outline btn-small" data-csv="' + r + '">' + esc(r) + ".csv</button>"; }).join("") +
      "</div></div>";
    if (autoError) fieldError($("#autoBackupMsg"), autoError);
    $("#backupNowBtn").addEventListener("click", async function () {
      try {
        var result = await api("/api/admin/backups/run", { method: "POST" });
        var snap = (result && result.backup) || {};
        toast(t("autoBackupNowDone") + " " + fmtDateTime(snap.createdAt || snap.created_at));
        renderAdmin("backup");
      } catch (e) { fieldError($("#autoBackupMsg"), e); }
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
    $("#fullBackupBtn").addEventListener("click", async function () {
      try { var data = await api("/api/admin/backup"); downloadJson(data, "dar-e-ilm-full-backup-" + todayStr() + ".json"); toast("Full backup downloaded."); }
      catch (e) { fieldError($("#backupMsg"), e); }
    });
    body.querySelectorAll("[data-csv]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var reg = btn.getAttribute("data-csv");
        try { await apiCsv("/api/admin/backup/" + reg + ".csv", "dar-e-ilm-" + reg + "-" + todayStr() + ".csv"); toast(reg + " spreadsheet downloaded."); }
        catch (e) { fieldError($("#backupMsg"), e); }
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
  function studentAttendanceHtml(s) {
    var a = s.attendance || null;
    var label = '<span class="att-label" data-en="Attendance this month" data-ur="اس مہینے کی حاضری">' + esc(t("attendanceThisMonth")) + (a && a.month ? " (" + esc(a.month) + ")" : "") + ":</span> ";
    if (!a || !a.total) {
      return '<p class="att-summary">' + label + '<span class="muted">' + esc(t("noAttendanceYet")) + "</span></p>";
    }
    var pct = (a.percent === null || a.percent === undefined) ? esc(t("noAttendanceYet")) : esc(a.percent) + "%";
    return '<p class="att-summary">' + label +
      '<span class="att-chip" data-en="Present" data-ur="حاضر">' + esc(t("attPresent")) + " " + (a.present || 0) + "</span>" +
      '<span class="att-chip" data-en="Absent" data-ur="غیر حاضر">' + esc(t("attAbsent")) + " " + (a.absent || 0) + "</span>" +
      '<span class="att-chip" data-en="Late" data-ur="دیر سے">' + esc(t("attLate")) + " " + (a.late || 0) + "</span>" +
      '<span class="att-chip" data-en="Leave" data-ur="چھٹی">' + esc(t("attLeave")) + " " + (a.leave || 0) + "</span>" +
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
          '<p class="student-meta"><span data-en="Class" data-ur="کلاس">' + esc(t("classLabel")) + "</span>: " + esc(s.class_name || "") + "<br>" +
          '<span data-en="Parent" data-ur="والدین">' + esc(t("parent")) + "</span>: " + parentLine + "</p>" +
          studentAttendanceHtml(s) + "</div>";
      }).join("");
    }
    return '<div class="card my-students" id="myStudents"><h3 data-i18n="myStudents" data-en="My Students" data-ur="میرے طلبہ">' + esc(t("myStudents")) + " (" + list.length + ")</h3>" +
      '<p class="muted" data-en="These children are with me." data-ur="یہ بچے میرے پاس ہیں۔">' + esc(t("myStudentsSub")) + "</p>" + rows + "</div>";
  }

  /* TEACHER DASHBOARD */
  async function renderTeacher(tab) {
    function teacherTabsDef(unreadTotal) {
      return [
        { id: "myday", label: "My Day" },
        { id: "attendance", label: "Attendance" },
        { id: "fees", label: t("fees") },
        { id: "homework", label: "Homework" },
        { id: "exams", label: "Exams and marks" },
        { id: "diary", label: "Diary" },
        { id: "teaching", label: t("whatITaught") },
        { id: "notes", label: t("myNotes") },
        { id: "courses", label: t("myCourses") },
        { id: "notices", label: "Notices" },
        { id: "timetable", label: "Timetable" },
        { id: "instructions", label: "Instructions" },
        { id: "messages", label: "Messages", badge: unreadTotal || null }
      ];
    }
    function renderTeacherTabs(unreadTotal) {
      var tabsEl = $("#teacherTabs");
      if (!tabsEl) return;
      tabsEl.innerHTML = tabsHtml("#/teacher", teacherTabsDef(unreadTotal), tab);
      bindTabs("/teacher");
    }
    /* The tab bar renders at once and stays visible; only the tab body shows loading. */
    viewEl.innerHTML = dashHead("Teacher dashboard", "Your classes and your day, in one place.") +
      '<div id="teacherTabs"></div><div id="teacherBody">' + loadingHtml() + "</div>" + changePasswordCard();
    bindChangePassword();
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
      body.innerHTML = '<div class="error">' + esc(e.message) + "</div>";
    }
  }

  async function teacherMyDay(body) {
    var me = getUser();
    var data = await api("/api/timetable/my-day");
    var lectures = data.lectures || [];
    var staff = null;
    try { staff = await api("/api/staff-attendance/teacher/" + me.id + "?month=" + monthStr()); } catch (e) { staff = null; }
    var myStudents = [];
    var myStudentsError = null;
    try { myStudents = await fetchMyStudents(); } catch (e) { myStudentsError = e; }
    body.innerHTML = (myStudentsError
      ? '<div class="card my-students" id="myStudents"><h3 data-i18n="myStudents" data-en="My Students" data-ur="میرے طلبہ">' + esc(t("myStudents")) + '</h3><div class="error">' + esc(myStudentsError.message) + "</div></div>"
      : myStudentsHtml(myStudents)) +
      '<div class="card"><h3>My Day, ' + esc(data.day || weekdayName(todayStr())) + ", " + fmtDate(data.date || todayStr()) + '</h3>' +
      '<div id="checkinMsg"></div><p><button class="btn btn-gold" type="button" id="checkinBtn">Check in for today</button> <span class="muted">Marks your staff attendance as Present for today.</span></p>' +
      (lectures.length ? lectures.map(function (l) { return '<div class="list-row"><div><strong>' + esc(l.subject) + '</strong> ' + esc(l.class_name || "") + '<br><span class="muted">' + esc(l.start_time) + " to " + esc(l.end_time) + "</span></div></div>"; }).join("") : "<p>No lectures today.</p>") +
      (staff && staff.counts ? '<p class="muted">This month: Present ' + (staff.counts.Present || 0) + ", Absent " + (staff.counts.Absent || 0) + ", Late " + (staff.counts.Late || 0) + ", Leave " + (staff.counts.Leave || 0) + ".</p>" : "") +
      "</div>";
    $("#checkinBtn").addEventListener("click", async function () {
      try { await api("/api/staff-attendance", { method: "POST", body: { teacherId: me.id, date: todayStr(), status: "Present" } }); fieldSuccess($("#checkinMsg"), "Checked in for today."); }
      catch (e) { fieldError($("#checkinMsg"), e); }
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
    if (!myClasses.length) myClasses = classes.classes || [];
    body.innerHTML = '<div class="card"><h3>Class attendance, one tap per student</h3><p class="hint" data-en="Same children as My Students, in the same order." data-ur="وہی بچے جو میرے طلبہ میں ہیں، اسی ترتیب میں۔">' + esc(t("sameAsMyStudents")) + '</p><div id="attMsg"></div>' +
      '<div class="grid grid-2"><div><label for="attClass">Class</label><select id="attClass">' + classOptions(null, myClasses) + '</select></div>' +
      '<div><label for="attDate">Date</label><input id="attDate" type="date" value="' + todayStr() + '"></div></div>' +
      '<p><button class="btn" type="button" id="attLoad">Load students</button> <button class="btn btn-gold" type="button" id="attAllPresent">Mark all present</button></p>' +
      '<div id="attList"><p class="muted">Pick a class and load the students.</p></div>' +
      '<div id="attHistory"></div>' +
      '<p><button class="btn btn-gold" type="button" id="attSave">Save attendance</button></p></div>' +
      '<div class="card"><h3>Monthly summary</h3><div class="field-row"><input id="attMonth" type="month" value="' + monthStr() + '"><button class="btn" type="button" id="attMonthBtn">View month</button></div><div id="attMonthResult"></div></div>';
    var marks = {};
    async function loadStudents() {
      var classId = $("#attClass").value;
      if (!classId) { $("#attList").innerHTML = "<p>Pick a class first.</p>"; return; }
      /* Filter the shared My Students list, in its original order. No
         separate fetch and no separate sorting, so this is exactly the
         My Students list for this class. */
      var list = myStudents.filter(function (s) { return String(s.class_id) === String(classId); });
      marks = {};
      list.forEach(function (s) { marks[s.id] = "Present"; });
      var existing = await api("/api/attendance?classId=" + classId + "&date=" + $("#attDate").value).catch(function () { return { attendance: [] }; });
      (existing.attendance || []).forEach(function (a) { marks[a.student_id] = a.status; });
      $("#attList").innerHTML = list.length ? list.map(function (s) {
        return '<div class="list-row"><div><strong>' + esc(s.name) + '</strong></div><div class="attendance-btns" data-student="' + s.id + '">' +
          ATTENDANCE.map(function (st) { return '<button type="button" class="btn btn-outline" data-status="' + st + '" aria-pressed="' + (marks[s.id] === st) + '">' + st + "</button>"; }).join("") + "</div></div>";
      }).join("") : "<p>No students in this class yet.</p>";
      $("#attList").querySelectorAll(".attendance-btns button").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var sid = btn.parentElement.getAttribute("data-student");
          marks[sid] = btn.getAttribute("data-status");
          btn.parentElement.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
        });
      });
      var hist = existing.attendance || [];
      $("#attHistory").innerHTML = hist.length ? '<h3>' + esc(t("attendanceHistory")) + '</h3><div class="table-wrap"><table><thead><tr><th>Student</th><th>Status</th><th>Marked</th></tr></thead><tbody>' +
        hist.map(function (a) {
          var stu = list.find(function (s) { return String(s.id) === String(a.student_id); });
          return "<tr><td>" + esc(a.studentName || a.student_name || (stu ? stu.name : "")) + '</td><td><span class="status-' + esc(a.status) + '">' + esc(a.status) + "</span></td><td>" + markedLineHtml(a) + "</td></tr>";
        }).join("") + "</tbody></table></div>" : "<p class='muted'>" + esc(t("noAttendanceRows")) + "</p>";
    }
    $("#attLoad").addEventListener("click", function () { loadStudents().catch(function (e) { fieldError($("#attMsg"), e); }); });
    $("#attAllPresent").addEventListener("click", async function () {
      var classId = $("#attClass").value;
      if (!classId) { fieldError($("#attMsg"), new Error("Pick a class first.")); return; }
      try { await api("/api/attendance", { method: "POST", body: { classId: Number(classId), date: $("#attDate").value, markAllPresent: true } }); fieldSuccess($("#attMsg"), "All students marked present."); loadStudents(); }
      catch (e) { fieldError($("#attMsg"), e); }
    });
    $("#attSave").addEventListener("click", async function () {
      var classId = $("#attClass").value;
      if (!classId) { fieldError($("#attMsg"), new Error("Pick a class first.")); return; }
      var entries = Object.keys(marks).map(function (sid) { return { studentId: Number(sid), status: marks[sid] }; });
      if (!entries.length) { fieldError($("#attMsg"), new Error("Load the students first.")); return; }
      try { var r = await api("/api/attendance", { method: "POST", body: { classId: Number(classId), date: $("#attDate").value, entries: entries } }); fieldSuccess($("#attMsg"), "Attendance saved for " + (r.marked || entries.length) + " students."); }
      catch (e) { fieldError($("#attMsg"), e); }
    });
    $("#attMonthBtn").addEventListener("click", async function () {
      var classId = $("#attClass").value;
      if (!classId) { fieldError($("#attMsg"), new Error("Pick a class first.")); return; }
      var d = await api("/api/attendance/monthly?classId=" + classId + "&month=" + $("#attMonth").value);
      $("#attMonthResult").innerHTML = (d.summary || []).length
        ? '<div class="table-wrap"><table><thead><tr><th>Student</th><th>Present</th><th>Absent</th><th>Late</th><th>Leave</th><th>Total</th></tr></thead><tbody>' +
          d.summary.map(function (s) { return "<tr><td>" + esc(s.name) + "</td><td>" + s.Present + "</td><td>" + s.Absent + "</td><td>" + s.Late + "</td><td>" + s.Leave + "</td><td>" + s.total + "</td></tr>"; }).join("") + "</tbody></table></div>"
        : "<p>No attendance in this month yet.</p>";
    });
    if (myClasses.length === 1) { $("#attClass").value = String(myClasses[0].id); loadStudents().catch(function () {}); }
  }

  /* TEACHER, Fees: who paid in my classes, per month, plus record payments
     for my own classes. Every payment re-fetches and re-renders at once,
     so the paid/unpaid state and the totals change right away. */
  async function teacherFees(body) {
    var period = monthStr();
    var teacherFeeClasses = [];
    body.innerHTML = '<div class="card"><h3>' + esc(t("fees")) + '</h3><p class="hint">' + esc(t("feeSetHint")) + '</p><div id="teacherFeeMsg"></div>' +
      '<label for="teacherFeePeriod">' + esc(t("feePeriod")) + '</label><input id="teacherFeePeriod" type="month" value="' + esc(period) + '">' +
      '<div id="teacherFeeBox">' + loadingHtml() + "</div></div>" +
      '<div class="card"><h3>' + esc(t("recordPayment")) + '</h3><p class="hint">' + esc(t("feeTeacherPayHint")) + '</p><div id="teacherFeePayMsg"></div>' +
      '<form id="teacherFeePayForm" class="fee-form"><label for="teacherFeePayClass">' + esc(t("classLabel")) + '</label><select id="teacherFeePayClass"><option value="">' + esc(t("feeSelectClass")) + "</option></select>" +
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
          var feeSetAny = students.some(function (s) { return s.feeSet !== false; });
          var head = '<div class="card"><h3>' + esc(c.className || "") + '</h3>';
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
              return "<tr><td>" + esc(s.name || "") + "</td><td>" + (s.feeSet === false ? esc(t("feeNotSet")) : formatRs(s.due || 0)) + "</td><td>" + formatRs(s.paid || 0) + "</td><td>" + feeStatusBadge(s.status) + "</td><td>" + markBtn + "</td></tr>";
            }).join("") + "</tbody></table></div></div>";
        }).join("");
        bindMarkPaidButtons(box, p);
      } catch (e) { box.innerHTML = '<div class="error">' + esc(e.message) + "</div>"; }
    }
    function bindMarkPaidButtons(box, p) {
      box.querySelectorAll("[data-mark-paid-full]").forEach(function (btn) {
        btn.addEventListener("click", async function () {
          var remaining = Number(btn.getAttribute("data-amount") || 0);
          var studentId = btn.getAttribute("data-mark-paid-full");
          if (!studentId || !remaining || remaining <= 0) return;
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
      var studentId = $("#teacherFeePayStudent").value;
      if (!studentId) { fieldError($("#teacherFeePayMsg"), new Error(t("feePickStudentFirst"))); return; }
      var amount = Number($("#teacherFeePayAmount").value);
      if (!amount || amount <= 0) { fieldError($("#teacherFeePayMsg"), new Error(t("feeEnterAmount"))); return; }
      try {
        await api("/api/teacher/fees/payments", { method: "POST", body: { studentId: Number(studentId), period: $("#teacherFeePayPeriod").value || monthStr(), amountPaid: amount, method: $("#teacherFeePayMethod").value, receiptNo: $("#teacherFeePayReceipt").value.trim() || undefined, note: $("#teacherFeePayNote").value.trim() || undefined } });
        toast(t("feePaymentSaved"));
        e.target.reset();
        $("#teacherFeePayPeriod").value = currentPeriod();
        loadTeacherFees(currentPeriod());
      } catch (err) { fieldError($("#teacherFeePayMsg"), err); }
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
    var classes = await api("/api/classes");
    var data = await api("/api/homework");
    var me = getUser();
    body.innerHTML = '<div class="card"><h3>Add homework</h3><div id="hwMsg"></div>' +
      '<form id="hwForm"><label for="hwClass">Class</label><select id="hwClass">' + classOptions(null, classes.classes) + "</select>" +
      '<label for="hwTitle">Title</label><input id="hwTitle" required>' +
      '<label for="hwDetails">Details</label><textarea id="hwDetails"></textarea>' +
      '<label for="hwDue">Due date</label><input id="hwDue" type="date">' +
      '<p><button class="btn" type="submit">Add homework</button></p></form></div>' +
      '<div class="card"><h3>My homework</h3>' + homeworkRows(data.homework || [], me.id) + "</div>";
    $("#hwForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/homework", { method: "POST", body: { classId: Number($("#hwClass").value), title: $("#hwTitle").value.trim(), details: $("#hwDetails").value.trim(), dueDate: $("#hwDue").value || undefined } }); toast("Homework added."); renderTeacher("homework"); }
      catch (err) { fieldError($("#hwMsg"), err); }
    });
    bindHomeworkDelete(body);
  }
  function homeworkRows(list, myId) {
    if (!list.length) return "<p>No homework yet.</p>";
    var today = todayStr();
    return list.map(function (h) {
      var overdue = h.due_date && h.due_date < today;
      return '<div class="list-row' + (overdue ? " homework-overdue" : "") + '"><div><strong>' + esc(h.title) + "</strong>" + (overdue ? ' <span class="badge badge-overdue">' + esc(t("overdue")) + "</span>" : "") + '<br>' + esc(h.details || "") + '<br><span class="muted">Due ' + (h.due_date ? fmtDate(h.due_date) : "no due date") + " | " + fmtDateTime(h.created_at) + "</span></div>" +
        (myId === undefined || h.teacher_id === myId ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-hw="' + h.id + '">Delete</button></div>' : "") + "</div>";
    }).join("");
  }
  function bindHomeworkDelete(root) {
    root.querySelectorAll("[data-del-hw]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction("Delete this homework?")) return;
        try { await api("/api/homework/" + btn.getAttribute("data-del-hw"), { method: "DELETE" }); toast("Homework deleted."); renderTeacher("homework"); }
        catch (e) { toast(e.message); }
      });
    });
  }

  async function teacherExams(body) {
    var classes = await api("/api/classes");
    var data = await api("/api/exams");
    var me = getUser();
    body.innerHTML = '<div class="card"><h3>Create an exam</h3><div id="examMsg"></div>' +
      '<form id="examForm"><label for="examClass">Class</label><select id="examClass">' + classOptions(null, classes.classes) + "</select>" +
      '<label for="examTitle">Title</label><input id="examTitle" required placeholder="For example, English Test 1">' +
      '<label for="examTotal">Total marks</label><input id="examTotal" type="number" min="1" required value="50">' +
      '<label for="examDate">Date</label><input id="examDate" type="date" value="' + todayStr() + '">' +
      '<p><button class="btn" type="submit">Create exam</button></p></form></div>' +
      '<div class="card"><h3>Exams</h3><div id="examList">' + (data.exams || []).map(function (ex) {
        return '<div class="list-row"><div><strong>' + esc(ex.title) + '</strong><br><span class="muted">Total ' + esc(ex.total_marks) + " | " + esc(ex.date) + "</span></div>" +
          '<div class="actions"><button class="btn btn-small" data-marks="' + ex.id + '" data-total="' + ex.total_marks + '" data-class="' + ex.class_id + '">Enter marks</button>' +
          '<button class="btn btn-danger btn-small" data-del-exam="' + ex.id + '">Delete exam</button></div></div>';
      }).join("") + "</div><div id=\"marksBox\"></div></div>" +
      '<div class="card"><h3>View a report card</h3><p class="hint">Pick a student to see their report card with percentage and grade.</p><div id="rcMsg"></div>' +
      '<div class="field-row"><select id="rcStudent"><option value="">Select a student</option></select><button class="btn" type="button" id="rcBtn">View report card</button></div><div id="rcResult"></div></div>';
    $("#examForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/exams", { method: "POST", body: { classId: Number($("#examClass").value), title: $("#examTitle").value.trim(), totalMarks: Number($("#examTotal").value), date: $("#examDate").value } }); toast("Exam created."); renderTeacher("exams"); }
      catch (err) { fieldError($("#examMsg"), err); }
    });
    body.querySelectorAll("[data-marks]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        var examId = btn.getAttribute("data-marks");
        var total = Number(btn.getAttribute("data-total"));
        var classId = btn.getAttribute("data-class");
        var students = await api("/api/students?classId=" + classId);
        var box = $("#marksBox");
        box.innerHTML = '<h3>Enter marks, total ' + total + '</h3><div id="marksMsg"></div>' +
          '<form id="marksForm">' + (students.students || []).map(function (s) {
            return '<label>' + esc(s.name) + ' (0 to ' + total + ')</label><input type="number" min="0" max="' + total + '" data-marks-for="' + s.id + '" required>';
          }).join("") + '<p><button class="btn btn-gold" type="submit">Save marks</button></p></form>';
        $("#marksForm").addEventListener("submit", async function (e) {
          e.preventDefault();
          var marks = [];
          box.querySelectorAll("[data-marks-for]").forEach(function (inp) { marks.push({ studentId: Number(inp.getAttribute("data-marks-for")), marksObtained: Number(inp.value) }); });
          try { await api("/api/exams/" + examId + "/marks", { method: "POST", body: { marks: marks } }); fieldSuccess($("#marksMsg"), "Marks saved."); }
          catch (err) { fieldError($("#marksMsg"), err); }
        });
      });
    });
    body.querySelectorAll("[data-del-exam]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction("Delete this exam? Its marks are deleted too. Use this for a mistaken exam.")) return;
        try { await api("/api/exams/" + btn.getAttribute("data-del-exam"), { method: "DELETE" }); toast("Exam and its marks deleted."); renderTeacher("exams"); }
        catch (e) { toast(e.message); }
      });
    });
    var rcStudents = await api("/api/students").catch(function () { return { students: [] }; });
    $("#rcStudent").innerHTML = '<option value="">Select a student</option>' + (rcStudents.students || []).map(function (s) { return '<option value="' + s.id + '">' + esc(s.name) + " (" + esc(s.class_name || "") + ")</option>"; }).join("");
    $("#rcBtn").addEventListener("click", async function () {
      var sid = $("#rcStudent").value;
      if (!sid) { fieldError($("#rcMsg"), new Error("Pick a student first.")); return; }
      try {
        var d = await api("/api/report-card/" + sid);
        var rc = d.reportCard || d.report_card || {};
        $("#rcResult").innerHTML = reportCardHtml(rc);
      } catch (e) { fieldError($("#rcMsg"), e); }
    });
  }

  async function teacherDiary(body) {
    var classes = await api("/api/classes");
    var data = await api("/api/diary");
    var me = getUser();
    body.innerHTML = '<div class="card"><h3>Daily diary</h3><div id="diaryMsg"></div>' +
      '<form id="diaryForm"><label for="diaryClass">Class</label><select id="diaryClass">' + classOptions(null, classes.classes) + "</select>" +
      '<label for="diaryText">Note</label><textarea id="diaryText" required></textarea>' +
      '<label for="diaryDate">Date</label><input id="diaryDate" type="date" value="' + todayStr() + '">' +
      '<p><button class="btn" type="submit">Add note</button></p></form></div>' +
      '<div class="card"><h3>My diary notes</h3>' + diaryRows(data.diary || [], me.id) + "</div>";
    $("#diaryForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/diary", { method: "POST", body: { classId: Number($("#diaryClass").value), text: $("#diaryText").value.trim(), date: $("#diaryDate").value } }); toast("Diary note added."); renderTeacher("diary"); }
      catch (err) { fieldError($("#diaryMsg"), err); }
    });
    body.querySelectorAll("[data-del-diary]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction("Delete this diary note?")) return;
        try { await api("/api/diary/" + btn.getAttribute("data-del-diary"), { method: "DELETE" }); toast("Diary note deleted."); renderTeacher("diary"); }
        catch (e) { toast(e.message); }
      });
    });
  }
  function diaryRows(list, myId) {
    if (!list.length) return "<p>No diary notes yet.</p>";
    return list.map(function (d) {
      return '<div class="list-row"><div>' + esc(d.text) + '<br><span class="muted">' + fmtDate(d.date) + " | " + fmtDateTime(d.created_at) + "</span></div>" +
        (myId === undefined || d.teacher_id === myId ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-diary="' + d.id + '">Delete</button></div>' : "") + "</div>";
    }).join("");
  }

  /* TEACHER, What I taught: daily teaching log with delete-own. */
  async function teacherTeachingLogs(body) {
    var me = getUser();
    var classes = await api("/api/classes");
    var coursesData = await api("/api/courses").catch(function () { return { courses: [] }; });
    var myCourses = (coursesData.courses || []).filter(function (c) { return String(c.teacherId) === String(me.id); });
    var data = await api("/api/teaching-logs?teacherId=" + me.id).catch(function () { return { teachingLogs: [] }; });
    var logs = data.teachingLogs || data.teaching_logs || data.logs || [];
    body.innerHTML = '<div class="card"><h3>' + esc(t("whatITaught")) + '</h3><p class="hint">Log what you taught each day, so the office and the principal can see the classwork.</p><div id="logMsg"></div>' +
      '<form id="logForm"><div class="grid grid-2">' +
      '<div><label for="logDate">' + esc(t("teachingDate")) + '</label><input id="logDate" type="date" value="' + todayStr() + '" required></div>' +
      '<div><label for="logClass">' + esc(t("classLabel")) + '</label><select id="logClass">' + classOptions(null, classes.classes) + '</select></div>' +
      '<div><label for="logCourse">' + esc(t("courses")) + '</label><select id="logCourse">' + courseOptions(myCourses, null) + '</select></div>' +
      '<div><label for="logSubject">' + esc(t("subjectLabel")) + '</label><input id="logSubject" required placeholder="For example, English"></div></div>' +
      '<label for="logTopic">' + esc(t("topicLabel")) + '</label><input id="logTopic" required placeholder="For example, Alphabet sounds">' +
      '<label for="logNotes">' + esc(t("whatWasTaught")) + '</label><textarea id="logNotes" placeholder="What was taught in this lesson"></textarea>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("addLog")) + '</button></p></form></div>' +
      '<div class="card"><h3>Past entries</h3>' + searchBoxHtml("logSearch", "searchLogs") + '<div id="logList">' + teachingLogRows(logs, true) + "</div></div>";
    attachListSearch($("#logSearch"), $("#logList"));
    $("#logForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var classId = $("#logClass").value;
      if (!classId) { fieldError($("#logMsg"), new Error("Pick a class first.")); return; }
      var payload = { date: $("#logDate").value, classId: Number(classId), subject: $("#logSubject").value.trim(), topic: $("#logTopic").value.trim(), notes: $("#logNotes").value.trim() };
      var courseId = $("#logCourse").value;
      if (courseId) payload.courseId = Number(courseId);
      try { await api("/api/teaching-logs", { method: "POST", body: payload }); toast("Log entry added."); renderTeacher("teaching"); }
      catch (err) { fieldError($("#logMsg"), err); }
    });
    body.querySelectorAll("[data-del-log]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!confirmAction(t("confirmDelete"))) return;
        try { await api("/api/teaching-logs/" + btn.getAttribute("data-del-log"), { method: "DELETE" }); toast("Log entry deleted."); renderTeacher("teaching"); }
        catch (err) { toast(err.message); }
      });
    });
  }
  function teachingLogRows(list, canDelete) {
    if (!list.length) return "<p class='muted'>" + esc(t("noLogsYet")) + "</p>";
    return list.map(function (l) {
      return '<div class="list-row"><div><strong>' + esc(l.topic || "") + '</strong> ' + esc(l.subject || "") + '<br>' + esc(l.notes || "") +
        '<br><span class="muted">' + esc(l.date || "") + " | " + esc(l.className || l.class_name || "") + (l.courseName ? " | " + esc(l.courseName) : "") + "</span></div>" +
        (canDelete ? '<div class="actions"><button class="btn btn-danger btn-small" data-del-log="' + l.id + '">' + esc(t("deleteLabel")) + "</button></div>" : "") + "</div>";
    }).join("");
  }

  /* TEACHER, My notes: upload notes files (max 10 MB) with download and delete-own. */
  async function teacherNotes(body) {
    var me = getUser();
    var classes = await api("/api/classes");
    var coursesData = await api("/api/courses").catch(function () { return { courses: [] }; });
    var myCourses = (coursesData.courses || []).filter(function (c) { return String(c.teacherId) === String(me.id); });
    var data = await api("/api/notes-files?teacherId=" + me.id).catch(function () { return { files: [] }; });
    var files = data.files || data.notesFiles || data.notes_files || [];
    body.innerHTML = '<div class="card"><h3>' + esc(t("myNotes")) + '</h3><p class="hint">Upload notes for your class, PDF, image or Word document, maximum 10 MB.</p><div id="fileMsg"></div>' +
      '<form id="fileForm"><label for="fileTitle">' + esc(t("fileTitle")) + '</label><input id="fileTitle" required placeholder="For example, English notes, week 1">' +
      '<label for="fileClass">' + esc(t("classLabel")) + '</label><select id="fileClass">' + classOptions(null, classes.classes) + '</select>' +
      '<label for="fileCourse">' + esc(t("courses")) + '</label><select id="fileCourse">' + courseOptions(myCourses, null) + '</select>' +
      '<label for="fileInput">' + esc(t("chooseFile")) + '</label><input id="fileInput" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" required>' +
      '<p><button class="btn btn-gold" type="submit">' + esc(t("uploadNotes")) + '</button></p></form></div>' +
      '<div class="card"><h3>Uploaded notes</h3>' + notesFileRows(files, true) + "</div>";
    $("#fileForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      var file = $("#fileInput").files[0];
      if (!file) return;
      if (file.size > 10 * 1024 * 1024) { fieldError($("#fileMsg"), new Error("The file is larger than 10 MB. Please pick a smaller file.")); return; }
      var classId = $("#fileClass").value;
      if (!classId) { fieldError($("#fileMsg"), new Error("Pick a class first.")); return; }
      var fd = new FormData();
      fd.append("file", file);
      fd.append("title", $("#fileTitle").value.trim());
      fd.append("classId", classId);
      var courseId = $("#fileCourse").value;
      if (courseId) fd.append("courseId", courseId);
      try { await apiUpload("/api/notes-files/upload", fd); toast("Notes uploaded."); renderTeacher("notes"); }
      catch (err) { fieldError($("#fileMsg"), err); }
    });
    bindNotesFileButtons(body, function () { renderTeacher("notes"); });
  }
  function notesFileRows(list, canDelete) {
    if (!list.length) return "<p class='muted'>" + esc(t("noFilesYet")) + "</p>";
    return list.map(function (f) {
      var size = f.size ? " (" + Math.round(f.size / 1024) + " KB)" : "";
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
        try { await api("/api/notes-files/" + btn.getAttribute("data-del-file"), { method: "DELETE" }); toast("File deleted."); if (reloadFn) reloadFn(); }
        catch (e) { toast(e.message); }
      });
    });
  }

  /* TEACHER, My courses: courses assigned to me, with syllabus topics in order. Read-only here. */
  async function teacherCourses(body) {
    var me = getUser();
    var data = await api("/api/courses").catch(function () { return { courses: [] }; });
    var mine = (data.courses || []).filter(function (c) { return String(c.teacherId) === String(me.id); });
    body.innerHTML = '<div class="card"><h3>' + esc(t("myCourses")) + '</h3><p class="hint">Courses assigned to you, with their syllabus topics in order.</p></div>' +
      (mine.length ? mine.map(function (c) {
        var topics = (c.topics || []).slice().sort(function (a, b) { return (a.position || 0) - (b.position || 0); });
        return '<div class="card course-card"><h3>' + esc(c.name) + '</h3><p class="muted">' + esc(c.subject || "") + " | " + esc(c.className || "") + "</p>" +
          (c.description ? "<p>" + esc(c.description) + "</p>" : "") +
          '<h4>' + esc(t("topicsLabel")) + " (" + topics.length + ")</h4>" +
          (topics.length ? '<ol class="topic-list">' + topics.map(function (tp) { return "<li><strong>" + esc(tp.title) + "</strong>" + (tp.details ? "<br>" + esc(tp.details) : "") + "</li>"; }).join("") + "</ol>" : "<p class='muted'>" + esc(t("noTopicsYet")) + "</p>") + "</div>";
      }).join("") : '<div class="card"><p>' + esc(t("noCoursesYet")) + "</p></div>");
  }

  async function teacherNotices(body) {
    var data = await api("/api/notices");
    body.innerHTML = '<div class="card"><h3>Notices</h3><div id="tnMsg"></div>' +
      '<form id="tnForm"><label for="tnTitle">Title</label><input id="tnTitle" required>' +
      '<label for="tnBody">Notice</label><textarea id="tnBody" required></textarea>' +
      '<label for="tnScope">Show to</label><select id="tnScope"><option value="all">Everyone</option><option value="teachers">Teachers only</option><option value="parents">Parents only</option></select>' +
      '<p><button class="btn" type="submit">Post notice</button></p></form></div>' +
      '<div class="card">' + noticeRows(data.notices || []) + "</div>";
    $("#tnForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/notices", { method: "POST", body: { title: $("#tnTitle").value.trim(), body: $("#tnBody").value.trim(), scope: $("#tnScope").value } }); toast("Notice posted."); renderTeacher("notices"); }
      catch (err) { fieldError($("#tnMsg"), err); }
    });
  }

  async function teacherTimetable(body) {
    var me = getUser();
    var data = await api("/api/timetable/teacher/" + me.id);
    var classes = await api("/api/classes");
    body.innerHTML = '<div class="card"><h3>My timetable, whole week</h3>' + byDayHtml(data.byDay || {}, data.timetable || []) + "</div>" +
      '<div class="card"><h3>Add one of my lectures</h3><div id="ttMsg"></div>' +
      '<form id="myTtForm"><label for="myTtClass">Class</label><select id="myTtClass">' + classOptions(null, classes.classes) + "</select>" +
      '<label for="myTtDay">Day</label><select id="myTtDay">' + dayOptions("Monday") + "</select>" +
      '<label for="myTtSubject">Subject</label><input id="myTtSubject" required>' +
      '<div class="grid grid-2"><div><label for="myTtStart">Start time</label><input id="myTtStart" type="time" value="08:00" required></div>' +
      '<div><label for="myTtEnd">End time</label><input id="myTtEnd" type="time" value="08:45" required></div></div>' +
      '<p><button class="btn" type="submit">Add lecture</button></p></form>' +
      '<h3>My lectures</h3>' + timetableRows(data.timetable || [], true) + "</div>";
    $("#myTtForm").addEventListener("submit", async function (e) {
      e.preventDefault();
      try { await api("/api/timetable", { method: "POST", body: { classId: Number($("#myTtClass").value), teacherId: me.id, day: $("#myTtDay").value, subject: $("#myTtSubject").value.trim(), startTime: $("#myTtStart").value, endTime: $("#myTtEnd").value } }); toast("Lecture added."); renderTeacher("timetable"); }
      catch (err) { fieldError($("#ttMsg"), err); }
    });
    bindTimetableButtons(body, "teacher");
  }

  async function teacherInstructions(body) {
    var data = await api("/api/instructions");
    body.innerHTML = '<div class="card"><h3>Instructions from the office</h3><div id="tiMsg"></div>' + instructionRows(data.instructions || [], [], false) + "</div>";
    body.querySelectorAll("[data-ack]").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        try { await api("/api/instructions/" + btn.getAttribute("data-ack") + "/ack", { method: "POST" }); toast("Acknowledged."); renderTeacher("instructions"); }
        catch (e) { fieldError($("#tiMsg"), e); }
      });
    });
  }

  async function teacherMessages(body) {
    var threads = await api("/api/messages/threads");
    body.innerHTML = '<div class="card"><h3>Messages with parents of my class</h3><p class="hint">Two way thread with the parent of each child in your class.</p>' +
      searchBoxHtml("teacherThreadSearch", "searchThreads") + '<div id="threadList">' +
      ((threads.threads || []).length ? (threads.threads || []).map(function (th) {
        return '<div class="list-row"><div><strong>' + esc(th.name) + '</strong> (' + esc(th.role) + ')' + unreadBadgeHtml(th.unreadCount) + '<br><span class="muted">' + esc(th.lastMessage || "") + " | " + fmtDateTime(th.lastAt) + '</span></div><div class="actions"><button class="btn btn-small" data-open-thread="' + th.userId + '" data-thread-name="' + esc(th.name) + '">Open</button></div></div>';
      }).join("") : "<p>No conversations yet. Parents appear here once they message you, or after the admin links them.</p>") +
      '</div><div id="threadBox"></div></div>';
    attachListSearch($("#teacherThreadSearch"), $("#threadList"));
    body.querySelectorAll("[data-open-thread]").forEach(function (btn) {
      btn.addEventListener("click", function () { openThread($("#threadBox"), Number(btn.getAttribute("data-open-thread")), btn.getAttribute("data-thread-name")); });
    });
  }

  /* Parent fees card: current month status per child plus payment history. */
  function parentFeesCardHtml(list, month) {
    if (!list || !list.length) return '<div class="card" id="fees"><h3>' + esc(t("fees")) + '</h3><p class="empty-state">' + esc(t("feeNoFeeInfo")) + "</p></div>";
    return '<div class="card" id="fees"><h3>' + esc(t("fees")) + " (" + esc(month) + ")</h3>" + list.map(function (c) {
      var history = c.history || [];
      var head = "<p><strong>" + esc(c.name || "") + "</strong> " + esc(c.className || "") + "<br>" +
        (c.feeSet === false ? esc(t("feeNotSet")) + ". " + esc(t("feeNotSetHint")) : esc(t("feeDue")) + " " + formatRs(c.due || 0) + " | " + esc(t("feePaidAmount")) + " " + formatRs(c.paid || 0) + " " + feeStatusBadge(c.status)) + "</p>";
      var hist = history.length
        ? '<h4>' + esc(t("feeHistory")) + '</h4><div class="table-wrap"><table class="fee-table"><thead><tr><th>' + esc(t("feePeriod")) + '</th><th>' + esc(t("feePaidAmount")) + '</th><th>' + esc(t("feeMethod")) + '</th><th>' + esc(t("feeReceiptNo")) + '</th><th>' + esc(t("feePaidAt")) + '</th><th>' + esc(t("feeStatus")) + '</th></tr></thead><tbody>' +
          history.map(function (h) { return "<tr><td>" + esc(h.period || "") + "</td><td>" + formatRs(h.paid || 0) + "</td><td>" + esc(feeMethodLabel(h.method)) + "</td><td>" + esc(h.receiptNo || h.receipt_no || "") + "</td><td>" + (h.paidAt ? fmtDateTime(h.paidAt) : "") + "</td><td>" + feeStatusBadge(h.status) + "</td></tr>"; }).join("") + "</tbody></table></div>"
        : '<p class="empty-state">' + esc(t("feeNoHistory")) + "</p>";
      return head + hist;
    }).join("") + "</div>";
  }

  /* PARENT DASHBOARD, one screen, sticky quick jump chips. This is the child portal. */
  async function renderParent(month) {
    viewEl.innerHTML = dashHead("Parent dashboard", "This is your child portal. You only ever see your own linked child.") +
      '<div id="parentBody">' + loadingHtml() + "</div>" + changePasswordCard();
    bindChangePassword();
    var body = $("#parentBody");
    try {
      var data = await api("/api/parent/overview?month=" + month);
      var overview = data.overview || data;
      var children = overview.children || data.children || [];
      var notices = overview.notices || data.notices || [];
      var feeData = await api("/api/parent/fees").catch(function () { return { children: [] }; });
      var feeChildren = feeData.children || [];
      var feeCard = parentFeesCardHtml(feeChildren, month);
      if (!children.length) {
        body.innerHTML = '<div class="card"><h3>No child linked yet</h3><p>Your account is approved, but no child is linked to it yet. Please contact the school office, phone <span class="nowrap">0346-7969310</span>, and the admin will link your child.</p></div>';
        return;
      }
      var child = children[0];
      var student = child.student || {};
      var rc = child.reportCard || child.report_card || null;
      var report = rc && (rc.reportCard || rc);
      /* reportCard may be nested once more, handle both shapes from API.md. */
      var reportData = report && report.reportCard ? report.reportCard : report;
      var counts = child.attendanceCounts || {};
      body.innerHTML =
        '<div class="chips" role="navigation" aria-label="Quick jump">' +
        '<button type="button" data-jump="fees">' + esc(t("fees")) + '</button><button type="button" data-jump="attendance">Attendance</button><button type="button" data-jump="homework">Homework</button><button type="button" data-jump="report">Report Card</button><button type="button" data-jump="diary">Diary</button><button type="button" data-jump="notices">Notices</button><button type="button" data-jump="timings">Timings</button><button type="button" data-jump="messages">Messages</button></div>' +
        '<div class="card"><h2>' + esc(student.name || "") + '</h2><p class="muted">Class: ' + esc(student.className || student.class_name || child.className || "") + ' | Month: ' + esc(child.month || month) + '</p>' +
        '<p><label for="parentMonth">Change month</label> <input id="parentMonth" type="month" value="' + esc(child.month || month) + '"> <button class="btn btn-small" type="button" id="parentMonthBtn">View</button></p></div>' +
        feeCard +
        '<div class="card" id="attendance"><h3>Attendance</h3>' +
        '<p>Today, ' + esc(child.todayDate || todayStr()) + ': ' + (child.todayAttendance ? '<span class="status-' + esc(child.todayAttendance.status) + '">' + esc(child.todayAttendance.status) + "</span> " + markedLineHtml(child.todayAttendance) : "Not marked yet.") + '</p>' +
        '<p>Monthly: Present ' + (counts.Present || 0) + ", Absent " + (counts.Absent || 0) + ", Late " + (counts.Late || 0) + ", Leave " + (counts.Leave || 0) + ", total " + (counts.total || 0) + ".</p>" +
        ((child.monthlyAttendance || []).length ? '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Status</th><th>Marked</th></tr></thead><tbody>' + (child.monthlyAttendance || []).map(function (a) { return "<tr><td>" + fmtDate(a.date) + '</td><td><span class="status-' + esc(a.status) + '">' + esc(a.status) + "</span></td><td>" + markedLineHtml(a) + "</td></tr>"; }).join("") + "</tbody></table></div>" : '<p class="muted">No attendance rows for this month yet.</p>') + "</div>" +
        '<div class="card" id="homework"><h3>Homework</h3>' + homeworkRows(child.homework || []) + "</div>" +
        '<div class="card" id="report"><h3>Report Card</h3>' + (reportData && reportData.exams ? reportCardHtml(reportData) : '<p class="muted">No report card yet. Marks appear here once the teacher enters them.</p>') + "</div>" +
        '<div class="card" id="diary"><h3>Diary</h3>' + diaryRows(child.diary || []) + "</div>" +
        '<div class="card" id="notices"><h3>Notices</h3>' + noticeRows(notices) + "</div>" +
        '<div class="card" id="timings"><h3>Class timings</h3><p>' + esc(child.timings || overview.timings || "8:00-1:30, Friday 8:00-12:00") + '</p>' +
        '<h3>Class timetable</h3>' + timetableRows(child.timetable || [], false) + "</div>" +
        '<div class="card" id="messages"><h3>Messages with the class teacher</h3><p class="hint">Send a message to the class teacher and read their replies here.</p><div id="parentThreads"></div><div id="parentThreadBox"></div></div>';
      $("#parentMonthBtn").addEventListener("click", function () { go("#/parent?month=" + $("#parentMonth").value); });
      /* Message thread: use the threads list to find the class teacher, or fall back to the teacher list. */
      var threads = await api("/api/messages/threads").catch(function () { return { threads: [] }; });
      var threadBox = $("#parentThreads");
      var parentUnread = 0;
      (threads.threads || []).forEach(function (th) { parentUnread += th.unreadCount || 0; });
      if (parentUnread) {
        var msgHead = $("#messages h3");
        if (msgHead) msgHead.innerHTML += unreadBadgeHtml(parentUnread);
      }
      if ((threads.threads || []).length) {
        threadBox.innerHTML = searchBoxHtml("parentThreadSearch", "searchThreads") + '<div id="parentThreadList">' + (threads.threads || []).map(function (th) {
          return '<div class="list-row"><div><strong>' + esc(th.name) + '</strong> (' + esc(th.role) + ')' + unreadBadgeHtml(th.unreadCount) + '<br><span class="muted">' + esc(th.lastMessage || "") + "</span></div><div class=\"actions\"><button class=\"btn btn-small\" data-open-thread=\"" + th.userId + '" data-thread-name="' + esc(th.name) + '">Open</button></div></div>';
        }).join("") + "</div>";
        attachListSearch($("#parentThreadSearch"), $("#parentThreadList"));
        threadBox.querySelectorAll("[data-open-thread]").forEach(function (btn) {
          btn.addEventListener("click", function () { openThread($("#parentThreadBox"), Number(btn.getAttribute("data-open-thread")), btn.getAttribute("data-thread-name")); });
        });
      } else {
        threadBox.innerHTML = '<p class="muted">No conversation yet. Ask the school office for the class teacher name, or wait for the teacher first message. The admin can also start the thread.</p>';
      }
    } catch (e) {
      body.innerHTML = '<div class="error">' + esc(e.message) + "</div>";
    }
  }
  function reportCardHtml(rc) {
    var exams = rc.exams || [];
    var attempted = exams.filter(function (x) { return x.marksObtained !== null && x.marksObtained !== undefined; });
    if (!attempted.length) {
      return '<p><strong>' + esc(rc.student ? rc.student.name : "") + '</strong>, ' + esc(rc.student ? (rc.student.className || rc.student.class_name || "") : "") + '</p>' +
        '<p class="muted">No report card yet. Marks appear here once the teacher enters them.</p>';
    }
    return '<div class="report-card-print">' +
      '<p class="muted">Dar-e-Ilm Credit Education System, Depalpur Campus. Nurturing Faith, Building Future.</p>' +
      '<p><button class="btn btn-outline no-print" type="button" data-print-report>' + esc(t("printReportCard")) + "</button></p>" +
      '<p><strong>' + esc(rc.student ? rc.student.name : "") + '</strong>, ' + esc(rc.student ? (rc.student.className || rc.student.class_name || "") : "") + '</p>' +
      '<p class="report-grade">Grade: ' + esc(rc.grade || "") + ' (' + esc(rc.percentage === undefined ? "" : rc.percentage) + '%)</p>' +
      '<p>Total obtained ' + esc(rc.totalObtained === undefined ? rc.total_obtained : rc.totalObtained) + ' out of ' + esc(rc.totalMarks === undefined ? rc.total_marks : rc.totalMarks) + '. Percentage is calculated over attempted exams only.</p>' +
      (exams.length ? '<div class="table-wrap"><table><thead><tr><th>Exam</th><th>Date</th><th>Marks</th><th>Total</th></tr></thead><tbody>' +
        exams.map(function (x) { return "<tr><td>" + esc(x.title) + "</td><td>" + fmtDate(x.date || "") + "</td><td>" + (x.marksObtained === null || x.marksObtained === undefined ? (x.marks_obtained === null || x.marks_obtained === undefined ? "Not marked" : esc(x.marks_obtained)) : esc(x.marksObtained)) + "</td><td>" + esc(x.totalMarks === undefined ? x.total_marks : x.totalMarks) + "</td></tr>"; }).join("") + "</tbody></table></div>" : "<p>No exams yet.</p>") +
      "</div>";
  }

  route();
})();
