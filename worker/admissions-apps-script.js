// Dar-e-Ilm Credit Education System: Google Admission Form sync.
// This script lives in the Google Admission Sheet (Extensions > Apps Script).
// When a parent submits the admission form, it sends that one admission
// to the portal API so it appears in the portal Admissions tab.
// No libraries, no dependencies, plain Apps Script.
//
// Setup is in INSTALL.md next to this file. The trigger is added by hand
// in the Apps Script editor, so this file has no trigger setup function.

var DEFAULT_WORKER_URL = "https://dar-e-ilm-portal-api.dareilmcrediteducationsystem.workers.dev";

// The form questions, exactly as titled on the Google Form.
var FIELD_TITLES = [
  "Student Name",
  "Father's Name",
  "Date of Birth",
  "Contact Number",
  "Class",
  "Previous School"
];

// Runs on every form submit. The trigger is added by hand:
// Triggers > Add Trigger > onFormSubmit > From spreadsheet > On form submit.
function onFormSubmit(e) {
  var props = PropertiesService.getScriptProperties();
  var workerUrl = props.getProperty("WORKER_URL") || DEFAULT_WORKER_URL;
  var secret = props.getProperty("SYNC_SECRET");
  if (!secret) {
    Logger.log("Admissions sync skipped: SYNC_SECRET is not set in Script Properties.");
    return;
  }
  var values = {};
  if (e && e.namedValues) {
    for (var i = 0; i < FIELD_TITLES.length; i++) {
      var title = FIELD_TITLES[i];
      var answer = e.namedValues[title];
      values[title] = (answer && answer.length) ? String(answer[0]) : "";
    }
  }
  var row = {
    studentName: values["Student Name"],
    fatherName: values["Father's Name"],
    dob: values["Date of Birth"],
    contact: values["Contact Number"],
    className: values["Class"],
    previousSchool: values["Previous School"]
  };
  var url = workerUrl.replace(/\/$/, "") + "/api/admissions/sync";
  var options = {
    method: "post",
    contentType: "application/json",
    headers: { "X-Sync-Secret": secret },
    payload: JSON.stringify({ rows: [row] }),
    muteHttpExceptions: true
  };
  try {
    var response = UrlFetchApp.fetch(url, options);
    var code = response.getResponseCode();
    var body = response.getContentText();
    if (code >= 200 && code < 300) {
      Logger.log("Admissions sync OK (" + code + "): " + body);
    } else {
      Logger.log("Admissions sync FAILED (" + code + "): " + body);
    }
  } catch (err) {
    Logger.log("Admissions sync ERROR: " + err.message);
  }
}
