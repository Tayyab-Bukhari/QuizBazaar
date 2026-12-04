const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function validateEmail(email: string): string | null {
  const e = normalizeEmail(email);
  if (!e) return 'Enter your email address';
  if (!EMAIL_RE.test(e)) return 'Enter a valid email address';
  return null;
}

export function validatePassword(password: string): string | null {
  if (!password) return 'Enter a password';
  if (password.length < 8) return 'Use at least 8 characters';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Include at least one letter and one number';
  return null;
}

export function validateName(name: string): string | null {
  const n = name.trim();
  if (n.length < 2) return 'Enter your name (at least 2 characters)';
  if (n.length > 30) return 'Name must be 30 characters or fewer';
  return null;
}
