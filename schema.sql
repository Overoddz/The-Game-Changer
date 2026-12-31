-- Additive tables; do not modify existing accounts, postcards, or admin tables.
CREATE TABLE IF NOT EXISTS video_templates (id TEXT PRIMARY KEY,title TEXT NOT NULL,category TEXT NOT NULL,object_key TEXT NOT NULL UNIQUE,mime TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS video_usage (member_id TEXT NOT NULL,year INTEGER NOT NULL,used INTEGER NOT NULL DEFAULT 0 CHECK(used>=0),PRIMARY KEY(member_id,year));
CREATE TABLE IF NOT EXISTS video_promotions (id TEXT PRIMARY KEY,member_id TEXT NOT NULL,remaining INTEGER NOT NULL CHECK(remaining>=0),expires_at TEXT);
