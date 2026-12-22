// Every setting the server reads from the environment, checked once at start.
// A wrong or missing value stops the server with the setting's name (never its value).
import { randomBytes } from 'node:crypto';
import { z } from 'zod';

// An empty line in .env (`MONGODB_URI=`) means "not set".
const optional = (schema) => z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    // Empty in development: a private local database starts by itself (see localDb.js).
    MONGODB_URI: optional(z.string().regex(/^mongodb(\+srv)?:\/\/\S+$/, 'must start with mongodb:// or mongodb+srv://')),
    // The only site allowed to call the API from a browser.
    FRONTEND_ORIGIN: z.url({ protocol: /^https?$/ }).default('http://localhost:5173'),
    // How many proxies stand in front of the server. Wrong values let anyone fake their IP address
    // (and so dodge rate limits): 0 locally, set at deployment after checking the real headers.
    TRUST_PROXY: z.coerce.number().int().min(0).max(3).default(0),
    // The same value is set on Vercel, which adds it to every /api request it passes on. In
    // production the API refuses requests without it, so nobody can skip Vercel and fake an address.
    ORIGIN_SECRET: optional(z.string().min(32, 'must be at least 32 characters')),
    // Signs the 15-minute login tokens. Long and random; never the example value.
    // Picture uploads (admin). All three or none: without them development keeps uploads in
    // backend/.data/uploads, and production refuses uploads. The secret never reaches the browser.
    CLOUDINARY_CLOUD_NAME: optional(z.string().regex(/^[a-z0-9_-]{1,64}$/i)),
    CLOUDINARY_API_KEY: optional(z.string().regex(/^\d{6,20}$/, 'must be digits')),
    CLOUDINARY_API_SECRET: optional(z.string().min(16)),
    JWT_SECRET: optional(z.string().min(32, 'must be at least 32 characters').refine((value) => !/change|example|secret/i.test(value), 'is still an example value')),
  })
  .superRefine((env, ctx) => {
    const cloud = [env.CLOUDINARY_CLOUD_NAME, env.CLOUDINARY_API_KEY, env.CLOUDINARY_API_SECRET].filter(Boolean).length;
    if (cloud && cloud < 3) ctx.addIssue({ code: 'custom', path: ['CLOUDINARY_API_SECRET'], message: 'set all three CLOUDINARY_ values, or none' });
    if (env.NODE_ENV !== 'production') return;
    if (!env.JWT_SECRET) ctx.addIssue({ code: 'custom', path: ['JWT_SECRET'], message: 'is required in production' });
    if (!env.ORIGIN_SECRET) ctx.addIssue({ code: 'custom', path: ['ORIGIN_SECRET'], message: 'is required in production' });
    if (!env.MONGODB_URI) ctx.addIssue({ code: 'custom', path: ['MONGODB_URI'], message: 'is required in production' });
    if (!env.FRONTEND_ORIGIN.startsWith('https://')) ctx.addIssue({ code: 'custom', path: ['FRONTEND_ORIGIN'], message: 'must use https in production' });
  });

export function readEnv(source = process.env) {
  const result = schema.safeParse(source);
  if (result.success) {
    // Outside production a missing secret is made up at start: logins then last until the next restart.
    const secret = result.data.JWT_SECRET ?? randomBytes(48).toString('base64url');
    return Object.freeze({ ...result.data, JWT_SECRET: secret });
  }
  const problems = result.error.issues.map(({ path, message }) => `  ${path.join('.')}: ${message}`).join('\n');
  throw new Error(`The server settings are wrong:\n${problems}\nSee backend/.env.example.`);
}

export const env = readEnv();
export const isProduction = env.NODE_ENV === 'production';
