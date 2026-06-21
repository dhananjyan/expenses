import * as jose from 'jose';
import { cookies } from 'next/headers';

const SESSION_SECRET = process.env.SESSION_SECRET || 'super-secret-key-at-least-32-chars-long';
const key = new TextEncoder().encode(SESSION_SECRET);

export const COOKIE_NAME = 'expense_tracker_session';

export interface SessionUser {
  userId: string;
  username: string;
  displayName: string;
  role: 'admin' | 'member';
  permissions: {
    dashboard: { view: boolean };
    expenses: { view: boolean; edit: boolean };
    categories: { view: boolean; edit: boolean };
    income: { view: boolean; edit: boolean };
    savings: { view: boolean; edit: boolean };
    loans: { view: boolean; edit: boolean };
    users: { view: boolean; edit: boolean };
  };
}

export async function encrypt(payload: Record<string, unknown>) {
  return await new jose.SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(key);
}

export async function decrypt(input: string): Promise<Record<string, unknown> | null> {
  try {
    const { payload } = await jose.jwtVerify(input, key, {
      algorithms: ['HS256'],
    });
    return payload;
  } catch {
    return null;
  }
}

export async function getCurrentSession(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(COOKIE_NAME)?.value;
    if (!sessionToken) return null;
    const session = await decrypt(sessionToken);
    if (!session) return null;
    return {
      userId: session.userId as string,
      username: session.username as string,
      displayName: session.displayName as string,
      role: session.role as 'admin' | 'member',
      permissions: session.permissions as any,
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<string | null> {
  const session = await getCurrentSession();
  return session?.username || null;
}

export function getAppPassword(): string {
  return process.env.APP_PASSWORD || 'admin123';
}
