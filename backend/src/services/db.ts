import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DB_PATH || './data/antiplaq.db';
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL,
    plan TEXT DEFAULT 'free',
    checks_used INTEGER DEFAULT 0,
    checks_limit INTEGER DEFAULT 3,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    filename TEXT NOT NULL,
    original_name TEXT NOT NULL,
    file_size INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending',
    word_count INTEGER DEFAULT 0,
    char_count INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL UNIQUE,
    originality REAL DEFAULT 0,
    borrowing REAL DEFAULT 0,
    citation REAL DEFAULT 0,
    ai_probability REAL DEFAULT 0,
    has_suspicious_formatting INTEGER DEFAULT 0,
    sources TEXT DEFAULT '[]',
    highlighted_text TEXT DEFAULT '[]',
    stylometry_json TEXT DEFAULT NULL,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS corpus_documents (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    source TEXT NOT NULL,
    content TEXT NOT NULL,
    shingles TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS document_texts (
    document_id TEXT PRIMARY KEY,
    text_content TEXT NOT NULL,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS applied_patches (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    sequence INTEGER NOT NULL,
    applied_at TEXT DEFAULT (datetime('now'))
  );

  -- Migration 003: StrikePlagiarism-compatible metadata and scores
  CREATE TABLE IF NOT EXISTS document_metadata (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    title TEXT,
    authors_json TEXT DEFAULT '[]',
    organization TEXT,
    department TEXT,
    supervisor TEXT,
    doc_type TEXT DEFAULT 'other',
    languages TEXT DEFAULT '["ru"]',
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS check_scores (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL UNIQUE REFERENCES documents(id) ON DELETE CASCADE,
    kp1 REAL DEFAULT 0,
    ku REAL DEFAULT 100,
    kts REAL DEFAULT 0,
    ksts REAL DEFAULT 0,
    word_count INTEGER DEFAULT 0,
    char_count INTEGER DEFAULT 0,
    letter_substitution INTEGER DEFAULT 0,
    intervals INTEGER DEFAULT 0,
    microspaces INTEGER DEFAULT 0,
    white_chars INTEGER DEFAULT 0,
    smart_marks INTEGER DEFAULT 0,
    is_suspicious INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

export default db;
