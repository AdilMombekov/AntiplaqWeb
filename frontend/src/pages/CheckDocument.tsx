import React, { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Upload, FileText, CheckCircle, AlertCircle, X,
  ArrowLeft, Plus, Trash2, ChevronDown, ChevronUp
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { documentsAPI, UploadMetadata } from '../api/client';

const SUPPORTED_FORMATS = [
  { ext: 'TXT',  color: 'bg-blue-100 text-blue-700' },
  { ext: 'DOCX', color: 'bg-indigo-100 text-indigo-700' },
  { ext: 'PDF',  color: 'bg-red-100 text-red-700' },
  { ext: 'RTF',  color: 'bg-green-100 text-green-700' },
];

const DOC_TYPES = [
  { value: 'dissertation', label: 'Диссертация' },
  { value: 'article',      label: 'Научная статья' },
  { value: 'coursework',   label: 'Курсовая работа' },
  { value: 'other',        label: 'Другое' },
];

const LANGUAGES = [
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
  { code: 'kk', label: 'Қазақша' },
];

export default function CheckDocument() {
  const navigate = useNavigate();

  // File state
  const [file, setFile]         = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress]   = useState(0);
  const [stage, setStage]         = useState<'upload' | 'parse' | 'analyze' | 'done'>('upload');
  const [error, setError]         = useState('');
  const [limitReached, setLimitReached] = useState(false);

  // Metadata state
  const [showMeta, setShowMeta]   = useState(false);
  const [title, setTitle]         = useState('');
  const [authors, setAuthors]     = useState<string[]>(['']);
  const [organization, setOrg]    = useState('');
  const [department, setDept]     = useState('');
  const [supervisor, setSupervisor] = useState('');
  const [docType, setDocType]     = useState<UploadMetadata['docType']>('other');
  const [languages, setLangs]     = useState<string[]>(['ru']);

  // ── Validation ──────────────────────────────────────────────────────────────
  const validateFile = (f: File): string | null => {
    const ext = '.' + f.name.split('.').pop()?.toLowerCase();
    if (!['.txt', '.pdf', '.docx', '.rtf'].includes(ext))
      return 'Неподдерживаемый формат. Используйте TXT, PDF, DOCX или RTF.';
    if (f.size > 10 * 1024 * 1024) return 'Файл слишком большой. Максимум — 10 МБ.';
    if (f.size === 0) return 'Файл пустой.';
    return null;
  };

  const handleFile = (f: File) => {
    const err = validateFile(f);
    if (err) { setError(err); return; }
    setFile(f);
    setError('');
    // Pre-fill title from filename
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, ''));
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [title]);

  // ── Author helpers ──────────────────────────────────────────────────────────
  const addAuthor    = () => setAuthors(a => [...a, '']);
  const removeAuthor = (i: number) => setAuthors(a => a.filter((_, idx) => idx !== i));
  const setAuthor    = (i: number, v: string) =>
    setAuthors(a => a.map((x, idx) => idx === i ? v : x));

  // ── Language toggle ─────────────────────────────────────────────────────────
  const toggleLang = (code: string) =>
    setLangs(ls =>
      ls.includes(code) ? ls.filter(l => l !== code) : [...ls, code]
    );

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!file) return;
    setUploading(true);
    setStage('upload');
    setProgress(0);
    setError('');

    const meta: UploadMetadata = {
      title:          title || file.name,
      authors:        authors.filter(Boolean).map(n => ({ name: n })),
      organization:   organization || undefined,
      department:     department   || undefined,
      supervisorName: supervisor   || undefined,
      docType,
      languages:      languages.length > 0 ? languages : ['ru'],
    };

    try {
      const response = await documentsAPI.upload(file, meta, (pct) => {
        setProgress(pct);
        if (pct >= 100) {
          setStage('parse');
          setTimeout(() => setStage('analyze'), 500);
        }
      });
      setStage('done');
      setProgress(100);
      setTimeout(() => navigate(`/report/${response.data.documentId}`), 500);
    } catch (err: any) {
      const data = err.response?.data;
      if (err.response?.status === 403 && data?.upgradeRequired) {
        setLimitReached(true);
      } else {
        setError(data?.error || 'Ошибка загрузки. Попробуйте снова.');
      }
      setUploading(false);
      setProgress(0);
      setStage('upload');
    }
  };

  const stages = [
    { key: 'upload',  label: 'Загрузка файла' },
    { key: 'parse',   label: 'Разбор текста' },
    { key: 'analyze', label: 'Анализ уникальности' },
    { key: 'done',    label: 'Отчёт готов' },
  ];
  const stageIndex = stages.findIndex(s => s.key === stage);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <Link to="/dashboard" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 mb-6">
          <ArrowLeft className="w-4 h-4" /> Назад в кабинет
        </Link>

        {/* Limit reached */}
        {limitReached && (
          <div className="mb-6 p-5 bg-amber-50 border border-amber-300 rounded-2xl flex items-start gap-4">
            <AlertCircle className="w-8 h-8 text-amber-500 flex-shrink-0" />
            <div className="flex-1">
              <div className="font-semibold text-amber-800 mb-1">Лимит проверок исчерпан</div>
              <div className="text-sm text-amber-700">Перейдите на платный план для продолжения.</div>
            </div>
            <Link to="/pricing" className="btn-primary text-sm whitespace-nowrap">Выбрать тариф</Link>
          </div>
        )}

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Проверка документа</h1>
          <p className="text-gray-500">Загрузите файл и укажите данные для точного отчёта</p>
        </div>

        {/* Format badges */}
        <div className="flex justify-center gap-3 mb-8">
          {SUPPORTED_FORMATS.map(f => (
            <span key={f.ext} className={`text-sm font-bold px-3 py-1 rounded-lg ${f.color}`}>
              {f.ext}
            </span>
          ))}
        </div>

        {!uploading ? (
          <div className="space-y-4">
            {/* Drop zone */}
            <div
              onDrop={handleDrop}
              onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onClick={() => document.getElementById('file-input')?.click()}
              className={`card border-2 border-dashed p-10 text-center cursor-pointer transition-all
                ${isDragging        ? 'border-blue-500 bg-blue-50 scale-[1.01]'
                : file              ? 'border-green-400 bg-green-50'
                                    : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'}`}
            >
              <input
                id="file-input" type="file" className="hidden"
                accept=".txt,.pdf,.docx,.rtf"
                onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }}
              />
              {file ? (
                <>
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                  <p className="font-semibold text-green-700 text-lg">{file.name}</p>
                  <p className="text-sm text-gray-500 mt-1">{(file.size / 1024).toFixed(1)} КБ · Нажмите чтобы заменить</p>
                </>
              ) : (
                <>
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-xl font-semibold text-gray-700 mb-2">Перетащите файл сюда</p>
                  <p className="text-gray-400 mb-4">или</p>
                  <span className="btn-primary">Выбрать файл</span>
                  <p className="text-xs text-gray-400 mt-4">До 10 МБ · TXT, DOCX, PDF, RTF</p>
                </>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 p-3 rounded-xl">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span className="flex-1">{error}</span>
                <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
              </div>
            )}

            {/* Metadata accordion */}
            <div className="card">
              <button
                onClick={() => setShowMeta(m => !m)}
                className="w-full flex items-center justify-between text-sm font-semibold text-gray-700"
              >
                <span className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  Данные документа (необязательно)
                </span>
                {showMeta ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showMeta && (
                <div className="mt-5 space-y-4">
                  {/* Title */}
                  <Field label="Название документа *">
                    <input
                      type="text" value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="Введите название"
                      className="input w-full"
                    />
                  </Field>

                  {/* Authors */}
                  <Field label="Авторы">
                    <div className="space-y-2">
                      {authors.map((a, i) => (
                        <div key={i} className="flex gap-2">
                          <input
                            type="text" value={a}
                            onChange={e => setAuthor(i, e.target.value)}
                            placeholder={`Автор ${i + 1}`}
                            className="input flex-1"
                          />
                          {authors.length > 1 && (
                            <button onClick={() => removeAuthor(i)}
                              className="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                      <button onClick={addAuthor}
                        className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800">
                        <Plus className="w-4 h-4" /> Добавить автора
                      </button>
                    </div>
                  </Field>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {/* Organization */}
                    <Field label="Организация">
                      <input type="text" value={organization}
                        onChange={e => setOrg(e.target.value)}
                        placeholder="МГУ им. Ломоносова"
                        className="input w-full" />
                    </Field>

                    {/* Department */}
                    <Field label="Подразделение">
                      <input type="text" value={department}
                        onChange={e => setDept(e.target.value)}
                        placeholder="Факультет / кафедра"
                        className="input w-full" />
                    </Field>
                  </div>

                  {/* Supervisor */}
                  <Field label="Научный руководитель">
                    <input type="text" value={supervisor}
                      onChange={e => setSupervisor(e.target.value)}
                      placeholder="ФИО"
                      className="input w-full" />
                  </Field>

                  <div className="grid sm:grid-cols-2 gap-4">
                    {/* Doc type */}
                    <Field label="Тип документа">
                      <select value={docType}
                        onChange={e => setDocType(e.target.value as UploadMetadata['docType'])}
                        className="input w-full">
                        {DOC_TYPES.map(t => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </Field>

                    {/* Languages */}
                    <Field label="Языки">
                      <div className="flex gap-2 flex-wrap">
                        {LANGUAGES.map(l => (
                          <button
                            key={l.code}
                            onClick={() => toggleLang(l.code)}
                            className={`px-3 py-1 rounded-lg text-sm font-medium border transition-colors
                              ${languages.includes(l.code)
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'bg-white text-gray-600 border-gray-300 hover:border-blue-400'}`}
                          >
                            {l.label}
                          </button>
                        ))}
                      </div>
                    </Field>
                  </div>
                </div>
              )}
            </div>

            {/* Submit button */}
            {file && !error && (
              <div className="flex justify-center">
                <button onClick={handleSubmit} className="btn-primary text-base px-10 py-3">
                  <CheckCircle className="w-5 h-5" />
                  Начать проверку
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Progress */
          <div className="card py-10">
            <div className="flex items-center justify-center mb-8">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-gray-200 rounded-full" />
                <div className="w-20 h-20 border-4 border-blue-600 border-t-transparent rounded-full absolute inset-0 spinner" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-lg font-bold text-blue-700">{progress}%</span>
                </div>
              </div>
            </div>

            <div className="max-w-md mx-auto mb-8">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="flex justify-center gap-2 flex-wrap">
              {stages.map((s, i) => (
                <div key={s.key}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all
                    ${i < stageIndex ? 'bg-green-100 text-green-700'
                    : i === stageIndex ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-400'}`}
                >
                  {i < stageIndex
                    ? <CheckCircle className="w-4 h-4" />
                    : i === stageIndex
                    ? <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full spinner" />
                    : <div className="w-3 h-3 border-2 border-gray-300 rounded-full" />}
                  {s.label}
                </div>
              ))}
            </div>

            {file && (
              <p className="text-center text-sm text-gray-500 mt-4">
                Анализируем: <strong>{file.name}</strong>
              </p>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-600 mb-1">{label}</label>
      {children}
    </div>
  );
}
