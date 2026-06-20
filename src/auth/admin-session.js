import crypto from 'crypto';
import { supabase } from './supabase-auth.js';
import config from '../config.js';

const SECRET = config.secret;

export function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token) {
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;

  const expected = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  if (sig !== expected) return null;

  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString());
  } catch {
    return null;
  }
}

export async function requireAdminAuth(req, res, next) {
  const token = req.cookies?.admin_token;

  if (!token) {
    return res.redirect('/login');
  }

  const payload = verifyToken(token);
  if (!payload) {
    res.clearCookie('admin_token');
    return res.redirect('/login');
  }

  try {
    const { data: { user }, error } = await supabase.auth.admin.getUserById(payload.userId);

    if (error || !user) {
      res.clearCookie('admin_token');
      return res.redirect('/login');
    }

    const role = user.app_metadata?.role || 'readonly';
    if (!config.auth.allowedRoles.includes(role)) {
      return res.status(403).send('Access denied: insufficient role');
    }

    req.adminUser = {
      id: user.id,
      email: user.email,
      role,
    };

    next();
  } catch (err) {
    console.error('Auth error:', err.message);
    res.clearCookie('admin_token');
    return res.redirect('/login');
  }
}
