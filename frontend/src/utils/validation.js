// Client-side validation (same rules as the backend validators, see API.md).
// Each function returns an object { fieldName: 'error message' }; empty object = valid.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const hasErrors = (errors) => Object.keys(errors).length > 0;

function checkEmail(email, errors) {
  const value = email.trim();
  if (!value) errors.email = 'Email is required';
  else if (value.length > 255) errors.email = 'Email must be at most 255 characters';
  else if (!EMAIL_RE.test(value)) errors.email = 'Email must be valid';
}

export function validateLogin({ email, password }) {
  const errors = {};
  checkEmail(email, errors);
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateRegister({ name, email, password, confirmPassword }) {
  const errors = {};
  const trimmedName = name.trim();
  if (!trimmedName) errors.name = 'Name is required';
  else if (trimmedName.length < 2 || trimmedName.length > 100) errors.name = 'Name must be 2-100 characters';

  checkEmail(email, errors);

  if (!password) errors.password = 'Password is required';
  else if (password.length < 8 || password.length > 72) errors.password = 'Password must be 8-72 characters';
  else if (!/[A-Za-z]/.test(password)) errors.password = 'Password must contain at least one letter';
  else if (!/\d/.test(password)) errors.password = 'Password must contain at least one digit';

  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

export function validateProject({ name, description }) {
  const errors = {};
  const trimmedName = name.trim();
  if (!trimmedName) errors.name = 'Name is required';
  else if (trimmedName.length < 3 || trimmedName.length > 100) errors.name = 'Name must be 3-100 characters';
  if (description.trim().length > 1000) errors.description = 'Description must be at most 1000 characters';
  return errors;
}

// Converts API validation details [{ field, message }] into { field: message }.
export function fieldErrorsFromApi(err) {
  const errors = {};
  (err?.details || []).forEach((d) => {
    if (!errors[d.field]) errors[d.field] = d.message;
  });
  return errors;
}
