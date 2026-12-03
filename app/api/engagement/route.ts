import { NextResponse } from 'next/server';
import {
  deriveInitialVisitorToken,
  getEngagement,
  getLastD1RestDiag,
  hashVisitorIdentity,
  recordUniqueVisit,
  toggleUniqueLike,
} from '@/lib/server/engagement';
import { handle } from '@/lib/server/http';

export const dynamic = 'force-dynamic';

const COOKIE_NAME = 'ra_vid';
const TEN_YEARS_SECONDS = 60 * 60 * 24 * 365 * 10;

function readCookie(req: Request, name: string): string | null {
  const header = req.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

function resolveVisitor(req: Request): { token: string; hash: string; needsCookie: boolean } {
  const existing = readCookie(req, COOKIE_NAME);
  if (existing && /^[a-f0-9-]{16,64}$/i.test(existing)) {
    return { token: existing, hash: hashVisitorIdentity(existing), needsCookie: false };
  }
  const cfIp = (req.headers.get('cf-connecting-ip') || '').trim();
  const forwarded = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const ip = cfIp || forwarded || req.headers.get('x-real-ip') || 'local';
  const ua = req.headers.get('user-agent') || 'unknown';
  const lang = req.headers.get('accept-language') || '';
  const token = deriveInitialVisitorToken(ip, ua, lang);
  return { token, hash: hashVisitorIdentity(token), needsCookie: true };
}

function attachVisitorCookie(res: NextResponse, token: string, req: Request) {
  const proto = (req.headers.get('x-forwarded-proto') || new URL(req.url).protocol)
    .split(',')[0]
    .trim()
    .toLowerCase();
  const secure = proto === 'https' || proto === 'https:';
  const allowIframe = process.env.ALLOW_IFRAME === '1';
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: allowIframe && secure ? 'none' : 'lax',
    secure,
    path: '/',
    maxAge: TEN_YEARS_SECONDS,
  });
  return res;
}

export const GET = handle(async (req) => {
  const { token, hash, needsCookie } = resolveVisitor(req);
  const snap = await getEngagement(hash);
  const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
  const diag = snap.storage !== 'd1' && snap.storage !== 'd1-rest' ? getLastD1RestDiag() : '';
  if (diag) headers['X-Atlas-D1-Diag'] = diag.replace(/[\r\n]/g, ' ').slice(0, 200);
  const res = NextResponse.json(snap, { headers });
  return needsCookie ? attachVisitorCookie(res, token, req) : res;
});

export const POST = handle(async (req) => {
  const { token, hash, needsCookie } = resolveVisitor(req);
  let action: 'visit' | 'like' = 'visit';
  let desired: 'like' | 'unlike' | undefined;
  try {
    const body = (await req.json()) as { action?: string; desired?: string };
    if (body?.action === 'like') action = 'like';
    if (body?.desired === 'like' || body?.desired === 'unlike') {
      desired = body.desired;
    }
  } catch {
    action = 'visit';
  }

  const snap =
    action === 'like'
      ? await toggleUniqueLike(hash, desired)
      : await recordUniqueVisit(hash);

  const headers: Record<string, string> = { 'Cache-Control': 'no-store' };
  const diag = snap.storage !== 'd1' && snap.storage !== 'd1-rest' ? getLastD1RestDiag() : '';
  if (diag) headers['X-Atlas-D1-Diag'] = diag.replace(/[\r\n]/g, ' ').slice(0, 200);
  const res = NextResponse.json(snap, { headers });
  return needsCookie ? attachVisitorCookie(res, token, req) : res;
});
