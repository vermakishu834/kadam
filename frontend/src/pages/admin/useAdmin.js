// For the back office: a guest is sent to log in (and comes back here); a logged-in customer sees the
// same "Not found." as an address that does not exist, like the server's 404. The server checks the
// role in the database on every call anyway: this only decides what the page draws.
import { useAccount } from '../../stores/account.js';
import { useMember } from '../account/useMember.js';

export function useAdmin() {
  const member = useMember();
  const role = useAccount((s) => s.user?.role);
  if (!member) return 'waiting';
  return role === 'admin' ? 'admin' : 'not-admin';
}
