import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileText, CheckCircle, AlertCircle, X, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { documentsAPI } from '../api/client';

const SUPPORTED_FORMATS = [
  { ext: 'TXT', description: 'Текстовый файл', color: 'bg-blue-100 text-blue-700' },
  { ext: 'DOCX', description: 'Microsoft Word', color: 'bg-indigo-100 text-indigo-700' },
  { ext: 'PDF', description: 'PDF документ', color: 'bg-red-100 text-red-700' },
  { ext: 'RTF', description: 'Rich Text Format', color: 'bg-green-100 text-green-700' },
];

export default function CheckDocument() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<'upload' | 'parse' | 'analyze' | 'done'>('upload');
  const [error, setError] = useState('');
  const [limitReached, setLimitReached] = useState(false);
  const navigate = useNavigate();

  const validateFile = (f: File): string | null => {
    const allowed = ['.txt', '.pdf', '.docx', '.rtf'];
    const ext = '.' + f.name.split('.').pop()?.toLowerCase();
    if (!allowed.includes(ext)) {
      return 'Неподдерживаемый формат файла. Используйте TXT, PDF, DOCX или RTF.';
    }
    if (f.size > 10 * 1024 * 1024) {
      return 'Файл слишком большой. Максимальный размер — 10 МБ.';
    }
    if (f.size === 0) {
      return 'Файл пустой.';
    }
    return null;
  };

  const handleFile = (f: File) => {
    const err = validateFile(f);
    if (err) {
      setError(err);
      return;
    }
    setFile(f);
    setError('');
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleSubmit = async () => {
    if (!file) return;

    setUploading(true);
    setStage('upload');
    setProgress(0);
    setError('');

    try {
      // Simulate stages
      setStage('upload');

      const response = await documentsAPI.upload(file, (pct) => {
        setProgress(pct);
        if (pct >= 100) {
          setStage('parse');
          setTimeout(() => setStage('analyze'), 500);
        }
      });

      setStage('done');
      setProgress(100);

      setTimeout(() => {
        navigate(`/report/${response.data.documentId}`);
      }, 500);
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
    { key: 'upload', label: 'Загрузка файла' },
    { key: 'parse', label: 'Разбор текста' },
    { key: 'analyze', label: 'Анализ уникальности' },
    { key: 'done', label: 'Отчёт готов' },
  ];

  const stageIndex = stages.findIndex(s => s.key === stage);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Back Button */}
        <Link to="/dashboard" className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4" />
          Назад в кабинет
        </Link>

        {limitReached && (
          <div className="mb-6 p-5 bg-amber-50 border border-amber-300 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <AlertCircle className="w-8 h-8 text-amber-500 flex-shrink-0" />
            <div className="flex-1">
              <div className="font-semibold text-amber-800 mb-1">Лимит проверок исчерпан</div>
              <div className="text-sm text-amber-700">Вы использовали все проверки бесплатного тарифа. Перейдите на платный план для продолжения.</div>
            </div>
            <Link to="/pricing" className="btn-primary text-sm whitespace-nowrap">
              Выбрать тариф
            </Link>
          </div>
        )}

        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Проверка документа</h1>
          <p className="text-gray-600">Загрузите файл для анализа на уникальность</p>
        </div>

        {/* Format Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {SUPPORTED_FORMATS.map((fmt) => (
            <div key={fmt.ext} className="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm">
              <span className={`text-lg font-bold px-2 py-0.5 rounded ${fmt.color}`}>{fmt.ext}</span>
              <p className="text-xs text-gray-500 mt-2">{fmt.description}</p>
            </div>
          ))}
        </div>

        {/* Upload Area */}
        <div className="card mb-6">
          {!uploading ? (
            <>
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={() => setIsDragging(false)}
                onClick={() => document.getElementById('check-file-input')?.click()}
                className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-primary-500 bg-primary-50 scale-[1.01]'
                    : file
                    ? 'border-green-400 bg-green-50'
                    : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
                }`}
              >
                <input
                  id="check-file-input"
                  type="file"
                  className="hidden"
                  accept=".txt,.pdf,.docx,.rtf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                    e.target.value = '';
                  }}
                />

                {file ? (
                  <div>
                    <CheckCircle className="w-14 h-14 text-green-500 mx-auto mb-3" />
                    <p className="font-semibold text-green-700 text-lg mb-1">{file.name}</p>
                    <p className="text-sm text-gray-500">
                      {(file.size / 1024).toFixed(1)} КБ · Нажмите чтобы заменить
                    </p>
                  </div>
                ) : (
                  <div>
                    <Upload className="w-14 h-14 text-gray-400 mx-auto mb-4" />
                    <p className="text-xl font-semibold text-gray-700 mb-2">
                      Перетащите файл сюда
                    </p>
                    <p className="text-gray-500 mb-4">или</p>
                    <button className="btn-primary mx-auto">
                      Выбрать файл
                    </button>
                    <p className="text-sm text-gray-400 mt-4">
                      Максимальный размер: 10 МБ
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <div className="mt-4 flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  {error}
                  <button onClick={() => setError('')} className="ml-auto">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {file && !error && (
                <div className="mt-6 flex justify-center">
                  <button
                    onClick={handleSubmit}
                    className="btn-primary text-lg px-10 py-4"
                  >
                    <CheckCircle className="w-5 h-5" />
                    Начать проверку
                  </button>
                </div>
              )}
            </>
          ) : (
            /* Progress View */
            <div className="py-8">
              <div className="flex items-center justify-center mb-8">
                <div className="relative">
                  <div className="w-20 h-20 border-4 border-gray-200 rounded-full" />
                  <div className="w-20 h-20 border-4 border-primary-600 border-t-transparent rounded-full absolute inset-0 spinner" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-bold text-primary-700">{progress}%</span>
                  </div>
                </div>
              </div>

              <div className="max-w-md mx-auto mb-8">
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary-600 rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Stage Indicators */}
              <div className="flex justify-center gap-2 flex-wrap">
                {stages.map((s, i) => (
                  <div
                    key={s.key}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                      i < stageIndex
                        ? 'bg-green-100 text-green-700'
                        : i === stageIndex
                        ? 'bg-primary-100 text-primary-700'
                        : 'bg-gray-100 text-gray-400'
                    }`}
                  >
                    {i < stageIndex ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : i === stageIndex ? (
                      <div className="w-3 h-3 border-2 border-primary-600 border-t-transparent rounded-full spinner" />
                    ) : (
                      <div className="w-3 h-3 border-2 border-gray-300 rounded-full" />
                    )}
                    {s.label}
                  </div>
                ))}
              </div>

              {file && (
                <p className="text-center text-sm text-gray-500 mt-4">
                  Анализируем: <span className="font-medium">{file.name}</span>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Info Cards */}
        <div className="grid sm:grid-cols-3 gap-4 text-center">
          {[
            { icon: '⚡', title: 'Быстро', desc: 'Результат за 1–3 минуты' },
            { icon: '🔒', title: 'Безопасно', desc: 'SSL шифрование данных' },
            { icon: '📊', title: 'Детально', desc: 'Подробный отчёт с источниками' },
          ].map((item) => (
            <div key={item.title} className="bg-white rounded-xl border border-gray-100 p-4 text-center">
              <div className="text-3xl mb-2">{item.icon}</div>
              <div className="font-semibold text-gray-900 text-sm">{item.title}</div>
              <div className="text-xs text-gray-500 mt-1">{item.desc}</div>
            </div>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
