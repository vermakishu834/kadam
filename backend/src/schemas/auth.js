// What the account routes accept. Strict: any other field (role, status, isAdmin, ...) is refused.
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { search } from './product.js';

export const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address.'));

// Passwords that guessing tools try first: a local list, one per line, small letters.
const COMMON = new Set(readFileSync(new URL('../data/common-passwords.txt', import.meta.url), 'utf8').split(/\r?\n/).filter(Boolean));
// Straight runs along the digits, the alphabet or the keyboard rows, forwards or backwards.
const RUNS = ['0123456789'.repeat(8), 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiopasdfghjklzxcvbnm'];
const BACKWARDS = RUNS.map((run) => [...run].reverse().join(''));

function guessable(password) {
  if (password.length < 8) return false; // the length message says it better
  const value = password.toLowerCase();
  return COMMON.has(value) || /^(.)\1*$/su.test(value) || [...RUNS, ...BACKWARDS].some((run) => run.includes(value));
}

// bcrypt reads only the first 72 bytes, so longer passwords are refused rather than silently cut.
// (Hindi letters take 3 bytes each.)
export const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters.')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Use at most 72 bytes (72 English letters, fewer in Hindi).')
  .refine((value) => !guessable(value), 'This password is too easy to guess.');

export const OWN_EMAIL = 'Do not use your email as the password.';

const name = z.string().trim().min(1, 'Enter your name.').max(60);

export const signupBody = z
  .strictObject({ name, email, password: newPassword })
  .refine(({ email: address, password }) => password.toLowerCase() !== address, { path: ['password'], message: OWN_EMAIL });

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
