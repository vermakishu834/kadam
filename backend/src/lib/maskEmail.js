// Admin lists never show a whole email: "as***@example.com" is enough to tell customers apart.
export function maskEmail(email) {
  if (!email) return 'Deleted account';
  const [name, domain] = email.split('@');
  return `${name.slice(0, 2)}***@${domain}`;
}
