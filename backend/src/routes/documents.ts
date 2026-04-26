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
// Body fields (multipart): file, title?, authors? (JSON array), organization?,
//   department?, supervisorName?, docType?, languages? (JSON array)
router.post('/upload', authMiddleware, upload.single('file'), async (req: AuthRequest, res: Response) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Файл не предоставлен' });
  }

  const documentId = uuidv4();
  const filePath = req.file.path;

  try {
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

    // Parse metadata from body
    const metaTitle        = req.body?.title || req.file.originalname;
    const metaAuthors      = safeJsonParse(req.body?.authors, []);
    const metaOrganization = req.body?.organization || '';
    const metaDepartment   = req.body?.department || '';
    const metaSupervisor   = req.body?.supervisorName || '';
    const metaDocType      = req.body?.docType || 'other';
    const metaLanguages    = safeJsonParse(req.body?.languages, ['ru']);

    db.prepare(`
      INSERT INTO documents (id, user_id, filename, original_name, file_size, status)
      VALUES (?, ?, ?, ?, ?, 'processing')
    `).run(documentId, req.userId, req.file.filename, req.file.originalname, req.file.size);

    // Save metadata
    const metaId = uuidv4();
    db.prepare(`
      INSERT INTO document_metadata
        (id, document_id, title, authors_json, organization, department, supervisor, doc_type, languages)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      metaId, documentId,
      metaTitle,
      JSON.stringify(metaAuthors),
      metaOrganization,
      metaDepartment,
      metaSupervisor,
      metaDocType,
      JSON.stringify(metaLanguages)
    );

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

    db.prepare(`
      INSERT OR REPLACE INTO corpus_documents (id, title, source, content, shingles)
      VALUES (?, ?, ?, ?, ?)
    `).run(documentId, req.file.originalname, 'user_upload', text, '');

    db.prepare(`
      INSERT OR REPLACE INTO document_texts (document_id, text_content) VALUES (?, ?)
    `).run(documentId, text);

    db.prepare(`
      UPDATE documents SET word_count = ?, char_count = ? WHERE id = ?
    `).run(wordCount, charCount, documentId);

    // Read DOCX buffer for white-char detection if applicable
    const isDocx = path.extname(req.file.originalname).toLowerCase() === '.docx';
    const docxBuffer = isDocx ? fs.readFileSync(filePath) : undefined;

    // Run plagiarism check with new scoring engine
    const result = await checkPlagiarism(text, documentId, docxBuffer);

    // Save legacy report (for backward compat)
    const reportId = uuidv4();
    db.prepare(`
      INSERT INTO reports
        (id, document_id, originality, borrowing, citation, ai_probability,
         has_suspicious_formatting, sources, highlighted_text)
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

    // Save StrikePlagiarism scores
    const scoresId = uuidv4();
    db.prepare(`
      INSERT OR REPLACE INTO check_scores
        (id, document_id, kp1, ku, kts, ksts, word_count, char_count,
         letter_substitution, intervals, microspaces, white_chars, smart_marks, is_suspicious)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      scoresId, documentId,
      result.scores.kp1,
      result.scores.ku,
      result.scores.kts,
      result.scores.ksts,
      result.scores.wordCount,
      result.scores.charCount,
      result.fraud.letterSubstitution,
      result.fraud.intervals,
      result.fraud.microspaces,
      result.fraud.whiteChars,
      result.fraud.smartMarks,
      result.fraud.isSuspicious ? 1 : 0
    );

    db.prepare("UPDATE documents SET status = 'completed' WHERE id = ?").run(documentId);
    db.prepare('UPDATE users SET checks_used = checks_used + 1 WHERE id = ?').run(req.userId);

    res.status(201).json({
      documentId,
      reportId,
      scores: result.scores,
      fraud: result.fraud,
      // Legacy
      originality: result.originality,
      borrowing: result.borrowing,
      citation: result.citation,
      status: 'completed'
    });
  } catch (err: any) {
    console.error('Upload error:', err);
    try {
      db.prepare("UPDATE documents SET status = 'error' WHERE id = ?").run(documentId);
    } catch {}
    res.status(500).json({ error: 'Ошибка обработки файла: ' + err.message });
  }
});

function safeJsonParse(val: any, fallback: any) {
  if (!val) return fallback;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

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
