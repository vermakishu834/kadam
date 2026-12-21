// An error the visitor may see. Its message must be safe to show: no internals, no stack.
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.expose = true;
    if (details) this.details = details;
  }
}

export const notFound = (what = 'That') => new HttpError(404, `${what} was not found.`);
