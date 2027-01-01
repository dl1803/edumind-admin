/** @jest-environment node */
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';

function makeJwt(payload: Record<string, unknown>): string {
    const encode = (obj: Record<string, unknown>) =>
        Buffer.from(JSON.stringify(obj)).toString('base64url');
    return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.sig`;
}

function makeRequest(path: string, cookies: Record<string, string> = {}): NextRequest {
    const url = `https://edumind-admin.test${path}`;
    const cookieHeader = Object.entries(cookies)
        .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
        .join('; ');
    return new NextRequest(url, cookieHeader ? { headers: { cookie: cookieHeader } } : undefined);
}

describe('middleware auth session handling', () => {
    const nowSec = () => Math.floor(Date.now() / 1000);
    const validAccess = () => makeJwt({ type: 'access', role: 'admin', exp: nowSec() + 600 });
    const expiredAccess = () => makeJwt({ type: 'access', role: 'admin', exp: nowSec() - 60 });
    const studentAccess = () => makeJwt({ type: 'access', role: 'student', exp: nowSec() + 600 });
    const validRefresh = () => makeJwt({ type: 'refresh', exp: nowSec() + 86400 });
    const expiredRefresh = () => makeJwt({ type: 'refresh', exp: nowSec() - 60 });

    it('allows protected route when access token is valid', () => {
        const res = middleware(makeRequest('/dashboard', { access_token: validAccess() }));
        expect(res.headers.get('location')).toBeNull();
        expect(res.headers.get('x-middleware-next')).toBe('1');
    });

    it('redirects /login to /dashboard when access token is valid', () => {
        const res = middleware(makeRequest('/login', { access_token: validAccess() }));
        expect(res.status).toBe(307);
        expect(res.headers.get('location')).toBe('https://edumind-admin.test/dashboard');
    });

    it('redirects protected route to /login when access_token cookie is missing even if refresh_token exists', () => {
        const res = middleware(makeRequest('/courses?status=draft', { refresh_token: validRefresh() }));
        expect(res.status).toBe(307);
        expect(res.headers.get('location')).toBe(
            'https://edumind-admin.test/login?redirect=%2Fcourses%3Fstatus%3Ddraft'
        );
    });

    it('allows protected route when admin access_token is expired and refresh_token is still valid', () => {
        const res = middleware(
            makeRequest('/dashboard', {
                access_token: expiredAccess(),
                refresh_token: validRefresh(),
            })
        );
        expect(res.headers.get('location')).toBeNull();
        expect(res.headers.get('x-middleware-next')).toBe('1');
    });

    it('keeps /login accessible when access_token is expired and refresh_token is valid', () => {
        const res = middleware(
            makeRequest('/login', {
                access_token: expiredAccess(),
                refresh_token: validRefresh(),
            })
        );
        expect(res.headers.get('location')).toBeNull();
        expect(res.headers.get('x-middleware-next')).toBe('1');
    });

    it('redirects protected route to /login when both access_token and refresh_token are expired', () => {
        const res = middleware(
            makeRequest('/videos', {
                access_token: expiredAccess(),
                refresh_token: expiredRefresh(),
            })
        );
        expect(res.status).toBe(307);
        expect(res.headers.get('location')).toBe('https://edumind-admin.test/login?redirect=%2Fvideos');
    });

    it('redirects protected route to /login when access_token is expired and refresh_token is missing or malformed', () => {
        const missingRes = middleware(makeRequest('/videos', { access_token: expiredAccess() }));
        expect(missingRes.status).toBe(307);

        const malformedRes = middleware(
            makeRequest('/videos', { access_token: expiredAccess(), refresh_token: 'bad-token' })
        );
        expect(malformedRes.status).toBe(307);
    });

    it('blocks non-admin and wrong-type tokens even if refresh_token is valid', () => {
        const studentRes = middleware(
            makeRequest('/dashboard', {
                access_token: studentAccess(),
                refresh_token: validRefresh(),
            })
        );
        expect(studentRes.status).toBe(307);

        const wrongTypeRes = middleware(
            makeRequest('/dashboard', {
                access_token: validRefresh(),
                refresh_token: validRefresh(),
            })
        );
        expect(wrongTypeRes.status).toBe(307);
    });

    it('blocks expired non-admin access_token even if refresh_token is valid', () => {
        const expiredStudent = makeJwt({ type: 'access', role: 'student', exp: nowSec() - 60 });
        const res = middleware(
            makeRequest('/dashboard', {
                access_token: expiredStudent,
                refresh_token: validRefresh(),
            })
        );
        expect(res.status).toBe(307);
    });

    it('blocks wrong-type token placed in refresh_token cookie', () => {
        const res = middleware(
            makeRequest('/dashboard', {
                access_token: expiredAccess(),
                refresh_token: validAccess(),
            })
        );
        expect(res.status).toBe(307);
    });
});
