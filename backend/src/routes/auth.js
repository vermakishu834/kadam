// /api/auth: CSRF token, sign up, log in, refresh, log out, change password.
import { Router } from 'express';
import { HttpError } from '../lib/errors.js';
import { maskEmail } from '../lib/maskEmail.js';
import { securityEvent } from '../lib/securityLog.js';
import { User, publicUser } from '../models/User.js';
import { checkPassword, hashPassword } from '../services/passwords.js';
import { validate } from '../middleware/validate.js';
import { authenticate, currentLogin } from '../middleware/auth.js';
import { issueCsrf } from '../middleware/csrf.js';
import { limit, byEmail, byUser } from '../middleware/rateLimits.js';
import { OWN_EMAIL, changePasswordBody, loginBody, signupBody } from '../schemas/auth.js';

// One message for an unknown email and a wrong password: the answer must not tell which emails have accounts.
const WRONG = () => new HttpError(401, 'The email or password is wrong.');

export function authRoutes({ sessions, cookies }) {
  const router = Router();
  const setLogin = (res, { access, refresh }) => {
    res.cookie(cookies.access.name, access, cookies.access.options);
    res.cookie(cookies.refresh.name, refresh, cookies.refresh.options);
  };
  const clearLogin = (res) => {
    res.clearCookie(cookies.access.name, cookies.access.options);
    res.clearCookie(cookies.refresh.name, cookies.refresh.options);
  };

  router.get('/csrf', validate(), (req, res) => res.json({ csrfToken: issueCsrf(req, res, cookies) }));

  // "Who is logged in?", asked by the site on every visit. Always 200, so a visitor who is not logged
  // in meets no error. renew: no valid access cookie, but a refresh cookie came along (its path is
  // /api/auth), so POST /refresh may work. Reads only; changes nothing.
  router.get('/session', validate(), async (req, res) => {
    const login = await currentLogin(req, { sessions, cookies });
    res.json({ user: login ? publicUser(login.user) : null, renew: !login && Boolean(req.cookies?.[cookies.refresh.name]) });
  });

  router.post('/signup', limit({ minutes: 60, max: 10 }), validate({ body: signupBody }), async (req, res) => {
    const { name, email, password } = req.valid.body;
    if (await User.exists({ email })) throw new HttpError(409, 'An account with this email already exists. Log in instead.');
    // role and status are never taken from the request: every new account is an active customer.
    const user = await User.create({ name, email, passwordHash: await hashPassword(password) });
    setLogin(res, await sessions.start(user));
    res.status(201).json({ user: publicUser(user) });
  });

  router.post(
    '/login',
    limit({ minutes: 15, max: 30 }), // per address
    byEmail({ minutes: 15, max: 8 }), // per account, failures only: guessing one person's password is slow
    validate({ body: loginBody }),
    async (req, res) => {
      const { email, password } = req.valid.body;
      const user = await User.findOne({ email }).select('+passwordHash');
      if (!(await checkPassword(password, user?.passwordHash))) {
        securityEvent(req, 'login-failed', { email: maskEmail(email) });
        throw WRONG();
      }
      if (user.status !== 'active') throw new HttpError(403, 'This account is suspended.');
      setLogin(res, await sessions.start(user));
      res.json({ user: publicUser(user) });
    },
  );

  router.post('/refresh', limit({ minutes: 15, max: 60 }), validate(), async (req, res) => {
    const token = req.cookies?.[cookies.refresh.name];
    const result = token ? await sessions.rotate(token) : { status: 'invalid' };
    if (result.status === 'stale') throw new HttpError(409, 'Already refreshed. Try again.');
    if (result.reuse) securityEvent(req, 'refresh-reuse');
    if (result.status !== 'ok') {
      clearLogin(res);
      throw new HttpError(401, 'Log in again.');
    }
    setLogin(res, result.tokens);
    res.json({ user: publicUser(result.user) });
  });

  // Works with an expired access token too: the refresh token names the login to end.
  router.post('/logout', validate(), async (req, res) => {
    const token = req.cookies?.[cookies.refresh.name];
    const family = (token && (await sessions.familyOf(token))) || sessions.readAccess(req.cookies?.[cookies.access.name] ?? '')?.fam;
    if (family) await sessions.endFamily(family, 'logout');
    clearLogin(res);
    res.status(204).end();
  });

  // Ends every login of the account (a thief who knew the old password is out), then starts a new one here.
  router.post('/change-password', authenticate({ sessions, cookies }), byUser({ minutes: 15, max: 6 }), validate({ body: changePasswordBody }), async (req, res) => {
    const { currentPassword, newPassword } = req.valid.body;
    const user = await User.findById(req.user.id).select('+passwordHash');
    if (!(await checkPassword(currentPassword, user.passwordHash))) {
      securityEvent(req, 'password-check-failed', { email: maskEmail(user.email) });
      throw new HttpError(403, 'Your current password is wrong.');
    }
    // Signup's rule; here the email is the account's, not part of the body, so the schema cannot check it.
    if (newPassword.toLowerCase() === user.email) throw new HttpError(400, 'Some of the request is not valid.', [{ field: 'body.newPassword', message: OWN_EMAIL }]);
    user.passwordHash = await hashPassword(newPassword);
    user.passwordChangedAt = new Date();
    await user.save();
    await sessions.endAllFor(user._id, 'password');
    setLogin(res, await sessions.start(user));
    res.json({ user: publicUser(user) });
  });

  return router;
}
