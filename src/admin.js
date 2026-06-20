import AdminJS from 'adminjs';
import { Database, Resource } from '@adminjs/prisma';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

AdminJS.registerAdapter({ Database, Resource });

const NAV_MAP = {
  // CRM
  person: { name: 'CRM', icon: 'User' },
  company: { name: 'CRM', icon: 'User' },
  channel_identity: { name: 'CRM', icon: 'User' },
  lead_score: { name: 'CRM', icon: 'User' },
  crm_lead: { name: 'CRM', icon: 'User' },
  intent: { name: 'CRM', icon: 'User' },
  tag: { name: 'CRM', icon: 'User' },
  person_tag: { name: 'CRM', icon: 'User' },
  conversation: { name: 'CRM', icon: 'User' },
  interaction: { name: 'CRM', icon: 'User' },
  crm_event_log: { name: 'CRM', icon: 'User' },
  vertical: { name: 'CRM', icon: 'User' },

  // Billing
  plan: { name: 'Billing', icon: 'Money' },
  product: { name: 'Billing', icon: 'Money' },
  customer: { name: 'Billing', icon: 'Money' },
  deal: { name: 'Billing', icon: 'Money' },
  proposal: { name: 'Billing', icon: 'Money' },
  subscription: { name: 'Billing', icon: 'Money' },
  payment: { name: 'Billing', icon: 'Money' },
  coupon: { name: 'Billing', icon: 'Money' },
  crm_pipeline_stage: { name: 'Billing', icon: 'Money' },
  lead_source: { name: 'Billing', icon: 'Money' },

  // Operations
  task_queue: { name: 'Operations', icon: 'Gear' },
  workers_registry: { name: 'Operations', icon: 'Gear' },
  tenants: { name: 'Operations', icon: 'Gear' },

  // Hidden
  appointments: null,
  leads_trigger: null,
  sync_log: null,
};

export async function createAdmin() {
  const db = new Database({ client: prisma });
  const allResources = db.resources();

  const resources = allResources.map((resource) => {
    const resourceId = resource.id();
    const nav = NAV_MAP[resourceId];
    const options = nav ? { navigation: nav } : { navigation: { name: null } };
    if (resourceId === 'crm_event_log') {
      options.properties = { data: { type: 'mixed' } };
    }
    return { resource, options };
  });

  const admin = new AdminJS({
    resources,
    branding: {
      companyName: 'SmarterOS',
      logo: '/smarteros-logo.svg',
      favicon: '/smarteros-favicon.ico',
      theme: {
        colors: {
          primary100: '#1a56db',
          primary80: '#3b82f6',
          primary60: '#60a5fa',
          primary40: '#93c5fd',
          primary20: '#bfdbfe',
          accent: '#10b981',
          grey100: '#111827',
          grey80: '#1f2937',
          grey60: '#4b5563',
        },
      },
    },
    locale: {
      language: 'en',
      translations: {
        en: {
          messages: {
            loginWelcome: 'SmarterOS Control Plane',
          },
        },
      },
    },
  });

  return admin;
}

export { prisma };
