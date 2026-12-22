// What the account routes accept. Strict: any other field (role, status, isAdmin, ...) is refused.
import { z } from 'zod';
import { search } from './product.js';

export const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address.'));

// A few passwords that guessing tools try first.
const COMMON = new Set(['password', 'password1', '12345678', '123456789', '1234567890', 'qwertyuiop', 'iloveyou', 'kadam123', 'welcome1', 'letmein1']);

// bcrypt reads only the first 72 bytes, so longer passwords are refused rather than silently cut.
// (Hindi letters take 3 bytes each.)
export const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Use at most 72 bytes (72 English letters, fewer in Hindi).')
  .refine((value) => !COMMON.has(value.toLowerCase()), 'This password is too easy to guess.');

const name = z.string().trim().min(1, 'Enter your name.').max(60);

export const signupBody = z
  .strictObject({ name, email, password: newPassword })
  .refine(({ email: address, password }) => password.toLowerCase() !== address, { path: ['password'], message: 'Do not use your email as the password.' });

// Login checks no rules: an old password must still work.
export const loginBody = z.strictObject({ email, password: z.string().min(1).max(200) });

export const changePasswordBody = z.strictObject({ currentPassword: z.string().min(1).max(200), newPassword });

export const updateMeBody = z.strictObject({ name });

// Admin customers list. The status is the only thing an admin may change on an account.
export const adminUsersQuery = z.strictObject({
  q: search(40).optional(),
  status: z.enum(['active', 'suspended']).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
export const adminUserPatch = z.strictObject({ status: z.enum(['active', 'suspended']) });
// Any text here: a malformed id must answer 404 like an unknown one, so the route checks its shape.
export const adminUserParams = z.strictObject({ id: z.string() });
