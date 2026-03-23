import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  User, Mail, Lock, Trash2, Save, AlertTriangle, CheckCircle,
  Shield, CreditCard, FileText, Calendar
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { authAPI } from '../api/client';

interface UserData {
  id: string;
  email: string;
  name: string;
  plan: string;
  checks_used: number;
  checks_limit: number;
  created_at: string;
}

function AlertBox({ type, message }: { type: 'success' | 'error'; message: string }) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium ${
      type === 'success'
        ? 'bg-green-50 text-green-700 border border-green-200'
        : 'bg-red-50 text-red-700 border border-red-200'
    }`}>
      {type === 'success'
        ? <CheckCircle className="w-4 h-4 flex-shrink-0" />
        : <AlertTriangle className="w-4 h-4 flex-shrink-0" />
      }
      {message}
    </div>
  );
}

const PLAN_LABELS: Record<string, { label: string; color: string }> = {
  free: { label: 'Бесплатный', color: 'bg-gray-100 text-gray-700' },
  basic: { label: 'Базовый', color: 'bg-blue-100 text-blue-700' },
  pro: { label: 'Профессиональный', color: 'bg-primary-100 text-primary-700' },
  enterprise: { label: 'Корпоративный', color: 'bg-purple-100 text-purple-700' },
};

export default function Profile() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Profile form
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profileAlert, setProfileAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordAlert, setPasswordAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Delete form
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteAlert, setDeleteAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const { data: userData, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const res = await authAPI.me();
      const user = res.data.user as UserData;
      setProfileName(user.name);
      setProfileEmail(user.email);
      return user;
    }
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: { name: string; email: string }) => authAPI.updateProfile(data),
    onSuccess: (res) => {
      const updatedUser = res.data.user;
      localStorage.setItem('user', JSON.stringify(updatedUser));
      queryClient.invalidateQueries({ queryKey: ['me'] });
      setProfileAlert({ type: 'success', message: 'Профиль успешно обновлён' });
      setTimeout(() => setProfileAlert(null), 4000);
    },
    onError: (err: any) => {
      setProfileAlert({ type: 'error', message: err.response?.data?.error || 'Ошибка обновления профиля' });
    }
  });

  const changePasswordMutation = useMutation({
    mutationFn: (data: { currentPassword: string; newPassword: string }) => authAPI.changePassword(data),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordAlert({ type: 'success', message: 'Пароль успешно изменён' });
      setTimeout(() => setPasswordAlert(null), 4000);
    },
    onError: (err: any) => {
      setPasswordAlert({ type: 'error', message: err.response?.data?.error || 'Ошибка изменения пароля' });
    }
  });

  const deleteAccountMutation = useMutation({
    mutationFn: (data: { password: string }) => authAPI.deleteAccount(data),
    onSuccess: () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/');
    },
    onError: (err: any) => {
      setDeleteAlert({ type: 'error', message: err.response?.data?.error || 'Ошибка удаления аккаунта' });
    }
  });

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) {
      setProfileAlert({ type: 'error', message: 'Имя не может быть пустым' });
      return;
    }
    updateProfileMutation.mutate({ name: profileName.trim(), email: profileEmail.trim() });
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordAlert({ type: 'error', message: 'Новые пароли не совпадают' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordAlert({ type: 'error', message: 'Пароль должен содержать не менее 6 символов' });
      return;
    }
    changePasswordMutation.mutate({ currentPassword, newPassword });
  };

  const handleDeleteAccount = () => {
    if (!deletePassword) {
      setDeleteAlert({ type: 'error', message: 'Введите пароль для подтверждения' });
      return;
    }
    deleteAccountMutation.mutate({ password: deletePassword });
  };

  const planInfo = PLAN_LABELS[userData?.plan || 'free'];
  const usagePercent = userData ? Math.min((userData.checks_used / userData.checks_limit) * 100, 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Настройки профиля</h1>

        {isLoading ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 bg-white rounded-2xl border border-gray-200" />
            ))}
          </div>
        ) : (
          <div className="space-y-6">

            {/* Plan & Stats */}
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary-600" />
                Тариф и использование
              </h2>
              <div className="grid sm:grid-cols-3 gap-4 mb-4">
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="text-xs text-gray-500 mb-1">Текущий тариф</div>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-sm font-semibold ${planInfo?.color}`}>
                    {planInfo?.label}
                  </span>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="text-xs text-gray-500 mb-1">Проверок использовано</div>
                  <div className="text-xl font-bold text-gray-900">
                    {userData?.checks_used} / {userData?.checks_limit}
                  </div>
                </div>
                <div className="bg-gray-50 rounded-xl p-4">
                  <div className="text-xs text-gray-500 mb-1">Дата регистрации</div>
                  <div className="text-sm font-medium text-gray-700 flex items-center gap-1">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    {userData?.created_at
                      ? new Date(userData.created_at).toLocaleDateString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' })
                      : '—'}
                  </div>
                </div>
              </div>
              <div className="mb-1 flex justify-between text-xs text-gray-500">
                <span>Использование проверок</span>
                <span>{usagePercent.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${usagePercent >= 90 ? 'bg-red-500' : usagePercent >= 60 ? 'bg-amber-500' : 'bg-green-500'}`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
              {userData?.plan === 'free' && (
                <div className="mt-4 p-3 bg-primary-50 border border-primary-200 rounded-xl flex items-center justify-between gap-4">
                  <p className="text-sm text-primary-700">
                    Upgrade до Pro для неограниченных проверок
                  </p>
                  <a href="/pricing" className="btn-primary text-sm py-1.5 whitespace-nowrap">
                    Upgrade
                  </a>
                </div>
              )}
            </div>

            {/* Personal Info */}
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-primary-600" />
                Личные данные
              </h2>
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                {profileAlert && <AlertBox {...profileAlert} />}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Имя</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={profileName}
                      onChange={e => setProfileName(e.target.value)}
                      className="input pl-10"
                      placeholder="Ваше имя"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="email"
                      value={profileEmail}
                      onChange={e => setProfileEmail(e.target.value)}
                      className="input pl-10"
                      placeholder="email@example.com"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={updateProfileMutation.isPending}
                  >
                    <Save className="w-4 h-4" />
                    {updateProfileMutation.isPending ? 'Сохранение...' : 'Сохранить изменения'}
                  </button>
                </div>
              </form>
            </div>

            {/* Password */}
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Lock className="w-5 h-5 text-primary-600" />
                Изменить пароль
              </h2>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                {passwordAlert && <AlertBox {...passwordAlert} />}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Текущий пароль</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={e => setCurrentPassword(e.target.value)}
                      className="input pl-10"
                      placeholder="Введите текущий пароль"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Новый пароль</label>
                  <div className="relative">
                    <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={e => setNewPassword(e.target.value)}
                      className="input pl-10"
                      placeholder="Минимум 6 символов"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Подтвердите новый пароль</label>
                  <div className="relative">
                    <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={e => setConfirmPassword(e.target.value)}
                      className="input pl-10"
                      placeholder="Повторите новый пароль"
                      required
                    />
                  </div>
                  {newPassword && confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-xs text-red-600 mt-1">Пароли не совпадают</p>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={changePasswordMutation.isPending || (!!newPassword && newPassword !== confirmPassword)}
                  >
                    <Lock className="w-4 h-4" />
                    {changePasswordMutation.isPending ? 'Изменение...' : 'Изменить пароль'}
                  </button>
                </div>
              </form>
            </div>

            {/* Recent docs summary */}
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary-600" />
                Быстрые действия
              </h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <a href="/dashboard" className="btn-outline justify-center">
                  <FileText className="w-4 h-4" />
                  Мои документы
                </a>
                <a href="/check" className="btn-primary justify-center">
                  <Shield className="w-4 h-4" />
                  Проверить документ
                </a>
              </div>
            </div>

            {/* Delete Account */}
            <div className="card border-red-200 bg-red-50">
              <h2 className="text-lg font-semibold text-red-700 mb-2 flex items-center gap-2">
                <Trash2 className="w-5 h-5" />
                Удаление аккаунта
              </h2>
              <p className="text-sm text-red-600 mb-4">
                Это действие необратимо. Все ваши документы и отчёты будут удалены навсегда.
              </p>

              {!showDeleteConfirm ? (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="px-4 py-2 text-sm font-medium text-red-600 border border-red-300 rounded-xl hover:bg-red-100 transition-colors"
                >
                  Удалить аккаунт
                </button>
              ) : (
                <div className="space-y-3">
                  {deleteAlert && <AlertBox {...deleteAlert} />}

                  <div>
                    <label className="block text-sm font-medium text-red-700 mb-1.5">
                      Введите пароль для подтверждения
                    </label>
                    <input
                      type="password"
                      value={deletePassword}
                      onChange={e => setDeletePassword(e.target.value)}
                      className="input border-red-300 focus:ring-red-500 focus:border-red-500"
                      placeholder="Ваш пароль"
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={handleDeleteAccount}
                      disabled={deleteAccountMutation.isPending}
                      className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors disabled:opacity-60"
                    >
                      {deleteAccountMutation.isPending ? 'Удаление...' : 'Подтвердить удаление'}
                    </button>
                    <button
                      onClick={() => { setShowDeleteConfirm(false); setDeletePassword(''); setDeleteAlert(null); }}
                      className="px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-xl hover:bg-gray-100 transition-colors"
                    >
                      Отмена
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
