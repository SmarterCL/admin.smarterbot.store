import { createClient } from '@supabase/supabase-js';
import config from '../config.js';

const supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
  realtime: { options: { skipInit: true } },
});

const ALLOWED_ROLES = config.auth.allowedRoles;

export function requireAdminAuth(express) {
  return async (req, res, next) => {
    const token = req.cookies?.admin_token || req.headers?.authorization?.replace('Bearer ', '');

    if (!token) {
      return res.redirect('/login');
    }

    try {
      const { data: { user }, error } = await supabase.auth.getUser(token);

      if (error || !user) {
        return res.redirect('/login');
      }

      const role = user.app_metadata?.role || user.user_metadata?.role || 'readonly';

      if (!ALLOWED_ROLES.includes(role)) {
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
      return res.redirect('/login');
    }
  };
}

export { supabase };
