import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, X, ArrowRight, Zap, Building2, GraduationCap } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';

const PLANS = [
  {
    id: 'free',
    name: 'Бесплатный',
    price: { monthly: 0, annual: 0 },
    checks: '3 проверки / мес',
    description: 'Для разовых проверок и ознакомления с сервисом',
    icon: GraduationCap,
    color: 'border-gray-200',
    btnClass: 'border-2 border-primary-600 text-primary-700 hover:bg-primary-50',
    features: {
      maxFileSize: '5 МБ',
      formats: 'TXT, DOCX, PDF',
      reportTypes: 'Базовый отчёт',
      aiDetection: false,
      suspiciousFormatting: false,
      sourcesCount: 'До 5 источников',
      pdfExport: false,
      apiAccess: false,
      priority: false,
      history: '30 дней',
      support: 'Онлайн-база знаний',
      users: '1 пользователь'
    }
  },
  {
    id: 'standard',
    name: 'Стандарт',
    price: { monthly: 990, annual: 7920 },
    checks: '100 проверок / мес',
    description: 'Для студентов, аспирантов и авторов',
    icon: Zap,
    color: 'border-primary-500',
    popular: true,
    btnClass: 'bg-primary-600 hover:bg-primary-700 text-white',
    features: {
      maxFileSize: '10 МБ',
      formats: 'TXT, DOCX, PDF, RTF',
      reportTypes: 'Подробный отчёт',
      aiDetection: true,
      suspiciousFormatting: true,
      sourcesCount: 'До 50 источников',
      pdfExport: true,
      apiAccess: false,
      priority: false,
      history: '1 год',
      support: 'Email поддержка',
      users: '1 пользователь'
    }
  },
  {
    id: 'professional',
    name: 'Профессиональный',
    price: { monthly: 2990, annual: 23920 },
    checks: 'Безлимитно',
    description: 'Для организаций, преподавателей и профессионалов',
    icon: Building2,
    color: 'border-gray-200',
    btnClass: 'border-2 border-gray-800 text-gray-900 hover:bg-gray-50',
    features: {
      maxFileSize: '50 МБ',
      formats: 'Все форматы',
      reportTypes: 'Расширенный отчёт',
      aiDetection: true,
      suspiciousFormatting: true,
      sourcesCount: 'Без ограничений',
      pdfExport: true,
      apiAccess: true,
      priority: true,
      history: 'Неограниченно',
      support: 'Приоритетная поддержка',
      users: 'До 10 пользователей'
    }
  }
];

const COMPARISON_ROWS = [
  { label: 'Проверок в месяц', key: 'checks' },
  { label: 'Макс. размер файла', key: 'maxFileSize' },
  { label: 'Форматы файлов', key: 'formats' },
  { label: 'Тип отчёта', key: 'reportTypes' },
  { label: 'Детектор ИИ-текста', key: 'aiDetection' },
  { label: 'Анализ форматирования', key: 'suspiciousFormatting' },
  { label: 'Количество источников', key: 'sourcesCount' },
  { label: 'Экспорт в PDF', key: 'pdfExport' },
  { label: 'API доступ', key: 'apiAccess' },
  { label: 'Приоритетная проверка', key: 'priority' },
  { label: 'История проверок', key: 'history' },
  { label: 'Поддержка', key: 'support' },
  { label: 'Пользователи', key: 'users' },
];

type FeatureValue = string | boolean;

function FeatureCell({ value }: { value: FeatureValue }) {
  if (value === true) {
    return <CheckCircle className="w-5 h-5 text-green-500 mx-auto" />;
  }
  if (value === false) {
    return <X className="w-5 h-5 text-gray-300 mx-auto" />;
  }
  return <span className="text-sm text-gray-700">{value}</span>;
}

