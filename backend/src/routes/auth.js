const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');
const router = express.Router();
const GROUPS = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];

function makeToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '8h' });
}
function publicUser(row) {
  return {
    id: row.id, name: row.name, email: row.email, role: row.role,
    bloodGroup: row.bloodGroup ?? row.blood_group ?? null,
    phone: row.phone ?? null, availability: Boolean(row.availability),
    location: row.location ?? null, lastDonationDate: row.lastDonationDate ?? row.last_donation_date ?? null,
    emergencyContact: row.emergencyContact ?? row.emergency_contact ?? null,
    createdAt: row.createdAt ?? row.created_at ?? null,
    accountStatus: row.accountStatus ?? row.account_status ?? 'approved'
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role, bloodGroup, phone } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!String(name || '').trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ message: 'Provide a name, valid email and password of at least 8 characters.' });
    }
    if (!['donor', 'hospital'].includes(role)) return res.status(400).json({ message: 'Choose donor or hospital account type.' });
    if (role === 'donor' && bloodGroup && !GROUPS.includes(bloodGroup)) return res.status(400).json({ message: 'Invalid blood group.' });
    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await pool.execute(
      `INSERT INTO users (name,email,password_hash,role,blood_group,phone,account_status)
       VALUES (?,?,?,?,?,?, 'approved')`,
      [String(name).trim(), normalizedEmail, passwordHash, role, role === 'donor' ? (bloodGroup || null) : null, String(phone || '').trim() || null]
    );
    const [rows] = await pool.execute(
      `SELECT id,name,email,role,blood_group AS bloodGroup,phone,availability,location,
       last_donation_date AS lastDonationDate, emergency_contact AS emergencyContact,
       created_at AS createdAt, account_status AS accountStatus FROM users WHERE id=?`,
      [result.insertId]
    );
    const user = publicUser(rows[0]);
    res.status(201).json({ token: makeToken(user), user });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'An account with this email already exists.' });
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const [rows] = await pool.execute(
      `SELECT id,name,email,password_hash,role,blood_group AS bloodGroup,phone,availability,location,
       last_donation_date AS lastDonationDate, emergency_contact AS emergencyContact,
       created_at AS createdAt, account_status AS accountStatus FROM users WHERE email=? LIMIT 1`, [email]
    );
    if (!rows.length || !(await bcrypt.compare(String(req.body.password || ''), rows[0].password_hash))) {
      return res.status(401).json({ message: 'Email or password is incorrect.' });
    }
    const user = publicUser(rows[0]);
    if (user.accountStatus !== 'approved') return res.status(403).json({ message: `Your account is ${user.accountStatus}. Contact the LifeLink administrator.` });
    res.json({ token: makeToken(user), user });
  } catch (error) { next(error); }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id,name,email,role,blood_group AS bloodGroup,phone,availability,location,
       last_donation_date AS lastDonationDate, emergency_contact AS emergencyContact,
       created_at AS createdAt, account_status AS accountStatus FROM users WHERE id=? LIMIT 1`, [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Account not found.' });
    if (rows[0].accountStatus !== 'approved') return res.status(403).json({ message: 'This account is not currently active.' });
    res.json({ user: publicUser(rows[0]) });
  } catch (error) { next(error); }
});

router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const allowed = ['name','phone','location','lastDonationDate','emergencyContact'];
    const updates = [], values = [];
    for (const key of allowed) {
      if (!Object.prototype.hasOwnProperty.call(req.body, key)) continue;
      const value = req.body[key] == null ? '' : String(req.body[key]).trim();
      if (key === 'name' && !value) return res.status(400).json({ message: 'Name cannot be empty.' });
      if (key === 'lastDonationDate' && value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return res.status(400).json({ message: 'Last donation date must use YYYY-MM-DD.' });
      const column = { lastDonationDate: 'last_donation_date', emergencyContact: 'emergency_contact' }[key] || key;
      updates.push(`${column}=?`); values.push(value || null);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'availability')) {
      if (typeof req.body.availability !== 'boolean') return res.status(400).json({ message: 'Availability must be true or false.' });
      updates.push('availability=?'); values.push(req.body.availability ? 1 : 0);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'bloodGroup')) {
      const group = req.body.bloodGroup || null;
      if (group && !GROUPS.includes(group)) return res.status(400).json({ message: 'Invalid blood group.' });
      updates.push('blood_group=?'); values.push(group);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'email')) {
      return res.status(400).json({ message: 'Email changes are disabled until email verification is configured. Contact an administrator.' });
    }
    if (!updates.length) return res.status(400).json({ message: 'No editable profile fields supplied.' });
    values.push(req.user.id);
    await pool.execute(`UPDATE users SET ${updates.join(', ')} WHERE id=?`, values);
    const [rows] = await pool.execute(
      `SELECT id,name,email,role,blood_group AS bloodGroup,phone,availability,location,
       last_donation_date AS lastDonationDate, emergency_contact AS emergencyContact,
       created_at AS createdAt, account_status AS accountStatus FROM users WHERE id=?`, [req.user.id]
    );
    res.json({ user: publicUser(rows[0]) });
  } catch (error) { next(error); }
});

module.exports = router;
