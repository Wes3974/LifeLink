# LifeLink — Blood Donation Coordination Mobile Application

**Academic project | React Native (Expo), Node.js/Express, MySQL**

LifeLink is a student-built mobile application prototype for coordinating blood donation requests between donors and healthcare facilities. It provides role-based workflows for donors, hospitals and system administrators.

> **Clinical safety notice:** LifeLink is an academic coordination prototype, not a clinical decision-support or transfusion system. It does not verify donor eligibility or blood compatibility. Qualified healthcare professionals must make all clinical decisions.

## 1. System overview

### User roles

- **Donor:** creates an account, maintains a donor profile and availability, views approved open requests, responds to requests and reviews response history.
- **Hospital:** creates blood requests, edits or cancels its requests, views donor responses and updates request/responder statuses.
- **Administrator:** reviews hospital requests, approves or rejects requests, manages account approval/suspension and views basic system statistics. Administrative review actions are recorded in the audit log.

Public registration is intended for donor and hospital roles. The first administrator is created using the backend command documented below.

### Main technology

| Layer | Technology |
|---|---|
| Mobile application | React Native, Expo |
| API | Node.js, Express |
| Database | MySQL / MariaDB |
| Authentication | JSON Web Tokens (JWT), bcrypt password hashing |
| Mobile token storage | Expo SecureStore |
| Development environment | VS Code, Node.js, XAMPP |

## 2. Project structure

```text
LifeLink/
├── App.js
├── app/
│   ├── components/
│   ├── config/
│   │   ├── api.js
│   │   └── colors.js
│   └── screens/
├── assets/
├── backend/
│   ├── database/
│   │   ├── schema.sql
│   │   └── upgrade_2026.sql
│   ├── scripts/
│   │   └── create-admin.js
│   ├── src/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── db.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── package.json
├── package-lock.json
└── README.md
```

## 3. Requirements

Install the following on the computer used to run the system:

1. Node.js (20 or later recommended) and npm.
2. XAMPP with MySQL/MariaDB.
3. Visual Studio Code.
4. Expo Go on an Android phone, or an Android emulator.
5. Git for version control and GitHub submission.

The phone and development computer must be connected to the same Wi-Fi network or mobile hotspot when using a physical Android phone.

## 4. Database setup

### 4.1 Existing installation (the developer's current database)

The developer has already applied `backend/database/upgrade_2026.sql` to the existing `lifelink` database.

For another machine using an existing LifeLink database:

1. Start MySQL in XAMPP.
2. Open phpMyAdmin.
3. Select the `lifelink` database.
4. Choose **Export → Quick → SQL → Go** and save the backup in a safe location outside the Git repository.
5. Only after the backup, run `backend/database/upgrade_2026.sql` once from phpMyAdmin's SQL tab if the database has not already been upgraded.

**Do not run the upgrade migration repeatedly.** It adds columns and is not designed to be run again on a database that already has those columns.

### 4.2 Fresh installation for the lecturer

For a completely new database, use the supplied schema:

1. Start MySQL in XAMPP.
2. Open phpMyAdmin.
3. Import `backend/database/schema.sql`.
4. The script creates the `lifelink` database and its tables.

For a fresh install, import `schema.sql`; do not run `upgrade_2026.sql` afterwards. The schema already includes the upgraded structure.

### 4.3 Should the database be exported to GitHub?

**No. Do not upload the developer's live database export.** A database export can contain real names, emails, phone numbers, password hashes and other personal information.

For marking, provide:
- `backend/database/schema.sql` — the database structure needed to create a clean database.
- `backend/database/upgrade_2026.sql` — migration reference for an older version of the database.
- Optional synthetic sample data only, if separately prepared with fictional records.

Keep any personal database backup outside GitHub and give it only to an authorised recipient through an approved private channel if explicitly required. Never include `.env` or real account data in a public repository.

## 5. Backend configuration and startup

### 5.1 Configure environment variables

Open a terminal in the project folder:

```powershell
cd backend
Copy-Item .env.example .env
```

Open `backend/.env` and configure the database connection:

```env
PORT=4000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=lifelink
JWT_SECRET=REPLACE_WITH_A_PRIVATE_RANDOM_SECRET_OF_AT_LEAST_32_CHARACTERS
```

Use the actual MySQL username and password configured on that computer. Generate a new private JWT secret. Do not commit `.env`, share it in screenshots, or place its values in this README.

### 5.2 Install backend dependencies

From the `backend` directory:

```powershell
npm.cmd install
```

### 5.3 Start backend API

Ensure MySQL is running in XAMPP, then run:

```powershell
npm.cmd start
```

Leave this terminal open. The API listens on port `4000` by default.

Test the API on the development computer:

`http://localhost:4000/api/health`

Expected response when the database connection is available:

```json
{"status":"ok","database":"connected"}
```

If the endpoint does not return a healthy database status, check XAMPP, database name, credentials, port and `.env` before starting the mobile application.

## 6. Configure and start the mobile application

### 6.1 Set the API address

Open `app/config/api.js`.

For a physical Android phone, set the API base URL to the development computer's current local IPv4 address:

```js
export const API_BASE_URL = 'http://YOUR_COMPUTER_IPV4:4000/api';
```

On Windows, find the address with:

```powershell
ipconfig
```

Use the IPv4 Address of the active Wi-Fi/hotspot adapter. Do not use `localhost` for a physical phone: on the phone, `localhost` refers to the phone itself. The computer and phone must be on the same network. The address can change when reconnecting to a network.

### 6.2 Install mobile dependencies

Open a second terminal at the project root (the directory containing the root `package.json`):

```powershell
npm.cmd install
```

### 6.3 Start Expo

From the project root:

```powershell
npx.cmd expo start --clear
```

