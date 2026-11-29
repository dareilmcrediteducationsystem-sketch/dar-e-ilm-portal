# Admissions sync install (Google Admission Form to portal)

Time needed: about 2 minutes. Do this once, signed in to the school Google
account that owns the Admission Form and Sheet.

## What it does

Every time a parent submits the Google Admission Form, the Sheet sends that
one admission to the portal. It appears in the portal under Admissions,
where the admin adds the child as a student in a class, or dismisses it.
Nothing is ever written to the Sheet by the portal.

## Steps

1. Open the Google Admission Sheet:
   https://docs.google.com/spreadsheets/d/1T1L7mcsIgoBPmiMCWFAhZcqPsKcJa3BkHPny1xehyXI/edit
2. In the Sheet menu, click **Extensions > Apps Script**.
3. Delete anything already in the editor, then paste the whole contents of
   `admissions-apps-script.js` (the file next to this one).
4. Click the save icon (floppy disk) and name the project
   `Dar-e-Ilm Admissions Sync` if asked.
5. In the Apps Script left menu, click **Project Settings** (gear icon),
   scroll to **Script Properties**, and add these two properties:
   - `WORKER_URL` =
     `https://dar-e-ilm-portal-api.dareilmcrediteducationsystem.workers.dev`
   - `SYNC_SECRET` = the secret from the rotation step below.
6. In the left menu, click **Triggers** (clock icon), then **Add Trigger**:
   - Function to run: `onFormSubmit`
   - Event source: **From spreadsheet**
   - Event type: **On form submit**
   - Save. Approve the permission prompt with the school Google account.
7. Test it: submit one test entry on the public admission form, then open
   the portal Admissions tab. The new admission should appear as pending
   within a few seconds. Delete the test admission in the portal afterwards
   if it was only a test.

## Secret rotation

The sync secret is chosen at install time. It is a single long random
string shared by exactly two places: the Worker and this script.

1. Pick any long random string (for example, 64 random letters and numbers).
   Never reuse a password, and never write the secret into a document,
   email, or chat message that gets saved.
2. Tell Muse to store it in the Worker:
   `wrangler secret put ADMISSIONS_SYNC_SECRET`
   (Muse will ask for the value on a secure prompt; it is never saved in
   any file.)
3. Paste the SAME value into the Apps Script property `SYNC_SECRET`
   (step 5 above).
4. To change the secret later, repeat steps 1 to 3 with a new value. The
   old value stops working as soon as the Worker secret is replaced, so
   update the Apps Script property right after, then submit a test form
   entry to confirm the sync still works.

## If a submission does not appear

- In Apps Script, open **Executions** (left menu) and check the latest
  `onFormSubmit` run. `Logger.log` lines there show success or failure.
- Common causes: the trigger was never added, the `SYNC_SECRET` property
  does not match the Worker secret, or the form question titles were
  renamed (the script reads answers by the exact titles: Student Name,
  Father's Name, Date of Birth, Contact Number, Class, Previous School).
- As a fallback, the admin can import the Sheet as CSV from the portal
  Admissions tab (File > Download > Comma-separated values in the Sheet,
  then upload that file in the portal).
