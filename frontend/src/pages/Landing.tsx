import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Shield, Search, FileText, CheckCircle, ArrowRight, ChevronDown, ChevronUp,
  Users, Award, Zap, BookOpen, Globe, Eye, Star, Clock, TrendingUp
} from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';

const FAQ_ITEMS = [
  {
    question: 'Как работает проверка на плагиат?',
    answer: 'Наш алгоритм разбивает текст на фрагменты (шинглы) и сравнивает их с базой данных документов, используя метод Жаккара для измерения схожести. Система анализирует миллионы документов и выдаёт подробный отчёт с указанием источников.'
  },
  {
    question: 'Какие форматы файлов поддерживаются?',
    answer: 'Сервис поддерживает файлы форматов TXT, DOCX (Word), PDF и RTF. Максимальный размер файла — 10 МБ. Для файлов большего размера рекомендуем разделить документ на части.'
  },
  {
    question: 'Сколько времени занимает проверка?',
    answer: 'Обычно проверка занимает от 30 секунд до 3 минут в зависимости от объёма текста и загруженности системы. По завершении вы получите уведомление и сможете скачать подробный отчёт.'
  },
  {
    question: 'Как интерпретировать результаты проверки?',
    answer: 'В отчёте отображается процент оригинальности (зелёный), заимствований (красный) и цитирований (жёлтый). Заимствования — это скопированные фрагменты, цитирования — корректно оформленные ссылки на источники.'
  },
  {
    question: 'Сохраняются ли мои документы на сервере?',
    answer: 'Загруженные документы хранятся на защищённых серверах и используются только для проверки. Вы можете удалить свои документы в любое время из личного кабинета.'
  },
  {
    question: 'Можно ли использовать сервис для коммерческих целей?',
    answer: 'Да, мы предлагаем корпоративные тарифы для организаций и API-доступ для интеграции в ваши системы. Свяжитесь с нами для получения индивидуального предложения.'
  }
];

const BLOG_POSTS = [
  {
    title: 'Как избежать непреднамеренного плагиата в научных работах',
    date: '15 января 2025',
    category: 'Советы',
    excerpt: 'Разбираем типичные ошибки студентов и исследователей при написании научных текстов...',
    readTime: '5 мин'
  },
  {
    title: 'Новые возможности: детектор ИИ-генерированного текста',
    date: '8 января 2025',
    category: 'Обновления',
    excerpt: 'Мы добавили функцию определения текстов, написанных с помощью ChatGPT и других ИИ-инструментов...',
    readTime: '3 мин'
  },
  {
    title: 'Требования к уникальности текста в российских вузах',
    date: '28 декабря 2024',
    category: 'Образование',
    excerpt: 'Обзор требований различных университетов к оригинальности курсовых и дипломных работ...',
    readTime: '7 мин'
  }
];

