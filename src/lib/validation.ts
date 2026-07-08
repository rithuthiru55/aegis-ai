/**
 * Shared client-side validation for the auth forms (login / signup / password
 * reset). These run before we ever hit Supabase, so obviously-bad input never
 * costs a network round trip and users get instant, specific feedback instead
 * of a generic "Could not sign in" toast.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export type PasswordCheck = { valid: boolean; message?: string };

/**
 * Signup password policy: at least 8 characters, at least one letter and one
 * number. Kept intentionally simple (no special-character requirement) so it
 * doesn't fight the UX, but strong enough to block trivial passwords like
 * "12345678" or "password".
 */
export function checkPasswordStrength(password: string): PasswordCheck {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters.' };
  }
  if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one letter and one number.' };
  }
  return { valid: true };
}

export function validateLoginForm(form: { email: string; password: string }): string | null {
  if (!form.email.trim()) return 'Enter your email address.';
  if (!isValidEmail(form.email)) return 'Enter a valid email address.';
  if (!form.password) return 'Enter your password.';
  return null;
}

export function validateSignupForm(form: {
  fullName: string;
  email: string;
  password: string;
}): string | null {
  if (!form.fullName.trim()) return 'Enter your full name.';
  if (!form.email.trim()) return 'Enter your work email.';
  if (!isValidEmail(form.email)) return 'Enter a valid email address.';
  const passwordCheck = checkPasswordStrength(form.password);
  if (!passwordCheck.valid) return passwordCheck.message ?? 'Choose a stronger password.';
  return null;
}
