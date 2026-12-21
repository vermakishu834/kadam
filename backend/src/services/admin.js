// Making the admin account. There is no signup for admins and no default password: the owner puts a
// strong one in backend/.env and runs `npm run create-admin`. Running it again changes the password
// (and ends every login of that account) or promotes an existing account to admin.
import { z } from 'zod';
import { email as emailRule, newPassword } from '../schemas/auth.js';
import { User } from '../models/User.js';
import { Session } from '../models/Session.js';
import { hashPassword } from './passwords.js';

export const adminSettings = z.strictObject({
  ADMIN_NAME: z.string().trim().min(1).max(60).default('KADAM admin'),
  ADMIN_EMAIL: emailRule,
  ADMIN_PASSWORD: newPassword,
});

// Why a password is weak, in words the owner can act on. Empty: strong enough.
export function weaknesses(password, email = '') {
  const found = [];
  if (password.length < 16) found.push('shorter than 16 characters');
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((kind) => kind.test(password)).length;
  if (kinds < 3) found.push('uses fewer than 3 kinds of character (small letters, capitals, digits, symbols)');
  if (/kadam|admin|password|example|change/i.test(password)) found.push('contains a guessable word (kadam, admin, password, example, change)');
  const local = email.split('@')[0];
  if (local.length >= 3 && password.toLowerCase().includes(local.toLowerCase())) found.push('contains the email name');
  if (/(.)\1{3,}/.test(password)) found.push('repeats one character 4 times or more');
  return found;
}

// Creates or updates the admin. In production a weak password is refused; elsewhere it is a warning.
export async function createAdmin(source, { production = false } = {}) {
  const parsed = adminSettings.safeParse({ ADMIN_NAME: source.ADMIN_NAME || undefined, ADMIN_EMAIL: source.ADMIN_EMAIL ?? '', ADMIN_PASSWORD: source.ADMIN_PASSWORD ?? '' });
  if (!parsed.success) {
    const problems = parsed.error.issues.map(({ path, message }) => `  ${path.join('.')}: ${message}`).join('\n');
    throw new Error(`The admin settings in backend/.env are wrong:\n${problems}`);
  }
  const { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = parsed.data;
  const weak = weaknesses(password, email);
  if (weak.length && production) throw new Error(`ADMIN_PASSWORD is too weak for production: ${weak.join('; ')}.`);

  const passwordHash = await hashPassword(password);
  const existing = await User.findOne({ email });
  if (existing) {
    existing.set({ role: 'admin', status: 'active', passwordHash, passwordChangedAt: new Date() });
    await existing.save();
    await Session.deleteMany({ userId: existing._id }); // old logins of this account end now
    return { action: 'updated', email, weak };
  }
  await User.create({ name, email, passwordHash, role: 'admin' });
  return { action: 'created', email, weak };
}
