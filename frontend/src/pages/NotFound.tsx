import React from 'react';
import { Link } from 'react-router-dom';
import { FileSearch, Home, ArrowLeft } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />

      <main className="flex-1 flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="w-24 h-24 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <FileSearch className="w-12 h-12 text-primary-600" />
          </div>

          <h1 className="text-6xl font-black text-gray-900 mb-2">404</h1>
          <h2 className="text-2xl font-bold text-gray-700 mb-3">Страница не найдена</h2>
          <p className="text-gray-500 mb-8">
            Запрашиваемая страница не существует или была перемещена.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => window.history.back()}
              className="btn-outline"
            >
              <ArrowLeft className="w-4 h-4" />
              Назад
            </button>
            <Link to="/" className="btn-primary">
              <Home className="w-4 h-4" />
              На главную
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
