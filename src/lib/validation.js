export const accountRules = { usernameMin: 3, usernameMax: 30, passwordMin: 12, passwordMax: 128, emailMax: 254 };

export function normalizeEmail(email) { return email.trim().toLowerCase(); }

export function validate(values, signup) {
  const errors = {};
  if (signup && !/^[a-zA-Z0-9_-]{3,30}$/.test(values.username.trim())) {
    errors.username = 'Use 3–30 letters, numbers, underscores, or hyphens.';
  }
  const email = normalizeEmail(values.email);
  if (!email || email.length > accountRules.emailMax || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!values.password) errors.password = 'Enter your password.';
  else if (signup && (values.password.length < accountRules.passwordMin || values.password.length > accountRules.passwordMax)) {
    errors.password = 'Use between 12 and 128 characters.';
  }
  return errors;
}
