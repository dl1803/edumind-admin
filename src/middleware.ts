import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function isValidAdminJwt(token: string): boolean {
    try {
        const parts = token.split('.');
        if (parts.length !== 3) return false;
        let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        while (base64.length % 4 !== 0) base64 += '=';
        const payload = JSON.parse(atob(base64));
        if (typeof payload.exp === 'number' && Date.now() >= payload.exp * 1000) return false;
        if (typeof payload.role === 'string' && payload.role.toLowerCase() !== 'admin') return false;
        return true;
    } catch {
        return false;
    }
}

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const rawToken = request.cookies.get('access_token')?.value;
    const token = rawToken && isValidAdminJwt(rawToken) ? rawToken : undefined;

    const isLoginPage = pathname === '/login';
    const isUiDemoPage = process.env.NODE_ENV !== 'production' && pathname === '/ui-demo';

    // Cho phép truy cập /ui-demo khi đang phát triển mà không bị redirect về /login

    // 0. Bỏ qua các tệp tĩnh (hình ảnh, icon, fonts)
    if (pathname.match(/\.(png|jpg|jpeg|svg|gif|webp|ico|woff2?)$/i)) {
        return NextResponse.next();
    }

    // 1. Nếu chưa có token và truy cập vào trang bảo vệ (không phải /login hoặc /ui-demo)
    if (!token && !isLoginPage && !isUiDemoPage) {
        const loginUrl = new URL('/login', request.url);
        const redirectPath = pathname + request.nextUrl.search;
        loginUrl.searchParams.set('redirect', redirectPath);
        return NextResponse.redirect(loginUrl);
    }

    // 2. Nếu đã có token mà lại truy cập /login -> Chuyển thẳng về Dashboard
    if (token && isLoginPage) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
