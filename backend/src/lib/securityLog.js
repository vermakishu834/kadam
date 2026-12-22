// One JSON line on stdout for each security event, so a host's log shows guessing and probing.
// Only these fields: never a password, token, cookie, request body or whole email.
// The tests give the app a log without `info`, which keeps them quiet.
export function securityEvent(req, event, more) {
  const log = req.app?.locals.log;
  if (!log?.info) return;
  // The route's pattern, not the address: an address can carry ids, share links or typed text.
  const route = req.route ? req.baseUrl + req.route.path : req.baseUrl || req.path.split('/').slice(0, 3).join('/').slice(0, 60);
  log.info(JSON.stringify({ time: new Date().toISOString(), event, requestId: req.id, route, ip: req.ip, ...more }));
}
