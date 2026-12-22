// Admin lists never show a whole email: "as***@example.com" is enough to tell customers apart.
// At least one letter before the @ is always hidden.
export function maskEmail(email) {
  if (!email) return 'Deleted account';
  const [name, domain] = email.split('@');
  return `${name.slice(0, Math.min(2, name.length - 1))}***@${domain}`;
}
