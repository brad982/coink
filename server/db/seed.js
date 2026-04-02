/**
 * Coink — Database Seed Script
 * Creates demo family with parent + child accounts matching the original mockups.
 *
 * Usage:  node db/seed.js
 *   (run from inside the server/ directory)
 */

import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync }  from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join }  from 'path';
import 'dotenv/config';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH   = process.env.SQLITE_PATH || join(__dirname, '../../coink.db');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// ── Minimal SQL helper ────────────────────────────────────────────────────────
// Converts $1,$2,… → ? for SQLite, returns rows array or undefined
function q(sql, ...params) {
  const converted = sql.replace(/\$\d+/g, '?').trim();
  const upper     = converted.toUpperCase();
  const stmt      = db.prepare(converted);

  if (upper.startsWith('SELECT') || upper.startsWith('WITH') || upper.includes(' RETURNING ')) {
    return (params.length ? stmt.all(...params) : stmt.all())
      .map(r => Object.assign({}, r));
  }
  return params.length ? stmt.run(...params) : stmt.run();
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function seed() {
  console.log('🌱 Running Coink seed…\n');

  // Apply schema (idempotent)
  const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
  db.exec(schema);
  console.log('✓ Schema applied');

  db.exec('BEGIN');
  try {
    // Wipe existing demo data (safe to re-run)
    q("DELETE FROM users WHERE email IN ($1, $2)", 'parent@coink.com', 'alex@coink.com');
    console.log('✓ Cleared existing demo users');

    // ── Family ──────────────────────────────────────────────────────────────
    const [family] = q(
      `INSERT INTO families (name, invite_code) VALUES ($1, $2)
       ON CONFLICT (invite_code) DO UPDATE SET name = excluded.name
       RETURNING *`,
      'Johnson Family', 'COINK123'
    );
    console.log(`✓ Family: ${family.name}  (invite code: ${family.invite_code})`);

    // ── Parent ───────────────────────────────────────────────────────────────
    const parentHash = await bcrypt.hash('parent123', 12);
    const [parent] = q(
      `INSERT INTO users (family_id, email, password_hash, role, name, avatar)
       VALUES ($1, $2, $3, 'parent', $4, '👩') RETURNING *`,
      family.id, 'parent@coink.com', parentHash, 'Sarah Johnson'
    );
    console.log(`✓ Parent: ${parent.name}  <${parent.email}>`);

    // ── Child ────────────────────────────────────────────────────────────────
    const childHash = await bcrypt.hash('alex123', 12);
    const [child] = q(
      `INSERT INTO users (family_id, email, password_hash, role, name, age, avatar)
       VALUES ($1, $2, $3, 'child', $4, $5, '🧒') RETURNING *`,
      family.id, 'alex@coink.com', childHash, 'Alex', 10
    );
    console.log(`✓ Child:  ${child.name}  <${child.email}>`);

    // ── Child account ────────────────────────────────────────────────────────
    const [account] = q(
      `INSERT INTO accounts (user_id, balance) VALUES ($1, $2) RETURNING *`,
      child.id, 47.25
    );
    console.log(`✓ Account: £${account.balance} (id: ${account.id})`);

    // ── Transactions ─────────────────────────────────────────────────────────
    const now = new Date();
    const txs = [
      { type: 'topup',   amount:  20.00, label: 'Parent Top-up',   icon: '💝', daysAgo: 2 },
      { type: 'deposit', amount:  10.00, label: 'Birthday Money',   icon: '🎂', daysAgo: 1 },
      { type: 'deposit', amount: -25.00, label: 'Goal: Robux',      icon: '🎮', daysAgo: 1 },
      { type: 'chore',   amount:   1.50, label: 'Chore: Dishes',    icon: '🍽', daysAgo: 1 },
      { type: 'chore',   amount:   0.50, label: 'Chore: Feed Dog',  icon: '🐶', daysAgo: 0 },
      { type: 'deposit', amount:   5.00, label: 'Coink Bank Tap',   icon: '🐷', daysAgo: 0 },
    ];
    let runningBalance = 47.25;
    for (const tx of txs) {
      const ts = new Date(now);
      ts.setDate(ts.getDate() - tx.daysAgo);
      const type = ['deposit','withdrawal','chore','topup','goal'].includes(tx.type)
        ? tx.type : 'deposit';
      q(
        `INSERT INTO transactions (account_id, type, amount, label, icon, balance_after, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        account.id, type, tx.amount, tx.label, tx.icon, runningBalance, ts.toISOString()
      );
    }
    console.log(`✓ ${txs.length} transactions inserted`);

    // ── Chores ───────────────────────────────────────────────────────────────
    const chores = [
      { name: 'Make my bed',         icon: '🛏', reward: 1.00, status: 'pending',  streak: 5  },
      { name: 'Wash the dishes',     icon: '🍽', reward: 1.50, status: 'approved', streak: 3  },
      { name: 'Tidy bedroom',        icon: '🧹', reward: 2.00, status: 'pending',  streak: 0  },
      { name: 'Feed the dog',        icon: '🐶', reward: 0.50, status: 'approved', streak: 12 },
      { name: 'Help with groceries', icon: '🛒', reward: 3.00, status: 'pending',  streak: 2  },
    ];
    for (const c of chores) {
      q(
        `INSERT INTO chores (family_id, child_user_id, name, icon, reward, status, streak)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        family.id, child.id, c.name, c.icon, c.reward, c.status, c.streak
      );
    }
    console.log(`✓ ${chores.length} chores inserted`);

    // ── Goals ────────────────────────────────────────────────────────────────
    const goals = [
      { name: 'New LEGO Set', icon: '🧱', target: 50.00, saved: 32.00 },
      { name: 'Roblox Robux', icon: '🎮', target: 25.00, saved: 25.00 },
      { name: 'Bike Helmet',  icon: '🚴', target: 40.00, saved:  8.00 },
    ];
    for (const g of goals) {
      q(
        `INSERT INTO goals (account_id, user_id, name, icon, target, saved)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        account.id, child.id, g.name, g.icon, g.target, g.saved
      );
    }
    console.log(`✓ ${goals.length} goals inserted`);

    db.exec('COMMIT');

    console.log('\n🎉 Seed complete!\n');
    console.log('  Demo accounts:');
    console.log('  ┌──────────────────────┬─────────────┬────────┐');
    console.log('  │ Email                │ Password    │ Role   │');
    console.log('  ├──────────────────────┼─────────────┼────────┤');
    console.log('  │ parent@coink.com     │ parent123   │ parent │');
    console.log('  │ alex@coink.com       │ alex123     │ child  │');
    console.log('  └──────────────────────┴─────────────┴────────┘\n');
  } catch (err) {
    db.exec('ROLLBACK');
    console.error('❌ Seed failed:', err.message);
    console.error(err);
    process.exit(1);
  } finally {
    db.close();
  }
}

seed();
