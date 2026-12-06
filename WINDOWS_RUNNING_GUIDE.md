# LifeLink – Windows submission and running guide

## A. Back up the existing database first
1. Open XAMPP and start **MySQL**.
2. Open phpMyAdmin and select the `lifelink` database.
3. Choose **Export → Quick → SQL → Go** and save the backup outside this project.
4. Select `lifelink` → **SQL** and run `backend/database/upgrade_2026.sql` exactly once.

Do not run `backend/database/schema.sql` against an existing database. That file is for a new installation.

## B. Start the backend
Open PowerShell in VS Code:

```powershell
cd C:\path\to\LifeLink\backend
Copy-Item .env.example .env
```

Edit `.env` with the MySQL username/password and a new random JWT secret of at least 32 characters. Then:

```powershell
npm.cmd install
npm.cmd start
```

Leave this terminal open. Visit `http://localhost:4000/api/health` on the computer. The expected JSON is `{"status":"ok","database":"connected"}`.

## C. Create the administrator
Open a second PowerShell terminal:

```powershell
cd C:\path\to\LifeLink\backend
npm.cmd run create-admin -- "LifeLink Administrator" admin@example.com "Use-A-Unique-Password-At-Least-12-Chars"
```

Use your own administrator email and a strong private password. Do not place real credentials in screenshots, reports or GitHub.

## D. Configure and start Expo
Find your PC IPv4 address:

```powershell
ipconfig
```

Edit `app/config/api.js` and set `API_BASE_URL` to `http://YOUR_PC_IPV4:4000/api`. The Android phone and PC must use the same Wi-Fi/hotspot.

Open a third terminal at the project root:

```powershell
cd C:\path\to\LifeLink
npm.cmd install
npx.cmd expo start --clear
```

Scan the QR code in Expo Go. Keep both backend and Expo terminals open.

## E. Submission checks
- Sign in as a donor; check open requests, availability, response and response history.
- Sign in as a hospital; create a request and check that it is pending review.
- Sign in as admin; approve the request and verify that it appears in the donor view.
- Test donor response, then accept/decline it from the hospital account.
- Edit profile and check that it persists after signing out and back in.
- Test admin account suspension using a test account, not the only admin account.

If the app cannot connect, verify MySQL and backend are running, the phone/PC are on the same network, and the IPv4 address in `app/config/api.js` is current.

## Important
This is a student prototype, not a production clinical system. It must not be used to decide blood compatibility, donor eligibility or treatment. Those decisions belong to qualified clinical staff.
