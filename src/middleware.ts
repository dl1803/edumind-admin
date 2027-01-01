import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

type AccessTokenState = 'valid' | 'expired' | 'invalid';

function parseJwtPayload(token: string): Record<string, unknown> | null {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return null;
        let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        while (base64.length % 4 !== 0) base64 += '=';
        const payload = JSON.parse(atob(base64));
        return payload && typeof payload === 'object' ? payload : null;
    } catch {
        return null;
    }
}

function getAccessTokenState(token: string | undefined): AccessTokenState {
    if (!token) return 'invalid';
    const payload = parseJwtPayload(token);
    if (!payload) return 'invalid';
    if (typeof payload.type === 'string' && payload.type !== 'access') return 'invalid';
    if (typeof payload.role === 'string' && payload.role.toLowerCase() !== 'admin') return 'invalid';
    if (typeof payload.exp === 'number' && Date.now() >= payload.exp * 1000) return 'expired';
    return 'valid';
}

function hasUsableRefreshToken(token: string | undefined): boolean {
    if (!token) return false;
    const payload = parseJwtPayload(token);
    if (!payload) return false;
    if (typeof payload.type === 'string' && payload.type !== 'refresh') return false;
    return typeof payload.exp === 'number' && Date.now() < payload.exp * 1000;
}

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const accessState = getAccessTokenState(request.cookies.get('access_token')?.value);
    const canRefresh =
        accessState === 'expired' &&
        hasUsableRefreshToken(request.cookies.get('refresh_token')?.value);

    const isLoginPage = pathname === '/login';
    const isUiDemoPage = process.env.NODE_ENV !== 'production' && pathname === '/ui-demo';

    if (pathname.match(/\.(png|jpg|jpeg|svg|gif|webp|ico|woff2?)$/i)) {
        return NextResponse.next();
    }

    if (accessState !== 'valid' && !canRefresh && !isLoginPage && !isUiDemoPage) {
        const loginUrl = new URL('/login', request.url);
        const redirectPath = pathname + request.nextUrl.search;
        loginUrl.searchParams.set('redirect', redirectPath);
        return NextResponse.redirect(loginUrl);
    }

    if (accessState === 'valid' && isLoginPage) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
