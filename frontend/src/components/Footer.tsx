import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, Mail, Phone, MapPin } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Column 1: Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white">Антиплагиат</span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">
              Ведущий сервис проверки текстов на уникальность в России. Более 10 млн пользователей доверяют нам.
            </p>
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>Зарегистрировано в реестре ПО</span>
            </div>
          </div>

          {/* Column 2: Services */}
          <div>
            <h3 className="text-white font-semibold mb-4">Сервисы</h3>
            <ul className="space-y-2">
              {[
                { label: 'Проверка текста', href: '/check' },
                { label: 'Тарифы', href: '/pricing' },
                { label: 'API для разработчиков', href: '#' },
                { label: 'Для организаций', href: '#' },
                { label: 'Корпоративный доступ', href: '#' },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    to={item.href}
                    className="text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Company */}
          <div>
            <h3 className="text-white font-semibold mb-4">Компания</h3>
            <ul className="space-y-2">
              {[
                { label: 'О сервисе', href: '/#about' },
                { label: 'Новости', href: '#' },
                { label: 'Блог', href: '#' },
                { label: 'Партнёры', href: '#' },
                { label: 'Карьера', href: '#' },
                { label: 'Контакты', href: '#contact' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.href}
                    className="text-sm text-gray-400 hover:text-white transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact */}
          <div>
            <h3 className="text-white font-semibold mb-4">Контакты</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-sm text-gray-400">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0 text-gray-500" />
                <span>Москва, ул. Охотный Ряд, д. 1</span>
              </li>
              <li className="flex items-center gap-2 text-sm text-gray-400">
                <Phone className="w-4 h-4 flex-shrink-0 text-gray-500" />
                <a href="tel:+74951234567" className="hover:text-white transition-colors">
                  +7 (495) 123-45-67
                </a>
              </li>
              <li className="flex items-center gap-2 text-sm text-gray-400">
                <Mail className="w-4 h-4 flex-shrink-0 text-gray-500" />
                <a href="mailto:support@antiplaq.ru" className="hover:text-white transition-colors">
                  support@antiplaq.ru
                </a>
              </li>
            </ul>

            <div className="mt-6">
              <h4 className="text-white font-medium text-sm mb-3">Поддержка</h4>
              <p className="text-sm text-gray-400">Пн–Пт: 9:00–18:00 МСК</p>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-10 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-sm text-gray-500">
            © {new Date().getFullYear()} Антиплагиат. Все права защищены.
          </p>
          <div className="flex items-center gap-6">
            <Link to="#" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">
              Политика конфиденциальности
            </Link>
            <Link to="#" className="text-sm text-gray-500 hover:text-gray-300 transition-colors">
              Пользовательское соглашение
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
