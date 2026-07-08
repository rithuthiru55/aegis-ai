import { type NextRequest, NextResponse } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  try {
    return await updateSession(request);
  } catch (err) {
    console.error(err);
    return new NextResponse(
      `Aegis AI configuration error\n\n${
        err instanceof Error ? err.message : 'Unknown error'
      }\n\nSee README.md → "Environment variables" for setup instructions.`,
      { status: 500, headers: { 'Content-Type': 'text/plain' } }
    );
  }
}

export const config = {
  // Only run the session/auth check where it's actually needed:
  //  - /dashboard/** to protect it and redirect signed-out visitors to /login
  //  - the auth pages themselves, to bounce already-signed-in users to /dashboard
  // Previously this ran on *every* request (landing page, API routes, static
  // pages, etc.), each one paying for a network round-trip to Supabase to
  // call auth.getUser() even though the result was only ever used for these
  // two checks. API routes already do their own auth check inside the route
  // handler (see src/app/api/chat/route.ts etc.), so this was fully redundant
  // there — cutting it out removes one full Supabase round-trip from every
  // API call and every non-dashboard page load.
  matcher: ['/dashboard/:path*', '/login', '/signup', '/forgot-password'],
};
