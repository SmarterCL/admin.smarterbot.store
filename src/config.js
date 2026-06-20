import dotenv from 'dotenv';
dotenv.config();

export default {
  port: parseInt(process.env.ADMIN_PORT || '3050', 10),
  secret: process.env.ADMIN_SECRET,

  database: {
    url: process.env.DATABASE_URL,
    poolingUrl: process.env.DATABASE_URL_POOLING,
  },

  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  },

  services: {
    waha: {
      internalUrl: process.env.WAHA_INTERNAL_URL || 'http://waha:3000',
      apiKey: process.env.WAHA_API_KEY,
    },
    chatwoot: {
      internalUrl: process.env.CHATWOOT_INTERNAL_URL || 'http://chatwoot:3000',
      apiToken: process.env.CHATWOOT_API_TOKEN,
      accountId: process.env.CHATWOOT_ACCOUNT_ID || '1',
    },
    n8n: {
      internalUrl: process.env.N8N_INTERNAL_URL || 'http://smarter-n8n:5678',
      apiKey: process.env.N8N_API_KEY,
    },
    smarterApi: {
      internalUrl: process.env.SMARTER_API_INTERNAL_URL || 'http://localhost:8090',
      serviceKey: process.env.SMARTER_API_SERVICE_KEY,
    },
  },

  auth: {
    adminEmail: process.env.ADMIN_EMAIL || 'admin@smarterbot.store',
    adminPassword: process.env.ADMIN_PASSWORD,
    allowedRoles: ['superadmin', 'operator', 'readonly'],
  },
};
