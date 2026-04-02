import express from 'express';
import db from '../db/index.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();
router.use(verifyToken);

const GOAL_ICONS = ['⭐','🎸','🏀','🎨','📚','🌈','🚀','🎪','🧱','🎮','🚴','🎁'];

// ─── GET /api/goals ───────────────────────────────────────────────────────────
// Child gets their goals; parent can get child's goals with ?childId=
router.get('/', async (req, res) => {
  try {
    let userId;
    if (req.user.role === 'child') {
      userId = req.user.id;
    } else {
      userId = req.query.childId;
      if (!userId) return res.status(400).json({ error: 'childId required for parent' });
    }

    const { rows } = await db.query(
      'SELECT * FROM goals WHERE user_id = $1 ORDER BY created_at ASC',
      [userId]
    );
    res.json(rows.map(formatGoal));
  } catch (err) {
    console.error('Get goals error:', err);
    res.status(500).json({ error: 'Failed to get goals' });
  }
});

// ─── POST /api/goals ──────────────────────────────────────────────────────────
router.post('/', async (req, res) => {
  const { name, target, icon } = req.body;
  if (!name || !target) return res.status(400).json({ error: 'name and target required' });

  const tgt = parseFloat(target);
  if (isNaN(tgt) || tgt <= 0) return res.status(400).json({ error: 'Invalid target amount' });

  try {
    // Parent can create goals for their child by passing childUserId
    let userId = req.user.id;
    if (req.user.role === 'parent' && req.body.childUserId) {
      const { rows: [child] } = await db.query(
        'SELECT id FROM users WHERE id = $1 AND family_id = $2 AND role = $3',
        [req.body.childUserId, req.user.familyId, 'child']
      );
      if (!child) return res.status(404).json({ error: 'Child not found in your family' });
      userId = req.body.childUserId;
    }
    // Get the account id for the user
    const { rows: [acct] } = await db.query(
      'SELECT id FROM accounts WHERE user_id = $1', [userId]
    );
    if (!acct) return res.status(404).json({ error: 'No account found for this user' });

    const goalIcon = icon || GOAL_ICONS[Math.floor(Math.random() * GOAL_ICONS.length)];
    const { rows: [goal] } = await db.query(
      `INSERT INTO goals (account_id, user_id, name, icon, target)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [acct.id, userId, name.trim(), goalIcon, tgt]
    );
    res.status(201).json(formatGoal(goal));
  } catch (err) {
    console.error('Create goal error:', err);
    res.status(500).json({ error: 'Failed to create goal' });
  }
});

// ─── PUT /api/goals/:id ───────────────────────────────────────────────────────
router.put('/:id', async (req, res) => {
  const { name, target, icon, saved } = req.body;
  try {
    const sets = [];
    const vals = [];
    let idx = 1;

    if (name  !== undefined) { sets.push(`name = $${idx++}`);   vals.push(name.trim()); }
    if (target !== undefined) { sets.push(`target = $${idx++}`); vals.push(parseFloat(target)); }
    if (icon  !== undefined) { sets.push(`icon = $${idx++}`);   vals.push(icon); }
    if (saved !== undefined) { sets.push(`saved = $${idx++}`);  vals.push(parseFloat(saved)); }
    if (!sets.length) return res.status(400).json({ error: 'Nothing to update' });

    sets.push(`updated_at = NOW()`);
    vals.push(req.params.id);
    vals.push(req.user.id);

    const { rows: [goal], rowCount } = await db.query(
      `UPDATE goals SET ${sets.join(', ')}
       WHERE id = $${idx} AND user_id = $${idx + 1}
       RETURNING *`,
      vals
    );
    if (!rowCount) return res.status(404).json({ error: 'Goal not found' });
    res.json(formatGoal(goal));
  } catch (err) {
    console.error('Update goal error:', err);
    res.status(500).json({ error: 'Failed to update goal' });
  }
});

// ─── DELETE /api/goals/:id ────────────────────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const { rowCount } = await db.query(
      'DELETE FROM goals WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );
    if (!rowCount) return res.status(404).json({ error: 'Goal not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('Delete goal error:', err);
    res.status(500).json({ error: 'Failed to delete goal' });
  }
});

function formatGoal(g) {
  return {
    id:     g.id,
    name:   g.name,
    icon:   g.icon,
    target: parseFloat(g.target),
    saved:  parseFloat(g.saved),
    createdAt: g.created_at,
  };
}

export default router;
