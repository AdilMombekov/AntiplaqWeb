import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import db from '../services/db';
import { parseFile, getWordCount, getCharCount } from '../services/fileParser';
import { checkPlagiarism } from '../services/plagiarism';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

const UPLOADS_DIR = process.env.UPLOADS_PATH || './uploads';
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = [
      'text/plain',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'application/rtf',
      'text/rtf'
    ];
    const allowedExts = ['.txt', '.pdf', '.docx', '.doc', '.rtf'];
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowed.includes(file.mimetype) || allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Неподдерживаемый формат файла. Используйте TXT, PDF, DOCX или RTF.'));
    }
  }
});

// POST /api/documents/upload
router.post('/upload', authMiddleware, upload.single('file'), async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Файл не предоставлен' });
  }

  const documentId = uuidv4();
  const filePath = req.file.path;

  try {
    // Check user's check limit
    const user = db.prepare('SELECT plan, checks_used, checks_limit FROM users WHERE id = ?').get(req.userId) as any;
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    if (user.plan === 'free' && user.checks_used >= user.checks_limit) {
      fs.unlinkSync(filePath);
      return res.status(403).json({
        error: 'Превышен лимит проверок для бесплатного тарифа',
        upgradeRequired: true
      });
    }

    // Create document record
    db.prepare(`
      INSERT INTO documents (id, user_id, filename, original_name, file_size, status)
      VALUES (?, ?, ?, ?, ?, 'processing')
    `).run(documentId, req.userId, req.file.filename, req.file.originalname, req.file.size);

    // Parse file text
    let text: string;
    try {
      text = await parseFile(filePath, req.file.mimetype);
    } catch (parseErr: any) {
      db.prepare("UPDATE documents SET status = 'error' WHERE id = ?").run(documentId);
      return res.status(422).json({ error: `Ошибка разбора файла: ${parseErr.message}` });
    }

    if (!text || text.trim().length < 20) {
      db.prepare("UPDATE documents SET status = 'error' WHERE id = ?").run(documentId);
      return res.status(422).json({ error: 'Файл пустой или содержит слишком мало текста' });
    }

    const wordCount = getWordCount(text);
    const charCount = getCharCount(text);

    // Save document text for future corpus comparisons
    db.prepare(`
      INSERT OR REPLACE INTO corpus_documents (id, title, source, content, shingles)
      VALUES (?, ?, ?, ?, ?)
    `).run(documentId, req.file.originalname, 'user_upload', text, '');

    // We also need a document_texts table - create it if needed
    db.exec(`
      CREATE TABLE IF NOT EXISTS document_texts (
        document_id TEXT PRIMARY KEY,
        text_content TEXT NOT NULL,
        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
      )
    `);

    db.prepare(`
      INSERT OR REPLACE INTO document_texts (document_id, text_content) VALUES (?, ?)
    `).run(documentId, text);

    // Update word/char counts
    db.prepare(`
      UPDATE documents SET word_count = ?, char_count = ? WHERE id = ?
    `).run(wordCount, charCount, documentId);

    // Run plagiarism check
    const result = await checkPlagiarism(text, documentId);

    // Save report
    const reportId = uuidv4();
    db.prepare(`
      INSERT INTO reports (id, document_id, originality, borrowing, citation, ai_probability, has_suspicious_formatting, sources, highlighted_text)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      reportId,
      documentId,
      result.originality,
      result.borrowing,
      result.citation,
      result.aiProbability,
      result.hasSuspiciousFormatting ? 1 : 0,
      JSON.stringify(result.sources),
      JSON.stringify(result.highlightedText)
    );

    // Update document status and increment user's check counter
    db.prepare("UPDATE documents SET status = 'completed' WHERE id = ?").run(documentId);
    db.prepare('UPDATE users SET checks_used = checks_used + 1 WHERE id = ?').run(req.userId);

    res.status(201).json({
      documentId,
      reportId,
      originality: result.originality,
      borrowing: result.borrowing,
      citation: result.citation,
      status: 'completed'
    });
  } catch (err: any) {
    console.error('Upload error:', err);

    try {
      db.prepare("UPDATE documents SET status = 'error' WHERE id = ?").run(documentId);
    } catch (dbErr) {}

    res.status(500).json({ error: 'Ошибка обработки файла: ' + err.message });
  }
});

// GET /api/documents
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const documents = db.prepare(`
      SELECT d.id, d.original_name, d.file_size, d.status, d.word_count, d.char_count, d.created_at,
             r.originality, r.borrowing, r.citation, r.id as report_id
      FROM documents d
      LEFT JOIN reports r ON r.document_id = d.id
      WHERE d.user_id = ?
      ORDER BY d.created_at DESC
    `).all(req.userId);

    res.json({ documents });
  } catch (err: any) {
    console.error('List documents error:', err);
    res.status(500).json({ error: 'Ошибка получения списка документов' });
  }
});

// GET /api/documents/:id
router.get('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const document = db.prepare(`
      SELECT d.id, d.original_name, d.file_size, d.status, d.word_count, d.char_count, d.created_at,
             r.id as report_id, r.originality, r.borrowing, r.citation
      FROM documents d
      LEFT JOIN reports r ON r.document_id = d.id
      WHERE d.id = ? AND d.user_id = ?
    `).get(req.params.id, req.userId);

    if (!document) {
      return res.status(404).json({ error: 'Документ не найден' });
    }

    res.json({ document });
  } catch (err: any) {
    console.error('Get document error:', err);
    res.status(500).json({ error: 'Ошибка получения документа' });
  }
});

// DELETE /api/documents/:id
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const document = db.prepare('SELECT id, filename FROM documents WHERE id = ? AND user_id = ?')
      .get(req.params.id, req.userId) as any;

    if (!document) {
      return res.status(404).json({ error: 'Документ не найден' });
    }

    // Delete file from disk
    const filePath = path.join(UPLOADS_DIR, document.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    // Delete from DB (cascades to reports and document_texts)
    db.prepare('DELETE FROM documents WHERE id = ?').run(document.id);

    res.json({ success: true });
  } catch (err: any) {
    console.error('Delete document error:', err);
    res.status(500).json({ error: 'Ошибка удаления документа' });
  }
});

export default router;
