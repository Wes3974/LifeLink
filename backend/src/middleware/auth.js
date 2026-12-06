const jwt = require('jsonwebtoken');
const pool = require('../db');

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Authentication required.' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const [rows] = await pool.execute('SELECT id,role,account_status FROM users WHERE id=? LIMIT 1', [decoded.id]);
    if (!rows.length) return res.status(401).json({ message: 'Account not found.' });
    if (rows[0].account_status !== 'approved') return res.status(403).json({ message: 'This account is not currently active.' });
    req.user = { id: rows[0].id, role: rows[0].role };
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired. Please sign in again.' });
    }
    next(error);
  }
}
module.exports = { requireAuth };
