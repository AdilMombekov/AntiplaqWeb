import { Router, Response } from 'express';
import db from '../services/db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/reports/:documentId
router.get('/:documentId', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    // Verify document belongs to user
    const document = db.prepare(`
      SELECT d.id, d.original_name, d.file_size, d.status, d.word_count, d.char_count, d.created_at
      FROM documents d
      WHERE d.id = ? AND d.user_id = ?
    `).get(req.params.documentId, req.userId) as any;

    if (!document) {
      return res.status(404).json({ error: 'Документ не найден' });
    }

    const report = db.prepare(`
      SELECT id, document_id, originality, borrowing, citation, ai_probability,
             has_suspicious_formatting, sources, highlighted_text, created_at
      FROM reports
      WHERE document_id = ?
    `).get(req.params.documentId) as any;

    if (!report) {
      return res.status(404).json({ error: 'Отчёт не найден' });
    }

    // Parse JSON fields
    let sources = [];
    let highlightedText = [];

    try {
      sources = JSON.parse(report.sources || '[]');
    } catch (e) {}

    try {
      highlightedText = JSON.parse(report.highlighted_text || '[]');
    } catch (e) {}

    res.json({
      report: {
        id: report.id,
        documentId: report.document_id,
        originality: report.originality,
        borrowing: report.borrowing,
        citation: report.citation,
        aiProbability: report.ai_probability,
        hasSuspiciousFormatting: report.has_suspicious_formatting === 1,
        sources,
        highlightedText,
        createdAt: report.created_at
      },
      document: {
        id: document.id,
        originalName: document.original_name,
        fileSize: document.file_size,
        wordCount: document.word_count,
        charCount: document.char_count,
        createdAt: document.created_at
      }
    });
  } catch (err: any) {
    console.error('Get report error:', err);
    res.status(500).json({ error: 'Ошибка получения отчёта' });
  }
});

export default router;
