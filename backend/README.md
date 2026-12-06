# LifeLink API

See the project-root `README.md` for the complete installation, database migration, phone networking, administrator setup and testing guide.

Quick start:

```bash
npm install
# Copy .env.example to .env and configure database credentials + JWT_SECRET
npm start
```

Health check: `http://localhost:4000/api/health`

Create an administrator after running the database migration:

```bash
npm run create-admin -- "Administrator" admin@example.com "A-unique-password-at-least-12-chars"
```
