import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';

export async function parseFile(filePath: string, mimeType: string): Promise<string> {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === '.txt' || mimeType === 'text/plain') {
    return parseTxt(filePath);
  } else if (ext === '.docx' || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return parseDocx(filePath);
  } else if (ext === '.pdf' || mimeType === 'application/pdf') {
    return parsePdf(filePath);
  } else if (ext === '.rtf' || mimeType === 'application/rtf') {
    return parseRtf(filePath);
  } else {
    // Try to read as text
    return parseTxt(filePath);
  }
}

async function parseTxt(filePath: string): Promise<string> {
  const content = fs.readFileSync(filePath, 'utf-8');
  return cleanText(content);
}

async function parseDocx(filePath: string): Promise<string> {
  const result = await mammoth.extractRawText({ path: filePath });
  return cleanText(result.value);
}

async function parsePdf(filePath: string): Promise<string> {
  const dataBuffer = fs.readFileSync(filePath);
  try {
    // Dynamic require avoids pdf-parse's test-file side-effect on module load
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const pdfParse = require('pdf-parse');
    const data = await pdfParse(dataBuffer);
    const text = cleanText(data.text);
    if (!text || text.trim().length < 10) {
      throw new Error('PDF не содержит извлекаемого текста. Возможно, это сканированный документ — попробуйте DOCX или TXT.');
    }
    return text;
  } catch (err: any) {
    const msg: string = err?.message || String(err);
    if (msg.includes('не содержит')) throw err;
    throw new Error(`Не удалось прочитать PDF: ${msg}. Попробуйте сохранить файл в формате DOCX или TXT.`);
  }
}

async function parseRtf(filePath: string): Promise<string> {
  // Basic RTF stripping - remove RTF control words and formatting
  const content = fs.readFileSync(filePath, 'latin1');

  // Remove RTF header and control sequences
  let text = content
    .replace(/\{\\rtf[^}]*\}/g, '')
    .replace(/\\[a-z]+[-]?[0-9]* ?/g, ' ')
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\\/g, ' ')
    .replace(/[{}]/g, ' ');

  return cleanText(text);
}

function cleanText(text: string): string {
  return text
    // Normalize line endings
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Remove multiple blank lines
    .replace(/\n{3,}/g, '\n\n')
    // Remove excessive spaces
    .replace(/[ \t]{2,}/g, ' ')
    // Trim
    .trim();
}

export function getWordCount(text: string): number {
  return text.split(/\s+/).filter(w => w.length > 0).length;
}

export function getCharCount(text: string): number {
  return text.replace(/\s/g, '').length;
}
