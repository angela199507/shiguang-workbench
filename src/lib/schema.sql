-- 拾光工作台 · SQLite Schema
-- 金额统一以「分」存储（integer），展示时再格式化，禁止浮点运算。

CREATE TABLE IF NOT EXISTS spaces (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL DEFAULT '我们的拾光',
  invite_code TEXT    NOT NULL UNIQUE,
  created_at  TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  space_id     INTEGER NOT NULL REFERENCES spaces(id),
  nickname     TEXT    NOT NULL,
  avatar_color TEXT    NOT NULL DEFAULT '#F5C85B',
  created_at   TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_users_space ON users(space_id);

CREATE TABLE IF NOT EXISTS records (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  space_id     INTEGER NOT NULL REFERENCES spaces(id),
  user_id      INTEGER NOT NULL REFERENCES users(id),
  module       TEXT    NOT NULL CHECK (module IN ('home','todo','ledger','fitness','cycle','memo','mood','checkin')),
  title        TEXT    NOT NULL DEFAULT '',
  content      TEXT    NOT NULL DEFAULT '',
  occurred_at  TEXT    NOT NULL,
  time         TEXT,
  amount       INTEGER NOT NULL DEFAULT 0,
  status       TEXT    NOT NULL DEFAULT 'active',
  visibility   TEXT    NOT NULL DEFAULT 'shared' CHECK (visibility IN ('private','shared')),
  meta         TEXT    NOT NULL DEFAULT '{}',
  created_at   TEXT    NOT NULL,
  updated_at   TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_records_module ON records(space_id, module, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_records_user    ON records(user_id);
CREATE INDEX IF NOT EXISTS idx_records_occurred ON records(occurred_at DESC);

CREATE TABLE IF NOT EXISTS checkin_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  space_id     INTEGER NOT NULL REFERENCES spaces(id),
  user_id      INTEGER NOT NULL REFERENCES users(id),
  name         TEXT    NOT NULL,
  icon_action  TEXT    NOT NULL DEFAULT 'checkin',
  active       INTEGER NOT NULL DEFAULT 1,
  created_at   TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_checkin_items_space ON checkin_items(space_id);

CREATE TABLE IF NOT EXISTS reminder_settings (
  user_id     INTEGER PRIMARY KEY REFERENCES users(id),
  config      TEXT    NOT NULL DEFAULT '{}',
  updated_at  TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS hugs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  space_id      INTEGER NOT NULL REFERENCES spaces(id),
  from_user_id  INTEGER NOT NULL REFERENCES users(id),
  to_user_id    INTEGER NOT NULL REFERENCES users(id),
  created_at    TEXT    NOT NULL
);
