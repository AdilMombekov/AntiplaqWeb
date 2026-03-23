import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';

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
  const data = await pdfParse(dataBuffer);
  return cleanText(data.text);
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
