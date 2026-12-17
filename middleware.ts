import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Content-Security-Policy with a per-request nonce. Every page is already
// server-rendered on demand, so Next.js reads the nonce from the request's
// CSP header and adds it to its own scripts.
// https://nextjs.org/docs/15/pages/guides/content-security-policy
// Styles keep 'unsafe-inline': Chakra UI (Emotion) and Framer Motion inject
// <style> tags and style attributes at runtime without a nonce.
function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === 'development'
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests'
  ].join('; ')
}

export function middleware(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const csp = buildCsp(nonce)

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  // Check if legacy router fallback is enabled via environment variable
  const useLegacy = process.env.USE_LEGACY_ROUTER === 'true'

  let response: NextResponse
  const url = request.nextUrl.clone()
  // Avoid rewriting paths that are already pointing to legacy or static assets
  if (
    useLegacy &&
    !url.pathname.startsWith('/legacy') &&
    !url.pathname.match(/\.(.*)$/)
  ) {
    url.pathname = `/legacy${url.pathname === '/' ? '/index' : url.pathname}`
    response = NextResponse.rewrite(url, {
      request: { headers: requestHeaders }
    })
  } else {
    response = NextResponse.next({ request: { headers: requestHeaders } })
  }

  response.headers.set('Content-Security-Policy', csp)
  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Prefetches are skipped too: they don't render a document.
     */
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' }
      ]
    }
  ]
}
