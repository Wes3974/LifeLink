require('dotenv').config();
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function main() {
  const [name,email,password] = process.argv.slice(2);
  if (!name || !email || !password || password.length < 12) {
    console.error('Usage: node scripts/create-admin.js "Admin Name" admin@example.com "LongPassword12+"');
    process.exitCode = 1; return;
  }
  if (!process.env.DB_HOST || !process.env.DB_NAME || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Configure backend/.env before creating an administrator.');
  }
  const db = await mysql.createConnection({
    host:process.env.DB_HOST,port:Number(process.env.DB_PORT||3306),
    user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME
  });
  try {
    const hash = await bcrypt.hash(password,12);
    await db.execute(
      `INSERT INTO users (name,email,password_hash,role,account_status)
       VALUES (?,?,?,'admin','approved')
       ON DUPLICATE KEY UPDATE name=VALUES(name),password_hash=VALUES(password_hash),role='admin',account_status='approved'`,
      [name.trim(),email.trim().toLowerCase(),hash]
    );
    console.log('Administrator account created/updated. Keep its credentials private.');
  } finally { await db.end(); }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
