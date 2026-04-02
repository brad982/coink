/**
 * Auto-seeds demo data on startup if the database is empty.
 * Safe to call every time the server starts.
 */

import bcrypt from 'bcryptjs';
import db from './index.js';

export async function autoSeed() {
  const { rows } = await db.query('SELECT COUNT(*) as count FROM users');
  if (rows[0].count > 0) return; // already has data

  console.log('🌱 Seeding demo data…');

  const client = await db.getClient();
  try {
    await client.query('BEGIN');

    // Family
    const { rows: [family] } = await client.query(
      `INSERT INTO families (name, invite_code) VALUES (?,?)
       ON CONFLICT (invite_code) DO UPDATE SET name = excluded.name
       RETURNING *`,
      ['Johnson Family', 'COINK123']
    );

    // Parent
    const parentHash = await bcrypt.hash('parent123', 12);
    const { rows: [parent] } = await client.query(
      `INSERT INTO users (family_id, email, password_hash, role, name, avatar)
       VALUES (?,?,?,'parent',?,'👩') RETURNING *`,
      [family.id, 'parent@coink.com', parentHash, 'Sarah Johnson']
    );

    // Child
    const childHash = await bcrypt.hash('alex123', 12);
    const { rows: [child] } = await client.query(
      `INSERT INTO users (family_id, email, password_hash, role, name, age, avatar)
       VALUES (?,?,?,'child',?,10,'🧒') RETURNING *`,
      [family.id, 'alex@coink.com', childHash, 'Alex']
    );

    // Account
    const { rows: [account] } = await client.query(
      `INSERT INTO accounts (user_id, balance) VALUES (?,?) RETURNING *`,
      [child.id, 47.25]
    );

    // Transactions
    const now = new Date();
    const txs = [
      { type: 'topup',   amount:  20.00, label: 'Parent Top-up',  icon: '💝', daysAgo: 2 },
      { type: 'deposit', amount:  10.00, label: 'Birthday Money',  icon: '🎂', daysAgo: 1 },
      { type: 'deposit', amount: -25.00, label: 'Goal: Robux',     icon: '🎮', daysAgo: 1 },
      { type: 'chore',   amount:   1.50, label: 'Chore: Dishes',   icon: '🍽', daysAgo: 1 },
      { type: 'chore',   amount:   0.50, label: 'Chore: Feed Dog', icon: '🐶', daysAgo: 0 },
      { type: 'deposit', amount:   5.00, label: 'Coink Bank Tap',  icon: '🐷', daysAgo: 0 },
    ];
    let runningBalance = 47.25;
    for (const tx of txs) {
      const ts = new Date(now);
      ts.setDate(ts.getDate() - tx.daysAgo);
      await client.query(
        `INSERT INTO transactions (account_id, type, amount, label, icon, balance_after, created_at)
         VALUES (?,?,?,?,?,?,?)`,
        [account.id, tx.type, tx.amount, tx.label, tx.icon, runningBalance, ts.toISOString()]
      );
      runningBalance += tx.amount;
    }

    // Chores
    const chores = [
      { name: 'Make my bed',         icon: '🛏', reward: 1.00, status: 'pending',  streak: 5  },
      { name: 'Wash the dishes',     icon: '🍽', reward: 1.50, status: 'approved', streak: 3  },
      { name: 'Tidy bedroom',        icon: '🧹', reward: 2.00, status: 'pending',  streak: 0  },
      { name: 'Feed the dog',        icon: '🐶', reward: 0.50, status: 'approved', streak: 12 },
      { name: 'Help with groceries', icon: '🛒', reward: 3.00, status: 'pending',  streak: 2  },
    ];
    for (const c of chores) {
      await client.query(
        `INSERT INTO chores (family_id, child_user_id, name, icon, reward, status, streak)
         VALUES (?,?,?,?,?,?,?)`,
        [family.id, child.id, c.name, c.icon, c.reward, c.status, c.streak]
      );
    }

    // Goals
    const goals = [
      { name: 'New LEGO Set', icon: '🧱', target: 50.00, saved: 32.00 },
      { name: 'Roblox Robux', icon: '🎮', target: 25.00, saved: 25.00 },
      { name: 'Bike Helmet',  icon: '🚴', target: 40.00, saved:  8.00 },
    ];
    for (const g of goals) {
      await client.query(
        `INSERT INTO goals (account_id, user_id, name, icon, target, saved)
         VALUES (?,?,?,?,?,?)`,
        [account.id, child.id, g.name, g.icon, g.target, g.saved]
      );
    }

    await client.query('COMMIT');
    console.log('✓ Demo data seeded (parent@coink.com / alex@coink.com)');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ Auto-seed failed:', err.message);
  } finally {
    client.release();
  }
}
