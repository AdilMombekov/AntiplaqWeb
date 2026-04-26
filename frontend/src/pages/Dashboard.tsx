import React, { useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText, Upload, Trash2, Eye, TrendingUp, CheckCircle,
  Calendar, AlertCircle, BarChart3, Plus, X
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { documentsAPI } from '../api/client';

interface Document {
  id: string;
  original_name: string;
  file_size: number;
  status: string;
  word_count: number;
  created_at: string;
  originality: number | null;
  borrowing: number | null;
  citation: number | null;
  report_id: string | null;
}

function formatFileSize(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return bytes + ' Б';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' КБ';
  return (bytes / (1024 * 1024)).toFixed(1) + ' МБ';
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function OriginalityBadge({ value }: { value: number | null }) {
  if (value === null) return <span className="text-gray-400 text-sm">—</span>;

  const color = value >= 70 ? 'text-green-700 bg-green-50' :
                value >= 50 ? 'text-amber-700 bg-amber-50' :
                'text-red-700 bg-red-50';

  return (
    <span className={`text-sm font-semibold px-2.5 py-1 rounded-full ${color}`}>
      {value}%
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; class: string }> = {
    pending: { label: 'Ожидает', class: 'text-gray-600 bg-gray-100' },
    processing: { label: 'Обработка', class: 'text-blue-700 bg-blue-50' },
    completed: { label: 'Завершено', class: 'text-green-700 bg-green-50' },
    error: { label: 'Ошибка', class: 'text-red-700 bg-red-50' },
  };

  const cfg = map[status] || map.pending;
  return (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${cfg.class}`}>
      {cfg.label}
    </span>
  );
}

function SkeletonRow() {
  return (
    <tr className="animate-pulse">
      {[...Array(6)].map((_, i) => (
        <td key={i} className="px-4 py-4">
          <div className="h-4 bg-gray-200 rounded w-24"></div>
        </td>
      ))}
    </tr>
  );
}

export default function Dashboard() {
  const [uploadError, setUploadError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const userStr = localStorage.getItem('user');
  let user: any = null;
  if (userStr) {
    try {
      user = JSON.parse(userStr);
    } catch {
      // User JSON malformed — clear only user data, keep token intact.
      // Token validity is checked by the server on each request.
      localStorage.removeItem('user');
    }
  }

  const { data, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      const response = await documentsAPI.list();
      return response.data.documents as Document[];
    }
  });

  const documents = data || [];

  const uploadMutation = useMutation({
    mutationFn: (file: File) => documentsAPI.upload(file, undefined, setUploadProgress),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      setUploadProgress(0);
      navigate(`/report/${response.data.documentId}`);
    },
    onError: (err: any) => {
      setUploadError(err.response?.data?.error || 'Ошибка загрузки файла');
      setUploadProgress(0);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => documentsAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    }
  });

  const handleFileSelect = (file: File) => {
    setUploadError('');
    const allowed = ['.txt', '.pdf', '.docx', '.rtf'];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!allowed.includes(ext)) {
      setUploadError('Поддерживаются только файлы TXT, PDF, DOCX, RTF');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Файл слишком большой. Максимальный размер — 10 МБ');
      return;
    }
    uploadMutation.mutate(file);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileSelect(file);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  // Stats
  const completed = documents.filter(d => d.status === 'completed');
  const avgOriginality = completed.length > 0
    ? Math.round(completed.reduce((sum, d) => sum + (d.originality || 0), 0) / completed.length)
    : null;

  const thisMonth = documents.filter(d => {
    const date = new Date(d.created_at);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  }).length;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          {[
            {
              icon: FileText,
              label: 'Всего проверок',
              value: documents.length.toString(),
              color: 'bg-blue-50 text-blue-600'
            },
            {
              icon: TrendingUp,
              label: 'Средняя оригинальность',
              value: avgOriginality !== null ? `${avgOriginality}%` : '—',
              color: 'bg-green-50 text-green-600'
            },
            {
              icon: Calendar,
              label: 'Проверок в этом месяце',
              value: thisMonth.toString(),
              color: 'bg-purple-50 text-purple-600'
            }
          ].map((stat) => (
            <div key={stat.label} className="card flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
                <div className="text-sm text-gray-500">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Plan Info */}
        {user && (
          <div className="bg-primary-50 border border-primary-100 rounded-xl p-4 mb-8 flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-primary-600" />
              <div>
                <span className="font-medium text-primary-900">
                  Тариф: {user.plan === 'free' ? 'Бесплатный' : user.plan === 'standard' ? 'Стандарт' : 'Профессиональный'}
                </span>
                {user.plan === 'free' && (
                  <span className="text-sm text-primary-700 ml-2">
                    Использовано {user.checks_used} из {user.checks_limit} проверок
                  </span>
                )}
              </div>
            </div>
            {user.plan === 'free' && (
              <Link to="/pricing" className="btn-primary text-sm py-2">
                Расширить тариф
              </Link>
            )}
          </div>
        )}

        {/* Upload Area */}
        <div className="card mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Upload className="w-5 h-5 text-primary-600" />
            Загрузить документ для проверки
          </h2>

          {uploadMutation.isPending ? (
            <div className="border-2 border-primary-200 rounded-xl p-8 text-center">
              <div className="mb-4">
                <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <div className="w-8 h-8 border-3 border-primary-600 border-t-transparent rounded-full spinner"></div>
                </div>
                <p className="font-medium text-gray-900 mb-1">Анализируем документ...</p>
                <p className="text-sm text-gray-500">Это займёт несколько секунд</p>
              </div>
              <div className="max-w-xs mx-auto">
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary-600 rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(uploadProgress, 10)}%` }}
                  />
                </div>
                <p className="text-sm text-gray-500 mt-2">{uploadProgress}%</p>
              </div>
            </div>
          ) : (
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
              }`}
              onClick={() => document.getElementById('file-input')?.click()}
            >
              <input
                id="file-input"
                type="file"
                className="hidden"
                accept=".txt,.pdf,.docx,.rtf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileSelect(file);
                  e.target.value = '';
                }}
              />
              <Upload className={`w-12 h-12 mx-auto mb-3 ${isDragging ? 'text-primary-600' : 'text-gray-400'}`} />
              <p className="font-medium text-gray-700 mb-1">
                Перетащите файл сюда или нажмите для выбора
              </p>
              <p className="text-sm text-gray-500">
                Поддерживаются: TXT, DOCX, PDF, RTF (до 10 МБ)
              </p>
              <div className="flex justify-center gap-2 mt-3">
                {['TXT', 'DOCX', 'PDF', 'RTF'].map((fmt) => (
                  <span key={fmt} className="bg-gray-100 text-gray-600 text-xs px-2.5 py-1 rounded-full font-medium">
                    {fmt}
                  </span>
                ))}
              </div>
            </div>
          )}

          {uploadError && (
            <div className="mt-3 flex items-center gap-2 text-red-600 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {uploadError}
              <button onClick={() => setUploadError('')} className="ml-auto">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Documents Table */}
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">
              Мои документы
              {documents.length > 0 && (
                <span className="ml-2 text-sm font-normal text-gray-500">({documents.length})</span>
              )}
            </h2>
            <Link to="/check" className="btn-primary text-sm py-2">
              <Plus className="w-4 h-4" />
              Новая проверка
            </Link>
          </div>

          {isLoading ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm font-medium text-gray-500 border-b border-gray-100">
                    <th className="pb-3 pl-4">Документ</th>
                    <th className="pb-3">Дата</th>
                    <th className="pb-3">Статус</th>
                    <th className="pb-3">Оригинальность</th>
                    <th className="pb-3">Размер</th>
                    <th className="pb-3">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}
                </tbody>
              </table>
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-600 mb-2">Нет документов</h3>
              <p className="text-sm text-gray-500 mb-6">Загрузите первый документ для проверки</p>
              <Link to="/check" className="btn-primary">
                <Upload className="w-4 h-4" />
                Загрузить документ
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="text-left text-sm font-medium text-gray-500 border-b border-gray-100">
                    <th className="pb-3 pl-4">Документ</th>
                    <th className="pb-3">Дата</th>
                    <th className="pb-3">Статус</th>
                    <th className="pb-3">Оригинальность</th>
                    <th className="pb-3">Размер</th>
                    <th className="pb-3">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 pl-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                            <FileText className="w-4 h-4 text-blue-600" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
                              {doc.original_name}
                            </div>
                            {doc.word_count > 0 && (
                              <div className="text-xs text-gray-500">{doc.word_count} слов</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-4 text-sm text-gray-600 whitespace-nowrap">
                        {formatDate(doc.created_at)}
                      </td>
                      <td className="py-4">
                        <StatusBadge status={doc.status} />
                      </td>
                      <td className="py-4">
                        <OriginalityBadge value={doc.originality} />
                      </td>
                      <td className="py-4 text-sm text-gray-600">
                        {formatFileSize(doc.file_size)}
                      </td>
                      <td className="py-4">
                        <div className="flex items-center gap-2">
                          {doc.status === 'completed' && (
                            <Link
                              to={`/report/${doc.id}`}
                              className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 font-medium"
                            >
                              <Eye className="w-4 h-4" />
                              Отчёт
                            </Link>
                          )}
                          <button
                            onClick={() => {
                              if (confirm('Удалить документ?')) {
                                deleteMutation.mutate(doc.id);
                              }
                            }}
                            className="text-gray-400 hover:text-red-600 transition-colors p-1 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
