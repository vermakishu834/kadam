// Every route says exactly what it accepts. A part it does not describe must be empty, and unknown
// fields are refused (strict schemas), so nobody can slip in `role`, `price` or `userId`.
//   router.post('/x', validate({ body: z.strictObject({ name: z.string().max(80) }) }), handler)
// The checked values are in req.valid.body, req.valid.query and req.valid.params; use only those.
import { z } from 'zod';
import { HttpError } from '../lib/errors.js';

const EMPTY = z.strictObject({});

export const validate = (schemas = {}) =>
  function validateRequest(req, _res, next) {
    req.valid = {};
    for (const part of ['params', 'query', 'body']) {
      const result = (schemas[part] ?? EMPTY).safeParse(req[part] ?? {});
      if (!result.success) {
        // Names and reasons only, never the values that were sent.
        const problems = result.error.issues.map(({ path, message }) => ({ field: [part, ...path].join('.'), message }));
        return next(new HttpError(400, 'Some of the request is not valid.', problems));
      }
      req.valid[part] = result.data;
    }
    next();
  };
