// The Express app, without starting it: server.js starts it, the tests call it directly.
// The order matters. Each request passes, top to bottom:
//   id > security headers > CORS > only via Vercel > rate limit > JSON body (20 KB max) > operator check > cookies > CSRF > routes > 404 > errors
import express from 'express';
import cookieParser from 'cookie-parser';
import { cookieSettings } from './config/auth.js';
import { createSessions } from './services/sessions.js';
import { checkCsrf } from './middleware/csrf.js';
import { authRoutes } from './routes/auth.js';
import { meRoutes } from './routes/me.js';
import { productRoutes } from './routes/products.js';
import { cartRoutes } from './routes/cart.js';
import { wishlistRoutes } from './routes/wishlist.js';
import { orderRoutes } from './routes/orders.js';
import { designRoutes, shareRoutes } from './routes/designs.js';
import { adminRoutes } from './routes/admin.js';
import { crossOrigin, headers, noStore, onlyThroughVercel, rejectOperators, requestId, dropOddCookies } from './middleware/security.js';
import { everyRequest } from './middleware/rateLimits.js';
import { handleErrors, unknownRoute } from './middleware/errors.js';
import { healthRoutes } from './routes/health.js';
import { FILE, pictureStore } from './services/pictures.js';

// `routes`: extra routers, mounted before the 404 (the tests use it).
export function createApp({ env, dbReady, log = console, routes = [] }) {
  const app = express();
  app.disable('x-powered-by'); // do not advertise Express
  app.locals.log = log; // for securityEvent
  app.set('trust proxy', env.TRUST_PROXY); // see env.js before changing
  app.set('query parser', 'simple'); // ?a[b]=1 stays a plain string, never an object

  app.use(requestId, headers, noStore, crossOrigin(env.FRONTEND_ORIGIN), onlyThroughVercel(env.ORIGIN_SECRET), everyRequest());
  // Only JSON bodies, and small ones. Anything else arrives as no body and fails validation.
  app.use(express.json({ limit: '20kb', strict: true, type: 'application/json' }));
  app.use(rejectOperators);
  const cookies = cookieSettings(env.NODE_ENV === 'production');
  const sessions = createSessions({ secret: env.JWT_SECRET });
  app.use(cookieParser(), dropOddCookies, checkCsrf(cookies));

  app.use(healthRoutes({ dbReady }));
  app.use('/api/auth', authRoutes({ sessions, cookies }));
  app.use('/api/me', meRoutes({ sessions, cookies }));
  app.use('/api/products', productRoutes());
  app.use('/api/cart', cartRoutes({ sessions, cookies }));
  app.use('/api/wishlist', wishlistRoutes({ sessions, cookies }));
  app.use('/api/orders', orderRoutes({ sessions, cookies }));
  app.use('/api/designs', designRoutes({ sessions, cookies }));
  app.use('/api/share', shareRoutes());
  const pictures = pictureStore(env);
  app.use('/api/admin', adminRoutes({ sessions, cookies, pictures }));
  // Uploaded pictures kept on this computer (development without Cloudinary). Only names the server
  // made itself are served, from that one folder.
  if (pictures.mode === 'local') {
    app.get('/api/uploads/:file', (req, res, next) => {
      if (!FILE.test(req.params.file)) return next();
      res.set('Cache-Control', 'public, max-age=31536000, immutable');
      res.sendFile(req.params.file, { root: pictures.folder, dotfiles: 'deny' }, (err) => err && next());
    });
  }
  for (const router of routes) app.use(router);

  app.use(unknownRoute);
  app.use(handleErrors({ production: env.NODE_ENV === 'production', log }));
  return app;
}
