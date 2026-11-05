import { validateLoginForm } from '../src/features/auth/utils/loginValidation';

describe('validateLoginForm', () => {
  it.each(['123', 'abc', 'a1!', 'password'])(
    'accepts password %s with at least 3 characters',
    password => {
      expect(validateLoginForm({ username: 'operator', password })).toEqual(
        {},
      );
    },
  );

  it.each(['1', 'ab'])(
    'rejects password %s with fewer than 3 characters',
    password => {
      expect(validateLoginForm({ username: 'operator', password })).toEqual({
        password: 'Password minimal 3 karakter',
      });
    },
  );

  it('allows whitespace as part of a non-empty password', () => {
    expect(
      validateLoginForm({ username: 'operator', password: 'a b' }),
    ).toEqual({});
  });

  it('requires username and password', () => {
    expect(validateLoginForm({ username: '  ', password: '' })).toEqual({
      username: 'Username wajib diisi',
      password: 'Password wajib diisi',
    });
  });
});