function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <span className="font-medium text-gray-900 pr-4">{question}</span>
        {open ? (
          <ChevronUp className="w-5 h-5 text-primary-600 flex-shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-6 pb-4 text-gray-600 text-sm leading-relaxed border-t border-gray-100 pt-4">
          {answer}
        </div>
      )}
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-white">
      <Header />

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 text-white py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-2 mb-6">
                <div className="bg-white/20 rounded-full px-3 py-1 text-sm font-medium flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  Зарегистрировано в реестре ПО Минцифры
                </div>
              </div>

              <h1 className="text-4xl lg:text-5xl font-bold leading-tight mb-6">
                Онлайн проверка текста на уникальность
              </h1>

              <p className="text-lg text-primary-100 mb-8 leading-relaxed">
                Загрузите документ и получите подробный отчёт с указанием источников заимствований.
                Поддержка DOCX, PDF, TXT. Результат за 1 минуту.
              </p>

              <div className="flex flex-wrap gap-4 mb-10">
                <Link to="/register" className="bg-white text-primary-700 hover:bg-primary-50 font-semibold px-8 py-4 rounded-xl transition-colors flex items-center gap-2 text-lg shadow-lg">
                  Проверить документ
                  <ArrowRight className="w-5 h-5" />
                </Link>
                <Link to="/pricing" className="border-2 border-white/30 hover:border-white text-white font-semibold px-8 py-4 rounded-xl transition-colors text-lg">
                  Узнать цены
                </Link>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-6">
                {[
                  { value: '10M+', label: 'Пользователей' },
                  { value: '500M+', label: 'Проверок' },
                  { value: '99.9%', label: 'Доступность' },
                ].map((stat) => (
                  <div key={stat.label} className="text-center">
                    <div className="text-3xl font-bold text-white">{stat.value}</div>
                    <div className="text-sm text-primary-200 mt-1">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mock Report Preview */}
            <div className="lg:block hidden">
              <div className="bg-white rounded-2xl shadow-2xl p-6 text-gray-900">
                <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-100">
                  <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <div className="font-semibold text-sm">diplom_rabota.docx</div>
                    <div className="text-xs text-gray-500">Проверка завершена</div>
                  </div>
                  <div className="ml-auto">
                    <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-1 rounded-full">Готово</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-4">
                  {[
                    { label: 'Оригинальность', value: 78, color: 'text-green-600', bg: 'bg-green-50' },
                    { label: 'Заимствования', value: 14, color: 'text-red-600', bg: 'bg-red-50' },
                    { label: 'Цитирования', value: 8, color: 'text-amber-600', bg: 'bg-amber-50' },
                  ].map((item) => (
                    <div key={item.label} className={`${item.bg} rounded-xl p-3 text-center`}>
                      <div className={`text-2xl font-bold ${item.color}`}>{item.value}%</div>
                      <div className="text-xs text-gray-600 mt-1">{item.label}</div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <p className="text-xs text-gray-700 leading-relaxed">
                    <span className="bg-green-100 px-0.5">Введение рассматривает актуальность проблемы</span>{' '}
                    <span className="bg-red-100 px-0.5">исследования в области современной экономики</span>{' '}
                    <span className="bg-green-100 px-0.5">и её влияние на развитие общества.</span>
                  </p>
                  <p className="text-xs text-gray-500">3 источника найдено</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="bg-gray-50 py-8 border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap justify-center items-center gap-8 text-sm text-gray-600">
            {[
              { icon: Shield, text: 'SSL шифрование данных' },
              { icon: Award, text: 'Реестр отечественного ПО' },
              { icon: Users, text: 'Более 2000 университетов' },
              { icon: CheckCircle, text: 'GDPR совместимость' },
            ].map((badge) => (
              <div key={badge.text} className="flex items-center gap-2">
                <badge.icon className="w-5 h-5 text-primary-600" />
                <span className="font-medium">{badge.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20" id="about">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Возможности сервиса</h2>
            <p className="text-gray-600 max-w-2xl mx-auto text-lg">
              Комплексная проверка текстов с использованием современных алгоритмов анализа
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: Search,
                title: 'Поиск перефразирований',
                description: 'Алгоритм обнаруживает не только точные копии, но и перефразированные фрагменты текста с заменой синонимов.',
                color: 'bg-blue-50 text-blue-600'
              },
              {
                icon: Globe,
                title: 'Переведённые заимствования',
                description: 'Выявляем тексты, переведённые с иностранных языков: английского, немецкого, французского и других.',
                color: 'bg-purple-50 text-purple-600'
              },
              {
                icon: Eye,
                title: 'OCR для изображений',
                description: 'Распознаём текст на изображениях и проверяем его уникальность вместе с основным текстом документа.',
                color: 'bg-green-50 text-green-600'
              },
              {
                icon: Zap,
                title: 'Детектор ИИ-текста',
                description: 'Определяем тексты, написанные с помощью ChatGPT, Gemini и других генеративных ИИ-инструментов.',
                color: 'bg-amber-50 text-amber-600'
              },
              {
                icon: Shield,
                title: 'Анализ форматирования',
                description: 'Обнаруживаем скрытые символы, подмену кириллицы латиницей и другие способы обмануть систему.',
                color: 'bg-red-50 text-red-600'
              },
              {
                icon: TrendingUp,
                title: 'Подробная статистика',
                description: 'История всех проверок, динамика уникальности, сравнение версий документа и экспорт отчётов.',
                color: 'bg-indigo-50 text-indigo-600'
              }
            ].map((feature) => (
              <div key={feature.title} className="card hover:shadow-md transition-shadow">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${feature.color}`}>
                  <feature.icon className="w-6 h-6" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2 text-lg">{feature.title}</h3>
                <p className="text-gray-600 text-sm leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50" id="how-it-works">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Как это работает</h2>
            <p className="text-gray-600 text-lg">Получите отчёт за 4 простых шага</p>
          </div>

          <div className="grid md:grid-cols-4 gap-8 relative">
            <div className="hidden md:block absolute top-12 left-[18%] right-[18%] h-0.5 bg-primary-200 z-0"></div>

            {[
              { step: 1, icon: Users, title: 'Зарегистрируйтесь', desc: 'Создайте бесплатный аккаунт за 30 секунд' },
              { step: 2, icon: FileText, title: 'Загрузите документ', desc: 'Поддерживаем DOCX, PDF, TXT, RTF до 10 МБ' },
              { step: 3, icon: Zap, title: 'Дождитесь анализа', desc: 'Система проверит документ за 1–3 минуты' },
              { step: 4, icon: CheckCircle, title: 'Получите отчёт', desc: 'Скачайте подробный отчёт с источниками' },
            ].map((step) => (
              <div key={step.step} className="relative flex flex-col items-center text-center z-10">
                <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center shadow-lg border-2 border-primary-100 mb-4">
                  <div className="relative">
                    <step.icon className="w-8 h-8 text-primary-600" />
                    <div className="absolute -top-2 -right-2 w-5 h-5 bg-primary-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-bold">{step.step}</span>
                    </div>
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{step.title}</h3>
                <p className="text-sm text-gray-600">{step.desc}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link to="/register" className="btn-primary text-lg px-8 py-4">
              Начать бесплатно
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Тарифные планы</h2>
            <p className="text-gray-600 text-lg">Начните бесплатно, расширьте возможности по мере необходимости</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                name: 'Бесплатный',
                price: '0',
                period: '',
                checks: '3 проверки в месяц',
                features: ['Файлы до 5 МБ', 'Базовый отчёт', 'TXT, DOCX, PDF'],
                cta: 'Начать бесплатно',
                href: '/register',
                popular: false,
              },
              {
                name: 'Стандарт',
                price: '990',
                period: '₽/мес',
                checks: '100 проверок в месяц',
                features: ['Файлы до 10 МБ', 'Подробный отчёт', 'Все форматы', 'Детектор ИИ', 'Экспорт PDF'],
                cta: 'Выбрать план',
                href: '/register',
                popular: true,
              },
              {
                name: 'Профессиональный',
                price: '2990',
                period: '₽/мес',
                checks: 'Безлимит',
                features: ['Файлы до 50 МБ', 'Расширенный отчёт', 'API доступ', 'Приоритетная проверка', 'Корпоративный аккаунт'],
                cta: 'Выбрать план',
                href: '/register',
                popular: false,
              }
            ].map((plan) => (
              <div key={plan.name} className={`relative rounded-2xl border-2 p-8 ${
                plan.popular
                  ? 'border-primary-500 shadow-xl'
                  : 'border-gray-200 shadow-sm'
              }`}>
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="bg-primary-600 text-white text-sm font-semibold px-4 py-1.5 rounded-full">
                      Популярный
                    </span>
                  </div>
                )}

                <h3 className="text-xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                  <span className="text-gray-500 ml-1">{plan.period}</span>
                </div>
                <p className="text-primary-600 font-semibold mb-6">{plan.checks}</p>

                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm text-gray-700">
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link
                  to={plan.href}
                  className={`w-full text-center py-3 px-6 rounded-xl font-semibold transition-colors block ${
                    plan.popular
                      ? 'bg-primary-600 hover:bg-primary-700 text-white'
                      : 'border-2 border-primary-200 text-primary-700 hover:bg-primary-50'
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>

          <div className="text-center mt-8">
            <Link to="/pricing" className="text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1 justify-center">
              Подробное сравнение тарифов
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Часто задаваемые вопросы</h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item) => (
              <FAQItem key={item.question} {...item} />
            ))}
          </div>
        </div>
      </section>

      {/* Blog Preview */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Блог и новости</h2>
              <p className="text-gray-600">Советы, обновления и новости из мира академической честности</p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {BLOG_POSTS.map((post) => (
              <article key={post.title} className="card hover:shadow-md transition-shadow cursor-pointer">
                <div className="h-40 bg-gradient-to-br from-primary-100 to-primary-200 rounded-lg mb-4 flex items-center justify-center">
                  <BookOpen className="w-10 h-10 text-primary-400" />
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <span className="bg-primary-50 text-primary-700 text-xs font-semibold px-2.5 py-1 rounded-full">
                    {post.category}
                  </span>
                  <div className="flex items-center gap-1 text-xs text-gray-500">
                    <Clock className="w-3 h-3" />
                    {post.readTime}
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-2 leading-snug">{post.title}</h3>
                <p className="text-sm text-gray-600 mb-3 leading-relaxed">{post.excerpt}</p>
                <p className="text-xs text-gray-400">{post.date}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary-600 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Начните проверять документы уже сегодня
          </h2>
          <p className="text-primary-100 text-lg mb-8">
            Присоединитесь к миллионам пользователей, которые доверяют нашему сервису
          </p>
          <Link
            to="/register"
            className="bg-white text-primary-700 hover:bg-primary-50 font-bold px-10 py-4 rounded-xl text-lg transition-colors inline-flex items-center gap-2 shadow-lg"
          >
            Зарегистрироваться бесплатно
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
