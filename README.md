# Антиплагиат — Сервис проверки уникальности текста

Полнофункциональный клон antiplagiat.ru с проверкой плагиата на основе алгоритма шинглов (5-gram Jaccard similarity), детектором ИИ-текста и анализом форматирования.

## Стек

| Слой | Технологии |
|------|-----------|
| Frontend | React 18, TypeScript, Tailwind CSS, Vite, TanStack Query |
| Backend | Node.js, Express, TypeScript, better-sqlite3 |
| Auth | JWT (7 дней), bcrypt (12 раундов) |
| Plagiarism | 5-gram shingling + Jaccard similarity |
| Production | Docker, Docker Compose, Nginx |

## Быстрый старт (разработка)

```bash
# 1. Установить зависимости
make install

# 2. Запустить (backend :3001 + frontend :5173)
make dev
```

Или вручную:

```bash
# Backend
cd backend
cp .env.example .env   # задайте JWT_SECRET
npm install
npm run dev

# Frontend (другой терминал)
cd frontend
cp .env.example .env
npm install
npm run dev
```

## Production (Docker)

```bash
# Запустить
make prod

# Или напрямую
docker compose up -d --build
```

Приложение будет доступно на `http://localhost`.

## Переменные окружения

### Backend (`backend/.env`)

| Переменная | Описание | По умолчанию |
|------------|----------|-------------|
| `PORT` | Порт сервера | `3001` |
| `JWT_SECRET` | Секретный ключ JWT (**обязательно сменить!**) | — |
| `DB_PATH` | Путь к SQLite базе | `./data/antiplaq.db` |
| `UPLOADS_PATH` | Директория загрузок | `./uploads` |
| `FRONTEND_URL` | URL фронтенда для CORS | `http://localhost:5173` |

### Frontend (`frontend/.env`)

| Переменная | Описание | По умолчанию |
|------------|----------|-------------|
| `VITE_API_URL` | URL API бэкенда | `/api` |

## Возможности

- **Регистрация и авторизация** — JWT-аутентификация
- **Загрузка документов** — TXT, DOCX, PDF, RTF (до 10 МБ)
- **Проверка на плагиат** — 5-gram Jaccard similarity против корпуса из 10 русскоязычных академических текстов и ранее загруженных документов
- **Детектор ИИ** — эвристика на основе однородности предложений и AI-переходов
- **Анализ форматирования** — выявление невидимых символов и подмены кириллицы латиницей
- **Отчёты** — SVG-диаграммы, цветная разметка текста, список источников, экспорт TXT
- **Личный кабинет** — список документов, статистика
- **Профиль** — смена имени, email, пароля, удаление аккаунта
- **Лендинг + Тарифы** — полноценные маркетинговые страницы

## API

```
POST   /api/auth/register       Регистрация
POST   /api/auth/login          Вход
GET    /api/auth/me             Текущий пользователь
PUT    /api/auth/profile        Обновить профиль
PUT    /api/auth/password       Сменить пароль
DELETE /api/auth/account        Удалить аккаунт

POST   /api/documents/upload    Загрузить и проверить документ
GET    /api/documents           Список документов
GET    /api/documents/:id       Один документ
DELETE /api/documents/:id       Удалить документ

GET    /api/reports/:documentId Отчёт о проверке
GET    /api/health              Health check
```
