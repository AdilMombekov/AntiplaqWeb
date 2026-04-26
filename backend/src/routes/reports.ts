import { Router, Response } from 'express';
import db from '../services/db';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { generateReport, ReportData } from '../services/reportPdf';

const router = Router();

// GET /api/reports/:documentId
// Returns full StrikePlagiarism-compatible report JSON
router.get('/:documentId', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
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

    // Fetch StrikePlagiarism scores
    const scores = db.prepare(`
      SELECT kp1, ku, kts, ksts, word_count, char_count,
             letter_substitution, intervals, microspaces, white_chars, smart_marks, is_suspicious
      FROM check_scores
      WHERE document_id = ?
    `).get(req.params.documentId) as any;

    // Fetch document metadata
    const meta = db.prepare(`
      SELECT title, authors_json, organization, department, supervisor, doc_type, languages, created_at
      FROM document_metadata
      WHERE document_id = ?
    `).get(req.params.documentId) as any;

    let sources = [];
    let highlightedText = [];
    try { sources = JSON.parse(report.sources || '[]'); } catch {}
    try { highlightedText = JSON.parse(report.highlighted_text || '[]'); } catch {}

    let authors = [];
    let languages = ['ru'];
    if (meta) {
      try { authors = JSON.parse(meta.authors_json || '[]'); } catch {}
      try { languages = JSON.parse(meta.languages || '["ru"]'); } catch {}
    }

    res.json({
      // Block 1 — Metadata
      metadata: {
        title:        meta?.title || document.original_name,
        authors,
        organization: meta?.organization || '',
        department:   meta?.department   || '',
        supervisor:   meta?.supervisor   || '',
        docType:      meta?.doc_type     || 'other',
        languages,
        documentId:   document.id,
        reportDate:   report.created_at,
      },

      // Block 2 — Scores (KP1, KU, KЦ, KСЦ)
      scores: scores
        ? {
            kp1:       scores.kp1,
            ku:        scores.ku,
            kts:       scores.kts,
            ksts:      scores.ksts,
            wordCount: scores.word_count,
            charCount: scores.char_count,
          }
        : {
            kp1:       parseFloat((100 - report.originality).toFixed(2)),
            ku:        report.originality,
            kts:       report.citation,
            ksts:      0,
            wordCount: document.word_count,
            charCount: document.char_count,
          },

      // Block 3 — Fraud / Anti-cheat (Тревога)
      fraud: scores
        ? {
            letterSubstitution: scores.letter_substitution,
            intervals:          scores.intervals,
            microspaces:        scores.microspaces,
            whiteChars:         scores.white_chars,
            smartMarks:         scores.smart_marks,
            isSuspicious:       scores.is_suspicious === 1,
          }
        : {
            letterSubstitution: 0,
            intervals:          0,
            microspaces:        0,
            whiteChars:         0,
            smartMarks:         0,
            isSuspicious:       report.has_suspicious_formatting === 1,
          },

      // Stylometry analysis
      stylometry: (() => {
        try {
          return report.stylometry_json ? JSON.parse(report.stylometry_json) : null;
        } catch { return null; }
      })(),

      // Block 4 — Sources table
      sources,

      // Block 5 — Highlighted text for report viewer
      highlightedText,

      // Excluded fragments
      excludedFragments: [],

      document: {
        id:           document.id,
        originalName: document.original_name,
        fileSize:     document.file_size,
        status:       document.status,
        createdAt:    document.created_at,
      },

      // Legacy fields for backward compat
      report: {
        id:                      report.id,
        documentId:              report.document_id,
        originality:             report.originality,
        borrowing:               report.borrowing,
        citation:                report.citation,
        aiProbability:           report.ai_probability,
        hasSuspiciousFormatting: report.has_suspicious_formatting === 1,
        createdAt:               report.created_at,
      },
    });
  } catch (err: any) {
    console.error('Get report error:', err);
    res.status(500).json({ error: 'Ошибка получения отчёта' });
  }
});

// GET /api/reports/:documentId/pdf
// Generates and streams a StrikePlagiarism-style PDF report
router.get('/:documentId/pdf', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const document = db.prepare(`
      SELECT d.id, d.original_name, d.file_size, d.status, d.word_count, d.char_count, d.created_at
      FROM documents d WHERE d.id = ? AND d.user_id = ?
    `).get(req.params.documentId, req.userId) as any;

    if (!document) return res.status(404).json({ error: 'Документ не найден' });

    const report = db.prepare(`
      SELECT id, document_id, originality, borrowing, citation, ai_probability,
             has_suspicious_formatting, sources, highlighted_text, created_at
      FROM reports WHERE document_id = ?
    `).get(req.params.documentId) as any;

    if (!report) return res.status(404).json({ error: 'Отчёт не найден' });

    const scores = db.prepare(`
      SELECT kp1, ku, kts, ksts, word_count, char_count,
             letter_substitution, intervals, microspaces, white_chars, smart_marks, is_suspicious
      FROM check_scores WHERE document_id = ?
    `).get(req.params.documentId) as any;

    const meta = db.prepare(`
      SELECT title, authors_json, organization, department, supervisor, doc_type, languages, created_at
      FROM document_metadata WHERE document_id = ?
    `).get(req.params.documentId) as any;

    let sources = [];
    let highlightedText = [];
    try { sources = JSON.parse(report.sources || '[]'); } catch {}
    try { highlightedText = JSON.parse(report.highlighted_text || '[]'); } catch {}

    let authors = [];
    try { authors = JSON.parse(meta?.authors_json || '[]'); } catch {}

    const reportData: ReportData = {
      metadata: {
        title:        meta?.title || document.original_name,
        authors,
        organization: meta?.organization || '',
        department:   meta?.department   || '',
        supervisor:   meta?.supervisor   || '',
        docType:      meta?.doc_type     || 'other',
        documentId:   document.id,
        reportDate:   report.created_at,
      },
      scores: scores
        ? { kp1: scores.kp1, ku: scores.ku, kts: scores.kts, ksts: scores.ksts,
            wordCount: scores.word_count, charCount: scores.char_count }
        : { kp1: 0, ku: report.originality, kts: report.citation, ksts: 0,
            wordCount: document.word_count, charCount: document.char_count },
      fraud: scores
        ? { letterSubstitution: scores.letter_substitution, intervals: scores.intervals,
            microspaces: scores.microspaces, whiteChars: scores.white_chars,
            smartMarks: scores.smart_marks, isSuspicious: scores.is_suspicious === 1 }
        : { letterSubstitution: 0, intervals: 0, microspaces: 0, whiteChars: 0,
            smartMarks: 0, isSuspicious: report.has_suspicious_formatting === 1 },
      sources,
      highlightedText,
      excludedFragments: [],
    };

    const pdfBuffer = await generateReport(reportData);

    const dateStr = new Date().toISOString().slice(0, 10);
    const safeId  = document.id.slice(0, 8);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition',
      `attachment; filename="report_${safeId}_${dateStr}.pdf"`);
    res.setHeader('Content-Length', pdfBuffer.length);
    res.send(pdfBuffer);
  } catch (err: any) {
    console.error('PDF generation error:', err);
    res.status(500).json({ error: 'Ошибка генерации PDF: ' + err.message });
  }
});

export default router;
