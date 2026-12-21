// The Express app, without starting it: server.js starts it, the tests call it directly.
// The order matters. Each request passes, top to bottom:
//   id > security headers > CORS > rate limit > JSON body (20 KB max) > operator check > routes > 404 > errors
import express from 'express';
import { crossOrigin, headers, noStore, rejectOperators, requestId } from './middleware/security.js';
import { everyRequest } from './middleware/rateLimits.js';
import { handleErrors, unknownRoute } from './middleware/errors.js';
import { healthRoutes } from './routes/health.js';

// `routes`: extra routers, mounted before the 404 (the tests use it).
export function createApp({ env, dbReady, log = console, routes = [] }) {
  const app = express();
  app.disable('x-powered-by'); // do not advertise Express
  app.set('trust proxy', env.TRUST_PROXY); // see env.js before changing
  app.set('query parser', 'simple'); // ?a[b]=1 stays a plain string, never an object

  app.use(requestId, headers, noStore, crossOrigin(env.FRONTEND_ORIGIN), everyRequest);
  // Only JSON bodies, and small ones. Anything else arrives as no body and fails validation.
  app.use(express.json({ limit: '20kb', strict: true, type: 'application/json' }));
  app.use(rejectOperators);

  app.use(healthRoutes({ dbReady }));
  // API routes arrive here from step 4.2 on: app.use('/api/auth', ...).
  for (const router of routes) app.use(router);

  app.use(unknownRoute);
  app.use(handleErrors({ production: env.NODE_ENV === 'production', log }));
  return app;
}
