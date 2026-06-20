import express from 'express';
import cors from 'cors';
import AdminJSExpress from '@adminjs/express';
import bcrypt from 'bcryptjs';
import { createAdmin } from './admin.js';
import { requireAdminAuth, signToken } from './auth/admin-session.js';
import { supabase } from './auth/supabase-auth.js';
import { PrismaClient } from '@prisma/client';
import config from './config.js';

const prisma = new PrismaClient();

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Simple cookie parser (ESM-compatible, no external dep)
app.use((req, res, next) => {
  const cookieHeader = req.headers.cookie || '';
  req.cookies = Object.fromEntries(
    cookieHeader.split(';').map(c => {
      const [k, ...v] = c.trim().split('=');
      return [k, v.join('=')];
    }).filter(([k]) => k)
  );
  next();
});

async function start() {
  const admin = await createAdmin();

  // Redirect root to login
  app.get('/', (req, res) => res.redirect('/login'));

  // Login page
  app.get('/login', (req, res) => {
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>SmarterOS Control Plane — Login</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                 background: #0f172a; color: #e2e8f0; display: flex; justify-content: center; align-items: center; min-height: 100vh; }
          .card { background: #1e293b; border-radius: 12px; padding: 40px; width: 400px; box-shadow: 0 8px 32px rgba(0,0,0,0.4); }
          h1 { font-size: 24px; margin-bottom: 8px; color: #3b82f6; }
          p.subtitle { font-size: 14px; color: #94a3b8; margin-bottom: 24px; }
          label { font-size: 13px; color: #94a3b8; margin-bottom: 4px; display: block; }
          input { width: 100%; padding: 12px; border: 1px solid #334155; border-radius: 8px; background: #0f172a; color: #e2e8f0; font-size: 15px; margin-bottom: 16px; }
          input:focus { outline: none; border-color: #3b82f6; }
          button { width: 100%; padding: 12px; background: #3b82f6; color: white; border: none; border-radius: 8px; font-size: 15px; cursor: pointer; }
          button:hover { background: #2563eb; }
          .error { color: #f87171; font-size: 13px; margin-bottom: 12px; display: none; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>SmarterOS</h1>
          <p class="subtitle">Control Plane Login</p>
          <div class="error" id="error"></div>
          <form id="loginForm">
            <label>Email</label>
            <input type="email" id="email" required placeholder="admin@smarterbot.store" autocomplete="email">
            <label>Password</label>
            <input type="password" id="password" required placeholder="Password" autocomplete="current-password">
            <button type="submit">Sign In</button>
          </form>
        </div>
        <script>
          document.getElementById('loginForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const errEl = document.getElementById('error');
            errEl.style.display = 'none';
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            try {
              const res = await fetch('/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
              });
              if (!res.ok) {
                const data = await res.json();
                errEl.textContent = data.error || 'Login failed';
                errEl.style.display = 'block';
                return;
              }
              const data = await res.json();
              document.cookie = 'admin_token=' + data.token + '; path=/; max-age=86400; SameSite=Lax';
              window.location.href = '/admin';
            } catch (err) {
              errEl.textContent = 'Network error';
              errEl.style.display = 'block';
            }
          });
        </script>
      </body>
      </html>
    `);
  });

  // Auth endpoint — admin-only auth via Supabase admin API + bcrypt password check
  app.post('/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
      // Look up user via admin API
      const { data: { users }, error: listError } = await supabase.auth.admin.listUsers({ filter: { email } });
      if (listError || !users?.length) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const user = users[0];
      const role = user.app_metadata?.role || 'readonly';
      if (!config.auth.allowedRoles.includes(role)) {
        return res.status(403).json({ error: 'Access denied: insufficient role' });
      }

      // Verify password via bcrypt against auth.users.encrypted_password
      const hashResult = await prisma.$queryRawUnsafe(
        `SELECT encrypted_password FROM auth.users WHERE id = '${user.id}'::uuid`
      );
      const hash = hashResult?.[0]?.encrypted_password;
      if (!hash || !await bcrypt.compare(password, hash)) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Sign a HMAC token with userId + role for admin panel session
      const token = signToken({ userId: user.id, email, role, ts: Date.now() });

      return res.json({ token, role });
    } catch (err) {
      console.error('Login error:', err.message);
      return res.status(500).json({ error: 'Internal auth error' });
    }
  });

  // Auth logout
  app.post('/auth/logout', (req, res) => {
    res.clearCookie('admin_token');
    res.redirect('/login');
  });

  // AdminJS routes (protected)
  const adminRouter = AdminJSExpress.buildRouter(admin);
  app.use('/admin', requireAdminAuth, adminRouter);

  // Health check (no auth)
  app.get('/health', (req, res) => {
    res.json({ status: 'ok', service: 'smarteros-control-plane', version: '1.0.0' });
  });

  app.listen(config.port, () => {
    console.log(`SmarterOS Control Plane running on port ${config.port}`);
    console.log(`Admin panel: http://localhost:${config.port}/admin`);
    console.log(`Login page:  http://localhost:${config.port}/login`);
  });
}

start().catch((err) => {
  console.error('Failed to start:', err);
  process.exit(1);
});
