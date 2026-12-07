const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { query } = require('./db');

async function login(username, password) {
  const { rows } = await query('SELECT * FROM users WHERE username = $1', [String(username || '')]);
  const user = rows[0];
  if (!user || !bcrypt.compareSync(String(password || ''), user.password_hash)) return null;
  return jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '8h' });
}

function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Sessão expirada. Entre novamente.' });
  }
}

module.exports = { login, requireAuth };
