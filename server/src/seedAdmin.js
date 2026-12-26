import bcrypt from 'bcryptjs';
import User from './models/User.js';

export async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log('Admin seed skipped: ADMIN_EMAIL or ADMIN_PASSWORD not set');
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    existing.role = 'admin';
    existing.passwordHash = await bcrypt.hash(password, 10);
    existing.name = 'Admin';
    await existing.save();
    return;
  }

  await User.create({
    name: 'Admin',
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(password, 10),
    role: 'admin',
  });
  console.log('Admin user created');
}