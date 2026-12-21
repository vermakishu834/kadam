// npm run create-admin: makes (or updates) the admin from ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_NAME
// in backend/.env. Prints only the email, never the password. Weak passwords: a warning in
// development, a refusal in production.
import { env, isProduction } from '../src/config/env.js';
import { closeDb, connectDb } from '../src/config/db.js';
import { createAdmin } from '../src/services/admin.js';

const local = env.MONGODB_URI ? null : await (await import('../src/config/localDb.js')).startLocalDb();
try {
  await connectDb(env.MONGODB_URI ?? local.uri);
  const { action, email, weak } = await createAdmin(process.env, { production: isProduction });
  console.log(`Admin ${action}: ${email}`);
  if (weak.length) console.warn(`WARNING: the admin password is weak (${weak.join('; ')}). Use 16+ random characters before deploying.`);
  console.log('Now remove ADMIN_PASSWORD from backend/.env (it is no longer needed).');
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await closeDb();
  await local?.stop();
}
