import { destroySession } from '@/lib/session';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  await destroySession();
  // Use the host header from the actual browser request to build a valid redirect URL
  const host = request.headers.get('host') || 'localhost:9002';
  const protocol = request.headers.get('x-forwarded-proto') || 'http';
  return NextResponse.redirect(`${protocol}://${host}/login`);
}
