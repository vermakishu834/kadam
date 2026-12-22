# What I learned building KADAM

One entry per step, written right after the step is committed: what was built, how it works, how to run it, and two interview questions with short answers. The earlier steps (0.1 to 6.3) are summarised in the Progress list of `CLAUDE.md` and in `SECURITY.md`.

## 6.4a Admin orders API

- Built: admins can list, search and open every order, and move it placed > packed > shipped > delivered.
- Customers can cancel their own order; admins can cancel any order, only while placed or packed.
- One function, `services/orderStatus.js`, holds the rules for both.
- Status change and restock run in one transaction: both happen or neither does.
- The update only matches the status that was just read, so a late click cannot overwrite a newer one.
- Cancelling a cancelled order answers 200 and puts nothing back (idempotent).
- Non-admins get 403 on order routes; emails are shown masked.
- Run: `cd backend && npm test`.

### Interview questions

1. **Why can't a double cancel restock twice?** The status change and the stock increase are in one transaction. The second request hits a write conflict or finds the order already cancelled; on retry it sees "cancelled" and changes nothing.
2. **403 or 404 for a non-admin?** 403 says "you are logged in but not allowed" and is clear to developers. 404 hides that the address exists. Here the order routes use 403 (owner's choice) and the older admin routes use 404.
