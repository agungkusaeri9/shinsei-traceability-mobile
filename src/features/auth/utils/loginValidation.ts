import type { LoginFormErrors, LoginFormValues } from '../types';

const MIN_PASSWORD_LENGTH = 3;

export const validateLoginForm = (
  form: LoginFormValues,
): LoginFormErrors => {
  const errors: LoginFormErrors = {};

  if (!form.username.trim()) {
    errors.username = 'Username wajib diisi';
  }

  if (!form.password) {
    errors.password = 'Password wajib diisi';
  } else if (form.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = 'Password minimal 3 karakter';
  }

  return errors;
};
