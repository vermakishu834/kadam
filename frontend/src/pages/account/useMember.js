// For pages only members may see (checkout, orders): asks the server who this is, and sends a guest
// to log in first, with ?next= bringing them back here afterwards.
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAccount } from '../../stores/account.js';

export function useMember() {
  const status = useAccount((s) => s.status);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // The page that asked: the shell keeps this page on screen while /login slides in, and by then
  // the address already says /login.
  const here = useRef(pathname);
  const sent = useRef(false);

  useEffect(() => {
    useAccount.getState().check();
  }, []);

  useEffect(() => {
    if (status !== 'guest' || sent.current) return;
    sent.current = true;
    navigate(`/login?next=${encodeURIComponent(here.current)}`, { replace: true });
  }, [status, navigate]);

  return status === 'member';
}
