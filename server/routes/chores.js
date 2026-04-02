import express from 'express';
import db from '../db/index.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(verifyToken);

const CHORE_ICONS = ['🛏','🍽','🧹','🐶','🛒','🌿','🪣','🧺','🧴','🚮','🧽','📚'];

// ─── GET /api/chores ──────────────────────────────────────────────────────────
// Child gets their own chores; parent gets all chores in the family
router.get('/', async (req, res) => {
  try {
    let rows;
    if (req.user.role === 'child') {
      ({ rows } = await db.query(
        `SELECT * FROM chores WHERE child_user_id = $1 ORDER BY created_at ASC`,
        [req.user.id]
      ));
    } else {
      // Parent: get all chores for their family, optionally filtered by child
      const childId = req.query.childId;
      if (childId) {
        ({ rows } = await db.query(
          `SELECT * FROM chores WHERE family_id = $1 AND child_user_id = $2 ORDER BY created_at ASC`,
          [req.user.familyId, childId]
        ));
      } else {
        ({ rows } = await db.query(
          `SELECT * FROM chores WHERE family_id = $1 ORDER BY created_at ASC`,
          [req.user.familyId]
        ));
      }
    }
    res.json(rows.map(formatChore));
  } catch (err) {
    console.error('Get chores error:', err);
    res.status(500).json({ error: 'Failed to get chores' });
  }
});

// ─── POST /api/chores ─────────────────────────────────────────────────────────
// Parent creates a new chore for a child
router.post('/', requireRole('parent'), async (req, res) => {
  const { name, reward, icon, childUserId } = req.body;
  if (!name || !reward || !childUserId) {
    return res.status(400).json({ error: 'name, reward and childUserId are required' });
  }
  const amt = parseFloat(reward);
  if (isNaN(amt) || amt <= 0) return res.status(400).json({ error: 'Invalid reward amount' });

  try {
    // Verify child is in the parent's family
    const { rows: [child] } = await db.query(
      'SELECT id FROM users WHERE id = $1 AND family_id = $2 AND role = $3',
      [childUserId, req.user.familyId, 'child']
    );
    if (!child) return res.status(404).json({ error: 'Child not found in your family' });

    const choreIcon = icon || CHORE_ICONS[Math.floor(Math.random() * CHORE_ICONS.length)];
    const { rows: [chore] } = await db.query(
      `INSERT INTO chores (family_id, child_user_id, name, icon, reward)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.user.familyId, childUserId, name.trim(), choreIcon, amt]
    );
    res.status(201).json(formatChore(chore));
  } catch (err) {
    console.error('Create chore error:', err);
    res.status(500).json({ error: 'Failed to create chore' });
  }
});

// ─── DELETE /api/chores/:id ───────────────────────────────────────────────────
router.delete('/:id', requireRole('parent'), async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM chores WHERE id = $1 AND family_id = $2',
      [req.params.id, req.user.familyId]
    );
    if (!rowCount) return res.status(404).json({ error: 'Chore not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Delete chore error:', err);
    res.status(500).json({ error: 'Failed to delete chore' });
  }
});

// ─── PUT /api/chores/:id/complete ─────────────────────────────────────────────
// Child marks a chore as completed (pending parent approval)
router.put('/:id/complete', requireRole('child'), async (req, res) => {
  try {
    const { rows: [chore] } = await db.query(
      'SELECT * FROM chores WHERE id = $1 AND child_user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!chore) return res.status(404).json({ error: 'Chore not found' });
    if (chore.status !== 'pending') {
      return res.status(409).json({ error: `Chore is already ${chore.status}` });
    }

    const { rows: [updated] } = await db.query(
      `UPDATE chores
       SET status = 'completed', completed_at = NOW(), updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    res.json(formatChore(updated));
  } catch (err) {
    console.error('Complete chore error:', err);
    res.status(500).json({ error: 'Failed to complete chore' });
  }
});

// ─── PUT /api/chores/:id/approve ─────────────────────────────────────────────
// Parent approves a chore — pays the reward to the child's account
router.put('/:id/approve', requireRole('parent'), async (req, res) => {
  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    const { rows: [chore] } = await client.query(
      'SELECT * FROM chores WHERE id = $1 AND family_id = $2',
      [req.params.id, req.user.familyId]
    );
    if (!chore) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Chore not found' });
    }
    if (chore.status !== 'completed') {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Chore must be marked complete first' });
    }

    // Credit the account
    const { rows: [acct] } = await client.query(
      `UPDATE accounts
       SET balance = balance + $1, updated_at = NOW()
       WHERE user_id = $2 RETURNING *`,
      [chore.reward, chore.child_user_id]
    );

    // Record transaction
    const { rows: [tx] } = await client.query(
      `INSERT INTO transactions (account_id, type, amount, label, icon, balance_after)
       VALUES ($1, 'chore', $2, $3, $4, $5) RETURNING *`,
      [acct.id, chore.reward, `Chore: ${chore.name}`, chore.icon, acct.balance]
    );

    // Update chore status + increment streak
    const { rows: [updated] } = await client.query(
      `UPDATE chores
       SET status = 'approved', streak = streak + 1, updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [req.params.id]
    );

    await client.query('COMMIT');

    res.json({
      chore:       formatChore(updated),
      newBalance:  parseFloat(acct.balance),
      transaction: { id: tx.id, amount: parseFloat(tx.amount), label: tx.label, icon: tx.icon, date: tx.created_at },
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Approve chore error:', err);
    res.status(500).json({ error: 'Failed to approve chore' });
  } finally {
    client.release();
  }
});

// ─── PUT /api/chores/:id/reject ───────────────────────────────────────────────
// Parent rejects a chore — sends it back to pending
router.put('/:id/reject', requireRole('parent'), async (req, res) => {
  try {
    const { rows: [updated], rowCount } = await db.query(
      `UPDATE chores
       SET status = 'pending', completed_at = NULL, updated_at = NOW()
       WHERE id = $1 AND family_id = $2 AND status = 'completed'
       RETURNING *`,
      [req.params.id, req.user.familyId]
    );
    if (!rowCount) return res.status(404).json({ error: 'Chore not found or not in completed state' });
    res.json(formatChore(updated));
  } catch (err) {
    console.error('Reject chore error:', err);
    res.status(500).json({ error: 'Failed to reject chore' });
  }
});

// ─── PUT /api/chores/:id/reset ────────────────────────────────────────────────
// Parent resets an approved/rejected chore back to pending (daily reset)
router.put('/:id/reset', requireRole('parent'), async (req, res) => {
  try {
    const { rows: [updated], rowCount } = await db.query(
      `UPDATE chores
       SET status = 'pending', completed_at = NULL, updated_at = NOW()
       WHERE id = $1 AND family_id = $2
       RETURNING *`,
      [req.params.id, req.user.familyId]
    );
    if (!rowCount) return res.status(404).json({ error: 'Chore not found' });
    res.json(formatChore(updated));
  } catch (err) {
    console.error('Reset chore error:', err);
    res.status(500).json({ error: 'Failed to reset chore' });
  }
});

function formatChore(c) {
  return {
    id:     c.id,
    name:   c.name,
    icon:   c.icon,
    reward: parseFloat(c.reward),
    status: c.status,
    // Map status to the done/pending booleans the frontend uses
    done:    c.status === 'approved',
    pending: c.status === 'completed',
    streak:  c.streak,
    childUserId: c.child_user_id,
    createdAt:   c.created_at,
  };
}

export default router;
