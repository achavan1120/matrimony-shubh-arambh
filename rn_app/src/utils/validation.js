export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

export function validateEmail(email) {
  const trimmed = (email || '').trim();
  if (!trimmed) return 'Email address is required.';
  if (trimmed.length > 160) return 'Email address must be 160 characters or fewer.';
  if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address (e.g. you@example.com).';
  return '';
}

export function validateFullName(fullName) {
  const trimmed = (fullName || '').trim();
  if (!trimmed) return 'Full name is required.';
  if (trimmed.length < 2 || trimmed.length > 100) {
    return 'Full name must be between 2 and 100 characters.';
  }
  return '';
}

export function evaluatePasswordStrength(password = '') {
  const checks = {
    length: password.length >= 8 && password.length <= 72,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    digit: /\d/.test(password),
    noSpaces: password.length > 0 && !/\s/.test(password),
    special: /[^A-Za-z0-9\s]/.test(password),
  };

  const isValid = checks.length && checks.upper && checks.lower && checks.digit && checks.noSpaces;

  let score = 0;
  if (checks.length) score += 1;
  if (checks.upper && checks.lower) score += 1;
  if (checks.digit) score += 1;
  if (checks.special) score += 1;

  let label = 'Too weak';
  let color = '#dc2626';
  if (!password) {
    label = '';
    color = '#d1d5db';
  } else if (score <= 1 || !checks.length) {
    label = 'Weak';
    color = '#dc2626';
  } else if (score === 2) {
    label = 'Fair';
    color = '#d97706';
  } else if (score === 3) {
    label = 'Good';
    color = '#2563eb';
  } else {
    label = 'Strong';
    color = '#16a34a';
  }

  return { checks, isValid, score, label, color };
}

export function validateStrongPassword(password) {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (password.length > 72) return 'Password must be 72 characters or fewer.';
  if (/\s/.test(password)) return 'Password must not contain spaces.';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least 1 uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must contain at least 1 lowercase letter.';
  if (!/\d/.test(password)) return 'Password must contain at least 1 number.';
  return '';
}

export function validateLogin({ email, password }) {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'Password is required.';
  else if (password.length < 6) errors.password = 'Password must be at least 6 characters.';
  return errors;
}

export function validateRegistration({ fullName, email, password, gender }) {
  const errors = {};
  const nameError = validateFullName(fullName);
  const emailError = validateEmail(email);
  const passwordError = validateStrongPassword(password);
  if (nameError) errors.fullName = nameError;
  if (!gender || !/^(male|female)$/i.test(String(gender).trim())) {
    errors.gender = 'Please select your gender.';
  }
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  return errors;
}
