import express from 'express';
import db from '../db/index.js';
import { verifyToken, requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(verifyToken);

// ─── GET /api/accounts/:childId ───────────────────────────────────────────────
// Get account info for a child (parent or the child themselves)
router.get('/:childId', async (req, res) => {
  try {
    const { childId } = req.params;

    // Parents can see any child in their family; children can only see themselves
    if (req.user.role === 'child' && req.user.id !== childId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const { rows } = await db.query(
      `SELECT a.*, u.name, u.age, u.avatar
       FROM accounts a
       JOIN users u ON a.user_id = u.id
       WHERE a.user_id = $1 AND u.family_id = $2`,
      [childId, req.user.familyId]
    );

    if (!rows.length) return res.status(404).json({ error: 'Account not found' });

    const acct = rows[0];
    res.json({
      id:       acct.id,
      userId:   acct.user_id,
      name:     acct.name,
      age:      acct.age,
      avatar:   acct.avatar,
      balance:  parseFloat(acct.balance),
      currency: acct.currency,
    });
  } catch (err) {
    console.error('Get account error:', err);
    res.status(500).json({ error: 'Failed to get account' });
  }
});

// ─── POST /api/accounts/:childId/topup ───────────────────────────────────────
// Parent sends money to a child's account
router.post('/:childId/topup', requireRole('parent'), async (req, res) => {
  const { amount } = req.body;
  const amt = parseFloat(amount);

  if (!amt || amt <= 0 || amt > 10000) {
    return res.status(400).json({ error: 'Invalid amount (must be 0.01–10000)' });
  }

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    // Verify child belongs to same family
    const childCheck = await client.query(
      'SELECT u.id FROM users u JOIN accounts a ON a.user_id = u.id WHERE u.id = $1 AND u.family_id = $2',
      [req.params.childId, req.user.familyId]
    );
    if (!childCheck.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Child not found in your family' });
    }

    // Update balance
    const { rows: [acct] } = await client.query(
      `UPDATE accounts
       SET balance = balance + $1, updated_at = NOW()
       WHERE user_id = $2
       RETURNING *`,
      [amt, req.params.childId]
    );

    // Record transaction
    const { rows: [tx] } = await client.query(
      `INSERT INTO transactions (account_id, type, amount, label, icon, balance_after)
       VALUES ($1, 'topup', $2, 'Parent Top-up', '💝', $3)
       RETURNING *`,
      [acct.id, amt, acct.balance]
    );

    await client.query('COMMIT');

    res.json({
      balance:     parseFloat(acct.balance),
      transaction: formatTx(tx),
    });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Topup error:', err);
    res.status(500).json({ error: 'Top-up failed' });
  } finally {
    client.release();
  }
});

function formatTx(tx) {
  return {
    id:     tx.id,
    type:   tx.type,
    amount: parseFloat(tx.amount),
    label:  tx.label,
    icon:   tx.icon,
    date:   tx.created_at,
  };
}

export default router;
