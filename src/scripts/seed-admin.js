import { createClient } from '@supabase/supabase-js';
import config from '../config.js';

const supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey);

async function seedAdmin() {
  const email = config.auth.adminEmail;
  const password = config.auth.adminPassword;

  console.log(`Creating admin user: ${email}`);

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: 'superadmin' },
  });

  if (error) {
    if (error.message.includes('already registered') || error.message.includes('User already registered')) {
      console.log('Admin user already exists. Updating role...');
      const { data: updateData, error: updateError } = await supabase.auth.admin.updateUserById(
        data?.user?.id || '',
        { app_metadata: { role: 'superadmin' } }
      );
      if (updateError) {
        console.error('Failed to update role:', updateError.message);
        process.exit(1);
      }
      console.log('Admin role updated to superadmin ✅');
    } else {
      console.error('Failed to create admin:', error.message);
      process.exit(1);
    }
  } else {
    console.log('Admin user created ✅');
    console.log(`  Email: ${email}`);
    console.log(`  Role:  superadmin`);
    console.log(`  ID:    ${data.user.id}`);
  }

  process.exit(0);
}

seedAdmin();
