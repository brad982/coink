import express from 'express';
import db from '../db/index.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();
router.use(verifyToken);

// ─── GET /api/transactions ────────────────────────────────────────────────────
// Returns transaction history for the authenticated user's account (or child's if parent)
// Query params: ?childId=uuid (for parent to view child's txs), ?limit=50, ?offset=0
router.get('/', async (req, res) => {
  try {
    const limit  = Math.min(parseInt(req.query.limit  || 50),  200);
    const offset = parseInt(req.query.offset || 0);

    let accountId;

    if (req.user.role === 'child') {
      const { rows } = await db.query(
        'SELECT id FROM accounts WHERE user_id = $1', [req.user.id]
      );
      if (!rows.length) return res.json([]);
      accountId = rows[0].id;
    } else {
      // Parent: must supply childId
      const childId = req.query.childId;
      if (!childId) return res.status(400).json({ error: 'childId required for parent' });

      const { rows } = await db.query(
        `SELECT a.id FROM accounts a
         JOIN users u ON a.user_id = u.id
         WHERE u.id = $1 AND u.family_id = $2`,
        [childId, req.user.familyId]
      );
      if (!rows.length) return res.status(404).json({ error: 'Child account not found' });
      accountId = rows[0].id;
    }

    const { rows } = await db.query(
      `SELECT id, type, amount, label, icon, balance_after, created_at
       FROM transactions
       WHERE account_id = $1
       ORDER BY created_at DESC
       LIMIT $2 OFFSET $3`,
      [accountId, limit, offset]
    );

    res.json(rows.map(tx => ({
      id:           tx.id,
      type:         tx.type,
      amount:       parseFloat(tx.amount),
      label:        tx.label,
      icon:         tx.icon,
      balanceAfter: parseFloat(tx.balance_after),
      date:         tx.created_at,
    })));
  } catch (err) {
    console.error('Transactions error:', err);
    res.status(500).json({ error: 'Failed to get transactions' });
  }
});

export default router;
