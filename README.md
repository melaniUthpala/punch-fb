# PUNCH

Staff attendance, leave and payroll for any small business: garage, salon, shop, hotel, bakery, pharmacy, factory and more.
Staff punch in and out from their phone (GPS or QR). The owner sees everything in one place, approves leave and releases salaries.
It installs on the phone like an app (PWA) and keeps working when the internet drops.

Live app: https://punch-pwa-a505f.web.app

## Features

**Owner**
- Create a business (name, type, work hours, late grace, GPS / QR) with a type-based colour and icon.
- Invite staff with a WhatsApp link or a join code, approve, deactivate and reactivate them.
- Dashboard: present, late, absent, pending leave, backup reminder.
- Attendance: fix a missed or wrong punch. Every change is saved in a permanent change history.
- Leave inbox: approve or reject, paid or unpaid.
- Salary: calculate each month (days worked x daily wage, OT, bonus, deductions), then release with password confirmation.
- Days off and holidays (optional): weekly closed days, paid or unpaid holidays (1x wage).
- Monthly reports as CSV (attendance summary, daily punches, payroll summary).
- Settings: business details, logo, own account (photo, name, phone, email, password), backup download, delete business / account.

**Staff**
- Register with a link or code, wait for approval.
- Punch in / out with GPS or QR, also offline (syncs when the internet returns).
- History, leave requests, salary slip (only after the owner releases it), profile, delete account.

## Tech stack

- React 19 + TypeScript, Vite, Tailwind CSS
- TanStack Router (file based routes) and TanStack Query
- Firebase: Authentication (email + password), Cloud Firestore (with offline cache), Hosting
- Vitest for tests

Everything runs on the free Firebase (Spark) plan. There is no server code: security comes from `firestore.rules`.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install            # if it fails: npm install --legacy-peer-deps
cp .env.example .env   # Windows: copy .env.example .env
```

Fill `.env` with your Firebase web app config (Firebase console > Project settings > Your apps):

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
```

Then:

```bash
npm run dev            # http://localhost:5173
```

## Firebase setup (once)

1. Create a Firebase project (Google Analytics can stay off).
2. Authentication > Sign-in method > turn on **Email/Password**.
3. Firestore Database > Create database (production mode).
4. Firestore > Rules > paste the whole `firestore.rules` file > **Publish**.
   Publish again every time `firestore.rules` changes.
5. Register a Web app (`</>`) and copy its config into `.env`.

## Deploy (Firebase Hosting)

One time:

```bash
npm install -g firebase-tools
firebase login
firebase init hosting     # existing project, public directory: dist, single-page app: Yes, GitHub builds: No
```

Every release:

```bash
npm run build
firebase deploy --only hosting
```

`firebase.json` already sets the security headers and caching. Pushing to GitHub only saves the code; it does not update the live site.

Vercel also works (`vercel.json` is included, add the 4 env vars), but Vercel's free Hobby plan is for non-commercial use only.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | local dev server |
| `npm run build` | production build into `dist/` |
| `npm run preview` | preview the production build |
| `npm test` | run the tests |
| `npx tsc --noEmit` | type check |

## Project layout

```
src/
  components/      screens and UI (OwnerAttendance, OwnerSettings, StaffPunchHistory, ...)
  routes/          pages (file based routing)
  lib/
    punch.functions.ts   all data access (Firestore reads/writes)
    domain.ts            types and business rules (late status, salary, days off)
    csv.ts, config.ts    CSV download helper, support email setting
  integrations/firebase/ Firebase client (auth, Firestore, storage adapter)
public/sw.js       service worker (offline app shell)
firestore.rules    database security rules
firebase.json      hosting config and headers
```

## Data (Firestore collections)

`businesses`, `staff_members`, `staff_invites`, `workplace_lookup`, `profiles`, `user_roles`,
`attendance_records`, `leave_requests`, `payroll_entries`, `audit_logs`, `files` (small logo and profile images).

## Before real customers

- Set your real support email in `src/lib/config.ts` (`SUPPORT_EMAIL`). It is shown on the Privacy and Terms pages.
- The Privacy and Terms pages are generic templates. Have a lawyer review them.
- Free Firebase has no automatic backups. Owners should use Settings > Download Backup about once a month (the dashboard reminds them).
- Free limits are about 50,000 reads and 20,000 writes per day per project. For many businesses, use one Firebase project per business or move to a paid plan.

## Known limits

- Punch time and GPS come from the phone, so a technical user could fake them. Owner corrections and the "Synced late" flag make this visible, but only server-side checks (a paid Firebase plan with Cloud Functions) can prevent it.
- No push notifications on the free plan. Owners see badges and counts in the app instead.
- One owner login equals one business.