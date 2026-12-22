// The last two stops of every request: "no such route", and turning any error into a safe answer.
// The visitor gets a short message and the request id; the details stay in the server log.
import { HttpError } from '../lib/errors.js';

// Also the answer of a guarded address (admin) to anyone not allowed in: word for word the same,
// so nobody can tell a hidden address from one that does not exist.
export const nothingHere = () => new HttpError(404, 'There is nothing at this address.');

export function unknownRoute(_req, _res, next) {
  next(nothingHere());
}

// Errors from express.json() before any route runs.
const BODY_ERRORS = {
  'entity.too.large': [413, 'The request is too large.'],
  'entity.parse.failed': [400, 'The request body is not valid JSON.'],
  'encoding.unsupported': [415, 'The request encoding is not supported.'],
  'charset.unsupported': [415, 'The request encoding is not supported.'],
};

export const handleErrors = ({ production, log = console }) =>
  // Express knows an error handler by its four arguments.
  // eslint-disable-next-line no-unused-vars
  function errorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);
    // Two requests raced to create the same unique thing (an email, an order number).
    const known = BODY_ERRORS[err.type] ?? (err.code === 11000 ? [409, 'That already exists.'] : undefined);
    // The router and body parser mark the visitor's own mistakes with a 4xx status, e.g. a URIError
    // for "%ZZ" in the address. Their messages can repeat the input, so ours is used.
    const theirs = err.status ?? err.statusCode;
    const bad = theirs >= 400 && theirs < 500 ? [theirs, err instanceof URIError ? 'That address is not valid.' : 'That request is not valid.'] : undefined;
    const [status, message] = known ?? (err instanceof HttpError ? [err.status, err.message] : bad ?? [500, 'Something went wrong on our side.']);
    const body = { error: message, requestId: req.id };
    if (err instanceof HttpError && err.details) body.details = err.details;

    if (status >= 500) {
      // Never the request body: it may hold a password.
      log.error(JSON.stringify({ level: 'error', requestId: req.id, method: req.method, path: req.path, message: err.message, stack: production ? undefined : err.stack }));
    }
    res.status(status).json(body);
  };