Scan the displayed QR code using Expo Go. Keep the backend terminal and Expo terminal running while testing.

## 7. First administrator account

Create the first administrator after the database is ready and the backend `.env` is configured.

Open another terminal:

```powershell
cd path\to\LifeLink\backend
npm.cmd run create-admin -- "LifeLink Administrator" "admin@example.com" "REPLACE_WITH_A_UNIQUE_LONG_PASSWORD"
```

Replace the example name, email and password with the administrator's own details. Use a unique password of at least 12 characters. Do not put the real password in GitHub, project screenshots or the submitted report.

The administrator signs in through the normal LifeLink login screen. Public registration should be used for donor and hospital accounts, not administrator creation.

## 8. Correct order to run the complete system

Every time the lecturer wants to run the system, use this order:

1. **Start XAMPP MySQL.** Confirm MySQL is running.
2. **Check the database.** For a first-time setup, import `schema.sql`; for an existing old database, back it up and apply the migration once. Do not repeat either setup unnecessarily.
3. **Configure `backend/.env`.** Confirm database credentials and private JWT secret.
4. **Start the backend.** In terminal 1: `cd backend`, then `npm.cmd start`.
5. **Check the API.** Open `http://localhost:4000/api/health` and confirm the database is connected.
6. **Configure the phone IP.** Set the computer's current IPv4 in `app/config/api.js` if using a physical phone.
7. **Start Expo.** In terminal 2 at the project root, run `npx.cmd expo start --clear`.
8. **Open the app.** Scan the QR code with Expo Go. Sign in with an existing account or register a donor/hospital account.
9. **For admin access**, create the administrator once using the script in Section 7. Do not recreate it every time.

Both backend and Expo terminals must remain open during use. MySQL must remain running.

## 9. Suggested demonstration and verification

Use test accounts and fictional data for the lecturer demonstration.

1. Register and sign in as a donor.
2. Register and sign in as a hospital.
3. Sign in as administrator and review a hospital request.
4. Approve a request and confirm it becomes visible to donors.
5. Sign in as donor and respond to the request.
6. Return to the hospital account and review the response and update its status.
7. Check that the request status changes are reflected in the application.
8. Sign out and sign in again to check that server-side data persists.

Also verify that role permissions prevent a donor from using administrator/hospital-only functions and that a hospital cannot manage another hospital's requests. Do not test suspension using the only administrator account.

## 10. GitHub submission

### 10.1 Prepare the repository

Before uploading, confirm the repository does **not** contain:

- `backend/.env` or any other `.env` file.
- SQL exports/backups containing real user records.
- `node_modules/`.
- `.expo/`.
- private keys, passwords, JWT secrets or API tokens.
- personal screenshots containing real user information.

The supplied `.gitignore` should exclude local dependencies and environment files. Check it before committing.

Keep these files:
- Source code (`App.js`, `app/`, `backend/src/`, backend scripts).
- Root and backend `package.json` and `package-lock.json`.
- `backend/database/schema.sql`.
- `backend/database/upgrade_2026.sql`.
- `README.md`, `WINDOWS_RUNNING_GUIDE.md` and other project documentation.
- Assets required by the app.

### 10.2 Create and upload the GitHub repository

1. Sign in to GitHub and create a new repository named `LifeLink`.
2. Choose **Private** unless the lecturer specifically requires a public repository.
3. Do not initialise it with a separate README if the project already contains one.
4. Open a terminal in the LifeLink project root.
5. Run:

```powershell
git init
git add .
git status
```

6. Carefully inspect `git status`. If `.env`, database exports or private files appear, stop and add them to `.gitignore` before proceeding.
7. Commit the project:

```powershell
git commit -m "Submit LifeLink blood donation coordination app"
```

8. Connect the GitHub repository (replace the URL with the repository URL shown by GitHub):

```powershell
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/LifeLink.git
git push -u origin main
```

If Git reports that `origin` already exists, use `git remote set-url origin YOUR_REPOSITORY_URL` instead of adding it again.

9. Open the repository page on GitHub and verify that the README, source folders, SQL schema and documentation are visible.
10. If the repository is private, add the lecturer's GitHub username under **Settings → Collaborators** and send the repository URL. If public, send the URL directly, subject to the lecturer's submission instructions.

Do not share your GitHub password or personal access token with anyone.

## 11. Troubleshooting

| Problem | Checks |
|---|---|
| App says it cannot connect | MySQL and backend are running; phone and PC are on same network; API IP in `app/config/api.js` is current. |
| Health endpoint reports database error | Check XAMPP MySQL, database name, port, username/password and `backend/.env`. |
| Expo cannot start | Run `npm.cmd install` in project root; then `npx.cmd expo start --clear`. |
| Login fails | Check backend terminal output, account email/password and account status. |
| Admin creation fails | Confirm migration/schema is installed, backend `.env` is correct, and use the command from the backend directory. |
| Port 4000 is in use | Stop the other process using the port or configure a different port consistently in backend and app API URL. |

## 12. Known limitations and future improvements

- Email editing is disabled because email verification is not implemented.
- Donor profile details are user-reported and are not medical verification.
- The prototype does not replace hospital blood-bank systems or clinical processes.
- A production deployment would require HTTPS, verified facility onboarding, robust consent and privacy governance, secure password reset, monitoring, retention policies, backups, audit review and independent security testing.
- Clinical eligibility, blood compatibility, collection and transfusion decisions must remain with qualified healthcare professionals.

## 13. Academic submission contents

The GitHub repository should contain the complete source project, SQL schema and migration reference, installation/run instructions, this README, and presentation/report materials. The lecturer should be able to create a clean database from `schema.sql`, configure their own `.env`, create an administrator account, start the backend, and then start Expo by following the documented sequence.