export default function Pricing() {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="min-h-screen bg-white">
      <Header />

      {/* Hero */}
      <section className="bg-gradient-to-br from-gray-50 to-white py-16 border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Тарифные планы</h1>
          <p className="text-lg text-gray-600 mb-8">
            Выберите подходящий план. Начните бесплатно, расширяйте по мере роста.
          </p>

          {/* Toggle */}
          <div className="inline-flex items-center bg-gray-100 rounded-xl p-1 gap-1">
            <button
              onClick={() => setAnnual(false)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
                !annual ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Ежемесячно
            </button>
            <button
              onClick={() => setAnnual(true)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                annual ? 'bg-white shadow text-gray-900' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Ежегодно
              <span className="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-semibold">
                -33%
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Plans */}
      <section className="py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`relative rounded-2xl border-2 p-8 ${plan.color} ${
                  plan.popular ? 'shadow-xl' : 'shadow-sm'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="bg-primary-600 text-white text-sm font-semibold px-4 py-1.5 rounded-full whitespace-nowrap">
                      Самый популярный
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    plan.popular ? 'bg-primary-100' : 'bg-gray-100'
                  }`}>
                    <plan.icon className={`w-5 h-5 ${plan.popular ? 'text-primary-600' : 'text-gray-600'}`} />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">{plan.name}</h2>
                </div>

                <p className="text-sm text-gray-600 mb-6">{plan.description}</p>

                <div className="mb-2">
                  {plan.price.monthly === 0 ? (
                    <div>
                      <span className="text-4xl font-bold text-gray-900">Бесплатно</span>
                    </div>
                  ) : (
                    <div>
                      <span className="text-4xl font-bold text-gray-900">
                        {annual
                          ? Math.round(plan.price.annual / 12).toLocaleString('ru-RU')
                          : plan.price.monthly.toLocaleString('ru-RU')
                        }
                      </span>
                      <span className="text-gray-500 ml-1">₽/мес</span>
                      {annual && (
                        <div className="text-sm text-gray-500 mt-1">
                          {plan.price.annual.toLocaleString('ru-RU')} ₽/год
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <p className={`font-semibold mb-6 ${plan.popular ? 'text-primary-600' : 'text-gray-900'}`}>
                  {plan.checks}
                </p>

                <ul className="space-y-3 mb-8">
                  {[
                    plan.features.maxFileSize && `Файлы до ${plan.features.maxFileSize}`,
                    plan.features.formats,
                    plan.features.reportTypes,
                    plan.features.aiDetection && 'Детектор ИИ-текста',
                    plan.features.suspiciousFormatting && 'Анализ форматирования',
                    plan.features.pdfExport && 'Экспорт в PDF',
                    plan.features.apiAccess && 'API доступ',
                    plan.features.priority && 'Приоритетная проверка',
                  ].filter(Boolean).map((feature) => (
                    <li key={feature as string} className="flex items-center gap-2 text-sm text-gray-700">
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link
                  to="/register"
                  className={`w-full text-center py-3 px-6 rounded-xl font-semibold transition-colors block ${plan.btnClass}`}
                >
                  {plan.price.monthly === 0 ? 'Начать бесплатно' : 'Выбрать план'}
                </Link>
              </div>
            ))}
          </div>

          {/* Comparison Table */}
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-8 text-center">Подробное сравнение тарифов</h2>

            <div className="overflow-x-auto rounded-2xl border border-gray-200">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="text-left px-6 py-4 text-sm font-semibold text-gray-700 w-64">
                      Возможность
                    </th>
                    {PLANS.map((plan) => (
                      <th key={plan.id} className={`px-6 py-4 text-center text-sm font-semibold ${
                        plan.popular ? 'text-primary-700 bg-primary-50' : 'text-gray-700'
                      }`}>
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="px-6 py-4 text-sm font-medium text-gray-700">Проверок в месяц</td>
                    {PLANS.map((plan) => (
                      <td key={plan.id} className={`px-6 py-4 text-center ${plan.popular ? 'bg-primary-50/30' : ''}`}>
                        <span className="text-sm font-bold text-gray-900">{plan.checks}</span>
                      </td>
                    ))}
                  </tr>
                  {COMPARISON_ROWS.slice(1).map((row, i) => (
                    <tr key={row.key} className={`border-b border-gray-100 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                      <td className="px-6 py-4 text-sm text-gray-700">{row.label}</td>
                      {PLANS.map((plan) => (
                        <td key={plan.id} className={`px-6 py-4 text-center ${plan.popular ? 'bg-primary-50/30' : ''}`}>
                          <FeatureCell value={(plan.features as any)[row.key]} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* FAQ / CTA */}
          <div className="mt-16 text-center">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Нужен корпоративный тариф?</h3>
            <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
              Для университетов, издательств и крупных организаций мы предлагаем индивидуальные решения
              с неограниченным количеством проверок, выделенным сервером и SLA.
            </p>
            <a
              href="mailto:enterprise@antiplaq.ru"
              className="btn-primary text-lg px-10 py-4 inline-flex"
            >
              Связаться с отделом продаж
              <ArrowRight className="w-5 h-5" />
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
