-- Coink Banking App — SQLite Schema
-- Applied automatically on server start via db/index.js

-- UUID v4 helper (reused via DEFAULT clause)
-- lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||
-- substr(lower(hex(randomblob(2))),2)||'-'||
-- substr('89ab',abs(random())%4+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||
-- lower(hex(randomblob(6)))

-- ─────────────────────────────────────────────
--  FAMILIES
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS families (
  id          TEXT NOT NULL PRIMARY KEY
                DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random())%4+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  name        TEXT NOT NULL,
  invite_code TEXT NOT NULL UNIQUE,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─────────────────────────────────────────────
--  USERS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            TEXT NOT NULL PRIMARY KEY
                  DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random())%4+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  family_id     TEXT REFERENCES families(id) ON DELETE SET NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('parent', 'child')),
  name          TEXT NOT NULL,
  age           INTEGER,
  avatar        TEXT NOT NULL DEFAULT '🧒',
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─────────────────────────────────────────────
--  ACCOUNTS  (one per child)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS accounts (
  id         TEXT NOT NULL PRIMARY KEY
               DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random())%4+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  user_id    TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  balance    REAL NOT NULL DEFAULT 0.00 CHECK (balance >= 0),
  currency   TEXT NOT NULL DEFAULT 'GBP',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─────────────────────────────────────────────
--  TRANSACTIONS  (append-only ledger)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id            TEXT NOT NULL PRIMARY KEY
                  DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random())%4+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  account_id    TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('deposit','withdrawal','chore','topup','goal')),
  amount        REAL NOT NULL,
  label         TEXT NOT NULL DEFAULT '',
  icon          TEXT NOT NULL DEFAULT '💰',
  balance_after REAL NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─────────────────────────────────────────────
--  CHORES
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chores (
  id            TEXT NOT NULL PRIMARY KEY
                  DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random())%4+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  family_id     TEXT NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  child_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  icon          TEXT NOT NULL DEFAULT '✅',
  reward        REAL NOT NULL DEFAULT 1.00 CHECK (reward > 0),
  status        TEXT NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','completed','approved','rejected')),
  streak        INTEGER NOT NULL DEFAULT 0,
  completed_at  TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─────────────────────────────────────────────
--  GOALS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS goals (
  id         TEXT NOT NULL PRIMARY KEY
               DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random())%4+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  account_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  icon       TEXT NOT NULL DEFAULT '🎯',
  target     REAL NOT NULL CHECK (target > 0),
  saved      REAL NOT NULL DEFAULT 0.00 CHECK (saved >= 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─────────────────────────────────────────────
--  REFRESH TOKENS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         TEXT NOT NULL PRIMARY KEY
               DEFAULT (lower(hex(randomblob(4)))||'-'||lower(hex(randomblob(2)))||'-4'||substr(lower(hex(randomblob(2))),2)||'-'||substr('89ab',abs(random())%4+1,1)||substr(lower(hex(randomblob(2))),2)||'-'||lower(hex(randomblob(6)))),
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at INTEGER NOT NULL,   -- Unix epoch seconds (for reliable comparison)
  revoked    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─────────────────────────────────────────────
--  INDEXES
-- ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_email         ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_family_id     ON users(family_id);
CREATE INDEX IF NOT EXISTS idx_accounts_user_id    ON accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_txs_account_id      ON transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_txs_created_at      ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_chores_family_id    ON chores(family_id);
CREATE INDEX IF NOT EXISTS idx_chores_child_id     ON chores(child_user_id);
CREATE INDEX IF NOT EXISTS idx_goals_user_id       ON goals(user_id);
CREATE INDEX IF NOT EXISTS idx_rt_user_id          ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_rt_token_hash       ON refresh_tokens(token_hash);
