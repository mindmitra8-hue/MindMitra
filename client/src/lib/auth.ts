import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET!;
const TOKEN_NAME = 'mindmitra_token';
const TOKEN_MAX_AGE = 7 * 24 * 60 * 60; // 7 days in seconds

export interface TokenPayload {
    userId: string;
    email: string;
    username: string;
}

export function generateToken(payload: TokenPayload): string {
    return jwt.sign(payload, JWT_SECRET, {
        expiresIn: TOKEN_MAX_AGE,
    });
}

export function verifyToken(token: string): TokenPayload | null {
    try {
        return jwt.verify(token, JWT_SECRET) as TokenPayload;
    } catch {
        return null;
    }
}

export async function setTokenCookie(token: string): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.set(TOKEN_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: TOKEN_MAX_AGE,
        path: '/',
    });
}

export async function getTokenFromCookies(): Promise<string | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get(TOKEN_NAME);
    return token?.value || null;
}

export async function removeTokenCookie(): Promise<void> {
    const cookieStore = await cookies();
    cookieStore.delete(TOKEN_NAME);
}

export function getTokenFromRequest(request: NextRequest): string | null {
    // Try to get from Authorization header first
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
        return authHeader.substring(7);
    }

    // Try to get from cookies
    const token = request.cookies.get(TOKEN_NAME);
    return token?.value || null;
}

export async function getCurrentUser(request?: NextRequest): Promise<TokenPayload | null> {
    let token: string | null = null;

    if (request) {
        token = getTokenFromRequest(request);
    } else {
        token = await getTokenFromCookies();
    }

    if (!token) {
        return null;
    }

    return verifyToken(token);
}
