const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function validateEmail(email: string): string | null {
  const e = normalizeEmail(email);
  if (!e) return 'Enter your email address';
  if (!EMAIL_RE.test(e)) return 'Enter a valid email address';
  return null;
}

export const MIN_PASSWORD_LENGTH = 8;
const EXCELLENT_PASSWORD_LENGTH = 12;

/** Common words that make a password easy to guess, even with symbols and digits added. */
const COMMON_WORDS = ['password', 'qwerty', 'welcome', 'letmein', 'iloveyou', 'admin', 'abc123', '12345', 'quizbazaar'];

/** Lower-cases, undoes look-alike swaps (@ -> a, 0 -> o ...) and drops separators, so "T@yy.ab" matches "tayyab". */
const simplify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[@4]/g, 'a')
    .replace(/[$5]/g, 's')
    .replace(/0/g, 'o')
    .replace(/[1!]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[^\p{L}\p{N}]/gu, '');

/** True if the password contains the full name, any part of it, or the email username. */
function containsPersonalInfo(password: string, name: string, email: string): boolean {
  const target = simplify(password);
  const username = normalizeEmail(email).split('@')[0] ?? '';
  const parts = [name, ...name.split(/\s+/), username, ...username.split(/[^a-z]+/)];
  return parts.map(simplify).some((part) => part.length >= 3 && target.includes(part));
}

export function validatePassword(password: string, name: string, email: string): string | null {
  if (!password) return 'Enter a password';
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters`;
  if (!/\p{Lu}/u.test(password)) return 'Include at least one capital letter';
  if (!/\d/.test(password)) return 'Include at least one number';
  if (!/[^\p{L}\p{N}\s]/u.test(password)) return 'Include at least one special character, like ! @ # $';
  if (containsPersonalInfo(password, name, email)) return 'Do not use your name or email in the password';
  const plain = simplify(password);
  if (COMMON_WORDS.some((word) => plain.includes(simplify(word))) || /(.)\1{3}/.test(password)) {
    return 'Too easy to guess. Choose a more unique password';
  }
  return null;
}

export type PasswordStrength = 'Weak' | 'Perfect' | 'Excellent';

/** Weak = rejected, Perfect = meets every rule, Excellent = meets every rule and is long. */
export function passwordStrength(password: string, name: string, email: string): PasswordStrength {
  if (validatePassword(password, name, email)) return 'Weak';
  return password.length >= EXCELLENT_PASSWORD_LENGTH ? 'Excellent' : 'Perfect';
}

export function validateName(name: string): string | null {
  const n = name.trim();
  if (n.length < 2) return 'Enter your name (at least 2 characters)';
  if (n.length > 30) return 'Name must be 30 characters or fewer';
  return null;
}
