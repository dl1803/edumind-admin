import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { authService } from '@/services/auth.service';
import type { LoginResponse } from '@/types/auth.types';
import AdminLoginPage from '../page';

const mockReplace = jest.fn();
const mockParams = new URLSearchParams();

jest.mock('next/image', () => function TestImage({ src, alt }: { src: string; alt: string }) {
  return React.createElement('img', { src, alt });
});

jest.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSearchParams: () => mockParams,
}));
jest.mock('@/services/auth.service', () => ({ authService: { login: jest.fn() } }));

const login = jest.mocked(authService.login);
const email = 'admin@example.test';
const password = 'test-only';
const response: LoginResponse = {
  user: { id: '1', fullName: 'Test', email, avatarUrl: null, role: 'admin' },
  accessToken: '', refreshToken: '', tokenType: 'Bearer', expiresIn: 60,
};

function renderLogin() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AdminLoginPage />
    </QueryClientProvider>
  );
  return {
    emailField: screen.getByLabelText(/Email/i, { selector: 'input' }),
    passwordField: screen.getByLabelText(/Mật khẩu/i, { selector: 'input' }),
    remember: screen.getByRole('checkbox'),
    submit: screen.getByRole('button', { name: /^Đăng nhập/i }),
  };
}

function fillLogin() {
  const form = renderLogin();
  fireEvent.change(form.emailField, { target: { value: email } });
  fireEvent.change(form.passwordField, { target: { value: password } });
  return form;
}

beforeEach(() => {
  mockParams.delete('redirect');
  mockReplace.mockClear();
  login.mockReset();
});

it('giữ mặc định, cho phép hiện và ẩn mật khẩu mà không gửi form', () => {
  const { emailField, passwordField, remember } = renderLogin();
  expect(emailField).toHaveValue('admin@edumind.edu.vn');
  expect(remember).toBeChecked();
  const forgot = screen.getByRole('link', { name: 'Quên mật khẩu?' });
  expect(forgot).toHaveAttribute('href', '#');
  expect(fireEvent.click(forgot)).toBe(false);
  expect(mockReplace).not.toHaveBeenCalled();
  expect(passwordField).toHaveValue('');
  expect(passwordField).toHaveAttribute('type', 'password');
  fireEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
  expect(passwordField).toHaveAttribute('type', 'text');
  fireEvent.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }));
  expect(passwordField).toHaveAttribute('type', 'password');
  expect(login).not.toHaveBeenCalled();
});

it('hiển thị lỗi Zod và không gửi thông tin sai định dạng', async () => {
  const { emailField, passwordField, submit } = renderLogin();
  fireEvent.change(emailField, { target: { value: 'admin@local' } });
  fireEvent.change(passwordField, { target: { value: 'short' } });
  fireEvent.click(submit);
  expect(await screen.findByText('Định dạng email không hợp lệ')).toBeVisible();
  expect(screen.getByText('Mật khẩu phải có ít nhất 8 ký tự')).toBeVisible();
  expect(login).not.toHaveBeenCalled();
});

it.each<[number, string]>([
  [401, 'Tài khoản hoặc mật khẩu không chính xác.'],
  [403, 'Tài khoản không có quyền quản trị / đã bị khóa.'],
  [503, 'Mất kết nối máy chủ. Vui lòng kiểm tra lại kết nối mạng hoặc thử lại sau.'],
])('giữ dữ liệu và cho phép gửi lại sau lỗi %i', async (status, message) => {
  login.mockRejectedValueOnce({ response: { status } });
  const { emailField, passwordField, remember, submit } = fillLogin();
  fireEvent.click(remember);
  fireEvent.click(submit);
  expect(await screen.findByText(message)).toBeVisible();
  expect(login).toHaveBeenCalledWith({ email, password, rememberMe: false });
  expect(emailField).toHaveValue(email);
  expect(passwordField).toHaveValue(password);
  expect(remember).not.toBeChecked();
  await waitFor(() => expect(submit).toBeEnabled());
  expect(mockReplace).not.toHaveBeenCalled();
  fireEvent.focus(passwordField);
  expect(screen.queryByText(message)).not.toBeInTheDocument();
});

it.each([
  ['', '/dashboard'],
  ['/videos?page=2', '/videos?page=2'],
])('khóa form khi đang gửi với redirect=%s và chỉ chuyển đến %s sau thành công', async (redirect, target) => {
  if (redirect) mockParams.set('redirect', redirect);
  let resolveLogin!: (value: LoginResponse) => void;
  login.mockReturnValueOnce(new Promise<LoginResponse>((resolve) => { resolveLogin = resolve; }));
  const { emailField, passwordField, submit } = fillLogin();
  fireEvent.click(submit);
  await waitFor(() => expect(login).toHaveBeenCalledWith({ email, password, rememberMe: true }));
  expect(emailField).toBeDisabled();
  expect(passwordField).toBeDisabled();
  expect(submit).toBeDisabled();
  fireEvent.click(submit);
  expect(login).toHaveBeenCalledTimes(1);
  expect(mockReplace).not.toHaveBeenCalled();
  await act(async () => resolveLogin(response));
  expect(mockReplace).toHaveBeenCalledTimes(1);
  expect(mockReplace).toHaveBeenCalledWith(target);
});
