// /api/me: your own account. There is no user id in the address: it is always the caller's.
//   GET, PATCH /api/me                              name
//   GET, POST /api/me/addresses, PATCH, DELETE /api/me/addresses/:id   at most 5
import { Router } from 'express';
import mongoose from 'mongoose';
import { HttpError, notFound } from '../lib/errors.js';
import { User, publicAddress, publicUser } from '../models/User.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { updateMeBody } from '../schemas/auth.js';
import { MOST_ADDRESSES, address, addressParams, addressPatch } from '../schemas/order.js';

export function meRoutes({ sessions, cookies }) {
  const router = Router();
  router.use(authenticate({ sessions, cookies }));

  router.get('/', validate(), (req, res) => res.json({ user: publicUser(req.user) }));

  router.patch('/', validate({ body: updateMeBody }), async (req, res) => {
    req.user.name = req.valid.body.name;
    await req.user.save();
    res.json({ user: publicUser(req.user) });
  });

  const addresses = (user) => ({ addresses: user.addresses.map(publicAddress) });
  // The address is looked up inside the caller's own list: another person's id is just "not found".
  const own = (req) => req.user.addresses.id(req.valid.params.id) ?? (() => { throw notFound('That address'); })();

  router.get('/addresses', validate(), (req, res) => res.json(addresses(req.user)));

  router.post('/addresses', validate({ body: address }), async (req, res) => {
    // Add only while the list has room, in one atomic step.
    const user = await User.findOneAndUpdate(
      { _id: req.user._id, [`addresses.${MOST_ADDRESSES - 1}`]: mongoose.trusted({ $exists: false }) },
      { $push: { addresses: req.valid.body } },
      { returnDocument: 'after' },
    );
    if (!user) throw new HttpError(409, `You can keep at most ${MOST_ADDRESSES} addresses.`);
    res.status(201).json(addresses(user));
  });

  router.patch('/addresses/:id', validate({ params: addressParams, body: addressPatch }), async (req, res) => {
    own(req).set(req.valid.body);
    await req.user.save();
    res.json(addresses(req.user));
  });

  router.delete('/addresses/:id', validate({ params: addressParams }), async (req, res) => {
    own(req).deleteOne();
    await req.user.save();
    res.json(addresses(req.user));
  });

  return router;
}
