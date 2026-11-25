# Dar-e-Ilm Teacher and Parent Portal

Teacher and parent portal for the Dar-e-Ilm Credit Education System, a school in Depalpur, District Okara, Punjab, Pakistan (Playgroup to Class 5).

Teachers take attendance with one tap, post homework and diary notes, enter exam marks that feed straight into report cards, keep a teaching log, upload notes, and message parents. Parents see only their own child: attendance, homework, report card, notices, and a two-way message thread with the class teacher. The admin approves signups with one tap, sees every teacher and every class, and keeps full records with backups.

## Stack

Everything runs on the Cloudflare free tier:

- `frontend/` : static site (HTML, CSS, JavaScript) hosted on Cloudflare Pages.
- `worker/` : Worker API (`src/index.js`) with D1 database migrations in `migrations/`.
- D1 database `dar-e-ilm-portal-db` for all records.
- R2 bucket `dar-e-ilm-portal-files` for teacher note uploads.

Live portal: https://dar-e-ilm-portal.pages.dev/
Live API: https://dar-e-ilm-portal-api.dareilmcrediteducationsystem.workers.dev

## How it works

The database starts empty. On first run the admin sets up the school account, then the portal is ready.

- Admin logs in with an email address and password.
- Teachers and parents sign up with their name and phone number (the phone number is the login ID) plus a password they choose, and pick their role and class (teacher) or child name and class (parent).
- The admin approves each request with one tap, assigning the class for a teacher or picking or creating the child for a parent.
- Login before approval fails. Only the admin can disapprove a request or remove or deactivate an account, and removal ends the login and all sessions at once.

See `worker/API.md` for the full API contract (61 endpoints).

## Deploy

From `worker/`:

```sh
wrangler deploy
```

From `frontend/`:

```sh
wrangler pages deploy . --project-name dar-e-ilm-portal
```

Apply D1 migrations when the database is new or changed:

```sh
wrangler d1 migrations apply dar-e-ilm-portal-db
```

## Known note: R2 file storage

R2 must be enabled in the Cloudflare dashboard before the `dar-e-ilm-portal-files` bucket can be created; there is no API for enabling it. Until the bucket exists, note uploads fail cleanly with "File storage is not configured" and everything else works. To create the bucket once R2 is enabled:

```sh
wrangler r2 bucket create dar-e-ilm-portal-files
wrangler deploy
```

## Project layout

- `frontend/index.html`, `frontend/app.js`, `frontend/styles.css`, `frontend/config.js` : the portal app. `config.js` holds the Worker API base URL.
- `worker/src/index.js` : the Worker API.
- `worker/migrations/` : D1 migrations (0001 initial schema, 0002 admin email login, 0003 attendance time).
- `worker/API.md` : full API documentation.
- `worker/cleanup-test-data.sql` : empties test data from the database.
