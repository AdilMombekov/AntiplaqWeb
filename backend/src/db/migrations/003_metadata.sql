-- Migration 003: document_metadata and check_scores tables
-- StrikePlagiarism-compatible schema

CREATE TABLE IF NOT EXISTS document_metadata (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  title TEXT,
  authors_json TEXT DEFAULT '[]',    -- JSON: [{name, customId}]
  organization TEXT,
  department TEXT,
  supervisor TEXT,
  doc_type TEXT DEFAULT 'other',     -- 'dissertation' | 'article' | 'coursework' | 'other'
  languages TEXT DEFAULT '["ru"]',   -- JSON: ['ru', 'en', 'kk']
  created_at DATETIME DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS check_scores (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL UNIQUE REFERENCES documents(id) ON DELETE CASCADE,
  kp1 REAL DEFAULT 0,
  ku REAL DEFAULT 100,
  kts REAL DEFAULT 0,               -- КЦ — Коэффициент Цитирования
  ksts REAL DEFAULT 0,              -- КСЦ — Коэффициент Совпадений с Законодательством
  word_count INTEGER DEFAULT 0,
  char_count INTEGER DEFAULT 0,
  letter_substitution INTEGER DEFAULT 0,
  intervals INTEGER DEFAULT 0,
  microspaces INTEGER DEFAULT 0,
  white_chars INTEGER DEFAULT 0,
  smart_marks INTEGER DEFAULT 0,
  is_suspicious INTEGER DEFAULT 0,  -- BOOLEAN (0/1)
  created_at DATETIME DEFAULT (datetime('now'))
);
