import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../db/index.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(verifyToken);

// ─── GET /api/users/family ────────────────────────────────────────────────────
// Returns all members of the authenticated user's family
router.get('/family', async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.email, u.role, u.name, u.age, u.avatar, u.created_at,
              a.id AS account_id, a.balance
       FROM users u
       LEFT JOIN accounts a ON a.user_id = u.id
       WHERE u.family_id = $1
       ORDER BY u.role DESC, u.created_at ASC`,
      [req.user.familyId]
    );

    res.json(rows.map(u => ({
      id:        u.id,
      email:     u.role === 'child' && u.email.includes('@coink.internal') ? null : u.email,
      role:      u.role,
      name:      u.name,
      age:       u.age,
      avatar:    u.avatar,
      accountId: u.account_id || null,
      balance:   u.balance !== null ? parseFloat(u.balance) : null,
    })));
  } catch (err) {
    console.error('Get family error:', err);
    res.status(500).json({ error: 'Failed to get family members' });
  }
});

// ─── GET /api/users/invite-code ───────────────────────────────────────────────
// Returns the family's invite code (parent only)
router.get('/invite-code', requireRole('parent'), async (req, res) => {
  try {
    const { rows: [family] } = await db.query(
      'SELECT invite_code FROM families WHERE id = $1',
      [req.user.familyId]
    );
    if (!family) return res.status(404).json({ error: 'Family not found' });
    res.json({ inviteCode: family.invite_code });
  } catch (err) {
    console.error('Invite code error:', err);
    res.status(500).json({ error: 'Failed to get invite code' });
  }
});

// ─── POST /api/users/add-child ────────────────────────────────────────────────
// Parent adds a child to the family (creates child user + account)
router.post('/add-child', requireRole('parent'), async (req, res) => {
  const { name, age, email, password } = req.body;
  if (!name) return res.status(400).json({ error: 'Child name is required' });

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    // Use provided email or generate an internal one
    const childEmail = email
      ? email.toLowerCase().trim()
      : `child.${Date.now()}.${Math.random().toString(36).slice(2)}@coink.internal`;

    if (email) {
      const { rows } = await client.query('SELECT id FROM users WHERE email = $1', [childEmail]);
      if (rows.length) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Email already in use' });
      }
    }

    const pwd  = password || `coink${Math.random().toString(36).slice(2, 8)}`;
    const hash = await bcrypt.hash(pwd, 12);

    const { rows: [child] } = await client.query(
      `INSERT INTO users (family_id, email, password_hash, role, name, age, avatar)
       VALUES ($1,$2,$3,'child',$4,$5,'🧒') RETURNING *`,
      [req.user.familyId, childEmail, hash, name.trim(), age || null]
    );

    const { rows: [acct] } = await client.query(
      'INSERT INTO accounts (user_id) VALUES ($1) RETURNING *',
      [child.id]
    );

    await client.query('COMMIT');

    res.status(201).json({
      id:        child.id,
      name:      child.name,
      age:       child.age,
      avatar:    child.avatar,
      email:     email ? child.email : null,
      password:  email ? undefined : pwd, // only return generated password once
      accountId: acct.id,
      balance:   0,
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Add child error:', err);
    res.status(500).json({ error: 'Failed to add child' });
  } finally {
    client.release();
  }
});

// ─── POST /api/users/join ─────────────────────────────────────────────────────
// A child joins a family using an invite code
router.post('/join', requireRole('child'), async (req, res) => {
  const { inviteCode } = req.body;
  if (!inviteCode) return res.status(400).json({ error: 'Invite code required' });

  try {
    const { rows: [family] } = await db.query(
      'SELECT * FROM families WHERE upper(invite_code) = upper($1)',
      [inviteCode.trim()]
    );
    if (!family) return res.status(404).json({ error: 'Invalid invite code' });

    await db.query(
      'UPDATE users SET family_id = $1, updated_at = NOW() WHERE id = $2',
      [family.id, req.user.id]
    );

    res.json({ familyId: family.id, familyName: family.name, inviteCode: family.invite_code });
  } catch (err) {
    console.error('Join family error:', err);
    res.status(500).json({ error: 'Failed to join family' });
  }
});

export default router;
