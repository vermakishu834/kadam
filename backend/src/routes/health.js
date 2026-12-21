// Is the server up, and can it reach the database? Render calls this, and the site will call it to
// wake a sleeping free server (Phase 5). It says nothing about versions or setup.
import { Router } from 'express';
import { validate } from '../middleware/validate.js';

export const healthRoutes = ({ dbReady }) =>
  // /health for Render, /api/health for the site (the browser only reaches /api).
  Router().get(['/health', '/api/health'], validate(), (_req, res) => {
    const up = dbReady();
    res.status(up ? 200 : 503).json({ ok: up, database: up ? 'up' : 'down' });
  });
