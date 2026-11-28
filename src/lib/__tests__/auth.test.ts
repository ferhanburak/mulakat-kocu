import { setLang } from '@/lib/i18n';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-linking', () => ({ createURL: (p: string) => `app://${p}` }));
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));

const mockAuth = {
  signUp: jest.fn(),
  signInWithPassword: jest.fn(),
  signInWithOAuth: jest.fn(),
  signOut: jest.fn(),
  getSession: jest.fn(),
  getUser: jest.fn(),
  updateUser: jest.fn(),
  resetPasswordForEmail: jest.fn(),
  resend: jest.fn(),
  setSession: jest.fn(),
  exchangeCodeForSession: jest.fn(),
};
const mockFrom = jest.fn();
const mockRpc = jest.fn();
jest.mock('@/lib/supabase', () => ({ supabase: { get auth() { return mockAuth; }, from: (...a: unknown[]) => mockFrom(...a), rpc: (...a: unknown[]) => mockRpc(...a) } }));

import * as WebBrowser from 'expo-web-browser';
import {
  AuthError,
  deleteAccount,
  isValidEmail,
  requestPasswordReset,
  sessionFromEmailLink,
  setNewPassword,
  signIn,
  signInWithGoogle,
  signOutAccount,
  signUp,
  toAccount,
  updateName,
} from '@/lib/auth';

const user = { id: 'u1', email: 'a@b.co', user_metadata: { name: 'Ayşe', lang: 'tr' }, created_at: '2026-01-01' };

beforeEach(() => {
  jest.clearAllMocks();
  setLang('tr');
  mockAuth.updateUser.mockResolvedValue({ data: { user }, error: null });
  mockAuth.signOut.mockResolvedValue({});
});

describe('MLK-MOB-008 mockAuth input validation and sign-in/up', () => {
  it('validates email format', () => {
    expect(isValidEmail('a@b.co')).toBe(true);
    expect(isValidEmail('  a@b.co ')).toBe(true);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('a b@c.com')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });

  it('toAccount maps missing email and name to empty strings', () => {
    expect(toAccount({ id: 'x', created_at: 'd' } as never)).toEqual({ id: 'x', email: '', name: '', createdAt: 'd' });
    expect(toAccount(user as never)).toEqual({ id: 'u1', email: 'a@b.co', name: 'Ayşe', createdAt: '2026-01-01' });
  });

  it('signUp rejects short name, bad email and short password without calling Supabase', async () => {
    await expect(signUp({ name: 'A', email: 'a@b.co', password: '123456' })).rejects.toBeInstanceOf(AuthError);
    await expect(signUp({ name: 'Ayşe', email: 'nope', password: '123456' })).rejects.toBeInstanceOf(AuthError);
    await expect(signUp({ name: 'Ayşe', email: 'a@b.co', password: '123' })).rejects.toBeInstanceOf(AuthError);
    expect(mockAuth.signUp).not.toHaveBeenCalled();
  });

  it('signUp normalises the email and returns confirmEmail when there is no session', async () => {
    mockAuth.signUp.mockResolvedValue({ data: { session: null, user }, error: null });
    const r = await signUp({ name: ' Ayşe ', email: '  A@B.CO ', password: '123456' });
    expect(r).toEqual({ confirmEmail: 'a@b.co' });
    expect(mockAuth.signUp.mock.calls[0][0].email).toBe('a@b.co');
    expect(mockAuth.signUp.mock.calls[0][0].options.data.name).toBe('Ayşe');
  });

  it('signUp returns the account when a session exists', async () => {
    mockAuth.signUp.mockResolvedValue({ data: { session: {}, user }, error: null });
    const r = await signUp({ name: 'Ayşe', email: 'a@b.co', password: '123456' });
    expect(r).toEqual({ account: expect.objectContaining({ id: 'u1' }) });
  });

  it('signIn rejects invalid email and returns the account on success', async () => {
    await expect(signIn({ email: 'x', password: 'p' })).rejects.toBeInstanceOf(AuthError);
    expect(mockAuth.signInWithPassword).not.toHaveBeenCalled();
    mockAuth.signInWithPassword.mockResolvedValue({ data: { user }, error: null });
    await expect(signIn({ email: 'a@b.co', password: 'secret1' })).resolves.toMatchObject({ id: 'u1' });
  });

  it('maps Supabase error codes to friendly messages in the current language', async () => {
    const cases: [object, RegExp, RegExp][] = [
      [{ code: 'invalid_credentials' }, /hatalı/, /Incorrect/],
      [{ code: 'user_already_exists' }, /zaten bir hesap/, /already exists/],
      [{ code: 'weak_password' }, /en az 6/, /at least 6/],
      [{ code: 'over_request_rate_limit' }, /Çok fazla/, /Too many/],
      [{ name: 'AuthRetryableFetchError' }, /bağlanılamadı/, /reach the server/],
      [{ code: 'something_else' }, /ters gitti/, /went wrong/],
    ];
    for (const [err, tr, en] of cases) {
      mockAuth.signInWithPassword.mockResolvedValue({ data: {}, error: err });
      setLang('tr');
      await expect(signIn({ email: 'a@b.co', password: 'x' })).rejects.toThrow(tr);
      setLang('en');
      await expect(signIn({ email: 'a@b.co', password: 'x' })).rejects.toThrow(en);
    }
  });

  it('email_not_confirmed error carries a code so the screen can offer resending', async () => {
    mockAuth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'email_not_confirmed' } });
    await expect(signIn({ email: 'a@b.co', password: 'x' })).rejects.toMatchObject({ code: 'email_not_confirmed' });
  });
});

