import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import db from '../services/db';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'antiplaq_secret_key_change_in_production';
const JWT_EXPIRES_IN = '7d';

function generateToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Все поля обязательны для заполнения' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Пароль должен содержать не менее 6 символов' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Некорректный формат email' });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      return res.status(409).json({ error: 'Пользователь с таким email уже существует' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const userId = uuidv4();

    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, plan, checks_used, checks_limit)
      VALUES (?, ?, ?, ?, 'free', 0, 3)
    `).run(userId, email.toLowerCase(), passwordHash, name);

    const token = generateToken(userId, email);
    const user = db.prepare('SELECT id, email, name, plan, checks_used, checks_limit, created_at FROM users WHERE id = ?').get(userId);

    res.status(201).json({ token, user });
  } catch (err: any) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Ошибка сервера при регистрации' });
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email и пароль обязательны' });
    }

    const user = db.prepare(`
      SELECT id, email, password_hash, name, plan, checks_used, checks_limit, created_at
      FROM users WHERE email = ?
    `).get(email.toLowerCase()) as any;

    if (!user) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const token = generateToken(user.id, user.email);
    const { password_hash, ...userWithoutPassword } = user;

    res.json({ token, user: userWithoutPassword });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Ошибка сервера при входе' });
  }
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const user = db.prepare(`
      SELECT id, email, name, plan, checks_used, checks_limit, created_at
      FROM users WHERE id = ?
    `).get(req.userId) as any;

    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    res.json({ user });
  } catch (err: any) {
    console.error('Me error:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// PUT /api/auth/profile
router.put('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { name, email } = req.body;

    if (!name && !email) {
      return res.status(400).json({ error: 'Укажите хотя бы одно поле для обновления' });
    }

    if (name && name.trim().length < 2) {
      return res.status(400).json({ error: 'Имя должно содержать не менее 2 символов' });
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Некорректный формат email' });
    }

    if (email) {
      const existing = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email.toLowerCase(), req.userId!);
      if (existing) {
        return res.status(409).json({ error: 'Этот email уже используется другим пользователем' });
      }
    }

    const current = db.prepare('SELECT name, email FROM users WHERE id = ?').get(req.userId!) as any;
    if (!current) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    db.prepare(`
      UPDATE users SET
        name = ?,
        email = ?
      WHERE id = ?
    `).run(
      name?.trim() || current.name,
      email?.toLowerCase() || current.email,
      req.userId
    );

    const updated = db.prepare('SELECT id, email, name, plan, checks_used, checks_limit, created_at FROM users WHERE id = ?').get(req.userId!) as any;

    res.json({ user: updated });
  } catch (err: any) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Ошибка обновления профиля' });
  }
});

// PUT /api/auth/password
router.put('/password', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Укажите текущий и новый пароль' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Новый пароль должен содержать не менее 6 символов' });
    }

    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.userId!) as any;
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const passwordValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!passwordValid) {
      return res.status(401).json({ error: 'Неверный текущий пароль' });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, req.userId!);

    res.json({ success: true });
  } catch (err: any) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'Ошибка изменения пароля' });
  }
});

// DELETE /api/auth/account
router.delete('/account', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ error: 'Для удаления аккаунта введите пароль' });
    }

    const user = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.userId!) as any;
    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const passwordValid = await bcrypt.compare(password, user.password_hash);
    if (!passwordValid) {
      return res.status(401).json({ error: 'Неверный пароль' });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(req.userId!);

    res.json({ success: true });
  } catch (err: any) {
    console.error('Delete account error:', err);
    res.status(500).json({ error: 'Ошибка удаления аккаунта' });
  }
});

// POST /api/auth/bypass-login
// Admin-only quick login via secret token (no password needed).
// Set ADMIN_BYPASS_TOKEN env var on Railway. Keep it secret.
router.post('/bypass-login', async (req: Request, res: Response) => {
  try {
    const BYPASS_TOKEN = process.env.ADMIN_BYPASS_TOKEN;

    if (!BYPASS_TOKEN) {
      return res.status(404).json({ error: 'Не найдено' });
    }

    const { token, email } = req.body;

    if (!token || token !== BYPASS_TOKEN) {
      return res.status(401).json({ error: 'Неверный токен' });
    }

    if (!email) {
      return res.status(400).json({ error: 'Email обязателен' });
    }

    const user = db.prepare(`
      SELECT id, email, name, plan, checks_used, checks_limit, created_at
      FROM users WHERE email = ?
    `).get((email as string).toLowerCase()) as any;

    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const jwtToken = generateToken(user.id, user.email);
    res.json({ token: jwtToken, user });
  } catch (err: any) {
    console.error('Bypass login error:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;
