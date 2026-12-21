// /api/me: your own account. There is no user id in the address: it is always the caller's.
// (Addresses arrive with checkout in step 4.5.)
import { Router } from 'express';
import { publicUser } from '../models/User.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { updateMeBody } from '../schemas/auth.js';

export function meRoutes({ sessions, cookies }) {
  const router = Router();
  router.use(authenticate({ sessions, cookies }));

  router.get('/', validate(), (req, res) => res.json({ user: publicUser(req.user) }));

  router.patch('/', validate({ body: updateMeBody }), async (req, res) => {
    req.user.name = req.valid.body.name;
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  });

  return router;
}
