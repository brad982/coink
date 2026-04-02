import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import db from '../db/index.js';
import { verifyToken } from '../middleware/auth.js';
import 'dotenv/config';

const router = express.Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/auth',
};

function signAccess(user) {
  return jwt.sign(
    { id: user.id, role: user.role, familyId: user.family_id },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
}

async function issueRefresh(userId) {
  const raw    = crypto.randomBytes(40).toString('hex');
  const hash   = crypto.createHash('sha256').update(raw).digest('hex');
  const expEpoch = Math.floor((Date.now() + 7 * 24 * 60 * 60 * 1000) / 1000); // Unix epoch seconds
  await db.query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1,$2,$3)',
    [userId, hash, expEpoch]
  );
  return raw;
}

async function revokeRefresh(rawToken) {
  const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
  await db.query(
    'UPDATE refresh_tokens SET revoked = true WHERE token_hash = $1',
    [hash]
  );
}

/** Build a safe user payload to send to the client */
async function buildUserPayload(user) {
  let account = null;
  if (user.role === 'child') {
    const r = await db.query('SELECT * FROM accounts WHERE user_id = $1', [user.id]);
    account = r.rows[0] || null;
  }
  return {
    id:              user.id,
    email:           user.email,
    role:            user.role,
    name:            user.name,
    age:             user.age     || null,
    avatar:          user.avatar  || '🧒',
    familyId:        user.family_id,
    familyName:      user.family_name       || null,
    familyInviteCode: user.family_invite_code || null,
    accountId:       account?.id   || null,
    balance:         account ? parseFloat(account.balance) : null,
  };
}

// ─── POST /api/auth/register ──────────────────────────────────────────────────
// Creates a new family + parent account.
// Optionally creates a child account in the same request.
router.post('/register', async (req, res) => {
  const { name, email, password, familyName, childName, childAge } = req.body;
  if (!name || !email || !password || !familyName) {
    return res.status(400).json({ error: 'name, email, password and familyName are required' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const client = await db.getClient();
  try {
    const exists = await client.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (exists.rows.length > 0) return res.status(409).json({ error: 'Email already in use' });

    await client.query('BEGIN');

    // Family
    const { rows: [family] } = await client.query(
      'INSERT INTO families (name) VALUES ($1) RETURNING *', [familyName]
    );

    // Parent
    const hash = await bcrypt.hash(password, 12);
    const { rows: [parent] } = await client.query(
      `INSERT INTO users (family_id, email, password_hash, role, name, avatar)
       VALUES ($1,$2,$3,'parent',$4,'👩') RETURNING *`,
      [family.id, email.toLowerCase(), hash, name]
    );

    // Optional child
    let child = null;
    if (childName) {
      // Internal email not meant for login — child uses a PIN / parent-managed account
      const childEmail = `child.${Date.now()}@coink.internal`;
      const childHash  = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 12);
      const { rows: [c] } = await client.query(
        `INSERT INTO users (family_id, email, password_hash, role, name, age, avatar)
         VALUES ($1,$2,$3,'child',$4,$5,'🧒') RETURNING *`,
        [family.id, childEmail, childHash, childName, childAge || null]
      );
      child = c;
      await client.query('INSERT INTO accounts (user_id) VALUES ($1)', [c.id]);
    }

    await client.query('COMMIT');

    const access  = signAccess(parent);
    const refresh = await issueRefresh(parent.id);

    res.cookie('refreshToken', refresh, COOKIE_OPTS);
    res.status(201).json({
      accessToken: access,
      user: await buildUserPayload({ ...parent, family_name: family.name, family_invite_code: family.invite_code }),
      family: { id: family.id, name: family.name, inviteCode: family.invite_code },
      child: child ? { id: child.id, name: child.name } : null,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed' });
  } finally {
    client.release();
  }
});

// ─── POST /api/auth/login ─────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  try {
    const { rows } = await db.query(
      `SELECT u.*, f.invite_code AS family_invite_code, f.name AS family_name
       FROM users u
       LEFT JOIN families f ON u.family_id = f.id
       WHERE u.email = $1`,
      [email.toLowerCase().trim()]
    );
    const user = rows[0];
    if (!user) return res.status(401).json({ error: 'Incorrect email or password' });

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Incorrect email or password' });

    const access  = signAccess(user);
    const refresh = await issueRefresh(user.id);

    res.cookie('refreshToken', refresh, COOKIE_OPTS);
    res.json({ accessToken: access, user: await buildUserPayload(user) });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ─── POST /api/auth/logout ────────────────────────────────────────────────────
router.post('/logout', async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (token) await revokeRefresh(token).catch(() => {});
  res.clearCookie('refreshToken', { path: '/api/auth' });
  res.json({ success: true });
});

// ─── POST /api/auth/refresh ───────────────────────────────────────────────────
router.post('/refresh', async (req, res) => {
  const raw = req.cookies?.refreshToken;
  if (!raw) return res.status(401).json({ error: 'No refresh token' });

  try {
    const hash = crypto.createHash('sha256').update(raw).digest('hex');
    const { rows } = await db.query(
      `SELECT rt.*, u.*, f.invite_code AS family_invite_code, f.name AS family_name
       FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       LEFT JOIN families f ON u.family_id = f.id
       WHERE rt.token_hash = $1 AND rt.revoked = false AND rt.expires_at > NOW()`,
      [hash]
    );

    if (!rows.length) {
      res.clearCookie('refreshToken', { path: '/api/auth' });
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    const row = rows[0];

    // Rotate refresh token
    await revokeRefresh(raw);
    const newRefresh = await issueRefresh(row.user_id || row.id);

    const access = signAccess({ id: row.user_id || row.id, role: row.role, family_id: row.family_id });
    res.cookie('refreshToken', newRefresh, COOKIE_OPTS);
    res.json({ accessToken: access, user: await buildUserPayload(row) });
  } catch (err) {
    console.error('Refresh error:', err);
    res.status(500).json({ error: 'Token refresh failed' });
  }
});

// ─── GET /api/auth/me ─────────────────────────────────────────────────────────
router.get('/me', verifyToken, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT u.*, f.invite_code AS family_invite_code, f.name AS family_name
       FROM users u
       LEFT JOIN families f ON u.family_id = f.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'User not found' });
    res.json(await buildUserPayload(rows[0]));
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

export default router;