describe('MLK-MOB-009 password reset, new password and email-link session', () => {
  it('requestPasswordReset validates the email and sends the reset mail', async () => {
    await expect(requestPasswordReset('bad')).rejects.toBeInstanceOf(AuthError);
    mockAuth.resetPasswordForEmail.mockResolvedValue({ error: null });
    await requestPasswordReset(' A@B.co ');
    expect(mockAuth.resetPasswordForEmail).toHaveBeenCalledWith('a@b.co', { redirectTo: 'app:///sifre-yenile' });
  });

  it('setNewPassword rejects short passwords and updates otherwise', async () => {
    await expect(setNewPassword('12345')).rejects.toBeInstanceOf(AuthError);
    expect(mockAuth.updateUser).not.toHaveBeenCalled();
    await expect(setNewPassword('123456')).resolves.toMatchObject({ id: 'u1' });
  });

  it('sessionFromEmailLink uses tokens from the URL fragment', async () => {
    mockAuth.setSession.mockResolvedValue({ error: null });
    await expect(sessionFromEmailLink('app://x#access_token=a&refresh_token=r')).resolves.toBe(true);
    expect(mockAuth.setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
    mockAuth.setSession.mockResolvedValue({ error: new Error('bad') });
    await expect(sessionFromEmailLink('app://x#access_token=a&refresh_token=r')).resolves.toBe(false);
  });

  it('sessionFromEmailLink exchanges a PKCE code from the query string', async () => {
    mockAuth.exchangeCodeForSession.mockResolvedValue({ error: null });
    await expect(sessionFromEmailLink('app://x?code=abc')).resolves.toBe(true);
    expect(mockAuth.exchangeCodeForSession).toHaveBeenCalledWith('abc');
    mockAuth.exchangeCodeForSession.mockResolvedValue({ error: new Error('x') });
    await expect(sessionFromEmailLink('app://x?code=abc')).resolves.toBe(false);
  });

  it('sessionFromEmailLink falls back to the stored session when the link has no credentials', async () => {
    mockAuth.getSession.mockResolvedValue({ data: { session: null } });
    await expect(sessionFromEmailLink('app://x')).resolves.toBe(false);
    mockAuth.getSession.mockResolvedValue({ data: { session: {} } });
    await expect(sessionFromEmailLink('app://x')).resolves.toBe(true);
  });

  it('signInWithGoogle returns null when the user closes the browser and fails when no session comes back', async () => {
    mockAuth.signInWithOAuth.mockResolvedValue({ data: { url: 'https://g' }, error: null });
    (WebBrowser.openAuthSessionAsync as jest.Mock).mockResolvedValue({ type: 'cancel' });
    await expect(signInWithGoogle()).resolves.toBeNull();
    (WebBrowser.openAuthSessionAsync as jest.Mock).mockResolvedValue({ type: 'success', url: 'app://x' });
    mockAuth.getSession.mockResolvedValue({ data: { session: null } });
    await expect(signInWithGoogle()).rejects.toBeInstanceOf(AuthError);
  });

  it('signInWithGoogle returns the account after a successful round trip', async () => {
    mockAuth.signInWithOAuth.mockResolvedValue({ data: { url: 'https://g' }, error: null });
    (WebBrowser.openAuthSessionAsync as jest.Mock).mockResolvedValue({ type: 'success', url: 'app://x#access_token=a&refresh_token=r' });
    mockAuth.setSession.mockResolvedValue({ error: null });
    mockAuth.getUser.mockResolvedValue({ data: { user } });
    await expect(signInWithGoogle()).resolves.toMatchObject({ id: 'u1' });
  });
});

describe('MLK-MOB-010 account deletion, sign-out and rename', () => {
  it('deleteAccount calls the delete_my_account RPC then signs out', async () => {
    mockRpc.mockResolvedValue({ error: null });
    await deleteAccount();
    expect(mockRpc).toHaveBeenCalledWith('delete_my_account');
    expect(mockAuth.signOut).toHaveBeenCalled();
  });

  it('deleteAccount throws and does not sign out when the RPC fails', async () => {
    mockRpc.mockResolvedValue({ error: { message: 'boom' } });
    await expect(deleteAccount()).rejects.toBeInstanceOf(AuthError);
    expect(mockAuth.signOut).not.toHaveBeenCalled();
  });

  it('signOutAccount signs out of Supabase', async () => {
    await signOutAccount();
    expect(mockAuth.signOut).toHaveBeenCalledTimes(1);
  });

  it('updateName trims the name in mockAuth and profiles; skips profiles on mockAuth error', async () => {
    const eq = jest.fn().mockResolvedValue({});
    const update = jest.fn(() => ({ eq }));
    mockFrom.mockReturnValue({ update });
    await updateName('  Zeynep ');
    expect(mockAuth.updateUser).toHaveBeenCalledWith({ data: { name: 'Zeynep' } });
    expect(update).toHaveBeenCalledWith({ name: 'Zeynep' });
    expect(eq).toHaveBeenCalledWith('id', 'u1');
    update.mockClear();
    mockAuth.updateUser.mockResolvedValue({ data: {}, error: new Error('x') });
    await updateName('Z');
    expect(update).not.toHaveBeenCalled();
  });
});
